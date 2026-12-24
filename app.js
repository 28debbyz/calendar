import { firebaseConfig } from './firebase-config.js';
import { connect } from './data.js';
import { ICONS } from './icons.js';

/* Times are wall-clock times in the calendar's own zone, held as ms "as if UTC",
   so nothing here depends on the viewer's zone or on daylight-saving jumps. */
const $=i=>document.getElementById(i),D=864e5,MIN=6e4,H=()=>innerWidth<640?52:56;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const parse=s=>Date.parse((s.length===10?s+'T00:00':s)+':00Z'),iso=t=>new Date(t).toISOString().slice(0,16),key=t=>iso(t).slice(0,10),day=t=>Math.floor(t/D)*D,dow=t=>new Date(t).getUTCDay();
const loc=/^en/.test(navigator.language)?navigator.language:'en';
const F=o=>{const f=new Intl.DateTimeFormat(loc,{timeZone:'UTC',...o});return t=>f.format(t)};
const fW=F({weekday:'short'}),fWL=F({weekday:'long'}),fMY=F({month:'long',year:'numeric'}),fMD=F({month:'short',day:'numeric'}),fD=F({weekday:'short',month:'short',day:'numeric'}),fDL=F({weekday:'long',month:'long',day:'numeric'}),fT0=F({hour:'numeric',minute:'2-digit'}),fN=t=>new Date(t).getUTCDate();
const fT=t=>fT0(t).replace(/:00(?=\s?[ap])/i,'');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('cal.'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('cal.'+k,JSON.stringify(v))}catch{}};

const DEF={name:'Shared calendar',tz:'',weekStart:0,cats:['General','Meetings','Performances','Activities','Holidays'],color:'#0b6b74',catColors:['#1f5fd0','#19764a','#8a3a9c','#8f5600','#b8305f']};
let set={...DEF},evs=new Map,canEdit=false,view='',cur=0,code='',query='',db=null,ready=false,live=false,trouble='',drag=null,auth=null,who=null,role='',people=[],hidden=new Set(load('hidden',[])),fresh=new Map,dlg=null,scrollY=null;
const VIEWS=['day','week','month','list','display'];

function now(){
  const o={};let f;const opt={year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'};
  try{f=new Intl.DateTimeFormat('en-US',{timeZone:set.tz||undefined,...opt})}catch{f=new Intl.DateTimeFormat('en-US',opt)}
  for(const p of f.formatToParts(new Date))o[p.type]=+p.value;
  return Date.UTC(o.year,o.month-1,o.day,o.hour,o.minute,o.second);
}
const weekOf=t=>day(t)-((dow(t)-set.weekStart+7)%7)*D;
const RE=/^\d{4}-\d\d-\d\dT\d\d:\d\d$/,REP=['none','day','weekday','week','month','year'];
// one emoji, nothing else
const isIcon=s=>typeof s==='string'&&s.length>0&&s.length<=24&&[...new Intl.Segmenter().segment(s)].length===1&&/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(s);
function norm(id,d){
  if(!d||!RE.test(d.start)||isNaN(parse(d.start)))return null;
  const kind=d.kind==='reminder'?'reminder':'event',end=RE.test(d.end)&&parse(d.end)>=parse(d.start)?d.end:d.start;
  const days=a=>Array.isArray(a)?a.filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)):[];
  return{id,kind,title:String(d.title||'Untitled'),start:d.start,end:kind==='reminder'?d.start:end,allDay:kind==='event'&&d.allDay===true,cat:[0,1,2,3,4].includes(d.cat)?d.cat:0,icon:isIcon(d.icon)?d.icon:'',place:String(d.place||''),notes:String(d.notes||''),repeat:REP.includes(d.repeat)?d.repeat:'none',until:/^\d{4}-\d\d-\d\d$/.test(d.until)?d.until:'',ex:days(d.ex),done:days(d.done),alert:Number.isInteger(d.alert)?d.alert:-1};
}
const named=e=>(e.icon?`<span class="ic" aria-hidden="true">${esc(e.icon)}</span> `:'')+esc(e.title);
const bare=({id,...d})=>d;

