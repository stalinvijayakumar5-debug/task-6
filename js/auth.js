const users=()=>S.get('spai_users',[]);
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const enc=p=>btoa(unescape(encodeURIComponent(p)));// demo only, NOT real security
const say=(f,t,c)=>{const m=$('.msg',f);m.textContent=t;m.className='msg '+c};
const roleNow=()=>($('#roleSw input:checked')||{}).value||'student';
// Installed app / WebView: keep the person signed in so reminders keep working and the app opens straight to the dashboard.
const isApp=()=>{try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true||/; wv\)/.test(navigator.userAgent)||/[?&]source=(app|pwa)\b/.test(location.search)}catch{return false}};
{const a=Auth.session();if(isApp()&&a)location.replace(a.role==='mentor'?'mentor-dashboard.html':'dashboard.html')}
const ensureMentor=()=>{if(!users().some(u=>u.email==='mentor@studymate.com'))S.set('spai_users',[...users(),{name:'Demo Mentor',email:'mentor@studymate.com',pass:enc('mentor123'),role:'mentor'}])};ensureMentor();
$('#burger').onclick=()=>$('.links').classList.toggle('open');
$('#regForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=n=>f[n].value.trim(),em=v('email').toLowerCase();
if(v('fullname').length<2)return say(f,'Enter your full name.','err');
if(!validEmail(em))return say(f,'Enter a valid email address, like name@example.com.','err');
if(f.password.value.length<6)return say(f,'Use a password with at least 6 characters.','err');
if(f.password.value!==f.confirm.value)return say(f,'Passwords do not match.','err');
if(users().some(u=>u.email===em))return say(f,'This email is already registered. Log in instead.','err');
S.set('spai_users',[...users(),{name:v('fullname'),email:em,pass:enc(f.password.value),...(roleNow()==='mentor'?{role:'mentor'}:{})}]);f.reset();
$('#loginForm').email.value=em;say(f,roleNow()==='mentor'?'Mentor account created. Log in with your new details.':'Account created. Log in with your new details.','ok')});
$('#loginForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,em=f.email.value.trim().toLowerCase();
if(!em||!f.password.value)return say(f,'Enter your email and password.','err');
if(!validEmail(em))return say(f,'Enter a valid email address.','err');
const u=users().find(u=>u.email===em&&u.pass===enc(f.password.value));
if(!u)return say(f,'Email or password is incorrect.','err');
const role=roleNow(),isM=u.role==='mentor';
if(role==='mentor'&&!isM)return say(f,'This is a student account. Choose Student to log in.','err');
if(role==='student'&&isM)return say(f,'This is a mentor account. Choose Mentor to log in.','err');
sessionStorage.removeItem('spai_s');localStorage.removeItem('spai_s');(f.remember.checked||isApp()?localStorage:sessionStorage).setItem('spai_s',JSON.stringify(isM?{name:u.name,email:u.email,role:'mentor'}:{name:u.name,email:u.email}));
say(f,isM?'Login successful. Opening your mentor dashboard...':'Login successful. Opening your dashboard...','ok');setTimeout(()=>location.href=isM?'mentor-dashboard.html':'dashboard.html',600)});
$('#forgot').onclick=e=>{e.preventDefault();toast('Demo app: no email is sent. Register a new account or use the demo login.','warn')};
$('#demo').onclick=e=>{e.preventDefault();const f=$('#loginForm');
if(roleNow()==='mentor'){ensureMentor();f.email.value='mentor@studymate.com';f.password.value='mentor123';say(f,'Demo mentor details filled in. Press Login.','ok');return}
if(!users().some(u=>u.email==='demo@student.com'))S.set('spai_users',[...users(),{name:'Demo Student',email:'demo@student.com',pass:enc('demo123')}]);
f.email.value='demo@student.com';f.password.value='demo123';say(f,'Demo details filled in. Press Login.','ok')};
const roleUI=()=>{const m=roleNow()==='mentor';$('h3',$('#loginForm')).textContent=m?'Mentor login':'Login';$('h3',$('#regForm')).textContent=m?'Create mentor account':'Create account';
$('.sub',$('#regForm')).textContent=m?'For mentors guiding students.':'Free for students.';say($('#loginForm'),'','');say($('#regForm'),'','')};
$$('#roleSw [name=role]').forEach(r=>r.addEventListener('change',roleUI));roleUI();
