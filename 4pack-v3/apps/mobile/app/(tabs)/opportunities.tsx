import {router,useFocusEffect}from'expo-router';
import{useCallback,useRef,useState}from'react';
import{loadOpenCargos,type MobileCargo}from'../../lib/dashboard';
import{OpenCargosView}from'../../features/importer/open-cargos-view';
import{offerNoticeAccount,readOfferNotices}from'../../lib/offer-notices';
export default function OpportunitiesScreen(){
 const[cargos,setCargos]=useState<MobileCargo[]>([]),[notices,setNotices]=useState<Record<string,number>>({}),[loading,setLoading]=useState(true),[error,setError]=useState('');const request=useRef(0);
 const refresh=useCallback(async()=>{
  const current=++request.current;setLoading(true);setError('');
  try{const account=await offerNoticeAccount(),data=await loadOpenCargos();if(current!==request.current)return;setCargos(data);
   try{const next=await readOfferNotices(data,account);if(current===request.current)setNotices(next);}catch{if(current===request.current)setError('No pudimos leer los avisos locales. Las ofertas siguen disponibles; reintentá actualizar.');}
  }catch{if(current===request.current)setError('No pudimos cargar tus solicitudes. Deslizá hacia abajo para reintentar.');}
  finally{if(current===request.current)setLoading(false);}
 },[]);
 useFocusEffect(useCallback(()=>{void refresh();return()=>{++request.current;};},[refresh]));
 return <OpenCargosView cargos={cargos} notices={notices} loading={loading} error={error} onRefresh={refresh} onNew={()=>router.push('/cargo/new')} onOffers={id=>router.push('/cargo/'+id)}/>;
}
