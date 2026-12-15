/* ---------- Toasts ---------- */
/* Confirm a new quest: its name flies from the input to its card, which flashes.
   If the card is below the fold, a message offers to scroll to it. */
function flashCard(id){
  const c=document.querySelector(`.quest[data-id="${id}"]`);if(!c)return null;
  c.classList.remove("fresh");void c.offsetWidth;c.classList.add("fresh");
  if(!calmMotion()){c.querySelectorAll(".newsticker").forEach(n=>n.remove());
    const st=document.createElement("span");st.className="newsticker";st.setAttribute("aria-hidden","true");st.innerHTML=burstSVG("NEW!","#3cc5f5");
    c.appendChild(st);setTimeout(()=>st.remove(),1700);}
  return c;
}
function showAdded(id,title,from){
  SFX.play("add");
  const card=document.querySelector(`.quest[data-id="${id}"]`);if(!card)return;
  const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const to=card.getBoundingClientRect(),vh=window.innerHeight||800;
  const visible=to.top<vh-30&&to.bottom>0;
  if(!calm&&from&&from.width){
    const pill=document.createElement("div");pill.className="flypill";pill.textContent=title;
    pill.style.left=from.left+"px";pill.style.top=from.top+"px";pill.style.maxWidth=Math.min(from.width,360)+"px";
    document.body.appendChild(pill);
    const tx=(visible?to.left+14:from.left)-from.left,ty=(visible?to.top+8:vh-56)-from.top;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{pill.classList.add("go");pill.style.transform=`translate(${tx}px,${ty}px) scale(.9)`;}));
    setTimeout(()=>{pill.remove();if(visible)flashCard(id);},560);
  }else if(visible)flashCard(id);
  if(!visible&&!ui.voiceAdding)toast(`Added “${title}” to your open quests.`,"",()=>{
    const c=document.querySelector(`.quest[data-id="${id}"]`);if(!c)return;
    c.scrollIntoView({behavior:calm?"auto":"smooth",block:"center"});setTimeout(()=>flashCard(id),calm?0:450);
  },"Show");
}
/* ---------- Stage ----------
   Quests are usually finished low on the board, far below the boss, mob and rival cards, so the hits used to play
   off screen. Now finishing a quest freezes those cards (and the Hero card) as they were; once the slice lands, the
   page glides up to them and, when your Hero card isn't on screen, a small crawler cam slides in at the bottom right.
   Then the cards redraw and every hit, death and reaction plays where you can see it, before the quest report opens.
   Closing the report glides back down to where you were on the board. Never frozen for more than 8 s. */
const STAGE={on:0,y:null,to:null,hit:false};
const STAGE_FROZEN=new Set([renderBoss,renderMobAlert,renderRivalAlert]);
const staged=()=>!!STAGE.on&&Date.now()-STAGE.on<8000;
const camOn=()=>{const c=$("crawlCam");return !!(c&&c.classList.contains("in"));};
function stageOn(){STAGE.on=Date.now();if(!REP.el&&!REP.pend)REP.pend=[];}
function onScreen(el,bottom,dy){if(!el||!el.offsetParent)return false;const r=el.getBoundingClientRect(),y=r.top+(dy||0)+Math.min(r.height,160)/2;return r.width>0&&y>0&&y<bottom;}
// The strip of screen not covered by the undo bar at the top or the hotbar, tab bar and ticker at the bottom.
function viewBand(){let bottom=innerHeight;document.querySelectorAll("#hotbar,#tabbar,.ticker").forEach(e=>{const r=e.getBoundingClientRect();if(r.height&&r.top>innerHeight/2&&r.top<innerHeight)bottom=Math.min(bottom,r.top);});
  const ub=$("undoBar");return {head:ub?Math.max(0,ub.getBoundingClientRect().bottom)+8:10,bottom};}
// Glide so the first of these panels sits just under the top, if any of their art (or the panels) is off screen. Returns how far it moved.
function viewTo(panels,arts,full){
  const {head,bottom}=viewBand();panels=panels.filter(e=>e&&!e.hidden&&e.offsetParent&&e.offsetHeight>0);
  const whole=e=>{const r=e.getBoundingClientRect();return r.top>=head-4&&r.top+Math.min(r.height,300)<=bottom;}; // the card's picture and name, not just its middle
  if(!panels.length||!(arts||panels).some(e=>full?!whole(e):!onScreen(e,bottom)))return 0;
  const top=Math.max(0,Math.round(panels[0].getBoundingClientRect().top+scrollY-head));
  if(Math.abs(top-scrollY)<=20)return 0;
  if(STAGE.y==null)STAGE.y=scrollY;STAGE.to=top;const dy=scrollY-top;
  window.scrollTo({top,behavior:calmMotion()?"auto":"smooth"});return dy;
}
// The crawler cam slides in unless your Hero card will be on screen after a glide of dy (on a wide screen it scrolls back into view).
function camIn(dy,mood){
  if(REP.el||onScreen($("avatarBox"),innerHeight,dy))return false;
  camOut(true);const p=player,eq=wearing(p),{bottom}=viewBand();
  const c=document.createElement("div");c.id="crawlCam";c.className="crawlcam";c.setAttribute("aria-hidden","true");
  c.style.bottom=(innerHeight-bottom+12)+"px";
  c.innerHTML=`<div class="cc-av"><div class="print">${avatarSVG(Object.assign({},eq,{look:p.look},rcLook(p),activePet(p)?{pet:activePet(p).key,petSulk:petSulking(p)}:{},mood||myMood()))}</div><span class="camtag"><i>●</i> Crawler cam</span></div>`;
  document.body.appendChild(c);void c.offsetWidth;c.classList.add("in");
  setTimeout(()=>{if(c.isConnected)camOut();},6000);return true;
}
function stageGo(){
  if(!staged())return;
  if(!REP.el)STAGE.y=STAGE.to=null;
  const dy=REP.el?0:viewTo(["bossPanel","mobAlert","rivalAlert"].map($),["boss","mob","rv"].map(k=>document.querySelector(FX_SEL[k])).filter(Boolean));
  const cam=camIn(dy);
  beatHold(calmMotion()?(cam?150:0):dy?650:cam?380:0);
}
/* ---------- Entrances ----------
   A boss, mob or rival that shows up during a quest (or behind a victory card) used to appear behind the popups.
   Now its card stays hidden until the quest report and any victory card are closed; then the page glides up to it,
   the crawler cam slides in with your crawler squaring up, and each newcomer slams in with a stamp and its own cry,
   one after another. Then achievements show and the page glides back down. */
