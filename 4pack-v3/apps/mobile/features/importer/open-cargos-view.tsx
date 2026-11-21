import{View}from'react-native';
import type{MobileCargo}from'../../lib/dashboard';
import{Page,Action,Card,Copy,Tag,s}from'./ui';
// Replace only this generated legacy label, never names/titles entered by users.
import{importerRouteLabel as routeLabel}from'../../lib/importer-presentation.mjs';
export function OpenCargosView({cargos,notices={},loading,error,onRefresh,onNew,onOffers}:{cargos:MobileCargo[];notices?:Record<string,number>;loading?:boolean;error?:string;onRefresh?:()=>void;onNew:()=>void;onOffers:(id:string)=>void}){
return <Page title="Cargas abiertas" kicker="TUS SOLICITUDES" subtitle="Todo lo que publicaste y todavía podés comparar." loading={loading} error={error} onRefresh={onRefresh}>
<Action label="Publicar carga" icon="add" onPress={onNew}/>
{cargos.map(c=><Card key={c.id}>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
 <Tag>Licitación abierta</Tag>
 <Tag tone={(c.offerCount??0)>0?'green':'muted'}>{(c.offerCount??0)===0?'Sin ofertas aún':`${c.offerCount} ${c.offerCount===1?'oferta':'ofertas'}`}</Tag>
 {(notices[c.id]??0)>0&&<View accessible accessibilityLabel={`${notices[c.id]} ofertas nuevas`}><Tag tone="green">+{notices[c.id]}</Tag></View>}
 </View>
 {c.hazmatReviewRequired&&<Tag tone="yellow">HAZMAT · MSDS vinculado</Tag>}
 <Copy style={s.section}>{c.title}</Copy><Copy muted>{routeLabel(c.route)}</Copy>
 <Copy muted style={{fontSize:12}}>{c.weightKg} kg · {c.volumeM3===null?'Volumen desconocido':`${c.volumeM3} m³`}</Copy>
 <Action secondary label="Ver ofertas" onPress={()=>onOffers(c.id)}/>
</Card>)}
{!loading&&!cargos.length&&<Card><Copy style={s.section}>Tu primera carga empieza acá</Copy><Copy muted>Publicá una solicitud para recibir propuestas privadas de agentes de carga.</Copy></Card>}
</Page>;
}
