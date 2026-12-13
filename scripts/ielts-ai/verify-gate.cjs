const assert=require('node:assert/strict');
const base='http://localhost:'+process.env.MUFA_FIXTURE_PORT, prefix='/api/ielts/assets/v1/';
const assets=['speaking-worker.mjs','feedback.mjs','runtime/ort-wasm-simd-threaded.jsep.wasm','models/Xenova/whisper-tiny.en/onnx/encoder_model_quantized.onnx'];
const get=(path,token)=>fetch(base+path,{headers:token?{cookie:'mufa_session='+token}:{}});
(async()=>{
 const allowed='fixture_allowed_session';
 const {canUseIeltsAi}=await import('../../app/lib/ieltsAccess.js');
 assert.equal(canUseIeltsAi({email:'fixture0@example.test',role:'admin'}),false);
 assert.equal(canUseIeltsAi({id:'fixture_new',role:'user'}),true);
 for (const test of [null,'fixture_expired_session','invalid']) {
   const access=await get('/api/ielts/access',test);assert.deepEqual(await access.json(),{enabled:false});
   for (const asset of assets) {const r=await get(prefix+asset,test);assert.equal(r.status,404);assert.match(r.headers.get('cache-control'),/private.*no-store/);assert.equal((await r.arrayBuffer()).byteLength,0);}
 }
 for (const token of [allowed,'fixture_new_session']) {
   assert.deepEqual(await (await get('/api/ielts/access',token)).json(),{enabled:true});
   assert.equal((await get(prefix+assets[0],token)).status,200);
 }
 for (const [asset,min,type] of [[assets[0],1000,/javascript/],[assets[1],500,/javascript/],[assets[2],21000000,/wasm/],[assets[3],10000000,/octet-stream/]]) {
  const r=await get(prefix+asset,allowed);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),type);assert.match(r.headers.get('cache-control'),/private.*no-store/); assert.equal(r.headers.get('cross-origin-resource-policy'),'same-origin');assert.equal(r.headers.get('location'),null);assert.ok((await r.arrayBuffer()).byteLength>=min);
  if(asset===assets[0])assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);
 }
 for (const asset of ['mufa-db.json','constructor','__proto__','runtime/nonexistent.wasm']) assert.equal((await get(prefix+asset,allowed)).status,404);
 for (const asset of assets) assert.equal((await get('/ielts-ai/v1/'+asset,allowed)).status,404);
 console.log('PASS: actual Next session resolution, existing and ordinary signed-in access, signed-out/expired/invalid denial, no static mirrors, exact path checks, protected asset streams (10/21 MB), no-store, same-origin and CSP. Blob requests routed to local fixtures only.');
})().catch(e=>{console.error(e);process.exit(1)});
