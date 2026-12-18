const S={get:(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const dstr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayStr=()=>dstr(new Date());
const nowISO=()=>{const d=new Date();return `${dstr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>s?new Date(s).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const isOverdue=t=>!t.done&&new Date(t.due)<new Date();
const isToday=t=>t.due.slice(0,10)===todayStr();
const daysLeft=t=>Math.round((new Date(t.due.slice(0,10))-new Date(todayStr()))/864e5);
const PW={high:0,medium:1,low:2},PAL=['#6C63FF','#4285F4','#22c55e','#f59e0b','#ef4444','#14b8a6','#ec4899'];
const rank=l=>[...l].sort((a,b)=>isOverdue(b)-isOverdue(a)||PW[a.priority]-PW[b.priority]||new Date(a.due)-new Date(b.due));
function toast(msg,type='ok'){let c=$('#toasts');if(!c){c=document.createElement('div');c.id='toasts';c.setAttribute('role','status');document.body.append(c)}const e=document.createElement('div');e.className='toast '+type;e.textContent=msg;c.append(e);setTimeout(()=>e.remove(),5000)}
const Auth={session(){try{return JSON.parse(sessionStorage.getItem('spai_s')||localStorage.getItem('spai_s'))}catch{return null}},
require(){const u=this.session();if(!u){location.href='index.html';throw new Error('Not signed in')}if(u.role==='mentor'){location.href='mentor-dashboard.html';throw new Error('Mentor account')}return u},
requireMentor(){const u=this.session();if(!u){location.href='index.html';throw new Error('Not signed in')}if(u.role!=='mentor'){location.href='dashboard.html';throw new Error('Student account')}return u},
logout(){sessionStorage.removeItem('spai_s');localStorage.removeItem('spai_s');try{indexedDB.deleteDatabase('spai-rem')}catch{}location.href='index.html'}};
const key=n=>`spai_${n}_${(Auth.session()||{}).email}`;
function seed(){const d=(o,t)=>{const x=new Date();x.setDate(x.getDate()+o);return dstr(x)+'T'+t};
const mk=(title,subject,priority,o,t,hours,done)=>({id:uid(),title,desc:'',subject,priority,due:d(o,t),remind:o>0?d(o-1,'09:00'):'',hours,done:!!done,doneAt:done?d(o,'12:00'):null,notified:false});
return[mk('Finish calculus problem set','Mathematics','high',0,'18:00',2),mk('Read chapter 5 of Organic Chemistry','Chemistry','medium',0,'21:00',1.5),mk('Write lab report draft','Physics','high',0,'23:00',2),
mk('Physics midterm exam','Physics','high',3,'10:00',3),mk('History essay outline','History','low',5,'17:00',1),mk('Group project slides','Computer Science','medium',7,'14:00',2.5),mk('Vocabulary revision','English','low',-1,'20:00',1),
mk('Algebra worksheet','Mathematics','medium',-1,'12:00',1.5,1),mk('Chemistry flashcards','Chemistry','low',-2,'12:00',1,1),mk('CS lecture notes','Computer Science','medium',-3,'12:00',2,1),mk('Physics reading','Physics','low',-4,'12:00',1.5,1)]}
const Tasks={all(){let t=S.get(key('tasks'),null);if(!t){t=seed();this.save(t)}return t},save(t){S.set(key('tasks'),t)},
add(t){const a=this.all();a.push({id:uid(),done:false,doneAt:null,notified:false,...t});this.save(a)},
update(id,p){this.save(this.all().map(t=>t.id==id?{...t,...p}:t))},remove(id){this.save(this.all().filter(t=>t.id!=id))},
toggle(id){const t=this.all().find(t=>t.id==id);this.update(id,{done:!t.done,doneAt:t.done?null:nowISO()})}};
const Goals={get:()=>S.get(key('goals'),{daily:2,weekly:8,subjects:[]}),set:g=>S.set(key('goals'),g)};
function stats(){const t=Tasks.all(),done=t.filter(x=>x.done).length;return{total:t.length,done,pending:t.length-done,overdue:t.filter(isOverdue).length,pct:t.length?Math.round(done/t.length*100):0,hours:t.filter(x=>x.done).reduce((a,x)=>a+(+x.hours||0),0)}}
const lastDays=n=>[...Array(n)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-(n-1-i));return dstr(d)});
const byDay=days=>days.map(d=>{const c=Tasks.all().filter(x=>x.done&&x.doneAt&&x.doneAt.slice(0,10)===d);return{d,n:c.length,h:c.reduce((a,x)=>a+(+x.hours||0),0)}});
const dayLabel=d=>new Date(d+'T00:00').toLocaleDateString([],{weekday:'short'});
const cards=a=>a.map(([l,v,i])=>`<div class="stat"><i class="fa-solid ${i}"></i><b>${v}</b><span>${l}</span></div>`).join('');
const ring=(p,size=140)=>`<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${p}% complete"><circle cx="60" cy="60" r="52" fill="none" stroke="#e7e4fb" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="#6C63FF" stroke-width="12" stroke-linecap="round" stroke-dasharray="${3.2673*p} 326.73" transform="rotate(-90 60 60)"/><text x="60" y="67" text-anchor="middle" font-size="22" font-weight="700" fill="#1E293B">${p}%</text></svg>`;
const taskRow=(t,edit)=>`<li class="task ${t.done?'done':''} ${isOverdue(t)?'late':''}"><input type="checkbox" class="chk" data-id="${t.id}" ${t.done?'checked':''} aria-label="Complete ${esc(t.title)}"><div class="tx"><b>${esc(t.title)}</b><small>${esc(t.subject)}, due ${fmt(t.due)}</small></div><span class="pri ${t.priority}">${t.priority}</span>${edit?`<button class="btn sm ghost" data-edit="${t.id}">Edit</button><button class="btn sm danger" data-del="${t.id}">Delete</button>`:''}</li>`;
const charts={};
function chart(id,cfg){charts[id]?.destroy();charts[id]=new Chart($('#'+id),cfg)}
function shell(active){const u=Auth.require();
const L=[['dashboard','Dashboard','fa-gauge'],['tasks','Task Management','fa-list-check'],['planner','Study Planner','fa-calendar-check'],['assistant','AI Assistant','fa-robot'],['feedback','Mentor Feedback','fa-comment-dots']];
$('#side').innerHTML=`<div class="brand"><i class="fa-solid fa-graduation-cap"></i> Student Productivity AI</div><nav>${L.map(l=>`<a href="${l[0]}.html" class="${l[0]==active?'on':''}"><i class="fa-solid ${l[2]}"></i>${l[1]}${l[0]=='feedback'?'<span class="nb" id="nbadge" hidden></span>':''}</a>`).join('')}<a href="profile.html" class="${active=='profile'?'on':''}"><i class="fa-solid fa-user-gear"></i>Profile &amp; Settings</a><a href="#" id="logout"><i class="fa-solid fa-right-from-bracket"></i>Logout</a></nav>`;
$('#top').innerHTML=`<button class="btn ghost sm" id="menu" aria-label="Toggle menu"><i class="fa-solid fa-bars"></i></button><span class="who"><i class="fa-solid fa-circle-user"></i> ${esc(u.name)}</span>`;
$('#menu').onclick=()=>$('#side').classList.toggle('open');$('#logout').onclick=e=>{e.preventDefault();Auth.logout()};
Notify.start('student');return u}
document.addEventListener('change',e=>{if(e.target.matches('.chk')){Tasks.toggle(e.target.dataset.id);window.render&&render()}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* Mentor links and student-mentor chat, shared by student and mentor pages (LocalStorage demo). */
const Assign={all:()=>S.get('spai_assign',{}),mentorOf:e=>Assign.all()[e]||null,of:m=>Object.entries(Assign.all()).filter(([,v])=>v===m).map(([k])=>k),
set(e,m){const a=Assign.all();if(m)a[e]=m;else delete a[e];S.set('spai_assign',a)}};
const Chat={k:e=>'spai_chat_'+e,get:e=>S.get(Chat.k(e),[]),
add(e,m){const a=Chat.get(e);a.push({id:uid(),at:new Date().toISOString(),read:false,kind:'msg',...m});S.set(Chat.k(e),a)},
markRead(e,reader){const a=Chat.get(e);let c=false;a.forEach(m=>{if(m.from!==reader&&!m.read){m.read=true;c=true}});if(c)S.set(Chat.k(e),a)},
unread:(e,reader)=>Chat.get(e).filter(m=>m.from!==reader&&!m.read).length};
const bub=(m,v)=>{const L={guidance:'Guidance',feedback:'Feedback',material:'Study material'}[m.kind];
return `<div class="msg-b ${m.from===v?'me':'ai'}">${L?`<span class="klabel">${L}</span>`:''}${m.kind==='material'&&m.title?`<b>${esc(m.title)}</b><br>`:''}${esc(m.text||'').replace(/\n/g,'<br>')}${m.kind==='material'&&/^https?:\/\//i.test(m.url||'')?`<br><a class="mlink" href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.url)}</a>`:''}<time>${fmt(m.at)}</time></div>`};
