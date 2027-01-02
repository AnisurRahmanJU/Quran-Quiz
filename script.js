const Q='https://api.quran.com/api/v4',app=document.getElementById('app'),set=document.getElementById('set'),player=new Audio();
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch{return null}};
const opt={theme:'green',font:'Uthmani',size:'2',reciter:'7',mean:'1',...ls('opt')};
if(!ls('uthmani')){opt.font='Uthmani';ls('opt',opt);ls('uthmani',1)}
let chapters,sur,V,view='read',run=0;
const bn=n=>Number(n).toLocaleString('bn-BD',{useGrouping:false});
const esc=s=>String(s??'').replace(/<[^>]+>/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const full=(u,base)=>/^https?:/.test(u)?u:u.startsWith('//')?'https:'+u:base+u;
const wurl=w=>w.audio_url?full(w.audio_url,'https://audio.qurancdn.com/'):'';
const vurl=v=>v.audio?full(v.audio.url,'https://verses.quran.com/'):'';
const store=async()=>{try{return await caches.open('quran-data')}catch{return null}};
async function json(u){const c=await store();const hit=c&&await c.match(u);if(hit)return hit.json();const r=await fetch(u);if(!r.ok)throw 0;return r.json()}
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg>';
const CON={th:'ছ',kh:'খ',dh:'য',sh:'শ',gh:'গ',b:'ব',t:'ত',j:'জ','ḥ':'হ',d:'দ',r:'র',z:'য',s:'স','ṣ':'স','ḍ':'দ','ṭ':'ত','ẓ':'য',f:'ফ',q:'ক',k:'ক',l:'ল',m:'ম',n:'ন',h:'হ',w:'ওয়',y:'ইয়'};
const VOW={'ā':['া-','আ-'],'ī':['ী','ঈ'],'ū':['ূ','ঊ'],ai:['াই','আই'],au:['াউ','আউ'],a:['া','আ'],i:['ি','ই'],u:['ু','উ']};
function bangla(t){
 const k=String(t||'').normalize('NFC').toLowerCase().replace(/(^|-)l-(th|dh|sh|[tdrzsṣḍṭẓn])/g,'$1$2$2').replace(/[-'‘’]/g,'').match(/th|kh|dh|sh|gh|ai(?![aiu])|au(?![aiu])|./gu)||[];
 let out='',prev='';
 for(const x of k){
  if(x==='y'&&prev==='y'){out+='্য'}else if(CON[x]){if(prev&&CON[prev])out+=prev===x?'্':'্\u200c';out+=CON[x];prev=x}
  else if(VOW[x]){out+=VOW[x][CON[prev]?0:1];prev=x}
  else if(x===' '){out+=' ';prev=''}
  else if('ʿʾ'.includes(x)){if(CON[prev])out+='্\u200c';out+='’';prev=''}
 }
 return out;
}
const words=v=>v.words.filter(w=>w.char_type_name==='word');
function apply(){const r=document.documentElement;r.dataset.t=opt.theme;r.style.setProperty('--ar',`"${opt.font}","Amiri Quran"`);r.style.setProperty('--size',opt.size+'rem');app.classList.toggle('nomean',opt.mean==='0')}
set.querySelectorAll('[data-k]').forEach(e=>{e.value=opt[e.dataset.k];e.onchange=()=>{opt[e.dataset.k]=e.value;ls('opt',opt);apply();if(e.dataset.k==='reciter'&&sur)load(sur.id)}});
function stop(){run++;player.pause();player.onended=player.onerror=null;document.querySelectorAll('.on').forEach(e=>e.classList.remove('on'))}
// পরের আয়াতের অডিও আগেই নামিয়ে রাখা হয়, যাতে মাঝে অপেক্ষা করতে না হয়
const ahead=new Map(),loaded_=new Map();
function preload(u){
 if(!u||ahead.has(u))return;
 ahead.set(u,(async()=>{const c=await store(),r=(c&&await c.match(u))||await fetch(u);if(!r.ok)throw 0;const x=URL.createObjectURL(await r.blob());loaded_.set(u,x);return x})().catch(()=>{ahead.delete(u);return u}));
 if(ahead.size>8){const[k,p]=ahead.entries().next().value;ahead.delete(k);loaded_.delete(k);p.then(x=>{if(x!==k&&x!==player.src)URL.revokeObjectURL(x)})}
}
async function sound(u){if(!u)return;let src=loaded_.get(u);if(!src){const c=await store(),hit=c&&await c.match(u);src=hit?URL.createObjectURL(await hit.blob()):u}player.src=src;await player.play()}
const wait=()=>new Promise(r=>{player.onended=player.onerror=r});
function follow(v,els,me){
 const tick=()=>{if(me!==run||player.ended||player.paused)return;const ms=player.currentTime*1000,g=(v.audio.segments||[]).find(x=>ms>=+x.at(-2)&&ms<+x.at(-1));els.forEach((e,i)=>e.classList.toggle('on',!!g&&i===+g.at(-3)-1));requestAnimationFrame(tick)};tick();
}
async function seq(list){stop();const me=run;for(const[u,el,v,els]of list){if(me!==run)return;el?.classList.add('on');el?.scrollIntoView({block:v?'start':'nearest'});try{const done=wait();await sound(u);if(v)follow(v,els,me);await done}catch{return}if(me!==run)return;el?.classList.remove('on');els?.forEach(e=>e.classList.remove('on'))}}
function fail(f){app.innerHTML='<div class="box">তথ্য আনা যায়নি। ইন্টারনেট দেখুন, অথবা অফলাইনে সেভ করা সূরা খুলুন (একই ক্বারী বেছে)।<br><button class="p" id="re">আবার চেষ্টা</button></div>';re.onclick=f}
async function home(){
 stop();sur=null;try{if(!chapters){chapters=(await json(Q+'/chapters?language=bn')).chapters;const c=await store();c?.put(Q+'/chapters?language=bn',new Response(JSON.stringify({chapters})))}}catch{return fail(home)}
 app.innerHTML='<input id="s" placeholder="সূরার নাম বা নম্বর" style="width:100%"><div id="l"></div>';
 const draw=q=>l.innerHTML=chapters.filter(c=>(c.id+' '+bn(c.id)+' '+c.name_simple+' '+c.translated_name.name).toLowerCase().includes(q)).map(c=>`<div class="sura"><button class="card" onclick="load(${c.id})"><span>${bn(c.id)}. ${esc(c.name_simple)}<br><small>${esc(c.translated_name.name)}, ${bn(c.verses_count)} আয়াত${ls('off'+c.id)?' ✓ অফলাইন':''}</small></span><span class="ar">${c.name_arabic}</span></button><button class="ic" data-s="${c.id}" aria-label="সূরার অডিও ডাউনলোড" title="অডিও ডাউনলোড">${ICON}</button></div>`).join('');
 app.insertAdjacentHTML('afterbegin','<div class="box row"><button class="ic" id="fq" aria-label="পুরো কুরআন ডাউনলোড">'+ICON+'</button><b>পুরো কুরআন অডিও (আলাফাসি)</b><button id="halt" hidden>থামান</button><span id="st"></span></div>');
 draw('');document.getElementById('s').oninput=e=>draw(e.target.value.toLowerCase());
 document.getElementById('l').onclick=e=>{const b=e.target.closest('[data-s]');if(b)suraMp3(+b.dataset.s)};
 document.getElementById('fq').onclick=fullQuran;
}
let busy=false;
async function suraMp3(id){
 const m=document.getElementById('st');
 try{const u=(await json(Q+'/chapter_recitations/7/'+id)).audio_file.audio_url;await save([u],`surah-${String(id).padStart(3,'0')}.mp3`);m.scrollIntoView({block:'nearest'})}catch{m.textContent='অডিও পাওয়া যায়নি।'}
}
async function fullQuran(){
 if(busy)return;busy=true;const m=document.getElementById('st'),h=document.getElementById('halt');let quit=false,id=ls('fq')||1,bad=0;
 h.hidden=false;h.onclick=()=>quit=true;
 for(;id<=114&&!quit&&m.isConnected;id++){
  try{const u=(await json(Q+'/chapter_recitations/7/'+id)).audio_file.audio_url,r=await fetch(u);if(!r.ok)throw 0;
   const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download=`surah-${String(id).padStart(3,'0')}.mp3`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);ls('fq',id+1)}
  catch{bad++;break}
  m.textContent=`${bn(id)} / ${bn(114)} সূরা ডাউনলোড হয়েছে`;
 }
 if(id>114)ls('fq',1);if(bad)m.textContent='থেমে গেছে। আইকনে আবার চাপলে এখান থেকে চলবে।';h.hidden=true;busy=false;
}
const dkey=id=>`https://offline.local/surah-${id}-${opt.reciter}`;
async function load(id){
 stop();const me=run;app.innerHTML='লোড হচ্ছে…';
 try{const c=await store(),hit=c&&await c.match(dkey(id));let data;
  if(hit)data=await hit.json();else{
   data=[];let p=1;while(p){const d=await json(`${Q}/verses/by_chapter/${id}?language=bn&words=true&word_fields=text_uthmani&fields=text_uthmani_tajweed&audio=${opt.reciter}&per_page=50&page=${p}`);data.push(...d.verses);p=d.pagination.next_page}
   const m=(await json(`https://api.alquran.cloud/v1/surah/${id}/bn.bengali`)).data.ayahs;data.forEach((v,i)=>v.bn=m[i]?.text||'');}
  if(me!==run)return;sur=chapters[id-1];V=data;go(view);scrollTo(0,0)}catch{if(me===run)fail(()=>load(id))}
}
const title=()=>`<h2>${bn(sur.id)}. ${esc(sur.name_simple)} <span class="ar">${sur.name_arabic}</span></h2>`;
function go(v){view=v;if(!sur){if(chapters)app.querySelector('#s')?.focus();return}stop();({read,mushaf,quiz:setup})[v]()}
function read(){
 app.innerHTML=title()+`<div class="row"><button class="p" id="all">তিলাওয়াত</button><button id="wall">শব্দে শব্দে</button><button onclick="stop()">থামান</button><button id="off">অফলাইনে সেভ</button><button id="dl"><i class="fa-solid fa-download"></i> সূরা MP3 (আলাফাসি)</button></div><p id="st"></p>`+V.map((v,i)=>`<div class="box" id="a${i}"><div class="row"><b>${bn(v.verse_number)}</b><button data-p="${i}"><i class="fa-solid fa-play"></i> আয়াত</button><button data-w="${i}"><i class="fa-solid fa-play"></i> শব্দে শব্দে</button><button data-d="${i}"><i class="fa-solid fa-download"></i> তাজবীদ MP3</button><button data-x="${i}"><i class="fa-solid fa-download"></i> শব্দে শব্দে MP3</button></div><div class="ar verse">${words(v).map(w=>w.text_uthmani).join(' ')}</div><div class="words">${words(v).map(w=>`<button class="w" data-u="${wurl(w)}"><span class="ar">${w.text_uthmani}</span><b>${bangla(w.transliteration?.text)}</b><small>${esc(w.translation?.text)}</small></button>`).join('')}</div><p>${esc(v.bn)}</p></div>`).join('');
 const wl=i=>[...document.querySelectorAll(`#a${i} .w`)].map(e=>[e.dataset.u,e]);
 const vl=i=>[vurl(V[i]),document.getElementById('a'+i),V[i],wl(i).map(x=>x[1])];
 all.onclick=()=>seq(V.map((_,i)=>vl(i)));wall.onclick=()=>seq(V.flatMap((_,i)=>wl(i)));
 app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>seq([vl(b.dataset.p)]));
 app.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>seq(wl(b.dataset.w)));
 app.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>seq([[b.dataset.u,b]]));
 app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const v=V[b.dataset.d];save([vurl(v)],`ayah-${v.verse_key.replace(':','-')}.mp3`)});
 app.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const v=V[b.dataset.x];save(words(v).map(wurl).filter(Boolean),`words-${v.verse_key.replace(':','-')}.mp3`)});
 dl.onclick=async()=>{try{save([(await json(Q+'/chapter_recitations/7/'+sur.id)).audio_file.audio_url],`surah-${sur.id}.mp3`)}catch{st.textContent='অডিও পাওয়া যায়নি।'}};
 off.onclick=offline;
}
async function save(urls,name){
 const msg=document.getElementById('st');msg.textContent='ডাউনলোড হচ্ছে…';
 try{const c=await store(),parts=[];for(const u of urls){const r=(c&&await c.match(u))||await fetch(u);if(!r.ok)throw 0;parts.push(await r.blob())}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'audio/mpeg'}));a.download=name;a.click();msg.textContent=name+' ডাউনলোড হয়েছে।'}
 catch{msg.textContent='ডাউনলোড করা যায়নি।';if(urls.length===1)window.open(urls[0])}
}
async function offline(){
 const c=await store(),msg=document.getElementById('st'),id=sur.id,data=V,key=dkey(id);
 if(!c){msg.textContent='অফলাইন সেভের জন্য সাইটটি https লিংকে হোস্ট করুন।';return}
 const list=[...new Set(data.flatMap(v=>[vurl(v),...words(v).map(wurl)]).filter(Boolean))];let n=0,bad=0;
 const next=async()=>{while(n<list.length){const u=list[n++];try{if(!await c.match(u))await c.add(u)}catch{bad++}msg.textContent=`সেভ হচ্ছে ${bn(n)} / ${bn(list.length)}`}};
 await Promise.all([next(),next(),next(),next()]);
 await c.put(key,new Response(JSON.stringify(data)));ls('off'+id,1);
 msg.textContent=bad?`লেখা ও কুইজ সেভ হয়েছে, ${bn(bad)}টি অডিও বাদ পড়েছে। আবার চাপুন।`:'সূরা, অডিও ও কুইজ অফলাইনে সেভ হয়েছে।';
}
function mushaf(){
 const pages={};V.forEach(v=>(pages[v.page_number]??=[]).push(v));
 app.innerHTML=title()+Object.entries(pages).map(([p,vs])=>`<div class="box page"><div class="ar">${vs.map(v=>(v.text_uthmani_tajweed||'').replace(/<(\/?)tajweed/g,'<$1span').replace(/class=(\w+)/g,'class="$1"')).join(' ')}</div><small>পৃষ্ঠা ${bn(p)}</small></div>`).join('')+'<p><small>রং: <span class="ghunnah">গুন্নাহ</span>, <span class="qalaqah">ক্বলক্বলা</span>, <span class="ikhafa">ইখফা</span>, <span class="iqlab">ইক্বলাব</span>, <span class="idgham_ghunnah">ইদগাম</span>, <span class="madda_normal">মাদ</span></small></p>';
}
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const all_=()=>V.flatMap(v=>words(v).map((w,i,ws)=>({t:(p=>opt.taj==='1'&&p.length===ws.length?p[i]:w.text_uthmani)(tsplit(v)),m:w.translation?.text||'',u:wurl(w),n:v.verse_number,k:(w.text_uthmani||'').replace(/[\u06D6-\u06DC\u06DE\u06E2\u06E9\u06ED\u0640\s]/g,'')})));
// একই শব্দ (হরকতসহ হুবহু) কুইজে একবারই আসবে
const uniq=(W,ids)=>{const seen=new Set();return ids.filter(i=>!seen.has(W[i].k)&&seen.add(W[i].k))};
function setup(){
 const W=all_(),s=ls('quiz'+sur.id);
 app.innerHTML=title()+`<div class="box"><p>${bn(W.length)}টি শব্দ পর পর আসবে।</p><div class="row">আয়াত <input id="f" type="number" value="1" style="width:80px"> থেকে <input id="t" type="number" value="${V.length}" style="width:80px"></div><div class="row"><button class="p" id="start">শুরু করুন</button>${s?'<button id="cont">আগের জায়গা থেকে</button>':''}</div></div>`;
 start.onclick=()=>{const ids=W.map((w,i)=>w.n>=+f.value&&w.n<=+t.value?i:-1).filter(i=>i>=0);if(ids.length)quiz({ids,i:0,ok:0,bad:[]})};
 if(s)cont.onclick=()=>quiz(s);
}
function quiz(q){
 stop();const W=all_();
 if(q.i>=q.ids.length){ls('quiz'+sur.id,null);app.innerHTML=title()+`<div class="box"><h2>${bn(q.ids.length)}টির মধ্যে ${bn(q.ok)}টি সঠিক</h2>${q.bad.length?'<button class="p" id="again">ভুলগুলো আবার খেলুন</button>':''}</div>`;if(q.bad.length)again.onclick=()=>quiz({ids:q.bad,i:0,ok:0,bad:[]});return}
 const w=W[q.ids[q.i]],pool=[...new Set([...W.map(x=>x.m),'আল্লাহ','মানুষ','আকাশ','পৃথিবী'])].filter(m=>m&&m!==w.m),o=mix([w.m,...mix(pool).slice(0,3)]);
 app.innerHTML=title()+`<progress style="width:100%" max="${q.ids.length}" value="${q.i}"></progress><p>শব্দ ${bn(q.i+1)} / ${bn(q.ids.length)}, সঠিক ${bn(q.ok)}</p><div class="box" style="text-align:center"><div class="ar">${w.t}</div><button id="hear"><i class="fa-solid fa-volume-high"></i> শুনুন</button><div class="opts" style="margin-top:12px">${o.map(x=>`<button>${esc(x)}</button>`).join('')}</div><div class="row" id="nx"></div></div>`;
 hear.onclick=()=>seq([[w.u]]);seq([[w.u]]);
 const bs=[...app.querySelectorAll('.opts button')];
 bs.forEach((b,k)=>b.onclick=()=>{bs.forEach((x,j)=>{x.disabled=true;if(o[j]===w.m)x.className='ok'});if(o[k]===w.m)q.ok++;else{b.className='no';q.bad.push(q.ids[q.i])}q.i++;ls('quiz'+sur.id,q);const n=document.createElement('button');n.className='p';n.textContent='পরেরটি';n.onclick=()=>quiz(q);nx.append(n)});
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
apply();
;
document.head.insertAdjacentHTML('beforeend',`<style>
.mpage{direction:rtl;padding:10px 4px 90px}.line{display:flex;justify-content:center;align-items:center;white-space:nowrap;font-size:min(5.4vw,34px);line-height:2.1}
.mw{cursor:pointer;border-radius:6px}.mw.on{background:var(--hi)}.end{font-family:Uthmani,"Amiri Quran"}
.banner{border:3px double var(--a);border-radius:10px;background:var(--soft);text-align:center;font:1.7rem/2 Uthmani;margin:8px 0;box-shadow:inset 0 0 0 3px #c2185b55}
.pnav{position:fixed;bottom:0;left:0;right:0;display:flex;justify-content:space-between;padding:10px;background:var(--card);border-top:1px solid var(--line)}
#wd{width:min(94vw,520px);max-height:85vh;text-align:center}.seg{display:inline-block;border:1px solid var(--line);border-radius:12px;padding:6px 12px;margin:3px;background:var(--soft)}
.occ{max-height:180px;overflow:auto}.occ button{margin:2px}
</style>`);
document.body.insertAdjacentHTML('beforeend','<dialog id="wd"></dialog>');
// পপ-আপের ওপরে লাল বন্ধ (✕) বাটন: ভেতরের লেখা বদলালেও আবার বসে
new MutationObserver(()=>{const d=document.getElementById('wd');if(d.querySelector(':scope>.xbar'))return;
 d.insertAdjacentHTML('afterbegin','<div class="xbar"><button type="button" aria-label="বন্ধ করুন">✕</button></div>');d.firstChild.firstChild.onclick=()=>d.close()}).observe(document.getElementById('wd'),{childList:true});
const wd=document.getElementById('wd');
let pg=1,morph;
const loaded=new Set();
async function pageFont(p){
 const n='p'+p+'-v4';if(loaded.has(n))return n;
 const u=`https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${p}.woff2`,c=await store();
 let hit=c&&await c.match(u);
 if(!hit){hit=await fetch(u);if(!hit.ok)throw 0;c?.put(u,hit.clone())}
 const f=new FontFace(n,await hit.arrayBuffer());await f.load();document.fonts.add(f);
 document.head.insertAdjacentHTML('beforeend',`<style>@font-palette-values --d${p}{font-family:"${n}";base-palette:1}:root[data-dark] .f${p}{font-palette:--d${p}}</style>`);
 loaded.add(n);return n;
}
async function showPage(p){
 pg=Math.min(604,Math.max(1,p));
 app.innerHTML='লোড হচ্ছে…';
 const u=`${Q}/verses/by_page/${pg}?language=bn&words=true&mushaf=19&word_fields=code_v2,text_uthmani,line_number&audio=${opt.reciter}&per_page=50`;
 const data=(await json(u)).verses;
 const c=await store();c?.put(u,new Response(JSON.stringify({verses:data})));
 const font=await pageFont(pg).catch(()=>null);
 if(view!=='mushaf')return;
 const lines={};data.forEach(v=>v.words.forEach(w=>(lines[w.line_number]??=[]).push({w,v})));
 let html='';
 for(const line of Object.values(lines)){
  const{w,v}=line[0];
  if(w.position===1&&v.verse_number===1){const ch=chapters[+v.verse_key.split(':')[0]-1];html+=`<div class="banner">سُورَةُ ${ch.name_arabic}</div>`+(ch.bismillah_pre?'<div class="line" style="font-family:Uthmani">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':'')}
  html+='<div class="line">'+line.map(({w,v})=>w.char_type_name==='end'?`<span class="end" data-k="${v.verse_key}">${w.text_uthmani}</span>`:`<span class="mw f${pg}" data-k="${v.verse_key}" data-j="${w.position}" style="font-family:${font||'Uthmani'}">${font?w.code_v2:w.text_uthmani+' '}</span>`).join('')+'</div>';
 }
 const first=+data[0].verse_key.split(':')[0];
 app.innerHTML=`<div class="row"><select id="sj">${chapters.map(c=>`<option value="${c.id}" ${c.id===first?'selected':''}>${bn(c.id)}. ${esc(c.name_simple)}</option>`).join('')}</select><button class="p" id="pp"><i class="fa-solid fa-play"></i> পৃষ্ঠা</button><button class="p" id="ps"><i class="fa-solid fa-play"></i> সূরা</button><button id="px"><i class="fa-solid fa-stop"></i></button></div>${font?'':'<p>তাজবীদ ফন্ট লোড হয়নি, সাধারণ লেখা দেখানো হচ্ছে।</p>'}<div class="mpage">${html}</div><div class="pnav"><button id="nxt">‹ পরবর্তী</button><button id="jump">পৃষ্ঠা ${bn(pg)}</button><button id="prv">পূর্ববর্তী ›</button></div>`;
 const $=id=>document.getElementById(id);
 $('nxt').onclick=()=>turn(pg+1);$('prv').onclick=()=>turn(pg-1);
 $('jump').onclick=()=>{$('jump').outerHTML=`<input id="jn" type="number" min="1" max="604" placeholder="১-৬০৪" style="width:110px">`;$('jn').onchange=e=>turn(+e.target.value||pg);$('jn').focus()};
 $('sj').onchange=e=>turn(chapters[e.target.value-1].pages[0]);
 $('px').onclick=stop;
 const list=(vs)=>vs.map(v=>[vurl(v),null,v,[...app.querySelectorAll(`.mw[data-k="${v.verse_key}"]`)]]);
 $('pp').onclick=()=>seq(list(data));
 $('ps').onclick=()=>playSurah(first);
 window.pageList=id=>list(data.filter(v=>+v.verse_key.split(':')[0]===id));
 wd.words=Object.fromEntries(data.map(v=>[v.verse_key,v.words]));
}
const turn=p=>{stop();showPage(p).catch(()=>fail(()=>turn(p)))};
async function playSurah(id){
 const[from,to]=chapters[id-1].pages;
 for(let p=Math.max(from,pg);p<=to;p++){
  stop();if(p!==pg)await showPage(p);
  const mine=run+1;await seq(pageList(id));
  if(run!==mine||view!=='mushaf')return;
 }
}
mushaf=()=>turn(sur?chapters[sur.id-1].pages[0]:pg);
const oldGo=go;
go=v=>{if(v==='mushaf'&&!sur&&chapters){view=v;stop();turn(pg)}else oldGo(v)};

const TAG={N:'বিশেষ্য',V:'ক্রিয়া',P:'অব্যয়'};
async function details(key,j,w){
 wd.innerHTML='লোড হচ্ছে…';wd.showModal();
 try{morph??=await json('morph.json')}catch{wd.innerHTML='শব্দের তথ্য লোড হয়নি।<form method="dialog"><button>বন্ধ</button></form>';return}
 const segs=morph[key]?.[j-1]||[],stem=segs.find(s=>!s[4])||segs[0]||[];
 const find=i=>{const out=[];if(stem[i])for(const k in morph)morph[k].forEach(x=>x.forEach(s=>{if(s[i]===stem[i])out.push(k)}));return out};
 const block=(title,list)=>list.length?`<h4>${title}: ${bn(list.length)} বার</h4><div class="occ">${[...new Set(list)].map(k=>`<button data-go="${k}">${k.split(':').map(bn).join(':')}</button>`).join('')}</div>`:'';
 const text=w.text_uthmani||'';
 wd.innerHTML=`<div class="ar">${text}</div><b>${bangla(w.transliteration?.text)}</b><p>${esc(w.translation?.text)}</p><button class="p" id="wp"><i class="fa-solid fa-volume-high"></i> শুনুন</button>
 <h4>শব্দের অংশ</h4><div dir="rtl">${segs.map(s=>`<span class="seg"><span class="ar">${s[0]}</span><br><small>${s[4]==='p'?'শুরুর অংশ':s[4]==='s'?'শেষের অংশ':'মূল অংশ'}, ${TAG[s[1]]||s[1]}</small></span>`).join('')}</div>
 <h4>অক্ষর</h4><div dir="rtl">${(text.match(/\p{L}\p{M}*/gu)||[]).map(x=>`<span class="seg ar">${x}</span>`).join('')}</div>
 <p>মূল ধাতু: <b>${stem[2]?[...stem[2]].join(' '):'নেই'}</b></p>${block('এই শব্দ (সব রূপসহ)',find(3))}${block('একই ধাতুর শব্দ',find(2))}<form method="dialog"><button>বন্ধ করুন</button></form>`;
 document.getElementById('wp').onclick=()=>seq([[wurl(w)]]);
 wd.querySelectorAll('[data-go]').forEach(b=>b.onclick=async()=>{const[s,a]=b.dataset.go.split(':').map(Number);wd.close();view='read';await load(s);document.getElementById('a'+(a-1))?.scrollIntoView()});
}
app.addEventListener('click',e=>{
 const m=e.target.closest('.mw');
 if(m){const w=wd.words[m.dataset.k].find(x=>x.position===+m.dataset.j);details(m.dataset.k,+m.dataset.j,w);return}
 const b=e.target.closest('.words .w');if(!b)return;
 const box=b.closest('.box'),v=V[+box.id.slice(1)],j=[...box.querySelectorAll('.words .w')].indexOf(b);
 details(v.verse_key,j+1,words(v)[j]);
});
;
Object.assign(opt,{mode:'light',accent:'#009688',taj:'1',wbw:'1',hl:'1',bar:'1',scroll:'1',...ls('opt')});
if(['#dc2626','#e11d48'].includes(opt.accent))opt.accent='#009688';
document.head.insertAdjacentHTML('beforeend',`<style>
:root{--bg:#f8fafb;--card:#fff;--ink:#1d2527;--mute:#6b777a;--line:#e6ecee;--b:var(--a);--on:#fff;--soft:color-mix(in srgb,var(--a) 9%,var(--card));--hi:color-mix(in srgb,var(--a) 25%,var(--card))}
:root[data-dark]{--bg:#0f1517;--card:#182124;--ink:#e8eeee;--mute:#95a4a7;--line:#2a363a;color-scheme:dark}
header{background:var(--card);color:var(--ink);border-bottom:1px solid var(--line);display:flex;align-items:center;gap:8px;padding:10px 12px;text-align:left}
header .t{flex:1;line-height:1.35}header .t b{font-size:1.1rem}header small{display:block;color:var(--mute)}
.r{width:44px;height:44px;padding:0;border:0;border-radius:50%;background:var(--soft);color:var(--a);font-size:1.2rem;flex:none}
#menu{position:absolute;right:8px;top:60px;background:var(--card);border:1px solid var(--line);border-radius:12px;display:grid;padding:6px}#menu[hidden]{display:none}
.hero{display:flex;align-items:center;gap:10px;background:var(--soft);border-radius:14px;padding:12px}.hero div{flex:1}.hero .r{background:var(--a);color:#fff}
.pill{display:flex;align-items:center;gap:12px;margin:14px 0;color:var(--a)}.pill:before,.pill:after{content:"";flex:1;border-top:1px solid var(--line)}.pill span{background:var(--soft);border-radius:20px;padding:2px 18px}
.box{border:1px solid var(--line);border-radius:18px}.acts{display:flex;gap:6px;align-items:center}.acts b{margin-right:auto;background:var(--soft);width:36px;height:36px;text-align:center;line-height:36px;border-radius:10px;transform:rotate(45deg)}.acts b i{display:block;font-style:normal;transform:rotate(-45deg)}
.acts button{min-width:40px;color:var(--a);padding:5px 9px}.verse{color:var(--ink)}.end{color:var(--a)}
.w{background:var(--soft);min-width:0;border-radius:14px;flex:0 0 auto}.w b{display:none}.nowbw .words{display:none}.nohl .w.on{background:var(--soft)!important;transform:none}
.by{color:var(--mute);font-size:.85rem}#fab{position:fixed;left:18px;bottom:24px;width:58px;height:58px;background:var(--a);color:#fff}
.banner{border:2px solid var(--a);outline:2px solid #d81b60;outline-offset:-7px;background:color-mix(in srgb,#4caf50 16%,var(--card))}
.pnav button{color:var(--a)}#jump{background:var(--soft);border-radius:24px}
#set{width:100vw;max-width:760px;height:100dvh;max-height:100dvh;border:0;border-radius:0;background:var(--bg)}#set section{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;margin:12px 0}
.seg2{display:flex;gap:8px}.seg2 button{flex:1}.sel{background:var(--a)!important;color:#fff!important}.dots{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}.dots button{aspect-ratio:1;border-radius:50%;border:0;color:#fff}
#set input[type=checkbox]{appearance:none;width:52px;height:30px;border-radius:20px;background:#b9c4c6;position:relative;padding:0;border:0}#set input:checked{background:var(--a)}#set input[type=checkbox]:after{content:"";position:absolute;width:24px;height:24px;border-radius:50%;background:#fff;top:3px;left:3px}#set input:checked:after{left:25px}
</style>`);
const head=document.querySelector('header'),dark=matchMedia('(prefers-color-scheme: dark)');
apply=()=>{const r=document.documentElement;r.removeAttribute('data-t');r.toggleAttribute('data-dark',opt.mode==='dark'||opt.mode==='system'&&dark.matches);
 r.style.setProperty('--a',opt.accent);r.style.setProperty('--ar',`"${opt.font}","Amiri Quran"`);r.style.setProperty('--size',opt.size+'rem');
 app.classList.toggle('nomean',opt.mean==='0');app.classList.toggle('nowbw',opt.wbw==='0');app.classList.toggle('nohl',opt.hl==='0');head.style.position=opt.bar==='1'?'sticky':'static'};
dark.onchange=apply;
function hijri(){
 try{const f=new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'});if(!f.resolvedOptions().calendar.startsWith('islamic'))return '';
  const p=Object.fromEntries(f.formatToParts(new Date()).map(x=>[x.type,parseInt(x.value)]));
  return `${bn(p.day)} ${['মুহাররম','সফর','রবিউল আউয়াল','রবিউস সানি','জমাদিউল আউয়াল','জমাদিউস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলকদ','জিলহজ'][p.month-1]} ${bn(p.year||p.relatedYear)} হিজরি`}catch{return ''}
}
const CALLI=`<span class="calli" role="img" aria-label="القرآن الكريم"></span>`;
function hdr(){
 const page=document.getElementById('jump'),inS=!!sur&&!!app.querySelector('h2,.mpage,.hero,progress'),inside=inS||!!page;
 const b=(n,ic,l)=>`<button class="r" data-n="${n}" aria-label="${l}"><i class="fa-solid fa-${ic}"></i></button>`;
 head.innerHTML=inside?`${b('home','arrow-left','ফিরে যান')}<div class="t"><b>${inS?esc(sur.name_simple):'মুসহাফ'}</b>${page?`<small>${page.textContent} / ${bn(604)}</small>`:''}</div>${app.querySelector('.words')?b('info','circle-info','সূরার তথ্য')+b('list','list-ul','শব্দে শব্দে'):''}${b('set','gear','সেটিংস')}${b('menu','ellipsis-vertical','মেনু')}`
 :`${b('menu','bars-staggered','মেনু')}<div class="t mid">${CALLI}<b>আল কুরআন ও কুইজ</b><small>${hijri()}</small></div>${b('find','magnifying-glass','খুঁজুন')}`;
}
head.onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(!n)return;
 if(n==='menu')openMenu();else if(n==='set')set.showModal();else if(n==='home')home();else if(n==='find')document.getElementById('s')?.focus();
 else if(n==='list'){opt.wbw=opt.wbw==='1'?'0':'1';ls('opt',opt);apply()}
 else if(n==='info'){wd.innerHTML=`<h3>${esc(sur.name_simple)}</h3><p>${esc(sur.translated_name.name)}<br>${sur.revelation_place==='makkah'?'মাক্কী':'মাদানী'}, ${bn(sur.verses_count)} আয়াত, পৃষ্ঠা ${bn(sur.pages[0])}</p><form method="dialog"><button class="p">বন্ধ</button></form>`;wd.showModal()}};
