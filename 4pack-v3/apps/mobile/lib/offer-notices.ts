import AsyncStorage from '@react-native-async-storage/async-storage';
import {createOfferSeenStore}from'./offer-seen.mjs';
import {supabase}from'./supabase';
// Same local storage already used by Auth; scoped to project, account and cargo.
const store=createOfferSeenStore(AsyncStorage,`4pack:offers-seen:v1:${process.env.EXPO_PUBLIC_SUPABASE_URL??'unconfigured'}`);
export async function offerNoticeAccount(){
  const session=await supabase?.auth.getSession();
  if(session?.error)throw session.error;
  return session?.data.session?.user.id??null;
}
export async function readOfferNotices(cargos:{id:string;offerIds?:string[];offerCount?:number}[],account:string|null){
  if(!account)return {};
  if(await offerNoticeAccount()!==account)throw Error('La cuenta cambió. Volvé a abrir Cargas.');
  return Object.fromEntries(await Promise.all(cargos.map(async c=>[c.id,await store.inspect(account,c.id,c.offerIds,c.offerCount)])));
}
export async function acknowledgeOfferNotice(account:string|null,cargoId:string,ids:string[]){
  if(account && await offerNoticeAccount()===account)await store.acknowledge(account,cargoId,ids,ids.length);
}