const ENTR={wait:new Set(),snd:{},prev:null,after:null,timer:null,going:false};
const ENTR_PANEL={boss:"bossPanel",mob:"mobAlert",rv:"rivalAlert"};
const ENTR_WORD={boss:"New boss!",mob:"Mob incoming!",rv:"Crawler incoming!"};
const showBusy=()=>!!(REP.el||staged()||document.querySelector(".victory"));
function entrWatch(){
  if(!loadedP||!playerExists)return;const p=player,b=p.boss,live=b&&!b.defeated&&!hunting(b);
  const cur={boss:live?b.name+"|"+b.tier:null,mob:(p.mobs||[]).map(m=>m.id),rv:p.rival?p.rival.id:null};
  const o=ENTR.prev;ENTR.prev=cur;
  if(o&&showBusy()&&prefs.showMode!=="quick"){
    if(cur.boss&&cur.boss!==o.boss)ENTR.wait.add("boss");
    if(cur.mob.some(id=>!o.mob.includes(id)))ENTR.wait.add("mob");
    if(cur.rv&&cur.rv!==o.rv)ENTR.wait.add("rv");
  }
  if(!cur.boss)ENTR.wait.delete("boss");if(!cur.mob.length)ENTR.wait.delete("mob");if(!cur.rv)ENTR.wait.delete("rv"); // undone or gone already
  for(const k in ENTR_PANEL){const el=$(ENTR_PANEL[k]);if(el&&!ENTR.going&&!staged())el.classList.toggle("entr-wait",ENTR.wait.has(k));}
  if(ENTR.wait.size&&!ENTR.timer)ENTR.timer=setTimeout(entrRun,400);
}
function entrDone(){ENTR.going=false;const f=ENTR.after;ENTR.after=null;if(f)f();}
function entrRun(){
  ENTR.timer=null;if(!ENTR.wait.size)return entrDone();
  if(showBusy()||SHOWQ.busy||[...document.querySelectorAll("#zoomWrap,.hbwrap,.gearwrap")].some(n=>n.offsetHeight>0)){ENTR.timer=setTimeout(entrRun,400);return;}
  const ks=["boss","mob","rv"].filter(k=>ENTR.wait.has(k));ENTR.wait.clear();ENTR.going=true;
  const els=ks.map(k=>[k,$(ENTR_PANEL[k])]);
  els.forEach(([k,e])=>{if(e){e.classList.remove("entr-wait");e.classList.add("entr-pre");}});
  const calm=calmMotion(),seen=els.filter(([k,e])=>e&&!e.hidden&&e.offsetParent&&e.offsetHeight>0);
  const dy=seen.length?viewTo(seen.map(x=>x[1])):0;
  const cam=seen.length&&camIn(dy,{pose:"ready",expr:"determined",threat:true});
  // one at a time; a card below the fold gets its own short glide first
  let i=0;const next=()=>{
    if(i>=els.length){setTimeout(()=>{camOut();entrDone();},seen.length&&!calm?500:0);return;}
    const [k,e]=els[i++];
    const slam=()=>{if(e){e.classList.remove("entr-pre");if(!calm){fxPulse(e,"entr-in",900);entrStamp(e,k);}}entrSound(k);setTimeout(next,calm?700:1000);};
    const vis=e&&!e.hidden&&e.offsetParent&&e.offsetHeight>0;
    if(i>1&&vis&&viewTo([e],null,true)&&!calm)setTimeout(slam,450);else slam();
  };
  setTimeout(next,calm?0:dy?650:cam?380:0);
}
function entrSound(k){
  if(k==="boss")return bossAppear();
  if(k==="rv"){if(!clip("crawler-appear",.9))SFX.play("hurt");return;}
  const ms=player.mobs||[],m=ENTR.snd.mob||(ms.length?mobKind(ms[ms.length-1]):null);ENTR.snd.mob=null;
  if(m&&!clip("mob-"+m,.85))SFX.play(m==="ghost"?"wail":"hurt");
}
function entrStamp(el,k){
  const r=el.getBoundingClientRect();if(!r.width)return;
  const d=document.createElement("div");d.className="entrstamp es-"+k;d.textContent=ENTR_WORD[k];d.setAttribute("aria-hidden","true");
  d.style.left=(r.left+r.width/2+scrollX)+"px";d.style.top=(r.top+Math.min(r.height,180)/2+scrollY)+"px";
  document.body.appendChild(d);setTimeout(()=>d.remove(),1300);
}
function stageEnd(hitBoss,quiet){
  if(!staged()){STAGE.on=0;return;}
  if(quiet){STAGE.on=0;render();react(hitBoss);return;} // no show: the cards just update
  // The hits land on the cards as they were (a slain mob's card is still there to burst), then the cards catch up.
  let seen=false;try{seen=fxTick(fxSnap());}catch(e){console.warn("fx",e);}
  react(hitBoss);
  // A newcomer waiting for its entrance would leave a gap, so then the cards hold until the report covers them.
  const tok=STAGE.on;if(!ENTR.wait.size)setTimeout(()=>{if(STAGE.on===tok){STAGE.on=0;render();}},calmMotion()?0:600);
  beatHold(seen||camOn()||STAGE.to!=null?1400:150);
}
function camOut(now){const c=$("crawlCam");if(!c)return;c.id="";if(now||calmMotion()){c.remove();return;}c.classList.remove("in");setTimeout(()=>c.remove(),400);}
function stageBack(){
  const y=STAGE.y,to=STAGE.to;STAGE.y=STAGE.to=null;
  if(y==null||Math.abs(scrollY-to)>60)return; // they've scrolled themselves, so leave them there
  window.scrollTo({top:y,behavior:calmMotion()?"auto":"smooth"});
}
/* ---------- Show order ----------
   One thing at a time: each beat plays its sound and shows its popup together, then waits its gap before the next.
   The queue pauses while a victory card or a close-up is open, so nothing plays behind it. */