/* ---------- colors ---------- */
const SWATCH={Teal:'#0b6b74',Blue:'#1f5fd0',Navy:'#1b2a55',Purple:'#7a2f8f',Pink:'#c2185b',Red:'#cf2217',Orange:'#e8772e',Yellow:'#f2c230',Green:'#1f7a3d',Charcoal:'#2b2b2b'};
const hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d,rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=h=>rgb(h).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)},textOn=h=>ratio(h,'#ffffff')>=4.5?'#ffffff':'#161616';
const toward=(h,to,on)=>{const a=rgb(h),b=rgb(to);let c=h;for(let k=0;k<=20&&ratio(c=('#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k/20).toString(16).padStart(2,'0')).join('')),on)<4.6;k++);return c};
function paint(color=code?set.color:hex(load('color',''),DEF.color),cats=set.catColors){
  const s=document.documentElement.style,on=textOn(color),put=(k,v)=>s.setProperty('--'+k,v);
  put('theme',color);put('on',on);put('veil',on==='#161616'?'#ffffff66':lum(color)<.03?'#ffffff2e':'#0000002e');put('ml',toward(color,'#000000','#ffffff'));put('md',toward(color,'#ffffff','#171717'));
  cats.forEach((c,i)=>{put('c'+i,c);put('t'+i,textOn(c))});document.querySelector('meta[name=theme-color]').content=color;
}
/* a row of ready-made colors plus the browser's own picker */
function picker(id,value,change){
  const box=$(id+'-sw');box.querySelectorAll('button,label').forEach(n=>n.remove());
  box.insertAdjacentHTML('beforeend',Object.entries(SWATCH).map(([n,c])=>`<button type="button" data-c="${c}" style="--s:${c}" aria-label="${n}" title="${n}"></button>`).join('')+`<label><input type="color" id="${id}-color">Any color</label>`);
  const inp=$(id+'-color'),show=v=>{inp.value=v;box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===v))};show(value);
  inp.oninput=()=>{show(inp.value);change()};box.onclick=e=>{const b=e.target.closest('button');if(b){show(b.dataset.c);change()}};
}

/* every occurrence of ev that touches [a,b) */
function occ(ev,a,b){
  const s=parse(ev.start),len=ev.allDay?day(parse(ev.end))+D-day(s):parse(ev.end)-s,out=[],stop=ev.until?parse(ev.until)+D:Infinity;
  const add=t=>{if(t<b&&t<stop&&(t+len>a||t>=a)&&!ev.ex.includes(key(t)))out.push({ev,s:t,e:t+len,k:ev.id+'|'+key(t),done:ev.done.includes(key(t))})};
  if(ev.repeat==='none')add(s);
  else if(ev.repeat==='month'||ev.repeat==='year'){
    const d=new Date(s),st=ev.repeat==='year'?12:1;
    for(let i=0;i<4000;i+=st){const y=d.getUTCFullYear(),m=d.getUTCMonth()+i;if(Date.UTC(y,m,1)>=b)break;const t=Date.UTC(y,m,d.getUTCDate())+s%D;if(new Date(t).getUTCDate()===d.getUTCDate())add(t)}
  }else{
    const st=ev.repeat==='week'?7*D:D;
    for(let t=s+Math.max(0,Math.floor((a-len-s)/st))*st;t<b&&t<stop;t+=st)if(ev.repeat!=='weekday'||dow(t)%6)add(t);
  }
  return out;
}
const span=(a,b,all)=>[...evs.values()].filter(e=>all||!hidden.has(e.cat)).flatMap(e=>occ(e,a,b)).sort((x,y)=>(y.ev.allDay-x.ev.allDay)||x.s-y.s||y.e-x.e||x.ev.title.localeCompare(y.ev.title));
const long=o=>o.ev.allDay||o.e-o.s>=D;
const when=o=>o.ev.allDay?(o.e-o.s>D?`${fMD(o.s)} – ${fMD(o.e-D)}`:'All day'):o.ev.kind==='reminder'||o.e===o.s?fT(o.s):day(o.s)===day(o.e-1)?`${fT(o.s)} – ${fT(o.e)}`:`${fD(o.s)}, ${fT(o.s)} – ${fD(o.e)}, ${fT(o.e)}`;
const cls=o=>`c${o.ev.cat}${o.ev.kind==='reminder'?' rem':''}${o.done?' done':''}`;
const evb=(o,style,inner,extra='')=>`<button class="ev ${cls(o)} ${extra}${Math.max(o.e,o.s+1)<=now()?' past':''}" data-k="${esc(o.k)}" style="${style}" aria-label="${esc(`${o.ev.title}, ${fDL(o.s)}, ${when(o)}`)}">${inner}</button>`;

/* ---------- views ---------- */
function lanes(list,a,n){ // bars across day columns
  const used=[];
  return list.map(o=>{const c=Math.max(0,Math.floor((o.s-a)/D)),z=Math.min(n-1,Math.max(c,Math.floor((Math.max(o.e,o.s+1)-1-a)/D)));let l=0;while(used[l]?.some(([x,y])=>x<=z&&y>=c))l++;(used[l]??=[]).push([c,z]);return{o,c,z,l}});
}
function gridView(n){
  const a=n===1?day(cur):weekOf(cur),b=a+n*D,t=now(),h=H(),all=span(a,b),days=Array.from({length:n},(_,i)=>a+i*D);
  const L=lanes(all.filter(long),a,n),rows=Math.max(0,...L.map(x=>x.l+1));
  const cols=days.map((d,i)=>{
    const seg=all.filter(o=>!long(o)&&o.s<d+D&&Math.max(o.e,o.s+1)>d).map(o=>({o,s:Math.max(o.s,d),e:Math.min(d+D,Math.max(o.e,o.s+25*MIN))})).sort((x,y)=>x.s-y.s||y.e-x.e);
    let group=[],end=0;const flush=()=>{const w=Math.max(0,...group.map(g=>g.c+1));group.forEach(g=>g.w=w);group=[]};
    for(const g of seg){if(g.s>=end){flush();end=0}g.c=0;while(group.some(x=>x.c===g.c&&x.e>g.s))g.c++;group.push(g);end=Math.max(end,g.e)}flush();
    return`<div class="col${d===day(t)?' now':''}" data-d="${d}">${seg.map(g=>{const px=(g.e-g.s)/36e5*h,tiny=px<42;return evb(g.o,`top:${(g.s-d)/36e5*h}px;height:${px}px;left:calc(${g.c/g.w*100}% + 1px);width:calc(${100/g.w}% - 3px)`,`<b>${named(g.o.ev)}</b><span>${esc(tiny?fT(g.o.s):when(g.o))}</span>${px>70&&g.o.ev.place?`<span>${esc(g.o.ev.place)}</span>`:''}${canEdit&&g.o.ev.kind==='event'&&g.o.e<=d+D?'<i class="grip"></i>':''}`,tiny?'tiny':'')}).join('')}${d===day(t)?`<div class="line" style="top:${(t-d)/36e5*h}px"></div>`:''}</div>`;
  }).join('');
  return`<div class="stick" style="--n:${n}"><div class="hd"><span></span>${days.map(d=>`<button data-go="${d}" class="${d===day(t)?'now':''}" aria-label="${esc(fDL(d))}">${n===1?fWL(d):fW(d)}<span class="num">${fN(d)}</span></button>`).join('')}</div>
  <div class="ad" style="grid-template-rows:repeat(${rows},26px)">${rows?`<span class="lab" style="grid-area:1/1">all day</span>`:''}${days.map((d,i)=>`<div class="cell" data-ad="${d}" style="grid-column:${i+2}"></div>`).join('')}${L.map(x=>evb(x.o,`grid-area:${x.l+1}/${x.c+2}/auto/${x.z+3}`,`<b>${named(x.o.ev)}</b>`)).join('')}</div></div>
  <div class="grid" data-n="${n}" style="--n:${n};--h:${h}px"><div class="hrs">${Array.from({length:23},(_,i)=>`<span style="top:${(i+1)*h}px">${fT((i+1)*36e5).replace(/:00/,'')}</span>`).join('')}</div>${cols}</div>`;
}
function monthView(){
  const c=new Date(cur),m=c.getUTCMonth(),first=Date.UTC(c.getUTCFullYear(),m,1),next=Date.UTC(c.getUTCFullYear(),m+1,1),a=weekOf(first),n=Math.ceil((next-a)/(7*D)),t=day(now()),small=innerWidth<=640;
  const hh=($('view').clientHeight-34)/n,max=small?Math.max(3,Math.floor((hh-34)/9)):Math.max(1,Math.floor((Math.max(hh,92)-40)/26));
  return`<div class="mh">${Array.from({length:7},(_,i)=>`<div>${fW(a+i*D)}</div>`).join('')}</div>`+Array.from({length:n},(_,w)=>{
    const wa=a+w*7*D,L=lanes(span(wa,wa+7*D),wa,7),over=Math.max(0,...L.map(x=>x.l+1))>max,lim=over?max-1:max,more=Array(7).fill(0);
    L.filter(x=>x.l>=lim).forEach(x=>{for(let i=x.c;i<=x.z;i++)more[i]++});
    return`<div class="wk" style="--l:${max}">${Array.from({length:7},(_,i)=>{const d=wa+i*D;return`<div class="cell${d===t?' now':''}" data-md="${d}" style="grid-column:${i+1}"></div><button class="d num${d<first||d>=next?' out':''}${d===t?' now':''}" data-go="${d}" style="grid-column:${i+1}" aria-label="${esc(fDL(d))}">${fN(d)}</button>`}).join('')}${L.filter(x=>x.l<lim).map(x=>evb(x.o,`grid-area:${x.l+2}/${x.c+1}/auto/${x.z+2}`,(long(x.o)?'':fT(x.o.s)+' ')+`<b>${named(x.o.ev)}</b>`)).join('')}${more.map((k,i)=>k?`<button class="more" data-more="${wa+i*D}" style="grid-area:${lim+2}/${i+1}">${k} more</button>`:'').join('')}</div>`}).join('');
}
const item=o=>`<button class="item ${cls(o)}" style="text-decoration:none" data-k="${esc(o.k)}"><i></i><span class="t">${esc(when(o))}</span><span class="w"><span class="${o.done?'done':''}">${named(o.ev)}</span>${o.ev.place?`<small>${esc(o.ev.place)}</small>`:''}</span></button>`;
function byDay(list,a){
  const g=new Map;for(const o of list){const d=Math.max(day(o.s),a);g.has(d)?g.get(d).push(o):g.set(d,[o])}
  const t=day(now());
  return[...g].sort((x,y)=>x[0]-y[0]).map(([d,l])=>`<section class="dayrow"><div class="${d===t?'now':''}"><span class="num">${fN(d)}</span><small>${fW(d)}, ${F({month:'short',...(new Date(d).getUTCFullYear()!==new Date(t).getUTCFullYear()&&{year:'numeric'})})(d)}</small></div><div>${l.map(item).join('')}</div></section>`).join('');
}
function listView(){
  const a=day(cur),h=byDay(span(a,a+30*D),a);
  return h?`<div class="list">${h}</div>`:`<div class="empty"><strong>Nothing in these 30 days</strong>${canEdit?'<p>Press New to add an event or a reminder.</p>':''}</div>`;
}
function searchView(){
  const q=query.toLowerCase(),t=day(now()),hit=[];
  for(const e of evs.values()){if(![e.title,e.place,e.notes,set.cats[e.cat]].some(x=>String(x).toLowerCase().includes(q)))continue;
    if(e.repeat==='none')hit.push(...occ(e,parse(e.start),parse(e.start)+1));else{const n=occ(e,t,t+800*D)[0]||occ(e,parse(e.start),parse(e.start)+1)[0];if(n)hit.push(n)}}
  hit.sort((x,y)=>x.s-y.s);
  return hit.length?`<div class="list">${byDay(hit,-Infinity)}</div>`:`<div class="empty"><strong>No match for “${esc(query)}”</strong><p>Search looks at titles, places, notes and calendar names.</p></div>`;
}
function wallView(){
  const t=now(),d=day(t),L=span(d,d+D,true).filter(o=>!o.done&&(o.ev.kind==='reminder'?o.s>t-30*MIN:o.e>t)),tag=o=>{const f=fresh.get(o.ev.id);return f&&f.till>Date.now()?f.word:''};
  const on=o=>o.ev.kind==='event'&&!o.ev.allDay&&o.s<=t&&o.e>t;
  $('wall').innerHTML=`<div class="leaf"><div class="wd">${fWL(d)}</div><div class="big num">${fN(d)}</div><div class="mo">${fMY(d)}</div><div class="clk num">${fT0(t)}</div><div class="nm">${esc(set.name)}${trouble?`<br>${esc(trouble)}`:''}</div><nav><button data-v="${innerWidth<760?'list':'week'}">Open calendar</button><button id="full">Full screen</button>${who?'':'<button data-auth>Sign in</button>'}</nav></div>
  <div class="sheet"><div class="tod"><h2>${L.length?'Today':ready?'Nothing more today':'Loading'}</h2><div class="rows">${L.map(o=>{const w=tag(o)||(on(o)?'Now':'');return`<div class="big-row ${cls(o)}${on(o)?' live':''}"><div class="t num">${o.ev.allDay?'All day':o.s<d?'Until '+fT(o.e):fT(o.s)}</div><div class="w"><i></i><div>${named(o.ev)}<small>${esc([!o.ev.allDay&&o.e>o.s&&o.s>=d?'Until '+(o.e>d+D?fD(o.e)+', ':'')+fT(o.e):'',o.ev.place].filter(Boolean).join(', '))}</small></div></div>${w?`<span class="tag">${w}</span>`:''}</div>`}).join('')}</div></div>
  <div class="ahead">${[1,2,3,4,5].map(i=>{const x=d+i*D,l=span(x,x+D,true).filter(o=>!o.done);return`<section><h3><span class="num">${fN(x)}</span>${fWL(x)}</h3>${l.slice(0,l.length>3?2:3).map(o=>`<p class="c${o.ev.cat}">${o.ev.allDay||o.s<x?'':`<span>${fT(o.s)}</span> `}${named(o.ev)}${tag(o)?` <b>(${tag(o).toLowerCase()})</b>`:''}</p>`).join('')}${l.length>3?`<p>${l.length-2} more</p>`:l.length?'':'<p><span>Nothing planned</span></p>'}</section>`}).join('')}</div></div>`;
  const r=$('wall').querySelector('.rows');let cut=0;
  if(getComputedStyle(r).overflowY==='hidden')while(r.scrollHeight>r.clientHeight+1&&r.children.length>1){r.lastChild.remove();cut++;r.previousElementSibling.textContent=`Today, and ${cut} more later`}
}
function side(){
  const c=new Date(cur),y=c.getUTCFullYear(),m=c.getUTCMonth(),f=Date.UTC(y,m,1),a=weekOf(f),t=day(now()),wa=view==='week'?weekOf(cur):day(cur),wz=wa+(view==='week'?7:1)*D;
  $('mini').innerHTML=`<table><caption>${fMY(f)}</caption><tr>${[0,1,2,3,4,5,6].map(i=>`<th>${F({weekday:'narrow'})(a+i*D)}</th>`).join('')}</tr>${[0,1,2,3,4,5].map(w=>`<tr>${[0,1,2,3,4,5,6].map(i=>{const d=a+(w*7+i)*D;return`<td><button data-pick="${d}" aria-label="${esc(fDL(d))}" class="${new Date(d).getUTCMonth()!==m?'out ':''}${view!=='month'&&d>=wa&&d<wz?'in ':''}${d===t?'now':''}">${fN(d)}</button></td>`}).join('')}</tr>`).join('')}</table>`;
  $('cats').innerHTML=set.cats.map((n,i)=>`<label class="row c${i}"><input type="checkbox" data-cat="${i}" ${hidden.has(i)?'':'checked'}><span>${esc(n)}</span></label>`).join('');
  const r=span(t-7*D,t+30*D,true).filter(o=>o.ev.kind==='reminder'&&(!o.done||o.s>=t)).sort((x,y)=>x.s-y.s),seen=new Set,l=r.filter(o=>o.ev.repeat==='none'||(!seen.has(o.ev.id)&&o.s>=t&&seen.add(o.ev.id))).slice(0,8);
  $('rems').innerHTML=l.length?l.map(o=>`<div class="row c${o.ev.cat}"><input type="checkbox" data-done="${esc(o.k)}" ${o.done?'checked':''} ${canEdit?'':'disabled'} aria-label="Done: ${esc(o.ev.title)}"><button data-k="${esc(o.k)}" style="text-align:start">${named(o.ev)}<small>${esc(fD(o.s)+', '+fT(o.s))}</small></button></div>`).join(''):'<p style="margin:0;color:var(--soft)">None coming up.</p>';
}
function note(){
  const n=$('note');let h='';
  if(trouble)h=`<span>${esc(trouble)}</span>`;
  else if(role==='pending')h='<span>Your account is waiting for the calendar’s owner to approve it. Until then you can look but not edit.</span>';
  else if(ready&&set.tz&&set.tz!==Intl.DateTimeFormat().resolvedOptions().timeZone)h=`<span>Times are in ${esc(set.tz.split('/').pop().replace(/_/g,' '))} time.</span>`;
  n.hidden=!h||view==='display';if(n.innerHTML!==h)n.innerHTML=h;
}
function period(){
  if(query)return'Search results';if(view==='day')return fD(cur);if(view==='month')return fMY(cur);
  const a=view==='week'?weekOf(cur):day(cur),b=a+(view==='week'?6:29)*D;return`${fMD(a)} – ${fMD(b)}, ${new Date(b).getUTCFullYear()}`;
}
function render(){
  if(!code)return home();if(drag||!view)return;$('home').hidden=true;
  const wall=view==='display';document.body.classList.toggle('walling',wall);document.body.classList.toggle('can',canEdit);
  $('top').hidden=$('mid').hidden=wall;$('wall').hidden=!wall;note();
  $('new').hidden=$('prefs').hidden=!canEdit;$('name').textContent=document.title=set.name;const wait=people.filter(p=>p.role==='pending').length;$('acct').textContent=who?'Account'+(wait?` (${wait})`:''):'Sign in';awake(wall);
  if(wall)return wallView();
  $('period').textContent=period();document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view&&!query));
  side();const v=$('view'),fk=document.activeElement?.closest?.('#view')&&document.activeElement.dataset.k,y=v.scrollTop,mode=query?'q':view;
  if(!ready){v.innerHTML=`<div class="empty"><strong>${trouble?'The calendar is not loading':'Opening the calendar'}</strong><p>${esc(trouble)}</p></div>`;return}
  v.innerHTML=query?searchView():view==='month'?monthView():view==='list'?listView():gridView(view==='day'?1:7);
  if(v.dataset.mode!==mode){v.dataset.mode=mode;v.scrollTop=/day|week/.test(mode)?(scrollY??Math.max(0,(Math.min(17,Math.max(8,new Date(now()).getUTCHours()))-1)*H())):0;scrollY=null}else v.scrollTop=y;
  if(fk)v.querySelector(`[data-k="${CSS.escape(fk)}"]`)?.focus({preventScroll:true});
}
function go(v,push=true){if(!code||!VIEWS.includes(v))return;view=v;query=$('q').value='';if(push){save('view',v);history.replaceState(null,'','#/'+code+'/'+v)}render()}
function step(n){const c=new Date(cur);cur=view==='month'?Date.UTC(c.getUTCFullYear(),c.getUTCMonth()+n,1):cur+n*D*({day:1,week:7,list:30}[view]||1);render()}
const find=k=>{const i=k.lastIndexOf('|'),e=evs.get(k.slice(0,i)),d=parse(k.slice(i+1));return e&&occ(e,d,d+D).find(o=>o.k===k)};

