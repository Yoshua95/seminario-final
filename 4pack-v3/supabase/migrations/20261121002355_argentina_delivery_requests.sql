begin;
-- Delivery negotiation is private, scoped to one existing offer, and never mutates
-- a sealed quote or a historical operation. All commands share marketplace lock order.
create table public.cargo_delivery_addresses(
 cargo_id uuid primary key references public.cargo_requests(id),importer_id uuid not null references public.profiles(id),
 address jsonb not null,created_at timestamptz not null default now()
);
create index cargo_delivery_address_importer on public.cargo_delivery_addresses(importer_id);
create table public.offer_delivery_requests(
 id uuid primary key default gen_random_uuid(),offer_id uuid not null references public.offers(id),cargo_id uuid not null references public.cargo_requests(id),
 importer_id uuid not null references public.profiles(id),operator_id uuid not null references public.operator_profiles(user_id),
 proposed_by text not null check(proposed_by in ('importer','operator')),
 status text not null check(status in ('awaiting_address','pending_quote','quoted','declined','cancelled')),
 address jsonb,revised_offer_id uuid references public.offers(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check(status not in ('pending_quote','quoted') or address is not null),check((status='quoted')=(revised_offer_id is not null))
);
create unique index delivery_one_active_request on public.offer_delivery_requests(offer_id) where status in ('awaiting_address','pending_quote');
create index delivery_request_importer on public.offer_delivery_requests(importer_id,cargo_id);
create index delivery_request_operator on public.offer_delivery_requests(operator_id,status);
create index delivery_request_cargo on public.offer_delivery_requests(cargo_id);
create index delivery_request_revised_offer on public.offer_delivery_requests(revised_offer_id);
alter table public.cargo_delivery_addresses enable row level security;
alter table public.offer_delivery_requests enable row level security;
revoke all on public.cargo_delivery_addresses,public.offer_delivery_requests from public,anon,authenticated,service_role;
grant select on public.cargo_delivery_addresses,public.offer_delivery_requests to authenticated;
create policy delivery_address_importer on public.cargo_delivery_addresses for select to authenticated using(importer_id=(select auth.uid()));
create policy delivery_request_participants on public.offer_delivery_requests for select to authenticated using(importer_id=(select auth.uid()) or operator_id=(select auth.uid()));

create function public.validate_argentina_address(value jsonb) returns jsonb language plpgsql immutable set search_path=public as $$ begin
 if not(coalesce(value->>'province','')=any(public.argentina_provinces())) then raise exception 'Elegi provincia o CABA para la entrega';end if;
 if length(trim(coalesce(value->>'city',''))) not between 1 and 150 then raise exception 'Completa la localidad de entrega';end if;
 if length(trim(coalesce(value->>'address',''))) not between 5 and 500 then raise exception 'Completa la direccion de entrega (al menos 5 caracteres)';end if;
 if trim(coalesce(value->>'postal_code','')) !~ '^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$' then raise exception 'Completa un codigo postal valido para la entrega';end if;
 return jsonb_build_object('province',trim(value->>'province'),'city',trim(value->>'city'),'address',trim(value->>'address'),'postal_code',trim(value->>'postal_code'));
end $$;
alter function public.prepare_cargo_publication(uuid,jsonb) rename to prepare_cargo_before_delivery_requests;
revoke all on function public.prepare_cargo_before_delivery_requests(uuid,jsonb) from public,anon,authenticated,service_role;
create function public.prepare_cargo_publication(request_id uuid,payload jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare p jsonb:=payload->'origin_plan';address_value jsonb;clean jsonb;result uuid;mode_value text;begin
 if auth.uid() is null or public.current_user_role()<>'importer' then raise exception 'Acceso de importador requerido';end if;
 perform public.lock_marketplace();mode_value:=p#>>'{destination,delivery_mode}';
 if mode_value='home' then address_value:=public.validate_argentina_address(p->'destination');
 elsif mode_value is distinct from 'pickup' then raise exception 'Elegi retiro en deposito o envio a domicilio';end if;
 -- Satisfy the preceding validator inside the same transaction; no invented
 -- importer location is persisted. A pickup request carries no home address.
 clean:=jsonb_set(payload,'{origin_plan,destination}',case when mode_value='home' then address_value||jsonb_build_object('delivery_mode','home') else jsonb_build_object('delivery_mode','pickup','province','CABA','city','Deposito del operador a confirmar') end);
 result:=public.prepare_cargo_before_delivery_requests(request_id,clean);
 if exists(select 1 from public.cargo_requests where id=result and status='draft' and importer_id=auth.uid()) then
  p:=jsonb_set(p||jsonb_build_object('destination_schema',2),'{destination}',case when mode_value='home' then jsonb_build_object('delivery_mode','home','province',address_value->>'province','city',address_value->>'city') else jsonb_build_object('delivery_mode','pickup') end);
  update public.cargo_requests set origin_plan=p,destination=case when mode_value='home' then concat_ws(', ',address_value->>'city',address_value->>'province','Argentina') else 'Retiro en el deposito del operador en Argentina' end where id=result;
  if mode_value='home' then insert into public.cargo_delivery_addresses values(result,auth.uid(),address_value,now()) on conflict(cargo_id) do nothing;end if;
 end if;
 return result;
end $$;

alter function public.publish_cargo(uuid) rename to publish_before_delivery_requests;
revoke all on function public.publish_before_delivery_requests(uuid) from public,anon,authenticated,service_role;
create function public.publish_cargo(target uuid) returns void language plpgsql security definer set search_path=public as $$
declare c public.cargo_requests;a jsonb;begin
 if auth.uid() is null or public.current_user_role()<>'importer' then raise exception 'Acceso de importador requerido';end if;
 perform public.lock_marketplace();select * into c from public.cargo_requests where id=target;
 if c.id is null or c.importer_id is distinct from auth.uid() then raise exception 'Carga ajena';end if;
 if c.status='draft' and c.corridor_version='china_origin_v2' then
  if c.origin_plan#>>'{destination,delivery_mode}'='home' then
   select address into a from public.cargo_delivery_addresses where cargo_id=c.id;
   perform public.validate_argentina_address(coalesce(a,c.origin_plan->'destination'));
  elsif c.origin_plan#>>'{destination,delivery_mode}' is distinct from 'pickup' then raise exception 'Elegi retiro o envio a domicilio';end if;
 end if;
 perform public.publish_before_delivery_requests(target);
end $$;

create function public.operator_cargo_delivery_address(target_cargo uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c public.cargo_requests;value jsonb;begin
 if auth.uid() is null or public.current_user_role()<>'operator' or not public.operator_approved() then raise exception 'Acceso de operador habilitado requerido';end if;
 select * into c from public.cargo_requests where id=target_cargo;
 if not public.operator_compatible(auth.uid(),target_cargo) or not exists(select 1 from public.operator_authorizations where operator_id=auth.uid() and 'domestic_delivery'=any(services)) then raise exception 'No estas habilitado para cotizar envio a domicilio';end if;
 if c.origin_plan#>>'{destination,delivery_mode}' is distinct from 'home' then return null;end if;
 select address into value from public.cargo_delivery_addresses where cargo_id=c.id;
 -- Legacy address is still read as originally declared, never invented or rewritten.
 return coalesce(value,c.origin_plan->'destination');
end $$;

create function public.offer_delivery_command(request_id uuid,command text,target_offer uuid,payload jsonb default '{}'::jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare f public.offers;c public.cargo_requests;prior jsonb;r public.offer_delivery_requests;a jsonb;result uuid;cache_payload jsonb:=jsonb_build_object('command',command,'offer',target_offer,'payload',payload);begin
 if auth.uid() is null then raise exception 'Inicia sesion';end if;
 perform public.lock_marketplace();prior:=public.china_cached('delivery_request',request_id,cache_payload);if prior is not null then return (prior->>'id')::uuid;end if;
 select * into f from public.offers where id=target_offer for update;
 select * into c from public.cargo_requests where id=f.cargo_id for update;
 if f.id is null or c.corridor_version is distinct from 'china_origin_v2' or c.status<>'open' or f.status<>'submitted' or f.valid_until<=now() or exists(select 1 from public.offers where replaces_offer_id=f.id) or exists(select 1 from public.operations where cargo_id=c.id) then raise exception 'La oferta ya no admite cambios de entrega';end if;
 if auth.uid() not in (f.operator_id,c.importer_id) or public.current_user_role() not in ('operator','importer') then raise exception 'Oferta ajena';end if;
 select * into r from public.offer_delivery_requests where offer_id=f.id and status in ('awaiting_address','pending_quote') for update;
 if command in ('cancel','decline') then
  if r.id is null then raise exception 'No hay solicitud pendiente';end if;
  if (command='cancel' and auth.uid()<>c.importer_id) or (command='decline' and auth.uid()<>f.operator_id) then raise exception 'Accion no autorizada';end if;
  update public.offer_delivery_requests set status=case when command='cancel' then 'cancelled' else 'declined' end,updated_at=now() where id=r.id;result:=r.id;
 elsif command in ('request','invite') then
  if not exists(select 1 from public.offer_destination_terms where offer_id=f.id and agreed_mode='pickup') then raise exception 'La oferta ya incluye envio; revisa su desglose';end if;
  if not exists(select 1 from public.operator_authorizations where operator_id=f.operator_id and 'domestic_delivery'=any(services)) then raise exception 'Este operador no esta habilitado para envio a domicilio; puede cotizar retiro';end if;
  if command='invite' then
   if auth.uid()<>f.operator_id or not public.operator_approved() then raise exception 'Solo el operador puede proponer esta alternativa';end if;
   if r.id is not null then result:=r.id;else insert into public.offer_delivery_requests(offer_id,cargo_id,importer_id,operator_id,proposed_by,status) values(f.id,c.id,c.importer_id,f.operator_id,'operator','awaiting_address') returning id into result;end if;
  else
   if auth.uid()<>c.importer_id then raise exception 'Solo el importador indica su domicilio';end if;
   a:=public.validate_argentina_address(payload->'address');
   if r.id is not null then
    if r.status='pending_quote' and r.address is distinct from a then raise exception 'Ya hay un domicilio pendiente; cancela antes de cambiarlo';end if;
    update public.offer_delivery_requests set address=a,status='pending_quote',updated_at=now() where id=r.id;result:=r.id;
   else insert into public.offer_delivery_requests(offer_id,cargo_id,importer_id,operator_id,proposed_by,status,address) values(f.id,c.id,c.importer_id,f.operator_id,'importer','pending_quote',a) returning id into result;end if;
  end if;
 else raise exception 'Comando de entrega invalido';end if;
 insert into public.china_command_requests values(auth.uid(),request_id,'delivery_request',cache_payload,jsonb_build_object('id',result),now());return result;
end $$;

alter function public.quote_command(text,jsonb) rename to quote_before_delivery_requests;
revoke all on function public.quote_before_delivery_requests(text,jsonb) from public,anon,authenticated,service_role;
create function public.quote_command(command text,payload jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.cargo_requests;w public.china_warehouses;d public.operator_argentina_depots;r public.offer_delivery_requests;key uuid;prior jsonb;clean jsonb;result jsonb;conditions text;mode_value text;import_fee numeric;delivery_fee numeric;total_value numeric;acceptance boolean;condition_value text;delivery_address jsonb;begin
 if auth.uid() is null or public.current_user_role()<>'operator' then raise exception 'Acceso de operador requerido';end if;
 if command in ('submit','save') and ((payload#>'{quote,services}') ? 'origin_pickup' or payload#>>'{quote,pickup_included}'='true') then raise exception 'El operador solo recibe en China; no se cotiza retiro en origen';end if;
 select * into c from public.cargo_requests where id=nullif(payload->>'cargo_id','')::uuid;
 if c.id is null and nullif(payload->>'draft_id','') is not null then select c2.* into c from public.cargo_requests c2 join public.quote_drafts draft on draft.cargo_id=c2.id where draft.id=(payload->>'draft_id')::uuid and draft.operator_id=auth.uid();end if;
 if command<>'submit' or c.corridor_version is distinct from 'china_origin_v2' then return public.quote_before_delivery_requests(command,payload);end if;
 perform public.lock_marketplace();key:=nullif(payload->>'submission_key','')::uuid;prior:=public.china_cached('quote_delivery_v3',key,payload);if prior is not null then return prior;end if;
 select * into w from public.china_warehouses where id=nullif(payload#>>'{quote,china_warehouse_id}','')::uuid and operator_id=auth.uid() and active;if not found then raise exception 'Selecciona un deposito activo propio en China';end if;
 select * into d from public.operator_argentina_depots where id=nullif(payload#>>'{quote,argentina_depot_id}','')::uuid and operator_id=auth.uid() and active;if not found then raise exception 'Configura y selecciona tu deposito de retiro en Argentina';end if;
 conditions:=trim(coalesce(payload#>>'{quote,receiving_conditions}',''));if length(conditions) not between 5 and 2000 then raise exception 'Detalla las condiciones de recepcion';end if;
 mode_value:=payload#>>'{quote,destination_mode}';if coalesce(mode_value,'') not in ('pickup','home') then raise exception 'Selecciona la modalidad efectiva de entrega en Argentina';end if;
 if nullif(payload->>'delivery_request_id','') is not null then
  select * into r from public.offer_delivery_requests where id=(payload->>'delivery_request_id')::uuid and operator_id=auth.uid() and cargo_id=c.id for update;
  if not found or r.status<>'pending_quote' or r.offer_id is distinct from nullif(payload->>'replaces_offer_id','')::uuid or mode_value<>'home' then raise exception 'La solicitud de envio cambio; actualiza antes de cotizar';end if;
  delivery_address:=public.validate_argentina_address(r.address);
 elsif nullif(payload->>'replaces_offer_id','') is not null and exists(select 1 from public.offer_delivery_requests where offer_id=(payload->>'replaces_offer_id')::uuid and status in ('pending_quote','awaiting_address')) then
  raise exception 'Responde la solicitud de envio pendiente desde su revision';
 elsif c.origin_plan#>>'{destination,delivery_mode}'='home' then
  select address into delivery_address from public.cargo_delivery_addresses where cargo_id=c.id;
  delivery_address:=coalesce(delivery_address,c.origin_plan->'destination');
 end if;
 import_fee:=public.origin_positive_decimal(payload#>>'{quote,import_fee}',2);
 if mode_value='home' then
  if delivery_address is null or not exists(select 1 from public.operator_authorizations where operator_id=auth.uid() and 'domestic_delivery'=any(services))
   or not(coalesce(delivery_address->>'province','')=any(d.delivery_provinces)) or payload#>>'{quote,home_address_confirmed}' is distinct from 'true'
   or not((payload#>'{quote,services}') ? 'domestic_delivery') then raise exception 'No puedes ofrecer domicilio para esta direccion: verifica habilitacion, cobertura y confirmacion; puedes cotizar retiro';end if;
  if c.origin_plan->>'destination_schema'='2' or r.id is not null then delivery_address:=public.validate_argentina_address(delivery_address);end if;
  delivery_fee:=public.origin_positive_decimal(payload#>>'{quote,delivery_fee}',2);
 else
  delivery_fee:=coalesce(nullif(replace(payload#>>'{quote,delivery_fee}',',','.'),'')::numeric,0);
  if delivery_fee<>0 or (payload#>'{quote,services}') ? 'domestic_delivery' then raise exception 'Una oferta de retiro no incluye tarifa ni servicio de envio a domicilio';end if;
 end if;
 total_value:=import_fee+delivery_fee;
 if nullif(payload#>>'{quote,amount}','') is not null and public.origin_positive_decimal(payload#>>'{quote,amount}',2)<>total_value then raise exception 'El total debe coincidir con importacion mas envio a domicilio';end if;
 acceptance:=c.origin_plan#>>'{destination,delivery_mode}'='home' and mode_value='pickup';
 condition_value:=case when acceptance then 'Solo retiro en el deposito del operador. No realiza envios dentro de Argentina' when mode_value='pickup' then 'Retiro en el deposito del operador en Argentina' else 'Envio a domicilio en Argentina para la direccion acordada' end;
 clean:=(payload-'delivery_request_id')||jsonb_build_object('quote',(payload->'quote')-array['china_warehouse_id','receiving_conditions','pickup_included','pickup_conditions','argentina_depot_id','destination_mode','import_fee','delivery_fee','home_address_confirmed']||jsonb_build_object('amount',total_value::text));
 result:=public.quote_command_before_china(command,clean);
 insert into public.offer_china_receipt_terms values((result->>'id')::uuid,w.id,to_jsonb(w),conditions,false,'');
 insert into public.offer_destination_terms(offer_id,depot_id,agreed_mode,import_fee,delivery_fee,total,pickup_snapshot,delivery_address,acceptance_required,condition)
 values((result->>'id')::uuid,d.id,mode_value,import_fee,delivery_fee,total_value,to_jsonb(d),case when mode_value='home' then delivery_address end,acceptance,condition_value);
 if r.id is not null then update public.offer_delivery_requests set status='quoted',revised_offer_id=(result->>'id')::uuid,updated_at=now() where id=r.id;end if;
 insert into public.china_command_requests values(auth.uid(),key,'quote_delivery_v3',payload,result,now());return result;
end $$;

-- Public summaries expose only warehouse locality and delivery negotiation state,
-- never a request address or another operator's private quote.
alter function public.china_offer_summaries(uuid) rename to china_summaries_before_delivery_requests;
revoke all on function public.china_summaries_before_delivery_requests(uuid) from public,anon,authenticated,service_role;
create function public.china_offer_summaries(target_cargo uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare result jsonb;begin
 result:=public.china_summaries_before_delivery_requests(target_cargo);
 return coalesce((select jsonb_agg(case when item->'destination' is not null and item->'destination'<>'null'::jsonb then jsonb_set(item,'{destination}',item->'destination'||jsonb_build_object(
  'can_offer_delivery',exists(select 1 from public.offers f join public.operator_authorizations a on a.operator_id=f.operator_id where f.id=(item->>'offer_id')::uuid and 'domestic_delivery'=any(a.services)),
  'request_status',(select r.status from public.offer_delivery_requests r where r.offer_id=(item->>'offer_id')::uuid order by r.created_at desc,r.id desc limit 1))) else item end)
 from jsonb_array_elements(result) item),'[]'::jsonb);
end $$;

create function public.assert_delivery_offer_current(target_offer uuid) returns void language plpgsql stable security definer set search_path=public as $$
declare f public.offers;c public.cargo_requests;d public.offer_destination_terms;begin
 select * into f from public.offers where id=target_offer;select * into c from public.cargo_requests where id=f.cargo_id;
 if c.id is not null and c.importer_id is distinct from auth.uid() then raise exception 'Oferta ajena';end if;
 if c.corridor_version is distinct from 'china_origin_v2' then return;end if;
 if exists(select 1 from public.operations where accepted_offer_id=f.id) then return;end if;
 if exists(select 1 from public.offer_delivery_requests where offer_id=f.id and status in ('awaiting_address','pending_quote')) then raise exception 'Solicitud de envio pendiente: espera la respuesta o cancela para aceptar retiro';end if;
 if exists(select 1 from public.offers where replaces_offer_id=f.id) then raise exception 'Esta cotizacion fue reemplazada; actualiza y revisa la nueva modalidad e importe';end if;
 select * into d from public.offer_destination_terms where offer_id=f.id;
 if not found or f.total_usd is distinct from d.total or f.payment_currency is distinct from d.currency or (f.normalized_quote->>'amount')::numeric is distinct from d.total then raise exception 'El importe o la modalidad cambio; actualiza la oferta antes de aceptar';end if;
end $$;
alter function public.award_offer(uuid) rename to award_before_delivery_requests;
revoke all on function public.award_before_delivery_requests(uuid) from public,anon,authenticated,service_role;
create function public.award_offer(target_offer_id uuid) returns uuid language plpgsql security definer set search_path=public as $$ begin
 if auth.uid() is null or public.current_user_role()<>'importer' then raise exception 'Acceso de importador requerido';end if;
 perform public.lock_marketplace();perform public.assert_delivery_offer_current(target_offer_id);return public.award_before_delivery_requests(target_offer_id);
end $$;
alter function public.award_offer_for_test_checkout(uuid,boolean) rename to checkout_before_delivery_requests;
revoke all on function public.checkout_before_delivery_requests(uuid,boolean) from public,anon,authenticated,service_role;
create function public.award_offer_for_test_checkout(target_offer_id uuid,accept_pickup_only boolean default false) returns uuid language plpgsql security definer set search_path=public as $$ begin
 if auth.uid() is null or public.current_user_role()<>'importer' then raise exception 'Acceso de importador requerido';end if;
 perform public.lock_marketplace();perform public.assert_delivery_offer_current(target_offer_id);return public.checkout_before_delivery_requests(target_offer_id,accept_pickup_only);
end $$;
revoke all on function public.validate_argentina_address(jsonb),public.assert_delivery_offer_current(uuid),public.prepare_cargo_publication(uuid,jsonb),public.publish_cargo(uuid),public.operator_cargo_delivery_address(uuid),public.offer_delivery_command(uuid,text,uuid,jsonb),public.quote_command(text,jsonb),public.china_offer_summaries(uuid),public.award_offer(uuid),public.award_offer_for_test_checkout(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.prepare_cargo_publication(uuid,jsonb),public.publish_cargo(uuid),public.operator_cargo_delivery_address(uuid),public.offer_delivery_command(uuid,text,uuid,jsonb),public.quote_command(text,jsonb),public.china_offer_summaries(uuid),public.award_offer(uuid),public.award_offer_for_test_checkout(uuid,boolean) to authenticated;
commit;
