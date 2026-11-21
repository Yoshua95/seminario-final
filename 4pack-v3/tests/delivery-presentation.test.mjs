import{test}from'node:test';import assert from'node:assert/strict';import{operationDeliveryPresentation as present}from'../packages/domain/src/delivery-presentation.mjs';
const original='Shenzhen, Guangdong, China → Retiro en el deposito del operador en Argentina';
test('OP-1002: acuerdo home prevalece sobre pedido original de retiro sin modificar datos',()=>{
 const agreement={agreed_mode:'home',total:125000,currency:'ARS',delivery_address:{city:'Cordoba',province:'Córdoba',address:'Domicilio ficticio 789',postal_code:'5000'},pickup_snapshot:{city:'Buenos Aires',province:'CABA'}};
 const before=JSON.stringify(agreement),value=present(original,agreement);
 assert.equal(value.modeLabel,'Envío a domicilio');assert.equal(value.route,'Shenzhen, Guangdong, China → Envío a domicilio · Cordoba, Córdoba, Argentina');assert.ok(!value.route.includes('Retiro'));assert.equal(JSON.stringify(agreement),before);assert.equal(agreement.total,125000);
});
test('retiro usa localidad del deposito, no domicilio original del importador',()=>{
 const value=present('Shenzhen → Córdoba',{agreed_mode:'pickup',pickup_snapshot:{city:'Buenos Aires',province:'CABA'},delivery_address:{city:'Córdoba',province:'Córdoba'}});
 assert.equal(value.route,'Shenzhen → Retiro en el depósito del operador · Buenos Aires, CABA, Argentina');
});
test('historicos sin acuerdo mantienen ruta exacta; acuerdo incompleto no inventa destino',()=>{
 for(const a of[null,undefined,{}])assert.equal(present(original,a).route,original);
 assert.equal(present(original,{agreed_mode:'home',delivery_address:null}).route,'Shenzhen, Guangdong, China → Envío a domicilio · Destino pendiente de revisión');
 assert.equal(present(null,null).route,'');
});
