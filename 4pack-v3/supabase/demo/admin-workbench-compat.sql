-- Historical PGlite UI compatibility only. No capital rules or remote migration.
-- The current administrative UI can read the pinned historical fixture while
-- its commands continue to use the historical model. This never replaces an
-- existing current-MVP admin_workbench implementation.
create function public.admin_workbench() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
 if auth.uid() is null or public.current_user_role()<>'admin' then raise exception 'Acceso administrativo requerido';end if;
 return jsonb_build_object('actor',auth.uid(),
 'profiles',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('importer_access_status','active')) from public.profiles p),'[]'),
 'operators',coalesce((select jsonb_agg(to_jsonb(o)||jsonb_build_object('application_state',o.verification_status)) from public.operator_profiles o join public.profiles p on p.id=o.user_id where p.role='operator'),'[]'),
 'applications','[]'::jsonb,'authorizations','[]'::jsonb,'requests','[]'::jsonb,'decisions','[]'::jsonb,
 'operations',coalesce((select jsonb_agg(to_jsonb(o) order by awarded_at desc) from public.operations o),'[]'),
 'cargos',coalesce((select jsonb_agg(to_jsonb(c)) from public.cargo_requests c),'[]'),
 'events',coalesce((select jsonb_agg(to_jsonb(e) order by occurred_at desc) from public.tracking_events e),'[]'),
 'documents',coalesce((select jsonb_agg(to_jsonb(d)) from public.documents d),'[]'),
 'claims',coalesce((select jsonb_agg(to_jsonb(t)) from public.support_tickets t),'[]'),
 'messages',coalesce((select jsonb_agg(to_jsonb(m)) from public.support_messages m),'[]'),
 'ratings',coalesce((select jsonb_agg(to_jsonb(r)) from public.ratings r),'[]'),
 'contracts',coalesce((select jsonb_agg(to_jsonb(c)) from public.operation_contract_snapshots c),'[]'),
 'guarantees',coalesce((select jsonb_agg(to_jsonb(g)) from public.payment_guarantees g),'[]'),
 'payments',coalesce((select jsonb_agg(jsonb_build_object('operation_id',p.operation_id,'status',p.status,'amount',p.amount,'currency',p.currency,'provider_payment_id',p.provider_payment_id)) from public.mp_test_payments p),'[]'));
end $$;
revoke all on function public.admin_workbench() from public,anon;
grant execute on function public.admin_workbench() to authenticated;
