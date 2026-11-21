import {useState} from "react";
import {argentinaProvinces,type ArgentinaAddress} from "@4pack/domain";
import {Action,Copy,Field} from "./ui";
export const emptyArgentinaAddress:ArgentinaAddress={province:"",city:"",address:"",postal_code:""};
export function ArgentinaAddressFields({value,onChange}:{value:ArgentinaAddress;onChange:(value:ArgentinaAddress)=>void}){
 const [open,setOpen]=useState(false);
 return <><Copy muted>Los cuatro datos son obligatorios para cotizar el envío.</Copy><Action secondary label={value.province?"Provincia: "+value.province:"Elegir provincia o CABA"} onPress={()=>setOpen(!open)}/>{open&&argentinaProvinces.map(p=><Action key={p} label={p} secondary={value.province!==p} onPress={()=>{onChange({...value,province:p});setOpen(false);}}/>)}<Field label="Localidad de entrega" value={value.city} onChange={city=>onChange({...value,city})}/><Field label="Dirección de entrega" value={value.address} onChange={address=>onChange({...value,address})}/><Field label="Código postal" value={value.postal_code} onChange={postal_code=>onChange({...value,postal_code})}/></>;
}
