/* Shared-data sync: keeps this browser's LocalStorage mirrored with server.js so students and mentors
   on different devices see the same tasks, messages, reviews and assignments. Must load before storage.js. */
(()=>{const ls=window.localStorage,P=Storage.prototype,rawSet=P.setItem,rawRem=P.removeItem;
const sync=k=>/^spai_/.test(k)&&k!=='spai_s'&&!/^spai_nbar_/.test(k);
const pending={};let online=false;
const post=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),keepalive:true});
function push(k,v){pending[k]=(pending[k]||0)+1;
post('/api/set',{key:k,value:v}).then(r=>r.json()).then(r=>{if(pending[k]===1&&typeof r.value==='string'&&ls.getItem(k)!==r.value){rawSet.call(ls,k,r.value);fire(k)}}).catch(()=>{}).finally(()=>{pending[k]--;if(!pending[k])delete pending[k]})}
function fire(k){try{dispatchEvent(new StorageEvent('storage',{key:k,storageArea:ls}))}catch{}}
P.setItem=function(k,v){rawSet.call(this,k,v);if(this===ls&&online&&sync(k))push(k,String(v))};
P.removeItem=function(k){rawRem.call(this,k);if(this===ls&&online&&sync(k)){pending[k]=(pending[k]||0)+1;post('/api/remove',{key:k}).catch(()=>{}).finally(()=>{pending[k]--;if(!pending[k])delete pending[k]})}};
function apply(d,first){const ch=[];
for(const k in d){if(!sync(k)||pending[k])continue;if(ls.getItem(k)!==d[k]){rawSet.call(ls,k,d[k]);ch.push(k)}}
for(let i=ls.length-1;i>=0;i--){const k=ls.key(i);if(k&&sync(k)&&!(k in d)&&!pending[k]){rawRem.call(ls,k);ch.push(k)}}
return ch}
try{const x=new XMLHttpRequest();x.open('GET','/api/data',false);x.send();
if(x.status===200){const d=JSON.parse(x.responseText);online=true;
if(!Object.keys(d).length){for(let i=0;i<ls.length;i++){const k=ls.key(i);if(sync(k))push(k,ls.getItem(k))}}else apply(d,true)}}catch{}
if(online){const poll=()=>{if(document.hidden)return;fetch('/api/data',{cache:'no-store'}).then(r=>r.json()).then(d=>apply(d).forEach(fire)).catch(()=>{})};
setInterval(poll,2500);document.addEventListener('visibilitychange',poll)}
window.SYNC_ONLINE=()=>online})();
