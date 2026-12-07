/* تشخيص ظاهر على الشاشة: لو الموقع اتأخر أكتر من 5 ثواني بيظهر لوح فيه إيه اللي واقف — صوّره وابعته */
(function(){
  var T0=Date.now(), fails=[], box=null, done=false, net={};
  window.addEventListener('error',function(e){var t=e.target;if(t&&(t.src||t.href)&&t!==window){fails.push((t.src||t.href).split('?')[0].split('/').slice(-2).join('/'));}},true);
  function ready(){return !!document.querySelector('.sidebar,.auth-card,.mobnav');}
  function ping(url,key,opts){var t=Date.now();var c=window.AbortController?new AbortController():null;var tm=setTimeout(function(){if(c)c.abort();},10000);
    fetch(url,Object.assign({cache:'no-store',signal:c&&c.signal},opts||{})).then(function(r){net[key]=r.status+' · '+(Date.now()-t)+'ms';}).catch(function(e){net[key]='فشل ('+(Date.now()-t)+'ms) '+(e&&e.name==='AbortError'?'مهلة 10ث':'الاتصال مرفوض/محجوب');}).finally(function(){clearTimeout(tm);});}
  function lines(){
    var sec=Math.round((Date.now()-T0)/1000);
    var sc=['config','data','supabase','store','icons','app'].map(function(n){return n+':'+(n==='config'?!!window.HS3_CONFIG:n==='data'?!!window.HS3_DATA:n==='supabase'?!!window.supabase:n==='store'?!!window.Store:n==='icons'?!!window.lucide:!!window.App?'ok':'—').toString().replace('true','ok').replace('false','—');}).join('  ');
    var pend=[];try{var p=window.HS3Diag&&window.HS3Diag.pending;if(p)Object.keys(p).forEach(function(k){pend.push(p[k].path+' ('+Math.round((performance.now()-p[k].t0)/1000)+'ث)');});}catch(e){}
    var cfg=window.HS3_CONFIG||{};
    return ['⏱ '+sec+' ثانية من فتح الصفحة','الملفات: '+sc,(window.__LV&&window.__LV!==window.__V?'⚠ النسخة المحمّلة ('+window.__V+') أقدم من الموقع ('+window.__LV+') — اضغط إعادة ضبط':'نسخة الصفحة: '+window.__V),fails.length?'⚠ ملفات فشلت: '+fails.slice(0,4).join(', '):'','الصفحة نفسها (github.io): '+(net.self||'بيتفحص...'),'سيرفر البيانات (supabase.co): '+(net.sb||'بيتفحص...'),pend.length?'طلبات واقفة: '+pend.slice(0,4).join(' | '):'','الشبكة: '+((navigator.connection&&(navigator.connection.effectiveType+' / '+navigator.connection.rtt+'ms'))||'—')+(navigator.onLine===false?' — أوفلاين!':''),'المتصفح: '+navigator.userAgent.slice(0,60)].filter(Boolean);
  }
  function show(){
    if(done||ready())return;
    if(!box){box=document.createElement('div');box.id='hs3Diag';box.setAttribute('dir','rtl');
      box.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#0b0e13;border:1px solid #ff7a18;border-radius:12px;padding:12px 14px;color:#e8e8ea;font:12.5px/1.7 Cairo,Tahoma,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6);max-height:55vh;overflow:auto';
      document.body.appendChild(box);
      ping('./favicon.svg?d='+Date.now(),'self');
      var cfg=window.HS3_CONFIG;if(cfg&&cfg.SUPABASE_URL)ping(cfg.SUPABASE_URL+'/auth/v1/health','sb',{headers:{apikey:cfg.SUPABASE_ANON_KEY}});else net.sb='لسه الإعدادات ما اتحمّلتش';
    }
    box.innerHTML='<b style="color:#ff9d2e">الموقع بيتحمّل أبطأ من المعتاد — ده تقرير حالة (صوّر الشاشة وابعته)</b><div style="white-space:pre-wrap;direction:rtl">'+lines().map(function(x){return x.replace(/</g,'&lt;');}).join('\n')+'</div><div style="margin-top:8px"><button onclick="location.reload()" style="background:#ff7a18;color:#fff;border:0;border-radius:8px;padding:6px 14px;font:inherit;cursor:pointer">إعادة المحاولة</button> <button onclick="__hs3NoSw()" style="background:#222;color:#fff;border:1px solid #ff7a18;border-radius:8px;padding:6px 14px;font:inherit;cursor:pointer">إعادة ضبط الكاش</button></div>';
  }
  function tick(){if(ready()){done=true;if(box)box.remove();var sp=document.getElementById('bootSplash');if(sp)sp.remove();return;}if(Date.now()-T0>5000)show();setTimeout(tick,400);}
  setTimeout(tick,400);
})();