/* ---------- saving, with undo ---------- */
// Offline, Firebase keeps a write on this device and sends it later, so don't wait forever for the reply.
const sent=p=>Promise.race([p,new Promise(r=>setTimeout(r,navigator.onLine?8000:300))]);
let undos=[];
async function commit(ops,label,noUndo){
  if(!db)return toast('Not connected, so nothing was saved.');
  const back=ops.map(o=>({id:o.id,data:evs.has(o.id)?bare(evs.get(o.id)):null})).reverse();
  try{for(const o of ops)await sent(o.data?db.doc(`calendars/${code}/events/${o.id}`).set(o.data):db.doc(`calendars/${code}/events/${o.id}`).delete())}
  catch(e){console.error(e);toast(/permission|unauth/.test(e?.code)?'That was not saved. This account isn’t allowed to edit.':/exhausted/.test(e?.code)?'Today’s free Firebase limit is used up. It resets overnight.':'That was not saved. Check the connection and try again.');return false}
  if(!noUndo){undos.push(back);undos.length>30&&undos.shift();toast(label,'Undo',undo)}else if(label)toast(label);
  return true;
}
const undo=()=>{const b=undos.pop();if(b)commit(b,'Undone.',true)};
const newId=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function ask(h){return new Promise(r=>{$('ask-h').textContent=h;const d=$('ask');let a='';d.onclick=e=>{const b=e.target.closest('[data-a]');if(b){a=b.dataset.a;d.close();r(a)}};d.onclose=()=>r(a);d.showModal()})}
async function change(o,next,label,scope){ // next: full event data whose start/end are for this occurrence
  const ev=o.ev;if(ev.repeat==='none')return commit([{id:ev.id,data:next}],label);
  scope||=await ask(`Change “${ev.title}”?`);if(!scope){render();return false}
  if(scope==='one'){const orig=bare(ev);return commit([{id:newId(),data:{...next,repeat:'none',until:'',ex:[],done:[]}},{id:ev.id,data:{...orig,ex:[...ev.ex,key(o.s)]}}],label)}
  const shift=parse(next.start)-o.s,s=parse(ev.start)+shift,len=parse(next.end)-parse(next.start),dd=day(s)-day(parse(ev.start)),mv=a=>a.map(x=>key(parse(x)+dd));
  return commit([{id:ev.id,data:{...next,start:iso(s),end:iso(s+len),ex:mv(ev.ex),done:mv(ev.done)}}],label);
}
async function remove(o){
  let s='all';if(o.ev.repeat!=='none'){s=await ask(`Delete “${o.ev.title}”?`);if(!s)return false}
  return commit([s==='one'?{id:o.ev.id,data:{...bare(o.ev),ex:[...o.ev.ex,key(o.s)]}}:{id:o.ev.id,data:null}],`Deleted “${o.ev.title}”.`);
}
const tick=(o,on)=>commit([{id:o.ev.id,data:{...bare(o.ev),done:on?[...new Set([...o.ev.done,key(o.s)])]:o.ev.done.filter(x=>x!==key(o.s))}}],on?`Marked “${o.ev.title}” done.`:'Marked not done.');
const at=o=>({start:iso(o.s),end:iso(o.ev.allDay?o.e-D:o.e)});