const SHOWQ={q:[],busy:false,hold:0};
function beat(fn,gap){SHOWQ.q.push({fn,gap:gap==null?1100:gap});if(!SHOWQ.busy){SHOWQ.busy=true;setTimeout(beatNext,Math.max(0,SHOWQ.hold-Date.now()));}}
function beatHold(ms){if(SHOWQ.fast)return;SHOWQ.hold=Math.max(SHOWQ.hold,Date.now()+ms);}
function beatNext(){
  if(document.querySelector(".victory:not(.out)")||document.getElementById("zoomWrap")){setTimeout(beatNext,400);return;}
  const w=SHOWQ.hold-Date.now();if(w>0){setTimeout(beatNext,w);return;}
  const b=SHOWQ.q.shift();if(!b){SHOWQ.busy=false;SHOWQ.fast=false;repSync();if(REP.el&&REP.mini)repAuto();return;}
  try{b.fn();}catch(e){console.error("beat",e);}
  repSync();
  setTimeout(beatNext,SHOWQ.fast?80:REP.mini?Math.min(b.gap,450):b.gap);
}
/* toast() escapes plain-text kinds; toastH() is for messages built with markup whose dynamic parts are already escaped. */
const toastH=(html,kind,undo,label)=>toast(html,kind,undo,label,true);
/* ---------- Quiet start (v3.23.0) ----------
   Popups that turn up while the app is opening (or coming back after 20+ minutes away), or while you're typing a
   new quest, wait in one small pill at the top instead of covering the screen. Tap it to read them all on one sheet;
   ✕ puts them away (they're all in 🔔 history, and achievements go to 🏆 to read later). */
var HOLD={until:0,q:[],hidAt:0},HOLD_OPEN_MS=9000,HOLD_AWAY_MS=20*6e4; // var: toast() may run before this line is reached
function typingQuest(){const i=document.getElementById("q-title");return !!(i&&document.activeElement===i&&i.value.trim());}
function holdOn(){return !!HOLD&&(Date.now()<HOLD.until||typingQuest());}
function holdFor(ms){if(HOLD)HOLD.until=Math.max(HOLD.until,Date.now()+ms);}
holdFor(HOLD_OPEN_MS+6000);
// After Refresh on the update pop-up the address carries ?v=<build> (so the service worker fetched fresh); tidy it away.
try{const u=new URL(location.href);if(u.searchParams.has("v")){u.searchParams.delete("v");history.replaceState(null,"",u.pathname+(u.searchParams.toString()?"?"+u.searchParams:""));}}catch(e){} // from the first line of script: covers loading the save, then the daily tick extends it
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")HOLD.hidAt=Date.now();
  else if(HOLD.hidAt&&Date.now()-HOLD.hidAt>=HOLD_AWAY_MS)holdFor(HOLD_OPEN_MS);});