new MutationObserver(hdr).observe(app,{childList:true});
seq=async list=>{stop();const me=run;for(const[n,[u,el,v,els]]of list.entries()){if(me!==run)return;preload(list[n+1]?.[0]);preload(list[n+2]?.[0]);el?.classList.add('on');if(opt.scroll==='1')el?.scrollIntoView({block:v?'start':'nearest'});try{const done=wait();await sound(u);if(v)follow(v,els,me);await done}catch{return}if(me!==run)return;el?.classList.remove('on');els?.forEach(e=>e.classList.remove('on'))}};
const taj=v=>(v.text_uthmani_tajweed||'').replace(/<span class=end>.*?<\/span>/,'').replace(/<(\/?)tajweed/g,'<$1span').replace(/class=(\w+)/g,'class="$1"').trim();
let auto=0;
read=async()=>{
 clearInterval(auto);const id=sur.id,data=V,marks=ls('marks')||{};let page=0;
 app.innerHTML=`<div class="hero"><div><b>${bn(id)}. ${esc(sur.name_simple)}</b> <span style="font-family:Uthmani">${sur.name_arabic}</span><br>আয়াত সংখ্যা: ${bn(sur.verses_count)}</div><button class="r" id="dl" aria-label="ডাউনলোড"><i class="fa-solid fa-download"></i></button><button class="r" id="all" aria-label="তিলাওয়াত"><i class="fa-solid fa-play"></i></button></div><div class="row"><button id="off">অফলাইনে সেভ</button></div><p id="st"></p>`+data.map((v,i)=>{
  const ws=words(v),parts=tsplit(v),col=opt.taj==='1'&&parts.length===ws.length;
  const pill=v.page_number!==page?`<div class="pill"><span>পৃষ্ঠা ${bn(page=v.page_number)}</span></div>`:'';
  return pill+`<div class="box" id="a${i}"><div class="acts"><b><i>${bn(v.verse_number)}</i></b><button data-a="taf"><i class="fa-solid fa-book-open"></i> তাফসীর</button><button data-a="share" aria-label="শেয়ার"><i class="fa-solid fa-share-nodes"></i></button><button data-a="note" aria-label="নোট"><i class="fa-solid fa-pen-to-square"></i></button><button data-a="mark" aria-label="বুকমার্ক"><i class="fa-${marks[v.verse_key]?'solid':'regular'} fa-bookmark"></i></button><button data-a="wbw" aria-label="শব্দে শব্দে শুনুন"><i class="fa-solid fa-headphones"></i></button><button data-a="play" aria-label="চালান"><i class="fa-solid fa-play"></i></button></div><div class="ar verse">${opt.taj==='1'&&taj(v)?taj(v):ws.map(w=>w.text_uthmani).join(' ')} <span class="end">${bn(v.verse_number)===''?'':'۝'+v.verse_number.toLocaleString('ar-EG',{useGrouping:false})}</span></div><p class="tr">${esc(v.bn)}</p><div class="by"></div><div class="words">${ws.map((w,j)=>`<button class="w" data-u="${wurl(w)}"><span class="ar">${col?parts[j]:w.text_uthmani}</span><b></b><small>${esc(w.translation?.text)}</small></button>`).join('')}</div></div>`}).join('')+'<button class="r" id="fab" aria-label="অটো স্ক্রল"><i class="fa-solid fa-angles-down"></i></button>';
 const $=x=>document.getElementById(x),els=i=>[...$('a'+i).querySelectorAll('.w')],vl=i=>[vurl(data[i]),$('a'+i),data[i],els(i)];
 $('all').onclick=()=>seq(data.map((_,i)=>vl(i)));$('off').onclick=offline;
 $('dl').onclick=async()=>{try{save([(await json(Q+'/chapter_recitations/7/'+id)).audio_file.audio_url],`surah-${id}.mp3`)}catch{$('st').textContent='অডিও পাওয়া যায়নি।'}};
 $('fab').onclick=()=>{if(auto){clearInterval(auto);auto=0}else auto=setInterval(()=>{if(!$('fab')){clearInterval(auto);auto=0}else scrollBy(0,1)},40)};
 app.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>seq([[b.dataset.u,b]]));
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{
  const i=+b.closest('.box').id.slice(1),v=data[i],k=v.verse_key,a=b.dataset.a;
  if(a==='play'){[1,2].forEach(n=>data[i+n]&&preload(vurl(data[i+n])));seq([vl(i)])}
  if(a==='wbw')seq([...b.closest('.box').querySelectorAll('button.w')].map(e=>[e.dataset.u,e]));
  if(a==='mark'){const m=ls('marks')||{};m[k]=!m[k];ls('marks',m);b.innerHTML=m[k]?'<i class="fa-solid fa-bookmark"></i>':'<i class="fa-regular fa-bookmark"></i>'}
  if(a==='note'){const n=ls('note'+k)||'';wd.innerHTML='<h4>নোট</h4><textarea id="nt" rows="6" style="width:100%"></textarea><form method="dialog"><button class="p">ঠিক আছে</button></form>';const t=$('nt');t.value=n;t.oninput=()=>ls('note'+k,t.value);wd.showModal()}
  if(a==='share'){const text=`${v.text_uthmani||''}\n${v.bn}\n(${k})`;try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);$('st').textContent='কপি হয়েছে'}}catch{}}
  if(a==='taf'){wd.innerHTML='লোড হচ্ছে…';wd.showModal();let t;try{t=esc((await json(`${Q}/tafsirs/164/by_ayah/${k}`)).tafsir.text.replace(/<\/(p|h\d)>/g,'\n'))}catch{t='তাফসীর আনা যায়নি।'}wd.innerHTML=`<h4>তাফসীর ইবনে কাসীর</h4><p style="text-align:left;white-space:pre-line">${t}</p><form method="dialog"><button class="p">বন্ধ</button></form>`}
 });
 try{const u=`${Q}/quran/translations/213?chapter_number=${id}`,t=(await json(u)).translations;if(t.length!==data.length)return;(await store())?.put(u,new Response(JSON.stringify({translations:t})));
  data.forEach((v,i)=>{v.bn=t[i].text.replace(/<sup.*?<\/sup>/g,'').replace(/\s*\[[০-৯0-9]+\]/g,'');const box=$('a'+i);if(V!==data||!box)return;box.querySelector('.tr').textContent=esc(v.bn).replace(/&quot;/g,'"');box.querySelector('.by').textContent='— ড. আবু বকর মুহাম্মাদ যাকারিয়া'})}catch{}
};
const sw=(k,l)=>`<label>${l}<input type="checkbox" data-c="${k}"></label>`;
const old=[...set.querySelectorAll('label')].slice(1).map(x=>x.outerHTML).join('');
set.innerHTML=`<div class="row"><form method="dialog"><button class="r" aria-label="ফিরে যান">←</button></form><h3>সেটিংস</h3></div>
<section><h4>অ্যাপ থিম</h4><div class="seg2">${[['light','Light'],['dark','Dark'],['system','System']].map(x=>`<button data-m="${x[0]}">${x[1]}</button>`).join('')}</div><h4>Accent Color</h4><div class="dots">${'009688 1e88e5 7c3aed f97316 16a34a c026d3 4d7c0f d97706 4f46e5 0891b2 475569 78350f'.split(' ').map(c=>`<button data-col="#${c}" style="background:#${c}" aria-label="#${c}"></button>`).join('')}</div></section>
<section><h4>কুরআন স্টাইল</h4>${sw('taj','তাজবীদ')}${old}</section>
<section>${sw('wbw','শব্দে শব্দে')}${sw('hl','শব্দে শব্দে হাইলাইট')}${sw('bar','উপরের টুলবার')}${sw('scroll','তিলাওয়াতের সাথে স্ক্রল করুন')}</section>`;
const sync=()=>{set.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('sel',b.dataset.m===opt.mode));set.querySelectorAll('[data-col]').forEach(b=>b.textContent=b.dataset.col===opt.accent?'✓':'')};
const put=(k,v)=>{opt[k]=v;ls('opt',opt);apply();sync();if(k==='reciter'&&sur)load(sur.id);else if(k==='taj'&&app.querySelector('.hero'))read()};
set.querySelectorAll('[data-k]').forEach(e=>{e.value=opt[e.dataset.k];e.onchange=()=>put(e.dataset.k,e.value)});
set.querySelectorAll('[data-c]').forEach(e=>{e.checked=opt[e.dataset.c]==='1';e.onchange=()=>put(e.dataset.c,e.checked?'1':'0')});
set.onclick=e=>{const d=e.target.dataset;if(d.m)put('mode',d.m);if(d.col)put('accent',d.col)};
apply();sync();hdr();

