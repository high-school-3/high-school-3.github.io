// تنبيه: كل البيانات هنا محفوظة في localStorage على الجهاز (تجريبي وغير آمن).
// للحماية الحقيقية والأدمن الحقيقي لازم سيرفر (مثلا Firebase أو Supabase).
const ADMIN_EMAIL="alsydymarbsam@gmail.com";
const $=s=>document.querySelector(s),app=$("#app");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const L=(k,d=null)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},S=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const N=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const LET=["أ","ب","ج","د"],LETE=["A","B","C","D"];
// امتحانات مضافة من الأدمن
const custom=L("customExams",{});for(const k in custom)if(SUBJECTS[k])SUBJECTS[k].exams.push(...custom[k]);
let me=L("me"),tm=null,cur=null;
document.documentElement.dataset.theme=L("theme","dark");
const allRes=()=>L("results",[]),myRes=()=>allRes().filter(r=>r.u===me.username);
const bmKey=()=>"bm:"+me.username;
function header(page){
 $("#top").innerHTML=`<div class="logo" onclick="go('home')">منصة الثانوية العامة</div>`+(me?`<nav>${[["home","الرئيسية"],["history","نتائجي"],["stats","إحصائيات"],["board","المتصدرين"],["marks","المحفوظة ★"]].concat(me.admin?[["admin","لوحة التحكم"]]:[]).map(([k,t])=>`<button class="${page==k?"on":""}" onclick="go('${k}')">${t}</button>`).join("")}</nav>
 <div class="uright"><span class="small mut">${esc(me.username)}${me.admin?' <span class="badge">أدمن</span>':""}</span><button class="btn ghost sm" onclick="theme()">فاتح / داكن</button><button class="btn ghost sm" onclick="out()">خروج</button></div>`:`<div class="uright"><button class="btn ghost sm" onclick="theme()">فاتح / داكن</button></div>`)}
function theme(){const t=document.documentElement.dataset.theme=="dark"?"light":"dark";document.documentElement.dataset.theme=t;S("theme",t)}
function out(){me=null;localStorage.removeItem("me");go("home")}
function go(p,a,b){clearInterval(tm);window.scrollTo(0,0);if(!me){header();return login()}header(p);({home,history:hist,stats,board,marks,admin,subj:()=>subj(a),start:()=>start(a,b)})[p]()}
function login(mode="in"){app.innerHTML=`<div class="card auth"><h2>${mode=="in"?"تسجيل الدخول":"حساب جديد"}</h2><p class="mut small">${mode=="in"?"ادخل عشان تبدأ تحل الامتحانات وتتابع مستواك.":"اعمل حساب في ثواني."}</p>
<label>اسم المستخدم</label><input id="u" autocomplete="username">${mode=="up"?'<label>الإيميل</label><input id="e" type="email" class="ltr">':""}
<label>كلمة المرور</label><input id="p" type="password" autocomplete="current-password"><p id="err" style="color:var(--bad);margin:0 0 8px"></p>
<div class="row"><button class="btn" id="go">${mode=="in"?"دخول":"إنشاء حساب"}</button><button class="btn ghost" id="sw">${mode=="in"?"مفيش حساب؟ سجّل":"عندي حساب"}</button></div></div>`;
$("#sw").onclick=()=>login(mode=="in"?"up":"in");
$("#go").onclick=async()=>{const u=$("#u").value.trim(),p=$("#p").value,users=L("users",{});
 if(!u||p.length<6)return $("#err").textContent="اكتب اسم مستخدم وكلمة مرور 6 حروف على الأقل";
 const h=await sha(p);
 if(mode=="up"){const e=($("#e").value||"").trim().toLowerCase();if(users[u])return $("#err").textContent="الاسم ده مستخدم";if(!/^\S+@\S+\.\S+$/.test(e))return $("#err").textContent="اكتب إيميل صحيح";users[u]={h,email:e,admin:e===ADMIN_EMAIL,at:Date.now()};S("users",users)}
 else if(!users[u]||users[u].h!==h)return $("#err").textContent="الاسم أو كلمة المرور غلط";
 me={username:u,admin:!!users[u].admin};S("me",me);go("home")}}