function holdPill(){
  let p=document.getElementById("holdPill");const n=HOLD.q.length;
  if(!n){if(p)p.remove();return;}
  if(!p){p=document.createElement("div");p.id="holdPill";p.className="holdpill";p.setAttribute("role","status");document.body.appendChild(p);
    p.addEventListener("click",e=>{if(e.target.closest("[data-hpx]"))holdDismiss();else openHoldSheet();});}
  const a=HOLD.q.filter(x=>x.k==="ach").length;
  p.innerHTML=`<button type="button" class="hp-open" aria-label="Show ${n} update${n===1?"":"s"}"><span aria-hidden="true">📬</span> <b class="num">${n}</b> update${n===1?"":"s"}${a?` <span class="hp-ach">🏆 ${a}</span>`:""}</button><button type="button" class="hp-x" data-hpx aria-label="Put them away">✕</button>`;
}
/* ✕: achievements go to the 🏆 later pile, everything else is already in 🔔 history. */
function holdDismiss(){
  const ids=HOLD.q.filter(x=>x.k==="ach").flatMap(x=>x.ids||[]);HOLD.q=[];holdPill();
  if(ids.length&&player){player.achLater=[...new Set((player.achLater||[]).concat(ids))].slice(-60);persist();renderAchInbox();}
}
function openHoldSheet(){
  const items=HOLD.q.slice();HOLD.q=[];holdPill();if(!items.length)return;
  const ov=document.createElement("div");ov.className="hbwrap";ov.id="holdWrap";
  ov.innerHTML=`<div class="hbdlg histdlg" role="dialog" aria-modal="true" aria-label="While you were away"><div class="hbhead"><span class="hist-ic" aria-hidden="true">📬</span><div><b>While you were away</b><span>${items.length} update${items.length===1?"":"s"}. They're also in 🔔 history.</span></div><button class="btn ghost sm" type="button" data-hx aria-label="Close">✕</button></div>
    <div class="hist-list">${items.map((e,i)=>`<div class="hist-item k-${esc(e.k||"note")}" data-hi="${i}"><div>${e.h}</div>${e.fn?`<button class="btn sm hold-act" type="button" data-hact="${i}">${esc(e.lb||"Undo")}</button>`:""}</div>`).join("")}</div>
    <div class="rep-foot">${items.some(e=>e.k==="ach")?`<button class="btn ghost sm" type="button" data-hlater>Save achievements for later</button>`:""}<button class="btn gold" type="button" data-hx>Done</button></div></div>`;
  document.body.appendChild(ov);
  const close=()=>{ov.remove();document.removeEventListener("keydown",onKey);};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{
    const act=e.target.closest("[data-hact]");
    if(act){const it=items[+act.dataset.hact];close();try{it.fn();}catch(err){console.error(err);}return;}
    if(e.target.closest("[data-hlater]")){HOLD.q=items.filter(x=>x.k==="ach");holdDismiss();close();return;}
    if(e.target===ov||e.target.closest("[data-hx]"))close();});
  const d=ov.querySelector(".rep-foot [data-hx]");if(d)d.focus({preventScroll:true});
}
function toast(html,kind,undo,label,raw){
  const body=raw||["lvl","ach","quest"].includes(kind)?html:esc(html);
  // One beat: anything a quest sets off becomes a line on that quest's card instead of a popup.
  if(RCPT&&RCPT.cap&&kind!=="ach"){histAdd(kind,body);RCPT.cap.lines.push({h:body,fn:undo||null,lb:label||""});if(RCPT.m[RCPT.cap.id])renderBoard();return null;}
  // While a quest report is open, news becomes a line in it instead of a popup that flies past.
  if(REP.el&&kind!=="ach"){repLine(body,kind,undo,label);return null;}
  // News that turns up while a quest's show is starting waits and becomes a line in its report, instead of covering the fight.
  if(REP.pend&&kind!=="ach"&&Date.now()-STAGE.on<9000){REP.pend.push([body,kind,undo,label]);return null;}
  if(kind!=="ach"&&holdOn()){histAdd(kind,body);HOLD.q.push({h:body,k:kind||"",fn:undo||null,lb:label||""});holdPill();return null;}
  if(kind!=="ach")histAdd(kind,body);
  const el=document.createElement("div");el.className="toast "+(kind||"");
  el.innerHTML=`<span>${body}</span>`;
  if(undo){const b=document.createElement("button");b.className="btn ghost";b.textContent=label||"Undo";b.onclick=()=>{undo();el.remove();};el.appendChild(b);}
  // tap anywhere on a plain popup to dismiss it
  if(kind!=="ach")el.addEventListener("click",e=>{if(!e.target.closest("button"))el.remove();});
  const box=$("toasts");box.appendChild(el);box.scrollTop=box.scrollHeight;
  if(kind!=="ach")setTimeout(()=>el.remove(),undo?10000:8000);
  return el;
}
/* ---------- Quest report ----------
   Finishing a quest opens one card that fills in a line at a time (each line arrives with its sound, as the
   beats play). It stays until the crawler closes it: "Show all" fast-forwards the rest, "Continue" closes.
   Achievements wait until it closes. The undo bar stays usable while it's open, then for 10 more seconds. */
const REP={el:null,entry:null,ach:[]};
function openReport(head,mini){
  if(REP.el){repLine(head,"head");repPend();if(REP.mini)repAuto(true);return;} // a second quest finished while the first report is still open
  const ov=document.createElement("div");ov.className="repwrap"+(mini?" mini":"");ov.id="repWrap";REP.mini=!!mini;
  ov.innerHTML=`<div class="repcard" role="dialog" aria-modal="true" aria-labelledby="repTitle">
    <button class="btn ghost sm repx" type="button" data-repx aria-label="Close">✕</button>
    <div class="label rep-kicker" id="repTitle">Quest complete</div>
    <div class="rep-lines" aria-live="polite"></div>
    <div class="rep-foot"><button class="btn gold" type="button" id="repGo">Show all</button></div></div>`;
  document.body.appendChild(ov);REP.el=ov;
  if(mini){ // the slim card: no backdrop, tap it to put it away, it tucks itself away a few seconds after the last line
    const c=ov.querySelector(".repcard");c.setAttribute("role","status");c.removeAttribute("aria-modal");
    if(innerWidth<=860)ov.style.setProperty("--mini-b",(innerHeight-viewBand().bottom+10)+"px"); // just above the hotbar
    c.addEventListener("click",e=>{if(!e.target.closest("button"))closeReport();});
  }else ov.addEventListener("click",e=>{if(e.target===ov)$("repGo").click();}); // tap outside the card: show all, then continue
  REP.entry=histAdd("report","",true);REP.entry.lines=[];
  ov.querySelector("[data-repx]").onclick=()=>closeReport();
  $("repGo").onclick=()=>{if(SHOWQ.busy&&SHOWQ.q.length)SHOWQ.fast=true;else closeReport();};
  // hold the undo countdown while the report is up
  if(!mini)undoHold();
  repLine(head,"head");repPend();repSync();
  if(!mini)setTimeout(()=>{const g=$("repGo");if(g&&REP.el)g.focus();},50);
}
function repLine(h,kind,undo,label){
  if(!REP.el)return;const box=REP.el.querySelector(".rep-lines");
  const d=document.createElement("div");d.className="rep-line k-"+(kind||"note");d.innerHTML=`<div>${h}</div>`;
  if(undo){const b=document.createElement("button");b.className="btn sm";b.type="button";b.textContent=label||"Undo";
    b.onclick=()=>{undo();if(label&&label!=="Undo")closeReport();else b.remove();};d.appendChild(b);}
  box.appendChild(d);box.scrollTop=box.scrollHeight;
  if(REP.entry){REP.entry.lines.push({k:kind||"",h});histSave();}
}
function repPend(){const q=REP.pend||[];REP.pend=null;q.forEach(a=>repLine(...a));}
function repAuto(cancel){clearTimeout(REP.auto);if(cancel||REP.hover)return;REP.auto=setTimeout(()=>{if(REP.el&&REP.mini&&!REP.hover)closeReport();},4500);}
function repSync(){const b=$("repGo");if(!b)return;const more=SHOWQ.busy&&SHOWQ.q.length>0;
  b.textContent=more?(SHOWQ.fast?"Showing…":"Show all"):"Continue";}
