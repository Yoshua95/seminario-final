"use server";
import {revalidatePath} from "next/cache";
import {operatorSession} from "./data";
import type {ArgentinaAddress} from "@4pack/domain";
export async function consultDeliveryAddress(cargoId:string):Promise<{address?:ArgentinaAddress;error?:string}>{
 const {client}=await operatorSession();const r=await client.rpc('operator_cargo_delivery_address',{target_cargo:cargoId});
 return r.error?{error:r.error.message}:{address:r.data??undefined};
}
export async function operatorDeliveryAction(offerId:string,command:'invite'|'decline',requestId:string){
 const {client}=await operatorSession();const r=await client.rpc('offer_delivery_command',{request_id:requestId,command,target_offer:offerId,payload:{}});
 if(r.error)return{ok:false,message:r.error.message};revalidatePath('/operador','layout');return{ok:true,message:command==='invite'?'Alternativa propuesta. Falta que el importador complete su domicilio.':'Solicitud rechazada. La oferta de retiro conserva su precio.'};
}