const best=(k,id)=>myRes().filter(r=>r.k==k&&r.id==id).reduce((m,r)=>Math.max(m,Math.round(r.s/r.n*100)),-1);
function home(){const r=myRes(),avg=r.length?Math.round(r.reduce((a,x)=>a+x.s/x.n*100,0)/r.length):0;
 app.innerHTML=`<h2>أهلًا يا ${esc(me.username)}</h2><p class="mut">اختار المادة وابدأ نموذج. كل نموذج على أول 3 أبواب.</p>
 <div class="stats"><div class="stat"><span class="mut small">امتحانات حليتها</span><b>${N(r.length)}</b></div><div class="stat"><span class="mut small">متوسط درجتك</span><b>${N(avg)}٪</b></div><div class="stat"><span class="mut small">أعلى درجة</span><b>${N(r.length?Math.max(...r.map(x=>Math.round(x.s/x.n*100))):0)}٪</b></div></div>
 <div class="grid">${Object.entries(SUBJECTS).map(([k,s])=>{const d=s.exams.filter(e=>best(k,e.id)>=0).length;return `<div class="card sec" onclick="go('subj','${k}')"><div class="ic">${s.icon}</div><h3>${s.name}</h3><div class="mut small">${N(s.exams.length)} نماذج · ${N(d)} اتحلّت</div><div class="chips">${s.chapters.map((c,i)=>`<span class="chip">باب ${N(i+1)}</span>`).join("")}</div><div class="bar"><i style="width:${s.exams.length?d/s.exams.length*100:0}%"></i></div></div>`}).join("")}</div>`}
function subj(k){const s=SUBJECTS[k];app.innerHTML=`<button class="btn ghost sm" onclick="go('home')">← رجوع</button><h2 style="margin-top:12px">${s.name}</h2>
 <div class="card"><h3>الوحدات / الأبواب المغطاة (كتاب الوزارة 2026/2027)</h3>${s.chapters.map((c,i)=>`<div class="row"><span class="badge">${N(i+1)}</span><span class="${k=='english'?'en':''}">${c}</span></div>`).join("")}</div>
 <div class="grid">${s.exams.map(e=>{const b=best(k,e.id);return `<div class="card"><h3>${esc(e.title)}</h3><p class="mut small">${N(e.qs.length)} سؤال · ${N(e.minutes)} دقيقة</p><p class="small">أفضل نتيجة: <b>${b<0?"لسه":N(b)+"٪"}</b></p><button class="btn" onclick="go('start','${k}','${e.id}')">${b<0?"ابدأ":"حاول تاني"}</button></div>`}).join("")}</div>`}
function start(k,id,prebuilt){const s=SUBJECTS[k],e=prebuilt||s.exams.find(x=>x.id==id);
 cur={k,id:e.id,title:e.title,practice:!!prebuilt,ltr:!!e.qs[0].ltr,qs:shuf(e.qs).map(q=>({q:q.q,ltr:q.ltr,opts:shuf(q.o.map((t,i)=>({t,c:i==q.a}))),pick:-1})),left:e.minutes*60,t0:Date.now()};
 const bm=L(bmKey(),[]);
 app.innerHTML=`<div class="qbar"><div class="row sp"><b>${s.name} · ${esc(e.title)}</b><span class="timer" id="t"></span></div><div class="bar"><i id="pg" style="width:0"></i></div><div class="dots">${cur.qs.map((q,i)=>`<a class="dot" id="d${i}" href="#q${i}">${N(i+1)}</a>`).join("")}</div></div>
 ${cur.qs.map((q,i)=>`<div class="card q" id="q${i}"><div class="row sp"><span class="badge">${N(i+1)} / ${N(cur.qs.length)}</span><button class="star ${bm.some(x=>x.q==q.q)?"on":""}" title="احفظ السؤال" onclick="mark(${i},this)">★</button></div><div class="qt ${q.ltr?"en":""}">${esc(q.q)}</div>${q.opts.map((o,j)=>`<label class="opt ${q.ltr?"en":""}"><input type="radio" name="q${i}" value="${j}" onchange="pick(${i},${j})"><span class="l">${q.ltr?LETE[j]:LET[j]}</span><span>${esc(o.t)}</span></label>`).join("")}</div>`).join("")}
 <div class="row"><button class="btn" onclick="finish(false)">تسليم الامتحان</button><button class="btn ghost" onclick="if(confirm('تخرج من الامتحان؟ مش هيتسجل.'))go('subj','${k}')">خروج</button></div>`;
 tick();tm=setInterval(()=>{cur.left--;tick();if(cur.left<=0)finish(true)},1000)}