/* ---------- editor ---------- */
const kind=()=>document.querySelector('[name=kind]:checked').value;
function shape(){const r=kind()==='reminder',ad=!r&&$('f-allday').checked;$('f-adrow').hidden=$('f-endrow').hidden=$('f-plw').hidden=r;$('f-stw').hidden=$('f-etw').hidden=ad;$('f-sl').textContent=r?'Date':'Starts';$('f-unw').hidden=$('f-rep').value==='none';$('f-head').textContent=(dlg?.k?'Edit ':'New ')+(r?'reminder':'event')}
/* icon picker */
function setIcon(v){const b=$('f-icon');b.dataset.v=v||'';b.textContent=v||'Icon';b.classList.toggle('has',!!v);b.setAttribute('aria-label',v?`Icon ${v}, change`:'Add an icon')}
function icons(open){$('f-icons').hidden=!open;$('f-icon').setAttribute('aria-expanded',open);if(open){$('f-iq').value='';drawIcons();$('f-iq').focus()}}
function drawIcons(){
  const raw=$('f-iq').value.trim(),q=raw.toLowerCase().split(/\s+/).filter(Boolean),all=Object.values(ICONS).flat(),cur=$('f-icon').dataset.v;
  const grid=(t,l)=>l.length?`<h3>${esc(t)}</h3><div class="ig">${l.map(([e,w])=>`<button type="button" data-i="${e}" title="${esc(w.split(' ')[0])}" aria-label="${esc(w||'Your emoji')}" aria-pressed="${e===cur}">${e}</button>`).join('')}</div>`:'';
  let h;
  if(isIcon(raw))h=grid('Your emoji',[[esc(raw),'']]);
  else if(q.length)h=grid('Matches',all.filter(([,w])=>q.every(x=>(' '+w).includes(' '+x))))||'<p>No match. Try another word, or paste any emoji here.</p>';
  else{const words=$('f-title').value.toLowerCase().split(/[^a-z]+/).filter(x=>x.length>2),fit=all.filter(([,w])=>w.split(' ').some(x=>words.some(y=>x===y||x+'s'===y||y+'s'===x))).slice(0,8);h=grid('Suggested',fit)+Object.entries(ICONS).map(([n,l])=>grid(n,l)).join('')}
  $('f-ig').innerHTML=h;$('f-ig').scrollTop=0;
}
$('f-icon').onclick=()=>icons($('f-icons').hidden);$('f-iq').oninput=drawIcons;
$('f-iq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('f-ig').querySelector('button')?.click()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();icons(false);$('f-icon').focus()}};
$('f-ig').onclick=e=>{const b=e.target.closest('[data-i]');if(b){setIcon(b.dataset.i);icons(false);$('f-icon').focus()}};
$('f-noicon').onclick=()=>{setIcon('');icons(false);$('f-icon').focus()};
const fv=()=>({kind:kind(),title:$('f-title').value,icon:$('f-icon').dataset.v||'',allDay:$('f-allday').checked,sd:$('f-sd').value,st:$('f-st').value,ed:$('f-ed').value,et:$('f-et').value,rep:$('f-rep').value,un:$('f-un').value,al:$('f-al').value,cat:+(document.querySelector('[name=cat]:checked')?.value||0),pl:$('f-pl').value,no:$('f-no').value});
function fill(v,k){
  dlg={k,span:0};document.querySelector(`[name=kind][value=${v.kind}]`).checked=true;
  $('f-cats').innerHTML='<legend hidden>Calendar</legend>'+set.cats.map((n,i)=>`<label class="c c${i}"><input type="radio" name="cat" value="${i}" ${i===v.cat?'checked':''}>${esc(n)}</label>`).join('');
  for(const[i,x]of[['title',v.title],['sd',v.sd],['st',v.st],['ed',v.ed],['et',v.et],['rep',v.rep],['un',v.un],['al',v.al],['pl',v.pl],['no',v.no]])$('f-'+i).value=x;
  setIcon(v.icon);icons(false);$('f-allday').checked=v.allDay;$('f-del').hidden=!k;$('f-err').hidden=true;shape();gap();$('edit').open||$('edit').showModal();$('f-title').focus();
}
const ts=(d,t)=>d?parse(d+'T'+(t||'00:00')):NaN,gap=()=>{dlg.span=Math.max(0,ts($('f-ed').value,$('f-et').value)-ts($('f-sd').value,$('f-st').value))||0};
function create(s,e,ad=false,kd='event'){if(!canEdit)return;fill({kind:kd,title:'',icon:'',allDay:ad,sd:key(s),st:ad?'09:00':iso(s).slice(11),ed:key(e),et:ad?'10:00':iso(e).slice(11),rep:'none',un:'',al:kd==='reminder'?'0':'10',cat:Math.min(load('cat',0)|0,DEF.cats.length-1),pl:'',no:''})}
function open(k){
  const o=find(k),e=o?.ev;if(!o)return;$('side').classList.remove('open');
  if(canEdit){const p=at(o);return fill({kind:e.kind,title:e.title,icon:e.icon,allDay:e.allDay,sd:p.start.slice(0,10),st:e.allDay?'09:00':p.start.slice(11),ed:p.end.slice(0,10),et:e.allDay?'10:00':p.end.slice(11),rep:e.repeat,un:e.until,al:[-1,0,5,10,15,30,60,1440].includes(e.alert)?String(e.alert):'-1',cat:e.cat,pl:e.place,no:e.notes},k)}
  $('info-b').innerHTML=`<h2>${named(e)}</h2><p>${esc(fDL(o.s))}\n${esc(when(o))}${e.repeat!=='none'?'\n'+esc($('f-rep').querySelector(`[value=${e.repeat}]`).textContent):''}</p>${e.place?`<p>${esc(e.place)}</p>`:''}${e.notes?`<p>${esc(e.notes)}</p>`:''}<p>${esc(set.cats[e.cat])}</p><div class="foot"><button class="btn" data-close>Close</button></div>`;$('info').showModal();
}
$('form').onsubmit=async ev=>{
  ev.preventDefault();const v=fv(),bad=m=>{$('f-err').textContent=m;$('f-err').hidden=false},r=v.kind==='reminder',ad=v.allDay&&!r;
  if(!v.title.trim()){bad('Give it a title.');return $('f-title').focus()}
  const s=ts(v.sd,ad?'':v.st),e=r?s:ts(v.ed,ad?'':v.et);
  if(isNaN(s)||isNaN(e)||(!ad&&!v.st))return bad('Fill in the dates and times.');
  if(e<s||(!r&&!ad&&e===s))return bad('The end has to come after the start.');
  if(v.rep!=='none'&&v.un&&v.un<v.sd)return bad('The repeat ends before it starts.');
  const old=dlg.k&&find(dlg.k),data={kind:v.kind,title:v.title.trim(),icon:v.icon,start:iso(s),end:iso(e),allDay:ad,cat:v.cat,place:r?'':v.pl.trim(),notes:v.no.trim(),repeat:v.rep,until:v.rep==='none'?'':v.un,ex:old?old.ev.ex:[],done:old?old.ev.done:[],alert:+v.al};
  if(dlg.k&&!old)return bad('Someone else just deleted this one. Copy anything you need, then press Cancel.');
  save('cat',v.cat);const b=ev.submitter;if(b)b.disabled=true;
  const ok=old?await change(old,data,`Saved “${data.title}”.`,old.ev.repeat!==v.rep||old.ev.until!==data.until?'all':''):await commit([{id:newId(),data}],`Added “${data.title}”.`);
  if(b)b.disabled=false;if(ok)$('edit').close();
};
$('form').oninput=e=>{const i=e.target.id;
  if((i==='f-sd'||i==='f-st')&&dlg){const s=ts($('f-sd').value,$('f-st').value);if(!isNaN(s)){const n=iso(s+dlg.span);$('f-ed').value=n.slice(0,10);$('f-et').value=n.slice(11)}}
  if(i==='f-ed'||i==='f-et')gap();if(e.target.name==='kind'&&e.target.value==='reminder'&&!dlg.k)$('f-al').value='0';shape()};
$('f-cancel').onclick=()=>$('edit').close();$('edit').onclose=()=>{if(!$('edit').open)dlg=null};
$('f-del').onclick=async()=>{const o=dlg?.k&&find(dlg.k);if(!o||await remove(o))$('edit').close()};
$('info').onclick=e=>{if(e.target.closest('[data-close]')||e.target===$('info'))$('info').close()};

/* ---------- settings ---------- */
$('prefs').onclick=()=>{
  $('s-name').value=set.name;$('s-del').hidden=role!=='owner';const z=set.tz||Intl.DateTimeFormat().resolvedOptions().timeZone,all=new Set([z,...(Intl.supportedValuesOf?.('timeZone')||[])]);
  $('s-tz').innerHTML=[...all].sort().map(x=>`<option ${x===z?'selected':''}>${esc(x)}</option>`).join('');$('s-ws').value=set.weekStart;
  $('s-cats').innerHTML=set.cats.map((n,i)=>`<div class="catrow"><label class="f">Category ${i+1}<input id="s-c${i}" maxlength="30" value="${esc(n)}"></label><input type="color" id="s-k${i}" value="${set.catColors[i]}" aria-label="Color for category ${i+1}"></div>`).join('');
  const look=()=>paint($('s-color').value,DEF.cats.map((_,i)=>$('s-k'+i).value));picker('s',set.color,look);$('s-cats').oninput=e=>e.target.type==='color'&&look();$('setup').showModal();
};
$('s-cancel').onclick=()=>$('setup').close();$('setup').onclose=()=>$('setup').open||paint();
$('sform').onsubmit=async e=>{e.preventDefault();try{await sent(db.doc('calendars/'+code).set({owner:calOwner,name:$('s-name').value.trim()||DEF.name,tz:$('s-tz').value,weekStart:+$('s-ws').value,cats:DEF.cats.map((d,i)=>$('s-c'+i).value.trim()||d),color:$('s-color').value,catColors:DEF.cats.map((_,i)=>$('s-k'+i).value)}));$('setup').close();toast('Settings saved.')}catch(x){console.error(x);toast(/permission/.test(x?.code)?'Not saved. Publish the new firestore.rules in Firebase, then try again.':'Settings were not saved. Try again.')}};

/* ---------- toasts, alerts ---------- */
let last;
function toast(text,act,fn){last?.remove();const t=document.createElement('div');t.className='toast';const p=document.createElement('p');p.textContent=text;t.append(p);if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{t.remove();fn()};t.append(b)}$('toasts').append(t);last=t;setTimeout(()=>t.remove(),act?8000:5000)}
async function notify(title,body){try{if(Notification.permission!=='granted')return;const w=await navigator.serviceWorker?.getRegistration();w?await w.showNotification(title,{body,icon:'icons/192.png'}):new Notification(title,{body})}catch{}}
let lock=null; // keeps the wall display's screen from going to sleep
async function awake(on){try{if(on&&!lock&&document.visibilityState==='visible'&&navigator.wakeLock){lock=true;lock=await navigator.wakeLock.request('screen');lock.onrelease=()=>lock=null}else if(!on&&lock?.release)await lock.release()}catch{lock=null}}
addEventListener('visibilitychange',()=>view==='display'&&awake(true));
let audio;
function chime(){try{audio??=new AudioContext;audio.resume();[660,880].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.22;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.55)})}catch{}}
function ring(o){
  const t=document.createElement('div');t.className=`toast alert c${o.ev.cat}`;t.setAttribute('role','alert');
  const mins=Math.round((o.s-now())/MIN),w=o.ev.allDay?fD(o.s):mins>=60?`${day(o.s)===day(now())?'Today':fD(o.s)}, ${fT(o.s)}`:mins>0?`In ${mins} minute${mins>1?'s':''}, ${fT(o.s)}`:`Now, ${fT(o.s)}`;
  t.innerHTML=`<p><b>${named(o.ev)}</b>${esc(w)}${o.ev.place?', '+esc(o.ev.place):''}</p>${canEdit&&o.ev.kind==='reminder'?'<button data-x="done">Mark done</button>':''}<button data-x="later">In 10 minutes</button><button data-x="">Dismiss</button>`;
  t.onclick=e=>{const b=e.target.closest('button');if(!b)return;t.remove();if(b.dataset.x==='later')setTimeout(()=>{const n=find(o.k);if(n&&!n.done)ring(n)},10*MIN);if(b.dataset.x==='done'){const n=find(o.k);n&&tick(n,true)}};
  $('toasts').append(t);if(view==='display')setTimeout(()=>t.remove(),5*MIN);
  if($('sound').checked){chime();notify((o.ev.icon?o.ev.icon+' ':'')+o.ev.title,w)}
}
let was=0,minute=-1;
function beat(){
  if(!code)return;
  const t=now(),m=Math.floor(t/MIN);if(!was||Math.abs(t-was)>12*36e5)was=t-MIN;
  if(ready){for(const o of span(was-D,t+2*D,true)){if(o.ev.alert<0||o.done)continue;const a=o.s-o.ev.alert*MIN;if(a>was&&a<=t)ring(o)}was=t}
  if(m!==minute){minute=m;render()}
}
$('sound').checked=load('sound',false);
$('sound').onchange=e=>{save('sound',e.target.checked);if(e.target.checked){chime();if('Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})}};

/* ---------- clicks and keys ---------- */
let mute=false;
document.addEventListener('click',e=>{
  if(mute){mute=false;e.stopPropagation();e.preventDefault();return}
  const g=s=>e.target.closest(s);let b;
  if(b=g('[data-v]'))return go(b.dataset.v);
  if(b=g('[data-k]'))return open(b.dataset.k);
  if(b=g('[data-pick]')){cur=+b.dataset.pick;$('side').classList.remove('open');return render()}
  if((b=g('[data-go]'))&&!(b.matches('.d')&&innerWidth<=640)){cur=+b.dataset.go;return go('day')}
  if((b=g('[data-more]'))||(innerWidth<=640&&(b=g('[data-md],.d')))){const d=+(b.dataset.more||b.dataset.md||b.dataset.go),l=span(d,d+D);
    $('info-b').innerHTML=`<h2>${esc(fDL(d))}</h2><div>${l.map(item).join('')||'<p>Nothing planned.</p>'}</div><div class="foot">${canEdit?`<button class="btn main" data-add="${d}">Add here</button>`:''}<button class="btn" data-close>Close</button></div>`;return $('info').showModal()}
  if(b=g('[data-add]')){$('info').close();return create(+b.dataset.add+9*36e5,+b.dataset.add+10*36e5)}
  if(b=g('[data-md]'))return create(+b.dataset.md+9*36e5,+b.dataset.md+10*36e5);
  if(b=g('[data-ad]'))return create(+b.dataset.ad,+b.dataset.ad,true);
  if(g('#full')){const f=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();if(f)f.catch(()=>toast('Full screen is blocked here. Install the app or use the browser’s own full screen.'));else toast('This device has no full screen mode.');return}
  if(g('[data-auth]'))return who?account():signIn();
  if($('side').classList.contains('open')&&!g('#side')&&!g('#menu'))$('side').classList.remove('open');
},true);
$('info').addEventListener('click',e=>{if(e.target.closest('[data-k]'))$('info').close()},true);
$('side').onchange=e=>{const c=e.target.dataset;if(c.cat){hidden.has(+c.cat)?hidden.delete(+c.cat):hidden.add(+c.cat);save('hidden',[...hidden]);render()}else if(c.done){const o=find(c.done);o&&tick(o,e.target.checked)}};
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',$('side').classList.toggle('open'));
$('today').onclick=()=>{cur=day(now());$('view').dataset.mode='';render()};$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
const fresh1=()=>{const t=now(),d=view==='day'||view==='week'&&weekOf(cur)!==weekOf(t)?day(cur):day(t),h=Math.min(22,new Date(t).getUTCHours()+1);create(d+h*36e5,d+(h+1)*36e5)};
$('new').onclick=fresh1;$('q').oninput=e=>{query=e.target.value.trim();render()};
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.matches?.('input,select,textarea')&&e.key!=='Escape')return;
  if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();return undo()}
  if(e.ctrlKey||e.metaKey||e.altKey||!code)return;const k=e.key.toLowerCase();
  if(k==='escape'&&view==='display'&&!document.fullscreenElement)return go('week');
  if(k==='escape'&&query){$('q').value=query='';return render()}
  if(view==='display')return;
  const v={d:'day',w:'week',m:'month',l:'list'}[k];if(v)go(v);else if(k==='t')$('today').click();else if(k==='n'&&canEdit){e.preventDefault();fresh1()}else if(k==='/'){e.preventDefault();$('q').focus()}else if(k==='arrowleft')step(-1);else if(k==='arrowright')step(1);
});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(render,80)});

