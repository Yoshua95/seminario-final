import {useRef,useState} from "react";
import {randomUUID} from "expo-crypto";
import {validateArgentinaAddress,type OfferDeliveryRequest} from "@4pack/domain";
import {supabase} from "../../lib/supabase";
import {Action,Card,Copy,Tag} from "./ui";
import {ArgentinaAddressFields,emptyArgentinaAddress} from "./argentina-address-fields";

export function OfferDeliveryRequestCard({offerId,request,canDelivery,onChanged}:{offerId:string;request?:OfferDeliveryRequest;canDelivery:boolean;onChanged?:()=>void}){
 const [open,setOpen]=useState(false),[address,setAddress]=useState(request?.address??emptyArgentinaAddress),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const key=useRef(randomUUID()),pending=request&&['awaiting_address','pending_quote'].includes(request.status);
 async function send(command:'request'|'cancel'){
  if(command==='request'){const invalid=validateArgentinaAddress(address);if(invalid){setError(invalid);return;}}
  setBusy(true);setError("");
  try{if(!supabase)throw Error('Conexión no disponible');const r=await supabase.rpc('offer_delivery_command',{request_id:key.current,command,target_offer:offerId,payload:command==='request'?{address}:{}});if(r.error)throw Error(r.error.message);key.current=randomUUID();setOpen(false);onChanged?.();}
  catch(e){setError(e instanceof Error?e.message:'No se pudo enviar. Reintentá.');}finally{setBusy(false);}
 }
 if(!canDelivery)return <Copy muted>Este operador cotiza solo retiro; no está habilitado para entrega nacional.</Copy>;
 return <Card>
  <Copy>Alternativa de entrega en Argentina</Copy>
  {pending&&<Tag tone="yellow">{request.status==='awaiting_address'?'El operador propone envío · Falta tu domicilio':'Envío solicitado · Pendiente del operador'}</Tag>}
  <Copy muted>Solicitar envío no cambia esta oferta, no genera un cargo ni crea una operación. La nueva modalidad y el total se confirman en una revisión.</Copy>
  {request?.status==='pending_quote'?<><Copy>{request.address?.city}, {request.address?.province} · CP {request.address?.postal_code}</Copy><Action secondary label="Cancelar solicitud y conservar retiro" disabled={busy} onPress={()=>void send('cancel')}/></>:<Action secondary label={open?'Ocultar domicilio':request?.status==='awaiting_address'?'Completar domicilio para cotizar':'Solicitar envío a domicilio'} disabled={busy} onPress={()=>setOpen(!open)}/>}
  {open&&request?.status!=='pending_quote'&&<><ArgentinaAddressFields value={address} onChange={v=>{setAddress(v);key.current=randomUUID();}}/><Copy muted>Solo el operador de esta oferta recibirá el domicilio completo.</Copy><Action label={busy?'Enviando…':'Enviar solicitud al operador'} disabled={busy} onPress={()=>void send('request')}/></>}
  {request?.status==='awaiting_address'&&<Action secondary label="Conservar retiro y cancelar alternativa" disabled={busy} onPress={()=>void send('cancel')}/>}
  {!!error&&<Copy style={{color:'#fb7185'}}>{error}</Copy>}
 </Card>;
}
