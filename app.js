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
 for(let n=0;n<2;n++){
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),7800);
  try{
   const r=await fetch(endpoint,{cache:'no-store',signal:control.signal});
   if(!r.ok)throw Error('Read');
   return await r.json()
  }catch(e){if(n===1)throw e}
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
 const status=jump('Checking…',()=>display($('send')));
 status.id='autosave';status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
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
/* Both the four-item history and the two-item revision use the original encrypted collection.
   Only the revision owner below is editable. All other ciphertext stays byte-for-byte intact. */
const slot='revision-2', labels={B2:'B vote',C2:'C vote',noteB2:'B note',noteC2:'C note',name:'Name',overall:'Overall notes'};
const fields=Object.keys(labels);
const blank=()=>({B2:'-',C2:'-',noteB2:'',noteC2:'',name:'',overall:''});
const changed=(v,b)=>fields.some(f=>v[f]!==b[f]);
const pending=s=>changed(s.value,s.base)||!!s.flight;
const conflict=s=>Object.keys(s.conflicts).length>0;
const effective=(v,id)=>v[id]!=='X'&&v['note'+id].trim()?'F':v[id];
const votes=v=>ids.map(id=>effective(v,id)).join('');
const fresh=()=>({format:1,base:blank(),value:blank(),conflicts:{},seen:false,exists:false,flight:null});
const normalize=x=>({
 B2:x.picked?.[0]??x.answers?.[0]??'-',C2:x.picked?.[1]??x.answers?.[1]??'-',
 noteB2:x.notes?.B2||'',noteC2:x.notes?.C2||'',
 name:x.displayName??(x.name==='Anonymous'?'':x.name||''),overall:x.overall||''
});
function ownIndex(rows){
 const revision=r=>r.ids.join()===ids.join();
 let index=rows.findIndex(r=>revision(r)&&r.slot===slot);
 if(index<0)index=rows.findIndex(r=>revision(r)&&!r.slot&&r.name.trim().toLowerCase()==='anonymous');
 return index;
}
function rowOf(v){
 return {ids,slot,rev:crypto.randomUUID(),ts:new Date().toISOString(),name:v.name.trim()||'Anonymous',
  displayName:v.name,picked:ids.map(id=>v[id]),answers:votes(v),
  notes:Object.fromEntries(ids.map(id=>[id,v['note'+id]])),overall:v.overall};
}
async function send(db){
 if(local){localStorage.setItem(storeID+':submissions',JSON.stringify(db));return}
 const ctl=new AbortController(),deadline=setTimeout(()=>ctl.abort(),12000);
 try{
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(db),cache:'no-store',signal:ctl.signal,keepalive:true});
  if(!r.ok)throw Error('Write failed');
 }finally{clearTimeout(deadline)}
}
function form(){
 let memory=fresh(),durable=true,corrupt=false,busy=false,again=false,timer,retries=0;
 const controls={},tab=document.querySelector('#autosave'),banner=$('notice');
 const disk=()=>{
  try{
   const raw=localStorage.getItem(storage);
   if(!raw)return memory;
   const x=JSON.parse(raw);
   if(x?.format===1&&x.base&&x.value&&x.conflicts&&fields.every(f=>typeof x.value[f]==='string'&&typeof x.base[f]==='string'))return x;
   // Old drafts had no timestamp or last-read token. Reconcile them before the first write.
   if(x?.picked?.length===2&&/^[KFX-]{2}$/.test(x.picked.join(''))){
    const migrated=fresh();migrated.value=normalize(x);return migrated
   }
   throw Error('Unknown draft');
  }catch(e){if(e.name!=='SecurityError')corrupt=true;durable=false;return memory}
 };
 const get=()=>durable?disk():memory;
 function put(s){
  memory=s;
  if(!corrupt)try{localStorage.setItem(storage,JSON.stringify(s));durable=true}catch{durable=false}
  return s
 }
 function status(label,mode=''){
  tab.textContent=label;tab.dataset.mode=mode;
  $('retry').hidden=mode!=='error';
  const text=corrupt?'An earlier draft could not be read. Local storage has been left intact.':
    !durable?'Browser storage is unavailable. Keep this page open until sync finishes.':
    mode==='error'?(pending(memory)?'Saved on this device. Sync will retry automatically.':'Could not check for saved answers. Retrying automatically.'):'';
  $('detail').textContent=text;banner.hidden=!text;
 }
 function draw(s){
  for(const id of ids){
   for(const b of controls[id].children)b.setAttribute('aria-pressed',String(b.value===effective(s.value,id)));
  }
  for(const f of fields.filter(f=>!ids.includes(f))){
   const input=controls[f];if(input.value!==s.value[f])input.value=s.value[f]
  }
  $('tally').textContent=votes(s.value).replace(/-/g,'').length+' / 2 rated';
  const box=$('conflicts');box.hidden=!conflict(s);box.replaceChildren();
  if(conflict(s)){
   el('h3',box,'Changes on another device');
   el('p',box,'The saved answer has changed. Your draft is still here. Choose which version to keep.');
   for(const f of Object.keys(s.conflicts)){
    const line=el('div',box,null,'difference'),fmt=x=>ids.includes(f)?choices[x]:(x||'Blank');
    el('strong',line,labels[f]);el('p',line,'Saved · '+fmt(s.base[f]));el('p',line,'This device · '+fmt(s.value[f]));
    for(const keep of [false,true]){
     const b=el('button',line,keep?'Use this device':'Use saved');
     b.onclick=()=>{
      const live=get();
      if(live.base[f]!==s.base[f]||live.value[f]!==s.value[f])return draw(live);
      if(!keep)live.value[f]=live.base[f];
      delete live.conflicts[f];draw(put(live));schedule(0)
     }
    }
   }
  }
 }
 function settled(s){
  if(conflict(s))status('Check changes','conflict');
  else if(pending(s))status(durable?'Sync pending':'Saving…','pending');
  else if(!s.seen)status('Checking…');
  else if(local)status('This browser only');
  else if(s.exists)status('Saved','ok');
  else status('Autosave on')
 }
 function edit(f,value){
  const s=get();s.value[f]=value;
  if(value===s.base[f])delete s.conflicts[f];
  draw(put(s));settled(s);$('message').textContent='';$('manual').hidden=true;
  schedule(ids.includes(f)?160:520)
 }
 // Three-way merge by field. The last confirmed server row is the baseline.
 // A pending write can already have landed even if its response was lost.
 function reconcile(current){
  const s=get(),remote=current?normalize(current):blank(),wasOurs=!!s.flight&&s.flight.rev===current?.rev;
  if(s.exists&&!current)throw Error('Revision disappeared');
  const before=wasOurs?s.flight.value:s.base;
  for(const f of fields){
   const draft=s.value[f],saved=remote[f];
   if(wasOurs&&s.flight.blocked.includes(f)){
    if(draft===saved)delete s.conflicts[f];
    continue
   }
   if(draft===saved||draft===before[f]&&!s.conflicts[f]){
    s.value[f]=saved;delete s.conflicts[f]
   }else if(saved!==before[f]||(!s.seen&&current&&draft!==saved)){
    s.conflicts[f]=true
   }
  }
  s.base=remote;s.exists=!!current;s.seen=true;s.flight=null;
  draw(put(s));return s
 }
 async function sync(){
  if(!local&&!navigator.onLine)throw Error('Offline');
  const first=await read(),idx=ownIndex(first.rows);
  if(!local&&!first.rows.some(r=>r.ids.join()===prior.join()))throw Error('Originals missing');
  let s=reconcile(first.rows[idx]);
  const nextValue={...s.value},blocked=Object.keys(s.conflicts);
  for(const f of blocked)nextValue[f]=s.base[f];
  if(!changed(nextValue,s.base)){settled(s);return}
  if(corrupt)throw Error('Unreadable draft');
  const row=rowOf(nextValue),payload=local?row:await seal(row);
  // This service stores a single document and has no conditional write primitive.
  // Re-read immediately before writing, and abandon stale snapshots.
  const latest=await read();
  if(JSON.stringify(first.db)!==JSON.stringify(latest.db)){again=true;return}
  const now=get();
  if(changed(now.value,s.value)||changed(now.base,s.base)||JSON.stringify(now.conflicts)!==JSON.stringify(s.conflicts)){
   again=true;return
  }
  const keep=latest.db.submissions.filter((_,i)=>i!==idx);
  now.flight={rev:row.rev,value:nextValue,blocked};put(now);
  status('Saving…','pending');
  try{await send({...latest.db,submissions:[payload,...keep]})}catch{ /* A lost reply may still have reached the store. */ }
  const after=await read(),recorded=after.rows[ownIndex(after.rows)];
  if(recorded?.rev!==row.rev||changed(normalize(recorded),nextValue)||
   !keep.every(v=>after.db.submissions.some(x=>JSON.stringify(v)===JSON.stringify(x))))throw Error('Unconfirmed');
  s=reconcile(recorded);settled(s);
  if(fields.some(f=>!s.conflicts[f]&&s.value[f]!==s.base[f]))again=true
 }
 async function start(){
  if(busy){again=true;return}
  busy=true;again=false;
  try{
   if(navigator.locks)await navigator.locks.request(storage+':sync',sync);else await sync();
   retries=0;
  }catch{
   status(navigator.onLine?'Sync failed':'Offline','error');
   schedule(Math.min(45000,1500*2**Math.min(retries++,5)))
  }finally{busy=false;if(again)schedule(80)}
 }
 function schedule(ms){clearTimeout(timer);timer=setTimeout(start,ms)}
 // Old answer fragments are not evidence of a newer edit. Keep the media deep link only.
 history.replaceState(null,'',hash+(/^[1-7]$/.test(h.get('slide'))?'&slide='+h.get('slide'):''));
 ids.forEach((id,i)=>{
  const p=$('poll'+id),v=el('div',p,null,'vote');controls[id]=v;v.setAttribute('role','group');v.setAttribute('aria-label',titles[i]);
  for(const c of 'KFX'){
   const b=el('button',v,choices[c]);b.value=c;b.onclick=()=>edit(id,get().value[id]===c?'-':c);
  }
  const note=el('textarea',p);note.placeholder='Add a note';note.rows=2;note.maxLength=1200;note.setAttribute('aria-label',titles[i]+' notes');
  controls['note'+id]=note;note.oninput=()=>edit('note'+id,note.value)
 });
 for(const f of ['name','overall']){controls[f]=$(f);$(f).oninput=()=>edit(f,$(f).value)}
 $('copy').onclick=async()=>{
  const r=rowOf(get().value),txt=['Navy Pinstripe · 18 · Revisions',r.name,...ids.map((id,i)=>[titles[i],choices[r.answers[i]],r.notes[id]].filter(Boolean).join(' · ')),r.overall].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(txt);$('message').textContent='Answers copied.'}
  catch{const box=$('manual');box.hidden=false;box.value=txt;box.focus();box.select();$('message').textContent='Copy the selected answers below.'}
 };
 $('visibility').textContent=local?'Changes stay in this browser.':'Changes save automatically. Anyone with this link can read and edit the revisions.';
 tab.onclick=()=>{if(conflict(get()))display($('conflicts'));else if(tab.dataset.mode==='error')schedule(0);else display($('send'))};
 $('retry').onclick=()=>schedule(0);
 window.addEventListener('storage',e=>{if(e.key===storage&&durable){const s=get();memory=s;draw(s);settled(s);if(pending(s)&&!conflict(s))schedule(700)}});
 window.addEventListener('online',()=>schedule(0));
 window.addEventListener('offline',()=>{if(!local)status('Offline','error')});
 window.addEventListener('pageshow',()=>schedule(0));
 window.addEventListener('focus',()=>schedule(50));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden||pending(get()))schedule(0)});
 window.addEventListener('pagehide',()=>{if(pending(get()))start()});
 memory=get();draw(memory);if(pending(memory))settled(memory);else status('Checking…');schedule(0)
}

async function results(){
 const {rows}=await read();
 $('rows').replaceChildren();
 const revised=r=>r.ids.join()===ids.join();
 for(const current of [true,false]){
  const group=rows.filter(r=>revised(r)===current);
  const total=group.length?group.length+' saved · '+[...'KFX'].map(c=>group.reduce((n,r)=>n+r.answers.split(c).length-1,0)+' '+choices[c]).join(' · '):'No answers yet';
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
  let fetching=false;
  async function update(){
   if(fetching)return;
   fetching=true;
   try{await results()}catch{$('summary').textContent='Unable to check saved answers. Reconnecting…';setTimeout(update,5000)}
   finally{fetching=false}
  }
  window.addEventListener('online',update);
  window.addEventListener('pageshow',update);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
  await update()
 }else{
  $('board').hidden=false;document.querySelector('.other').href='results.html'+hash;media();form()
 }
}
run().catch(()=>{$('lock').hidden=false;$('lock').textContent='Unable to open this round. Check the full link and reload.'});
