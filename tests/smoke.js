/* Smoke tests – Node built-ins only, no install needed. Run: npm test */
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.join(__dirname,'..');let pass=0,fail=0;
const ok=(c,m)=>{c?pass++:fail++;console.log((c?'  PASS  ':'  FAIL  ')+m)};
/* 1. every local file referenced by an HTML page exists */
console.log('Page references');
for(const f of fs.readdirSync(ROOT).filter(f=>f.endsWith('.html'))){
  const h=fs.readFileSync(path.join(ROOT,f),'utf8');
  const refs=[...h.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(m=>m[1]).filter(r=>!/^(https?:|mailto:|data:)/.test(r)&&!r.endsWith('.html'));
  const missing=refs.filter(r=>!fs.existsSync(path.join(ROOT,r)));
  ok(!missing.length,f+(missing.length?' missing: '+missing.join(', '):' ('+refs.length+' local references)'));
}
/* 2. API tests against a real server instance */
const PORT=3900+Math.floor(Math.random()*90),DIR=fs.mkdtempSync(path.join(os.tmpdir(),'spai-'));
const call=(m,p,b)=>new Promise(r=>{const q=http.request({port:PORT,path:p,method:m,headers:{'Content-Type':'application/json'}},s=>{let t='';s.on('data',c=>t+=c);s.on('end',()=>r({s:s.statusCode,t}))});q.on('error',()=>r({s:0,t:''}));q.end(b?JSON.stringify(b):undefined)});
(async()=>{
  const srv=spawn('node',['server.js'],{cwd:ROOT,env:{...process.env,PORT,DATA_DIR:DIR},stdio:'ignore'});
  for(let i=0;i<30;i++){if((await call('GET','/api/data')).s===200)break;await new Promise(r=>setTimeout(r,100))}
  console.log('Server API');
  let r=await call('GET','/api/data');ok(r.s===200&&r.t==='{}','GET /api/data starts empty');
  r=await call('POST','/api/set',{key:'spai_tasks_a@x.com',value:'[1]'});ok(r.s===200,'POST /api/set stores a key');
  r=await call('POST','/api/set',{key:'hack',value:'x'});ok(r.s===400,'keys outside the spai_ namespace are rejected');
  r=await call('POST','/api/set',{key:'spai_s',value:'x'});ok(r.s===400,'session key is never stored on the server');
  await call('POST','/api/set',{key:'spai_chat_a@x.com',value:JSON.stringify([{id:'1',at:'2026-01-01T10:00:00Z',text:'hi'}])});
  r=await call('POST','/api/set',{key:'spai_chat_a@x.com',value:JSON.stringify([{id:'2',at:'2026-01-01T10:01:00Z',text:'hello'}])});
  ok(JSON.parse(JSON.parse(r.t).value).length===2,'concurrent chat messages are merged, not overwritten');
  await call('POST','/api/set',{key:'spai_users',value:JSON.stringify([{email:'a@x.com',name:'A'}])});
  r=await call('POST','/api/set',{key:'spai_users',value:JSON.stringify([{email:'b@x.com',name:'B'}])});
  ok(JSON.parse(JSON.parse(r.t).value).length===2,'user records are merged by email');
  await call('POST','/api/remove',{key:'spai_tasks_a@x.com'});
  r=await call('GET','/api/data');ok(!('spai_tasks_a@x.com' in JSON.parse(r.t)),'POST /api/remove deletes a key');
  console.log('Static files and security');
  r=await call('GET','/');ok(r.s===200&&/<html/i.test(r.t),'landing page is served');
  r=await call('GET','/server.js');ok(r.s===404,'server.js is not downloadable');
  r=await call('GET','/data.json');ok(r.s===404,'data.json is not downloadable');
  r=await call('GET','/..%2f..%2fetc%2fpasswd');ok(r.s===404,'path traversal is blocked');
  srv.kill();fs.rmSync(DIR,{recursive:true,force:true});
  console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})();