function tick(){const t=$("#t");if(!t)return;t.textContent=String(Math.floor(cur.left/60)).padStart(2,"0")+":"+String(cur.left%60).padStart(2,"0");t.classList.toggle("low",cur.left<60)}
function pick(i,j){cur.qs[i].pick=j;$("#d"+i).classList.add("done");document.querySelectorAll(`input[name=q${i}]`).forEach((r,x)=>r.parentElement.classList.toggle("sel",x==j));$("#pg").style.width=cur.qs.filter(q=>q.pick>=0).length/cur.qs.length*100+"%"}
function mark(i,b){const q=cur.qs[i],bm=L(bmKey(),[]),x=bm.findIndex(z=>z.q==q.q);if(x>=0)bm.splice(x,1);else bm.push({k:cur.k,q:q.q,ltr:!!q.ltr,a:q.opts.find(o=>o.c).t});S(bmKey(),bm);b.classList.toggle("on");$("#d"+i).classList.toggle("bm")}
function finish(auto){const un=cur.qs.filter(q=>q.pick<0).length;if(!auto&&un&&!confirm(`فيه ${N(un)} سؤال من غير إجابة. تسلّم؟`))return;clearInterval(tm);
 const s=cur.qs.filter(q=>q.pick>=0&&q.opts[q.pick].c).length,n=cur.qs.length,secs=Math.round((Date.now()-cur.t0)/1000),pct=Math.round(s/n*100);
 if(!cur.practice){const r=allRes();r.push({u:me.username,k:cur.k,id:cur.id,t:cur.title,s,n,d:new Date().toISOString(),secs});S("results",r)}
 const wrong=cur.qs.filter(q=>!(q.pick>=0&&q.opts[q.pick].c)),col=pct>=85?"var(--ok)":pct>=50?"var(--warn)":"var(--bad)";
 const msg=pct>=85?"ممتاز! كمّل كده":pct>=50?"كويس، راجع الأسئلة الغلط":"محتاج مراجعة، حاول تاني بعد ما تراجع";
 window.lastWrong=wrong;
 app.innerHTML=`<div class="card" style="text-align:center"><div class="ring" style="--p:${pct};--c:${col}"><div>${N(pct)}٪</div></div><h2>${N(s)} من ${N(n)}</h2><p class="mut">${msg} · الوقت <bdi>${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}</bdi>${cur.practice?" · تدريب (مش مسجل)":""}</p>
 <div class="row" style="justify-content:center"><button class="btn" onclick="go('home')">الرئيسية</button>${wrong.length?`<button class="btn ghost" onclick="retryWrong()">حل الأسئلة الغلط (${N(wrong.length)})</button>`:""}<button class="btn ghost" onclick="go('start','${cur.k}','${cur.id}')">إعادة النموذج</button></div></div>
 <h3 style="margin:18px 0 10px">مراجعة الإجابات</h3>${cur.qs.map((q,i)=>{const ok=q.pick>=0&&q.opts[q.pick].c;return `<div class="card"><div class="row sp"><span class="badge" style="background:${ok?"var(--ok)":"var(--bad)"}">${ok?"صح":q.pick<0?"من غير إجابة":"غلط"}</span><span class="mut small">${N(i+1)}</span></div><div class="qt ${q.ltr?"en":""}">${esc(q.q)}</div>${q.opts.map((o,j)=>`<div class="opt ${q.ltr?"en":""} ${o.c?"ok":j==q.pick?"bad":""}"><span class="l">${q.ltr?LETE[j]:LET[j]}</span><span>${esc(o.t)}</span>${o.c?" ✓":j==q.pick?" ✗":""}</div>`).join("")}</div>`}).join("")}`;window.scrollTo(0,0)}