/* ---------- drag: move, resize, draw a new one ---------- */
let press=null;
const V=$('view'),under=(x,y,s)=>document.elementsFromPoint(x,y).find(n=>n.matches(s));
V.addEventListener('pointerdown',e=>{
  if(!canEdit||e.button||query||view==='list')return;const b=e.target.closest('[data-k]'),c=e.target.closest('.col');if(!b&&!c)return;
  const o=b&&find(b.dataset.k);if(b&&!o)return;
  const touch=e.pointerType!=='mouse';press={id:e.pointerId,x:e.clientX,y:e.clientY,b,o,c,touch,size:!!e.target.closest('.grip')};
  if(b&&!touch)e.preventDefault(),b.focus({preventScroll:true});
  if(c){const p=mins(c,e.clientY);press.m=p;if(b)press.off=p-(o.s-+c.dataset.d)/MIN}
  if(touch)press.timer=setTimeout(()=>{if(press){begin();move(press.x,press.y)}},380);
});
const mins=(c,y)=>(y-c.getBoundingClientRect().top)/H()*60,snap=m=>Math.round(m/15)*15;
function begin(){const p=press;drag={...p};if(p.b){p.b.classList.add('lift')}
  if(p.c&&!(p.o&&long(p.o))){drag.g=document.createElement('div');drag.g.className='ghost'+(p.o?' c'+p.o.ev.cat:'')}
  else{drag.f=p.b.cloneNode(true);drag.f.id='fly';drag.f.removeAttribute('style');drag.f.classList.remove('lift');document.body.append(drag.f);drag.from=+under(p.x,p.y,'[data-md],[data-ad]')?.dataset[view==='month'?'md':'ad']}
}
function move(x,y){
  const d=drag;if(!d)return;
  if(d.g){
    const c=(d.size||!d.o)?d.c:under(x,y,'.col')||d.last||d.c;d.last=c;const base=+c.dataset.d,m=mins(c,y);let s,e;
    if(!d.o){const a=Math.floor(d.m/15)*15,z=snap(m);s=Math.min(a,z);e=Math.max(a+15,z);if(z<a)e=a+15}
    else if(d.size){s=(d.o.s-base)/MIN;e=Math.max(s+15,snap(m))}
    else{const len=(d.o.e-d.o.s)/MIN;s=Math.max(0,Math.min(1425,snap(m-d.off)));e=s+len}
    if(!d.o||d.size){s=d.size?s:Math.max(0,s);e=Math.min(1440,e)}
    d.s=base+s*MIN;d.e=base+e*MIN;
    d.g.style.cssText=`top:${Math.max(0,s)/60*H()}px;height:${Math.max(24,(Math.min(1440,e)-Math.max(0,s))/60*H())}px`;d.g.textContent=(d.o?d.o.ev.title+' ':'')+fT(d.s)+(d.e>d.s?' – '+fT(d.e):'');if(d.g.parentNode!==c)c.append(d.g);
    const r=V.getBoundingClientRect();if(y>r.bottom-36)V.scrollTop+=12;else if(y<r.top+130)V.scrollTop-=12;
  }else{
    d.f.style.cssText=`left:${x+8}px;top:${y+8}px`;const c=under(x,y,'[data-md],[data-ad]');document.querySelectorAll('.drop').forEach(n=>n.classList.remove('drop'));c?.classList.add('drop');d.to=c?+(c.dataset.md||c.dataset.ad):NaN;
  }
}
addEventListener('pointermove',e=>{
  if(!press||e.pointerId!==press.id)return;
  if(!drag){const far=Math.hypot(e.clientX-press.x,e.clientY-press.y);if(press.touch){if(far>9){clearTimeout(press.timer);press=null}return}if(far<5)return;begin()}
  move(e.clientX,e.clientY);
});
addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false});
V.addEventListener('contextmenu',e=>{if(drag||press?.touch)e.preventDefault()});
function stop(drop){
  clearTimeout(press?.timer);const d=drag,p=press;press=null;if(!d)return p;drag=null;d.g?.remove();d.f?.remove();document.querySelectorAll('.drop').forEach(n=>n.classList.remove('drop'));
  if(drop){mute=true;setTimeout(()=>mute=false,60);
    if(d.g&&!d.o)create(d.s,d.e);
    else if(d.g&&(d.s!==d.o.s||d.e!==d.o.e))change(d.o,{...bare(d.o.ev),start:iso(d.s),end:iso(d.e)},`Moved to ${fD(d.s)}, ${fT(d.s)}.`);
    else if(d.f&&d.to&&d.from&&d.to!==d.from){const x=at(d.o),k=d.to-d.from;change(d.o,{...bare(d.o.ev),start:iso(parse(x.start)+k),end:iso(parse(x.end)+k)},`Moved to ${fD(d.o.s+k)}.`)}
  }render();
}
addEventListener('pointerup',e=>{
  if(!press||e.pointerId!==press.id)return;const p=stop(true);
  if(p&&p.c&&!p.b){mute=true;setTimeout(()=>mute=false,60);const s=+p.c.dataset.d+Math.max(0,Math.min(1410,Math.floor(p.m/30)*30))*MIN;create(s,s+36e5)}
});
addEventListener('pointercancel',()=>stop(false));addEventListener('keydown',e=>{if(e.key==='Escape'&&drag)stop(false)});

