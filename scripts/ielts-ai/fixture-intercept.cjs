const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const {MockAgent,setGlobalDispatcher}=require('undici');
const fake=new MockAgent(); fake.disableNetConnect(); fake.enableNetConnect('localhost'); fake.enableNetConnect('127.0.0.1');
setGlobalDispatcher(fake);
const options={headers:{authorization:'Bearer vercel_blob_rw_fixture_demo'}};
const mock=fake.get('https://fixture.private.blob.vercel-storage.com');
const makeSession=(token,userId,ttl=3600)=>({tokenHash:crypto.createHash('sha256').update(token).digest('hex'),userId,expiresAt:new Date(Date.now()+ttl*1000).toISOString()});
const users=['fixture_existing','fixture_new'].map((id,i)=>({id,name:'Fixture '+(i+1),email:`fixture${i}@example.test`,role:'user'}));
const sessions=[makeSession('fixture_allowed_session','fixture_existing'),makeSession('fixture_new_session','fixture_new'),makeSession('fixture_expired_session','fixture_existing',-2)];
mock.intercept({...options,path:'/mufa-db.json?cache=0',method:'GET'}).reply(200,JSON.stringify({users,sessions}),{headers:{'Content-Type':'application/json'}}).persist();
for (const filename of fs.readdirSync(path.resolve(__dirname,'../../.ielts-ai-staging/v1'),{recursive:true})) {
  const full=path.join(path.resolve(__dirname,'../../.ielts-ai-staging/v1'),filename);
  if(!fs.statSync(full).isFile())continue;
  mock.intercept({...options,path:'/mufa-ielts-ai/v1/'+filename,method:'GET'}).reply(200,()=>fs.readFileSync(full),{headers:{'content-length':String(fs.statSync(full).size)}}).persist();
}
