{
/* ============ أدوات ============ */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=n=>Math.floor(Math.random()*n), pick=a=>a[rnd(a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a).slice(0,n);
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const DIA=/[ً-ٰٟۖ-ۭـ]/g, WAQF=/[ۖ-ۜ]/g;
const skel=w=>w.replace(DIA,'').replace(/[اٱأإآءئؤوىي]/g,'').replace(/ة/g,'ه').replace(/[^ء-ي]/g,'');
const store={get(k,d){try{const v=localStorage.getItem('bayan.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('bayan.'+k,JSON.stringify(v))}catch(e){}}};
const META=window.QMETA, QV=window.QV, DUP=new Set(window.QDUP), B0=window.BANK0;
const sName=i=>META[i-1][0];
const refTxt=r=>{const[s,a]=r.split(':');return sName(+s)+' '+AR(a)};
// تنسيق النص: «نص|سورة:آية» يتحول إلى نص قرآني منسق
const fmt=t=>esc(t).replace(/«([^«»|]+)\|(\d+:\d+)»/g,(m,x,r)=>`<span class="qt">﴿${x}﴾<span class="ref">[${refTxt(r)}]</span></span>`);
const plain=t=>String(t??'').replace(/«([^«»|]+)\|(\d+:\d+)»/g,'﴿$1﴾');
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2200)};

/* ============ البيانات ============ */
let DB=store.get('db',null);
function freshDB(){return{cats:B0.cats.map(c=>({...c})),items:B0.items.map((it,i)=>({id:'q'+(i+1),...it})),sets:B0.sets.map((s,i)=>({id:'s'+(i+1),...s})),auto:true,seq:B0.items.length+100}}
if(!DB||!DB.cats)DB=freshDB();
// وضع Google Apps Script: الحفظ والتحقق من الرمز على الخادم
const GAS=typeof google!=='undefined'&&google.script&&google.script.run;
const srv=(fn,...a)=>new Promise((ok,no)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>no(e&&e.message||String(e)))[fn](...a));
const save=()=>{store.set('db',DB);if(GAS&&Admin.pin)srv('saveDB',Admin.pin,JSON.stringify(DB)).then(()=>toast('حُفظ في الخادم')).catch(e=>toast('تعذّر الحفظ في الخادم: '+e))};
let ST=store.get('stats',{games:0,answered:0,correct:0,best:{},streak:0});
const saveST=()=>store.set('stats',ST);

const TYPES=[
 {id:'tf',n:'صح أم خطأ',d:'احكم على العبارة'},
 {id:'mcq',n:'اختيار من متعدد',d:'أربعة خيارات وإجابة واحدة'},
 {id:'complete',n:'أكمل الآية',d:'اختر تتمة الآية الكريمة'},
 {id:'blank',n:'أكمل الفراغ',d:'الكلمة الناقصة من الآية'},
 {id:'match',n:'التوصيل بين العناصر',d:'صل كل عنصر بما يناسبه'},
 {id:'order',n:'رتّب العناصر',d:'رتّب الأحداث أو كلمات الآية'},
 {id:'who',n:'من القائل؟',d:'انسب القول إلى قائله'},
 {id:'surah',n:'من أي سورة هذه الآية؟',d:'حدّد سورة الآية'},
 {id:'error',n:'اكتشف الخطأ',d:'كلمة مبدّلة في الآية'},
 {id:'nuzul',n:'في من نزلت هذه الآية؟',d:'أسباب النزول'},
 {id:'guess',n:'خمّن الشخصية',d:'تلميحات تتكشف تباعًا'},
 {id:'wheel',n:'عجلة المفاجآت',d:'العجلة تختار القسم'},
 {id:'quick',n:'الجواب السريع',d:'اثنتا عشرة ثانية فقط'},
 {id:'box',n:'صندوق الأسرار',d:'افتح صندوقًا لمضاعفة النقاط'},
 {id:'classify',n:'صنّف الإجابات',d:'ضع كل عنصر في مجموعته'},
 {id:'extract',n:'استخرج الكلمة المطلوبة',d:'من نص الآية'},
 {id:'reverse',n:'السؤال العكسي',d:'لديك الجواب فما السؤال؟'},
 {id:'listen',n:'استمع وأجب',d:'تلاوة بصوت العفاسي'},
 {id:'meaning',n:'ما المقصود بالآية؟',d:'من كتب التفسير'}
];
const TN=Object.fromEntries(TYPES.map(t=>[t.id,t.n]));
const KIND={f:'معلومة',w:'من القائل',n:'في من نزلت',g:'خمن الشخصية',m:'ما المقصود',x:'استخرج الكلمة',t:'صح أو خطأ'};
const catName=id=>(DB.cats.find(c=>c.id===id)||{}).name||'منوّع';

/* ===== أسئلة مولّدة آليًا من بيانات المصحف ===== */
let AUTO={};
function near(n,max,k=3){const s=new Set();let g=0;while(s.size<k&&g++<200){const v=n+(rnd(2)?1:-1)*(1+rnd(Math.max(3,Math.round(n*.25))));if(v>0&&v<=max&&v!==n)s.add(v)}return[...s]}
function buildAuto(){
 AUTO={asm:[],cnt:[],mkm:[],hrf:[],khw:[]};const N=META.length,ids=[...Array(N)].map((_,i)=>i+1);
 ids.forEach(i=>{const nm=sName(i);
  AUTO.asm.push({id:'a1-'+i,c:'asm',k:'f',auto:1,q:`ما ترتيب سورة «${nm}» في المصحف؟`,a:AR(i),d:near(i,N).map(AR),e:`سورة ${nm} هي السورة رقم ${AR(i)} في ترتيب المصحف.`,s:'مصحف المدينة النبوية'});
  AUTO.asm.push({id:'a2-'+i,c:'asm',k:'f',auto:1,q:`ما السورة رقم ${AR(i)} في ترتيب المصحف؟`,a:nm,d:near(i,N).map(sName),e:`السورة رقم ${AR(i)} هي ${nm}.`,s:'مصحف المدينة النبوية'});
  if(i<N)AUTO.asm.push({id:'a3-'+i,c:'asm',k:'f',auto:1,q:`ما السورة التي تلي سورة «${nm}» في المصحف؟`,a:sName(i+1),d:near(i+1,N).filter(x=>x!==i).slice(0,3).map(sName),e:`تلي سورةَ ${nm} سورةُ ${sName(i+1)}.`,s:'مصحف المدينة النبوية'});
  const c=META[i-1][2],cs=[...new Set(META.map(m=>m[2]))];
  const dd=shuffle(cs.filter(x=>x!==c).sort((a,b)=>Math.abs(a-c)-Math.abs(b-c)).slice(0,6)).slice(0,3);
  AUTO.cnt.push({id:'c1-'+i,c:'cnt',k:'f',auto:1,q:`كم عدد آيات سورة «${nm}»؟`,a:AR(c)+' آية',d:dd.map(x=>AR(x)+' آية'),e:`عدد آيات سورة ${nm} ${AR(c)} آية في العدّ الكوفي.`,s:'مصحف المدينة النبوية'});
  if(META.filter(m=>m[2]===c).length===1)AUTO.cnt.push({id:'c2-'+i,c:'cnt',k:'f',auto:1,q:`ما السورة التي عدد آياتها ${AR(c)} آية؟`,a:nm,d:sample(ids.filter(x=>x!==i),3).map(sName),e:`سورة ${nm} وحدها عدد آياتها ${AR(c)}.`,s:'مصحف المدينة النبوية'});
  const mk=META[i-1][1]?'مكية':'مدنية';
  AUTO.mkm.push({id:'m1-'+i,c:'mkm',k:'f',auto:1,q:`هل سورة «${nm}» مكية أم مدنية؟`,a:mk,d:[mk==='مكية'?'مدنية':'مكية'],e:`سورة ${nm} ${mk} وفق تصنيف مصحف المدينة.`,s:'مصحف المدينة النبوية'});
  const last=i+':'+META[i-1][2];
  if(QV[last]&&!DUP.has(last)&&QV[last].split(' ').length>=3)AUTO.khw.push({id:'k1-'+i,c:'khw',k:'f',auto:1,q:`خاتمة أي سورة هذه الآية؟ «${QV[last]}|${last}»`,a:nm,d:near(i,N).map(sName),e:`هذه آخر آية في سورة ${nm}.`,s:'المصحف الشريف'});
 });
 const madani=ids.filter(i=>!META[i-1][1]),makki=ids.filter(i=>META[i-1][1]);
 for(let k=0;k<20;k++){const a=pick(madani);AUTO.mkm.push({id:'m2-'+k,c:'mkm',k:'f',auto:1,q:'أيّ هذه السور مدنية؟',a:sName(a),d:sample(makki,3).map(sName),e:`سورة ${sName(a)} مدنية.`,s:'مصحف المدينة النبوية'})}
 const muq=B0.muq,letters=[...new Set(Object.values(muq))];
 Object.entries(muq).forEach(([s,l])=>{AUTO.hrf.push({id:'h1-'+s,c:'hrf',k:'f',auto:1,q:`بأي الحروف المقطّعة افتتحت سورة «${sName(+s)}»؟`,a:l,d:sample(letters.filter(x=>x!==l),3),e:`افتتحت سورة ${sName(+s)} بـ «${l}».`,s:'المصحف الشريف'});
  const same=Object.entries(muq).filter(x=>x[1]===l);if(same.length===1)AUTO.hrf.push({id:'h2-'+s,c:'hrf',k:'f',auto:1,q:`ما السورة الوحيدة المفتتحة بـ «${l}»؟`,a:sName(+s),d:sample(Object.keys(muq).filter(x=>x!==s),3).map(x=>sName(+x)),e:`انفردت سورة ${sName(+s)} بالافتتاح بـ «${l}».`,s:'المصحف الشريف'})});
}
buildAuto();
const itemsOf=(c,kinds)=>{let a=DB.items.filter(i=>!c||i.c===c);if(DB.auto)a=a.concat(c?(AUTO[c]||[]):Object.values(AUTO).flat());return kinds?a.filter(i=>kinds.includes(i.k)&&(i.k==='t'||(i.d&&i.d.filter(Boolean).length))):a};
const setsOf=(c,k)=>DB.sets.filter(s=>(!c||s.c===c)&&s.k===k);

/* ===== مجمع الآيات ===== */
const ALLV=Object.keys(QV);
const words=t=>t.split(/\s+/).filter(w=>w.replace(DIA,'').replace(/[۞۩]/g,''));
const clean=w=>w.replace(WAQF,'');
function versePool(c){
 if(!c||c==='asm')return ALLV;
 if(c==='khw')return META.map((m,i)=>(i+1)+':'+m[2]).filter(r=>QV[r]);
 const s=new Set(B0.vr[c]||[]);
 DB.items.filter(i=>i.c===c).forEach(i=>(i.q+' '+(i.a||'')).replace(/\|(\d+:\d+)»/g,(m,r)=>{s.add(r)}));
 return [...s].filter(r=>QV[r]);
}

/* ============ مولّد الأسئلة ============ */
const LBL={f:'',w:'من القائل؟',n:'في من نزلت هذه الآية؟',m:'ما المقصود بالآية؟',x:'',g:''};
function mcqFrom(it,type){const opts=shuffle([it.a,...it.d.filter(Boolean).slice(0,3)]);
 return{type,cat:it.c,key:it.id+type,prompt:it.q,lead:LBL[it.k]||'',opts,ans:it.a,e:it.e,s:it.s,clues:it.h}}
const G={
 mcq(c){const p=itemsOf(c,['f','w','n','m','x','g']);return p.length&&mcqFrom(pick(p),'mcq')},
 quick(c){const q=G.mcq(c);if(q){q.type='quick';q.key+='q';q.time=12}return q},
 who(c){const p=itemsOf(c,['w']);return p.length&&mcqFrom(pick(p),'who')},
 nuzul(c){const p=itemsOf(c,['n']);return p.length&&mcqFrom(pick(p),'nuzul')},
 meaning(c){const p=itemsOf(c,['m']);return p.length&&mcqFrom(pick(p),'meaning')},
 extract(c){const p=itemsOf(c,['x']);return p.length&&mcqFrom(pick(p),'extract')},
 guess(c){const p=itemsOf(c,['g']).filter(i=>i.h&&i.h.length);if(!p.length)return null;const it=pick(p),q=mcqFrom(it,'guess');q.prompt='من هذه الشخصية؟';q.lead='';q.full=[...it.h,it.q];return q},
 tf(c){const ex=itemsOf(c,['t']);if(ex.length&&Math.random()<.35){const it=pick(ex);return{type:'tf',cat:it.c,key:it.id+'tf',prompt:it.q,opts:['صح','خطأ'],ans:it.a,e:it.e,s:it.s}}
  const p=itemsOf(c,['f','w','n','m']);if(!p.length)return null;const it=pick(p),truth=Math.random()<.5,shown=truth?it.a:pick(it.d.filter(Boolean));
  return{type:'tf',cat:it.c,key:it.id+'tf',prompt:(LBL[it.k]?LBL[it.k]+' ':'')+it.q,claim:shown,opts:['صح','خطأ'],ans:truth?'صح':'خطأ',e:(truth?'':'الصواب: '+it.a+'. ')+(it.e||''),s:it.s}},
 reverse(c){const cs=c?[c]:shuffle(DB.cats.map(x=>x.id));for(const cc of cs){const p=itemsOf(cc,['f']).filter(i=>plain(i.a).length<70);if(p.length<4)continue;const it=pick(p),o=sample(p.filter(x=>x.a!==it.a&&x.q!==it.q),3);if(o.length<3)continue;
  return{type:'reverse',cat:cc,key:it.id+'rev',prompt:'الجواب هو: «'+plain(it.a)+'» — فما السؤال؟',opts:shuffle([it.q,...o.map(x=>x.q)]),ans:it.q,e:it.e,s:it.s}}return null},
 match(c){const cs=c?[c]:shuffle(DB.cats.map(x=>x.id));for(const cc of cs){let p=itemsOf(cc,['f','w','n','m']).filter(i=>plain(i.a).length<=48&&plain(i.q).length<=150);const seen=new Set(),u=[];shuffle(p).forEach(i=>{if(!seen.has(i.a)&&!seen.has(i.q)&&u.length<4){seen.add(i.a);seen.add(i.q);u.push(i)}});if(u.length<4)continue;
  return{type:'match',cat:cc,key:'m'+u.map(x=>x.id).join(),prompt:'صل كل سؤال بجوابه الصحيح',pairs:u.map(i=>[i.q,i.a]),e:'',s:''}}return null},
 order(c){const sets=setsOf(c,'order');const vp=versePool(c).filter(r=>{const n=words(QV[r]).length;return n>=4&&n<=9});
  if(sets.length&&(!vp.length||Math.random()<.6)){const s=pick(sets);let items=s.items,title=s.title;
   if(s.auto==='mushaf'){const ids=sample([...Array(114)].map((_,i)=>i+1),5).sort((a,b)=>a-b);items=ids.map(sName)}
   if(s.auto==='count'){const ids=[];const used=new Set();while(ids.length<5){const i=1+rnd(114);if(!used.has(META[i-1][2])){used.add(META[i-1][2]);ids.push(i)}}ids.sort((a,b)=>META[a-1][2]-META[b-1][2]);items=ids.map(i=>sName(i));
    return{type:'order',cat:s.c,key:s.id+items.join(),prompt:title,items,e:'الترتيب: '+ids.map(i=>sName(i)+' ('+AR(META[i-1][2])+')').join('، '),s:'العدّ الكوفي'}}
   return{type:'order',cat:s.c,key:s.id+items.join(),prompt:title,items,e:s.e||'',s:s.s||''}}
  if(!vp.length)return null;const r=pick(vp);return{type:'order',words:1,cat:c,key:r+'ord',prompt:'رتّب كلمات الآية الكريمة',items:words(QV[r]).map(clean),ref:r,e:'',s:refTxt(r)}},
 classify(c){let sets=setsOf(c,'classify');if(!sets.length)return null;const s=pick(sets);let groups=s.groups;
  if(s.auto==='mkm'){const ids=[...Array(114)].map((_,i)=>i+1);groups=[{n:'مكية',i:sample(ids.filter(i=>META[i-1][1]),4).map(sName)},{n:'مدنية',i:sample(ids.filter(i=>!META[i-1][1]),4).map(sName)}]}
  const g=groups.map(x=>({n:x.n,i:sample(x.i,Math.min(x.i.length,4))}));
  return{type:'classify',cat:s.c,key:s.id+'cl'+g.map(x=>x.i).join(),prompt:s.title,groups:g,e:'',s:''}},
 complete(c){const vp=versePool(c).filter(r=>!DUP.has(r)&&words(QV[r]).length>=6);if(!vp.length)return null;const r=pick(vp),w=words(QV[r]),cut=Math.ceil(w.length/2),end=w.slice(cut).join(' ');
  const others=shuffle(ALLV.filter(x=>x!==r&&words(QV[x]).length>=5)).slice(0,40).map(x=>{const ww=words(QV[x]);return ww.slice(Math.max(1,ww.length-(w.length-cut))).join(' ')}).filter(x=>x!==end);
  const opts=shuffle([end,...[...new Set(others)].slice(0,3)]);
  return{type:'complete',cat:c,key:r+'cmp',prompt:c==='khw'?`أكمل خاتمة سورة ${sName(+r.split(':')[0])}:`:'أكمل الآية الكريمة:',verse:w.slice(0,cut).join(' ')+' …',vopts:1,opts,ans:end,ref:r,e:'الآية كاملة: «'+QV[r]+'|'+r+'»',s:refTxt(r)}},
 blank(c){const vp=versePool(c).filter(r=>words(QV[r]).length>=4);if(!vp.length)return null;const r=pick(vp),w=words(QV[r]);
  const idx=shuffle([...w.keys()].filter(i=>skel(w[i]).length>=3));if(!idx.length)return null;const i=idx[0],ans=clean(w[i]),sk=skel(ans);
  const pool=new Map();for(const x of shuffle(ALLV).slice(0,60))for(const ww of words(QV[x])){const cw=clean(ww),s=skel(cw);if(s.length>=sk.length-1&&s.length<=sk.length+2&&s!==sk&&!w.some(z=>skel(z)===s))pool.set(s,cw)}
  const d=[...pool.values()].slice(0,3);if(d.length<3)return null;
  return{type:'blank',cat:c,key:r+'bl'+i,prompt:'اختر الكلمة المناسبة للفراغ:',verseHTML:w.map((x,j)=>j===i?'<span class="gap"></span>':esc(x)).join(' '),vtext:w.map((x,j)=>j===i?'……':x).join(' '),vopts:1,opts:shuffle([ans,...d]),ans,ref:r,e:'الآية كاملة: «'+QV[r]+'|'+r+'»',s:refTxt(r)}},
 error(c){const vp=versePool(c).filter(r=>words(QV[r]).length>=4);if(!vp.length)return null;const r=pick(vp),w=words(QV[r]).map(clean);
  const idx=shuffle([...w.keys()].filter(i=>skel(w[i]).length>=3));if(!idx.length)return null;const i=idx[0],sk=skel(w[i]);let rep=null;
  for(const x of shuffle(ALLV).slice(0,80)){for(const ww of words(QV[x])){const cw=clean(ww),s=skel(cw);if(Math.abs(s.length-sk.length)<=1&&s!==sk&&!w.some(z=>skel(z)===s)){rep=cw;break}}if(rep)break}
  if(!rep)return null;const shown=w.slice();shown[i]=rep;
  return{type:'error',cat:c,key:r+'er'+i,prompt:'في الآية كلمة مبدّلة، اضغط على الكلمة الخاطئة:',tokens:shown,bad:i,right:w[i],ans:w[i],ref:r,e:'الصواب: «'+QV[r]+'|'+r+'»',s:refTxt(r)}},
 surah(c){const vp=versePool(c).filter(r=>!DUP.has(r)&&words(QV[r]).length>=3);if(!vp.length)return null;const r=pick(vp),s=+r.split(':')[0];
  const d=sample([...Array(114)].map((_,i)=>i+1).filter(i=>i!==s),3);
  return{type:'surah',cat:c,key:r+'su',prompt:'من أي سورة هذه الآية الكريمة؟',verse:QV[r],opts:shuffle([s,...d].map(sName)),ans:sName(s),ref:r,e:`الآية رقم ${AR(r.split(':')[1])} من سورة ${sName(s)}.`,s:refTxt(r)}},
 listen(c){let a=(GAS?ALLV.filter(r=>words(QV[r]).length<=14):B0.audio).filter(r=>!DUP.has(r));if(c&&c!=='asm'){const vp=new Set(versePool(c));a=a.filter(r=>vp.has(r))}if(!a.length)return null;const r=pick(a),s=+r.split(':')[0];
  return{type:'listen',cat:c,key:r+'au',prompt:'استمع إلى التلاوة ثم أجب: من أي سورة هذه الآية؟',audio:r,opts:shuffle([s,...sample([...Array(114)].map((_,i)=>i+1).filter(i=>i!==s),3)].map(sName)),ans:sName(s),ref:r,e:'الآية: «'+QV[r]+'|'+r+'»',s:'تلاوة الشيخ مشاري العفاسي'}},
 wheel(c){return{type:'wheel',cat:c,key:'w'+Math.random(),stage:1}},
 box(c){return{type:'box',cat:c,key:'b'+Math.random(),stage:1}}
};
const INNER=['mcq','tf','complete','blank','match','order','who','surah','error','nuzul','guess','classify','extract','reverse','meaning','listen'];
function gen(type,c){try{return G[type](c)||null}catch(e){console.warn(type,c,e);return null}}
const availCache={};
function avail(c){const k=c||'*';if(availCache[k])return availCache[k];const r=TYPES.filter(t=>['wheel','box'].includes(t.id)?true:[0,1,2].some(()=>gen(t.id,c))).map(t=>t.id);return availCache[k]=r}
const resetAvail=()=>{for(const k in availCache)delete availCache[k]};

/* ============ الإعدادات ============ */
const DEF={rounds:5,skin:'auto',ui:'IBM Plex Sans Arabic',qf:'Scheherazade New',fs:100,qfs:130,zoom:100,bri:100,contrast:false,motion:true,sound:true,timer:true,secs:30,count:10};
let P={...DEF,...store.get('prefs',{})};
const FONTS={ui:['IBM Plex Sans Arabic','Tajawal','Cairo','Almarai','Noto Kufi Arabic','Readex Pro'],qf:['Scheherazade New','Amiri Quran','Amiri','Noto Naskh Arabic','Lateef','Noto Nastaliq Urdu']};
const SKINS=[['auto','تلقائي','linear-gradient(135deg,#fbfaf5 50%,#0a1411 50%)'],['nour','النور','#fbfaf5'],['layl','الليل','#0a1411'],['fayruz','الفيروزي','#0f6f80'],['mihrab','المحراب','#3d141b']];
const loaded=new Set(['IBM Plex Sans Arabic','Amiri Quran','Amiri','Scheherazade New']);
function loadFont(f){if(loaded.has(f))return;loaded.add(f);const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+':wght@400;700&display=swap';document.head.appendChild(l)}
function applyPrefs(){const h=document.documentElement;let sk=P.skin;
 if(sk==='auto'){const t=h.dataset.theme;sk=t==='dark'?'layl':t==='light'?'nour':(matchMedia('(prefers-color-scheme: dark)').matches?'layl':'nour')}
 h.dataset.skin=sk;h.dataset.contrast=P.contrast?'hi':'';h.dataset.motion=P.motion?'':'off';
 loadFont(P.ui);loadFont(P.qf);
 h.style.setProperty('--ui',`'${P.ui}',system-ui,sans-serif`);h.style.setProperty('--qf',`'${P.qf}','Scheherazade New',serif`);
 h.style.setProperty('--fs',P.fs/100*16+'px');h.style.setProperty('--qfs',P.qfs/100);h.style.setProperty('--zoom',P.zoom/100);h.style.setProperty('--bri',P.bri/100);
 store.set('prefs',P)}
new MutationObserver(()=>{if(P.skin==='auto')applyPrefs()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(P.skin==='auto')applyPrefs()});
applyPrefs();

function renderPrefs(){const d=$('#prefs');
 const sl=(id,l,min,max,step,u)=>`<div class="field"><label for="p-${id}">${l}: <b id="v-${id}">${AR(P[id])}${u}</b></label><input type="range" id="p-${id}" min="${min}" max="${max}" step="${step}" value="${P[id]}"></div>`;
 const sel=(id,l,list)=>`<div class="field"><label for="p-${id}">${l}</label><select id="p-${id}">${list.map(f=>`<option ${f===P[id]?'selected':''}>${f}</option>`).join('')}</select></div>`;
 const sw=(id,l)=>`<label class="switch">${l}<input type="checkbox" id="p-${id}" ${P[id]?'checked':''}></label>`;
 d.innerHTML=`<div class="row" style="justify-content:space-between"><h2>الضوء والألوان والخطوط</h2><button class="ibtn" style="color:var(--ink);border-color:var(--line)" id="pClose" aria-label="إغلاق">✕</button></div>
 <h3>السِّمة اللونية</h3><div class="skins">${SKINS.map(s=>`<button class="skin" data-skin="${s[0]}" aria-pressed="${P.skin===s[0]}"><i style="background:${s[2]}"></i>${s[1]}</button>`).join('')}</div>
 <h3>الإضاءة والتباين</h3>${sl('bri','السطوع',70,115,5,'٪')}${sw('contrast','تباين عالٍ للنصوص')}
 <h3>الخطوط</h3>${sel('qf','خط النص القرآني',FONTS.qf)}<div class="prev">﴿ ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلۡأَرۡضِ ﴾</div><br>${sel('ui','خط الواجهة',FONTS.ui)}
 <h3>التكبير والتصغير</h3>${sl('fs','حجم الخط العام',80,150,5,'٪')}${sl('qfs','حجم خط الآيات',90,200,10,'٪')}${sl('zoom','تكبير الواجهة كاملة',75,150,5,'٪')}
 <h3>اللعب</h3>${sw('timer','المؤقت لكل سؤال')}${sl('secs','مدة السؤال',10,90,5,' ث')}${sw('sound','المؤثرات الصوتية')}${sw('motion','الحركات والانتقالات')}
 <br><button class="btn o" id="pReset" style="width:100%">استعادة الإعدادات الافتراضية</button>`;
 $$('.skin',d).forEach(b=>b.onclick=()=>{P.skin=b.dataset.skin;applyPrefs();renderPrefs()});
 ['bri','fs','qfs','zoom','secs'].forEach(k=>{const i=$('#p-'+k);i.oninput=()=>{P[k]=+i.value;$('#v-'+k).textContent=AR(P[k])+(k==='secs'?' ث':'٪');applyPrefs()}});
 ['contrast','timer','sound','motion'].forEach(k=>$('#p-'+k).onchange=e=>{P[k]=e.target.checked;applyPrefs()});
 ['ui','qf'].forEach(k=>$('#p-'+k).onchange=e=>{P[k]=e.target.value;applyPrefs()});
 $('#pClose').onclick=closePrefs;$('#pReset').onclick=()=>{P={...DEF};applyPrefs();renderPrefs();toast('أعيدت الإعدادات الافتراضية')};
}
function openPrefs(){renderPrefs();const d=$('#prefs');d.classList.add('open');d.setAttribute('aria-hidden','false');const s=document.createElement('div');s.className='shade';s.id='shade';s.onclick=closePrefs;document.body.appendChild(s);setTimeout(()=>$('#pClose')?.focus(),50)}
function closePrefs(){const d=$('#prefs');d.classList.remove('open');d.setAttribute('aria-hidden','true');$('#shade')?.remove()}
$('#openPrefs').onclick=openPrefs;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closePrefs();closeModal()}});