function closeReport(){
  const ov=REP.el;if(!ov)return;REP.el=null;REP.entry=null;REP.mini=false;REP.hover=false;clearTimeout(REP.auto);
  if(REP.pend){const q=REP.pend;REP.pend=null;q.forEach(a=>toast(a[0],a[1],a[2],a[3],true));}
  if(ov.classList.contains("mini")){ov.classList.add("out");setTimeout(()=>ov.remove(),250);}else ov.remove();
  undoGo();
  // achievements earned during the quest, one after another
  const q=REP.ach;REP.ach=[];
  const tail=()=>{q.forEach((a,i)=>setTimeout(()=>achToast(a.html,a.ids,a.snd),250+i*50));stageBack();};
  if(ENTR.wait.size||ENTR.going){ENTR.after=tail;if(!ENTR.timer&&!ENTR.going)ENTR.timer=setTimeout(entrRun,300);}else tail();
}
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#sync"))syncInfo();});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&document.activeElement&&document.activeElement.id==="sync"){e.preventDefault();syncInfo();}});
// Tapping anywhere while a quest's show is still building up skips straight to the report.
document.addEventListener("pointerdown",e=>{if(REP.el||!SHOWQ.busy||!STAGE.on||Date.now()-STAGE.on<300)return;
  if(e.target.closest&&e.target.closest("#hotbar,#tabbar,.undobar,button,a,input,textarea"))return;
  SHOWQ.fast=true;SHOWQ.hold=0;},true);
document.addEventListener("keydown",e=>{if(!REP.el||document.querySelector(".victory,#zoomWrap"))return;
  if(e.key==="Escape"){e.preventDefault();closeReport();}
  else if(e.key==="Enter"&&document.activeElement===$("repGo")){e.preventDefault();$("repGo").click();}});
/* ---------- Message history (🔔 in the header) ----------
   Every popup and every quest report, newest first, kept on this device. */
const HIST_KEY="crawl.hist.v1",HIST_MAX=60;
let HIST=(()=>{try{const v=JSON.parse(localStorage.getItem(HIST_KEY)||"null");return v&&Array.isArray(v.e)?v:{e:[],seen:0};}catch(e){return {e:[],seen:0};}})();
function histSave(){try{localStorage.setItem(HIST_KEY,JSON.stringify(HIST));}catch(e){}renderHistBtn();}
function histAdd(k,h,keep){const e={at:Date.now(),k:k||"",h:String(h||"").slice(0,4000)};HIST.e.push(e);if(HIST.e.length>HIST_MAX)HIST.e=HIST.e.slice(-HIST_MAX);histSave();return e;}
function renderHistBtn(){const b=$("histBtn");if(!b)return;const n=HIST.e.filter(e=>e.at>HIST.seen).length,a=(player&&player.achLater||[]).length;
  // phones (v3.30.0): one bell for history and the trophy pile, so its badge counts both
  const ph=(ui.vw||innerWidth)<=860,t=n+(ph?a:0);
  b.innerHTML=`🔔${t?`<span class="num">${t>99?"99+":t}</span>`:""}`;b.setAttribute("aria-label",`Message history${n?`, ${n} new`:""}${ph&&a?`, ${a} trophies to read`:""}`);}
function relTime(at){const d=Date.now()-at,m=Math.round(d/60000);if(m<1)return "just now";if(m<60)return `${m} min ago`;
  const t=new Date(at),sameDay=t.toDateString()===new Date().toDateString();
  return (sameDay?"":t.toLocaleDateString(undefined,{month:"short",day:"numeric"})+", ")+t.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});}
function openHistory(){
  const prevSeen=HIST.seen;HIST.seen=Date.now();histSave();
  const items=HIST.e.slice().reverse().filter(e=>e.k!=="report"||(e.lines&&e.lines.length));
  const row=e=>{const isNew=e.at>prevSeen;
    if(e.k==="report")return `<div class="hist-item k-report${isNew?" new":""}"><div class="hist-meta">Quest report · ${esc(relTime(e.at))}</div>${e.lines.map(l=>`<div class="rep-line k-${esc(l.k||"note")}"><div>${l.h}</div></div>`).join("")}</div>`;
    return `<div class="hist-item k-${esc(e.k||"note")}${isNew?" new":""}"><div class="hist-meta">${esc(relTime(e.at))}</div><div>${e.h}</div></div>`;};
  const ov=document.createElement("div");ov.className="hbwrap";ov.id="histWrap";
  ov.innerHTML=`<div class="hbdlg histdlg" role="dialog" aria-modal="true" aria-label="Message history"><div class="hbhead"><span class="hist-ic" aria-hidden="true">🔔</span><div><b>Message history</b><span>Everything that popped up, newest first. Kept on this device.</span></div><button class="btn ghost sm" type="button" data-hx aria-label="Close">✕</button></div>${(player&&player.achLater||[]).length?`<button class="btn gold sm hist-troph" type="button" data-hxach>🏆 ${(player.achLater||[]).length} trophies to read</button>`:""}
    <div class="hist-list">${items.length?items.map(row).join(""):`<div class="muted">Nothing yet. Finish a quest.</div>`}</div>
    ${items.length?`<div class="rep-foot"><button class="btn ghost sm" type="button" data-hclear>Clear history</button></div>`:""}</div>`;
  document.body.appendChild(ov);
  const close=()=>{ov.remove();document.removeEventListener("keydown",onKey);const b=$("histBtn");if(b)b.focus();};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{if(e.target===ov||e.target.closest("[data-hx]"))close();
    else if(e.target.closest("[data-hxach]")){close();openAchInbox();}
    else if(e.target.closest("[data-hclear]")){HIST={e:[],seen:Date.now()};histSave();close();toast("History cleared.");}
    else if(e.target.closest(".achacts button,.hist-item button"))e.preventDefault();});
  const x=ov.querySelector("[data-hx]");if(x)x.focus();
}
/* Achievement notices stay up until the crawler deals with them: "Got it" clears one, "Later" files it in the
   trophy inbox (🏆 in the header) to read when there's time. Only three stay on screen; older ones file themselves. */
