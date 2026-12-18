/* Shared data server for Student Productivity AI. No dependencies: run with `node server.js`.
   Stores all app data in data.json so students and mentors on different devices see the same data.
   DEMO-LEVEL: passwords are only base64 encoded by the front end. Add real auth before real use. */
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000,ROOT=__dirname,DB=path.join(process.env.DATA_DIR||ROOT,'data.json');
let data={};try{data=JSON.parse(fs.readFileSync(DB,'utf8'))}catch{}
let timer=null;const save=()=>{clearTimeout(timer);timer=setTimeout(()=>fs.writeFile(DB+'.tmp',JSON.stringify(data),e=>{if(!e)fs.rename(DB+'.tmp',DB,()=>{})}),200)};
const ok=k=>/^spai_/.test(k)&&k!=='spai_s'&&!/^spai_nbar_/.test(k);
const parse=v=>{try{return JSON.parse(v)}catch{return undefined}};
/* Keys that both sides append to are merged, so two people writing at the same time do not erase each other. */
function merge(key,oldS,newS){const o=parse(oldS),n=parse(newS);if(o===undefined||n===undefined)return newS;
if(/^spai_chat_/.test(key)&&Array.isArray(o)&&Array.isArray(n)){const m=new Map();[...o,...n].forEach(x=>{const p=m.get(x.id);m.set(x.id,p?{...p,...x,read:!!(p.read||x.read)}:x)});return JSON.stringify([...m.values()].sort((a,b)=>(a.at||'').localeCompare(b.at||'')))}
if(key==='spai_users'&&Array.isArray(o)&&Array.isArray(n)){const m=new Map();o.forEach(x=>m.set(x.email,x));n.forEach(x=>m.set(x.email,{...m.get(x.email),...x}));return JSON.stringify([...m.values()])}
return newS}
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
const body=req=>new Promise((res,rej)=>{let b='',n=0;req.on('data',c=>{n+=c.length;if(n>15e6){rej(new Error('too big'));req.destroy()}else b+=c});req.on('end',()=>res(b))});
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))};
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x');
if(u.pathname==='/api/data'&&req.method==='GET')return send(res,200,data);
if(u.pathname==='/api/set'&&req.method==='POST'){try{const{key,value}=JSON.parse(await body(req));if(!ok(key)||typeof value!=='string')return send(res,400,{error:'bad key'});
data[key]=key in data?merge(key,data[key],value):value;save();return send(res,200,{value:data[key]})}catch{return send(res,400,{error:'bad request'})}}
if(u.pathname==='/api/remove'&&req.method==='POST'){try{const{key}=JSON.parse(await body(req));if(ok(key)){delete data[key];save()}return send(res,200,{})}catch{return send(res,400,{error:'bad request'})}}
let p=decodeURIComponent(u.pathname);if(p==='/')p='/index.html';const f=path.join(ROOT,path.normalize(p));
if(!f.startsWith(ROOT)||/server\.js$|data\.json|package\.json$/.test(f)){res.writeHead(404);return res.end('Not found')}
fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(b)})
}).listen(PORT,'0.0.0.0',()=>console.log(`Open http://localhost:${PORT}  (other devices: http://<this computer's IP>:${PORT})`));