/* ============ الصوت ============ */
let AC;function beep(ok){if(!P.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;(ok?[523,659,784]:[220,180]).forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ok?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.09);g.gain.exponentialRampToValueAtTime(.18,t+i*.09+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.09+.25);o.connect(g).connect(AC.destination);o.start(t+i*.09);o.stop(t+i*.09+.3)})}catch(e){}}
function burst(el){if(!P.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=el.getBoundingClientRect();for(let i=0;i<14;i++){const s=document.createElement('i');s.className='burst';s.style.left=r.left+r.width/2+'px';s.style.top=r.top+r.height/2+'px';s.style.setProperty('--x',(Math.random()*240-120)+'px');s.style.setProperty('--y',(Math.random()*-180-20)+'px');document.body.appendChild(s);setTimeout(()=>s.remove(),1100)}}

/* ============ الحوار ============ */
function modal(html,bind){const m=$('#modal');m.innerHTML=`<div class="dlg" role="dialog" aria-modal="true">${html}</div>`;m.hidden=false;m.onclick=e=>{if(e.target===m)closeModal()};bind&&bind(m);setTimeout(()=>$('input,textarea,select,button',m)?.focus(),30)}
function closeModal(){const m=$('#modal');m.hidden=true;m.innerHTML=''}
function confirmBox(msg,yes){modal(`<h3>تأكيد</h3><p>${esc(msg)}</p><div class="row"><button class="btn d" id="cy">نعم، احذف</button><button class="btn" id="cn">إلغاء</button></div>`,m=>{$('#cy',m).onclick=()=>{closeModal();yes()};$('#cn',m).onclick=closeModal})}

/* ============ التوجيه ============ */
const V=$('#view');
function route(){const h=location.hash.slice(1)||'home';closePrefs();
 $$('.nav a').forEach(a=>a.classList.toggle('on',h.startsWith(a.dataset.nav.split('-')[0])));
 if(h==='admin')return Admin.show();
 if(h==='play-setup')return setup();
 if(h==='play')return GAME?renderQ():setup();
 if(h==='results')return GAME?results():home();
 home()}
addEventListener('hashchange',()=>{stopTimer();route();scrollTo(0,0)});
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};

