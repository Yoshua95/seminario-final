// Compatibility for pre-MVP browser fixtures only. Never installed remotely.
// Current MVP forms intentionally have no monetary Capacity inputs.
export async function historicalQuoteFixture(db, amount = "100") {
  await db.exec(`alter function public.quote_command(text,jsonb) rename to quote_command_b31_historical;
 create function public.quote_command(command text,payload jsonb) returns jsonb language plpgsql security definer set search_path=public as $$ begin
 if command in ('submit','save') and payload ? 'quote' then payload=jsonb_set(payload,'{quote}',(payload->'quote')||jsonb_build_object('working_capital_amount','${amount}','working_capital_currency','ARS'));end if;
 return public.quote_command_b31_historical(command,payload);end $$;
 revoke all on function public.quote_command(text,jsonb) from public,anon;
 grant execute on function public.quote_command(text,jsonb) to authenticated;`);
}
