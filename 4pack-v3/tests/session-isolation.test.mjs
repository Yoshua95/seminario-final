import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signOutCurrentSession } from '../packages/domain/src/session.mjs';

test('rechazo web y logout móvil conservan las otras sesiones del mismo usuario', async () => {
  const sessions=new Set(['android','web-operator','web-role-rejected']);
  const client=(current)=>({auth:{signOut:async({scope='global'}={})=>{
    if(scope==='global')sessions.clear();else sessions.delete(current);
    return {error:null};
  }}});
  await signOutCurrentSession(client('web-role-rejected'));
  assert.deepEqual([...sessions],['android','web-operator']);
  await signOutCurrentSession(client('android'));
  assert.deepEqual([...sessions],['web-operator']);
});
test('el cierre local devuelve el error del proveedor para poder recuperarse', async()=>{
 const result={error:new Error('Network unavailable')};
 assert.equal(await signOutCurrentSession({auth:{signOut:async()=>result}}),result);
});