/* ---------- one site, many calendars ----------
   calendars/CODE            name, time zone, categories, owner
   calendars/CODE/events     its events
   calendars/CODE/members    people who asked to edit, or may
   users/UID/calendars       the calendars an account can get back to */
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',LEN=8;
const newCode=()=>[...crypto.getRandomValues(new Uint32Array(LEN))].map(n=>ABC[n%ABC.length]).join('');
const clean=s=>String(s).toUpperCase().replace(/[^A-Z0-9]/g,''),pretty=c=>c.slice(0,4)+'-'+c.slice(4);
const link=(v='')=>location.href.split('#')[0]+'#/'+code+(v?'/'+v:'');
const must=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no({code:'unavailable'}),12000))]);
let calOwner='',calStops=[],accStops=[],mineStops=[],accKey='',slow=0,mine=[],names=new Map,after='';
const recent=()=>{const r=load('recent',[]);return Array.isArray(r)?r.filter(x=>x&&typeof x.code==='string'):[]};
const forget=c=>save('recent',recent().filter(x=>x.code!==c));

function route(){
  const m=location.hash.match(/^#\/([A-Za-z0-9]{8})(?:\/([a-z]+))?$/);
  if(!m)return leave();
  const c=m[1].toUpperCase();if(c===code)return go(m[2]||view,false);openCal(c,m[2]);
}
function enter(c,v=''){const h='#/'+c+(v?'/'+v:'');if(location.hash!==h)location.hash=h;route()}
function reset(){
  calStops.forEach(f=>f());calStops=[];clearTimeout(slow);document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast.alert').forEach(t=>t.remove());
  code='';calOwner='';evs=new Map;set={...DEF};undos=[];fresh.clear();ready=live=false;trouble='';query=$('q').value='';was=0;scrollY=null;$('view').dataset.mode='';
}
function leave(){reset();view='';paint();access();awake(false);home()}
function openCal(c,v){
  reset();code=c;set.color=hex(recent().find(x=>x.code===c)?.color,hex(load('color',''),DEF.color));paint();const saved=load('view','');view=VIEWS.includes(v)?v:VIEWS.includes(saved)&&saved!=='display'?saved:innerWidth<640?'list':'week';cur=day(now());
  slow=setTimeout(()=>{if(!live){trouble='Can’t reach the calendar yet. Still trying.';render()}},10000);
  const dead=e=>{if(code!==c)return;console.error(e);clearTimeout(slow);live=false;trouble=/permission/.test(e?.code)?'Firebase is blocking access. Publish the new firestore.rules in Firebase.':'The connection was lost. Reload to get the latest.';render()};
  access();render();
  calStops.push(db.doc('calendars/'+c).onSnapshot(q=>{
    if(code!==c)return;const d=q.data();
    if(!d){if(q.metadata.fromCache)return;forget(c);location.hash='';toast('There’s no calendar with that code. It may have been deleted.');return}
    const tz=set.tz;set={name:String(d.name||DEF.name).slice(0,60),tz:typeof d.tz==='string'?d.tz:'',weekStart:d.weekStart===1?1:0,cats:DEF.cats.map((n,i)=>String(d.cats?.[i]||n)),color:hex(d.color,DEF.color),catColors:DEF.catColors.map((c,i)=>hex(d.catColors?.[i],c))};if(!$('setup').open)paint();
    if(tz!==set.tz){cur=day(now());was=0}
    names.set(c,set.name);const r0=recent()[0];if(r0?.code!==c||r0.name!==set.name||r0.color!==set.color)save('recent',[{code:c,name:set.name,color:set.color},...recent().filter(x=>x.code!==c)].slice(0,8));
    calOwner=String(d.owner||'');access();render();
  },dead));
  calStops.push(db.collection('calendars/'+c+'/events').onSnapshot(q=>{
    if(code!==c)return;const next=new Map;for(const x of q.docs){const e=norm(x.id,x.data());if(e)next.set(x.id,e)}
    if(live)for(const[id,e]of next){const o=evs.get(id);if(!o)fresh.set(id,{word:'New',till:Date.now()+5*MIN});else if(['start','end','place','title','repeat','icon'].some(k=>o[k]!==e[k]))fresh.set(id,{word:'Changed',till:Date.now()+5*MIN})}
    evs=next;if(!q.metadata.fromCache){live=true;clearTimeout(slow);if(navigator.onLine)trouble=''}
    if(live||q.docs.length)ready=true;render();
  },dead));
}

/* ---------- home ---------- */
function home(){
  if(code)return;document.body.classList.remove('walling','can');document.title='Shared calendar';
  $('home').hidden=false;$('top').hidden=$('mid').hidden=$('wall').hidden=$('note').hidden=true;
  $('h-acct').textContent=who?'Account':'Sign in';
  const row=(c,n,x)=>`<div class="h-row"><button data-open="${esc(c)}"><b>${esc(n)}</b><span>${esc(pretty(c))}</span></button>${x?`<button data-forget="${esc(c)}" aria-label="Remove ${esc(n)} from this list">Remove</button>`:''}</div>`;
  const own=mine.filter(c=>names.get(c)),r=recent().filter(x=>!mine.includes(x.code));
  $('h-list').innerHTML=(own.length?`<section><h2>Your calendars</h2>${own.map(c=>row(c,names.get(c))).join('')}</section>`:'')+(r.length?`<section><h2>Opened on this device</h2>${r.map(x=>row(x.code,x.name,true)).join('')}</section>`:'');
}
$('home').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='h-new')signIn('new');else if(b.id==='h-join'){$('j-err').hidden=true;$('j-code').value='';$('join').showModal();$('j-code').focus()}
  else if(b.dataset.open)enter(b.dataset.open);else if(b.dataset.forget){forget(b.dataset.forget);home()}};