/* One achievement card at a time: the next waits until this one is answered (Got it, or Later to file it). */
const ACHQ=[];
function achToast(html,ids,snd=true){
  if(quietShow()&&player&&(ids||[]).length){histAdd("ach",html);recapAch(ids);return;} // one beat: trophies wait for tomorrow's recap
  if(REP.el){REP.ach.push({html,ids,snd:true});return;} // shown (with its sound) after the quest report closes
  histAdd("ach",html);
  if(holdOn()){HOLD.q.push({h:html,k:"ach",ids:ids||[]});holdPill();return;}
  if(document.querySelector(".toast.ach")){ACHQ.push({html,ids,snd});achMore();return;}
  achShow(html,ids,snd);
}
function achShow(html,ids,snd){
  if(snd)coreSnd.ach();
  const el=toast(html,"ach");el.dataset.ach=(ids||[]).join(",");
  const acts=document.createElement("div");acts.className="achacts";
  acts.innerHTML=`<span class="achmore" aria-live="polite"></span><button class="btn ghost sm" type="button" data-later>Later</button><button class="btn gold sm" type="button" data-gotit>Got it</button>`;
  el.appendChild(acts);
  const next=()=>{el.remove();const n=ACHQ.shift();if(n)setTimeout(()=>achShow(n.html,n.ids,n.snd),250);};
  acts.querySelector("[data-gotit]").onclick=next;
  acts.querySelector("[data-later]").onclick=()=>{fileAch(el);next();};
  achMore();const g=acts.querySelector("[data-gotit]");if(g&&!REP.el)g.focus({preventScroll:true});
}
function achMore(){const m=document.querySelector(".toast.ach .achmore");if(m)m.textContent=ACHQ.length?`${ACHQ.length} more waiting`:"";}
function fileAch(el){const ids=(el.dataset.ach||"").split(",").filter(Boolean);if(!ids.length||!player)return;
  player.achLater=[...new Set((player.achLater||[]).concat(ids))].slice(-60);persist();renderAchInbox();}
function renderAchInbox(){try{renderHistBtn();}catch(e){}const b=$("achInbox");if(!b)return;const n=(player&&player.achLater||[]).length;b.hidden=!n;b.innerHTML=`🏆<span class="num">${n}</span>`;
  b.setAttribute("aria-label",`${n} achievement${n===1?"":"s"} saved to read later`);}
function openAchInbox(){
  let o=$("achWrap");if(!o){o=document.createElement("div");o.id="achWrap";o.className="gearwrap";document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o)o.remove();});}
  const list=(player.achLater||[]).map(id=>ACH.find(a=>a.id===id)).filter(Boolean);
  o.innerHTML=`<div class="geardlg inspdlg" role="dialog" aria-modal="true" aria-label="Saved achievements"><div class="gearhead"><h2>Saved achievements</h2><button class="btn ghost sm" type="button" id="achClose">Close</button></div>
    ${list.length?list.map(a=>`<div class="achsaved"><div><span class="label">${a.sec?"Secret achievement":"Achievement"}</span><b>${esc(a.n)}</b><div class="line">${esc(a.line||"")}</div>
      <div class="muted" style="font-size:14px">${esc(a.how||"")}${a.box?` · Reward: ${esc(BOXES[a.box].n)}`:a.gold?` · Reward: ${a.gold} gold`:""}</div></div>
      <button class="btn ghost sm" type="button" data-achread="${esc(a.id)}">Done</button></div>`).join("")
      +`<div class="acts" style="justify-content:flex-end"><button class="btn sm" type="button" id="achAll">Mark all read</button></div>`
      :`<p class="muted">Nothing saved. Tap "Later" on an achievement to keep it here.</p>`}</div>`;
  const done=ids=>{player.achLater=(player.achLater||[]).filter(x=>!ids.includes(x));persist();renderAchInbox();if(!player.achLater.length)o.remove();else openAchInbox();};
  $("achClose").onclick=()=>o.remove();
  o.querySelectorAll("[data-achread]").forEach(b=>b.onclick=()=>done([b.dataset.achread]));
  const all=$("achAll");if(all)all.onclick=()=>done((player.achLater||[]).slice());
}

