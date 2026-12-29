import {Miniflare} from 'miniflare';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const origin='https://qimem-cinema.mickeyas2411.workers.dev';
const fixtureKey='local-test-owner-setup-key';
const txs=new Map();
const mf=new Miniflare({modules:true,scriptPath:'dist/worker.mjs',compatibilityDate:'2026-07-30',compatibilityFlags:['nodejs_compat'],d1Databases:{DB:'test-cinema'},bindings:{APP_ORIGIN:origin,AUTH_SECRET:'local-only-test-secret-with-at-least-32-characters',SETUP_KEY_HASH:crypto.createHash('sha256').update(fixtureKey).digest('hex'),CHAPA_SECRET_KEY:'CHASECK_TEST-local-fixture-only'},outboundService:async req=>{
 const u=new URL(req.url);
 if(u.hostname==='api.chapa.co'&&u.pathname.endsWith('/initialize')){const d=await req.json();txs.set(d.tx_ref,d);return Response.json({status:'success',data:{checkout_url:'https://checkout.chapa.co/pay/'+d.tx_ref}})}
 if(u.hostname==='api.chapa.co'&&u.pathname.includes('/verify/')){const id=u.pathname.split('/').pop(),d=txs.get(id);return Response.json(d?{status:'success',data:{status:'success',currency:'ETB',amount:d.amount,mode:'test',tx_ref:id}}:{status:'failed'})}
 return new Response('Unexpected outbound request',{status:500});
}});
let cookie='';
async function request(path,{method='GET',body,auth=true,headers={}}={}){const r=await mf.dispatchFetch(origin+path,{method,redirect:'manual',headers:{...(method!=='GET'?{'Content-Type':'application/json',Origin:origin}:{}),...(auth&&cookie?{Cookie:cookie}:{}),'cf-connecting-ip':'127.0.0.1',...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});return r}
async function data(path,opts){const r=await request(path,opts);let d;try{d=await r.json()}catch{d=null}return {status:r.status,d,headers:r.headers}}
async function signUp(email,name){const r=await request('/api/auth/sign-up/email',{method:'POST',auth:false,body:{email,name,password:'Local-test-password-123!'}});assert.equal(r.status,200,await r.clone().text());const cookies=r.headers.getSetCookie();cookie=cookies.map(v=>v.split(';')[0]).join('; ');assert.ok(cookie.includes('session_token'));return (await r.json()).user}
try{
const db=await mf.getD1Database('DB');
for(const file of ['migrations/0001-auth.sql','migrations/0002-cinema.sql']){const sql=await fs.readFile(file,'utf8');for(const s of sql.split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(s).run()}
await db.prepare("INSERT INTO workspace VALUES('main',?,0,?)").bind(JSON.stringify({settings:{price:100,commission:10},affiliates:[],campaigns:[]}),new Date().toISOString()).run();
assert.equal((await data('/api/admin/state')).status,401);
assert.equal((await request('/admin.html')).status,302);
const owner=await signUp('owner@example.test','Test Owner');
assert.equal((await data('/api/admin/state')).status,403);
assert.equal((await data('/api/setup',{method:'POST',body:{key:'wrong'}})).status,403);
assert.equal((await data('/api/setup',{method:'POST',body:{key:fixtureKey}})).status,200);
const ownerCookie=cookie;
let state=(await data('/api/admin/state')).d;assert.equal(state.version,0);
const film={id:'12',title:'12',description:'Test film',genre:'Horror',duration:90,price:100,rental_hours:48,status:'draft'};
assert.equal((await data('/api/admin/films',{method:'POST',body:film})).status,200);
assert.equal((await data('/api/films')).d.length,0);
assert.equal((await data('/api/admin/films',{method:'POST',body:{...film,status:'published'}})).status,400);
assert.equal((await data('/api/admin/films',{method:'POST',body:{...film,status:'published',video_url:'https://example.invalid/video.mp4'}})).status,200);
assert.equal((await data('/api/films')).d[0].video_url,undefined);
state.affiliates=[{id:'a',name:'Creator',slug:'creator',rate:12,active:true}];
state.campaigns=[{id:'c',name:'Premiere',code:'PREMIERE12',kind:'promo',discountType:'percent',value:12,affiliate:'a',film:'12',limit:1,perCustomer:1,min:0,expires:'',active:true}];
assert.equal((await data('/api/admin/state',{method:'PUT',body:state})).status,200);
assert.equal((await data('/api/admin/state',{method:'PUT',body:state})).status,409);
assert.equal((await data('/api/admin/state',{method:'PUT',body:{...state,version:1},headers:{Origin:'https://evil.invalid'}})).status,403);
assert.equal((await data('/api/quote',{method:'POST',body:{film:'12',code:'premiere12'}})).d.net,88);
assert.equal((await data('/api/play?film=12')).status,403);
const customer=await signUp('viewer@example.test','Test Viewer');
const customerCookie=cookie;
assert.equal((await data('/api/admin/state')).status,403);
assert.equal((await data('/api/setup',{method:'POST',body:{key:fixtureKey}})).status,409);
const checkout=await data('/api/checkout',{method:'POST',body:{film:'12',code:'PREMIERE12'}});
assert.equal(checkout.status,200,JSON.stringify(checkout.d));
let os=(await data('/api/orders')).d;assert.equal(os.length,1);assert.equal(os[0].status,'pending');
assert.equal((await data('/api/play?film=12')).status,403);
assert.equal((await data('/api/checkout',{method:'POST',body:{film:'12',code:'PREMIERE12'}})).status,400);
const originalAmount=txs.get(checkout.d.id).amount;txs.get(checkout.d.id).amount='1.00';
assert.equal((await data('/api/orders/'+checkout.d.id+'/verify',{method:'POST',body:{}})).status,409);
assert.equal((await data('/api/play?film=12')).status,403);
txs.get(checkout.d.id).amount=originalAmount;
assert.equal((await data('/api/orders/'+checkout.d.id+'/verify',{method:'POST',body:{status:'paid',amount:0}})).d.status,'paid');
assert.equal((await data('/api/play?film=12')).status,200);
assert.equal((await data('/api/orders/'+checkout.d.id+'/verify',{method:'POST',body:{}})).d.status,'paid');
cookie=ownerCookie;
let snapshot=(await data('/api/admin/state')).d;
assert.equal(snapshot.orders[0].net,88);assert.equal(snapshot.orders[0].commission,10.56);assert.equal(snapshot.orders[0].status,'Paid');
assert.equal((await data('/api/orders/'+checkout.d.id+'/verify',{method:'POST',body:{}})).status,404);
cookie=customerCookie;
assert.equal((await data('/api/auth/sign-out',{method:'POST',body:{}})).status,200);
assert.equal((await data('/api/me')).status,401);
console.log('PASS · native D1 auth, owner claim, unauthorized access, CSRF, film publishing, version conflict, discount limits, provider-verified checkout, ticket entitlement, idempotency and logout');
}finally{await mf.dispose()}
