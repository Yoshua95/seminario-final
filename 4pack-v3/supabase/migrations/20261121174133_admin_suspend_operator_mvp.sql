begin;
-- Administrative restriction only: no capital, payment or historical rewrite.
create function public.admin_suspend_operator(target_operator uuid,reason text,request_key uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare company public.operator_profiles; prior public.administrative_decisions;
        payload jsonb:=jsonb_build_object('verification_status','suspended'); result uuid;
begin
 if auth.uid() is null or public.current_user_role() IS DISTINCT FROM 'admin' then
  raise exception 'Acceso administrativo requerido';
 end if;
 if request_key is null or length(trim(coalesce(reason,'')))<5 then
  raise exception 'Indica un motivo de al menos 5 caracteres';
 end if;
 select * into company from public.operator_profiles where user_id=target_operator for update;
 if not found or not exists(select 1 from public.profiles where id=target_operator and role='operator') then
  raise exception 'Agente de carga no disponible';
 end if;
 select * into prior from public.administrative_decisions d
 where d.actor_id=auth.uid() and d.request_key=admin_suspend_operator.request_key;
 if found then
  if prior.entity_id<>target_operator or prior.action<>'operator.suspend'
   or prior.reason<>trim(reason) or prior.payload is distinct from payload then
   raise exception 'El reintento debe conservar el agente y el motivo';
  end if;
  return prior.id;
 end if;
 if company.verification_status<>'approved' then
  raise exception 'Solo se puede suspender un agente aprobado';
 end if;
 insert into public.administrative_decisions(actor_id,entity_id,action,reason,payload,request_key)
 values(auth.uid(),target_operator,'operator.suspend',trim(reason),payload,request_key) returning id into result;
 update public.operator_profiles set verification_status='suspended',rejection_reason=trim(reason),
 suspension_action='Contactá a Administración para revisar el motivo y aportar la documentación solicitada.'
 where user_id=target_operator;
 return result;
end $$;
revoke all on function public.admin_suspend_operator(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.admin_suspend_operator(uuid,text,uuid) to authenticated;
commit;