$('h-look').onclick=()=>{picker('l',hex(load('color',''),DEF.color),()=>paint($('l-color').value));$('look').showModal()};
$('l-cancel').onclick=()=>$('look').close();$('look').onclose=()=>$('look').open||paint();$('lform').onsubmit=()=>save('color',$('l-color').value);
$('j-code').oninput=e=>{const c=clean(e.target.value).slice(0,LEN);e.target.value=c.length>4?pretty(c):c};
$('j-cancel').onclick=()=>$('join').close();
$('jform').onsubmit=async e=>{
  e.preventDefault();const c=clean($('j-code').value),bad=t=>{$('j-err').textContent=t;$('j-err').hidden=false};
  if(c.length!==LEN)return bad('Codes have 8 letters and numbers, like ABCD-2345.');
  $('j-go').disabled=true;try{const d=await must(db.doc('calendars/'+c).get());if(d.data()){$('join').close();enter(c)}else bad('No calendar has that code. Check it with whoever sent it.')}catch(x){console.error(x);bad(/permission/.test(x?.code)?'Firebase is blocking access. Publish the new firestore.rules in Firebase.':'Can’t reach the server. Check your connection.')}$('j-go').disabled=false;
};
async function make(name){
  const c=newCode();
  await must(db.doc('calendars/'+c).set({name:name.slice(0,60),tz:Intl.DateTimeFormat().resolvedOptions().timeZone,weekStart:0,cats:DEF.cats,color:hex(load('color',''),DEF.color),catColors:DEF.catColors,owner:who.uid}));
  names.set(c,name);await must(db.doc(`users/${who.uid}/calendars/${c}`).set({added:Date.now()})).catch(console.error);
  enter(c);return c;
}
function share(first){
  $('me-b').innerHTML=`<h2>${first?'Your calendar is ready':'Share this calendar'}</h2><p>People enter this code to see the calendar. They don’t need an account, and they can’t change anything.</p><div class="code num">${esc(pretty(code))}</div><p><small>Anyone with the code can read every event and its notes.</small></p><div class="foot"><button class="btn l" data-close>Close</button><button class="btn" data-copy="${esc(link('display'))}">Copy display link</button><button class="btn" data-copy="${esc(link())}">Copy link</button><button class="btn main" data-copy="${esc(pretty(code))}">Copy code</button></div>`;
  $('me').open||$('me').showModal();
}
$('share').onclick=()=>share();$('gohome').onclick=()=>{location.hash=''};
$('s-del').onclick=async()=>{
  if(role!=='owner'||!confirm(`Delete “${set.name}” and all its events for everyone? This can’t be undone.`))return;
  const c=code,uid=who.uid;$('s-del').disabled=true;
  try{for(const id of[...evs.keys()])await must(db.doc(`calendars/${c}/events/${id}`).delete());for(const p of people)await must(db.doc(`calendars/${c}/members/${p.id}`).delete());
    calStops.forEach(f=>f());calStops=[];await must(db.doc('calendars/'+c).delete());await must(db.doc(`users/${uid}/calendars/${c}`).delete()).catch(console.error);forget(c);location.hash='';toast('Calendar deleted.')
  }catch(x){console.error(x);toast('It wasn’t fully deleted. Check your connection and try again.');if(code===c)openCal(c,view)}$('s-del').disabled=false;
};

