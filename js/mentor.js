/* Mentor side: data helpers, progress metrics, demo data and page shell.
   Everything is read from the same LocalStorage the student pages write to. */
const me=Auth.requireMentor();
const enc=p=>btoa(unescape(encodeURIComponent(p)));// demo only, NOT real security
const DEMO_MENTOR='mentor@studymate.com';
const Users={all:()=>S.get('spai_users',[]),by:e=>Users.all().find(u=>u.email===e),students:()=>Users.all().filter(u=>(u.role||'student')==='student')};
const tasksOf=e=>S.get('spai_tasks_'+e,[]),profOf=e=>S.get('spai_profile_'+e,{}),photoOf=e=>{const p=S.get('spai_photo_'+e,'');return /^data:image\//.test(p)?p:''};
const RV={get:e=>S.get('spai_rev_'+e,{}),set:(e,id,r)=>S.set('spai_rev_'+e,{...RV.get(e),[id]:r})};
const MG={get:e=>({goals:[],targets:[],sched:[],...S.get('spai_mg_'+e,{})}),set:(e,v)=>S.set('spai_mg_'+e,v)};
const RP={get:()=>S.get('spai_rp_'+me.email,[]),set:v=>S.set('spai_rp_'+me.email,v)};
const myStudents=()=>Assign.of(me.email).map(Users.by).filter(Boolean);
const unassigned=()=>Users.students().filter(s=>!Assign.mentorOf(s.email));
const getS=e=>myStudents().find(s=>s.email===e);
const qs=n=>new URLSearchParams(location.search).get(n)||'';
const dOnly=s=>s.slice(0,10),fmtD=d=>new Date(d+'T00:00').toLocaleDateString([],{month:'short',day:'numeric'});
const initials=n=>n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const avatar=s=>{const p=photoOf(s.email);return `<span class="av sm"${p?` style="background-image:url('${p}')"`:''}>${p?'':esc(initials(s.name))}</span>`};
const sumH=l=>l.reduce((a,t)=>a+(+t.hours||0),0);
const doneOn=(T,d)=>T.filter(x=>x.done&&x.doneAt&&dOnly(x.doneAt)===d);
const dayStats=(emails,days)=>days.map(d=>{const c=emails.flatMap(e=>doneOn(tasksOf(e),d));return{d,n:c.length,h:sumH(c)}});
const weekStats=(emails,n)=>{const days=lastDays(n*7);return[...Array(n)].map((_,i)=>{const ds=days.slice(i*7,i*7+7),c=emails.flatMap(e=>ds.flatMap(d=>doneOn(tasksOf(e),d)));return{label:fmtD(ds[0]),n:c.length,h:sumH(c)}})};
function metrics(e){const T=tasksOf(e),done=T.filter(t=>t.done),pend=T.filter(t=>!t.done),od=pend.filter(isOverdue),rate=T.length?Math.round(done.length/T.length*100):0;
const onT=done.filter(t=>t.doneAt&&t.doneAt<=t.due).length,ot=done.length?Math.round(onT/done.length*100):0,wk=lastDays(7),wkDone=done.filter(t=>t.doneAt&&wk.includes(dOnly(t.doneAt)));
const last=done.map(t=>t.doneAt).filter(Boolean).sort().pop(),idle=last?Math.round((new Date(todayStr())-new Date(dOnly(last)))/864e5):null;
let streak=0;for(const d of [...lastDays(60)].reverse()){if(doneOn(T,d).length)streak++;else if(d!==todayStr())break}
const reasons=[];if(od.length>=2)reasons.push(`${od.length} overdue tasks`);if(T.length>=5&&rate<30)reasons.push(`Low completion (${rate}%)`);
if(pend.length&&(idle===null||idle>=7))reasons.push(idle===null?'No work completed yet':`No activity for ${idle} days`);
const rv=RV.get(e);return{T,done,pend,od,rate,ot,hours:sumH(done),wkDone,wkHours:sumH(wkDone),idle,streak,score:T.length?Math.round(.7*rate+.3*ot):0,reasons,behind:reasons.length>0,active:wkDone.length>0,toReview:done.filter(t=>!rv[t.id]).length}}
const status=m=>m.behind?['Needs support','late']:m.active?['Active','']:['Inactive','idle'];
const bar=p=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
const rowsOf=emails=>emails.map(e=>{const s=Users.by(e);return s?{s,m:metrics(e)}:null}).filter(Boolean);
function say2(e,text,kind='msg',extra={}){Chat.add(e,{from:'mentor',kind,text,...extra})}

/* ---------- demo data (first mentor visit only) ---------- */
function seedDemo(){const F=S.get('spai_mflags',{});if(F.seed||me.email!==DEMO_MENTOR||(window.SYNC_ONLINE&&SYNC_ONLINE()))return;/* no fake students when connected to the shared server */
const off=o=>{const x=new Date();x.setDate(x.getDate()+o);return dstr(x)};
const SUBJ=['Mathematics','Physics','Chemistry','Computer Science','English','History'],TT=['Problem set','Reading chapter','Lab report','Revision notes','Practice test','Assignment','Flashcards','Project work'];
const gen=s=>{const out=[];let i=0;const mk=(o,done,late)=>{const sub=SUBJ[i%6],hrs=[1,1.5,2,2.5][i%4];out.push({id:uid(),title:`${TT[(i*3+1)%8]}: ${sub}`,desc:'',subject:sub,priority:['high','medium','low'][i%3],due:off(o)+'T18:00',remind:'',hours:hrs,done,doneAt:done?(late?off(o+1)+'T10:00':off(o)+'T'+['09:00','12:00','15:00'][i%3]):null,notified:false});i++};
for(let k=0;k<s.done;k++)mk(-((s.base||0)+1+k),true,k<(s.late||0));for(let k=0;k<s.over;k++)mk(-1-(k%6),false);for(let k=0;k<s.up;k++)mk(1+k*2,false);return out};
const D=[['Aarav Sharma','aarav','B.E. Computer Science, Year 2',{done:9,late:1,over:0,up:3},1],['Priya Nair','priya','B.Sc. Physics, Year 3',{done:12,late:0,over:0,up:2},1],
['Rohan Iyer','rohan','B.E. Mechanical, Year 1',{done:3,late:2,over:4,up:2},1],['Sneha Reddy','sneha','B.Com, Year 2',{done:6,late:1,over:1,up:3},1],
['Karthik Raj','karthik','B.Sc. Chemistry, Year 1',{done:2,late:1,over:3,up:2,base:8},1],['Meera Krishnan','meera','B.A. English, Year 3',{done:10,late:2,over:1,up:2},1],
['Divya Menon','divya','B.Sc. Mathematics, Year 2',{done:5,late:0,over:0,up:3},0],['Arjun Das','arjun','B.E. Electronics, Year 1',{done:4,late:1,over:1,up:2},0]];
const us=Users.all();
D.forEach(([n,k,c,sp,asg])=>{const e=k+'@student.com';if(!us.some(u=>u.email===e))us.push({name:n,email:e,pass:enc('student123')});
if(!localStorage.getItem('spai_tasks_'+e))S.set('spai_tasks_'+e,gen(sp));S.set('spai_profile_'+e,{phone:'',school:'Demo College',course:c});if(asg&&!Assign.mentorOf(e))Assign.set(e,me.email)});
S.set('spai_users',us);
const ago=h=>new Date(Date.now()-h*36e5).toISOString(),add=(e,from,text,h,read)=>{const a=Chat.get(e);a.push({id:uid(),at:ago(h),read,kind:'msg',from,text});S.set(Chat.k(e),a)};
if(!Chat.get('priya@student.com').length){add('priya@student.com','mentor','Great progress this week, Priya! Keep the streak going.',30,true);add('priya@student.com','student','Thank you! Could you share some notes on organic chemistry mechanisms?',3,false)}
if(!Chat.get('rohan@student.com').length)add('rohan@student.com','student','Hi, I am falling behind on my tasks. Can you help me plan this week?',2,false);
S.set('spai_mflags',{...F,seed:1})}
function linkDemoStudent(){const F=S.get('spai_mflags',{});if(me.email!==DEMO_MENTOR||F.demoStudent||!Users.by('demo@student.com'))return;
if(!Assign.mentorOf('demo@student.com'))Assign.set('demo@student.com',me.email);S.set('spai_mflags',{...F,demoStudent:1})}

/* ---------- shell ---------- */
const NAV=[['mentor-dashboard','Dashboard','fa-gauge'],['mentor-students','Student Management','fa-users'],['mentor-progress','Progress Monitoring','fa-chart-line'],['mentor-reviews','Task &amp; Assignment Review','fa-clipboard-check'],['mentor-chat','Mentor Communication','fa-comments'],['mentor-goals','Goals &amp; Study Planning','fa-bullseye'],['mentor-reports','Reports &amp; Feedback','fa-file-lines'],['mentor-ai','AI Assistant','fa-robot'],['mentor-settings','Profile &amp; Settings','fa-user-gear']];
const unreadAll=()=>myStudents().reduce((a,s)=>a+Chat.unread(s.email,'mentor'),0);
function badge(){const n=unreadAll(),b=$('#nbadge');if(b){b.textContent=n;b.hidden=!n}}
function mshell(active){seedDemo();linkDemoStudent();
$('#side').innerHTML=`<div class="brand"><i class="fa-solid fa-graduation-cap"></i> Student Productivity AI</div><nav>${NAV.map(l=>`<a href="${l[0]}.html" class="${l[0]==active?'on':''}"><i class="fa-solid ${l[2]}"></i>${l[1]}${l[0]=='mentor-chat'?'<span class="nb" id="nbadge" hidden></span>':''}</a>`).join('')}<a href="#" id="logout"><i class="fa-solid fa-right-from-bracket"></i>Logout</a></nav>`;
$('#top').innerHTML=`<button class="btn ghost sm" id="menu" aria-label="Toggle menu"><i class="fa-solid fa-bars"></i></button><span class="who"><span class="chip">Mentor</span> <i class="fa-solid fa-circle-user"></i> ${esc(me.name)}</span>`;
$('#menu').onclick=()=>$('#side').classList.toggle('open');$('#logout').onclick=e=>{e.preventDefault();Auth.logout()};badge();
addEventListener('storage',e=>{if(/^spai_(chat|assign)/.test(e.key||''))badge()});
if(typeof Notify!=='undefined')Notify.start('mentor')}
const studentSelect=(id,sel,all)=>`<select id="${id}" aria-label="Student">${all?`<option value="">All students</option>`:''}${myStudents().map(s=>`<option value="${esc(s.email)}" ${s.email==sel?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`;
const noStudents=()=>`<section class="card"><p class="empty">No students are assigned to you yet. Open <a href="mentor-students.html" style="color:var(--p);font-weight:600">Student Management</a> to assign students.</p></section>`;
