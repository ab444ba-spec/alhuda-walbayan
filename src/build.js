const fs=require('fs');
const Q=JSON.parse(fs.readFileSync(process.argv[2]));
const B=require('./bank.src.js');
const DIA=/[ً-ٰٟۖ-ۭـ]/g;
const sk=w=>w.replace(DIA,'').replace(/[اٱأإآءئؤوىي]/g,'').replace(/ة/g,'ه').replace(/[^ء-ي]/g,'');
const V={};Q.forEach(s=>s.verses.forEach(v=>V[s.id+':'+v.id]=v.text));
const words=t=>t.split(/\s+/).filter(w=>w.replace(DIA,'').replace(/[۞۩]/g,'').length);
const used=new Set();let bad=[];
function fix(txt){return txt.replace(/«([^«»|]+)\|(\d+:\d+)»/g,(m,f,ref)=>{
  used.add(ref);const v=V[ref];if(!v){bad.push('noref '+ref);return m}
  const C=x=>x.replace(/(.)\1+/g,'$1');const ws=words(v),sks=ws.map(sk),target=C(f.split(/\s+/).map(sk).join(''));
  for(let i=0;i<ws.length;i++){let acc='';for(let j=i;j<ws.length;j++){acc+=sks[j];if(C(acc)===target)return '«'+ws.slice(i,j+1).join(' ')+'|'+ref+'»';if(C(acc).length>target.length+2)break}}
  bad.push(ref+' :: '+f);return m})}
B.items.forEach(it=>{for(const k of ['q','a','e'])if(it[k])it[k]=fix(it[k]);if(it.d)it.d=it.d.map(fix)});
Object.values(B.vr).flat().concat(B.audio).forEach(r=>{used.add(r);if(!V[r])bad.push('vr '+r)});
// pool: juz 30 + first/last verse of each surah + used
const pool={};Q.forEach(s=>{if(s.id>=78)s.verses.forEach(v=>pool[s.id+':'+v.id]=v.text);pool[s.id+':1']=V[s.id+':1'];pool[s.id+':'+s.total_verses]=V[s.id+':'+s.total_verses]});
used.forEach(r=>pool[r]=V[r]);
// uniqueness of verse text across Quran
const cnt={};Object.values(V).forEach(t=>cnt[t]=(cnt[t]||0)+1);
const dup=Object.keys(pool).filter(r=>cnt[pool[r]]>1);
const FIXN={'ابراهيم':'إبراهيم','سبإ':'سبأ','الانسان':'الإنسان','النبإ':'النبأ','الإنفطار':'الانفطار','الإنشقاق':'الانشقاق'};const meta=Q.map(s=>[FIXN[s.name]||s.name,s.type==='meccan'?1:0,s.total_verses]);
fs.writeFileSync('../js/data.js','window.QMETA='+JSON.stringify(meta)+';\nwindow.QV='+JSON.stringify(pool)+';\nwindow.QDUP='+JSON.stringify(dup)+';\nwindow.BANK0='+JSON.stringify(B)+';\n');
console.log('items',B.items.length,'sets',B.sets.length,'pool',Object.keys(pool).length,'dup',dup.length);
console.log('BAD',bad.length);bad.forEach(b=>console.log(b));
// fact checks
const st=t=>t.replace(DIA,'');
const mj=Q[57].verses.filter(v=>!/لله/.test(st(v.text).replace(/ٱ/g,'ا').replace(/ا?لله/g,'لله')));console.log('mujadila missing Allah:',mj.map(v=>v.id));
const AL='ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
const norm=t=>st(t).replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ت').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
const fat=Q[0].verses.map(v=>norm(v.text)).join('');console.log('fatiha missing:',[...AL].filter(c=>!fat.includes(c)).join(' '));
for(const r of['48:29','3:154'])console.log(r,'missing',[...AL].filter(c=>!norm(V[r]).includes(c)).join(' '));
console.log('55:13 x',Q[54].verses.filter(v=>v.text===V['55:13']).length,'77:15 x',Q[76].verses.filter(v=>v.text===V['77:15']).length);
console.log('hamd starts',Q.filter(s=>sk(s.verses[0].text).startsWith(sk('الحمد لله'))).map(s=>s.name).join(','));