function retryWrong(){const k=cur.k,w=window.lastWrong.map(q=>({q:q.q,ltr:q.ltr,o:q.opts.map(o=>o.t),a:q.opts.findIndex(o=>o.c)}));start(k,"retry",{id:"retry",title:"تدريب: الأسئلة الغلط",minutes:Math.max(3,w.length*1.5),qs:w})}
function hist(){const r=myRes().slice().reverse();app.innerHTML=`<h2>نتائجي</h2>${r.length?`<div class="card"><table><tr><th>المادة</th><th>النموذج</th><th>الدرجة</th><th>التاريخ</th></tr>${r.map(x=>`<tr><td>${SUBJECTS[x.k]?.name||x.k}</td><td>${esc(x.t)}</td><td><b>${N(x.s)}/${N(x.n)}</b></td><td class="mut">${new Date(x.d).toLocaleDateString("ar-EG")}</td></tr>`).join("")}</table></div>`:`<div class="card empty">لسه ما حليتش أي امتحان.</div>`}`}
function stats(){const r=myRes();app.innerHTML=`<h2>إحصائيات المواد</h2>${Object.entries(SUBJECTS).map(([k,s])=>{const x=r.filter(a=>a.k==k),avg=x.length?Math.round(x.reduce((a,b)=>a+b.s/b.n*100,0)/x.length):0;return `<div class="card"><div class="row sp"><h3>${s.name}</h3><span class="mut small">${N(x.length)} محاولة</span></div><div class="row sp small"><span>المتوسط</span><b>${N(avg)}٪</b></div><div class="bar"><i style="width:${avg}%"></i></div><div class="row sp small" style="margin-top:8px"><span>أعلى درجة</span><b>${N(x.length?Math.max(...x.map(a=>Math.round(a.s/a.n*100))):0)}٪</b></div></div>`}).join("")}`}
function board(){const m={};allRes().forEach(r=>{(m[r.u]??={u:r.u,sum:0,n:0}).sum+=r.s/r.n*100;m[r.u].n++});const rows=Object.values(m).map(x=>({u:x.u,avg:Math.round(x.sum/x.n),n:x.n})).sort((a,b)=>b.avg-a.avg||b.n-a.n);
 app.innerHTML=`<h2>المتصدرين</h2><p class="mut small">تجريبي: بيعرض حسابات الجهاز ده بس. هيبقى لكل الطلبة بعد ما نربط سيرفر.</p>${rows.length?`<div class="card"><table><tr><th>#</th><th>الطالب</th><th>المتوسط</th><th>محاولات</th></tr>${rows.map((x,i)=>`<tr><td>${N(i+1)}</td><td>${esc(x.u)}</td><td><b>${N(x.avg)}٪</b></td><td>${N(x.n)}</td></tr>`).join("")}</table></div>`:`<div class="card empty">لسه مفيش نتائج.</div>`}`}
function marks(){const b=L(bmKey(),[]);app.innerHTML=`<h2>الأسئلة المحفوظة ★</h2>${b.length?b.map((x,i)=>`<div class="card"><div class="row sp"><span class="badge">${SUBJECTS[x.k]?.name||""}</span><button class="btn ghost sm" onclick="unmark(${i})">حذف</button></div><div class="qt ${x.ltr?"en":""}">${esc(x.q)}</div><div class="opt ok ${x.ltr?"en":""}">${esc(x.a)} ✓</div></div>`).join(""):`<div class="card empty">دوس على النجمة جنب أي سؤال في الامتحان عشان تحفظه هنا.</div>`}`}
function unmark(i){const b=L(bmKey(),[]);b.splice(i,1);S(bmKey(),b);marks()}
function admin(){if(!me.admin)return go("home");const u=L("users",{}),r=allRes();
 app.innerHTML=`<h2>لوحة التحكم</h2><div class="card" style="border-color:var(--warn)"><b>تنبيه:</b> <span class="mut">الأدمن هنا تجريبي ومبني على الإيميل وقت التسجيل، وكل البيانات على الجهاز ده بس. الأدمن الحقيقي يحتاج سيرفر.</span></div>
 <div class="stats"><div class="stat"><span class="mut small">الطلبة</span><b>${N(Object.keys(u).length)}</b></div><div class="stat"><span class="mut small">المحاولات</span><b>${N(r.length)}</b></div><div class="stat"><span class="mut small">النماذج</span><b>${N(Object.values(SUBJECTS).reduce((a,s)=>a+s.exams.length,0))}</b></div></div>
 <div class="card"><h3>الطلبة</h3><table><tr><th>الاسم</th><th>الإيميل</th><th>الدور</th></tr>${Object.entries(u).map(([n,x])=>`<tr><td>${esc(n)}</td><td class="ltr">${esc(x.email||"")}</td><td>${x.admin?"أدمن":"طالب"}</td></tr>`).join("")}</table></div>
 <div class="card"><h3>إضافة نموذج امتحان</h3><p class="mut small">الصق JSON بالشكل: {"subject":"chemistry","title":"نموذج 4","minutes":15,"qs":[{"q":"السؤال","o":["الصح","خطأ","خطأ","خطأ"],"a":0}]} (a = رقم الإجابة الصحيحة من 0).</p><textarea id="js" rows="6" class="ltr"></textarea><p id="msg" class="small"></p><div class="row"><button class="btn" onclick="addExam()">إضافة</button><button class="btn ghost" onclick="exportData()">تصدير النتائج</button><button class="btn bad sm" onclick="if(confirm('مسح كل نتائج الجهاز؟')){S('results',[]);admin()}">مسح النتائج</button></div></div>`}
function addExam(){const m=$("#msg");try{const j=JSON.parse($("#js").value);if(!SUBJECTS[j.subject])throw "مادة غلط (english / arabic / chemistry)";if(!Array.isArray(j.qs)||!j.qs.length)throw "مفيش أسئلة";j.qs.forEach(q=>{if(!q.q||!Array.isArray(q.o)||q.o.length<2||!(q.a>=0&&q.a<q.o.length))throw "سؤال فيه مشكلة: "+q.q});
 const e={id:"c"+Date.now(),title:j.title||"نموذج جديد",minutes:j.minutes||15,qs:j.qs};const c=L("customExams",{});(c[j.subject]??=[]).push(e);S("customExams",c);SUBJECTS[j.subject].exams.push(e);m.style.color="var(--ok)";m.textContent="اتضاف ✓"}catch(x){m.style.color="var(--bad)";m.textContent=String(x)}}
function exportData(){const b=new Blob([JSON.stringify(allRes(),null,1)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="results.json";a.click()}
go("home");
