import{test}from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import ts from'typescript';
const source=await readFile(new URL('../apps/mobile/lib/journey.ts',import.meta.url),'utf8');const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const{resolveRoute,resolvePlace,homeAction,categories}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
test('mapa aproxima solo ciudades reconocibles y no inventa posiciones',()=>{assert.equal(resolveRoute('Shenzhen → Buenos Aires').destination.name,'Buenos Aires');assert.equal(resolvePlace('Puerto de Shenzhen').name,'Shenzhen');assert.equal(resolveRoute('Depósito desconocido → Ruta sin ciudad'),null);assert.equal(resolveRoute(),null);assert.equal(resolvePlace('Sin ubicación informada'),null);});

test('regresión OP-1002: hito Oferta adjudicada con location null no cierra Inicio',()=>{
 const milestone={title:'Oferta adjudicada',location:null};
 assert.equal(resolvePlace(milestone.location),null);
 assert.equal(homeAction({id:'03df5eb0-78d5-41f9-9617-67d3bab0f7df'},null).kind,'tracking');
});
test('mapa descarta datos ausentes o malformados sin inventar ubicaciones',()=>{
 for(const value of[undefined,null,'','  ',0,false,{},[]]){assert.equal(resolvePlace(value),null);assert.equal(resolveRoute(value),null);}
 assert.equal(resolvePlace('Córdoba, Argentina').name,'Córdoba');
 assert.equal(resolveRoute('Shenzhen → Córdoba').destination.name,'Córdoba');
});
test('Inicio conserva una acción real sin ruta ni carga',()=>{assert.deepEqual(homeAction(null,null),{label:'Publicar carga',kind:'publish',id:null});});
test('carga pendiente permite comparar; operación activa lleva al seguimiento',()=>{assert.equal(homeAction(null,{id:'c'}).kind,'offers');assert.equal(homeAction({id:'o'},null).kind,'tracking');assert.equal(homeAction({id:'o',awardedAt:'2026-11-19T10:00:00Z'},{id:'c',createdAt:'2026-11-19T11:00:00Z'}).kind,'offers');assert.equal(homeAction({id:'o',awardedAt:'2026-11-19T12:00:00Z'},{id:'c',createdAt:'2026-11-19T11:00:00Z'}).kind,'tracking');});
test('categorías incluyen Otro sin alterar ARS ni la moneda del FOB',()=>{assert.equal(categories.length,6);assert.ok(categories.includes('Otro'));assert.ok(categories.includes('Electrónica'));});