/* ============ الرئيسية ============ */
function home(){
 const total=DB.items.length+(DB.auto?Object.values(AUTO).flat().length:0);
 const best=Math.max(0,...Object.values(ST.best||{}));
 V.innerHTML=`<section class="hero"><div class="wrap hero-in">
  <div class="arch"><svg viewBox="0 0 600 700" preserveAspectRatio="none" aria-hidden="true">
   <defs><linearGradient id="gg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f3d98a"/><stop offset="1" stop-color="#b8901c"/></linearGradient>
   <radialGradient id="glow" cx="50%" cy="40%" r="55%"><stop offset="0" stop-color="#f3d98a" stop-opacity=".28"/><stop offset="1" stop-color="#f3d98a" stop-opacity="0"/></radialGradient></defs>
   <path d="M70 700V230C70 120 180 60 300 18C420 60 530 120 530 230V700Z" fill="url(#glow)"/>
   <path d="M70 700V230C70 120 180 60 300 18C420 60 530 120 530 230V700" fill="none" stroke="url(#gg)" stroke-width="5"/>
   <path d="M92 700V236C92 138 192 84 300 44C408 84 508 138 508 236V700" fill="none" stroke="url(#gg)" stroke-width="1.6" stroke-dasharray="2 7" stroke-linecap="round"/>
   <g fill="none" stroke="url(#gg)" stroke-width="2"><g transform="translate(300 78)"><rect x="-14" y="-14" width="28" height="28"/><rect x="-14" y="-14" width="28" height="28" transform="rotate(45)"/><circle r="5" fill="#f3d98a"/></g></g>
   <g class="lamp" stroke="#e2c063" fill="#e2c063" transform="translate(-64 70)"><line x1="160" y1="128" x2="160" y2="196" stroke-width="1.5"/><path d="M150 196h20l-4 10h-12z"/><path d="M146 206h28c0 20-6 32-14 36-8-4-14-16-14-36z" fill-opacity=".85"/><circle cx="160" cy="226" r="4" fill="#fff8d6"/>
   </g><g class="lamp" stroke="#e2c063" fill="#e2c063" transform="translate(64 70)"><line x1="440" y1="128" x2="440" y2="196" stroke-width="1.5"/><path d="M430 196h20l-4 10h-12z"/><path d="M426 206h28c0 20-6 32-14 36-8-4-14-16-14-36z" fill-opacity=".85"/><circle cx="440" cy="226" r="4" fill="#fff8d6"/></g>
   <g fill="none" stroke="#e2c063" stroke-opacity=".5"><path d="M110 668h380"/><path d="M130 683h340"/></g>
  </svg>
  <div class="title"><h1 class="medal" aria-label="الهدى والبيان"><span class="sr">الهدى والبيان</span><svg class="mring" viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="#e2c063"><circle r="97" stroke-width="2"/><circle r="92.5" stroke-width=".6"/><circle r="84" stroke-width=".8" stroke-opacity=".6"/></g></svg><svg class="mring spin" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="88.5" fill="none" stroke="#f3d98a" stroke-width="1.2" stroke-dasharray="1 5.6" stroke-linecap="round"/><g fill="#f3d98a" class="tw"><g transform="rotate(0) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(30) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(60) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(90) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(120) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(150) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(180) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(210) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(240) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(270) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(300) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(330) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g></g></svg><i class="logo" aria-hidden="true"></i><i class="shine" aria-hidden="true"></i></h1><p>في معرفة أسرار القرآن</p><span class="ay">﴿ هَٰذَا بَيَانٞ لِّلنَّاسِ وَهُدٗى وَمَوۡعِظَةٞ لِّلۡمُتَّقِينَ ﴾ <span class="ref" style="color:inherit;opacity:.7">[آل عمران ١٣٨]</span></span></div></div>
  <div class="hero-side"><h2>مسابقة قرآنية تجمع العلم بالمتعة</h2>
   <p>${AR(DB.cats.length)} قسمًا من علوم القرآن، و${AR(TYPES.length)} نمطًا من الأسئلة، وبنك معلومات موثق من الصحيحين وكتب التفسير وعلوم القرآن، مع أسئلة تتولّد من نص المصحف نفسه.</p>
   <div class="cta"><button class="btn g" data-go="mix">ابدأ التحدي</button><button class="btn o" data-quick="wheel">عجلة المفاجآت</button><button class="btn o" data-quick="box">صندوق الأسرار</button><button class="btn o" data-quick="quick">الجواب السريع</button><button class="btn o" data-teams>مسابقة الفرق</button></div>
   <div class="kpis"><div class="kpi"><b>${AR(total)}</b><span>سؤالًا في البنك</span></div><div class="kpi"><b>${AR(DB.cats.length)}</b><span>قسمًا</span></div><div class="kpi"><b>${AR(TYPES.length)}</b><span>نمطًا</span></div><div class="kpi"><b>${AR(best)}</b><span>أعلى نتيجة لك</span></div></div>
  </div></div></section>
 <section class="sec"><div class="wrap"><h2>أقسام المسابقة</h2><p class="lead">اختر قسمًا لتبدأ، أو اختر «ابدأ التحدي» لأسئلة منوعة من كل الأقسام. يظهر تحت كل قسم عدد أسئلته.</p>
  <div class="grid">${DB.cats.map((c,i)=>`<button class="card" data-cat="${esc(c.id)}"><span class="star"><i>${AR(i+1)}</i></span><span><h3>${esc(c.name)}</h3><p>${esc(c.desc||'')}</p><small>${AR(itemsOf(c.id).length)} سؤالًا${ST.best?.[c.id]?' · أفضل نتيجة '+AR(ST.best[c.id]):''}</small></span></button>`).join('')}</div></div></section>
 <section class="sec band"><div class="wrap"><h2>أنماط الأسئلة</h2><p class="lead">يتكرر السؤال الواحد بأنماط مختلفة؛ فمعلومة واحدة قد تأتيك اختيارًا من متعدد، ثم صحًّا أو خطأ، ثم سؤالًا عكسيًّا أو توصيلًا.</p>
  <div class="grid">${TYPES.map((t,i)=>`<button class="card" data-type="${t.id}"><span class="star gold"><i>${AR(i+1)}</i></span><span><h3>${t.n}</h3><p>${t.d}</p></span></button>`).join('')}</div></div></section>
 <section class="sec"><div class="wrap"><h2>سجلّك</h2><div class="kpis" style="color:var(--ink)">
  <div class="kpi"><b style="color:var(--pri)">${AR(ST.games)}</b><span>مسابقة</span></div><div class="kpi"><b style="color:var(--pri)">${AR(ST.answered)}</b><span>سؤالًا أجبت عنه</span></div>
  <div class="kpi"><b style="color:var(--pri)">${AR(ST.answered?Math.round(ST.correct/ST.answered*100):0)}٪</b><span>نسبة الصواب</span></div><div class="kpi"><b style="color:var(--pri)">${AR(ST.streak)}</b><span>أطول سلسلة صحيحة</span></div></div></div></section>`;
 $$('[data-cat]',V).forEach(b=>b.onclick=()=>{SEL.cat=b.dataset.cat;SEL.types=null;go('play-setup')});
 $$('[data-type]',V).forEach(b=>b.onclick=()=>{SEL.cat=null;SEL.types=[b.dataset.type];go('play-setup')});
 $$('[data-quick]',V).forEach(b=>b.onclick=()=>startGame(null,[b.dataset.quick],P.count));
 $('[data-teams]',V).onclick=()=>{SEL.mode='team';go('play-setup')};
 $('[data-go=mix]',V).onclick=()=>startGame(null,avail(null),P.count);
}