const NAMES='আল-ফাতিহা,আল-বাকারা,আলে-ইমরান,আন-নিসা,আল-মায়িদাহ,আল-আনআম,আল-আ’রাফ,আল-আনফাল,আত-তাওবাহ,ইউনুস,হূদ,ইউসুফ,আর-রা’দ,ইবরাহীম,আল-হিজর,আন-নাহল,বনী ইসরাঈল,আল-কাহফ,মারইয়াম,ত্বা-হা,আল-আম্বিয়া,আল-হাজ্জ,আল-মু’মিনূন,আন-নূর,আল-ফুরকান,আশ-শুআরা,আন-নামল,আল-কাসাস,আল-আনকাবূত,আর-রূম,লুকমান,আস-সাজদাহ,আল-আহযাব,সাবা,ফাতির,ইয়াসীন,আস-সাফফাত,সোয়াদ,আয-যুমার,গাফির,ফুসসিলাত,আশ-শূরা,আয-যুখরুফ,আদ-দুখান,আল-জাসিয়াহ,আল-আহকাফ,মুহাম্মাদ,আল-ফাতহ,আল-হুজুরাত,ক্বাফ,আয-যারিয়াত,আত-তূর,আন-নাজম,আল-কামার,আর-রাহমান,আল-ওয়াকিয়াহ,আল-হাদীদ,আল-মুজাদালাহ,আল-হাশর,আল-মুমতাহিনাহ,আস-সাফ,আল-জুমুআহ,আল-মুনাফিকূন,আত-তাগাবুন,আত-তালাক,আত-তাহরীম,আল-মুলক,আল-কলম,আল-হাক্কাহ,আল-মাআরিজ,নূহ,আল-জিন,আল-মুযযাম্মিল,আল-মুদ্দাসসির,আল-কিয়ামাহ,আল-ইনসান,আল-মুরসালাত,আন-নাবা,আন-নাযিআত,আবাসা,আত-তাকভীর,আল-ইনফিতার,আল-মুতাফফিফীন,আল-ইনশিকাক,আল-বুরূজ,আত-তারিক,আল-আ’লা,আল-গাশিয়াহ,আল-ফাজর,আল-বালাদ,আশ-শামস,আল-লাইল,আদ-দুহা,আশ-শারহ,আত-তীন,আল-আলাক,আল-কদর,আল-বাইয়িনাহ,আয-যিলযাল,আল-আদিয়াত,আল-কারিআহ,আত-তাকাসুর,আল-আসর,আল-হুমাযাহ,আল-ফীল,কুরাইশ,আল-মাউন,আল-কাওসার,আল-কাফিরূন,আন-নাসর,আল-মাসাদ,আল-ইখলাস,আল-ফালাক,আন-নাস'.split(',');
document.head.insertAdjacentHTML('beforeend',`<style>
.w span span,.w .ar span{display:inline}.w .ar{white-space:nowrap;line-height:2}.w{padding:6px 14px;max-width:100%}.words{align-items:stretch;justify-content:flex-start}
.box{box-shadow:0 3px 14px #0000000a}.box.on{background:var(--card)!important;border:2px solid var(--a)}
.end{display:inline-grid;place-items:center;width:1.5em;height:1.5em;font:700 .55em "Hind Siliguri";vertical-align:middle;border:3px double var(--a);border-radius:38% 62%/62% 38%;background:var(--soft)}
.mpage .end{all:unset;font-family:Uthmani,"Amiri Quran";color:var(--a)}
.tabs{display:flex;background:var(--card);border:1px solid var(--line);border-radius:30px;margin-bottom:12px}.tabs button{flex:1;border:0;background:none;border-radius:30px;padding:10px 4px}
.sc{display:flex;align-items:center;gap:14px;width:100%;border-radius:18px;padding:14px;margin:10px 0;text-align:left;box-shadow:0 3px 12px #0000000a}.sc div{flex:1;line-height:1.5}.sc small{display:block;color:var(--mute)}.sc em{font-style:normal;color:var(--a);background:var(--soft);padding:1px 8px;border-radius:8px;margin-right:8px}.sc>.ar{font-size:1.5rem}
.dia{position:relative;width:46px;height:46px;flex:none;display:grid;place-items:center;font-weight:700}.dia:before,.dia:after{content:"";position:absolute;inset:4px;background:var(--soft);border:2px solid color-mix(in srgb,var(--a) 45%,transparent);border-radius:8px}.dia:after{transform:rotate(45deg);background:none}.dia i{font-style:normal;z-index:1}
.bnav{position:fixed;bottom:0;left:0;right:0;display:flex;background:var(--card);border-top:1px solid var(--line)}.bnav button{flex:1;border:0;background:none;color:var(--a);line-height:1.3}.bnav .sel{background:none!important;color:var(--a)!important;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.qc{background:linear-gradient(150deg,var(--a),color-mix(in srgb,var(--a) 55%,#000));color:#fff;border-radius:26px;text-align:center;padding:22px 14px;box-shadow:0 10px 26px color-mix(in srgb,var(--a) 35%,transparent)}.qc .ar{font-size:3.2rem;background:var(--card);color:var(--ink);border-radius:18px;margin:12px 0}.qc input{width:90px;color:var(--ink)}.qc button{color:var(--ink);border:0;border-radius:24px;padding:10px 22px}
.bar{height:10px;background:var(--line);border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;background:var(--a)}
.opts{gap:10px;margin-top:16px}.opts button{display:flex;align-items:center;gap:12px;text-align:left;border:2px solid var(--line);border-radius:16px;padding:13px}.opts b{width:32px;height:32px;border-radius:50%;background:var(--soft);display:grid;place-items:center;flex:none}
.opts .ok{background:#d7f3dd;border-color:#16a34a;color:#0d3b1e}.opts .no{background:#fde0e0;border-color:#dc2626;color:#4a1111}
</style>`);
const baseHdr=()=>hdr(),baseRead=read;
read=()=>{
 const done=baseRead(),data=V,id=sur.id,boxes=[...app.querySelectorAll('.box')];
 boxes.forEach((box,i)=>{const n=data[i].verse_number;box.querySelector('.verse .end').textContent=bn(n);box.querySelector('.words').insertAdjacentHTML('beforeend',`<span class="w" style="display:grid;place-items:center;border:1px solid var(--line)">(${bn(n)})</span>`)});
 app.querySelector('.hero').insertAdjacentHTML('afterbegin','<span style="font-size:3rem" aria-hidden="true"><i class="fa-solid fa-kaaba"></i></span>');
 if(opt.taj==='1'&&opt.font==='Uthmani')madani(id,data,boxes);
 return done;
};
async function madani(id,data,boxes){
 try{let p=1,i=0;while(p){
  const u=`${Q}/verses/by_chapter/${id}?words=true&mushaf=19&word_fields=code_v2&per_page=50&page=${p}`,d=await json(u);(await store())?.put(u,new Response(JSON.stringify(d)));
  for(const v of d.verses){
   const ws=words(v),box=boxes[i++];if(!box?.isConnected)return;if(ws.length!==words(data[i-1]).length)continue;
   const spans=[];for(const w of ws){const pn=w.page_number||w.v2_page||v.page_number,f=await pageFont(pn);spans.push(`<span class="vw f${pn}" style="font-family:${f}">${w.code_v2}</span>`)}
   box.querySelector('.verse').innerHTML=spans.join(' ')+` <span class="end">${bn(v.verse_number)}</span>`;
    box.querySelectorAll('button.w .ar').forEach((e,j)=>{if(spans[j]){e.classList.remove('am');e.innerHTML=spans[j].replace('vw ','vg ')}});
  }
  p=d.pagination.next_page;
 }}catch{}
}
const JUZ=[1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
let tab='sura';
const openPage=p=>{sur=null;view='mushaf';turn(p)};
home=async()=>{
 stop();sur=null;
 try{if(!chapters){chapters=(await json(Q+'/chapters?language=bn')).chapters;(await store())?.put(Q+'/chapters?language=bn',new Response(JSON.stringify({chapters})))}}catch{return fail(home)}
 chapters.forEach((c,i)=>c.name_simple=NAMES[i]);
 const card=(n,title,sub,ar,attr)=>`<button class="sc" ${attr}><span class="dia"><i>${bn(n)}</i></span><div><b>${title}</b><small>${sub}</small></div><span class="ar">${ar}</span></button>`;
 const suras=q=>chapters.filter(c=>`${c.id} ${bn(c.id)} ${c.name_simple} ${c.translated_name.name}`.includes(q)).map(c=>card(c.id,c.name_simple,`${esc(c.translated_name.name)}<br><em>${c.revelation_place==='makkah'?'<i class="fa-solid fa-kaaba"></i> মাক্কী':'<i class="fa-solid fa-mosque"></i> মাদানী'}</em>${bn(c.verses_count)} আয়াত • পৃষ্ঠা ${bn(c.pages[0])}`,`<span class="sn">surah${String(c.id).padStart(3,'0')}</span><span class="sa">${c.name_arabic}</span>`,`data-s="${c.id}"`)).join('');
 const search=tab==='sura'||tab==='audio';
 app.innerHTML=`<div class="tabs">${[['sura','সূরা'],['juz','জুয'],['page','পৃষ্ঠাসমূহ']].map(t=>`<button class="${tab===t[0]?'sel':''}" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div>${view==='quiz'?'<button class="qbanner" id="qrand"><i class="fa-solid fa-brain"></i><span><b>শব্দার্থ কুইজ</b><small>নিচ থেকে সূরা সিলেক্ট করুন, অথবা এখানে চাপুন</small></span><em><i class="fa-solid fa-shuffle"></i> খেলুন</em></button>':''}${tab==='audio'?'<div class="row"><button class="p" id="fq"><i class="fa-solid fa-download"></i> পুরো কুরআন অডিও</button><button id="halt" hidden>থামান</button><span id="st"></span></div>':''}${search?'<input id="s" placeholder="একটা সূরা খুঁজুন (১১৪ সূরা)" style="width:100%;border-radius:16px;padding:14px">':''}<div id="l">${search?suras(''):tab==='juz'?JUZ.map((p,i)=>card(i+1,'জুয '+bn(i+1),'পৃষ্ঠা '+bn(p),'',`data-pg="${p}"`)).join(''):'<div class="grid">'+Array.from({length:604},(_,i)=>`<button data-pg="${i+1}">${bn(i+1)}</button>`).join('')+'</div>'}</div><div style="height:80px"></div><nav class="bnav">${[['read','<i class="fa-solid fa-book-quran"></i><br>কুরআন'],['mushaf','<i class="fa-solid fa-book-open"></i><br>মুসহাফ'],['quiz','<i class="fa-solid fa-brain"></i><br>কুইজ'],['set','<i class="fa-solid fa-gear"></i><br>সেটিংস']].map(t=>`<button data-b="${t[0]}" class="${(view==='quiz'?'quiz':'read')===t[0]?'sel':''}">${t[1]}</button>`).join('')}</nav>`;
 const box=document.getElementById('l'),qr=document.getElementById('qrand');
 if(qr)qr.onclick=()=>load(1+Math.floor(Math.random()*114));
 if(search)document.getElementById('s').oninput=e=>box.innerHTML=suras(e.target.value);
 if(tab==='audio')document.getElementById('fq').onclick=fullQuran;
 box.onclick=e=>{const s=e.target.closest('[data-s]'),p=e.target.closest('[data-pg]');
  if(p)openPage(+p.dataset.pg);else if(s){if(tab==='audio')suraMp3(+s.dataset.s);else{if(view!=='quiz')view='read';load(+s.dataset.s)}}};
 app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;home()});
 app.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const t=b.dataset.b;if(t==='set')set.showModal();else if(t==='mushaf')openPage(pg);else{view=t;tab='sura';home()}});
 scrollTo(0,0);
};
const qhead=()=>`<div class="hero"><span class="dia"><i>${bn(sur.id)}</i></span><div><b>${sur.name_simple}</b><br>শব্দার্থ কুইজ</div><span class="ar">${sur.name_arabic}</span></div><br>`;
setup=()=>{
 const W=all_(),s=ls('quiz'+sur.id);
 app.innerHTML=qhead()+`<div class="qc"><div style="font-size:3rem"><i class="fa-solid fa-brain"></i></div><h2>${bn(uniq(W,[...W.keys()]).length)}টি ইউনিক শব্দ শিখুন</h2><p>আয়াত <input id="f" type="number" value="1"> থেকে <input id="t" type="number" value="${V.length}"></p><button id="start"><i class="fa-solid fa-play"></i> শুরু করুন</button> ${s?'<button id="cont">আগের জায়গা থেকে</button>':''}</div>`;
 const $=x=>document.getElementById(x);
 $('start').onclick=()=>{const ids=uniq(W,W.map((w,i)=>w.n>=+$('f').value&&w.n<=+$('t').value?i:-1).filter(i=>i>=0));if(ids.length)quiz({ids,i:0,ok:0,bad:[]})};
 if(s)$('cont').onclick=()=>quiz({...s,ids:uniq(W,s.ids),i:uniq(W,s.ids.slice(0,s.i)).length});
};
quiz=q=>{
 stop();const W=all_(),$=x=>document.getElementById(x);
 if(q.i>=q.ids.length){ls('quiz'+sur.id,null);app.innerHTML=qhead()+`<div class="qc"><div style="font-size:4rem"><i class="fa-solid fa-trophy"></i></div><h2>${bn(q.ids.length)}টির মধ্যে ${bn(q.ok)}টি সঠিক</h2>${q.bad.length?'<button id="again">ভুলগুলো আবার খেলুন</button>':'<p>মাশাআল্লাহ, সব সঠিক!</p>'}</div>`;if(q.bad.length)$('again').onclick=()=>quiz({ids:q.bad,i:0,ok:0,bad:[]});return}
 const w=W[q.ids[q.i]],pool=[...new Set([...W.map(x=>x.m),'আল্লাহ','মানুষ','আকাশ','পৃথিবী'])].filter(m=>m&&m!==w.m),o=mix([w.m,...mix(pool).slice(0,3)]);
 app.innerHTML=qhead()+`<div class="bar"><i style="width:${q.i/q.ids.length*100}%"></i></div><p class="row">প্রশ্ন ${bn(q.i+1)} / ${bn(q.ids.length)}<span style="margin-left:auto"><i class="fa-solid fa-circle-check"></i> ${bn(q.ok)} <i class="fa-solid fa-circle-xmark"></i> ${bn(q.bad.length)}</span></p><div class="qc">এই শব্দের অর্থ কী?<div class="ar">${w.t}</div><button id="hear"><i class="fa-solid fa-volume-high"></i> শুনুন</button></div><div class="opts">${o.map((x,k)=>`<button><b>${['ক','খ','গ','ঘ'][k]}</b>${esc(x)}</button>`).join('')}</div><div class="row" id="nx"></div>`;
 $('hear').onclick=()=>seq([[w.u]]);seq([[w.u]]);
 const bs=[...app.querySelectorAll('.opts button')];
 bs.forEach((b,k)=>b.onclick=()=>{bs.forEach((x,j)=>{x.disabled=true;if(o[j]===w.m)x.className='ok'});if(o[k]===w.m)q.ok++;else{b.className='no';q.bad.push(q.ids[q.i])}q.i++;ls('quiz'+sur.id,q);const n=document.createElement('button');n.className='p';n.style.width='100%';n.textContent='পরেরটি';n.onclick=()=>quiz(q);$('nx').append(n)});
};
document.head.insertAdjacentHTML('beforeend',`<style>
header .t b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}header .t{min-width:0}header .mid{text-align:center}header .calli{display:block;width:54px;height:54px;margin:0 auto 4px;background:currentColor;-webkit-mask:url(data:image/png;base64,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) center/contain no-repeat;mask:url(data:image/png;base64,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) center/contain no-repeat}header .mid b{font-size:1rem}header .mid small{font-size:.75rem}header .r{width:42px;height:42px;font-size:1.05rem}
.w .ar{font-size:calc(var(--size)*.95);line-height:2.1}.w{overflow:hidden}.vw{border-radius:8px}
.acts{gap:5px}.acts button{min-width:36px;padding:5px 8px}
@font-face{font-family:surahnames;src:url(https://static-cdn.tarteel.ai/qul/fonts/surah-names/v4/surah-name-v4.ttf);font-display:swap}
.sn{display:none;font:2.3rem/1.2 surahnames;direction:rtl}.sf .sn{display:inline}.sf .sa{display:none}
.sc em i{margin-right:3px}.bnav button i{font-size:1.25rem}
.last{display:flex;align-items:center;gap:14px;width:100%;border:0;color:#fff;text-align:left;border-radius:20px;padding:16px 18px;margin-bottom:12px;background:linear-gradient(135deg,var(--a),color-mix(in srgb,var(--a) 55%,#000));box-shadow:0 8px 22px color-mix(in srgb,var(--a) 30%,transparent)}.last div{flex:1;line-height:1.5}.last>i{font-size:2rem}
#mn{margin:auto auto 0;width:100%;max-width:560px;max-height:88vh;border:0;border-radius:28px 28px 0 0;padding:10px 14px 20px;box-shadow:0 -10px 40px #0004}#mn::backdrop{background:#0007;backdrop-filter:blur(3px)}
.grip{width:46px;height:5px;border-radius:9px;background:var(--line);margin:2px auto 12px}
.mh{display:flex;align-items:center;gap:12px;border-radius:20px;padding:16px;color:#fff;background:linear-gradient(135deg,var(--a),color-mix(in srgb,var(--a) 50%,#000))}.mh>i{font-size:1.8rem}
.mi{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:12px 4px;background:none}.mi>i:first-child{width:42px;height:42px;line-height:42px;text-align:center;border-radius:14px;background:var(--soft);color:var(--a)}.mi span{flex:1;line-height:1.4}.mi small{display:block;color:var(--mute)}.mi>i:last-child{color:var(--mute);font-size:.8rem}
</style>`);
document.fonts.load('32px surahnames','surah001').then(f=>{if(f.length)document.documentElement.classList.add('sf')}).catch(()=>{});
follow=(v,els,me)=>{
 const line=els?.[0]?.closest('.box')?.querySelectorAll('.vw')||[];
 const tick=()=>{if(me!==run||player.ended)return;const ms=player.currentTime*1000+50;let i=-1;
  for(const g of v.audio?.segments||[])if(ms>=+g.at(-2))i=+g.at(-3)-1;
  els?.forEach((e,j)=>e.classList.toggle('on',j===i));line.forEach((e,j)=>e.classList.toggle('on',j===i));requestAnimationFrame(tick)};tick();
};
const read2=read;
read=()=>{const done=read2();ls('last',sur.id);app.querySelectorAll('.box').forEach((box,i)=>{
 const parts=tsplit(V[i]),el=box.querySelector('.verse');
 if(opt.taj==='1'&&parts.length===words(V[i]).length)el.innerHTML=parts.map(p=>`<span class="vw">${p}</span>`).join(' ')+' '+el.querySelector('.end').outerHTML});return done};
document.body.insertAdjacentHTML('beforeend','<dialog id="mn"></dialog>');
const mn=document.getElementById('mn');
function openMenu(){
 const item=(id,ic,t,d)=>`<button class="mi" data-m2="${id}"><i class="fa-solid fa-${ic}"></i><span>${t}<small>${d}</small></span><i class="fa-solid fa-chevron-right"></i></button>`;
 mn.innerHTML=`<div class="grip"></div><div class="mh"><i class="fa-solid fa-book-quran"></i><div><b>আল কুরআন ও কুইজ</b><br><small>পড়ুন, শুনুন, শিখুন</small></div></div>`+item('home','list-ol','সূরা তালিকা','১১৪টি সূরা')+item('mushaf','book-open','তাজবীদ মুসহাফ','মাদানী পৃষ্ঠা')+item('quiz','brain','শব্দার্থ কুইজ','খেলে খেলে শিখুন')+item('tajrules','book-open-reader','তাজবীদের নিয়ম','উদাহরণ ও অডিও')+item('marks','bookmark','বুকমার্ক','সংরক্ষিত আয়াত')+item('mode','circle-half-stroke','লাইট / ডার্ক','থিম বদলান')+item('set','gear','সেটিংস','রং, ফন্ট, ক্বারী, পুরো কুরআন অডিও')+'<div id="mx"></div>';
 mn.showModal();
}
mn.onclick=async e=>{
 if(e.target===mn){mn.close();return}
 const go2=e.target.closest('[data-go2]');
 if(go2){const[c,a]=go2.dataset.go2.split(':').map(Number);mn.close();view='read';await load(c);document.getElementById('a'+(a-1))?.scrollIntoView();return}
 const k=e.target.closest('[data-m2]')?.dataset.m2;if(!k)return;const x=document.getElementById('mx');
 if(k==='marks'){const m=ls('marks')||{};x.innerHTML=Object.keys(m).filter(q=>m[q]).map(q=>{const[c,a]=q.split(':');return `<button data-go2="${q}">${chapters[c-1].name_simple} ${bn(a)}</button>`}).join(' ')||'<p>এখনো কোনো বুকমার্ক নেই।</p>';x.scrollIntoView();return}
 if(k==='all'){if(!busy){x.innerHTML='<p id="st"></p><button id="halt" hidden>থামান</button>';fullQuran()}x.scrollIntoView();return}
 mn.close();
 if(k==='set')set.showModal();else if(k==='tajrules')tajRules();else if(k==='mode')put('mode',document.documentElement.hasAttribute('data-dark')?'light':'dark');
 else if(k==='home'){view='read';home()}else if(k==='mushaf')openPage(pg);else{view='quiz';tab='sura';home()}
};
const home2=home;
home=async()=>{await home2();const l=ls('last'),t=app.querySelector('.tabs');if(!l||!t||view==='quiz')return;
 t.insertAdjacentHTML('beforebegin',`<button class="last"><i class="fa-solid fa-book-open-reader"></i><div><small>যেখানে ছিলেন</small><br><b>${chapters[l-1].name_simple}</b></div><i class="fa-solid fa-arrow-right"></i></button>`);
 app.querySelector('.last').onclick=()=>{view='read';load(l)}};
home();
;
addEventListener("load",()=>{if(!app.innerHTML)home()})
;
document.head.insertAdjacentHTML('beforeend',`<style>
.qc{background:var(--card);color:var(--ink);border:1px solid var(--line);box-shadow:0 8px 28px #0000000f}.qc .ar{font-family:Uthmani,"Amiri Quran";line-height:2.2;box-shadow:inset 0 0 0 1px var(--line)}.qc button{background:var(--card);border:1px solid var(--a);color:var(--a)}.qc input{border:1px solid var(--line)}
.hero{background:var(--card);border:1px solid var(--line);box-shadow:0 3px 14px #0000000a}.opts .opts b{background:var(--card)}
.vw.said,button.w.said{background:#d7f3dd!important;color:#0d3b1e}.vw.miss,button.w.miss{background:#fde0e0!important;color:#4a1111}.vw.next,button.w.next{box-shadow:0 0 0 2px var(--a)}
.acts{flex-wrap:wrap;justify-content:flex-end}.mic-on{background:#dc2626!important;color:#fff!important}.heard{color:var(--mute);direction:rtl;font-size:1.1rem;min-height:1.4em;margin:4px 0}
</style>`);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const skel=t=>String(t).replace(/\u0648\u0670/g,'').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[اأإآٱء]/g,'').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و').replace(/ة/g,'ه').replace(/[^\u0621-\u064A]/g,'');
function near(a,b){if(a===b)return true;if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;let i=0;while(a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)}
function match(target,spoken){const state=target.map(()=>'');let i=0;for(const s of spoken){for(let j=i;j<Math.min(i+3,target.length);j++){if(near(target[j],s)){for(let k=i;k<j;k++)state[k]='miss';state[j]='said';i=j+1;break}}}return{state,i}}
let rec=null;
const clearMarks=()=>{document.querySelectorAll('.said,.miss,.next').forEach(e=>e.classList.remove('said','miss','next'));document.querySelectorAll('.mic-on').forEach(e=>e.classList.remove('mic-on'))};
const stop0=stop;
stop=()=>{if(rec){const r=rec;rec=null;r.abort();clearMarks()}stop0()};
function listen(i){
 stop();clearMarks();
 const box=document.getElementById('a'+i);if(!box)return;
 const out=box.querySelector('.heard'),btn=box.querySelector('[data-mic]');
 if(!SR){out.textContent='এই ব্রাউজারে ভয়েস চেনা যায় না। Android-এ Chrome ব্যবহার করুন।';out.dir='ltr';return}
 const target=words(V[i]).map(w=>skel(w.text_uthmani)),line=box.querySelectorAll('.vw'),tiles=box.querySelectorAll('button.w');
 let before='',now='';const r=rec=new SR();r.lang='ar-SA';r.continuous=true;r.interimResults=true;
 btn.classList.add('mic-on');box.scrollIntoView({block:'start'});
 const paint=j=>state=>[line[j],tiles[j]].forEach(e=>{e?.classList.remove('said','miss','next');if(state)e?.classList.add(state)});
 paint(0)('next');
 r.onresult=e=>{if(rec!==r)return;now=[...e.results].map(x=>x[0].transcript).join(' ');const text=before+' '+now;out.textContent=now;
  const m=match(target,text.split(/\s+/).map(skel).filter(Boolean));
  m.state.forEach((s,j)=>paint(j)(s||(j===m.i?'next':'')));
  if(m.i>=target.length){rec=null;r.abort();btn.classList.remove('mic-on');const miss=m.state.filter(x=>x==='miss').length;out.textContent=miss?`${bn(miss)}টি শব্দ ধরা পড়েনি`:'মাশাআল্লাহ!';
   if(!miss&&document.getElementById('a'+(i+1)))setTimeout(()=>{if(box.isConnected&&!rec&&player.paused)listen(i+1)},900)}};
 r.onerror=e=>{if(rec!==r||e.error==='no-speech'||e.error==='aborted')return;rec=null;btn.classList.remove('mic-on');out.dir='ltr';out.textContent=e.error==='not-allowed'?'মাইক্রোফোনের অনুমতি দিন।':'ভয়েস চেনা যায়নি। ইন্টারনেট দেখে আবার চাপুন।'};
 r.onend=()=>{if(rec!==r)return;if(!box.isConnected){rec=null;return}before+=' '+now;now='';setTimeout(()=>{if(rec===r)try{r.start()}catch{}},200)};
 r.start();
}
const read3=read;
read=()=>{const done=read3();app.querySelectorAll('.box').forEach((box,i)=>{
 box.querySelector('.acts').insertAdjacentHTML('beforeend','<button data-mic aria-label="তিলাওয়াত করে মিলিয়ে নিন"><i class="fa-solid fa-microphone"></i></button>');
 box.querySelector('.verse').insertAdjacentHTML('afterend','<p class="heard"></p>');
 box.querySelector('[data-mic]').onclick=e=>{if(e.currentTarget.classList.contains('mic-on'))stop();else listen(i)}});return done};
;
document.head.insertAdjacentHTML('beforeend',`<style>
.inst{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin-bottom:12px;border:1px solid var(--a);color:var(--a);border-radius:16px;padding:12px;font-weight:700}
.dev{text-align:center;color:var(--mute);margin:18px 0 4px}.dev a{color:var(--a);font-weight:700;text-decoration:none}
</style>`);
const DEV='<p class="dev">ডেভেলপার<br><a href="https://www.grameenphone.academy/public-profile/GP153876" target="_blank" rel="noopener"><i class="fa-solid fa-user-tie"></i> মোঃ আনিছুর রহমান</a></p>';
let ask=null;
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const instBtn='<button class="inst" data-inst><i class="fa-solid fa-mobile-screen-button"></i> অ্যাপ ইনস্টল করুন</button>';
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
addEventListener('appinstalled',()=>{ask=null;document.querySelectorAll('[data-inst]').forEach(b=>b.remove())});
document.addEventListener('click',async e=>{
 if(!e.target.closest('[data-inst]'))return;mn.close();
 if(ask){const a=ask;ask=null;a.prompt();return}
 wd.innerHTML='<h3>অ্যাপ ইনস্টল</h3><p><b>Android / কম্পিউটার (Chrome, Edge):</b> ব্রাউজারের মেনু থেকে "Install app" বা "Add to Home screen" চাপুন।</p><p><b>iPhone (Safari):</b> Share বাটন থেকে "Add to Home Screen" চাপুন।</p><form method="dialog"><button class="p">ঠিক আছে</button></form>';wd.showModal();
});
const home3=home;
home=async()=>{await home3();const t=app.querySelector('.tabs'),nav=app.querySelector('.bnav');if(!t||!nav)return;
 if(!installed()&&!app.querySelector('[data-inst]'))t.insertAdjacentHTML('beforebegin',instBtn);
 const l=app.querySelector('#l');if(l&&!app.querySelector('.dev')){if(l.nextElementSibling!==nav)l.nextElementSibling.remove();l.insertAdjacentHTML('afterend',DEV)}};
const menu0=openMenu;
openMenu=()=>{menu0();if(!installed())mn.querySelector('.mh').insertAdjacentHTML('afterend','<br>'+instBtn);mn.insertAdjacentHTML('beforeend',DEV)};
const read4=read;
read=()=>{const done=read4(),d=app.querySelector('#dl'),o=app.querySelector('#off');d.onclick=offline;d.setAttribute('aria-label','অ্যাপে অডিও সেভ');o?.remove();return done};
async function surahData(id){
 const c=await store(),hit=c&&await c.match(dkey(id));if(hit)return hit.json();
 const data=[];let p=1;while(p){const d=await json(`${Q}/verses/by_chapter/${id}?language=bn&words=true&word_fields=text_uthmani&fields=text_uthmani_tajweed&audio=${opt.reciter}&per_page=50&page=${p}`);data.push(...d.verses);p=d.pagination.next_page}
 const m=(await json(`https://api.alquran.cloud/v1/surah/${id}/bn.bengali`)).data.ayahs;data.forEach((v,i)=>v.bn=m[i]?.text||'');return data;
}
fullQuran=async()=>{
 if(busy)return;const m=document.getElementById('st'),h=document.getElementById('halt'),c=await store();
 if(!c){m.textContent='অ্যাপে সেভ করতে https লিংক থেকে খুলুন।';return}
 busy=true;let quit=false;navigator.storage?.persist?.();h.hidden=false;h.onclick=()=>quit=true;
 const key='fq-app'+opt.reciter;let id=ls(key)||1;
 try{for(;id<=114&&!quit;id++){
  const data=await surahData(id);let n=0;
  for(const v of data){if(quit)break;const u=vurl(v);if(u&&!await c.match(u))await c.add(u);m.textContent=`সূরা ${bn(id)} / ${bn(114)}, আয়াত ${bn(++n)} / ${bn(data.length)}`}
  if(quit)break;await c.put(dkey(id),new Response(JSON.stringify(data)));ls('off'+id,1);ls(key,id+1);
 }
 if(id>114){ls(key,1);m.textContent='পুরো কুরআন অডিও অ্যাপে সেভ হয়েছে।'}else m.textContent='থামানো হয়েছে। আবার চাপলে এখান থেকে চলবে।'}
 catch{m.textContent='থেমে গেছে। ইন্টারনেট ও ফোনের খালি জায়গা দেখে আবার চাপুন।'}
 h.hidden=true;busy=false;
};
home();
;
document.head.insertAdjacentHTML('beforeend','<style>.bnav,.pnav{z-index:20}#fab{z-index:19}#fab{bottom:84px}</style>');
if('caches' in window)caches.keys().then(k=>k.filter(n=>n.startsWith('quran-shell-v')&&+n.slice(13)<10).forEach(n=>caches.delete(n))).catch(()=>{});
;
function tsplit(v){
 const d=document.createElement('div');d.innerHTML=taj(v);const out=[[]],it=document.createTreeWalker(d,NodeFilter.SHOW_TEXT);
 for(let t;t=it.nextNode();){const cls=t.parentNode===d?'':t.parentNode.className;
  t.data.split(/(\s+)/).forEach(x=>{if(!x)return;if(/^\s+$/.test(x)){if(out.at(-1).length)out.push([])}else out.at(-1).push([x,cls])})}
 const words=[];
 for(const w of out){if(!w.length)continue;const letters=/[\u0621-\u063A\u0641-\u064A\u066E-\u06D3]/.test(w.map(x=>x[0]).join(''));
  if(!letters&&words.length)words.at(-1).push([' ',''],...w);else words.push(w)}
 return words.map(w=>w.map(([x,c])=>c?`<span class="${c}">${x}</span>`:x).join(''));
}
;
(()=>{
// তাজবীদের রং মূল শব্দের অক্ষরে বসানো হয়, তাই অক্ষর ভাঙে না
const BASE=/[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/;
const norm=c=>'أإآٱ'.includes(c)?'ا':c==='ى'||c==='ی'?'ي':c;
function clusters(text,cls,out){for(const ch of text){if(BASE.test(ch))out.push({k:norm(ch),t:ch,c:cls});else if(out.length){const l=out.at(-1);l.t+=ch;l.c||=cls}}return out}
tsplit=v=>{
  const d=document.createElement('div');d.innerHTML=taj(v);const src=[],it=document.createTreeWalker(d,NodeFilter.SHOW_TEXT);
  for(let t;t=it.nextNode();)clusters(t.data,t.parentNode===d?'':t.parentNode.className,src);
  const W=words(v).map(w=>{const a=clusters(w.text_uthmani,'',[]);return{text:w.text_uthmani,a}}),dst=W.flatMap(w=>w.a),n=dst.length,m=src.length;
  const L=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=dst[i].k===src[j].k?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  for(let i=0,j=0;i<n&&j<m;){if(dst[i].k===src[j].k){dst[i++].c=src[j++].c}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  return W.map(w=>{let h='',p=0;for(const x of w.a){const at=w.text.indexOf(x.t,p);if(at<0)return w.text;h+=w.text.slice(p,at)+(x.c?`<span class="${x.c}">${x.t}</span>`:x.t);p=at+x.t.length}return h+w.text.slice(p)});
};
// Uthmani ফন্টে না থাকা চিহ্ন থাকলে পুরো শব্দ এক ফন্টে দেখানো হয়
const ODD=/[\u0658-\u065B\u065D\u065F\u0672-\u06D5\u06DF\u06E3\u06E5\u06E6\u06EA\u06EB\u06ED-\u06FF]/;
const mark=()=>app.querySelectorAll('.w>.ar,.qc>.ar').forEach(e=>{if(!e.querySelector('.vg')&&ODD.test(e.textContent))e.classList.add('am')});
new MutationObserver(mark).observe(app,{childList:true,subtree:true});
// কুইজেও আয়াতের একই ফন্ট ও তাজবীদ
const quiz0=quiz;
quiz=async q=>{
  quiz0(q);if(q.i>=q.ids.length||opt.taj!=='1'||opt.font!=='Uthmani')return;
  const el=app.querySelector('.qc>.ar'),w=all_()[q.ids[q.i]];
  const vi=V.findIndex(v=>words(v).some(x=>wurl(x)===w.u));if(vi<0||!el)return;
  try{const j=words(V[vi]).findIndex(x=>wurl(x)===w.u),d=await json(`${Q}/verses/by_chapter/${sur.id}?words=true&mushaf=19&word_fields=code_v2&per_page=50&page=${Math.floor(vi/50)+1}`);
    const v=d.verses[vi%50],ws=words(v),g=ws[j];if(ws.length!==words(V[vi]).length)return;
    const pn=g.page_number||g.v2_page||v.page_number,f=await pageFont(pn);
    if(el.isConnected){el.classList.remove('am');el.innerHTML=`<span class="vg f${pn}" style="font-family:${f}">${g.code_v2}</span>`}}catch{}
};
// প্লে বাটন: আবার চাপলে বন্ধ
let last=null,on=null;
function idle(){if(!on)return;on.classList.remove('playing');const i=on.querySelector('i');if(i&&on.dataset.ic)i.className=on.dataset.ic;on=null}
const stop0=stop;stop=()=>{stop0();idle()};
const sound0=sound;sound=async u=>{const me=run;await sound0(u);if(me!==run&&!on)player.pause()};
const seq0=seq;
seq=async list=>{
  const done=seq0(list),me=run;on=last?.isConnected?last:null;
  if(on){on.classList.add('playing');const i=on.querySelector('i');if(i){on.dataset.ic=i.className;i.className='fa-solid fa-stop'}}
  await done;if(me===run)idle();
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b===on){e.stopPropagation();e.preventDefault();stop();return}
  if(b.matches('[data-a="play"],[data-a="wbw"],[data-u],[data-p],[data-w],#all,#wall,#ps,#hear'))last=b;
},true);
// যে আয়াত বাজছে তার প্লে আইকন বদলায়, সেখান থেকেই বন্ধ করা যায়
new MutationObserver(ms=>ms.forEach(m=>{const t=m.target;if(!t.classList.contains('box'))return;const i=t.querySelector('[data-a="play"] i');if(i){const c=t.classList.contains('on')?'fa-solid fa-stop':'fa-solid fa-play';if(i.className!==c)i.className=c}})).observe(app,{subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a="play"]');if(b?.closest('.box')?.classList.contains('on')){e.stopPropagation();e.preventDefault();stop()}},true);
// আয়াত শেষ হলে বা বদলালে শব্দের হাইলাইট মুছে যায়
// সূরা পাতার হাইলাইট মুসহাফের মতো: শব্দ বড় হয় না, শুধু পেছনে রং
document.head.insertAdjacentHTML('beforeend','<style>.box .w.on{transform:none;border-color:transparent}</style>');
// প্রতি ক্বারীর জন্য হাইলাইটের সময় আলাদা করে ঠিক করা যায় (ms; + মানে আগে)
const skey=()=>'sync'+opt.reciter;
const shift=()=>{const n=ls(skey());return Number.isFinite(n)?n:50};
const tune=document.createElement('section');
tune.innerHTML='<h4>শব্দ হাইলাইটের সময়</h4><label><span></span><input type="range" min="-800" max="800" step="50"></label><p class="by">হাইলাইট পিছিয়ে থাকলে ডানে, আগে চলে গেলে বামে সরান। প্রতি ক্বারীর জন্য আলাদা।</p>';
const slider=tune.querySelector('input'),shown=()=>{slider.value=shift();tune.querySelector('span').textContent=bn(shift())+' ms'};
slider.oninput=()=>{ls(skey(),+slider.value);shown()};
set.addEventListener('change',shown);shown();set.append(tune);
// সময়ের তথ্য না থাকলে শব্দের অক্ষর সংখ্যা অনুযায়ী আনুমানিক ভাগ
const guess=(list,total)=>{const len=list.map(w=>w.text_uthmani.replace(/[^\u0621-\u064A\u0671]/g,'').length+1),sum=len.reduce((x,y)=>x+y,0);let t=0;return len.map((l,i)=>{const at=t;t+=l/sum*total;return[i+1,at,t]})};
follow=(v,els,me)=>{
  const src=player.src,box=els?.[0]?.closest('.box'),list=words(v);
  // তাজবীদ বন্ধ থাকলেও আয়াতের লাইনে শব্দ ধরে হাইলাইট হয়
  const line=box?.querySelector('.verse');
  if(line&&!line.querySelector('.vw'))line.innerHTML=list.map(w=>`<span class="vw">${w.text_uthmani}</span>`).join(' ')+' '+(line.querySelector('.end')?.outerHTML||'');
  const segs=(v.audio?.segments||[]).filter(g=>g.length>2&&+g.at(-3)>0&&+g.at(-1)>+g.at(-2)).sort((x,y)=>x.at(-2)-y.at(-2));
  let est,seen=-1;
  const tick=()=>{
    const done=me!==run||player.ended||player.src!==src,ms=player.currentTime*1000+shift();let i=-1;
    if(!segs.length&&!est&&player.duration>0&&isFinite(player.duration))est=guess(list,player.duration*1000);
    if(!done&&player.currentTime>0)for(const g of segs.length?segs:est||[])if(ms>=+g.at(-2))i=+g.at(-3)-1;
    els?.forEach((e,j)=>e.classList.toggle('on',j===i));box?.querySelectorAll('.vw').forEach((e,j)=>e.classList.toggle('on',j===i));
    // লম্বা আয়াতে চলতি শব্দ পর্দার বাইরে গেলে সেখানে স্ক্রল হয়
    if(i!==seen){seen=i;const w=box?.querySelectorAll('.vw')[i],r=w?.getBoundingClientRect();if(r&&opt.scroll==='1'&&(r.top<90||r.bottom>innerHeight-90))w.scrollIntoView({block:'center',behavior:'smooth'})}
    if(!done)requestAnimationFrame(tick)};
  tick();
};
})();
;
// অফলাইন ডাউনলোড ও ডিলিট (সেটিংসের ভেতরে)
(()=>{
const NAME={S:'সূরা ও কুইজ',A:'পুরো কুরআন অডিও',M:'মুসহাফ',T:'তাফসীর'};
const HINT={S:'১১৪ সূরার লেখা, অর্থ, কুইজ, তাজবীদ ফন্ট ও তাজবীদ গাইডের অডিও',A:'সব আয়াতের তিলাওয়াত (বাছাই করা ক্বারী)',M:'৬০৪ পৃষ্ঠা ও তাজবীদ ফন্ট',T:'তাফসীর ইবনে কাসীর, সব আয়াত'};
const FONT=p=>`https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${p}.woff2`;
const PAGE=p=>`${Q}/verses/by_page/${p}?language=bn&words=true&mushaf=19&word_fields=code_v2,text_uthmani,line_number&audio=${opt.reciter}&per_page=50`;
const range=n=>Array.from({length:n},(_,i)=>i+1);
const kind=u=>/\.mp3(\?|$)/.test(u)?'A':u.includes('/tafsirs/')?'T':u.includes('/verses/by_page/')?'M':/\.woff2$/.test(u)&&u.includes('/hafs/')?'F':/offline\.local\/surah-|\/verses\/by_chapter\/|\/translations\/213|\/verses\/by_key\/|morph\.json/.test(u)?'S':'';
let job=null,notes={},sizes={},scan=0;

const keep=async(c,u)=>{if(await c.match(u))return;const r=await fetch(u);if(!r.ok)throw 0;await c.put(u,r)};
async function ready(c){
 if(!chapters)chapters=(await json(Q+'/chapters?language=bn')).chapters;
 await c.put(Q+'/chapters?language=bn',new Response(JSON.stringify({chapters})));
 // অ্যাপের আইকন ও লেখার ফন্টও রেখে দেওয়া হয়
 const files=['./','uthmani.otf',...[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.href),...performance.getEntriesByType('resource').map(r=>r.name).filter(u=>/fonts\.g|cdnjs|tarteel/.test(u))];
 await Promise.all([...new Set(files)].map(u=>fetch(u).catch(()=>{})));
}
// একটি সূরা অফলাইনে পড়ার জন্য যা যা লাগে
async function saveSurah(c,id){
 const data=await surahData(id);
 await c.put(dkey(id),new Response(JSON.stringify(data)));
 await keep(c,`${Q}/quran/translations/213?chapter_number=${id}`);
 const pages=new Set();
 for(let p=1;p;){
  const u=`${Q}/verses/by_chapter/${id}?words=true&mushaf=19&word_fields=code_v2&per_page=50&page=${p}`;
  await keep(c,u);const d=await(await c.match(u)).json();
  d.verses.forEach(v=>v.words.forEach(w=>pages.add(w.page_number||w.v2_page||v.page_number)));
  p=d.pagination.next_page;
 }
 return[data,[...pages]];
}
// তাজবীদ গাইডের উদাহরণ আয়াত ও তার অডিও (বাছাই করা ক্বারী)
async function saveTajweed(c){
 const keys=[...new Set(TAJ.flatMap(g=>g[1]).flatMap(r=>r.slice(2).map(e=>e[0])))];
 return pool(keys.map(k=>async()=>{
  const u=`${Q}/verses/by_key/${k}?words=true&word_fields=text_uthmani&fields=text_uthmani_tajweed&audio=${opt.reciter}`;
  await keep(c,u);await keep(c,`${Q}/verses/by_key/${k}?words=true&mushaf=19&word_fields=code_v2`);
  const a=vurl((await(await c.match(u)).json()).verse);if(!a)throw 0;
  await keep(c,a);ls('tjau',[...new Set([...(ls('tjau')||[]),a])]);
 }),'তাজবীদ অডিও');
}
async function pool(list,label){
 let n=0,done=0,bad=0;
 const next=async()=>{while(n<list.length&&!job.quit){try{await list[n++]()}catch{bad++}say(job.k,`${label} ${bn(++done)} / ${bn(list.length)}`)}};
 await Promise.all([next(),next(),next(),next()]);
 return bad;
}
const TASK={
 async S(c){
  await keep(c,'morph.json');
  let bad=await pool(range(114).map(id=>async()=>{await saveSurah(c,id);ls('off'+id,1)}),'সূরা');
  if(!job.quit)bad+=await pool(range(604).map(p=>()=>keep(c,FONT(p))),'তাজবীদ ফন্ট');
  if(!job.quit)bad+=await saveTajweed(c);
  return bad;
 },
 async A(c){
  let bad=0;
  for(let id=1;id<=114&&!job.quit;id++){
   try{const data=await surahData(id);await c.put(dkey(id),new Response(JSON.stringify(data)));
    bad+=await pool(data.map(v=>()=>keep(c,vurl(v))),`সূরা ${bn(id)} / ${bn(114)}, আয়াত`)}catch{bad++}
  }
  return bad;
 },
 M(c){return pool(range(604).map(p=>async()=>{await keep(c,PAGE(p));await keep(c,FONT(p))}),'পৃষ্ঠা')},
 T(c){return pool(chapters.flatMap(ch=>range(ch.verses_count).map(a=>()=>keep(c,`${Q}/tafsirs/164/by_ayah/${ch.id}:${a}`))),'আয়াত')}
};

const box=document.createElement('section');
box.innerHTML='<h4>অফলাইন ডাউনলোড</h4>'+Object.keys(NAME).map(k=>`<div class="dlr"><div><b>${NAME[k]}</b><small>${HINT[k]}</small><small data-size="${k}"></small><small data-note="${k}" aria-live="polite"></small></div><button type="button" data-dl="${k}" aria-label="${NAME[k]} ডাউনলোড"><i class="fa-solid fa-download"></i></button><button type="button" class="del" data-rm="${k}" aria-label="${NAME[k]} ডিলিট"><i class="fa-solid fa-trash"></i></button></div>`).join('')+'<p class="by" data-total></p>';
set.append(box);
const q=s=>box.querySelector(s);
const say=(k,t)=>{notes[k]=t;q(`[data-note="${k}"]`).textContent=t};
function paint(){
 for(const k in NAME){
  const dl=q(`[data-dl="${k}"]`),run=job?.k===k;
  dl.innerHTML=`<i class="fa-solid fa-${run?'stop':ls('dl'+k)?'check':'download'}"></i>`;
  dl.setAttribute('aria-label',NAME[k]+(run?' থামান':' ডাউনলোড'));
  dl.disabled=!!job&&!run;q(`[data-rm="${k}"]`).disabled=!!job;
  q(`[data-note="${k}"]`).textContent=notes[k]||(ls('dl'+k)?'ডাউনলোড করা আছে':'');
 }
}
const mb=n=>(n/1048576).toLocaleString('bn-BD',{maximumFractionDigits:1})+' MB';
// ফোনে কোন অংশ কত জায়গা নিচ্ছে
async function usage(){
 const me=++scan,c=await store();if(!c)return;
 q('[data-total]').textContent='জায়গার হিসাব করা হচ্ছে…';
 const sum={S:0,A:0,M:0,T:0,F:0},tj=ls('tjau')||[];
 for(const req of await c.keys()){
  if(me!==scan)return;const k=tj.includes(req.url)&&ls('dlS')?'S':kind(req.url);if(!k)continue;
  const r=await c.match(req);if(r)sum[k]+=+r.headers.get('content-length')||(await r.blob()).size;
 }
 sizes=sum;for(const k in NAME)q(`[data-size="${k}"]`).textContent='ব্যবহৃত জায়গা: '+mb(sum[k]);
 q('[data-total]').textContent=`তাজবীদ ফন্ট (সূরা ও মুসহাফ দুটোতে লাগে): ${mb(sum.F)}। মোট ডেটা: ${mb(Object.values(sum).reduce((a,b)=>a+b,0))}`;
}
async function start(k){
 if(job){if(job.k===k)job.quit=true;return}
 const c=await store();if(!c){say(k,'ডাউনলোড করতে https লিংক থেকে খুলুন।');return}
 job={k,quit:false};ls('dl'+k,0);say(k,'শুরু হচ্ছে…');paint();navigator.storage?.persist?.();
 try{
  await ready(c);const bad=await TASK[k](c);
  if(job.quit)say(k,'থামানো হয়েছে। আবার চাপলে বাকিটা নামবে।');
  else if(bad)say(k,`${bn(bad)}টি ফাইল বাদ পড়েছে। ইন্টারনেট ও খালি জায়গা দেখে আবার চাপুন।`);
  else{ls('dl'+k,1);say(k,'ডাউনলোড সম্পন্ন')}
 }catch{say(k,'ডাউনলোড থেমে গেছে। ইন্টারনেট দেখে আবার চাপুন।')}
 job=null;paint();usage();
}
const drop=async test=>{const c=await store();if(c)for(const r of await c.keys())if(test(r.url))await c.delete(r)};
async function remove(k){
 if(job||!confirm(NAME[k]+' ডিলিট করবেন?'))return;
 stop();
 const anySurah=range(114).some(id=>ls('off'+id));
 const fonts=k==='S'&&!ls('dlM')||k==='M'&&!ls('dlS')&&!anySurah;
 // গাইডের অডিও দুই ডাউনলোডেই লাগে, অন্যটা থাকলে মোছা হয় না
 const tj=ls('tjau')||[];
 await drop(u=>tj.includes(u)?k==='S'&&!ls('dlA')||k==='A'&&!ls('dlS'):kind(u)===k||fonts&&kind(u)==='F');
 ls('dl'+k,0);
 if(k==='S'){range(114).forEach(id=>ls('off'+id,0));localStorage.removeItem('allOff')}
 say(k,'ডিলিট হয়েছে');paint();usage();
}
box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.dl)start(b.dataset.dl);else remove(b.dataset.rm)};
const show=set.showModal.bind(set);
set.showModal=()=>{if(set.open)return;show();paint();usage()};
// মেনু ও অডিও ট্যাবের "পুরো কুরআন অডিও" বাটনও একই জায়গায় কাজ করে
fullQuran=()=>{mn.close();set.showModal();box.scrollIntoView();if(!job)start('A')};

// একটি সূরা সেভ করলে তার তাজবীদ ফন্টও সেভ হয়
const offline0=offline;
offline=async()=>{
 const id=sur.id,msg=document.getElementById('st');await offline0();
 const c=await store();if(!c)return;const text=msg.textContent;
 try{msg.textContent='তাজবীদ ফন্ট সেভ হচ্ছে…';await ready(c);await keep(c,'morph.json');
  const[,pages]=await saveSurah(c,id);for(const p of pages)await keep(c,FONT(p));msg.textContent=text}
 catch{msg.textContent='তাজবীদ ফন্ট সেভ হয়নি। আবার চাপুন।'}
};
// প্রতিটি সূরার ভেতরে শুধু সেই সূরার অডিও ডিলিট
const read0=read;
read=()=>{
 const done=read0(),dl=app.querySelector('#dl'),id=sur.id;
 dl?.insertAdjacentHTML('afterend','<button class="r" id="rmA" aria-label="এই সূরার অডিও ডিলিট"><i class="fa-solid fa-trash"></i></button>');
 const b=app.querySelector('#rmA');
 if(b)b.onclick=async()=>{
  if(!confirm('এই সূরার সেভ করা অডিও ডিলিট করবেন?'))return;
  stop();const n=String(id).padStart(3,'0'),re=new RegExp(`/(${n}\\d{3}|${n}_\\d{3}_\\d{3})\\.mp3(\\?.*)?$`);
  let count=0;await drop(u=>re.test(u)&&++count);
  if(count)ls('dlA',0);
  app.querySelector('#st').textContent=count?'এই সূরার অডিও ডিলিট হয়েছে।':'এই সূরার কোনো অডিও সেভ করা নেই।';
 };
 return done;
};
})();
;
(()=>{
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const norm=t=>t.replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\u0621-\u064A\u0670]/g,'');
const forms=t=>{const n=norm(t);return[n.replace(/\u0670/g,''),n.replace(/[وي]\u0670/g,'ا').replace(/\u0670/g,'ا')]};
const G=['سصث','تط','ذزظ','دض','هحخ','ءعاؤئ','كق','غخ'];
const soft=s=>[...s].map(c=>{const i=G.findIndex(g=>g.includes(c));return i<0?c:i}).join('');
const judge=(exp,said)=>{const f=forms(exp),h=norm(said).replace(/\u0670/g,'');return f.includes(h)?'ok':f.some(x=>x.length===h.length&&soft(x)===soft(h))?'mk':'no'};
const HOW={'ا':'হামযা/আলিফ: কণ্ঠনালীর শুরু থেকে','ء':'কণ্ঠনালীর শুরু (বুকের দিক) থেকে','ه':'কণ্ঠনালীর শুরু থেকে হালকা শ্বাসসহ','ع':'কণ্ঠনালীর মাঝখান চেপে','ح':'কণ্ঠনালীর মাঝখান থেকে পরিষ্কার শ্বাসের সাথে','غ':'কণ্ঠনালীর শেষ (মুখের দিক) থেকে, মোটা স্বরে','خ':'কণ্ঠনালীর শেষ থেকে, খসখসে ও মোটা','ق':'জিহ্বার গোড়া ওপরের নরম তালুতে, মোটা স্বরে','ك':'জিহ্বার গোড়ার একটু সামনে, চিকন স্বরে','س':'জিহ্বার আগা সামনের নিচের দাঁতের কাছে, চিকন শিস','ص':'س এর জায়গা থেকে, জিহ্বা উঁচু করে মোটা শিস','ث':'জিহ্বার আগা ওপরের দাঁতের আগায়, নরম','ذ':'জিহ্বার আগা ওপরের দাঁতের আগায়, আওয়াজসহ নরম','ظ':'ذ এর জায়গা থেকে, মোটা স্বরে','ز':'জিহ্বার আগা নিচের দাঁতের কাছে, আওয়াজসহ শিস','ت':'জিহ্বার আগা ওপরের দাঁতের গোড়ায়, চিকন','ط':'ت এর জায়গা থেকে, মোটা ও জোরালো','د':'জিহ্বার আগা ওপরের দাঁতের গোড়ায়, আওয়াজসহ','ض':'জিহ্বার পাশ ওপরের মাড়ির দাঁতে লাগিয়ে, মোটা'};
const C={ok:'#15803d',no:'#dc2626',mk:'#92572b'};
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute">${Object.entries(C).map(([k,c])=>`<filter id="rc-${k}"><feFlood flood-color="${c}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`).join('')}</svg><div id="rcbar" hidden><span id="rcmsg">তিলাওয়াত করতে মাইক চাপুন</span><button id="rcmic" aria-label="মাইক্রোফোন"><i class="fa-solid fa-microphone"></i></button></div>`);
document.head.insertAdjacentHTML('beforeend',`<style>#rcbar{position:fixed;left:0;right:0;bottom:0;z-index:24;display:flex;align-items:center;gap:10px;padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px)) 16px;background:var(--card);color:var(--ink);border-top:1px solid var(--line);box-shadow:0 4px 16px #0002}#rcbar[hidden]{display:none}#rcmsg{flex:1;font-size:.85rem}#rcmic{width:48px;height:48px;border:0;border-radius:50%;background:var(--a);color:#fff;font-size:1.2rem}#rcmic.live{background:#dc2626}.mpage .end,.verse .end{cursor:pointer}body.rc #app{padding-bottom:140px}.mw[data-rc],.verse [data-rc]{filter:url(#rc-ok)}.mw[data-rc=no],.verse [data-rc=no]{filter:url(#rc-no)}.mw[data-rc=mk],.verse [data-rc=mk]{filter:url(#rc-mk)}</style>`);
const $=id=>document.getElementById(id),say=t=>$('rcmsg').textContent=t;
let on=false,rec,list=[],at=0,sid='',turning=false;
const kept={},id=el=>el.dataset.k+'|'+el.dataset.j;
const restore=()=>app.querySelectorAll('.mw').forEach(el=>{const m=kept[id(el)];if(m){el.dataset.rc=m.r;el.rcv=m}});
const mush=()=>app.querySelector('.mpage');
const keys=()=>mush()?[...new Set([...app.querySelectorAll('.mw')].map(e=>e.dataset.k))]:[...app.querySelectorAll('.verse')].map(e=>e.closest('.box').id);
function ayah(k){
 if(mush())return[...app.querySelectorAll(`.mw[data-k="${k}"]`)].map(el=>({el,t:wd.words[k].find(w=>w.position===+el.dataset.j).text_uthmani}));
 const el=$(k).querySelector('.verse'),ws=words(V[+k.slice(1)]),num=el.querySelector('.end');
 el.innerHTML=ws.map(w=>`<span style="display:inline-block">${w.text_uthmani}</span>`).join(' ');
 const parts=[...el.children];if(num)el.append(' ',num);
 return parts.map((e,i)=>({el:e,t:ws[i].text_uthmani}));
}
function from(k){sid=k.split(':')[0];const all=mush()?keys().filter(x=>x.split(':')[0]===sid):keys();list=all.slice(all.indexOf(k)).flatMap(ayah);at=0;list.forEach(x=>{delete x.el.dataset.rc;delete kept[id(x.el)]});list[0]?.el.scrollIntoView({block:'center'})}
function mark(x,r,heard){x.el.dataset.rc=r;x.el.rcv={t:x.t,heard,r};if(x.el.dataset.j)kept[id(x.el)]=x.el.rcv}
function hear(text){
 if(turning)return;
 for(const h of text.split(/\s+/).filter(Boolean)){
  if(at>=list.length)break;
  let k=[0,1,2].find(i=>list[at+i]&&judge(list[at+i].t,h)!=='no');
  if(k===undefined){
   if(at&&judge(list[at-1].t,h)!=='no')continue;
   mark(list[at++],'no',h);continue}
  while(k--)mark(list[at++],'no','');
  mark(list[at],judge(list[at].t,h),h);at++;
 }
 list[Math.min(at,list.length-1)]?.el.scrollIntoView({block:'nearest'});
 if(at>=list.length)mush()&&pg<chapters[sid-1].pages[1]?next():end('তিলাওয়াত শেষ। রঙিন শব্দে চাপুন।');
}
// মুসহাফে পাতা শেষ হলে সূরার পরের পাতায় যায়
async function next(){
 turning=true;say('পরের পাতা আসছে…');
 try{await showPage(pg+1)}catch{turning=false;return end('পরের পাতা লোড হয়নি')}
 turning=false;
 if(!mush())return end();
 if(on){from(keys().find(k=>k.split(':')[0]===sid));say('শুনছি… বন্ধ করতে মাইকে চাপুন')}
}
function listen(){
 rec=new SR();rec.lang='ar-SA';rec.interimResults=false;
 rec.onresult=e=>{if(on)hear(e.results[e.results.length-1][0].transcript)};
 rec.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')end(e.error==='not-allowed'?'মাইক্রোফোনের অনুমতি দিন':e.error==='network'?'ইন্টারনেট সংযোগ দরকার':'মাইক চালু করা যায়নি')};
 rec.onend=()=>{if(on)try{listen()}catch{end('মাইক বন্ধ হয়ে গেছে')}};
 rec.start();
}
function end(msg){on=false;rec?.abort();$('rcmic').classList.remove('live');say(msg||'তিলাওয়াত করতে মাইক চাপুন');sync()}
function start(k){
 if(!SR)return say('এই ব্রাউজারে ভয়েস চেনা যায় না। Chrome-এ খুলুন।');
 stop();on=true;sync();from(k);$('rcmic').classList.add('live');say('শুনছি… বন্ধ করতে মাইকে চাপুন');listen();
}
$('rcmic').onclick=()=>on?end():start(mush()&&keys().find(k=>sur&&k.startsWith(sur.id+':'))||keys()[0]);
window.addEventListener('click',e=>{
 const m=e.target.closest('[data-rc]');
 if(m&&(!on||m.dataset.rc!=='ok')){e.stopPropagation();if(on)end();const{t,heard,r}=m.rcv,L=[...new Set([...norm(t)].filter(c=>HOW[c]))];
  wd.innerHTML=`<div class="ar">${t}</div><p><b>${r==='ok'?'শব্দ মিলেছে':r==='mk'?'মাখরাজ পরীক্ষা করুন':'শব্দ মেলেনি'}</b></p><p>আপনি বলেছেন: <span class="ar">${heard?esc(heard):'(বাদ পড়েছে)'}</span></p>${r==='ok'?'':'<p>উচ্চারণের নিয়ম:</p>'+L.map(c=>`<p><span class="ar">${c}</span> ${HOW[c]}</p>`).join('')}<form method="dialog"><button class="p">বন্ধ</button></form>`;wd.showModal();return}
 // আয়াত শেষের নম্বরে চাপলে ওই আয়াত থেকে শুরু
 const n=e.target.closest('.end'),k=n&&(mush()?n.dataset.k:n.closest('.verse')&&n.closest('.box')?.id);
 if(k){e.stopPropagation();on?from(k):start(k);return}
 if(!on)return;
 const w=e.target.closest('.mw'),b=!mush()&&e.target.closest('.verse')?.closest('.box');
 if(w||b){e.stopPropagation();from(w?w.dataset.k:b.id)}
},true);
const sync=()=>{
 const show=turning||!!app.querySelector('.mpage,.verse'),bar=$('rcbar');
 bar.hidden=!show;document.body.classList.toggle('rc',show);
 const nav=[...document.querySelectorAll('.bnav,.pnav')].find(e=>e.offsetHeight);
 bar.style.bottom=(nav?nav.offsetHeight:0)+'px';
};
new MutationObserver(()=>{restore();if(turning)return sync();if(on)end();else say('তিলাওয়াত করতে মাইক চাপুন');sync()}).observe(app,{childList:true});sync();
window.rcTest=judge;
})();

;
// তাজবীদের নিয়ম: [নিয়ম, ব্যাখ্যা, উদাহরণ...], উদাহরণ = [সূরা:আয়াত, আরবি, বাংলা উচ্চারণ]
const TAJ=[
['নূন সাকিন ও তানবীন',[
['ইযহার','ء ه ع ح غ خ এলে গুন্নাহ ছাড়া নূন স্পষ্ট পড়তে হয়।',['106:4','مِنْ خَوْفٍ','মিন খাওফ'],['112:4','كُفُوًا أَحَدٌ','কুফুওয়ান আহাদ']],
['ইদগাম বা-গুন্নাহ','ي ن م و এলে পরের হরফে মিলিয়ে গুন্নাহসহ পড়তে হয় (দুই আলাদা শব্দে)।',['111:5','مِن مَّسَدٍ','মিম্মাসাদ'],['99:7','خَيْرًا يَرَهُ','খাইরাঁই ইয়ারাহ']],
['ইদগাম বিলা-গুন্নাহ','ل ر এলে গুন্নাহ ছাড়া মিলিয়ে পড়তে হয়।',['112:4','يَكُن لَّهُ','ইয়াকুল্লাহূ'],['104:1','وَيْلٌ لِّكُلِّ','ওয়াইলুল লিকুল্লি']],
['ইক্বলাব','ب এলে নূনকে মীম করে গুন্নাহসহ পড়তে হয়।',['104:4','لَيُنبَذَنَّ','লাইউম্বাযান্না'],['98:4','مِن بَعْدِ','মিম বা‘দি']],
['ইখফা','বাকি ১৫টি হরফ এলে নূনকে লুকিয়ে গুন্নাহসহ পড়তে হয়।',['113:2','مِن شَرِّ','মিং শাররি'],['109:3','أَنتُمْ','আংতুম']]]],
['মীম সাকিন',[
['ইখফা শাফাবী','মীম সাকিনের পরে ب এলে ঠোঁটে হালকা রেখে গুন্নাহ।',['105:4','تَرْمِيهِم بِحِجَارَةٍ','তারমীহিম বিহিজারাহ']],
['ইদগাম শাফাবী','মীম সাকিনের পরে م এলে মিলিয়ে গুন্নাহ।',['106:4','أَطْعَمَهُم مِّن','আত্ব‘আমাহুম মিন']],
['ইযহার শাফাবী','ب ও م ছাড়া অন্য হরফ এলে মীম স্পষ্ট।',['105:1','أَلَمْ تَرَ','আলাম তারা'],['109:6','لَكُمْ دِينُكُمْ','লাকুম দীনুকুম']]]],
['গুন্নাহ ও ক্বলক্বলা',[
['ওয়াজিব গুন্নাহ','নূন বা মীমে তাশদীদ থাকলে এক আলিফ গুন্নাহ।',['108:3','إِنَّ','ইন্না'],['102:4','ثُمَّ','ছুম্মা']],
['ক্বলক্বলা','ق ط ب ج د সাকিন হলে (বা এতে থামলে) ধাক্কা দিয়ে পড়তে হয়।',['113:1','ٱلْفَلَقِ','আল-ফালাক্ব'],['112:3','لَمْ يَلِدْ وَلَمْ يُولَدْ','লাম ইয়ালিদ ওয়া লাম ইউলাদ']]]],
['লাম ও রা',[
['লাম শামসিয়্যাহ','১৪টি শামসী হরফের আগে আল-এর লাম পড়া হয় না।',['91:1','وَٱلشَّمْسِ','ওয়াশ-শামসি']],
['লাম ক্বামারিয়্যাহ','১৪টি ক্বামারী হরফের আগে লাম স্পষ্ট পড়া হয়।',['91:2','وَٱلْقَمَرِ','ওয়াল-ক্বামারি']],
['আল্লাহ শব্দের লাম: মোটা','আগে যবর বা পেশ থাকলে মোটা।',['112:1','هُوَ ٱللَّهُ','হুওয়াল্লাহু']],
['আল্লাহ শব্দের লাম: চিকন','আগে যের থাকলে চিকন।',['1:1','بِسْمِ ٱللَّهِ','বিসমিল্লাহি']],
['রা মোটা','রা-তে যবর বা পেশ থাকলে মোটা (সাকিন হলে আগের যবর/পেশেও)।',['110:1','نَصْرُ','নাসরু'],['114:1','بِرَبِّ','বিরাব্বি']],
['রা চিকন','রা-তে যের, বা সাকিন রা-এর আগে আসল যের থাকলে সাধারণত চিকন।',['106:2','رِحْلَةَ','রিহলাতা'],['79:17','فِرْعَوْنَ','ফির‘আওনা']],
['তাফখীমের হরফ','خ ص ض غ ط ق ظ সবসময় মোটা।',['1:6','ٱلصِّرَٰطَ','আস-সিরাত্ব']]]],
['মাদ্দ',[
['মাদ্দে ত্বাবায়ী','যবরের পরে আলিফ, পেশের পরে ওয়াও, যেরের পরে ইয়া: এক আলিফ।',['1:4','مَـٰلِكِ','মা-লিকি']],
['মাদ্দে মুত্তাসিল','একই শব্দে মাদ্দের পরে হামযা: ৪-৫ হরকত।',['110:1','جَآءَ','জা—আ']],
['মাদ্দে মুনফাসিল','মাদ্দের পরে পরের শব্দের শুরুতে হামযা: ৪-৫ হরকত (এ ক্বিরাআতে ২-ও আছে)।',['108:1','إِنَّآ أَعْطَيْنَـٰكَ','ইন্না— আ‘ত্বাইনাকা']],
['মাদ্দে লাযিম','মাদ্দের পরে স্থায়ী সাকিন বা তাশদীদ: ৬ হরকত।',['1:7','ٱلضَّآلِّينَ','আদ্ব-দ্বা——ল্লীন'],['2:1','الٓمٓ','আলিফ লা—ম মী—ম']],
['মাদ্দে আরিদ লিস-সুকূন','থামার কারণে সাকিন হলে ২, ৪ বা ৬ হরকত।',['1:2','ٱلْعَـٰلَمِينَ','আল-‘আ-লামীন']],
['মাদ্দে লীন','যবরের পরে সাকিন ওয়াও/ইয়া, তারপর থামলে টানা যায়।',['106:1','قُرَيْشٍ','ক্বুরাইশ']],
['মাদ্দে বদল','হামযার পরে মাদ্দের হরফ: ২ হরকত।',['103:3','ءَامَنُوا','আ-মানূ']],
['মাদ্দে ইওয়ায','দুই যবরে থামলে এক আলিফ টেনে পড়তে হয়।',['110:2','أَفْوَاجًا','আফওয়া-জা']],
['মাদ্দে সিলাহ ছুগরা','সর্বনামের হা দুই হরকতওয়ালা হরফের মাঝে থাকলে ২ হরকত।',['110:3','إِنَّهُ كَانَ','ইন্নাহূ কা-না']],
['মাদ্দে সিলাহ কুবরা','ঐ হা-এর পরে হামযা এলে ৪-৫ হরকত।',['104:3','مَالَهُ أَخْلَدَهُ','মা-লাহূ— আখলাদাহ']]]],
['অন্যান্য ইদগাম',[
['মুতামাছিলাইন','একই হরফ পাশাপাশি, প্রথমটি সাকিন।',['27:28','ٱذْهَب بِّكِتَـٰبِى','ইযহাব বিকিতা-বী']],
['মুতাজানিসাইন','একই মাখরাজের দুই হরফ।',['109:4','عَبَدتُّمْ','‘আবাত্তুম']],
['মুতাক্বারিবাইন','কাছাকাছি মাখরাজের দুই হরফ।',['23:118','وَقُل رَّبِّ','ওয়া ক্বুর রাব্বি'],['77:20','نَخْلُقكُّم','নাখলুক্কুম']]]],
['বিশেষ নিয়ম',[
['হামযাতুল ওয়াসল','শুরু করলে পড়া হয়, আগের শব্দের সাথে মিলালে বাদ যায়।',['1:6','ٱهْدِنَا','ইহদিনা']],
['অতিরিক্ত (নীরব) হরফ','লেখা থাকে কিন্তু পড়া হয় না; সাধারণত ওপরে ছোট গোল চিহ্ন থাকে।',['2:5','أُولَـٰئِكَ','উলা—ইকা']],
['আলিফ মাক্বসূরা','নুক্তাবিহীন ইয়ার মতো দেখতে; আগে যবর থাকলে আলিফের মতো “আ” পড়া হয়।',['93:1','وَٱلضُّحَىٰ','ওয়াদ্ব-দ্বুহা']],
['সাকতা','শ্বাস না ছেড়ে অল্প থামা।',['75:27','مَنْ رَاقٍ','মান ․ রা-ক্ব']],
['ইমালা','যবরকে যেরের দিকে ঝুঁকিয়ে “এ”-এর মতো পড়া। মুসহাফে হরফের নিচের বিশেষ ডটটি ইমালার চিহ্ন।',['11:41','مَجْرَىٰهَا','মাজরে-হা']],
['ইশমাম','আওয়াজ ছাড়া ঠোঁট গোল করে পেশের ইঙ্গিত (শুনে নয়, দেখে শেখা যায়)। মুসহাফে ওপরের বিশেষ ডটটি ইশমামের চিহ্ন।',['12:11','تَأْمَنَّا','তা’মান্না']]]]
];
// আরবি নাম ও রং, TAJ-এর ক্রম অনুযায়ী। রং সূরা পাতার তাজবীদ ফন্টের সাথে মিলানো; var(--ink) = আলাদা রং নেই
const TJM=[['إِظْهَار','var(--ink)'],['إِدْغَام بِغُنَّة','#09b000'],['إِدْغَام بِلَا غُنَّة','#a5a5a5'],['إِقْلَاب','#09b000'],['إِخْفَاء','#09b000'],['إِخْفَاء شَفَوِي','#09b000'],['إِدْغَام شَفَوِي','#09b000'],['إِظْهَار شَفَوِي','var(--ink)'],['غُنَّة','#09b000'],['قَلْقَلَة','#2fadff'],['لَام شَمْسِيَّة','#a5a5a5'],['لَام قَمَرِيَّة','var(--ink)'],['تَفْخِيم اللَّام','#3f48e6'],['تَرْقِيق اللَّام','var(--ink)'],['رَاء مُفَخَّمَة','#3f48e6'],['رَاء مُرَقَّقَة','var(--ink)'],['حُرُوف التَّفْخِيم','#3f48e6'],['مَدّ طَبِيعِي','#ce9e00'],['مَدّ مُتَّصِل','#f40000'],['مَدّ مُنْفَصِل','#f40000'],['مَدّ لَازِم','#b50000'],['مَدّ عَارِض','#ff7b00'],['مَدّ لِين','#ff7b00'],['مَدّ بَدَل','var(--ink)'],['مَدّ عِوَض','var(--ink)'],['صِلَة صُغْرَى','#ce9e00'],['صِلَة كُبْرَى','#f40000'],['إِدْغَام مُتَمَاثِلَيْن','#a5a5a5'],['إِدْغَام مُتَجَانِسَيْن','#a5a5a5'],['إِدْغَام مُتَقَارِبَيْن','#a5a5a5'],['هَمْزَة الوَصْل','#a5a5a5'],['حَرْف زَائِد','#a5a5a5'],['أَلِف مَقْصُورَة','var(--ink)'],['سَكْتَة','var(--ink)'],['إِمَالَة','var(--ink)'],['إِشْمَام','var(--ink)']];
// কার পরে কী এলে কী হবে, নিয়মের নাম অনুযায়ী: [সারি [পরে যা আসে, হুকুম], নোট]
const TJC={
'ইযহার':[[['নূন সাকিন (نْ) / তানবীনের পরে: ء ه ع ح غ خ','ইযহার: স্পষ্ট, গুন্নাহ নেই']]],
'ইদগাম বা-গুন্নাহ':[[['নূন সাকিন (نْ) / তানবীনের পরে: ي ن م و','ইদগাম: মিলিয়ে, গুন্নাহসহ']],'ইদগাম হয় দুই আলাদা শব্দে। একই শব্দে হলে স্পষ্ট পড়তে হয়, যেমন دُنْيَا। লীনের হরফ و বা ي নূন সাকিনের পরে আলাদা শব্দে এলে গুন্নাহসহ ইদগাম।'],
'ইদগাম বিলা-গুন্নাহ':[[['নূন সাকিন (نْ) / তানবীনের পরে: ل ر','ইদগাম: মিলিয়ে, গুন্নাহ ছাড়া']]],
'ইক্বলাব':[[['নূন সাকিন (نْ) / তানবীনের পরে: ب','ইক্বলাব: মীম হয়ে যাবে, গুন্নাহ']]],
'ইখফা':[[['নূন সাকিন (نْ) / তানবীনের পরে: ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك','ইখফা: লুকিয়ে, গুন্নাহ']]],
'ইখফা শাফাবী':[[['মীম সাকিন (مْ) এর পরে: ب','ইখফা শাফাবী: গুন্নাহ']]],
'ইদগাম শাফাবী':[[['মীম সাকিন (مْ) এর পরে: م','ইদগাম শাফাবী: মিলিয়ে, গুন্নাহ']]],
'ইযহার শাফাবী':[[['মীম সাকিন (مْ) এর পরে: ب ও م ছাড়া বাকি সব হরফ','ইযহার শাফাবী: স্পষ্ট']],'লীনের হরফ و বা ي মীম সাকিনের পরে এলে মীম স্পষ্ট পড়তে হবে। و ও ف এর আগে বিশেষ খেয়াল রাখুন, যেন লুকিয়ে না যায়।'],
'ক্বলক্বলা':[[['ق ط ب ج د এ সাকিন বা থামা','ক্বলক্বলা']]],
'লাম শামসিয়্যাহ':[[['“আল” (ال) এর লামের পরে: ت ث د ذ ر ز س ش ص ض ط ظ ل ن','শামসী: লাম পড়া হবে না']]],
'লাম ক্বামারিয়্যাহ':[[['“আল” (ال) এর লামের পরে: ء ب ج ح خ ع غ ف ق ك م ه و ي','ক্বামারী: লাম স্পষ্ট']]],
'আল্লাহ শব্দের লাম: মোটা':[[['আল্লাহ শব্দের আগে যবর বা পেশ','লাম মোটা']]],
'আল্লাহ শব্দের লাম: চিকন':[[['আল্লাহ শব্দের আগে যের','লাম চিকন']]],
'রা মোটা':[[['রা-তে যবর বা পেশ','রা মোটা'],['সাকিন রা, আগে যবর বা পেশ','রা মোটা']],'সাকিন রা-এর আগে যের, কিন্তু একই শব্দে পরে মোটা হরফ থাকলে রা মোটা, যেমন قِرْطَاس।'],
'রা চিকন':[[['রা-তে যের','রা চিকন'],['সাকিন রা, আগে আসল যের','রা চিকন']]],
'মাদ্দে ত্বাবায়ী':[[['মাদ্দের হরফ (ا و ي) এর পরে: কিছু নেই (সাধারণ হরকত)','ত্বাবায়ী: ১ আলিফ (২ হরকত)']]],
'মাদ্দে মুত্তাসিল':[[['মাদ্দের হরফ (ا و ي) এর পরে: একই শব্দে হামযা ء','মুত্তাসিল: ৪-৫ হরকত']]],
'মাদ্দে মুনফাসিল':[[['মাদ্দের হরফ (ا و ي) এর পরে: পরের শব্দের শুরুতে হামযা ء','মুনফাসিল: ৪-৫ হরকত']]],
'মাদ্দে লাযিম':[[['মাদ্দের হরফ (ا و ي) এর পরে: তাশদীদ বা স্থায়ী সাকিন','লাযিম: ৬ হরকত']]],
'মাদ্দে আরিদ লিস-সুকূন':[[['মাদ্দের হরফ (ا و ي) এর পরে: থামার কারণে সাকিন','আরিদ: ২, ৪ বা ৬ হরকত']]],
'মাদ্দে লীন':[[['লীনের হরফ (যবরের পরে وْ বা يْ) এর পরে: থামার কারণে সাকিন হরফ','মাদ্দে লীন: ২, ৪ বা ৬ হরকত'],['না থেমে পড়ে গেলে','টানা হবে না, নরমভাবে পড়তে হবে']],'যেমন خَوْفٍ ও قُرَيْشٍ, থামলে টানা যায়।'],
'মাদ্দে বদল':[[['মাদ্দের হরফের আগে হামযা ء','বদল: ২ হরকত']]],
'মাদ্দে সিলাহ ছুগরা':[[['সর্বনামের হা (هُ / هِ): দুই পাশে হরকত','সিলাহ ছুগরা: ২ হরকত']]],
'মাদ্দে সিলাহ কুবরা':[[['সর্বনামের হা (هُ / هِ) এর পরে: হামযা ء','সিলাহ কুবরা: ৪-৫ হরকত']]],
'মুতামাছিলাইন':[[['সাকিন হরফের পরে: একই হরফ আবার','মুতামাছিলাইন ইদগাম']]],
'মুতাজানিসাইন':[[['একই মাখরাজ: ت د ط / ث ذ ظ / ب م','মুতাজানিসাইন ইদগাম']],'একই মাখরাজের সব জোড়ায় ইদগাম হয় না; কুরআনে যেখানে তাশদীদ দেওয়া আছে সেখানে হবে।'],
'মুতাক্বারিবাইন':[[['ل এর পরে ر, ق এর পরে ك','মুতাক্বারিবাইন ইদগাম']]]
};
// কার্ডের ভেতরের "কার পরে কী" অংশ
const tjAfter=n=>{const[rows=[],note]=TJC[n]||[];return rows.map(([x,h])=>`<div class="tj-row"><div>${x.replace(/: ([\u0621-\u0652 \/]+)$/,':<span class="tj-har" dir="rtl">$1</span>')}</div><strong>${h}</strong></div>`).join('')+(note?`<p class="by">${note}</p>`:'')};
const tjSkel=t=>t.replace(/ٱ/g,'ا').replace(/[^\u0621-\u063A\u0641-\u064A]/g,'');
function tajRules(){
 stop();sur=null;clearInterval(auto);
 const ex=([k,ar,bnt])=>`<div class="tj-ex" data-k="${k}" data-ar="${ar}"><div class="tj-text"><div class="ar">${ar}</div><div>${bnt}</div><small>সূরা ${bn(k.split(':')[0])}, আয়াত ${bn(k.split(':')[1])}</small></div><button class="r" aria-label="আয়াত শুনুন"><i class="fa-solid fa-play"></i></button></div>`;
 let n0=0;
 app.innerHTML=`<div class="tj-top"><button class="r" id="tjback" aria-label="ফিরে যান"><i class="fa-solid fa-arrow-left"></i></button><h2>তাজবীদ গাইড</h2></div><input id="tjs" type="search" placeholder="তাজবীদের নিয়ম খুঁজুন..." aria-label="তাজবীদের নিয়ম খুঁজুন"><p class="by">নিয়মে চাপলে ব্যাখ্যা ও উদাহরণ দেখাবে।</p><p id="st" aria-live="polite"></p>`+TAJ.flatMap(g=>g[1]).map(([n,d,...e])=>{const[a,c]=TJM[n0++];return `<details class="tj" style="--c:${c||'var(--a)'}"><summary><i class="tj-dot"></i><b>${n}</b><span dir="rtl">${a}</span><i class="fa-solid fa-chevron-down"></i></summary><p>${d}</p>${tjAfter(n)}${e.map(ex).join('')}</details>`}).join('')+'<p id="tjnone" hidden>কোনো নিয়ম পাওয়া যায়নি।</p>';
 // খোঁজা: হরকত বাদ দিয়ে মেলানো হয়
 const plain=t=>t.toLowerCase().replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآٱ]/g,'ا');
 document.getElementById('tjs').oninput=e=>{const q=plain(e.target.value.trim());let any=false;
  app.querySelectorAll('.tj').forEach(x=>{x.hidden=!plain(x.textContent).includes(q);any||=!x.hidden});document.getElementById('tjnone').hidden=any};
 document.getElementById('tjback').onclick=()=>{stop();view='read';home()};
 const cache={},verse=k=>cache[k]??=json(`${Q}/verses/by_key/${k}?words=true&word_fields=text_uthmani&fields=text_uthmani_tajweed&audio=${opt.reciter}`).then(d=>d.verse).catch(e=>{delete cache[k];throw e});
 // দেখা গেলে আয়াত এনে সূরার মতো তাজবীদের রং বসানো হয়
 const seen=new IntersectionObserver(list=>list.forEach(async x=>{
  if(!x.isIntersecting)return;seen.unobserve(x.target);
  try{const v=await verse(x.target.dataset.k),W=words(v),parts=tsplit(v),goal=tjSkel(x.target.dataset.ar);
   for(let i=0;i<W.length;i++)for(let j=i+1;j<=W.length;j++)if(tjSkel(W.slice(i,j).map(w=>w.text_uthmani).join(''))===goal){
    const el=x.target.querySelector('.ar');el.innerHTML=parts.length===W.length?parts.slice(i,j).join(' '):W.slice(i,j).map(w=>w.text_uthmani).join(' ');
    // সূরা পাতার মতো একই রঙিন তাজবীদ ফন্ট
    if(opt.font!=='Uthmani')return;
    const g=(await json(`${Q}/verses/by_key/${x.target.dataset.k}?words=true&mushaf=19&word_fields=code_v2`)).verse,gw=words(g);if(gw.length!==W.length)return;
    const out=[];for(const w of gw.slice(i,j)){const pn=w.page_number||w.v2_page||g.page_number,f=await pageFont(pn);out.push(`<span class="vg f${pn}" style="font-family:${f}">${w.code_v2}</span>`)}
    el.innerHTML=out.join(' ');return}
  }catch{}
 }));
 app.querySelectorAll('.tj-ex').forEach(el=>{seen.observe(el);const b=el.querySelector('button');b.onclick=async()=>{
  const was=b.classList.contains('on'),st=document.getElementById('st');stop();if(was)return;
  b.classList.add('on');const r=run;
  try{const u=vurl(await verse(el.dataset.k));if(r!==run)return;player.onended=()=>b.classList.remove('on');await sound(u)}
  catch{if(r===run){b.classList.remove('on');el.querySelector('small').textContent='অডিও চালানো যায়নি, ইন্টারনেট দেখুন।'}}
 }});
 scrollTo(0,0);
}
