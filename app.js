'use strict';
const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const el=(tag,parent,text,cl)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cl)e.className=cl;if(parent)parent.append(e);return e};
const h=new URLSearchParams(location.hash.slice(1)), k=h.get('k'), hash='#k='+k;
const ids=['B2','C2'],titles=['B · Solo','C · Matching'];
const prior=['Carousel','A','B','C'],originalTitles=['Carousel','A · The Bill','B · Open to Buttoned','C · Matching'];
const slides=['01','02','03','04','05','06','07'],names=['The duo','Carpet','Duffel','Studio flash','Embroidery','White embroidery','Shoulder bag'];
const choices={K:'Keep',F:'Flag',X:'Kill','-':'—'}, storeID='paulqc:navy18', storage=storeID+':r2',local=['localhost','127.0.0.1'].includes(location.hostname);
const enc=x=>new TextEncoder().encode(x),decode=b=>new TextDecoder().decode(b);
let key,assets,endpoint;
async function openBytes(b,id){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc(id)},key,b.slice(12))
}
async function file(id){
 const r=await fetch('media/'+id+'.bin'+(['04','04p','index'].includes(id)?'?v=studio2':''));if(!r.ok)throw Error('Load');
 return openBytes(await r.arrayBuffer(),id)
}
async function seal(row){
 const iv=crypto.getRandomValues(new Uint8Array(12)), data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc('vote')},key,enc(JSON.stringify(row)));
 return btoa(String.fromCharCode(...iv,...new Uint8Array(data)))
}
async function readRemote(){
 for(let n=0;n<3;n++){
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),14000);
  try{
   const r=await fetch(endpoint,{cache:'no-store',signal:control.signal});
   if(!r.ok)throw Error('Read');
   return await r.json()
  }catch(e){if(n===2)throw e}
  finally{clearTimeout(timer)}
  await new Promise(done=>setTimeout(done,700*(n+1)))
 }
}
async function read(){
 let db;
 if(local)db=JSON.parse(localStorage.getItem(storeID+':submissions')||'{"submissions":[]}');
 else db=await readRemote();
 if(!Array.isArray(db?.submissions))throw Error('Invalid');
 const rows=await Promise.all(db.submissions.map(async v=>local?v:JSON.parse(decode(await openBytes(Uint8Array.from(atob(v),x=>x.charCodeAt(0)),'vote')))));
 if(!rows.every(r=>typeof r?.name==='string'&&Array.isArray(r.ids)&&((r.ids.join()===prior.join()&&/^[KFX-]{4}$/.test(r.answers))||(r.ids.join()===ids.join()&&/^[KFX-]{2}$/.test(r.answers)))&&r.notes&&typeof r.ts==='string'))throw Error('Invalid row');
 return {db,rows}
}
async function save(row){
 const {db,rows}=await read(),lower=x=>x.ids.join()+'|'+x.name.trim().toLowerCase();
 db.submissions=db.submissions.filter((_,i)=>lower(rows[i])!==lower(row));
 db.submissions.unshift(local?row:await seal(row));
 if(local)localStorage.setItem(storeID+':submissions',JSON.stringify(db));
 else{
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),20000);
  try{await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(db),signal:control.signal})}
  catch{ /* Check for a recorded submission before reporting failure. */ }
  finally{clearTimeout(timer)}
 }
 const again=await read();
 if(!rows.filter(x=>lower(x)!==lower(row)).every(v=>again.rows.some(x=>JSON.stringify(x)===JSON.stringify(v)))||!again.rows.some(r=>JSON.stringify(r)===JSON.stringify(row)))throw Error('Verify')
}
function jump(text,func,label){
 const a=el('a',$('jumps'),text);a.href=hash;if(label)a.setAttribute('aria-label',label);
 a.onclick=e=>{e.preventDefault();func()};return a
}
function display(e){
 e.scrollIntoView({block:'start'});
 if(e.closest('details'))setTimeout(()=>e.scrollIntoView({block:'start'}),90)
}
function media(){
 const sc=$('scenes'),thumbs=[],navs=[],parts={};let index=0;
 const viewer=(id,root,isVideo)=>{
  const item=assets[id],a=el('a',null,'Open'),dl=el('a',null,'Download'),link=el('div',null,null,'links');
  link.append(a,dl);a.target='_blank';a.rel='noopener';dl.download=item.file;
  let wrap,v;
  if(isVideo){v=el('video',root);v.playsInline=true;v.controls=true;v.preload='metadata';v.setAttribute('aria-label',item.file.slice(0,-4));v.onplay=()=>all('video').forEach(y=>{if(v!==y)y.pause()})}
  else{wrap=el('a',root);wrap.target='_blank';wrap.rel='noopener';v=el('img',wrap);v.alt=names[slides.indexOf(id)]}
  v.width=item.w;v.height=item.h;
  parts[id]={link,a,dl,wrap,v,thumb:null};
 };
 const show=i=>{
  if(i!==3)parts['04'].v.pause();index=i;
  $('count').textContent=slides[i]+' / 07';$('next').disabled=i===6;$('prev').disabled=!i;
  $('caption').replaceChildren(el('span',null,names[i]),parts[slides[i]].link);
  thumbs.forEach((b,j)=>{for(const a of [b,navs[j]])a.setAttribute('aria-current',String(j===i))});
 };
 const go=i=>{if(i<0||i>6)return;sc.scrollLeft=i*sc.clientWidth;show(i)};
 const previous=$('previous'), targets={};
 let requested=false;
 function archive(){
  if(requested)return;
  requested=true;
  queueFiles(['04p','04','01','02','03','05','06','07','Ap','Bp','Cp','A','B','C'])
 }
 function openOld(){previous.open=true;archive()}
 function toOld(){openOld();display(previous)}
 previous.ontoggle=()=>{
  if(previous.open)archive();
  else previous.querySelectorAll('video').forEach(v=>v.pause())
 };
 const linkTo=(a,f)=>{a.href=hash;a.onclick=e=>{e.preventDefault();f()}};
 linkTo($('show-old'),toOld);linkTo($('back'),()=>display($('films')));
 function film(id,old){
  const root=targets[id]=el('article',$(old?'archive':'films')),l=el('div',root,null,'line');
  root.id='film'+id;
  el('h3',l,old?originalTitles[prior.indexOf(id)]:titles[ids.indexOf(id)]);el('span',l,+assets[id].duration.toFixed(2)+' s','time');
  viewer(id,root,true);root.append(parts[id].link);
  if(id!=='A'){
   const a=el('a',parts[id].link,old?'Revision':'Original');
   linkTo(a,()=>{if(!old)openOld();display(targets[old?id+'2':id[0]])})
  }
  if(!old)el('div',root).id='poll'+id;
  jump(old?id+'¹':titles[ids.indexOf(id)],()=>{if(old)openOld();display(root);parts[id].v.focus({preventScroll:true})},(old?'Original ':'Revision ')+id[0]);
 }
 for(const id of ids)film(id,false);
 jump(local?'Save':'Send',()=>display($('send')));
 el('a',$('jumps'),'Results').href='results.html'+hash;
 jump('Originals',toOld);
 const onSlide=i=>{openOld();go(i);display($('set'))};
 slides.forEach((id,i)=>{
  viewer(id,sc,i===3);
  const b=el('button',$('strip'));b.setAttribute('aria-label','Slide '+id+' · '+names[i]);b.onclick=()=>go(i);
  const img=el('img',b);img.alt=i===3?'Video':id;parts[id].thumb=img;thumbs.push(b);
  navs.push(jump(String(i+1),()=>onSlide(i),'Slide '+id))
 });
 $('prev').onclick=()=>go(index-1);$('next').onclick=()=>go(index+1);
 sc.onkeydown=e=>{if(e.target===sc&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowLeft'?-1:1))}};
 sc.onscroll=()=>{if(!sc.clientWidth)return;let i=Math.min(6,Math.max(0,Math.round(sc.scrollLeft/sc.clientWidth)));if(i!==index)show(i)};
 new ResizeObserver(()=>{if(sc.clientWidth)go(index)}).observe(sc);go(0);
 for(const id of prior.slice(1))film(id,true);
 const load=async code=>{
  const id=code.replace('p',''),ref=parts[id],poster=code!==id;
  try{
   const type=poster?'image/jpeg':ref.wrap?'image/png':'video/mp4';
   const src=URL.createObjectURL(new Blob([await file(code)],{type}));
   if(poster)ref.v.poster=src;
   else{ref.a.href=ref.dl.href=ref.v.src=src;if(ref.wrap)ref.wrap.href=src}
   if(ref.thumb&&(poster||ref.wrap))ref.thumb.src=src
  }catch{
   const retry=el('button',ref.link,'Retry');retry.onclick=()=>{retry.remove();load(code)}
  }
 };
 function queueFiles(queue){
  for(let i=0;i<4;i++)(async()=>{while(queue.length)await load(queue.shift())})()
 }
 queueFiles(['B2p','C2p','B2','C2']);
 const i=Number(h.get('slide'))-1;
 if(Number.isInteger(i)&&i>=0&&i<7)setTimeout(()=>onSlide(i),30)
}
function form(){
 let state={picked:['-','-'],notes:{},name:'',overall:''};
 try{let d=JSON.parse(localStorage.getItem(storage));if(d?.picked?.length===2)state=d}catch{}
 const effective=i=>state.picked[i]!=='X'&&state.notes[ids[i]]?.trim()?'F':state.picked[i];
 const answers=()=>ids.map((_,i)=>effective(i)).join('');
 if(h.get('v')==='2'&&/^[KFX-]{2}$/.test(h.get('r'))&&answers()!==h.get('r'))state.picked=[...h.get('r')];
 const status=s=>$('message').textContent=s;
 const refresh=()=>{
  const r=answers();$('tally').textContent=r.replace(/-/g,'').length+' / 2 rated';
  all('.vote').forEach((box,i)=>Array.from(box.children).forEach(b=>b.setAttribute('aria-pressed',String(b.value===r[i]))));
  history.replaceState(null,'',hash+(h.get('slide')?'&slide='+encodeURIComponent(h.get('slide')):'')+(r==='--'?'':'&v=2&r='+r));
  status('');$('manual').hidden=true;
  try{localStorage.setItem(storage,JSON.stringify(state))}catch{status('Draft storage unavailable. Copy your answers before closing.')}
 };
 ids.forEach((id,i)=>{
  const p=$('poll'+id),v=el('div',p,null,'vote');v.setAttribute('role','group');v.setAttribute('aria-label',titles[i]);
  for(const c of 'KFX'){
   const b=el('button',v,choices[c]);b.value=c;b.onclick=()=>{state.picked[i]=state.picked[i]===c?'-':c;refresh()}
  }
  const note=el('textarea',p);note.placeholder='Add a note';note.rows=2;note.maxLength=1200;note.setAttribute('aria-label',titles[i]+' notes');note.value=state.notes[id]||'';
  note.oninput=()=>{state.notes[id]=note.value;refresh()}
 });
 for(let id of ['name','overall']){$(id).value=state[id];$(id).oninput=()=>{state[id]=$(id).value;refresh()}}
 const row=()=>({name:state.name.trim()||'Anonymous',ts:new Date().toISOString(),ids,answers:answers(),notes:{...state.notes},overall:state.overall});
 $('copy').onclick=async()=>{
  const r=row(),txt=['Navy Pinstripe · 18 · Revisions',r.name,...ids.map((id,i)=>[titles[i],choices[r.answers[i]],r.notes[id]].filter(Boolean).join(' · ')),r.overall].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(txt);status('Answers copied.')}
  catch{const box=$('manual');box.hidden=false;box.value=txt;box.focus();box.select();status('Copy the selected answers below.')}
 };
 const b=$('submit');if(local)b.textContent='Save answers';
 $('visibility').textContent=local?'Saved in this browser only.':'Anyone with this link can see submitted answers. The same name updates only this round. Blank names use Anonymous.';
 b.onclick=async()=>{
  b.disabled=true;status(local?'Saving…':'Sending…');let r=row();
  try{await save(r);status(local?'Answers saved.':'Answers sent. Open Results to check them.')}
  catch{status('Could not confirm your answers. Check Results, then retry or copy them.')}
  finally{b.disabled=false}
 };
 refresh()
}
async function results(){
 const {rows}=await read();
 const revised=r=>r.ids.join()===ids.join();
 for(const current of [true,false]){
  const group=rows.filter(r=>revised(r)===current);
  const total=group.length?group.length+' submitted · '+[...'KFX'].map(c=>group.reduce((n,r)=>n+r.answers.split(c).length-1,0)+' '+choices[c]).join(' · '):'No answers yet';
  if(current)$('summary').replaceChildren();
  el('span',$('summary'),(current?'Revisions':'Originals')+' · '+total)
 }
 rows.sort((a,b)=>Date.parse(b.ts)-Date.parse(a.ts)).forEach(r=>{
  const p=el('section',$('rows'));el('h2',p,r.name+' · '+(revised(r)?'Revisions':'Originals'));
  el('small',p,new Date(r.ts).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}));
  const t=el('table',p),head=el('tr',el('thead',t));for(let c of ['Item','Vote','Notes'])el('th',head,c);
  const body=el('tbody',t);
  r.ids.forEach((id,i)=>{let tr=el('tr',body);el('td',tr,(revised(r)?titles:originalTitles)[i]);el('td',tr,choices[r.answers[i]]);el('td',tr,r.notes[id]||'','note')});
  if(r.overall)el('p',p,r.overall,'note')
 })
}
async function run(){
 if(!/^[0-9a-f]{64}$/.test(k))return $('lock').textContent='Open the complete review link to see this round.';
 key=await crypto.subtle.importKey('raw',Uint8Array.from(k.match(/../g),v=>parseInt(v,16)),'AES-GCM',false,['encrypt','decrypt']);
 const info=JSON.parse(decode(await file('index')));assets=info.assets;endpoint=info.store;
 Object.assign(assets,{B2:{file:'B - Solo.mp4',w:1080,h:1920,duration:6.4},C2:{file:'C - Matching.mp4',w:1080,h:1920,duration:329/60}});
 $('lock').hidden=true;
 if($('results')){
  $('results').hidden=false;
  for(const a of [el('a',$('jumps'),'Review'),document.querySelector('.other')])a.href='./'+hash;
  try{await results()}catch{$('summary').textContent='Could not load results. Reload to try again.'}
 }else{
  $('board').hidden=false;document.querySelector('.other').href='results.html'+hash;media();form()
 }
}
run().catch(()=>{$('lock').hidden=false;$('lock').textContent='Unable to open this round. Check the full link and reload.'});