/* ============ إعداد المسابقة ============ */
const SEL={cat:null,types:null,mode:'solo'};
const COLORS=['#0e7a62','#b8901c','#2f6fb3','#b3474f','#6b3fa0','#c2671b','#1f8a8a','#7a5c2e'];
let TEAMS=store.get('teams',null)||[{name:'فريق النور',color:COLORS[0],cats:[],types:[]},{name:'فريق الهدى',color:COLORS[1],cats:[],types:[]}];
const saveTeams=()=>store.set('teams',TEAMS);
const teamAvail=t=>{const cs=t.cats.length?t.cats:[null];return[...new Set(cs.flatMap(c=>avail(c)))]};
const modeTabs=()=>`<div class="tabs mode" role="tablist"><button role="tab" aria-selected="${SEL.mode!=='team'}" data-mode="solo">مسابقة فردية</button><button role="tab" aria-selected="${SEL.mode==='team'}" data-mode="team">مسابقة الفرق</button></div>`;
const bindMode=()=>$$('[data-mode]').forEach(b=>b.onclick=()=>{SEL.mode=b.dataset.mode;setup()});
const OPEN=new Set();
function teamCard(t,i){const av=teamAvail(t),nt=t.types.filter(x=>av.includes(x)).length;
 return`<div class="panel team" style="--tc:${t.color}"><div class="row th"><span class="dot"></span><input type="text" class="tname" data-i="${i}" value="${esc(t.name)}" maxlength="30" aria-label="اسم الفريق ${AR(i+1)}"><button class="btn s d" data-del="${i}" ${TEAMS.length<=2?'disabled':''}>حذف</button></div>
 <div class="swatches">${COLORS.map(c=>`<button class="sw" data-i="${i}" data-c="${c}" style="background:${c}" aria-label="لون الفريق" aria-pressed="${t.color===c}"></button>`).join('')}</div>
 <details data-k="${i}c" ${OPEN.has(i+'c')?'open':''}><summary>الأقسام: ${t.cats.length?AR(t.cats.length)+' مختارة':'كل الأقسام'}</summary><div class="chips">${DB.cats.map(c=>`<button class="chip" data-i="${i}" data-tc="${esc(c.id)}" aria-pressed="${t.cats.includes(c.id)}">${esc(c.name)}</button>`).join('')}</div></details>
 <details data-k="${i}t" ${OPEN.has(i+'t')?'open':''}><summary>الأنماط: ${nt?AR(nt)+' مختارة':'كل الأنماط المتاحة'}</summary><div class="chips">${TYPES.map(x=>`<button class="chip ${av.includes(x.id)?'':'dis'}" data-i="${i}" data-tt="${x.id}" aria-pressed="${t.types.includes(x.id)}" ${av.includes(x.id)?'':'disabled'}>${x.n}</button>`).join('')}</div></details></div>`}
function teamSetup(){
 V.innerHTML=`<div class="wrap sec"><h2>تجهيز المسابقة</h2>${modeTabs()}<p class="lead">أضف الفرق (من فريقين إلى ثمانية)، واختر لكل فريق اسمه ولونه وأقسامه وأنماطه. الفريق الذي لا تُختار له أقسام تأتيه أسئلة من كل الأقسام. تتناوب الفرق على الأسئلة دورًا بدور.</p>
 <div class="teams">${TEAMS.map(teamCard).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn" id="tadd" ${TEAMS.length>=8?'disabled':''}>+ إضافة فريق</button><button class="btn s" id="tcopy">تطبيق اختيارات الفريق الأول على كل الفرق</button></div>
 <div class="panel" style="margin-top:18px"><h3>عدد الأسئلة لكل فريق</h3><div class="chips">${[3,5,7,10].map(n=>`<button class="chip" data-r="${n}" aria-pressed="${P.rounds===n}">${AR(n)}</button>`).join('')}</div>
 <h3 style="margin-top:16px">المؤقت</h3><label class="switch">مؤقت ${AR(P.secs)} ثانية لكل سؤال<input type="checkbox" id="stm" ${P.timer?'checked':''}></label></div>
 <div class="row" style="margin-top:22px;justify-content:center"><button class="btn g" id="tgo" style="min-width:240px;font-size:1.15rem">ابدأ مسابقة الفرق</button></div></div>`;
 const re=()=>{saveTeams();teamSetup()};bindMode();
 $$('.tname').forEach(e=>e.oninput=()=>{TEAMS[e.dataset.i].name=e.value;saveTeams()});
 $$('details[data-k]').forEach(d=>d.ontoggle=()=>d.open?OPEN.add(d.dataset.k):OPEN.delete(d.dataset.k));
 $$('.sw').forEach(b=>b.onclick=()=>{TEAMS[b.dataset.i].color=b.dataset.c;re()});
 $$('[data-tc]').forEach(b=>b.onclick=()=>{const t=TEAMS[b.dataset.i],c=b.dataset.tc;t.cats=t.cats.includes(c)?t.cats.filter(x=>x!==c):[...t.cats,c];re()});
 $$('[data-tt]').forEach(b=>b.onclick=()=>{const t=TEAMS[b.dataset.i],c=b.dataset.tt;t.types=t.types.includes(c)?t.types.filter(x=>x!==c):[...t.types,c];re()});
 $$('[data-del]').forEach(b=>b.onclick=()=>{TEAMS.splice(+b.dataset.del,1);OPEN.clear();re()});
 $('#tadd').onclick=()=>{const used=TEAMS.map(t=>t.color);TEAMS.push({name:'الفريق '+AR(TEAMS.length+1),color:COLORS.find(c=>!used.includes(c))||pick(COLORS),cats:[],types:[]});re()};
 $('#tcopy').onclick=()=>{TEAMS.forEach(t=>{t.cats=TEAMS[0].cats.slice();t.types=TEAMS[0].types.slice()});re();toast('طُبّقت اختيارات الفريق الأول على كل الفرق')};
 $$('[data-r]').forEach(b=>b.onclick=()=>{P.rounds=+b.dataset.r;applyPrefs();teamSetup()});
 $('#stm').onchange=e=>{P.timer=e.target.checked;applyPrefs()};
 $('#tgo').onclick=()=>{if(TEAMS.some(t=>!t.name.trim()))return toast('اكتب اسمًا لكل فريق');startTeams()}}
function startTeams(){const seen=new Set(),n=P.rounds;
 const per=TEAMS.map((t,ti)=>{const av=teamAvail(t);let types=t.types.filter(x=>av.includes(x));if(!types.length)types=av;const list=[];let g=0;
  while(list.length<n&&g++<n*30){const ty=pick(types),c=t.cats.length?pick(t.cats):(['wheel','box'].includes(ty)?null:(Math.random()<.5?null:pick(DB.cats).id));const q=gen(ty,c);if(!q||seen.has(q.key))continue;seen.add(q.key);q.team=ti;list.push(q)}return list});
 if(per.some(l=>!l.length))return toast('لا توجد أسئلة كافية لأحد الفرق، غيّر اختياراته');
 const m=Math.min(...per.map(l=>l.length)),qs=[];for(let r=0;r<m;r++)per.forEach(l=>qs.push(l[r]));
 GAME={cat:null,qs,i:0,log:[],teams:TEAMS.map(t=>({name:t.name.trim(),color:t.color,cats:t.cats.slice(),score:0,ok:0,n:0,streak:0,best:0,life:{half:1,skip:1}}))};go('play')}
const CUR=()=>GAME.teams?GAME.teams[GAME.qs[Math.min(GAME.i,GAME.qs.length-1)].team]:GAME;
const board=cur=>`<div class="board">${GAME.teams.map((t,i)=>`<div class="bt ${i===cur?'on':''}" style="--tc:${t.color}"><span class="dot"></span><b>${esc(t.name)}</b><span class="sc" id="sc${i}">${AR(t.score)}</span><span class="adj"><button data-adj="${i}" data-v="5" aria-label="إضافة خمس نقاط لـ${esc(t.name)}">+٥</button><button data-adj="${i}" data-v="-5" aria-label="خصم خمس نقاط من ${esc(t.name)}">−٥</button></span></div>`).join('')}</div>`;
function refreshBoard(){if(!GAME.teams)return;GAME.teams.forEach((t,i)=>{const e=$('#sc'+i);if(e)e.textContent=AR(t.score)});const h=$('#hsc');if(h)h.textContent=AR(CUR().score)+' نقطة'}
function bindBoard(){$$('[data-adj]').forEach(b=>b.onclick=()=>{const t=GAME.teams[b.dataset.adj];t.score=Math.max(0,t.score+ +b.dataset.v);refreshBoard();toast((+b.dataset.v>0?'أضيفت ٥ نقاط لـ':'خُصمت ٥ نقاط من ')+t.name)})}
function turnScreen(q){stopTimer();const t=GAME.teams[q.team],k=GAME.teams.length;
 V.innerHTML=`<div class="play">${board(q.team)}<div class="turn" style="--tc:${t.color}"><p>الجولة ${AR(Math.floor(GAME.i/k)+1)} من ${AR(Math.ceil(GAME.qs.length/k))}</p><h2>دور ${esc(t.name)}</h2><p class="note">${TN[q.type]}${q.cat?' · '+esc(catName(q.cat)):''}</p><button class="btn g" id="tgo2">ابدأ السؤال</button></div></div>`;
 bindBoard();$('#tgo2').focus();$('#tgo2').onclick=()=>{q.intro=1;renderQ()}}
