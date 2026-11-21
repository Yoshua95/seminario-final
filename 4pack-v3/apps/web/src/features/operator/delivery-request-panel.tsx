"use client";
import {useRef,useState} from "react";
import type {OfferDeliveryRequest} from "@4pack/domain";
import {operatorDeliveryAction} from "./delivery-actions";
import {useRouter} from "next/navigation";
export function DeliveryRequestPanel({offerId,request,canDelivery}:{offerId:string;request?:OfferDeliveryRequest;canDelivery:boolean}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[ok,setOk]=useState(true),key=useRef(''),router=useRouter();
 async function act(command:'invite'|'decline'){setBusy(true);if(!key.current)key.current=crypto.randomUUID();try{const r=await operatorDeliveryAction(offerId,command,key.current);setMessage(r.message);setOk(r.ok);if(r.ok){key.current='';router.refresh();}}catch{setOk(false);setMessage('No se pudo guardar. Reintentá.');}finally{setBusy(false);}}
 const pending=request&&['awaiting_address','pending_quote'].includes(request.status);
 return <section className="op-panel" aria-label="Solicitud de envío"><h3>Alternativa de entrega</h3>
 {pending?<><p><strong>{request.status==='awaiting_address'?'Pendiente de domicilio del importador':'Solicitud de envío · Pendiente de tu cotización'}</strong></p>{request.address&&<p>Provincia: {request.address.province} · Localidad: {request.address.city}<br/>Dirección de entrega: {request.address.address} · CP {request.address.postal_code}<br/><small>Datos privados recibidos exclusivamente para esta oferta.</small></p>}<button type="button" className="op-button secondary" disabled={busy} onClick={()=>void act('decline')}>No ofrecer envío y conservar retiro</button></>:canDelivery?<button type="button" className="op-button secondary" disabled={busy} onClick={()=>void act('invite')}>Proponer envío como alternativa</button>:<p>Tu habilitación permite cotizar retiro; no incluye entrega nacional.</p>}
 <p className="op-small">Solicitar datos no cambia el precio ni crea una operación. El envío se cotiza en una nueva revisión.</p>{message&&<p role={ok?'status':'alert'}>{message}</p>}
 </section>;
}
