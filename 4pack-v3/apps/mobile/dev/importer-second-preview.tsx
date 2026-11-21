// LOCAL_B30_ONLY. Isolated UI fixtures: no Auth, gateway or provider calls.
import{useEffect,useState}from'react';import{Modal,Pressable,View}from'react-native';
import AsyncStorage from'@react-native-async-storage/async-storage';
import{createOfferSeenStore,loadOfferVisit}from'../lib/offer-seen.mjs';
import{HomeView,TrackingView}from'../features/importer/views';import{OpenCargosView}from'../features/importer/open-cargos-view';
import{FloatingTabs}from'../features/importer/floating-tabs';import{Action,Card,Copy,Page,colors}from'../features/importer/ui';
import type{MobileCargo,MobileOperationDetail}from'../lib/dashboard';
const datasetKey='4pack:b30:fixture:dataset',account='fixture-account-a';
const seen=createOfferSeenStore(AsyncStorage,'4pack:b30:fixture:seen');
const initial:Record<string,string[]>={many:['m1','m2','m3'],zero:[],one:['a1']};
const operation:MobileOperationDetail={id:'LOCAL_B30_ONLY',title:'Retiro ficticio · sin backend',route:'Shenzhen, China → Buenos Aires, Argentina',phase:'in_progress',status:'in_transit',role:'importer',currency:'ARS',mode:'air',totalUsd:110000,guaranteeAmountUsd:110000,commissionUsd:2750,guaranteeStatus:'held_simulated',events:[{id:'n',title:'Registro sin ubicación',location:null as unknown as string,description:'No mueve el marcador.',createdAt:'2026-11-21T12:00:00Z',status:'in_transit',attachmentId:null}],messages:[],destinationAgreement:{agreed_mode:'pickup',currency:'ARS',import_fee:110000,delivery_fee:0,total:110000,acceptance_required:false,condition:'Fixture',delivery_address:null,pickup_snapshot:{id:'local',alias:'Punto ficticio',recipient:'Demo',phone:'000',province:'CABA',city:'Buenos Aires',district:'',postal_code:'1000',address:'Av. Ficticia José 100',instructions:'Fixture local',active:true,is_default:true,delivery_provinces:[]}}};
export default function ImporterSecondPreview(){
 const[tab,setTab]=useState(0),[screen,setScreen]=useState('tabs'),[picker,setPicker]=useState(false),[dataset,setDataset]=useState(initial),[notices,setNotices]=useState<Record<string,number>>({}),[fail,setFail]=useState(false),[selected,setSelected]=useState('many'),[ready,setReady]=useState(false),[error,setError]=useState('');
 const cargos:MobileCargo[]=Object.entries(dataset).map(([id,ids])=>({id,title:id==='many'?'Varias ofertas · fixture':id==='one'?'Una oferta · fixture':'Cero ofertas · fixture',route:'Shenzhen, China → Retiro en el deposito del operador en Argentina',weightKg:20,volumeM3:1,offerIds:ids,offerCount:ids.length,hazmatReviewRequired:false}));
 async function inspect(data:Record<string,string[]>){const pairs=await Promise.all(Object.entries(data).map(async([id,ids])=>[id,await seen.inspect(account,id,ids,ids.length)]));setNotices(Object.fromEntries(pairs));}
 useEffect(()=>{let active=true;void AsyncStorage.getItem(datasetKey).then(async raw=>{const data=raw?JSON.parse(raw):initial;if(active){setDataset(data);await inspect(data);setReady(true);}});return()=>{active=false;};},[]);
 async function navigate(index:number){setTab(index);setScreen('tabs');setError('');if(index===1)await inspect(dataset);}
 async function add(){const next={...dataset,many:[...dataset.many,'m-'+Date.now()]};await AsyncStorage.setItem(datasetKey,JSON.stringify(next));setDataset(next);await inspect(next);}
 async function offers(id:string){setError('');try{await loadOfferVisit(async()=>{if(fail)throw Error('Error local al cargar ofertas. El aviso se conserva.');return dataset[id];},ids=>seen.acknowledge(account,id,ids,ids.length));setSelected(id);setScreen('offers');}catch(e){setError((e as Error).message);throw e;}}
 async function reset(){await AsyncStorage.setItem(datasetKey,JSON.stringify(initial));for(const[id,ids]of Object.entries(initial))await seen.acknowledge(account,id,ids,ids.length);setDataset(initial);await inspect(initial);}
 return <View testID="FOURPACK_VISUAL_FIXTURE_BLOCK30_ONLY" style={{flex:1,backgroundColor:colors.bg}}>
 <Pressable accessibilityRole="button" accessibilityLabel="Escenarios visuales" onPress={()=>setPicker(true)} style={{paddingTop:42,paddingBottom:10,backgroundColor:'#F0A65A14'}}><Copy style={{fontSize:10,textAlign:'center',color:colors.yellow}}>VISTA LOCAL FICTICIA · SIN BACKEND · Escenarios</Copy></Pressable>
 {!ready?<Copy>Cargando fixture local…</Copy>:screen==='new'?<Page title="Nueva carga · fixture" back={()=>setScreen('tabs')}><Copy>La navegación fue inmediata. No se publica ningún dato.</Copy></Page>:screen==='offers'?<Page title="Ofertas · fixture" back={()=>void navigate(1)}><Copy>Listado cargado correctamente.</Copy>{dataset[selected].map(id=><Card key={id}><Copy>Agente de carga ficticio · {id}</Copy><Copy>ARS 125.000 · 15 días</Copy></Card>)}</Page>:screen==='tracking'?<TrackingView operation={operation} rating={null} score={5} comment="" onScore={()=>{}} onComment={()=>{}} busy={false} error="" onGuarantee={()=>{}} onComplete={()=>{}} onRate={()=>{}} onEvidence={()=>{}} message="" onMessage={()=>{}} onSend={()=>{}} onRefresh={async()=>{}} onBack={()=>void navigate(2)} onHome={()=>void navigate(0)}/>:<View style={{flex:1}}>
 {tab===0?<HomeView operation={null} cargo={cargos[0]} onNew={()=>setScreen('new')} onOffers={()=>void offers('many')} onTrack={()=>setScreen('tracking')}/>:tab===1?<OpenCargosView cargos={cargos} notices={notices} error={error} onRefresh={()=>void inspect(dataset)} onNew={()=>setScreen('new')} onOffers={offers}/>:tab===2?<Page title="Operaciones"><Card><Copy>Retiro ficticio</Copy><Action label="Ver seguimiento" onPress={()=>setScreen('tracking')}/></Card></Page>:<Page title="Perfil ficticio"><Copy>Sin sesión Auth.</Copy></Page>}
 <FloatingTabs index={tab} onSelect={i=>void navigate(i)}/></View>}
 <Modal visible={picker} transparent animationType="none" onRequestClose={()=>setPicker(false)}><View style={{flex:1,justifyContent:'center',padding:22,backgroundColor:'#000B'}}><Card>
 <Action label="Ir a Inicio" onPress={()=>{setPicker(false);void navigate(0);}}/>
 <Action label="Ir a Cargas" onPress={()=>{setPicker(false);void navigate(1);}}/>
 <Action label="Agregar oferta ficticia" onPress={async()=>{await add();setPicker(false);setTab(1);setScreen('tabs');}}/>
 <Action label={fail?'Permitir carga de ofertas':'Fallar carga de ofertas'} onPress={()=>{setFail(v=>!v);setPicker(false);void navigate(1);}}/>
 <Action label="Reiniciar fixture" onPress={async()=>{await reset();setPicker(false);setTab(1);setScreen('tabs');}}/>
 <Action label="Cerrar escenarios" onPress={()=>setPicker(false)} secondary/>
 </Card></View></Modal></View>;
}
