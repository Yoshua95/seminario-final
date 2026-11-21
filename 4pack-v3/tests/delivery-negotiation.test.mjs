import{test,before,after}from'node:test';import assert from'node:assert/strict';import{readFile,readdir}from'node:fs/promises';import{randomUUID}from'node:crypto';
import{createLocalDatabase,asUser,demoUsers as users}from'../scripts/local-database.mjs';import assets from'../apps/web/src/features/operator/demo-sql.json'with{type:'json'};import{quoteFixture}from'./quote-fixture.mjs';
import{validateArgentinaAddress,validateChinaPlan,destinationPayload}from'../packages/domain/src/china-origin.mjs';
let db,oldCargo,oldOffer,oldOperation;const warehouse={},depot={};const migration='20261121002355_argentina_delivery_requests.sql';
const q=(actor,sql,args=[])=>asUser(db,users[actor]??actor,sql,args);
const address={province:'Córdoba',city:'Córdoba',address:'Domicilio ficticio José 123',postal_code:'X5000ABC'};
const plan=(mode='pickup')=>({version:2,destination_schema:2,sender_type:'agent',sender_name:'Remitente ficticio 王',kind:'agent',handoff:'agent_sends',origin:{province:'Guangdong',city:'Shenzhen',address:'深圳市 Futian José 12'},destination:destinationPayload(mode,address),measurements:{weight_kg:20.5,volume_m3:.45,packages:2}});
const cn={alias:'China DEMO',recipient:'王',phone:'000000000',province:'Guangdong',city:'Shenzhen',district:'',postal_code:'000000',address_zh:'深圳市 Futian 12',instructions:'Solo ensayo ficticio',active:true,is_default:true};
const ar={alias:'Retiro CABA DEMO',recipient:'Demo',phone:'000000000',province:'CABA',city:'Buenos Aires',address:'Depósito ficticio 111',instructions:'Solo ensayo',delivery_provinces:['Córdoba','CABA'],active:true,is_default:true};
before(async()=>{
 db=await createLocalDatabase();await db.exec('alter table auth.users add column if not exists email_confirmed_at timestamptz default now()');
 const files=(await readdir(new URL('../supabase/migrations/',import.meta.url))).filter(n=>n.endsWith('.sql')&&!Object.hasOwn(assets.migrations,n)).sort();
 for(const name of files.filter(n=>n<migration))await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));
 for(const[actor,tax,services]of[['operator','30712345671',['international_transport']],['competitor','20123456786',['international_transport','domestic_delivery']]]){
  await db.query("update public.operator_profiles set verification_status='pending' where user_id=$1",[users[actor]]);
  await q(actor,'select public.submit_company_application($1,$2::jsonb)',[randomUUID(),JSON.stringify({company_name:'Empresa DEMO '+actor,tax_id:tax,origin:'China',destination:'Argentina',services,modes:['air'],document_ids:[],description:'Pruebas de entrega'})]);
  await q('admin',"select public.admin_review_company($1,'approved','Aprobacion ficticia del ensayo',$2::jsonb,$3)",[users[actor],JSON.stringify({identity:true,company:true,documents:true}),randomUUID()]);
  warehouse[actor]=(await q(actor,'select public.save_china_warehouse($1,$2::jsonb) id',[randomUUID(),JSON.stringify(cn)])).rows[0].id;
  depot[actor]=(await q(actor,'select public.save_argentina_depot($1,$2::jsonb) id',[randomUUID(),JSON.stringify(ar)])).rows[0].id;
 }
 const oldPlan=plan('home');delete oldPlan.destination.postal_code;delete oldPlan.destination_schema;
 oldCargo=await publish(oldPlan);oldOffer=await submit(oldCargo,'operator');oldOperation=await award(oldOffer,true);
 for(const name of files.filter(n=>n>=migration))await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));
});after(()=>db?.close());
async function publish(p=plan(),key=randomUUID()){
 const payload={title:'Carga B25',description:'Textiles ficticios',category:'Otro',preferred_mode:'air',fob_usd:1100,origin_plan:p};
 const id=(await q('importer','select public.prepare_cargo_publication($1,$2::jsonb) id',[key,JSON.stringify(payload)])).rows[0].id;await q('importer','select public.publish_cargo($1)',[id]);return id;
}
function quote(actor='operator',home=false,changes={}){const core=quoteFixture({mode:'air',currency:'ARS',amount:home?'125000':'100000',services:home?['international_transport','domestic_delivery']:['international_transport']});delete core.working_capital_amount;delete core.working_capital_currency;return{...core,china_warehouse_id:warehouse[actor],receiving_conditions:'Recepción ficticia acordada',argentina_depot_id:depot[actor],destination_mode:home?'home':'pickup',import_fee:'100000',delivery_fee:home?'25000':'0',home_address_confirmed:home,...changes};}
async function submit(cargo,actor='operator',home=false,changes={},extra={}){return(await q(actor,"select public.quote_command('submit',$1::jsonb) r",[JSON.stringify({cargo_id:cargo,submission_key:randomUUID(),quote:quote(actor,home,changes),...extra})])).rows[0].r.id;}
async function command(actor,offer,command,payload={},key=randomUUID()){return(await q(actor,'select public.offer_delivery_command($1,$2,$3,$4::jsonb) id',[key,command,offer,JSON.stringify(payload)])).rows[0].id;}
async function award(offer,accepted=false){await db.exec('update public.mp_test_settings set enabled=true');try{return(await q('importer','select public.award_offer_for_test_checkout($1,$2) id',[offer,accepted])).rows[0].id;}finally{await db.exec('update public.mp_test_settings set enabled=false');}}
test('retiro sin domicilio y cambio desde envio excluyen los cuatro campos; mensajes por campo',async()=>{
 assert.deepEqual(destinationPayload('pickup',address),{delivery_mode:'pickup'});assert.equal(validateChinaPlan(plan()),null);
 for(const field of['province','city','address','postal_code']){const a={...address,[field]:''};assert.ok(validateArgentinaAddress(a));const p=plan('home');p.destination={...a,delivery_mode:'home'};await assert.rejects(publish(p),/provincia|localidad|direccion|postal/);}
 const id=await publish({...plan(),destination:{delivery_mode:'pickup',...address}}),c=(await db.query('select origin_plan,destination from public.cargo_requests where id=$1',[id])).rows[0];
 assert.deepEqual(c.origin_plan.destination,{delivery_mode:'pickup'});assert.match(c.destination,/Retiro en el deposito del operador en Argentina/);assert.equal((await db.query('select * from public.cargo_delivery_addresses where cargo_id=$1',[id])).rows.length,0);
});
test('domicilio completo separado del catalogo; solo importador y operador habilitado cotizando pueden leerlo',async()=>{
 const id=await publish(plan('home')),c=(await q('operator','select origin_plan from public.cargo_requests where id=$1',[id])).rows[0];assert.ok(!JSON.stringify(c).includes(address.address));assert.ok(!JSON.stringify(c).includes(address.postal_code));
 assert.deepEqual((await q('importer','select address from public.cargo_delivery_addresses where cargo_id=$1',[id])).rows[0].address,address);
 assert.equal((await q('competitor','select * from public.cargo_delivery_addresses where cargo_id=$1',[id])).rows.length,0);
 assert.deepEqual((await q('competitor','select public.operator_cargo_delivery_address($1) a',[id])).rows[0].a,address);
 await assert.rejects(q('operator','select public.operator_cargo_delivery_address($1)',[id]),/habilitado/);
 const f=await submit(id,'competitor',true);assert.equal((await db.query('select total from public.offer_destination_terms where offer_id=$1',[f])).rows[0].total,'125000.00');
});
test('retiro muestra localidad del deposito y operador sin habilitacion no puede cotizar envio',async()=>{
 const id=await publish(),f=await submit(id);const summary=(await q('importer','select public.china_offer_summaries($1) s',[id])).rows[0].s[0].destination;
 assert.equal(summary.pickup_summary.province,'CABA');assert.equal(summary.pickup_summary.city,'Buenos Aires');assert.equal(summary.can_offer_delivery,false);
 await assert.rejects(submit(id,'operator',true),/domicilio/);await assert.rejects(command('operator',f,'invite'),/habilitado/);
});
test('solicitud Cordoba a operador de CABA no modifica oferta, no genera operacion ni pago y es privada/idempotente',async()=>{
 const id=await publish(),f=await submit(id,'competitor'),key=randomUUID(),r=await command('importer',f,'request',{address},key);
 assert.equal(await command('importer',f,'request',{address},key),r);
 assert.equal((await q('competitor','select * from public.offer_delivery_requests where id=$1',[r])).rows.length,1);assert.equal((await q('operator','select * from public.offer_delivery_requests where id=$1',[r])).rows.length,0);
 const stored=(await db.query('select status,total_usd from public.offers where id=$1',[f])).rows[0];assert.equal(stored.status,'submitted');assert.equal(stored.total_usd,'100000.00');
 assert.equal((await db.query('select * from public.operations where cargo_id=$1',[id])).rows.length,0);await assert.rejects(award(f),/pendiente/);
 await assert.rejects(command('operator',f,'request',{address}),/ajena/);await assert.rejects(q('competitor',"update public.offer_delivery_requests set address='{}' where id=$1",[r]),/permission denied/);
});
test('alternativa del operador espera domicilio, luego revision sellada invalida oferta anterior y usa total servidor',async()=>{
 const id=await publish(),f=await submit(id,'competitor'),invite=await command('competitor',f,'invite');assert.equal((await db.query('select status,address from public.offer_delivery_requests where id=$1',[invite])).rows[0].status,'awaiting_address');
 await assert.rejects(submit(id,'competitor',true,{}, {replaces_offer_id:f,delivery_request_id:invite}),/solicitud/);
 assert.equal(await command('importer',f,'request',{address}),invite);
 await assert.rejects(submit(id,'competitor',true,{amount:'1'},{replaces_offer_id:f,delivery_request_id:invite}),/total/);
 await assert.rejects(submit(id,'competitor',true,{home_address_confirmed:false},{replaces_offer_id:f,delivery_request_id:invite}),/domicilio/);
 const payload={cargo_id:id,submission_key:randomUUID(),replaces_offer_id:f,delivery_request_id:invite,quote:quote('competitor',true)};delete payload.quote.amount;
 const v=(await q('competitor',"select public.quote_command('submit',$1::jsonb) r",[JSON.stringify(payload)])).rows[0].r.id;assert.equal((await q('competitor',"select public.quote_command('submit',$1::jsonb) r",[JSON.stringify(payload)])).rows[0].r.id,v);
 assert.equal((await db.query('select count(*)::int n from public.offers where replaces_offer_id=$1',[f])).rows[0].n,1);assert.equal((await db.query('select status from public.offers where id=$1',[f])).rows[0].status,'withdrawn');
 await assert.rejects(award(f),/reemplazada/);
 const op=await award(v);assert.equal(await award(v),op);const contract=(await db.query('select content from public.operation_contract_snapshots where operation_id=$1',[op])).rows[0].content;
 assert.equal(Number(contract.quote.amount),125000);const agreement=(await db.query('select content from public.operation_destination_terms where operation_id=$1',[op])).rows[0].content;
 assert.deepEqual(agreement.delivery_address,address);assert.equal(agreement.total,125000);assert.equal(agreement.agreed_mode,'home');
 const checkout=(await db.query('select public.claim_mp_test_checkout($1,$2) r',[users.importer,op])).rows[0].r;assert.equal(Number(checkout.amount),125000);assert.equal(checkout.currency,'ARS');
 await assert.rejects(command('importer',v,'request',{address}),/cambios/);
});
test('cancelar o rechazar permite aceptar retiro original; no se cobra adicional solicitado',async()=>{
 for(const actor of['importer','competitor']){const id=await publish(),f=await submit(id,'competitor');await command('importer',f,'request',{address});await command(actor,f,actor==='importer'?'cancel':'decline');const op=await award(f);assert.equal(Number((await db.query('select content from public.operation_destination_terms where operation_id=$1',[op])).rows[0].content.total),100000);}
});
test('historial B24 mantiene plan, contrato y oferta aceptada; funciones privadas no ejecutables anon',async()=>{
 assert.equal((await db.query('select origin_plan from public.cargo_requests where id=$1',[oldCargo])).rows[0].origin_plan.destination.address,address.address);assert.equal(await award(oldOffer,true),oldOperation);
 assert.equal((await db.query('select content from public.operation_destination_terms where operation_id=$1',[oldOperation])).rows[0].content.total,100000);
 const result=await db.query("select count(*)::int n from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef and has_function_privilege('anon',p.oid,'EXECUTE')");assert.equal(result.rows[0].n,0);
});