/* ---------- accounts ---------- */
let mode='in';
function signIn(m='in'){
  mode=m;const up=m!=='in',nw=m==='new';if(m!=='in')after='';
  $('a-head').textContent=nw?'Create a calendar':up?'Create an account':'Sign in';
  $('a-sub').textContent=nw?(who?'It gets its own code to share.':'Make an account so you can come back and edit it. You’ll get a code to share.'):up?'You can then ask the calendar’s owner to let you edit.':'You only need this to edit. Anyone with the code can view.';
  $('a-namew').hidden=!nw;$('a-emailw').hidden=$('a-passw').hidden=nw&&!!who;$('a-swap').hidden=nw&&!!who;
  $('a-go').textContent=nw?'Create calendar':up?'Create account':'Sign in';$('a-swap').textContent=up?'I have an account':'Create account';$('a-pass').autocomplete=up?'new-password':'current-password';$('a-forgot').hidden=up;$('a-err').hidden=true;
  $('auth').open||$('auth').showModal();$(nw?'a-name':'a-email').focus();
}
const authErr=e=>({'auth/email-already-in-use':'That email already has an account. Press “I have an account” instead.','auth/invalid-email':'That email address doesn’t look right.','auth/weak-password':'Pick a longer password.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/network-request-failed':'Can’t reach the server. Check your connection.','unavailable':'Can’t reach the server. Check your connection.','permission-denied':'Firebase is blocking this. Publish the new firestore.rules in Firebase.','auth/operation-not-allowed':'Email sign-in is off. Turn on Email/Password in Firebase under Authentication.','auth/configuration-not-found':'Turn on Authentication in your Firebase project first.','auth/user-disabled':'This account has been turned off.'})[e?.code]||(/credential|password|user-not-found/.test(e?.code)?'Wrong email or password.':'That didn’t work. Try again.');
const aerr=t=>{$('a-err').textContent=t;$('a-err').hidden=false};
$('aform').onsubmit=async e=>{
  e.preventDefault();const name=$('a-name').value.trim(),m=$('a-email').value.trim(),p=$('a-pass').value,nw=mode==='new';
  if(nw&&!name)return aerr('Give the calendar a name.');
  if(!who||!nw){if(!m||!p)return aerr('Enter your email and password.');if(mode!=='in'&&p.length<8)return aerr('Use at least 8 characters for the password.')}
  $('a-go').disabled=true;
  try{
    if(!who||!nw){const r=await(mode==='in'?auth.signIn(m,p):auth.signUp(m,p));signedIn(r?.user||who)}
    $('a-pass').value='';
    if(nw){await make(name);$('a-name').value='';$('auth').close();share(true)}
    else if(after==='new'){after='';signIn('new')}
    else{$('auth').close();if(view==='display')go(innerWidth<640?'list':'week')}
  }catch(x){console.error(x);if(nw&&who)signIn('new');aerr(authErr(x))}
  $('a-go').disabled=false;
};
$('a-swap').onclick=()=>{if(mode==='in')signIn(after==='new'?'new':code?'up':'new');else{const n=mode==='new';signIn('in');after=n?'new':''}};
$('a-cancel').onclick=()=>$('auth').close();$('auth').onclose=()=>{if($('auth').open)return;$('a-pass').value='';after=''};
$('a-forgot').onclick=async()=>{const m=$('a-email').value.trim();if(!m)return aerr('Enter your email first.');try{await auth.reset(m);$('auth').close();toast('If that email has an account, a reset link is on its way.')}catch(x){console.error(x);aerr(authErr(x))}};

function account(){
  const own=role==='owner',say=!code?'':{owner:'You own this calendar.',admin:'You can edit this calendar.',pending:'Waiting for this calendar’s owner to approve you.',removed:'The owner has turned off editing for this account.',none:'You can view this calendar but not edit it.'}[role]||'Checking your access.';
  const word={pending:'Wants to edit',admin:'Admin',removed:'No access'},ord=['pending','admin','removed'];
  $('me-b').innerHTML=`<h2>Account</h2><p>${esc(who?.email)}${say?'\n'+say:''}</p>${role==='none'&&code?'<div><button class="btn main" data-askedit>Ask to edit</button></div>':''}${own?`<div><b>Other admins</b>${people.length?[...people].sort((a,b)=>ord.indexOf(a.role)-ord.indexOf(b.role)).map(p=>`<div class="person"><span>${esc(p.email)}<small>${word[p.role]||''}</small></span>${p.role!=='admin'?`<button class="btn main" data-role="admin" data-u="${esc(p.id)}">${p.role==='pending'?'Approve':'Allow'}</button>`:''}${p.role!=='removed'?`<button class="btn" data-role="removed" data-u="${esc(p.id)}">${p.role==='pending'?'Decline':'Remove'}</button>`:''}</div>`).join(''):'<p>Nobody else yet. To add one, send them the code. They open the calendar, sign in, and press Ask to edit under Account.</p>'}${people.some(p=>p.role==='pending')?'<p><small>Only approve people who told you they asked. Email addresses aren’t checked.</small></p>':''}</div>`:''}<div class="foot"><button class="btn l" data-out>Sign out</button><button class="btn main" data-close>Close</button></div>`;
  $('me').open||$('me').showModal();$('me').dataset.k='acct';
}
$('me').onclose=()=>{if(!$('me').open)$('me').dataset.k=''};
$('me').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('close'in d)return $('me').close();
  if(d.copy){try{await navigator.clipboard.writeText(d.copy);b.textContent='Copied'}catch{b.textContent=d.copy}return}
  if('out'in d){$('me').close();await auth.signOut();return toast('Signed out.')}
  if('askedit'in d){b.disabled=true;try{await must(db.doc(`calendars/${code}/members/${who.uid}`).set({email:who.email,role:'pending'}));db.doc(`users/${who.uid}/calendars/${code}`).set({added:Date.now()}).catch(console.error)}catch(x){console.error(x);toast('That didn’t go through. Try again.');b.disabled=false}return}
  const p=people.find(x=>x.id===d.u);if(p){b.disabled=true;try{await sent(db.doc(`calendars/${code}/members/${p.id}`).set({email:p.email,role:d.role}))}catch(x){console.error(x);toast('That didn’t save. Try again.');b.disabled=false}}
};
const showing=()=>$('me').open&&$('me').dataset.k==='acct';
function setRole(r){role=r;canEdit=r==='owner'||r==='admin';if(!canEdit&&$('edit').open)$('edit').close();render();if(showing()&&who)account()}
function access(){ // what this account may do on the calendar that is open
  const k=[code,who?.uid,calOwner].join('|');if(k===accKey)return;accKey=k;accStops.forEach(f=>f());accStops=[];people=[];setRole('');
  if(!code||!who||!calOwner)return;const base=`calendars/${code}/members`,fail=e=>{if(k!==accKey)return;console.error(e);toast('Couldn’t check your access. Reload to try again.')};
  if(calOwner===who.uid){setRole('owner');accStops.push(db.collection(base).onSnapshot(q=>{if(k!==accKey)return;people=q.docs.map(d=>({id:d.id,email:String(d.data().email||''),role:String(d.data().role||'')}));render();if(showing())account()},fail))}
  else accStops.push(db.doc(base+'/'+who.uid).onSnapshot(d=>{if(k!==accKey)return;const r=d.data()?String(d.data().role):d.metadata.fromCache?role:'none';if(r!==role)setRole(r)},fail));
}
function signedIn(u){
  if((u?.uid||'')===(who?.uid||''))return;
  mineStops.forEach(f=>f());mineStops=[];mine=[];who=u?{uid:u.uid,email:u.email}:null;access();home();if(!u)return;
  mineStops.push(db.collection(`users/${u.uid}/calendars`).onSnapshot(q=>{
    mine=q.docs.map(d=>d.id);home();
    for(const c of mine)if(!names.has(c)){names.set(c,'');db.doc('calendars/'+c).get().then(d=>{names.set(c,d.data()?String(d.data().name||DEF.name):'');home()}).catch(()=>names.delete(c))}
  },console.error));
}

/* ---------- this device ---------- */
let offer=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;$('install').hidden=false});
$('install').onclick=async()=>{await offer?.prompt();offer=null;$('install').hidden=true};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(console.error);

/* ---------- start ---------- */
function start(){
  if(!firebaseConfig.apiKey||!firebaseConfig.projectId){
    document.body.innerHTML='<main class="setup"><h1>Almost there: connect your database</h1><p>The site is up, but it has nowhere to keep events yet. Follow step 1 in README.md, then paste your Firebase values into <b>firebase-config.js</b> and reload.</p></main>';return;
  }
  ({db,auth}=connect(firebaseConfig));
  paint();route();addEventListener('hashchange',route);setInterval(beat,5000);auth.onChange(signedIn);
  addEventListener('offline',()=>{trouble='Offline. This may be out of date.';render()});addEventListener('online',()=>{trouble='';render()});
}
start();