function setup(){if(SEL.mode==='team')return teamSetup();const c=SEL.cat,av=avail(c);let types=(SEL.types||av).filter(t=>av.includes(t));if(!types.length)types=av.slice();
 const draw=()=>{V.innerHTML=`<div class="wrap sec"><h2>تجهيز المسابقة</h2>${modeTabs()}<p class="lead">اختر القسم والأنماط وعدد الأسئلة. الأنماط الباهتة غير متاحة في القسم المختار لعدم وجود مادة كافية لها.</p>
 <div class="setup"><div class="panel"><h3>القسم</h3><div class="field"><select id="sc"><option value="">جميع الأقسام (منوّع)</option>${DB.cats.map(x=>`<option value="${esc(x.id)}" ${x.id===c?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
  <h3>عدد الأسئلة</h3><div class="chips">${[5,10,15,20,30].map(n=>`<button class="chip" data-n="${n}" aria-pressed="${P.count===n}">${AR(n)}</button>`).join('')}</div>
  <h3 style="margin-top:18px">المؤقت</h3><label class="switch">مؤقت ${AR(P.secs)} ثانية لكل سؤال<input type="checkbox" id="stm" ${P.timer?'checked':''}></label></div>
 <div class="panel"><div class="row" style="justify-content:space-between"><h3>أنماط الأسئلة</h3><button class="btn s" id="sall">تحديد الكل</button></div>
  <div class="chips">${TYPES.map(t=>`<button class="chip ${av.includes(t.id)?'':'dis'}" data-t="${t.id}" aria-pressed="${types.includes(t.id)}" ${av.includes(t.id)?'':'disabled'}>${t.n}</button>`).join('')}</div></div></div>
 <div class="row" style="margin-top:22px;justify-content:center"><button class="btn g" id="sgo" style="min-width:220px;font-size:1.15rem">ابدأ المسابقة</button></div></div>`;
 bindMode();$('#sc').onchange=e=>{SEL.cat=e.target.value||null;SEL.types=types;setup()};
 $$('[data-n]').forEach(b=>b.onclick=()=>{P.count=+b.dataset.n;applyPrefs();draw()});
 $('#stm').onchange=e=>{P.timer=e.target.checked;applyPrefs()};
 $$('[data-t]').forEach(b=>b.onclick=()=>{const t=b.dataset.t;types=types.includes(t)?types.filter(x=>x!==t):[...types,t];SEL.types=types;b.setAttribute('aria-pressed',types.includes(t))});
 $('#sall').onclick=()=>{types=types.length===av.length?[]:av.slice();SEL.types=types;draw()};
 $('#sgo').onclick=()=>{if(!types.length)return toast('اختر نمطًا واحدًا على الأقل');startGame(c,types,P.count)}};draw()}

/* ============ اللعب ============ */
let GAME=null,TM=null;
function startGame(cat,types,n){const qs=[],seen=new Set();let g=0;
 while(qs.length<n&&g++<n*25){const t=pick(types);const c=cat||(['wheel','box'].includes(t)?null:(Math.random()<.5?null:pick(DB.cats).id));const q=gen(t,c);if(!q||seen.has(q.key))continue;seen.add(q.key);qs.push(q)}
 if(!qs.length)return toast('لا توجد أسئلة كافية لهذا الاختيار');
 GAME={cat,qs,i:0,score:0,ok:0,streak:0,best:0,log:[],life:{half:1,skip:1}};go('play')}
function stopTimer(){clearInterval(TM);TM=null}
function startTimer(sec,onEnd){stopTimer();if(!sec)return;const t0=Date.now(),el=$('#tmr');if(!el)return;el.hidden=false;
 TM=setInterval(()=>{const left=Math.max(0,sec-(Date.now()-t0)/1000);el.style.setProperty('--p',left/sec*100);el.classList.toggle('low',left<5);$('span',el).textContent=AR(Math.ceil(left));GAME.left=left/sec;if(left<=0){stopTimer();onEnd()}},200)}
function renderQ(){const G0=GAME,q=G0.qs[G0.i];if(!q)return results();if(G0.teams&&!q.intro)return turnScreen(q);const S=CUR(),tm=G0.teams?G0.teams[q.team]:null;
 const pct=G0.i/G0.qs.length*100;
 V.innerHTML=`<div class="play"><div class="hud"><span class="pill">${AR(G0.i+1)} / ${AR(G0.qs.length)}</span><div class="prog"><i style="width:${pct}%"></i></div><span class="pill gold" id="hsc">${AR(S.score)} نقطة</span></div>${tm?board(q.team):''}
 <article class="qcard" id="qc"><div class="qhead"><div class="row">${tm?`<span class="tag" style="background:${tm.color};color:#fff">${esc(tm.name)}</span>`:''}<span class="tag">${TN[q.type]}</span><span class="tag c">${esc(q.cat?catName(q.cat):'منوّع')}</span>${S.streak>=3?`<span class="tag c">سلسلة ${AR(S.streak)}</span>`:''}</div><div class="timer" id="tmr" hidden><span></span></div></div><div id="qb"></div></article></div>`;
 const qb=$('#qb');if(tm)bindBoard();
 if(q.type==='wheel'&&q.stage)return wheelStage(q,qb);
 if(q.type==='box'&&q.stage)return boxStage(q,qb);
 body(q,qb)}
function body(q,qb){
 const t=q.inner||q.type;let h='';
 if(t==='guess'){q.shown=1;h+=`<p class="qtext">${esc(q.prompt)}</p><ol class="clues" id="cl">${q.full.slice(0,1).map(c=>`<li>${fmt(c)}</li>`).join('')}</ol>`}
 else if(q.lead)h+=`<p class="qtext">${q.lead}</p><div class="verse">${fmt(q.prompt)}</div>`;
 else if(t==='tf')h+=`<p class="qtext">${fmt(q.prompt)}</p>${q.claim!=null?`<div class="verse" style="font-family:var(--ui);font-size:1.15rem;line-height:1.8"><span class="lbl">الإجابة المقترحة:</span> ${fmt(q.claim)}</div>`:''}`;
 else if(t==='listen')h+=`<p class="qtext">${esc(q.prompt)}</p><div class="audio"><button class="playbtn" id="pl" aria-label="تشغيل التلاوة"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></button></div>`;
 else h+=`<p class="qtext">${fmt(q.prompt)}</p>`;
 if(q.verse)h+=`<div class="verse">${esc(q.verse)}</div>`;
 if(q.verseHTML)h+=`<div class="verse">${q.verseHTML}</div>`;
 const R=RENDER[t]||RENDER.opts;h+=R.html(q);
 h+=`<div class="tools" id="tools">${q.opts&&q.opts.length>=4?`<button class="btn s" id="lh" ${CUR().life.half?'':'disabled'}>حذف إجابتين (${AR(CUR().life.half)})</button>`:''}${t==='guess'?`<button class="btn s" id="lg">تلميح آخر</button>`:''}<button class="btn s" id="ls" ${CUR().life.skip?'':'disabled'}>تخطَّ السؤال (${AR(CUR().life.skip)})</button></div><div id="fbk"></div>`;
 qb.innerHTML=h;R.bind(q,qb);
 $('#lh')?.addEventListener('click',()=>{CUR().life.half--;const wrong=$$('.opt',qb).filter(b=>b.dataset.v!==q.ans);sample(wrong,2).forEach(b=>b.classList.add('gone'));$('#lh').disabled=true});
 $('#ls')?.addEventListener('click',()=>{CUR().life.skip--;stopTimer();GAME.log.push({q,skip:1});GAME.i++;renderQ()});
 $('#lg')?.addEventListener('click',()=>{if(q.shown<q.full.length){q.shown++;$('#cl').insertAdjacentHTML('beforeend',`<li>${fmt(q.full[q.shown-1])}</li>`)}if(q.shown>=q.full.length)$('#lg').disabled=true});
 if(t==='listen')bindAudio(q);
 const sec=q.time||(P.timer?P.secs+(['match','order','classify'].includes(t)?30:0):0);GAME.left=1;
 startTimer(sec,()=>R.timeout?R.timeout(q,qb):finish(q,false,'انتهى الوقت'))}
// تشغيل الصوت من ملفات الصفحة
const AUD={};
async function bindAudio(q){const b=$('#pl');const id=q.audio.split(':').map(x=>x.padStart(3,'0')).join(''),f=GAS?'https://everyayah.com/data/Alafasy_64kbps/'+id+'.mp3':'audio/'+id+'.mp3';
 b.onclick=async()=>{try{let a=AUD[f];if(!a){let src=f;if(!GAS)try{const r=await fetch(f);if(r.ok)src=URL.createObjectURL(await r.blob())}catch(e){}a=AUD[f]=new Audio(src)}
  Object.values(AUD).forEach(x=>x!==a&&x.pause());a.currentTime=0;b.classList.add('on');a.onended=()=>b.classList.remove('on');await a.play()}catch(e){b.classList.remove('on');toast('تعذّر تشغيل الصوت في هذا المتصفح')}}}
const KEYS='أبجد';
const RENDER={
 opts:{html:q=>`<div class="opts ${q.opts.length===2?'two':''}">${q.opts.map((o,i)=>`<button class="opt ${q.vopts?'q':''}" data-v="${esc(o)}"><span class="k">${q.opts.length===2?'':KEYS[i]}</span><span>${q.vopts?esc(o):fmt(o)}</span></button>`).join('')}</div>`,
  bind:(q,qb)=>$$('.opt',qb).forEach(b=>b.onclick=()=>{const ok=b.dataset.v===q.ans;$$('.opt',qb).forEach(x=>{x.disabled=true;if(x.dataset.v===q.ans)x.classList.add('ok')});if(!ok)b.classList.add('bad');finish(q,ok,b.dataset.v,b)})},
 tf:{html:q=>`<div class="opts two"><button class="opt tfbig" data-v="صح">صح</button><button class="opt tfbig" data-v="خطأ">خطأ</button></div>`,bind:(q,qb)=>RENDER.opts.bind(q,qb)},
 error:{html:q=>`<div class="verse">${q.tokens.map((w,i)=>`<button class="w" data-i="${i}">${esc(w)}</button>`).join(' ')}</div>`,
  bind:(q,qb)=>$$('.w',qb).forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===q.bad;$$('.w',qb).forEach(x=>x.disabled=true);$(`.w[data-i="${q.bad}"]`,qb).classList.add('ok');if(!ok)b.classList.add('bad');finish(q,ok,b.textContent,b)})},
 match:{html:q=>{q.right=shuffle(q.pairs.map(p=>p[1]));return`<div class="match"><div class="col">${q.pairs.map((p,i)=>`<button class="mi" data-l="${i}">${fmt(p[0])}</button>`).join('')}</div><div class="col">${q.right.map((a,i)=>`<button class="mi" data-r="${i}">${fmt(a)}</button>`).join('')}</div></div><div class="row" style="margin-top:12px"><button class="btn p" id="chk" disabled>تحقّق</button><span class="note">اضغط عنصرًا من اليمين ثم ما يقابله من اليسار.</span></div>`},
  bind:(q,qb)=>{const M={},cols=['#0b5d4b','#b8901c','#6b3fa0','#c0392b'];let sel=null;
   const paint=()=>{$$('[data-l]',qb).forEach(b=>{const l=+b.dataset.l;b.classList.toggle('sel',sel===l);if(M[l]!=null){b.dataset.pair=AR(l+1);b.style.setProperty('--pc',cols[l])}else delete b.dataset.pair});
    $$('[data-r]',qb).forEach(b=>{const r=+b.dataset.r,l=Object.keys(M).find(k=>M[k]===r);if(l!=null){b.dataset.pair=AR(+l+1);b.style.setProperty('--pc',cols[l])}else delete b.dataset.pair});$('#chk').disabled=Object.keys(M).length<q.pairs.length};
   $$('[data-l]',qb).forEach(b=>b.onclick=()=>{sel=+b.dataset.l;paint()});
   $$('[data-r]',qb).forEach(b=>b.onclick=()=>{if(sel==null)return toast('اختر عنصرًا من العمود الأيمن أولًا');const r=+b.dataset.r;for(const k in M)if(M[k]===r)delete M[k];M[sel]=r;sel=null;paint()});
   $('#chk').onclick=()=>{let n=0;q.pairs.forEach((p,l)=>{const ok=q.right[M[l]]===p[1];n+=ok;$(`[data-l="${l}"]`,qb).classList.add(ok?'ok':'bad')});$$('.mi',qb).forEach(x=>x.disabled=true);$('#chk').disabled=true;
    q.e='التوصيل الصحيح: '+q.pairs.map(p=>plain(p[0]).slice(0,60)+' ← '+plain(p[1])).join(' | ');finish(q,n===q.pairs.length,AR(n)+' من '+AR(q.pairs.length),null,n/q.pairs.length)}},
  timeout:(q,qb)=>$('#chk').disabled?finish(q,false,'انتهى الوقت'):$('#chk').click()},
 order:{html:q=>{q.pool=shuffle(q.items.map((t,i)=>({t,i})));if(q.pool.every((x,j)=>x.t===q.items[j]))q.pool.reverse();const w=q.words?'words':'';return`<div class="seq ${w}" id="seq" data-ph="اضغط العناصر بالترتيب الصحيح لتظهر هنا"></div><div class="pool ${w}" id="pool">${q.pool.map((x,j)=>`<button class="tok" data-j="${j}">${esc(x.t)}</button>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn p" id="chk" disabled>تحقّق</button><button class="btn s" id="clr">إعادة</button></div>`},
  bind:(q,qb)=>{const seq=$('#seq',qb),pool=$('#pool',qb);const upd=()=>$('#chk').disabled=seq.children.length<q.items.length;
   qb.addEventListener('click',e=>{const b=e.target.closest('.tok');if(!b||b.disabled)return;(b.parentNode===pool?seq:pool).appendChild(b);upd()});
   $('#clr').onclick=()=>{$$('.tok',seq).forEach(b=>pool.appendChild(b));upd()};
   $('#chk').onclick=()=>{const got=$$('.tok',seq).map(b=>q.pool[b.dataset.j].t);let n=0;$$('.tok',seq).forEach((b,k)=>{const ok=got[k]===q.items[k];n+=ok;b.classList.add(ok?'ok':'bad');b.disabled=true});$$('.tok',pool).forEach(b=>b.disabled=true);$('#chk').disabled=$('#clr').disabled=true;
    if(!q.e)q.e=q.words?'الآية: «'+QV[q.ref]+'|'+q.ref+'»':'';if(!q.words)q.e=(q.e?q.e+' — ':'')+'الترتيب الصحيح: '+q.items.join(' ← ');finish(q,n===q.items.length,got.join(' ← '),null,n/q.items.length)}},
  timeout:(q,qb)=>finish(q,false,'انتهى الوقت')},
 classify:{html:q=>{q.all=shuffle(q.groups.flatMap((g,gi)=>g.i.map(t=>({t,gi}))));return`<p class="note">اضغط عنصرًا ثم اضغط المجموعة التي ينتمي إليها.</p><div class="pool" id="pool">${q.all.map((x,j)=>`<button class="tok" data-j="${j}">${esc(x.t)}</button>`).join('')}</div><div class="bins">${q.groups.map((g,gi)=>`<div class="bin" data-g="${gi}" role="button" tabindex="0"><b>${esc(g.n)}</b></div>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn p" id="chk" disabled>تحقّق</button></div>`},
  bind:(q,qb)=>{let sel=null;const pool=$('#pool',qb);const upd=()=>$('#chk').disabled=$$('.tok',pool).length>0;
   qb.addEventListener('click',e=>{const t=e.target.closest('.tok');if(t&&!t.disabled){$$('.tok.sel',qb).forEach(x=>x.classList.remove('sel'));if(t.parentNode!==pool){pool.appendChild(t);sel=null;upd();return}sel=t;t.classList.add('sel');$$('.bin',qb).forEach(b=>b.classList.add('arm'));return}
    const bin=e.target.closest('.bin');if(bin&&sel){bin.appendChild(sel);sel.classList.remove('sel');sel=null;$$('.bin',qb).forEach(b=>b.classList.remove('arm'));upd()}});
   $$('.bin',qb).forEach(b=>b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();b.click()}});
   $('#chk').onclick=()=>{let n=0;$$('.bin',qb).forEach(b=>$$('.tok',b).forEach(t=>{const ok=q.all[t.dataset.j].gi===+b.dataset.g;n+=ok;t.classList.add(ok?'ok':'bad');t.disabled=true}));$('#chk').disabled=true;
    q.e=q.groups.map(g=>g.n+': '+g.i.join('، ')).join(' — ');finish(q,n===q.all.length,AR(n)+' من '+AR(q.all.length),null,n/q.all.length)}},
  timeout:(q,qb)=>finish(q,false,'انتهى الوقت')}
};
function finish(q,ok,given,el,part){stopTimer();if(q.done)return;q.done=1;const G0=GAME,S=CUR();
 let pts=0;const t=q.inner||q.type;
 if(ok){pts=10;if(t==='quick'||q.time)pts+=Math.round(10*(G0.left||0));if(t==='guess')pts=Math.max(4,12-3*(q.shown||1)+3);S.streak++;if(S.streak>=3)pts=Math.round(pts*1.5);pts=Math.round(pts*(q.mult||1));S.ok++}
 else{if(part)pts=Math.round(10*part*.5);S.streak=0}
 pts+=q.bonus||0;S.score+=pts;S.best=Math.max(S.best,S.streak);if(G0.teams){S.n++;refreshBoard()}
 G0.log.push({q,ok,given,pts});beep(ok);if(ok&&el)burst(el);if(ok&&!el)burst($('#qc'));
 $$('.opt,#lh,#ls,#lg',$('#qb')).forEach(b=>b.disabled=true);
 const fb=$('#fbk');fb.innerHTML=`<div class="fb ${ok?'ok':'bad'}"><h4>${ok?'أحسنت! إجابة صحيحة':given==='انتهى الوقت'?'انتهى الوقت':'إجابة غير صحيحة'} ${pts?`<span class="pill" style="margin-inline-start:6px">+${AR(pts)}</span>`:''}</h4>
  ${!ok&&q.ans&&!['match','order','classify'].includes(t)?`<p><b>الإجابة الصحيحة:</b> ${fmt(q.ans)}</p>`:''}${q.e?`<p>${fmt(q.e)}</p>`:''}${q.s?`<p class="src">المصدر: ${esc(q.s)}</p>`:''}
  <div class="row" style="margin-top:10px"><button class="btn p" id="nx">${G0.i+1<G0.qs.length?(G0.teams?'دور الفريق التالي':'السؤال التالي'):(G0.teams?'إعلان النتائج':'عرض النتيجة')}</button></div></div>`;
 $('#nx').focus({preventScroll:true});fb.scrollIntoView({behavior:P.motion?'smooth':'auto',block:'nearest'});
 $('#nx').onclick=()=>{G0.i++;renderQ();scrollTo(0,0)}}
function innerQ(c,q0){const av=avail(c).filter(t=>INNER.includes(t));for(let k=0;k<20;k++){const t=pick(av),q=gen(t,c);if(q&&!GAME.qs.some(x=>x.key===q.key)){q.inner=q.type;q.type=q0.type;return q}}return null}
function wheelStage(q,qb){const segs=sample(DB.cats.filter(c=>avail(c.id).some(t=>INNER.includes(t))),8),n=segs.length,R=150,cols=['var(--pri)','var(--gold)'];
 const arc=i=>{const a0=i/n*2*Math.PI-Math.PI/2,a1=(i+1)/n*2*Math.PI-Math.PI/2;return`M0 0L${R*Math.cos(a0)} ${R*Math.sin(a0)}A${R} ${R} 0 0 1 ${R*Math.cos(a1)} ${R*Math.sin(a1)}Z`};
 qb.innerHTML=`<div class="stage"><p class="qtext">أدر العجلة لتختار قسم سؤالك!</p><div class="wheel"><span class="pin"></span><svg viewBox="-160 -160 320 320" id="wh"><circle r="158" fill="var(--hero2)"/>${segs.map((c,i)=>{const mid=(i+.5)/n*360-90;return`<path d="${arc(i)}" fill="${cols[i%2]}" stroke="var(--hero2)" stroke-width="2"/><text transform="rotate(${mid}) translate(${R*.58} 0) rotate(${mid>90&&mid<270?180:0})" text-anchor="middle" dominant-baseline="middle" font-size="11.5" font-weight="700" fill="${i%2?'#2a1f00':'#fff'}" font-family="var(--ui)">${esc(c.name.length>14?c.name.slice(0,13)+'…':c.name)}</text>`}).join('')}<circle r="22" fill="var(--gold)" stroke="var(--hero2)" stroke-width="4"/></svg></div><button class="btn g" id="spin">أدِر العجلة</button></div>`;
 $('#spin').onclick=()=>{$('#spin').disabled=true;const k=rnd(n),deg=360*6-((k+.5)/n*360);const w=$('#wh');w.style.transform=`rotate(${deg}deg)`;
  setTimeout(()=>{const c=segs[k].id,iq=innerQ(c,q);if(!iq)return toast('تعذر توليد سؤال');Object.assign(q,iq,{stage:0});toast('القسم: '+catName(c));$('.qhead .tag.c').textContent=catName(c);body(q,qb)},P.motion?4100:200)}}
function boxStage(q,qb){const C=shuffle([{t:'نقاط ×٢',mult:2},{t:'نقاط ×٣',mult:3},{t:'سؤال عادي'},{t:'هدية +١٥',bonus:15},{t:'سؤال سريع',time:12},{t:'نقاط ×٢',mult:2}]);
 qb.innerHTML=`<div class="stage"><p class="qtext">اختر صندوقًا من صناديق الأسرار</p><div class="boxes">${C.map((x,i)=>`<button class="box" data-i="${i}" aria-label="صندوق ${AR(i+1)}">؟</button>`).join('')}</div><p class="note">قد يخفي الصندوق مضاعفة للنقاط أو هدية أو سؤالًا سريعًا.</p></div>`;
 $$('.box',qb).forEach(b=>b.onclick=()=>{const x=C[b.dataset.i];$$('.box',qb).forEach(o=>{o.disabled=true;if(o!==b)o.classList.add('dim')});b.classList.add('open');b.textContent=x.t;
  setTimeout(()=>{const iq=innerQ(GAME.cat,q);if(!iq)return toast('تعذر توليد سؤال');Object.assign(q,iq,{stage:0,mult:x.mult,bonus:x.bonus});if(x.time)q.time=x.time;toast('في الصندوق: '+x.t);body(q,qb)},P.motion?1100:150)})}

/* ============ النتيجة ============ */
function results(){stopTimer();if(GAME.teams)return teamResults();const G0=GAME;if(!G0.saved){G0.saved=1;const ans=G0.log.filter(l=>!l.q.skip&&!l.skip);ST.games++;ST.answered+=ans.length;ST.correct+=G0.ok;ST.streak=Math.max(ST.streak,G0.best);const k=G0.cat||'all';ST.best[k]=Math.max(ST.best[k]||0,G0.score);saveST()}
 const n=G0.qs.length,p=Math.round(G0.ok/n*100);
 const rank=p>=90?'حافظٌ متقن':p>=75?'طالب علم نجيب':p>=50?'سائرٌ على الطريق':'بداية مباركة';
 V.innerHTML=`<div class="play result"><div class="qcard"><div class="ring" style="--p:${p}"><div><b>${AR(p)}٪</b><span>نسبة الصواب</span></div></div><div class="rank">${rank}</div>
 <p>أجبت عن ${AR(G0.ok)} من ${AR(n)} إجابةً صحيحة، وجمعت <b>${AR(G0.score)}</b> نقطة، وأطول سلسلة صحيحة ${AR(G0.best)}.</p>
 <div class="row" style="justify-content:center"><button class="btn g" id="again">مسابقة جديدة بنفس الاختيار</button><a class="btn" href="#home">الرئيسية</a></div>
 <div class="review"><h3 style="font-family:var(--head);color:var(--pri);margin:0">مراجعة الأسئلة</h3>${G0.log.map((l,i)=>{const q=l.q;const pr=q.type==='surah'||q.type==='listen'?'«'+(QV[q.ref]||'')+'»':plain(q.prompt);
  return`<div class="rv ${l.ok?'':'bad'}"><p><b>${AR(i+1)}. ${TN[q.inner||q.type]}${q.inner?' ('+TN[q.type]+')':''}:</b> ${esc(pr).slice(0,220)}</p>${l.skip?'<p class="m">تم تخطيه</p>':`<p class="m">إجابتك: ${esc(plain(l.given))}${!l.ok&&q.ans?' — الصحيح: '+esc(plain(q.ans)):''}</p>`}</div>`}).join('')}</div></div></div>`;
 $('#again').onclick=()=>{const t=[...new Set(G0.qs.map(q=>q.type))];startGame(G0.cat,SEL.types&&SEL.types.length?SEL.types:t,n)}}

function teamResults(){const G0=GAME;if(!G0.saved){G0.saved=1;ST.games++;saveST()}
 const T=G0.teams.slice().sort((a,b)=>b.score-a.score||b.ok-a.ok),w=T.filter(t=>t.score===T[0].score&&t.ok===T[0].ok),max=Math.max(1,T[0].score);
 V.innerHTML=`<div class="play result"><section class="hero award" aria-label="لوحة التميّز" style="--tc:${w[0].color}"><svg class="mring spin aring" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="88.5" fill="none" stroke="#f3d98a" stroke-width="1.2" stroke-dasharray="1 5.6" stroke-linecap="round"/><g fill="#f3d98a" class="tw"><g transform="rotate(0) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(30) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(60) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(90) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(120) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(150) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(180) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(210) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(240) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(270) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(300) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g><g transform="rotate(330) translate(0 -88.5)"><path d="M0-5L1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z"/></g></g></svg>
 <div class="award-in"><svg class="trophy" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc8f"/><stop offset="1" stop-color="#b8901c"/></linearGradient></defs><path fill="none" stroke="#e2c063" stroke-width="3" d="M19 12H9c0 9 4 14 11 15M45 12h10c0 9-4 14-11 15"/><path fill="url(#tg)" d="M18 7h28v11c0 11-6 18-14 19-8-1-14-8-14-19z"/><rect x="29" y="36" width="6" height="9" fill="#e2c063"/><path fill="url(#tg)" d="M20 45h24l3 9H17z"/><path fill="#fff8d6" d="M32 13l2 4.5 5 .5-3.8 3.3 1.1 4.9L32 23.7l-4.3 2.5 1.1-4.9L25 18l5-.5z"/></svg>
 <p class="kick">${w.length>1?'تعادل في الصدارة':'لوحة التميّز · الفريق الفائز'}</p><h2>${w.map(t=>esc(t.name)).join(' و ')}</h2>
 <p class="pts">${AR(w[0].score)} نقطة · ${AR(w[0].ok)} إجابة صحيحة من ${AR(w[0].n)}</p><p class="du">بارك الله فيكم، وجعل القرآن ربيع قلوبكم</p></div></section>
 <div class="qcard" style="margin-top:18px"><h3 class="lbh">ترتيب الفرق</h3><ol class="lb">${T.map((t,r)=>`<li style="--tc:${t.color}"><span class="rk">${AR(r+1)}</span><div class="lbm"><div class="row" style="justify-content:space-between"><b>${esc(t.name)}</b><span><b>${AR(t.score)}</b> نقطة</span></div><div class="bar"><i style="width:${t.score/max*100}%"></i></div><span class="m">${AR(t.ok)} صحيحة من ${AR(t.n)} · أطول سلسلة ${AR(t.best)}</span></div></li>`).join('')}</ol>
 <div class="row" style="justify-content:center;margin-top:18px"><button class="btn g" id="again">جولة جديدة بنفس الفرق</button><button class="btn" id="edit">تعديل الفرق</button><button class="btn" id="cpy">نسخ النتائج</button><button class="btn" id="fs">ملء الشاشة</button></div>
 <div class="review"><h3 class="lbh">مراجعة الأسئلة</h3>${G0.log.map((l,i)=>{const q=l.q,t=G0.teams[q.team];const pr=q.type==='surah'||q.type==='listen'?'«'+(QV[q.ref]||'')+'»':plain(q.prompt);
  return`<div class="rv ${l.ok?'':'bad'}"><p><b>${AR(i+1)}. ${esc(t.name)} · ${TN[q.inner||q.type]}:</b> ${esc(pr).slice(0,200)}</p>${l.skip?'<p class="m">تم تخطيه</p>':`<p class="m">الإجابة: ${esc(plain(l.given))}${!l.ok&&q.ans?' — الصحيح: '+esc(plain(q.ans)):''}</p>`}</div>`}).join('')}</div></div></div>`;
 [0,500,1000,1600].forEach(d=>setTimeout(()=>{const a=$('.award');if(a)burst(a)},d));beep(true);
 $('#again').onclick=startTeams;$('#edit').onclick=()=>{SEL.mode='team';go('play-setup')};
 $('#cpy').onclick=async()=>{const txt='نتائج مسابقة «الهدى والبيان»\n'+T.map((t,r)=>`${r+1}. ${t.name}: ${t.score} نقطة (${t.ok} صحيحة من ${t.n})`).join('\n')+'\nالفائز: '+w.map(t=>t.name).join(' و ');try{await navigator.clipboard.writeText(txt);toast('نُسخت النتائج')}catch(e){toast('تعذّر النسخ في هذا المتصفح')}};
 $('#fs').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(e){toast('ملء الشاشة غير متاح هنا')}}}