/* ---------- Add form ---------- */
function setupForm(){
  $("effortSeg").innerHTML=EFFORT.slice(1).map((e,i)=>`<label><input type="radio" name="effort" id="eff-${i+1}" value="${i+1}" ${i===2?"checked":""}><span>${e.n}</span></label>`).join("");
  $("q-est").innerHTML=EST_OPTIONS.map(m=>`<option value="${m}" ${m===30?"selected":""}>${m<60?m+" min":(m/60)+(m===60?" hour":" hours")}</option>`).join("");
  $("q-stat").innerHTML=Object.entries(STATS).map(([k,s])=>`<option value="${k}">${s.n} · ${s.hint}</option>`).join("");
  const td0=dow(today());
  $("daysSeg").innerHTML=[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" name="rday" id="rday-${i}" value="${i}" ${i===td0?"checked":""}><span>${DOW[i]}</span></label>`).join("");
  $("rwForm").addEventListener("submit",e=>{
    e.preventDefault();
    const err=addReward($("rw-name").value,$("rw-price").value);const box=$("rwErr");
    if(err){box.textContent=err;box.hidden=false;return;}
    box.hidden=true;$("rw-name").value="";$("rw-price").value="";$("rw-name").focus();
  });
  const f=$("addForm");
  const readRec=()=>{
    const v=$("q-rep").value;
    if(v==="daily")return {type:"daily"};
    if(v==="weekdays")return {type:"days",days:[1,2,3,4,5]};
    if(v==="days")return {type:"days",days:[...f.querySelectorAll("input[name=rday]:checked")].map(i=>+i.value)};
    if(v==="every"){const n=Math.min(60,Math.max(2,parseInt($("q-every").value,10)||2));return {type:"every",n};}
    if(v==="weeks"){const n=Math.min(12,Math.max(2,parseInt($("q-weeks").value,10)||2));return {type:"weeks",n,days:[...f.querySelectorAll("input[name=rday]:checked")].map(i=>+i.value)};}
    if(v==="monthly")return monthRec($("q-mwhen").value,$("q-mdow").value,$("q-due").value||today());
    return null;
  };
  const read=()=>{const rec=readRec(),hab=!!rec&&$("q-habit").checked;
    return {title:$("q-title").value.trim(),effort:hab?1:+f.querySelector("input[name=effort]:checked").value,est:+$("q-est").value,stat:$("q-stat").value,due:$("q-due").value||null,rec,habit:hab,habitAt:hab&&$("q-habitAt").value||null};};
  const upd=()=>{
    if($("q-rep").value!=="none"&&$("q-habit").checked&&!estTouched&&!(lastGuess&&(lastGuess.estSure||lastGuess.estWord))&&$("q-est").value!=="5")$("q-est").value="5"; // habits are small: 5 minutes, unless the title named a time or a task with a known length ("floss")
    const q=read();const r=rewardFor(player,q,null);
    const v=$("q-rep").value;
    $("daysField").hidden=v!=="days"&&v!=="weeks";$("everyField").hidden=v!=="every";$("weeksField").hidden=v!=="weeks";$("monthField").hidden=v!=="monthly";$("q-mdowF").hidden=$("q-mwhen").value==="day";
    $("habitField").hidden=v==="none";$("habitAtRow").hidden=v==="none"||!$("q-habit").checked;
    {const hab=v!=="none"&&$("q-habit").checked;if(hab){const r1=f.querySelector('input[name=effort][value="1"]');if(r1&&!r1.checked)r1.checked=true;}
      f.querySelectorAll("input[name=effort]").forEach(i=>{i.disabled=hab&&i.value!=="1";});$("effortSeg").classList.toggle("habit-lock",hab);}
    $("dueLbl").textContent=v==="none"?"Due (optional)":"Starts (optional)";
    $("preview").innerHTML=q.habit?`Worth <b class="num">${r.xp*2} XP</b> the first week (×2), growing to ×4 with a 30-day chain · ${fmtH(q.est)}`:`Worth <b class="num">${r.xp} XP</b> · ${fmtH(q.est)} · ${r.gold} gold${q.rec?" each time":""}`;
    const adv=estimateAdvice(q.effort,q.stat);const hint=$("estHint");
    if(adv&&Math.abs(Math.log2(adv.r))>=.2){
      const real=Math.round(q.est*adv.r);
      const pick=EST_OPTIONS.reduce((b,m)=>Math.abs(m-real)<Math.abs(b-real)?m:b,EST_OPTIONS[0]);
      hint.innerHTML=`Your ${esc(adv.why)} usually take ${fmtX(adv.r)} your estimate, so this is more like ${fmtH(real)}.${pick!==q.est?` <button type="button" id="useEst" data-v="${pick}">Use ${fmtH(pick)}</button>`:""}`;
      hint.hidden=false;
      const b=$("useEst");if(b)b.onclick=()=>{$("q-est").value=b.dataset.v;if(window._qlEstTouched)window._qlEstTouched();upd();};
    }else hint.hidden=true;
  };
  // Each effort level suggests a typical time until you pick one yourself, so hidden options never default every quest to 30 minutes.
  const EST_FOR=[null,5,15,30,90,180];let estTouched=false,effTouched=false,statTouched=false,dueTouched=false,repTouched=false;
  const curEffort=()=>+f.querySelector("input[name=effort]:checked").value;
  $("q-est").addEventListener("change",()=>{estTouched=true;});
  $("effortSeg").addEventListener("change",()=>{effTouched=true;if(!estTouched)$("q-est").value=EST_FOR[curEffort()];});
  $("q-stat").addEventListener("change",()=>{statTouched=true;});
  $("q-due").addEventListener("change",()=>{dueTouched=true;});
  $("q-rep").addEventListener("change",()=>{repTouched=true;});
  const setEst=m=>{const sel=$("q-est");if(![...sel.options].some(o=>+o.value===m)){const o=document.createElement("option");o.value=m;o.textContent=fmtH(m);sel.appendChild(o);}sel.value=String(m);};
  let lastGuess=null;
  const autoFill=()=>{
    const raw=$("q-title").value,g=raw.trim()?guessQuest(raw):null;lastGuess=g;const line=$("autoLine");
    if(!g){if(line)line.innerHTML="";return;}
    if(!statTouched)$("q-stat").value=g.stat||(prefs.stat&&STATS[prefs.stat]?prefs.stat:"STR");
    if(!estTouched&&g.est)setEst(g.est);else if(!estTouched)$("q-est").value=EST_FOR[curEffort()];
    if(!effTouched&&g.effort){const r=f.querySelector(`input[name=effort][value="${g.effort}"]`);if(r)r.checked=true;if(!estTouched&&!g.est)$("q-est").value=EST_FOR[g.effort];}
    if(!dueTouched)$("q-due").value=g.due||"";
    if(!repTouched){if(g.rec){$("q-rep").value=g.rec.type==="daily"?"daily":g.rec.type==="every"?"every":(g.rec.days.join()==="1,2,3,4,5"?"weekdays":"days");
        if(g.rec.type==="every")$("q-every").value=g.rec.n;
        if(g.rec.type==="days")f.querySelectorAll("input[name=rday]").forEach(i=>i.checked=g.rec.days.includes(+i.value));}
      else $("q-rep").value="none";}
    if(line){const parts=[];
      parts.push(`<b>${esc(STATS[$("q-stat").value].n)}</b>${g.statSure||statTouched?"":"?"}`);
      parts.push(esc(fmtH(+$("q-est").value)));
      if($("q-due").value)parts.push(`due ${esc(fmtDue($("q-due").value))}`);
      if($("q-rep").value!=="none")parts.push(`repeats ${esc($("q-rep").selectedOptions[0].textContent.toLowerCase())}`);
      line.innerHTML=`<span class="spark">✨</span> ${parts.join(" · ")}${g.title.toLowerCase()!==raw.trim().toLowerCase()?` <span class="muted">as “${esc(g.title)}”</span>`:""}${!g.statSure&&!statTouched&&prefs.ai===true?` <span class="muted">(Claude will double-check)</span>`:""}`;}
  };
  $("q-title").addEventListener("input",()=>{autoFill();renderIdeas();});
  $("q-title").addEventListener("focus",()=>{if(!ideaAsked){ideaAsked=true;loadIdeas(false);}});
  window._qlEstTouched=()=>{estTouched=true;};
  document.addEventListener("click",e=>{if(ui.menu&&!e.target.closest(".qmenu,[data-menu]")){ui.menu=null;renderBoard();}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.menu){const id=ui.menu;ui.menu=null;renderBoard();const b=document.querySelector(`.quest[data-id="${id}"] [data-menu]`);if(b)b.focus();}});
  if(prefs.stat&&STATS[prefs.stat])$("q-stat").value=prefs.stat;
  const setMore=open=>{$("moreOpts").hidden=!open;$("moreBtn").setAttribute("aria-expanded",String(open));$("moreBtn").textContent=open?"Fewer options":"More options";};
  setMore(!!prefs.moreOpen);
  $("moreBtn").onclick=()=>{prefs.moreOpen=$("moreOpts").hidden;savePrefs();setMore(prefs.moreOpen);addCompact();};
  f.addEventListener("input",upd);f.addEventListener("change",upd);upd();
  /* The new-quest box shows just the text field and Add until you tap into it or start typing; the effort buttons,
     idea and options open then. It also stays open while there's text or "More options" is open. */
  const ap=f.closest(".addpanel");
  /* Folding the box changes its height, which shifts everything under it. When you tap a quest's ✓ further down
     while the box still has focus, that shift used to happen between your finger going down and coming up, so the
     tap landed on something else and didn't count. Now the fold waits until the tap is finished, and the page
     scrolls by the same amount so nothing below moves. */
  // A tap runs pointerdown → pointerup → (focus moves) → click; the fold waits for the click, or 450 ms if none comes.
  let tapAt=0,foldWait=null,foldT=null;
  const runFold=()=>{clearTimeout(foldT);foldT=null;if(foldWait){const f2=foldWait;foldWait=null;setTimeout(f2,0);}};
  document.addEventListener("pointerdown",()=>{tapAt=Date.now();},true);
  document.addEventListener("click",()=>{tapAt=0;runFold();},true);
  const addCompact=()=>{if(!ap)return;const busy=!!$("q-title").value.trim()||!$("moreOpts").hidden||ap.contains(document.activeElement);
    if(ap.classList.contains("tight")===!busy)return;
    if(!busy&&tapAt&&Date.now()-tapAt<1500){foldWait=addCompact;clearTimeout(foldT);foldT=setTimeout(()=>{tapAt=0;runFold();},450);return;} // mid-tap: fold after the click lands
    const r0=ap.getBoundingClientRect(),h0=r0.height;ap.classList.toggle("tight",!busy);
    const dh=ap.getBoundingClientRect().height-h0;if(dh&&r0.bottom<innerHeight/2)window.scrollBy(0,dh); // keep what's below in place
  };
  f.addEventListener("input",addCompact);f.addEventListener("focusin",addCompact);
  f.addEventListener("focusout",()=>setTimeout(addCompact,0));f.addEventListener("submit",()=>setTimeout(addCompact,0));
  addCompact();
  f.addEventListener("submit",e=>{
    e.preventDefault();autoFill();const q=read();if(!q.title)return;
    const g=lastGuess;if(g&&g.title)q.title=g.title;
    const aiFields=[];if(g){if(!statTouched&&!g.statSure)aiFields.push("stat");if(!estTouched&&!g.estSure){aiFields.push("est");if(!effTouched)aiFields.push("effort");}}
    const box=$("addErr");
    if(q.rec&&q.rec.type==="days"&&!q.rec.days.length){box.textContent="Pick at least one day for this quest to repeat on.";box.hidden=false;return;}
    const from=$("q-title").getBoundingClientRect();
    const err=addQuest(q);
    if(err){box.textContent=err;box.hidden=false;return;}
    showAdded(ui.lastAdded,q.title,from);
    if(statTouched){prefs.stat=q.stat;savePrefs();}
    if(statTouched||estTouched){learnQuest(q.title,{stat:statTouched?q.stat:null,est:estTouched?q.est:0});persist();}
    aiSort(ui.lastAdded,q.habit?aiFields.filter(x=>x!=="effort"):aiFields);
    box.hidden=true;$("q-title").value="";$("q-due").value="";$("q-rep").value="none";$("q-routine").checked=true;$("q-habitAt").value="";
    estTouched=effTouched=statTouched=dueTouched=repTouched=false;lastGuess=null;$("autoLine").innerHTML="";ideaIdx++;setTimeout(renderIdeas,600);
    const r3=f.querySelector('input[name=effort][value="3"]');if(r3)r3.checked=true;$("q-est").value=EST_FOR[3];upd();$("q-title").focus();
  });
  window._qlUpd=upd;
  initVoice();
}