/* ============ لوحة التحكم ============ */
const Admin={tab:'cats',auth:false,page:0,f:{c:'',k:'',s:''},
 show(){if(!this.auth)return this.login();
  V.innerHTML=`<div class="wrap sec admin"><div class="row" style="justify-content:space-between"><h2 style="margin:0">لوحة التحكم</h2><button class="btn s" id="alog">خروج</button></div>
  <div class="tabs" role="tablist">${[['cats','الأقسام'],['items','الأسئلة'],['sets','مجموعات التصنيف والترتيب'],['gen','المولّد الذكي'],['data','النسخ الاحتياطي'],['sec','الأمان']].map(t=>`<button role="tab" aria-selected="${this.tab===t[0]}" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div><div id="apane"></div></div>`;
  $$('[data-tab]').forEach(b=>b.onclick=()=>{this.tab=b.dataset.tab;this.page=0;this.show()});$('#alog').onclick=()=>{this.auth=false;go('home')};
  this[this.tab]($('#apane'))},
 login(){const pin=store.get('pin','1234');V.innerHTML=`<div class="wrap sec" style="max-width:480px"><div class="panel"><h3>دخول لوحة التحكم</h3><form id="lf"><div class="field"><label for="pin">الرمز السري</label><input type="password" id="pin" inputmode="numeric" autocomplete="current-password"></div><button class="btn p" style="width:100%">دخول</button></form><p class="note">الرمز الافتراضي ١٢٣٤، ويمكن تغييره من تبويب «الأمان». هذا الرمز يحمي اللوحة من العبث العابر على هذا الجهاز فقط.</p></div></div>`;
  $('#pin').focus();$('#lf').onsubmit=async e=>{e.preventDefault();const v=$('#pin').value;let ok=v===pin;if(GAS){try{ok=await srv('checkPin',v)}catch(er){return toast('تعذّر الاتصال بالخادم')}}if(ok){this.auth=true;this.pin=v;this.show()}else toast('الرمز غير صحيح')}},
 changed(){save();resetAvail();buildAuto()},
 cats(p){p.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="note" style="margin:0">${AR(DB.cats.length)} قسمًا. حذف القسم يحذف أسئلته المحررة معه.</p><button class="btn p" id="ac">+ قسم جديد</button></div><div class="list">${DB.cats.map((c,i)=>`<div class="li"><div><h4><b>${AR(i+1)}. ${esc(c.name)}</b></h4><div class="m">${esc(c.desc||'')} · ${AR(DB.items.filter(x=>x.c===c.id).length)} سؤالًا محررًا${AUTO[c.id]?' + '+AR(AUTO[c.id].length)+' مولّدًا':''}</div></div><div class="acts"><button class="btn s" data-up="${i}" aria-label="تحريك لأعلى" ${i?'':'disabled'}>▲</button><button class="btn s" data-e="${i}">تعديل</button><button class="btn s d" data-d="${i}">حذف</button></div></div>`).join('')}</div>`;
  $('#ac').onclick=()=>this.catForm();$$('[data-e]',p).forEach(b=>b.onclick=()=>this.catForm(DB.cats[b.dataset.e]));
  $$('[data-up]',p).forEach(b=>b.onclick=()=>{const i=+b.dataset.up;[DB.cats[i-1],DB.cats[i]]=[DB.cats[i],DB.cats[i-1]];this.changed();this.show()});
  $$('[data-d]',p).forEach(b=>b.onclick=()=>{const c=DB.cats[b.dataset.d];confirmBox(`حذف قسم «${c.name}» و${DB.items.filter(x=>x.c===c.id).length} سؤالًا تابعًا له؟`,()=>{DB.cats=DB.cats.filter(x=>x!==c);DB.items=DB.items.filter(x=>x.c!==c.id);DB.sets=DB.sets.filter(x=>x.c!==c.id);this.changed();this.show();toast('تم الحذف')})})},
 catForm(c){modal(`<h3>${c?'تعديل القسم':'قسم جديد'}</h3><form id="cf"><div class="field"><label for="cn">اسم القسم</label><input type="text" id="cn" required value="${esc(c?.name||'')}"></div><div class="field"><label for="cd">الوصف</label><input type="text" id="cd" value="${esc(c?.desc||'')}"></div><div class="row"><button class="btn p">حفظ</button><button type="button" class="btn" id="cx">إلغاء</button></div></form>`,m=>{$('#cx',m).onclick=closeModal;
  $('#cf',m).onsubmit=e=>{e.preventDefault();const name=$('#cn',m).value.trim(),desc=$('#cd',m).value.trim();if(!name)return;if(c){c.name=name;c.desc=desc}else DB.cats.push({id:'c'+(DB.seq++),name,desc});this.changed();closeModal();this.show();toast('تم الحفظ')}})},
 items(p){const f=this.f;let L=DB.items.filter(i=>(!f.c||i.c===f.c)&&(!f.k||i.k===f.k)&&(!f.s||plain(i.q+' '+i.a).includes(f.s)));const per=25,pages=Math.max(1,Math.ceil(L.length/per));this.page=Math.min(this.page,pages-1);
  p.innerHTML=`<div class="grid2" style="margin-bottom:10px"><div class="field"><label for="fc">القسم</label><select id="fc"><option value="">الكل</option>${DB.cats.map(c=>`<option value="${esc(c.id)}" ${f.c===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div><div class="field"><label for="fk">نوع المادة</label><select id="fk"><option value="">الكل</option>${Object.entries(KIND).map(([k,v])=>`<option value="${k}" ${f.k===k?'selected':''}>${v}</option>`).join('')}</select></div></div>
  <div class="row" style="margin-bottom:12px"><input type="search" id="fs" placeholder="ابحث في الأسئلة والإجابات" value="${esc(f.s)}" style="flex:1"><button class="btn p" id="ai">+ سؤال جديد</button></div>
  <p class="note">${AR(L.length)} سؤالًا محررًا. كل سؤال يُعرض تلقائيًا في كل الأنماط المناسبة لنوعه.</p>
  <div class="list">${L.slice(this.page*per,this.page*per+per).map(i=>`<div class="li"><div><h4>${fmt(i.q)}</h4><div class="m">${esc(catName(i.c))} · ${KIND[i.k]} · الجواب: ${esc(plain(i.a))}</div></div><div class="acts"><button class="btn s" data-e="${esc(i.id)}">تعديل</button><button class="btn s d" data-d="${esc(i.id)}">حذف</button></div></div>`).join('')||'<p class="note">لا نتائج.</p>'}</div>
  <div class="pager"><button class="btn s" id="pp" ${this.page?'':'disabled'}>السابق</button><span>${AR(this.page+1)} / ${AR(pages)}</span><button class="btn s" id="pn" ${this.page<pages-1?'':'disabled'}>التالي</button></div>`;
  $('#fc').onchange=e=>{f.c=e.target.value;this.page=0;this.show()};$('#fk').onchange=e=>{f.k=e.target.value;this.page=0;this.show()};
  $('#fs').onchange=e=>{f.s=e.target.value.trim();this.page=0;this.show()};$('#pp').onclick=()=>{this.page--;this.show()};$('#pn').onclick=()=>{this.page++;this.show()};
  $('#ai').onclick=()=>this.itemForm(null);$$('[data-e]',p).forEach(b=>b.onclick=()=>this.itemForm(DB.items.find(x=>x.id===b.dataset.e)));
  $$('[data-d]',p).forEach(b=>b.onclick=()=>{const it=DB.items.find(x=>x.id===b.dataset.d);confirmBox('حذف هذا السؤال نهائيًّا؟ '+plain(it.q).slice(0,90),()=>{DB.items=DB.items.filter(x=>x!==it);this.changed();this.show();toast('تم الحذف')})})},
 itemForm(it,preset){const v=it||preset||{c:this.f.c||DB.cats[0]?.id,k:'f',q:'',a:'',d:['','',''],e:'',s:''};const d=[...(v.d||[]),'','',''].slice(0,3);
  modal(`<h3>${it?'تعديل السؤال':'سؤال جديد'}</h3><form id="if"><div class="grid2"><div class="field"><label for="ic">القسم</label><select id="ic">${DB.cats.map(c=>`<option value="${esc(c.id)}" ${v.c===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
  <div class="field"><label for="ik">نوع المادة</label><select id="ik">${Object.entries(KIND).map(([k,n])=>`<option value="${k}" ${v.k===k?'selected':''}>${n}</option>`).join('')}</select></div></div>
  <div class="field"><label for="iq">نص السؤال (أو القول أو الآية)</label><textarea id="iq" required>${esc(v.q)}</textarea><span class="note">لكتابة آية بتنسيق قرآني: «نص الآية|رقم السورة:رقم الآية» مثل «الله الصمد|112:2».</span></div>
  <div class="field"><label for="ia">الإجابة الصحيحة <span class="note" id="tfn">${v.k==='t'?'(اكتب: صح أو خطأ)':''}</span></label><input type="text" id="ia" required value="${esc(v.a)}"></div>
  <div class="field" id="dw"><span class="lbl">الإجابات الخاطئة (المشتتات)</span>${d.map((x,i)=>`<input type="text" class="idd" aria-label="مشتت ${i+1}" value="${esc(x)}" style="margin-bottom:6px">`).join('')}</div>
  <div class="field" id="hw"><label for="ih">تلميحات «خمن الشخصية» (سطر لكل تلميح)</label><textarea id="ih">${esc((v.h||[]).join('\n'))}</textarea></div>
  <div class="field"><label for="ie">الشرح والتوضيح</label><textarea id="ie">${esc(v.e||'')}</textarea></div><div class="field"><label for="is">المصدر</label><input type="text" id="is" value="${esc(v.s||'')}"></div>
  <div class="row"><button class="btn p">حفظ</button><button type="button" class="btn" id="ix">إلغاء</button></div></form>`,m=>{
   const tog=()=>{const k=$('#ik',m).value;$('#dw',m).hidden=k==='t';$('#hw',m).hidden=k!=='g';$('#tfn',m).textContent=k==='t'?'(اكتب: صح أو خطأ)':''};tog();$('#ik',m).onchange=tog;$('#ix',m).onclick=closeModal;
   $('#if',m).onsubmit=e=>{e.preventDefault();const k=$('#ik',m).value,o={c:$('#ic',m).value,k,q:$('#iq',m).value.trim(),a:$('#ia',m).value.trim(),d:$$('.idd',m).map(x=>x.value.trim()).filter(Boolean),e:$('#ie',m).value.trim(),s:$('#is',m).value.trim()};
    if(k==='g')o.h=$('#ih',m).value.split('\n').map(x=>x.trim()).filter(Boolean);
    if(k==='t'&&!['صح','خطأ'].includes(o.a))return toast('إجابة صح/خطأ يجب أن تكون: صح أو خطأ');if(k!=='t'&&!o.d.length)return toast('أضف مشتتًا واحدًا على الأقل');
    if(it)Object.assign(it,o);else DB.items.unshift({id:'q'+(DB.seq++),...o});this.changed();closeModal();if(this.tab==='items')this.show();toast('تم حفظ السؤال')}})},
 sets(p){p.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="note" style="margin:0">مجموعات تُستعمل في نمطي «صنّف الإجابات» و«رتّب العناصر».</p><button class="btn p" id="as">+ مجموعة جديدة</button></div><div class="list">${DB.sets.map((s,i)=>`<div class="li"><div><h4>${esc(s.title)}</h4><div class="m">${esc(catName(s.c))} · ${s.k==='order'?'ترتيب':'تصنيف'}${s.auto?' · تتولد آليًا من بيانات المصحف':''}</div></div><div class="acts">${s.auto?'':`<button class="btn s" data-e="${i}">تعديل</button>`}<button class="btn s d" data-d="${i}">حذف</button></div></div>`).join('')}</div>`;
  $('#as').onclick=()=>this.setForm();$$('[data-e]',p).forEach(b=>b.onclick=()=>this.setForm(DB.sets[b.dataset.e]));
  $$('[data-d]',p).forEach(b=>b.onclick=()=>{const s=DB.sets[b.dataset.d];confirmBox('حذف المجموعة: '+s.title+'؟',()=>{DB.sets=DB.sets.filter(x=>x!==s);this.changed();this.show()})})},
 setForm(s){const v=s||{c:DB.cats[0]?.id,k:'order',title:'',items:[]};const txt=v.k==='order'?(v.items||[]).join('\n'):(v.groups||[]).map(g=>g.n+': '+g.i.join('، ')).join('\n');
  modal(`<h3>${s?'تعديل المجموعة':'مجموعة جديدة'}</h3><form id="sf"><div class="grid2"><div class="field"><label for="sc2">القسم</label><select id="sc2">${DB.cats.map(c=>`<option value="${esc(c.id)}" ${v.c===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div><div class="field"><label for="sk">النمط</label><select id="sk"><option value="order" ${v.k==='order'?'selected':''}>رتّب العناصر</option><option value="classify" ${v.k==='classify'?'selected':''}>صنّف الإجابات</option></select></div></div>
  <div class="field"><label for="st">عنوان السؤال</label><input type="text" id="st" required value="${esc(v.title)}"></div><div class="field"><label for="sx">العناصر</label><textarea id="sx" style="min-height:160px">${esc(txt)}</textarea><span class="note" id="sh"></span></div>
  <div class="field"><label for="se">الشرح (اختياري)</label><input type="text" id="se" value="${esc(v.e||'')}"></div><div class="row"><button class="btn p">حفظ</button><button type="button" class="btn" id="sxx">إلغاء</button></div></form>`,m=>{
   const hint=()=>$('#sh',m).textContent=$('#sk',m).value==='order'?'عنصر في كل سطر بالترتيب الصحيح.':'سطر لكل مجموعة: اسم المجموعة: عنصر، عنصر، عنصر';hint();$('#sk',m).onchange=hint;$('#sxx',m).onclick=closeModal;
   $('#sf',m).onsubmit=e=>{e.preventDefault();const k=$('#sk',m).value,lines=$('#sx',m).value.split('\n').map(x=>x.trim()).filter(Boolean);const o={c:$('#sc2',m).value,k,title:$('#st',m).value.trim(),e:$('#se',m).value.trim()};
    if(k==='order'){if(lines.length<3)return toast('أدخل ثلاثة عناصر على الأقل');o.items=lines;delete v.groups}else{o.groups=lines.map(l=>{const[n,...r]=l.split(':');return{n:n.trim(),i:r.join(':').split(/[،,]/).map(x=>x.trim()).filter(Boolean)}}).filter(g=>g.i.length);if(o.groups.length<2)return toast('أدخل مجموعتين على الأقل');delete v.items}
    if(s){Object.assign(s,o);if(k==='order')delete s.groups;else delete s.items}else DB.sets.push({id:'s'+(DB.seq++),...o});this.changed();closeModal();this.show();toast('تم الحفظ')}})},
 gen(p){const all=Object.values(AUTO).flat().length;p.innerHTML=`<div class="panel"><h3>المولّد الذكي للأسئلة</h3><p>يعيد المولّد صياغة كل معلومة في البنك بعدة أنماط (اختيار، صح وخطأ، عكسي، توصيل، سريع…)، ويولّد أسئلة الآيات (أكمل الآية، الفراغ، اكتشف الخطأ، من أي سورة، رتّب الكلمات) مباشرة من نص المصحف بالرسم العثماني، كما يبني ${AR(all)} سؤالًا من بيانات السور (الترتيب، عدد الآيات، المكي والمدني، الحروف المقطعة، الخواتيم).</p>
  <label class="switch">تفعيل الأسئلة المولّدة من بيانات المصحف<input type="checkbox" id="gauto" ${DB.auto?'checked':''}></label></div>
  <div class="panel" style="margin-top:14px"><h3>معاينة وتوليد</h3><div class="grid2"><div class="field"><label for="gc">القسم</label><select id="gc"><option value="">منوّع</option>${DB.cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div><div class="field"><label for="gt">النمط</label><select id="gt">${TYPES.filter(t=>INNER.includes(t.id)).map(t=>`<option value="${t.id}">${t.n}</option>`).join('')}</select></div></div>
  <button class="btn p" id="gg">ولّد ٨ أسئلة للمعاينة</button><div class="list" id="gout" style="margin-top:12px"></div></div>`;
  $('#gauto').onchange=e=>{DB.auto=e.target.checked;this.changed();toast(DB.auto?'تم التفعيل':'تم الإيقاف')};
  $('#gg').onclick=()=>{const c=$('#gc').value||null,t=$('#gt').value,out=[],seen=new Set();for(let k=0;k<40&&out.length<8;k++){const q=gen(t,c);if(q&&!seen.has(q.key)){seen.add(q.key);out.push(q)}}
   $('#gout').innerHTML=out.length?out.map((q,i)=>`<div class="li"><div><h4>${fmt(q.prompt)}${q.verse?' <span class="qt">'+esc(q.verse)+'</span>':''}${q.claim?' — الإجابة المقترحة: '+fmt(q.claim):''}</h4><div class="m">${q.opts?'الخيارات: '+q.opts.map(o=>esc(plain(o))).join(' | ')+' · ':''}الجواب: ${esc(plain(q.ans||(q.items||[]).join(' ← ')||(q.pairs||[]).map(x=>plain(x[1])).join('، ')||(q.groups||[]).map(g=>g.n).join('/')))}</div></div>${q.opts&&q.opts.length>1&&q.ans?`<div class="acts"><button class="btn s" data-sv="${i}">حفظ في البنك</button></div>`:''}</div>`).join(''):'<p class="note">لا تتوفر مادة لهذا النمط في هذا القسم.</p>';
   $$('[data-sv]').forEach(b=>b.onclick=()=>{const q=out[b.dataset.sv],c2=c||DB.cats.find(x=>x.id==='asm').id;const pre={c:c2,k:'f',q:q.prompt+(q.type==='complete'?' «'+q.verse.replace(' …','')+'|'+q.ref+'» …':q.vtext?' ﴿'+q.vtext+'﴾ ['+refTxt(q.ref)+']':q.ref&&q.type!=='tf'?' «'+QV[q.ref]+'|'+q.ref+'»':''),a:q.ans,d:q.opts.filter(o=>o!==q.ans),e:q.e,s:q.s};this.itemForm(null,pre)})}},
 data(p){p.innerHTML=`<div class="panel"><h3>تصدير البنك</h3><p class="note">انسخ النص واحفظه في ملف لاستعادته لاحقًا أو نقله إلى جهاز آخر.</p><textarea id="ex" readonly style="min-height:140px;direction:ltr;font-family:monospace;font-size:13px">${esc(JSON.stringify({cats:DB.cats,items:DB.items,sets:DB.sets}))}</textarea><button class="btn p" id="cp" style="margin-top:8px">نسخ</button></div>
  <div class="panel" style="margin-top:14px"><h3>استيراد</h3><p class="note">الصق نسخة مصدّرة أو اختر ملف JSON. سيستبدل ذلك البنك الحالي.</p><textarea id="im" style="direction:ltr;font-family:monospace;font-size:13px"></textarea><div class="row" style="margin-top:8px"><input type="file" id="imf" accept=".json,application/json"><button class="btn p" id="imb">استيراد</button></div></div>
  <div class="panel" style="margin-top:14px"><h3>إعادة الضبط</h3><p class="note">استعادة الأقسام والأسئلة الأصلية وحذف كل تعديلاتك.</p><button class="btn d" id="rs">استعادة البنك الأصلي</button></div>`;
  $('#cp').onclick=async()=>{try{await navigator.clipboard.writeText($('#ex').value);toast('تم النسخ')}catch(e){$('#ex').select();toast('حدّد النص وانسخه يدويًا')}};
  $('#imf').onchange=async e=>{const f=e.target.files[0];if(f)$('#im').value=await f.text()};
  $('#imb').onclick=()=>{try{const o=JSON.parse($('#im').value);if(!Array.isArray(o.cats)||!Array.isArray(o.items))throw 0;DB.cats=o.cats;DB.items=o.items;DB.sets=o.sets||[];this.changed();toast('تم الاستيراد');this.show()}catch(e){toast('النص غير صالح')}};
  $('#rs').onclick=()=>confirmBox('سيتم حذف كل التعديلات واستعادة البنك الأصلي. متابعة؟',()=>{DB=freshDB();this.changed();this.show();toast('تمت الاستعادة')})},
 sec(p){p.innerHTML=`<div class="panel" style="max-width:480px"><h3>تغيير الرمز السري</h3><form id="pf"><div class="field"><label for="np">الرمز الجديد</label><input type="password" id="np" required minlength="4" autocomplete="new-password"></div><div class="field"><label for="np2">تأكيد الرمز</label><input type="password" id="np2" required autocomplete="new-password"></div><button class="btn p">حفظ</button></form></div>`;
  $('#pf').onsubmit=e=>{e.preventDefault();if($('#np').value!==$('#np2').value)return toast('الرمزان غير متطابقين');const nv=$('#np').value;if(GAS)return srv('setPin',this.pin,nv).then(()=>{this.pin=nv;toast('تم تغيير الرمز في الخادم')}).catch(er=>toast('تعذّر: '+er));store.set('pin',nv);toast('تم تغيير الرمز')}}
};

if(GAS){V.innerHTML='<p class="loading">جارٍ تحميل بنك الأسئلة…</p>';srv('getDB').then(j=>{if(j){try{const d=JSON.parse(j);if(d&&d.cats){DB=d;store.set('db',DB);buildAuto();resetAvail()}}catch(e){}}}).catch(()=>toast('تعذّر تحميل البنك من الخادم، تُعرض النسخة المحلية')).finally(route)}
else route();
}
