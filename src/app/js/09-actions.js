/* ---------- Daily overdue damage ----------
   Missed quests hurt. Each overdue quest hits for 2× its size every morning, and the hit grows 25% for each
   extra day it sits there (up to 2.5×). Damage reduction has a soft cap: the first 30% counts in full,
   the rest at half, never more than 60% in total. (BOSS_LASH / MOB_BITE switch on the harsher extras.) */
const OD_MULT=2,BOSS_LASH=false,MOB_BITE=false;
const odEsc=od=>Math.min(2.5,1+.25*Math.max(0,od-1));
const odHit=(t,od)=>EFFORT[t.effort].dmg*OD_MULT*odEsc(od);
function rawCut(p){const a=bestOwned(p,"armor");return bonusOf(a,p)+petFx(p).armor+rcFx(p,null).armor+gearFx(p).armor;}
function armorCut(p){const r=rawCut(p);return Math.min(.6,r<=.3?r:.3+(r-.3)*.5);}
const bossLash=floor=>4+2*(floor||1);
function mobBite(p,floor){if(petFx(p).ability==="gargoyle")return 0;return (p.mobs||[]).reduce((a,mb)=>a+(mb.pack?6+floor*2:3+floor),0);}
function afterLoad(){
  if(loadedP&&loadedT&&!ticked&&playerExists){
    ticked=true;holdFor(HOLD_OPEN_MS);const c=ensureBoss();dailyTick(c);setTimeout(launchFromLink,0);
    if(poisonTick()){persist();render();}
    if(manaTick())render();
    {const f=mobUpkeep();if(f.length){persist();render();setTimeout(()=>toast(f.map(esc).join("<br>")),1200);}}
    const h=new Date().getHours();
    if(ui.pendingSay){say(...ui.pendingSay);ui.pendingSay=null;}
    else if((h>=18||h<DAY_END_H)&&player.lastDoneDate!==today()&&tasks.some(t=>!t.done))say("idle",{time:new Date().toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})});
    else say("welcome");
    const died=ui.death;if(died){ui.death=null;setTimeout(()=>showDeath(died),300);}
    if(ui.pendingAch){const e=ui.pendingAch;ui.pendingAch=null;setTimeout(()=>checkAch(e),died?1200:600);}
    if(ui.shellNote){toast(ui.shellNote);ui.shellNote=null;}
    if(ui.shelterNote){toast(ui.shelterNote);ui.shelterNote=null;}
    if(ui.pendingFinale){makeFull(ui.pendingFinale,false);ui.pendingFinale=null;persist();}
    const ap=activePet();if(ap&&petSulking())setTimeout(()=>toast(`${ap.name} is sulking. Its bonuses are paused until you finish a quest.`,"bad"),900);
  }
  render();
  if(ticked)tarsFinish();
}
/* TARS (Mat's voice assistant) can mark a quest done: it sets t.tarsDone on the quest doc (and bumps _rev so this
   copy takes it). The app finishes it here with completeQuest, so XP, loot, streaks and repeats all count, the same
   as a tap. Only a visible app with the server's copy does it, so two open devices don't both finish it. */
const tarsSeen=new Set();
function tarsFinish(){
  if(document.visibilityState!=="visible"||!store||(store.isFresh&&!store.isFresh()))return;
  const due=tasks.filter(t=>t.tarsDone&&!t.done&&!tarsSeen.has(t.id));
  due.forEach((t,i)=>{tarsSeen.add(t.id);delete t.tarsDone;
    if(isResting(t)){store.saveTask(t);return;}
    setTimeout(()=>{const x=tasks.find(y=>y.id===t.id);if(!x||x.done)return;delete x.tarsDone;completeQuest(x.id,x.est,false);
      toast(`TARS marked “${esc(x.title)}” done.`);},600+i*1500);});
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&ticked)setTimeout(tarsFinish,800);});
function dailyTick(force){
  const td=today();
  const last=player.lastTick||td;
  let days=Math.min(7,daysBetween(last,td));
  if(days<=0){if(!player.lastTick){player.lastTick=td;}if(force)persist();return;}
  const cut=armorCut(player);
  const b=player.boss,fl=b?b.floor:floorOf();
  let dmg=0,heal=0,lash=0,bite=0;
  let blocked=0;const shDay=player.shelter&&player.shelter.day;
  for(let i=1;i<=days;i++){
    const day=addDays(last,i);const covered=shDay&&addDays(shDay,1)===day;
    let any=false;
    for(const t of tasks){
      if(!t.done&&t.due&&t.due<day&&!t.habit){ // habits never hurt
        const h=odHit(t,daysBetween(t.due,day))*(1-cut);any=true;
        if(covered){blocked+=h;continue;}
        dmg+=h;
        if(b&&!b.defeated&&!hunting(b)&&day>=b.week)heal+=EFFORT[t.effort].dmg*BOSS_HEAL;
      }
    }
    if(BOSS_LASH&&any&&b&&b.tier!=null&&!b.defeated&&!hunting(b)&&day>=b.week){const l=bossLash(fl)*(1-cut);if(covered)blocked+=l;else lash+=l;}
    let shield=false;try{shield=auraFx().shield;}catch(e){}
    if(MOB_BITE&&!shield)bite+=mobBite(player,fl);
  }
  lash=Math.round(lash*themeFx(player).overdue);bite=Math.round(bite);
  dmg=Math.round(dmg*themeFx(player).overdue);
  blocked=Math.round(blocked*themeFx(player).overdue);
  let rvd=0;if(player.rival){rvd=rvNight()*days;
    // A rival's first night can't be what knocks you out
    if(!player.rival.nights&&player.hp-(dmg+lash+bite)-rvd<=0)rvd=Math.max(0,player.hp-(dmg+lash+bite)-1);
    player.rival.nights=(player.rival.nights||0)+days;}
  const odOnly=dmg;dmg+=lash+bite+rvd;
  const parts=[odOnly?`overdue quests ${odOnly}`:"",lash?`${b?bossLabel(b):"the boss"} lashing out ${lash}`:"",bite?`${(player.mobs||[]).length>1?"mobs":"a mob"} biting ${bite}`:"",rvd?`${player.rival.n} ${rvd}`:""].filter(Boolean);
  const how=parts.length>1?` (${parts.join(", ")})`:"";
  if(blocked>0){pushEvent(`Sheltering blocked ${blocked} overdue damage`);ui.shelterNote=`You sheltered ${fmtDue(shDay)}, so ${blocked} overdue damage couldn't reach you this morning.`;}
  const yd=addDays(td,-1);if(tasks.filter(t=>t.done&&t.doneAt&&dayOf(t.doneAt)===yd).length===1)ui.pendingAch=(ui.pendingAch||[]).concat("onething");
  player.lastTick=td;
  if(dmg>0&&petFx(player).ability==="tortoise"&&b&&player.shellWeek!==b.week){
    const a=activePet();pushEvent(`${a.name} used Shell Up and blocked ${dmg} overdue damage`);
    ui.shellNote=`${a.name} pulled you into its shell and blocked ${dmg} overdue damage. Once per floor.`;player.shellWeek=b.week;dmg=0;
  }
  if(dmg>0&&player.ward){player.ward=false;pushEvent(`Ward blocked ${dmg} overnight damage`);ui.shellNote=`Your Ward flared overnight and blocked ${dmg} damage.`;dmg=0;}
  if(dmg>0)player.viewers=Math.max(0,(player.viewers||0)-dmg*120);
  if(heal>0){const before=b.healed;b.healed=Math.min(b.dealt,b.healed+heal);heal=b.healed-before;}
  if(dmg>0){
    player.hp-=dmg;
    if(player.hp<=0&&petFx(player).ability==="wisp"&&b&&player.windWeek!==b.week){player.hp=1;player.windWeek=b.week;const a=activePet();
      pushEvent(`${a.name} used Second Wind: ${dmg} damage overnight, but you're still standing at 1 HP`,true);ui.shellNote=`${a.name} flared up and pulled you back from a knockout. You're at 1 HP. Once per floor.`;}
    if(player.hp<=0){
      const lost=Math.floor(player.gold/5);
      player.gold-=lost;player.streak=0;player.hp=50;bump("kos");
      let robbed=null;try{robbed=rivalKO();}catch(e){console.error("rival ko",e);}
      if(robbed){const it=itemOf(robbed.item);ui.robbed=robbed;setTimeout(()=>toastH(`<b>${esc(robbed.n)}</b> ${robbed.box?`made off with your unopened <b>${esc(BOXES[robbed.box].n)}</b>`:it?`stole your <b>${esc(it.n)}</b>`:`took ${robbed.gold} more gold`} while you were down. They'll be back in a few days. Win the rematch to get it back.`,"bad"),1800);}
      pushEvent(`Knocked out overnight: −${dmg} HP${how}, dropped ${lost} gold, streak lost`,true);
      toast(`You were knocked out overnight${how}. You dropped ${lost} gold and lost your streak.`,"bad");
      ui.pendingSay=["knocked",{}];ui.pendingAch=(ui.pendingAch||[]).concat("ko");
      const od=tasks.filter(t=>isLate(t,td)).map(t=>({t,d:daysBetween(t.due,td)})).sort((a,c)=>c.d-a.d||c.t.effort-a.t.effort)[0];
      const open=tasks.filter(t=>!t.done).length;
      ui.death={name:player.name,floor:b?b.floor:floorOf(),dmg,lost,
        epitaph:od?`Slain by "${od.t.title}", ${od.d} day${od.d===1?"":"s"} overdue.`:"Slain by paperwork. The paperwork has not commented.",
        mock:[ "It was a to-do list. It didn't even have weapons.",`Survived by ${open} unfinished quest${open===1?"":"s"}.`,"The chat has already moved on.","Gone, but not forgotten. Mostly because the quest is still there."][Math.floor(Math.random()*4)]};
    }else{
      pushEvent(`Took ${dmg} damage overnight${how}${heal?`; ${bossLabel(b)} healed ${heal}`:""}`,true);
      SFX.play("hurt");
      toast(`You took ${dmg} damage overnight${how}${heal?`, and the boss healed by ${heal}`:""}.`,"bad");
    }
  }
  {const bl=qtLvl("bed");if(bl){const mx=maxHp(player),h=Math.min(mx-player.hp,Math.round(mx*.1*bl));if(h>0){player.hp+=h;const w=bl===1?"your own bed":"a bed in the Communal Hall";pushEvent(`Slept in ${w}: +${h} HP`);setTimeout(()=>toast(`You slept in ${w}. +${h} HP.`),2400);}}}
  persist();
}
function pushEvent(text,bad){player.events.unshift({text,bad:!!bad,at:Date.now()});player.events=player.events.slice(0,12);}

/* ---------- Actions ---------- */
const newId=()=>"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

function addQuest(q){
  if(q.effort===5&&tasks.filter(t=>!t.done&&t.effort===5).length>=EPIC_CAP)return `You already have ${EPIC_CAP} Raid boss quests open. Finish one, or split this into Mini-boss quests.`;
  const t={id:newId(),title:q.title,effort:q.effort,est:q.est,stat:q.stat,due:q.due||null,done:false,created:Date.now()};
  if(q.rec){
    const rec=Object.assign({},q.rec);
    const start=q.due||today();
    if(rec.type==="every"||rec.type==="weeks")rec.anchor=start;
    if(rec.type==="weeks"&&!(rec.days||[]).length)rec.days=[dow(start)];
    t.rec=rec;t.due=recFirstOnOrAfter(rec,start);t.chain=0;
    if(q.habit){t.habit=newHabit(q.habitAt);t.effort=1;bump("habitsMade");} // habits are always Trash mob size
  }
  tasks=tasks.concat(t);ui.lastAdded=t.id;
  store.saveTask(t).catch(writeFailed);
  const td=today();player.adds=player.adds&&player.adds.d===td?{d:td,n:player.adds.n+1}:{d:td,n:1};bump("added");
  persist();
  if(!ui.quiet)sayText(addQuip(t));
  render();checkAch();return null;
}
/* Undo bar: after each completion, a pill at the top of the screen offers to take it back for 10 seconds.
   It sits above pop-ups and overlays so it's always reachable. Undo restores the save from just before the
   quest, so anything else done in those seconds is rolled back too; trades and gifts close the window. */
let undoTimer=null,undoBorn=0,undoWatch=null;
/* The undo window: 10 s, paused (undoHold) only while a full quest report is open, restarted when it closes
   (undoGo). A watchdog keeps it honest: a hold with no full report open resumes, a window with no timer gets one,
   and nothing stays up longer than 90 s. The ✕ dismisses it. (It used to pause for the slim report too, and could
   sit frozen at the top while the show queue waited.) */
function clearUndo(){clearTimeout(undoTimer);undoTimer=null;clearInterval(undoWatch);undoWatch=null;document.querySelectorAll(".undobar").forEach(b=>b.remove());
  if(RCPT&&RCPT.undo){RCPT.undo=null;if(loadedT&&!ui.rcptQuiet)renderBoard();}}
const undoModal=()=>!!(REP.el&&!REP.mini);
function undoHold(){const ub=$("undoBar");if(!ub)return;clearTimeout(undoTimer);undoTimer=null;ub.classList.add("held");}
function undoGo(restart){const ub=$("undoBar");if(!ub)return;const was=ub.classList.contains("held");ub.classList.remove("held");
  if(restart||was){const t=ub.querySelector(".ub-time");if(t){t.style.animation="none";void t.offsetWidth;t.style.animation="";}clearTimeout(undoTimer);undoTimer=null;}
  if(!undoTimer)undoTimer=setTimeout(clearUndo,10000);}
function offerUndo(title,fn){
  if(ui.rcptQuiet){clearUndo();RCPT.undo={id:ui.rcptQuiet,fn};return;} // one beat: Undo sits on the quest's own card
  clearUndo();const el=document.createElement("div");el.id="undoBar";el.className="undobar";el.setAttribute("role","status");
  el.innerHTML=`<span class="ub-txt">✔ <b>${esc(String(title).slice(0,40))}</b> completed</span><button type="button" class="btn sm" id="undoBtn">Undo</button><button type="button" class="ub-x" aria-label="Dismiss">✕</button><i class="ub-time"></i>`;
  document.body.appendChild(el);undoBorn=Date.now();
  $("undoBtn").onclick=()=>{clearUndo();closeReport();document.querySelectorAll(".victory").forEach(v=>v.remove());fn();SFX.play("tick");toast("Quest restored. Everything from that completion was taken back.");};
  el.querySelector(".ub-x").onclick=e=>{e.stopPropagation();clearUndo();};
  if(undoModal())undoHold();else undoGo();
  undoWatch=setInterval(()=>{const ub=$("undoBar");if(!ub){clearUndo();return;}
    if(Date.now()-undoBorn>90000){clearUndo();return;}
    const held=ub.classList.contains("held");if(held&&!undoModal())undoGo(true);else if(!held&&!undoTimer)undoGo();},1000);
}
function rcptOpen(id,o){
  const old=RCPT.m[id];if(old)clearTimeout(old.tm);
  RCPT.m[id]=Object.assign(o,{at:Date.now(),open:false});rcptTimer(id,RCPT_MS);renderBoard();
}
function rcptTimer(id,ms){const R=RCPT.m[id];if(!R)return;clearTimeout(R.tm);
  R.tm=setTimeout(()=>{const r=RCPT.m[id];if(!r||r!==R||r.open)return;delete RCPT.m[id];if(RCPT.undo&&RCPT.undo.id===id)RCPT.undo=null;renderBoard();},ms);}
function receiptCard(t,R){
  const undo=RCPT.undo&&RCPT.undo.id===t.id,fresh=Date.now()-R.at<700,L=R.lines||[];
  const chips=[R.dmg>0?`<span class="rcp-chip rcp-dmg">${R.dmg} ${R.charge?"charge":"dmg"}</span>`:"",
    R.xp?`<span class="rcp-chip">+${R.xp} XP</span>`:"",R.gold?`<span class="rcp-chip">+${R.gold} gold</span>`:"",R.mana?`<span class="rcp-chip">+${R.mana} mana</span>`:"",
    R.chain?`<span class="rcp-chip">${R.chain}-day chain</span>`:"",R.lv?`<span class="rcp-chip rcp-lv">Level ${R.lv}</span>`:""].filter(Boolean).join("");
  const line=(l,i)=>`<div class="rcp-line"><div>${l.h}</div>${l.fn?`<button class="btn ghost sm" type="button" data-rcact="${i}">${esc(l.lb||"Open")}</button>`:""}</div>`;
  const shown=R.open?L:L.slice(0,1);
  return `<article class="quest receipt${fresh?" rcp-new":""}" data-id="${t.id}" aria-live="polite">
    <div class="rcp-top"><span class="rcp-seal" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <div class="rcp-main"><div class="rcp-title"><span class="sr">${R.late?"Overdue quest cleared":"Finished"}: </span>${esc(R.title)}</div><div class="rcp-chips num">${chips}</div></div>
      ${undo?`<button class="btn ghost sm rcp-undo" type="button" data-rcundo>Undo</button>`:""}</div>
    ${shown.length?`<div class="rcp-lines${R.open?" open":""}">${shown.map(line).join("")}</div>`:""}
    ${L.length>1?`<button class="linkbtn rcp-more" type="button" data-rcmore aria-expanded="${R.open}">${R.open?"Show less":`${L.length-1} more`}</button>`:""}
  </article>`;
}
function wireReceipt(card){
  const id=card.dataset.id,R=RCPT.m[id];if(!R)return;
  const u=card.querySelector("[data-rcundo]");
  if(u)u.onclick=()=>{const x=RCPT.undo;if(!x||x.id!==id)return;RCPT.undo=null;clearTimeout(R.tm);delete RCPT.m[id];x.fn();SFX.play("tick");};
  const m=card.querySelector("[data-rcmore]");
  if(m)m.onclick=()=>{R.open=!R.open;if(R.open)clearTimeout(R.tm);else rcptTimer(id,6000);renderBoard();};
  card.querySelectorAll("[data-rcact]").forEach(b=>b.onclick=()=>{const l=(R.lines||[])[+b.dataset.rcact];if(l&&l.fn)try{l.fn();}catch(e){console.error(e);}});
}
/* Weekly reading (v3.29.0): three cards on a canvas (last week, this week so far, what's ahead), saved or shared as
   a picture. Drawn locally; nothing is uploaded. */
function readingData(){
  const td=today(),wk=weekOf(td),prev=addDays(wk,-7),wkMs=dayStartMs(wk),prevMs=dayStartMs(prev);
  const done=tasks.filter(t=>t.done&&t.doneAt),q=a=>done.filter(t=>t.doneAt>=a.from&&t.doneAt<a.to).length;
  const pt=ptNow()||{};
  const L=levelInfo(player.xp).L,b=player.boss,open=tasks.filter(t=>!t.done).length;
  return {name:player.name||"Crawler",L,card:cardName(player,L),wk,
    past:{n:q({from:prevMs,to:wkMs}),dmg:pt.pwkDmg||0},now:{n:q({from:wkMs,to:Infinity}),dmg:pt.wkDmg||0,streak:player.streak||0},
    next:{boss:b&&b.name?b.name:"",floor:(player.floor||1),open}};
}
async function drawReading(){
  const d=readingData(),W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  try{await Promise.all(['600 40px "Cinzel"','700 40px "Cinzel"','400 30px "EB Garamond"','italic 400 30px "EB Garamond"'].map(f=>document.fonts.load(f)));}catch(e){}
  const D='"Cinzel", Georgia, serif',B='"EB Garamond", Georgia, serif',GOLD="#d4ad55",BONE="#ece2cc",MUTE="#b5a689",BLOOD="#d6455b";
  const bg=g.createRadialGradient(W/2,-100,50,W/2,200,1100);bg.addColorStop(0,"#3a2a18");bg.addColorStop(.45,"#17130f");bg.addColorStop(1,"#0a0806");g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.textAlign="center";g.fillStyle=GOLD;g.font=`700 30px ${D}`;g.fillText("THE CRAWL · A WEEKLY READING",W/2,110);
  g.fillStyle=BONE;g.font=`600 64px ${D}`;g.fillText(d.name.toUpperCase().slice(0,22),W/2,200);
  g.fillStyle=MUTE;g.font=`italic 400 34px ${B}`;g.fillText(`${d.card} · Level ${d.L} · week of ${new Date(d.wk+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"})}`,W/2,252);
  const cards=[["I","The Past",String(d.past.n),d.past.n===1?"quest last week":"quests last week",d.past.dmg?`${d.past.dmg.toLocaleString()} raid damage`:""],
    ["II","The Present",String(d.now.n),d.now.n===1?"quest this week":"quests this week",d.now.streak>1?`a ${d.now.streak}-day streak`:d.now.dmg?`${d.now.dmg.toLocaleString()} raid damage`:"the week is young"],
    ["III","The Future",String(d.next.open),d.next.open===1?"quest waiting":"quests waiting",d.next.boss?`${d.next.boss} awaits`:`Floor ${d.next.floor} lies ahead`]];
  const cw=300,ch=520,gap=30,x0=(W-(cw*3+gap*2))/2,y0=360;
  const wrap=(t,x,y,max,lh)=>{const w=t.split(" ");let line="",yy=y;for(const v of w){const tr=line?line+" "+v:v;if(g.measureText(tr).width>max&&line){g.fillText(line,x,yy);line=v;yy+=lh;}else line=tr;}if(line)g.fillText(line,x,yy);};
  cards.forEach(([num,title,big,unit,line],i)=>{const x=x0+i*(cw+gap),y=y0+(i===1?-18:0);
    g.save();g.translate(x+cw/2,y+ch/2);g.rotate((i-1)*0.035);g.translate(-cw/2,-ch/2);
    g.shadowColor="rgba(0,0,0,.6)";g.shadowBlur=30;g.shadowOffsetY=14;g.fillStyle="#1b1611";g.fillRect(0,0,cw,ch);g.shadowColor="transparent";
    g.strokeStyle=GOLD;g.lineWidth=3;g.strokeRect(10,10,cw-20,ch-20);g.lineWidth=1;g.globalAlpha=.6;g.strokeRect(20,20,cw-40,ch-40);g.globalAlpha=1;
    g.fillStyle=GOLD;g.font=`700 34px ${D}`;g.fillText(num,cw/2,70);
    g.beginPath();g.arc(cw/2,190,62,0,Math.PI*2);g.strokeStyle=GOLD;g.lineWidth=2;g.stroke();
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2,r1=70,r2=k%2?84:98;g.beginPath();g.moveTo(cw/2+Math.cos(a)*r1,190+Math.sin(a)*r1);g.lineTo(cw/2+Math.cos(a)*r2,190+Math.sin(a)*r2);g.stroke();}
    g.fillStyle=BONE;g.font=`600 72px ${D}`;g.fillText(big,cw/2,215);
    g.fillStyle=MUTE;g.font=`400 28px ${B}`;g.fillText(unit,cw/2,330);
    g.fillStyle=i===2&&d.next.boss?BLOOD:BONE;g.font=`italic 400 28px ${B}`;wrap(line,cw/2,380,cw-60,34);
    g.fillStyle=GOLD;g.font=`700 26px ${D}`;g.fillText(title.toUpperCase(),cw/2,ch-48);g.restore();});
  // the reading itself: a few plain lines from the numbers, never a prophecy about anything real
  const n0=d.past.n,n1=d.now.n,up=n1>n0,lines=[
    n1===0&&n0===0?"The table is quiet. One small quest turns the first card.":up?`You've already passed last week's ${n0}. The cards like momentum.`:n1===n0?"Dead even with last week. One more and the scales tip.":`${n0-n1} more and you match last week. There's still time on the clock.`,
    d.now.streak>2?`A ${d.now.streak}-day chain is burning. Don't let it go out.`:"A chain starts with tomorrow's first quest.",
    d.next.boss?`${d.next.boss} is watching the board. ${d.next.open} quests stand between you.`:`${d.next.open} quests wait on the board. The stairwell is patient; you don't have to be.`];
  g.strokeStyle=GOLD;g.globalAlpha=.5;g.lineWidth=1;g.beginPath();g.moveTo(W/2-200,y0+ch+70);g.lineTo(W/2+200,y0+ch+70);g.stroke();g.globalAlpha=1;
  g.fillStyle=BONE;g.font=`400 34px ${B}`;let yy=y0+ch+135;lines.forEach(t=>{wrap(t,W/2,yy,W-200,44);yy+=g.measureText(t).width>W-200?100:56;});
  g.fillStyle=MUTE;g.font=`italic 400 30px ${B}`;g.fillText("Drawn at the table in The Crawl",W/2,H-70);
  return c;
}
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#readingBtn"))shareReading();
  if(e.target.closest&&e.target.closest("#reviewBtn")){ui.review=true;setTab("quests");render();setTimeout(()=>{const r=document.querySelector("#board .review");if(r)r.scrollIntoView({block:"start",behavior:"smooth"});},60);}});
async function shareReading(){
  let c;try{c=await drawReading();}catch(e){console.error(e);toast("Couldn't draw the reading on this device.","bad");return;}
  try{tarotSnd.shuffle();}catch(e){}
  const blob=await new Promise(r=>c.toBlob(r,"image/png"));if(!blob){toast("Couldn't draw the reading on this device.","bad");return;}
  const file=new File([blob],"crawl-reading.png",{type:"image/png"}),url=URL.createObjectURL(blob);
  const can=navigator.canShare&&navigator.canShare({files:[file]});
  zoomCard({kind:"confirm",title:"Your weekly reading",art:`<img src="${url}" alt="Your weekly reading: three tarot cards for last week, this week and what's ahead" style="width:100%;height:auto;display:block;border-radius:6px">`,
    sub:"Save it, or send it to your party.",
    acts:[can?{label:"Share",gold:true,fn:()=>{navigator.share({files:[file],title:"My weekly reading"}).catch(()=>{});}}:null,
      {label:"Save picture",gold:!can,fn:()=>{const a=document.createElement("a");a.href=url;a.download="crawl-reading.png";document.body.appendChild(a);a.click();a.remove();}},
      {label:"Close",fn:()=>{}}].filter(Boolean)});
}
/* Previously on The Crawl: one card at the top of the board, the first time you open the app on a new crawl day,
   with yesterday's quests, damage and the trophies that waited for it. player.recap counts today; recapShow holds
   the day being shown until "Got it". */
/* Weekly review (v3.31.0): from Sunday 5 p.m. until it's done (or Tuesday), a card at the top of the board lists
   quests that have gone stale (overdue 3+ days, or two weeks old with no date) with a quick choice for each, and
   a line on the week ahead. ui.review=true opens it any time (Show tab → Weekly review). */
function reviewDue(){if(!player||!playerExists)return false;const td=today(),wk=weekOf(td),d=dow(td),h=new Date().getHours();
  const window_=(d===0&&h>=17)||d===1||(d===2&&h<12);const key=d===0?addDays(wk,7):wk; // Sunday evening reviews the coming week
  return ui.review||(window_&&player.reviewed!==key&&tasks.some(t=>!t.done));}
function reviewKey(){const td=today();return dow(td)===0?addDays(weekOf(td),7):weekOf(td);}
function staleQuests(){const td=today();return tasks.filter(t=>!t.done&&!isResting(t)&&(
  (t.due&&daysBetween(t.due,td)>=3)||(!t.due&&!t.rec&&t.created&&Date.now()-t.created>14*864e5))).slice(0,8);}
function reviewCard(){
  if(!reviewDue())return "";const S=staleQuests(),td=today(),key=reviewKey(),end=addDays(key,6);
  const ahead=tasks.filter(t=>!t.done&&t.due&&t.due>=key&&t.due<=end).length,habits=tasks.filter(t=>t.habit&&t.rec&&!t.done).length;
  return `<section class="recap review" aria-label="Weekly review"><div class="rp-head"><span class="label">Weekly review</span><span class="muted">week of ${esc(fmtDue(key))}</span></div>
    ${S.length?`<p class="rv-intro">These have been sitting a while. One tap each:</p><ul class="rv-list">${S.map(t=>`<li data-rvq="${t.id}"><span class="rv-t">${esc(t.title)}<small class="muted">${t.due?`due ${esc(fmtDue(t.due))}`:`added ${Math.round((Date.now()-t.created)/864e5)} days ago`}</small></span>
      <span class="rv-acts"><button class="btn sm" type="button" data-rva="week">Next week</button><button class="btn sm ghost" type="button" data-rva="snooze">Snooze</button><button class="btn sm ghost" type="button" data-rva="drop">Drop</button></span></li>`).join("")}</ul>`
      :`<p class="rv-intro">Nothing stale on the board. Nice.</p>`}
    <p class="muted rv-ahead">Coming up: ${ahead} quest${ahead===1?"":"s"} due ${dow(td)===0?"this coming week":"this week"}${habits?`, plus ${habits} habit${habits===1?"":"s"}`:""}.</p>
    <div class="acts"><button class="btn gold sm" type="button" data-rvdone>Done reviewing</button></div></section>`;
}
function wireReview(board){const c=board.querySelector(".review");if(!c)return;
  c.querySelectorAll("[data-rva]").forEach(b=>b.onclick=()=>{const id=b.closest("[data-rvq]").dataset.rvq,a=b.dataset.rva,t=tasks.find(x=>x.id===id);if(!t)return;
    if(a==="week"){const k=reviewKey(),td=today(),n=Object.assign({},t,{due:k>td?k:addDays(weekOf(td),7)});tasks=tasks.map(x=>x.id===id?n:x);store.saveTask(n).catch(writeFailed);render();}
    else if(a==="snooze")snoozeAsk(id);else if(a==="drop"){ui.confirmDel=null;deleteQuest(id);}});
  c.querySelector("[data-rvdone]").onclick=()=>{player.reviewed=reviewKey();ui.review=false;bump("reviews");try{tarotSnd.page();}catch(e){}persist();renderBoard();toast("Week reviewed. Go get it.");checkAch();};}
function recapNew(){return {d:today(),q:0,dmg:0,xp:0,gold:0,lv:0,ach:[]};}
function recapTick(){
  if(!player||!playerExists)return;const td=today();let r=player.recap;
  if(!r||typeof r!=="object"){player.recap=recapNew();return;}
  if(r.d===td)return;
  if(r.q||(r.ach||[]).length){const o=player.recapShow;
    if(o){["q","dmg","xp","gold","lv"].forEach(k=>o[k]=(o[k]||0)+(r[k]||0));o.ach=[...new Set((o.ach||[]).concat(r.ach||[]))];o.kills=(o.kills||[]).concat(r.kills||[]).slice(-6);o.d=r.d;}
    else player.recapShow=r;}
  player.recap=recapNew();persist();
}
function recapAch(ids){
  try{recapTick();}catch(e){}
  const r=player.recap||(player.recap=recapNew());r.ach=[...new Set((r.ach||[]).concat(ids))].slice(-40);
  player.achLater=[...new Set((player.achLater||[]).concat(ids))].slice(-60);persist();renderAchInbox();
  const names=ids.map(i=>ACH.find(a=>a.id===i)).filter(Boolean).map(a=>a.sec?"a secret one":a.n);
  // a trophy from the quest just finished gets a line on its card
  const last=Object.keys(RCPT.m).map(k=>[k,RCPT.m[k]]).sort((a,b)=>b[1].at-a[1].at)[0];
  if(last&&Date.now()-last[1].at<4000){last[1].lines.push({h:`<b>Trophy${ids.length>1?"s":""}</b> ${esc(names.slice(0,3).join(", "))}${names.length>3?` and ${names.length-3} more`:""}. Saved for tomorrow's recap (🏆 to read now).`});renderBoard();}
}
function recapCard(){
  const r=player&&player.recapShow;if(!r)return "";
  const ach=(r.ach||[]).map(i=>ACH.find(a=>a.id===i)).filter(Boolean);
  const when=(()=>{try{return new Date(r.d+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"});}catch(e){return "";}})();
  const stat=(n,l)=>n?`<div class="rp-stat"><b class="num">${n}</b><span>${l}</span></div>`:"";
  return `<section class="recap" aria-label="Previously on The Crawl"><div class="rp-head"><span class="label">Previously on The Crawl</span><span class="muted">${esc(when)}</span></div>
    <div class="rp-stats">${stat(r.q,r.q===1?"quest":"quests")}${stat(r.dmg,"damage")}${stat(r.gold,"gold")}${stat(r.lv,r.lv===1?"level":"levels")}</div>
    ${(r.kills||[]).length?`<div class="rp-kill">Slain: ${esc(r.kills.join(", "))}</div>`:""}
    ${ach.length?`<ul class="rp-ach">${ach.slice(0,4).map(a=>`<li><b>${esc(a.n)}</b><span class="muted">${esc(a.line||"")}</span>${a.box?`<span class="rew">${esc(BOXES[a.box].n)}</span>`:a.gold?`<span class="rew">${a.gold} gold</span>`:""}</li>`).join("")}${ach.length>4?`<li class="muted">+${ach.length-4} more on your Hero tab</li>`:""}</ul>`:""}
    <div class="acts"><button class="btn gold sm" type="button" data-recapok>Got it</button></div></section>`;
}
function wireRecap(board){const b=board.querySelector("[data-recapok]");if(!b)return;
  b.onclick=()=>{try{tarotSnd.page();}catch(e){}const r=player.recapShow;player.recapShow=null;if(r&&r.ach)player.achLater=(player.achLater||[]).filter(x=>!r.ach.includes(x));persist();renderAchInbox();renderBoard();};}
function completeQuest(id,actual,touched){
  const t=tasks.find(x=>x.id===id);if(!t||t.done||isResting(t))return;
  // One beat (the default): no show at all. Everything this quest causes lands on its own card (see RCPT).
  const quiet=quietShow()&&!REP.el;
  if(quiet){ui.rcptQuiet=id;RCPT.cap={id,lines:[]};}
  else stageOn(); // hold the boss, mob, rival and crawler reactions until the page has glided up to them (see stageGo)
  ui.voCap=[];const hush0=ui.goldHush;ui.goldHush=true;
  const prevP=JSON.parse(JSON.stringify(player));const prevT=Object.assign({},t);
  const td=today();
  const logId=t.rec?newId():t.id;
  // Keep a compact timing sample on the player, so accuracy history survives clearing the Chronicle.
  // Only a time the player actually entered counts toward accuracy; a one-click claim at the estimate doesn't.
  if(touched&&actual>0)learnQuest(t.title,{est:actual});
  if(touched&&actual>0&&t.est>0){
    player.samples=[{i:logId,e:t.est,a:actual,f:t.effort,s:t.stat,d:Date.now(),p:true}].concat(player.samples).slice(0,400);
  }
  const wasBoss=isLate(prevT,td);
  const r=rewardFor(player,t,touched?actual:null);
  // Steps already paid part of this quest's reward; completion pays the rest.
  const fx=Math.max(0,r.xp-(t.stepXp||0)), fg=Math.max(0,r.gold-(t.stepGold||0));
  // A habit's XP and gold grow with its chain; its damage (fx) stays Trash mob size.
  const hMul=t.habit?habitMul(t,(t.chain||0)+1):1,fxX=Math.round(fx*hMul),fgX=Math.round(fg*hMul);
  const before=levelInfo(player.xp).L;
  const wasSulking=petSulking();
  player.xp+=fxX;player.gold+=fgX;player.streak=r.streak;player.lastDoneDate=td;
  const mpGain=gainMana(t);
  let raidMsgs=[];try{raidMsgs=raidStep();const spd=gearFx(player).spd||0;if(spd&&rfState()&&Math.random()<spd){const more=raidStep();raidMsgs.push("Faster movement speed: an extra room on the raid floor.",...more);}}catch(e){console.error("raid",e);}
  let godMsgs=[];try{godMsgs=godQuest(t,fx);}catch(e){console.error("gods",e);}
  partyTrack(fx);
  if([7,14,30,60,100].includes(r.streak)&&(prevP.streak||0)<r.streak)partyPost("streak",`hit a ${r.streak}-day streak`);
  const petMsg=bondUp(isChosen("bastet")?Math.round(fxX*1.5):fxX,wasSulking);
  player.doneCount=(player.doneCount||0)+1;if(r.onTarget)player.onTargetCount=(player.onTargetCount||0)+1;
  if(isChosen("anansi"))player.viewers=(player.viewers||0)+Math.round(fxX*37*.3);
  player.viewers=(player.viewers||0)+Math.round((fxX*37+Math.random()*250)*(1+qtView())*(1+statFx(player).cha*2.5)*(1+rcFx(player,null).view)*Math.max(0,1+themeFx(player).view)*(shelteredToday()?0:1));
  const evs=[];if(t.effort===5)evs.push("raid");if(wasBoss)evs.push("late");if(new Date().getHours()<4)evs.push("night");
  if((t.steps||[]).length>=5)evs.push("steps5");
  {const now=new Date(),h=now.getHours(),tt=t.title||"";
    bump("e"+t.effort);bump("s"+t.stat);
    if(h>=4&&h<7)bump("early");if(h>=4&&h<6)bump("dawn");if(h>=22)bump("lateNight");
    if([0,6].includes(new Date(today()+"T12:00:00").getDay()))bump("weekend"); // the crawl day: 1 a.m. Saturday is still Friday
    if(prevT.due){if(wasBoss)bump("lateDone");else bump("onTime");}
    if((t.steps||[]).length)bump("withSteps");if(t.rec)bump("repeatDone");if(player.focused)bump("focusUsed");
    if((t.est||0)>=180)bump("longQuest");if(t.est>0&&t.est<=5)bump("tinyQuest");
    if(t.created&&Date.now()-t.created<60000)bump("speedrun");if(t.created&&Date.now()-t.created>30*864e5)bump("ancient");
    if(/\btax(es)?\b/i.test(tt))bump("tax");
    if(/\bdish(es|washer)?\b/i.test(tt))bump("dish");
    if(/\blaundry\b|\bfold(ing)? (the )?(clothes|towels)\b/i.test(tt))bump("laundry");
    if(/\be-?mails?\b|\binbox\b/i.test(tt))bump("email");
    if(/\b(call|phone)\b/i.test(tt))bump("call");
    if(/\bgym\b|\bwork ?out\b|\bworkouts?\b|\blift(ing)?\b|\bjog(ging)?\b|\brun(ning)?\b/i.test(tt))bump("gym");
    player.dayCnt=player.dayCnt&&player.dayCnt.d===td?{d:td,n:player.dayCnt.n+1}:{d:td,n:1};
    if(player.dayCnt.n>C(player,"bestDay"))bump("bestDay",player.dayCnt.n-C(player,"bestDay"));}
  const usedFocus=!!player.focused;player.focused=false;
  const rcq=rcFx(player,t),thq=themeFx(player,t);
  let loot=dealDamage(Math.round(fx*(1+rcq.dmg)*(1+thq.dmg)*(isChosen("tyr")&&t.due&&t.due>=td?1.2:1)));
  let goblinBox=null;if(thq.loot&&Math.random()<thq.loot)goblinBox=giveBox("bronze","Loot goblin");
  player.rush={n:player.rush&&Date.now()-player.rush.at<18e5?Math.min(5,player.rush.n+1):1,at:Date.now()};
  const goals=progressGoals(t,{late:wasBoss,onTarget:!!r.onTarget});evs.push(...goals.evs);
  let mapMsgs=[];try{mapMsgs=mapStep(t);
    // Extra rooms only count when they move you: boots that proc with nowhere to go bank a spare step, and Haste keeps its charge.
    const posNow=()=>player.map?player.map.pos+"|"+(player.map.lock||0)+"|"+(player.map.secrets||[]).filter(x=>x.found).length:""; // moved, worked a lock or opened a secret
    const spd=gearFx(player).spd||0;if(spd&&Math.random()<spd){const a=posNow(),more=mapStep(Object.assign({},t,{effort:1}),true);
      if(posNow()!==a){mapMsgs.push("Faster movement speed! Your boots carry you an extra room.",...more);bump("dashes");}
      else{const n0=+player.spSteps||0,o=[];spareBank(o);mapMsgs.push(...more);if((+player.spSteps||0)>n0)mapMsgs.push(`Faster movement speed! Nowhere to go, so your boots bank a spare step (${player.spSteps} of ${SPARE_MAX}).`);}}
    if((player.haste||0)>0){const a=posNow(),more=mapStep(Object.assign({},t,{effort:1}),true);
      if(posNow()!==a){player.haste--;mapMsgs.push(`Haste carries you an extra room${player.haste?` (${player.haste} more)`:""}.`,...more);}else mapMsgs.push(...more);}}catch(e){console.error("map",e);}
  if(ui.ambushLoot){loot={kills:((loot&&loot.kills)||[]).concat(ui.ambushLoot.kills)};ui.ambushLoot=null;}
  let mobMsgs=[];try{mobMsgs=mobFight(fx,t);}catch(e){console.error("mobs",e);}
  let rvMsgs=[];try{rvMsgs=rivalStep(fx,t);const a=rivalAssist(fx);if(a)rvMsgs.push(a);}catch(e){console.error("rival",e);}
  const lairLi=ui.lairFound!=null&&!ui.ambush?ui.lairFound:null;ui.lairFound=null;
  let ambushBeat=null;
  if(ui.ambush){const a=ui.ambush;ui.ambush=null;
    ambushBeat=()=>{if(!ENTR.wait.has("boss"))bossAppear();toast(`<span class="big">${a.roam?"It found you!":"Ambush!"}</span> ${a.roam?`<b>${esc(a.name)}</b>, the ${esc(TIERS[a.tier].n)}, roams this floor and just jumped you.`:`You found <b>${esc(a.name)}</b>, the ${esc(TIERS[a.tier].n)}.`}${a.charge?` Your stored Charge hits for <b>${a.charge}</b>.`:""}${player.boss&&player.boss.engaged&&!player.boss.defeated?(lairMode(player.boss)?" Fight it out, or retreat from the boss window.":" It blocks the corridor until it falls."):""}`,"lvl");};
    mapMsgs=mapMsgs.filter(x=>!/lair!|The stairwell!/.test(x));}
  player.stats[t.stat]=(player.stats[t.stat]||0)+fxX;
  const after=levelInfo(player.xp).L;
  player.hp=after>before?maxHp(player):thq.regen?Math.min(maxHp(player),player.hp+5+rcq.hp):player.hp;
  if(player.regrow===td)player.hp=Math.min(maxHp(player),player.hp+5);
  {let au=null;try{au=auraFx(t);}catch(e){}if(au){if(au.hp)player.hp=Math.min(maxHp(player),player.hp+au.hp);if(au.view)player.viewers=(player.viewers||0)+Math.round(fx*37*au.view);}}
  if(after>before)levelUp(before,after,true);
  ui.claiming=null;ui.addStep=null;
  const quip=say(wasBoss?"late":"complete");
  const qhtml=h=>`<b>${esc(h)}</b><br><span class="quip">${esc(quip)}</span>`;
  const head=`${wasBoss?"Overdue quest cleared":t.habit?"Habit kept":"Quest complete"}: +${fxX} XP, +${fgX} gold${mpGain?`, +${mpGain} mana`:""}${r.onTarget?" (on target)":""}${t.stepXp?` (${r.xp} total with steps)`:""}${t.habit?` · ${(t.chain||0)+1}-day chain${hMul>1?`, ×${hMul} XP`:""}`:""}`;
  let habitNote=null;
  if(t.rec){
    // Log this completion as its own record, then roll the quest forward to its next occurrence with fresh steps.
    const log=Object.assign({},t,{id:logId,done:true,doneAt:Date.now(),xpEarned:t.habit?Math.round(r.xp*hMul):r.xp,actual:touched?actual:null,repeatOf:t.id,late:wasBoss});
    delete log.rec;delete log.chain;delete log.lastDone;delete log.steps;delete log.habit;
    const onTime=!wasBoss,hd=habitDay(),newChain=onTime?(t.chain||0)+1:1;
    // a habit's day ends at 4 am, so its next turn counts from the habit day, not the calendar date
    const next=Object.assign({},t,{due:recNextAfter(t.rec,t.habit?(t.due>hd?t.due:hd):(t.due>td?t.due:td)),chain:newChain,lastDone:td,stepXp:0,stepGold:0,
      steps:(t.steps||[]).map(s=>({id:s.id,text:s.text,done:false}))});
    if(t.habit){const h=Object.assign({},t.habit,{hist:Object.assign({},t.habit.hist||{}),slip:false});h.hist[t.due||hd]="d";
      const ms=HABIT_MS.filter(([n])=>n<=newChain&&n>(h.paid||0)).pop(),st0=habitStage(t.chain),st1=habitStage(newChain),bits=[];
      if(st1>st0)bits.push(st0===0?`Your habit egg hatched! Meet your ${HABIT_STAGES[st1][1].toLowerCase()}.`:`Your habit creature grew: ${HABIT_STAGES[st1][1]}.`);
      if(ms){h.paid=ms[0];giveBox(ms[1],`Habit: ${ms[0]} days in a row`);bits.push(`${ms[0]} days in a row: +a ${BOXES[ms[1]].n}.`);if(ms[0]>=7)partyPost("habit",`kept a habit going for ${ms[0]} days in a row`);}
      if(bits.length)habitNote=`<span class="big">${esc(t.title)}</span> ${bits.map(esc).join(" ")}`;
      next.habit=h;player.habitBest=Math.max(player.habitBest||0,newChain);}
    tasks=tasks.map(x=>x.id===id?next:x).concat(log);
    store.saveTask(next).catch(writeFailed);
    store.saveTask(log).catch(writeFailed);
    persist();
    render();
    ui.questToast=qhtml(`${head}. Back ${fmtDue(next.due)}.`);
    offerUndo(prevT.title,()=>{
      player=prevP;tasks=tasks.filter(x=>x.id!==log.id).map(x=>x.id===id?prevT:x);
      store.deleteTask(log.id).catch(writeFailed);store.saveTask(prevT).catch(writeFailed);persist();render();
    });
  }else{
    const nt=Object.assign({},t,{done:true,doneAt:Date.now(),xpEarned:r.xp,actual:touched?actual:null,late:wasBoss});
    tasks=tasks.map(x=>x.id===id?nt:x);
    store.saveTask(nt).catch(writeFailed);
    persist();
    render();
    ui.questToast=qhtml(head);
    offerUndo(prevT.title,()=>{
      player=prevP;tasks=tasks.map(x=>x.id===id?prevT:x);
      store.saveTask(prevT).catch(writeFailed);persist();render();
    });
  }
  /* Presentation, one beat at a time (see beat()): the slice plays first, then each consequence gets its own moment
     with its sound and its popup together, loudest news first, quiet notes after, achievements last. */
  ui.goldHush=hush0;ui.lastGold=player.gold||0;
  const caps=ui.voCap||[];ui.voCap=null;const voice=caps.reduce((a,c)=>!a||c.pri>a.pri?c:a,null);
  const qt=ui.questToast;ui.questToast=null;
  const mobSnd0=ui.mobSnd,rvNew=ui.rvSnd;ui.mobSnd=null;ui.rvSnd=null;
  {const n=new Date();if(n.getHours()===(DAY_END_H+23)%24&&n.getMinutes()>=50)evs.push("buzzer");}
  try{recapTick();const rc=player.recap;rc.q++;rc.xp+=fxX;rc.gold+=fgX;rc.lv+=Math.max(0,after-before);
    if(ui.lastHit&&Date.now()-ui.lastHit.at<3000)rc.dmg+=ui.lastHit.dmg;if(loot)rc.kills=(rc.kills||[]).concat(loot.kills.map(k=>k.name)).slice(-6);}catch(e){console.warn("recap",e);}
  if(quiet){
    ui.rcptQuiet=null;STAGE.on=0;ui.rivalWin=null;
    const L=[],add=(h,fn,lb)=>L.push({h,fn:fn||null,lb:lb||""});
    // loudest news first; each line is already safe HTML
    if(after>before)add(`<b>Level ${after}</b> ${esc(titleFor(after))} · HP restored · ${after-before>1?(after-before)+" loot boxes":"a loot box"} earned`);
    if(lairLi!=null){const li=lairLi,Lr=player.boss&&player.boss.lairs&&player.boss.lairs[li];
      add(`<b>Lair found</b> ${Lr?`${esc(Lr.n)}'s lair is`:"A lair is"} marked on your map. Fight it when you're ready.`,()=>lairPrompt(li),"Look");}
    if(ambushBeat)ambushBeat();
    if(ui.stormMsg){add(`<b>Charged attack!</b> ${ui.stormMsg}`);ui.stormMsg=null;}
    if(rvMsgs.length)add(`<b>Rival</b> ${rvMsgs.map(x=>esc(x)).join(" ")}`);
    if(habitNote)add(habitNote);
    goals.msgs.forEach(m=>add(m));
    if(godMsgs.length){const G=godState()?godOf(godState().id):player.wrath?godOf(player.wrath.god):null;godMsgs.forEach(m=>pushEvent(m));add(`<b>${esc(G?G.n:"The gods")}</b> ${godMsgs.map(x=>esc(x)).join(" ")}`);}
    if(mobMsgs.length)add(`<b>Mob</b> ${mobMsgs.map(x=>esc(x)).join(" ")}`);
    if(mapMsgs.length)add(`<b>Map</b> ${mapMsgs.map(x=>esc(x)).join(" ")}`);
    if(raidMsgs.length)add(`<b>Raid floor</b> ${raidMsgs.map(x=>esc(x)).join(" ")}`);
    if(ui.kindled){ui.kindled=false;const a=activePet();if(a)add(`Kindling! ${esc(a.name)} doubled this quest's boss damage.`);}
    if(usedFocus)add("Potion of Focus spent: this quest earned double XP.");
    if(petMsg)add(esc(petMsg));
    if(goblinBox)add("A loot goblin dropped a Bronze Box while running from you.",()=>goBoxes(),"Safe Room");
    const cap=RCPT.cap;L.push(...(cap?cap.lines:[]));if(cap)cap.lines=L; // popups raised along the way join the card
    const hit=ui.lastHit&&Date.now()-ui.lastHit.at<3000?ui.lastHit.dmg:0;
    rcptOpen(id,{title:prevT.title,dmg:hit,charge:!!(player.boss&&hunting(player.boss)),xp:fxX,gold:fgX,mana:mpGain,lv:after>before?after:0,
      chain:t.habit?(t.chain||0)+1:0,late:wasBoss,lines:L});
    setTimeout(()=>{if(RCPT.cap===cap)RCPT.cap=null;},1500);
    if(after>before)SFX.play("level");else{try{tarotSnd.flip();}catch(e){}if(fgX>0)setTimeout(coreSnd.gold,180);} // the card turning over is the sound
    try{if(navigator.vibrate)navigator.vibrate(after>before?[18,40,18]:14);}catch(e){}
    react(fx>0);
    ui.lastShow={quiet:true,lv:after>before,loot:!!loot,lair:lairLi!=null,lines:L.length};
    if(loot)beat(()=>lootToast(loot),0);
    if(!loot)checkAch(evs);else ui.pendingAchAfterBoss=evs;
    return;
  }
  /* How much show (Settings → After a quest): "full" always; "big" (default) only when something big happened;
     "quick" never. Without the show, there's no glide or crawler cam and a slim summary card fills in at the bottom. */
  const mobDied=(prevP.mobs||[]).some(m=>!(player.mobs||[]).some(x=>x.id===m.id));
  let heavyHit=false;try{const ob=prevP.boss,nb=player.boss;if(ob&&nb&&ob.name===nb.name&&!hunting(nb)&&!nb.defeated){const h0=bossHp(ob),h1=bossHp(nb);heavyHit=h0>0&&h0-h1>=h0*.15;}}catch(e){}
  // "Big moments only" (the default) plays the full show for the things worth stopping for: a level-up, a boss or lair
  // kill, a rival beaten, a new loot box, or finding a lair (it asks you something). Mobs arriving or dying, ambushes,
  // entrances, storm notes and big chunks of boss HP get the slim card (v3.25.0); "Every quest" still shows them all.
  const newBox=(player.boxes||[]).length>(prevP.boxes||[]).length;
  const bigMoment=!!(after>before||loot||ui.rivalWin||newBox||lairLi!=null);
  ui.lastShow={box:newBox,heavy:heavyHit,lv:after>before,loot:!!loot,rv:!!ui.rivalWin,mob:!!mobSnd0,rvNew:!!rvNew,lair:lairLi!=null,amb:!!ambushBeat,entr:ENTR.wait.size,storm:!!ui.stormMsg,died:mobDied}; // why the show did or didn't play (for tests)
  const mode=showMode(),slim=REP.el?!!REP.mini:(mode==="quick"||(mode==="big"&&!bigMoment));
  beatHold(slim?450:850); // let the slice land
  if(slim)beat(()=>stageEnd(fx>0,true),0);
  else{beat(stageGo,0);beat(()=>stageEnd(fx>0),0);}
  beat(()=>{camOut();if(STAGE.on){STAGE.on=0;render();}if(fgX>0)coreSnd.gold();openReport(qt||"<b>Quest complete</b>",slim);if(voice)announce(voice.line);},slim?350:1000);
  if(usedFocus)beat(()=>toast("Potion of Focus spent: that quest earned double XP."),700);
  if(ui.kindled){ui.kindled=false;const a=activePet();if(a)beat(()=>toast(`Kindling! ${a.name} doubled this quest's boss damage.`),700);}
  if(after>before)beat(()=>{SFX.play("level");toast(`<span class="big">Level ${after}</span> ${esc(titleFor(after))} · HP restored · ${after-before>1?(after-before)+" loot boxes":"a loot box"} earned`,"lvl");},1400);
  if(loot)beat(()=>lootToast(loot),700); // the victory card holds everything after it until it's closed
  if(ui.stormMsg){const m=ui.stormMsg;ui.stormMsg=null;beat(()=>{if(!clip("storm-attack",.85))SFX.play("kill");toast(`<span class="big">⚡ Charged attack!</span> ${m}`,"lvl");},1300);}
  if(ambushBeat)beat(ambushBeat,1500);
  let rvSoundDone=false;
  if(mapMsgs.length)beat(()=>{if(rvNew&&!rvMsgs.length){rvSoundDone=true;if(!ENTR.wait.has("rv")&&!clip("crawler-appear",.9))SFX.play("hurt");}toast(`<b>Map</b> ${mapMsgs.map(x=>esc(x)).join("<br>")}`,"quest");},rvNew&&!rvMsgs.length?1400:1000);
  if(lairLi!=null)beat(()=>{if(!ENTR.wait.has("boss"))bossAppear();lairPrompt(lairLi);},700); // waits while the card is open
  if(mobSnd0)ENTR.snd.mob=mobSnd0;
  if(mobMsgs.length)beat(()=>{if(mobSnd0&&!ENTR.wait.has("mob")&&!clip("mob-"+mobSnd0,.85))SFX.play(mobSnd0==="ghost"?"wail":"hurt");toast(mobMsgs.map(x=>esc(x)).join("<br>").replace(/^/,"<b>Mob</b> "),"quest");},mobSnd0?1500:1000);
  if(rvMsgs.length){const w=ui.rivalWin;ui.rivalWin=null;beat(()=>{if(rvNew&&!rvSoundDone){if(!ENTR.wait.has("rv")&&!clip("crawler-appear",.9))SFX.play("hurt");}else if(w){if(!clip("boss-kill",.8))SFX.play("kill");}else if(player.rival)SFX.play("hurt");
    toastH(`<b>${w?(w.kill?"☠ Rival killed":"💫 Rival down"):"⚔ Rival"}</b> ${rvMsgs.map(x=>esc(x)).join("<br>")}`,w?"lvl":player.rival?"bad":"quest");},1500);}
  goals.msgs.forEach(m=>beat(()=>toast(m,"lvl"),900));
  if(godMsgs.length){const G=godState()?godOf(godState().id):player.wrath?godOf(player.wrath.god):null;godMsgs.forEach(m=>pushEvent(m));beat(()=>toastH(`<b>${esc(G?G.n:"The gods")}</b> ${godMsgs.map(x=>esc(x)).join("<br>")}`,/smite|curse|tithe/i.test(godMsgs.join(" "))?"bad":"quest"),900);}
  if(raidMsgs.length)beat(()=>toast(`<b>Raid floor</b> ${raidMsgs.map(x=>esc(x)).join("<br>")}`,"quest"),900);
  if(petMsg)beat(()=>toast(petMsg),800);
  if(habitNote)beat(()=>{SFX.play("reveal","rare");toastH(habitNote,"lvl");},1100);
  if(goblinBox)beat(()=>toast(`A loot goblin dropped a Bronze Box while running from you.`,"",()=>goBoxes(),"To the Safe Room"),800);
  if(!loot)checkAch(evs);else ui.pendingAchAfterBoss=evs;
}
/* Every finished quest builds bond with the active pet; Charisma speeds it up. Returns a note worth showing, if any. */
function bondUp(xp,wasSulking){
  const k=player.pet,pt=k&&player.pets[k];if(!pt)return null;
  const before=bondLevel(pt.bond);
  pt.bond=(pt.bond||0)+Math.max(1,Math.round((1+.15*qtLvl("bath"))*xp*.6*(1+statFx(player).cha*2.5)*themeFx(player).bond*(1+trinketFx(player).rate)));
  const notes=[];
  if(wasSulking)notes.push(`${pt.name} cheered up. Bonuses are back.`);
  const after=bondLevel(pt.bond);
  if(after>before){notes.push(`${pt.name} reached bond level ${after}: ${PETS[k].passive(after)}.`);player.viewers=(player.viewers||0)+1500;}
  if(k==="slime"&&!wasSulking&&player.hp<maxHp(player)){player.hp=Math.min(maxHp(player),player.hp+4);}
  if(k==="ferret"&&!wasSulking&&Math.random()<.12){const r=Math.random(),c=r<.4?"potion":r<.7?"scroll":r<.9?"smoke":"focus";
    if(c==="potion")player.potions=(player.potions||0)+1;else addBag(c,1);notes.push(`${pt.name} fetched ${c==="potion"?"a healing potion":"a "+CONSUMABLES[c].n} from somewhere. Better not to ask whose.`);}
  if(k==="raccoon"&&!wasSulking){pt.scav=(pt.scav||0)+1;if(pt.scav>=10){pt.scav=0;giveBox("bronze",`${pt.name} scavenged it`);notes.push(`${pt.name} dug a Bronze Box out of a trash can. Don't ask which one.`);}}
  return notes.join(" ")||null;
}
function choosePet(k){
  if(!PETS[k]||Object.keys(player.pets).length&&!player.pets[k])return;
  if(!player.pets[k])player.pets[k]={name:PETS[k].def,bond:0,at:Date.now()};
  player.pet=k;
  pushEvent(`${player.pets[k].name} the ${PETS[k].n} joined the crawl`);
  persist();
  say("pet",{pet:player.pets[k].name});render();checkAch();
}
function setPet(k){if(!player.pets[k])return;player.pet=k;persist();render();toast(`${player.pets[k].name} is now your active pet.`);}
function renamePet(k,n){n=String(n||"").trim().slice(0,30);const pt=player.pets[k];ui.renamingPet=null;if(pt&&n&&n!==pt.name){pt.name=n;persist();}render();}
function hatchEgg(id){
  const e=(player.eggs||[]).find(x=>x.id===id);if(!e)return;
  player.eggs=player.eggs.filter(x=>x.id!==id);
  let k=e.species;
  if(player.pets[k]){const left=Object.keys(PETS).filter(x=>PETS[x].egg&&!player.pets[x]);k=left[0]||null;}
  if(!k){player.gold+=200;pushEvent("A Mystery Egg hatched into... 200 gold. Nature is weird.");persist();render();toast("The egg hatched into 200 gold. You already have every pet.");return;}
  player.pets[k]={name:PETS[k].def,bond:0,at:Date.now()};
  if(!player.pet)player.pet=k;
  pushEvent(`A Mystery Egg hatched: ${PETS[k].def} the ${PETS[k].n}`);
  player.viewers=(player.viewers||0)+15000;bump("hatched");
  persist();render();
  showHatch(k,say("hatch",{pet:PETS[k].def}));
  checkAch(["hatch"]);
}
function showHatch(k,quip){
  const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".victory").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory";
  ov.innerHTML=`<div class="vcard" role="status" aria-live="assertive">
      <div class="label vkicker">Hatching a Mystery Egg</div>
      <div class="boxstage${calm?" burst":""}" style="--glow:rgba(156,194,122,.55)"><div class="bico">${petSVG("egg")}</div></div>
      <div class="reveal${calm?" show":""}" style="color:#9cc27a">
        <div class="ico">${petSVG(k)}</div>
        <div class="rar">New pet</div>
        <div class="rname">${esc(PETS[k].def)} the ${esc(PETS[k].n)}</div>
        <div class="muted" style="font-size:14px">${esc(PETS[k].passive(1))} · ${esc(PETS[k].ab)}: ${esc(PETS[k].abd)}</div>
        <div class="quip">${esc(quip)}</div>
        <div class="acts">${player.pet!==k?`<button class="btn gold" type="button" data-petnow>Make active</button>`:""}<button class="btn" type="button" data-closebox>Nice</button></div>
      </div>
    </div>`;
  document.body.appendChild(ov);
  // Three cracking bursts ride the egg's three wobbles (0.8s each); the shell bursts and the choir sings at 2.45s
  if(!calm)clip("egg-hatch",.9);
  const stage=ov.querySelector(".boxstage"),rv=ov.querySelector(".reveal");let shown=calm,timers=[];
  const reveal=()=>{if(shown)return;shown=true;timers.forEach(clearTimeout);
    try{const a=CROWD["egg-hatch"];if(a&&!a.paused&&a.currentTime<2.2)a.pause();}catch(e){}coreSnd.reveal("legendary");
    stage.classList.add("burst");timers.push(setTimeout(()=>{stage.style.display="none";rv.classList.add("show");},300));};
  const close=()=>{timers.forEach(clearTimeout);document.removeEventListener("keydown",onKey);ov.classList.add("out");setTimeout(()=>ov.remove(),300);};
  const onKey=e=>{if(e.key==="Escape"){e.preventDefault();shown?close():reveal();}};
  document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{
    if(e.target.closest("[data-petnow]")){setPet(k);close();return;}
    if(e.target.closest("[data-closebox]")){close();return;}
    if(!shown)reveal();else if(!e.target.closest(".vcard"))close();
  });
  if(!calm)timers.push(setTimeout(reveal,2450));else coreSnd.reveal("legendary");
}
/* ---------- Quest steps ---------- */
/* Steps share up to 60% of a quest's base XP as you check them off. The cap is tracked
   cumulatively on the quest, so deleting and re-adding steps can't pay out twice. */
const STEP_SHARE=.6;
function stepPayout(t){
  const n=(t.steps||[]).length||1;const cap=Math.round(baseXp(t)*STEP_SHARE);
  const xp=Math.max(0,Math.min(Math.round(cap/n),cap-(t.stepXp||0)));
  return {xp,gold:Math.floor(xp/4*(1+statFx(player).cha+petFx(player).gold))};
}
function levelToast(before){const after=levelInfo(player.xp).L;if(after>before){player.hp=maxHp(player);levelUp(before,after);toast(`<span class="big">Level ${after}</span> ${esc(titleFor(after))} · HP restored · ${after-before>1?(after-before)+" loot boxes":"a loot box"} earned`,"lvl");}}
function addStep(id,text){
  text=text.trim().slice(0,120);if(!text)return;
  const t=tasks.find(x=>x.id===id);if(!t||t.done)return;
  if((t.steps||[]).length>=20){toast("A quest can have up to 20 steps.","bad");return;}
  const nt=Object.assign({},t,{steps:(t.steps||[]).concat({id:newId(),text,done:false})});
  tasks=tasks.map(x=>x.id===id?nt:x);store.saveTask(nt).catch(writeFailed);render();
}
function toggleStep(id,sid){
  const t=tasks.find(x=>x.id===id);if(!t||t.done||isResting(t))return;
  const s=(t.steps||[]).find(x=>x.id===sid);if(!s)return;
  const td=today();let ns;let nt=Object.assign({},t);
  if(!s.done){
    const p=stepPayout(t);const before=levelInfo(player.xp).L;
    // Progress on a step counts as activity for the daily streak.
    const prevStreak={streak:player.streak,lastDoneDate:player.lastDoneDate};
    player.streak=streakAfter(player);player.lastDoneDate=td;
    player.xp+=p.xp;player.gold+=p.gold;player.stats[t.stat]=(player.stats[t.stat]||0)+p.xp;
    const loot=dealDamage(p.xp);
    ns=Object.assign({},s,{done:true,xp:p.xp,gold:p.gold,doneOn:td,prevStreak});
    const pt=player.pet&&player.pets[player.pet];if(pt)pt.bond=(pt.bond||0)+Math.max(1,Math.round(p.xp*.3));
    nt.stepXp=(t.stepXp||0)+p.xp;nt.stepGold=(t.stepGold||0)+p.gold;
    levelToast(before);
    if(p.xp)toast(`Step done: +${p.xp} XP, +${p.gold} gold`);
    player.viewers=(player.viewers||0)+p.xp*20;
    lootToast(loot);if(!loot)setTimeout(()=>checkAch(),0);
    setTimeout(()=>react(p.xp>0),0);
  }else{
    // Unchecking refunds what the step paid, and undoes its streak credit if it was today's only activity.
    player.xp=Math.max(0,player.xp-(s.xp||0));player.gold=Math.max(0,player.gold-(s.gold||0));
    player.stats[t.stat]=Math.max(0,(player.stats[t.stat]||0)-(s.xp||0));
    undoDamage(s.xp||0);
    if(s.doneOn===td&&s.prevStreak&&player.lastDoneDate===td){player.streak=s.prevStreak.streak;player.lastDoneDate=s.prevStreak.lastDoneDate;}
    nt.stepXp=Math.max(0,(t.stepXp||0)-(s.xp||0));nt.stepGold=Math.max(0,(t.stepGold||0)-(s.gold||0));
    ns={id:s.id,text:s.text,done:false};
  }
  nt.steps=t.steps.map(x=>x.id===sid?ns:x);
  tasks=tasks.map(x=>x.id===id?nt:x);
  store.saveTask(nt).catch(writeFailed);persist();render();
}
function removeStep(id,sid){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const nt=Object.assign({},t,{steps:(t.steps||[]).filter(x=>x.id!==sid)});
  tasks=tasks.map(x=>x.id===id?nt:x);store.saveTask(nt).catch(writeFailed);render();
}

/* ---------- Personal rewards ---------- */
function addReward(name,price){
  name=name.trim().slice(0,80);price=Math.round(+price);
  if(!name)return "Name the reward.";
  if(!(price>=1&&price<=100000))return "Set a price of at least 1 gold.";
  if(player.rewards.length>=30)return "You can keep up to 30 rewards.";
  player.rewards=player.rewards.concat({id:newId(),name,price});
  persist();render();return null;
}
function removeReward(rid){
  const prev=player.rewards.slice();
  player.rewards=player.rewards.filter(r=>r.id!==rid);
  persist();render();
  toast("Reward removed.","",()=>{player.rewards=prev;persist();render();});
}
function claimReward(rid){
  const rw=player.rewards.find(r=>r.id===rid);if(!rw||player.gold<rw.price)return;
  const prevP=JSON.parse(JSON.stringify(player));
  player.gold-=rw.price;
  player.claims=(player.claims||0)+1;
  pushEvent(`Claimed: ${rw.name} (−${rw.price}g)`);
  persist();render();
  const quip=say("reward");
  toast(`<b>Enjoy it: ${esc(rw.name)}</b><br><span class="quip">${esc(quip)}</span>`,"quest",()=>{player=prevP;persist();render();});
  checkAch(["reward"]);
}

/* ---------- Editing ---------- */
const recKey=r=>r?JSON.stringify({t:r.type,d:r.days?[...r.days].sort():null,n:r.n||null,nth:r.nth||null,w:r.dow??null,day:r.day||null}):"";
/* Monthly: "1".."4" or "-1" with a weekday, or "day" for the same date every month (the start date's). */
function monthRec(when,wd,start){if(when==="day")return {type:"mday",day:+String(start).slice(8,10)||1};return {type:"mnth",nth:+when,dow:+wd};}
function recToRep(rec){
  if(!rec)return "none";
  if(rec.type==="daily")return "daily";
  if(rec.type==="every")return "every";
  if(rec.type==="weeks")return "weeks";
  if(rec.type==="mnth"||rec.type==="mday")return "monthly";
  return [...rec.days].sort().join()==="1,2,3,4,5"?"weekdays":"days";
}
function repToRec(d){
  if(d.rep==="daily")return {type:"daily"};
  if(d.rep==="weekdays")return {type:"days",days:[1,2,3,4,5]};
  if(d.rep==="days")return {type:"days",days:d.days.slice()};
  if(d.rep==="every")return {type:"every",n:Math.min(60,Math.max(2,parseInt(d.every,10)||2))};
  if(d.rep==="weeks")return {type:"weeks",n:Math.min(12,Math.max(2,parseInt(d.weeks,10)||2)),days:d.days.slice()};
  if(d.rep==="monthly")return monthRec(d.mwhen,d.mdow,d.due||today());
  return null;
}
/* Snooze (v3.31.0): put a quest out of sight until a day you pick. It rests like an upcoming routine: no overdue
   damage, no boss shield, back on the board that morning. Its due date moves to that day if it was earlier. */
function snoozeAsk(id){const t=tasks.find(x=>x.id===id);if(!t)return;const td=today(),d=dow(td);
  const sat=addDays(td,((6-d+7)%7)||7),mon=addDays(td,((1-d+7)%7)||7);
  zoomCard({kind:"confirm",title:`Snooze “${t.title}”`,art:`<label class="label" for="snzDate">Or pick a day</label><input type="date" id="snzDate" min="${addDays(td,1)}" value="${addDays(td,2)}" style="width:100%">`,
    sub:"It leaves the board until that morning. No overdue damage while it sleeps.",
    acts:[{label:"Tomorrow",gold:true,fn:()=>snooze(id,addDays(td,1))},{label:`Saturday`,fn:()=>snooze(id,sat)},{label:"Next Monday",fn:()=>snooze(id,mon)},
      {label:"Picked day",fn:()=>{}},...(t.snoozed?[{label:"Wake it now",fn:()=>snooze(id,null)}]:[])]});
  const w=$("zoomWrap"),b=w&&[...w.querySelectorAll("[data-zact]")].find(x=>x.textContent==="Picked day"),inp=$("snzDate");
  if(b&&inp)b.onclick=()=>{const v=inp.value;closeZoom();if(v&&v>td)snooze(id,v);};}
function snooze(id,until){const t=tasks.find(x=>x.id===id);if(!t)return;ui.menu=null;
  const n=Object.assign({},t);if(until){n.snoozed=until;if(!n.due||n.due<until)n.due=until;}else delete n.snoozed;
  tasks=tasks.map(x=>x.id===id?n:x);store.saveTask(n).catch(writeFailed);render();
  toast(until?`Snoozed until ${fmtDue(until)}. It'll be back that morning.`:"Awake again.","",()=>{tasks=tasks.map(x=>x.id===id?t:x);store.saveTask(t).catch(writeFailed);render();});}
function startEdit(t){
  ui.claiming=null;ui.confirmDel=null;
  ui.editing={id:t.id,err:"",d:{
    title:t.title,effort:t.effort,est:t.est,stat:t.stat,due:t.due||"",
    rep:recToRep(t.rec),
    days:t.rec&&(t.rec.type==="days"||t.rec.type==="weeks")?t.rec.days.slice():[dow(t.due||today())],
    weeks:t.rec&&t.rec.type==="weeks"?t.rec.n:2,mwhen:t.rec&&t.rec.type==="mday"?"day":t.rec&&t.rec.type==="mnth"?String(t.rec.nth):"1",mdow:t.rec&&t.rec.type==="mnth"?String(t.rec.dow):String(dow(t.due||today())),
    every:t.rec&&t.rec.type==="every"?t.rec.n:2,habit:!!t.habit,at:t.habit&&t.habit.at||""}};
  render();
  const i=$("e-title");if(i)i.focus();
}
function saveEdit(){
  const ed=ui.editing;if(!ed)return;
  if(ui.aiPending)delete ui.aiPending[ed.id];
  {const t0=tasks.find(x=>x.id===ed.id),d0=ed.d;if(t0&&d0&&(d0.stat!==t0.stat||+d0.est!==t0.est)){learnQuest(d0.title||t0.title,{stat:d0.stat!==t0.stat?d0.stat:null,est:+d0.est!==t0.est?+d0.est:0});}}
  const t=tasks.find(x=>x.id===ed.id);if(!t){ui.editing=null;render();return;}
  const d=ed.d;const td=today();
  const fail=m=>{ed.err=m;render();};
  if(!d.title.trim())return fail("Give the quest a name.");
  if((d.rep==="days"||d.rep==="weeks")&&!d.days.length)return fail("Pick at least one day for this quest to repeat on.");
  if(d.effort===5&&t.effort!==5&&tasks.filter(x=>!x.done&&x.effort===5).length>=EPIC_CAP)
    return fail(`You already have ${EPIC_CAP} Raid boss quests open. Finish one first, or keep this one at Mini-boss.`);
  const nt=Object.assign({},t,{title:d.title.trim().slice(0,140),effort:d.effort,est:d.est,stat:d.stat});
  const rec=repToRec(d);
  let msg="Quest updated.";
  if(rec){
    const sameSched=t.rec&&recKey(t.rec)===recKey(rec);
    const dueSame=(d.due||"")===(t.due||"");
    if(sameSched&&dueSame){
      nt.rec=Object.assign({},t.rec);
    }else{
      // New schedule or new date: start from the chosen date (never earlier than today) and snap to the schedule.
      const start=d.due&&d.due>td?d.due:td;
      if(rec.type==="every"||rec.type==="weeks")rec.anchor=start;
      nt.rec=rec;nt.due=recFirstOnOrAfter(rec,start);
      if(!sameSched)nt.chain=0;
      msg=`Quest updated. Next due ${fmtDue(nt.due)}.`;
    }
    if(nt.chain==null)nt.chain=0;
    if(d.habit){nt.habit=Object.assign({},t.habit||newHabit(),{at:d.at||null});nt.effort=1;}else delete nt.habit;
  }else{
    delete nt.rec;delete nt.chain;delete nt.lastDone;delete nt.habit;
    nt.due=d.due||null;
    if(t.due&&nt.due&&nt.due>t.due)nt.resched=(t.resched||0)+1;
  }
  tasks=tasks.map(x=>x.id===t.id?nt:x);
  ui.editing=null;
  store.saveTask(nt).catch(writeFailed);
  render();toast(msg);
  if((nt.resched||0)>=3)setTimeout(()=>checkAch(["resched3"]),500);
}
function editPanel(t){
  const ed=ui.editing,d=ed.d,id=t.id;
  const ests=EST_OPTIONS.includes(+d.est)?EST_OPTIONS:EST_OPTIONS.concat(+d.est).sort((a,b)=>a-b);
  const estLbl=m=>m<60?m+" min":(m%60?m+" min":(m/60)+(m===60?" hour":" hours"));
  return `<div class="editbox" id="edit-${id}">
    <div class="field"><label class="label" for="e-title">Quest</label>
      <input type="text" id="e-title" maxlength="140" value="${esc(d.title)}"></div>
    <div class="field"><span class="label" id="e-effLbl">Effort</span>
      <div class="seg" role="radiogroup" aria-labelledby="e-effLbl">${EFFORT.slice(1).map((e,i)=>`<label><input type="radio" name="e-effort" id="e-eff-${i+1}" value="${i+1}" ${d.effort===i+1?"checked":""}><span>${e.n}</span></label>`).join("")}</div></div>
    <div class="row">
      <div class="field"><label class="label" for="e-est">Time estimate</label>
        <select id="e-est">${ests.map(m=>`<option value="${m}" ${m===+d.est?"selected":""}>${estLbl(m)}</option>`).join("")}</select></div>
      <div class="field"><label class="label" for="e-stat">Trains</label>
        <select id="e-stat">${Object.entries(STATS).map(([k,s])=>`<option value="${k}" ${k===d.stat?"selected":""}>${s.n}</option>`).join("")}</select></div>
      <div class="field"><label class="label" for="e-rep">Repeat</label>
        <select id="e-rep">${[["none","Doesn't repeat"],["daily","Every day"],["weekdays","Weekdays"],["days","Certain days of the week"],["every","Every few days"],["weeks","Every few weeks"],["monthly","Monthly"]].map(([v,l])=>`<option value="${v}" ${v===d.rep?"selected":""}>${l}</option>`).join("")}</select></div>
      <div class="field"><label class="label" for="e-due" id="e-dueLbl">${d.rep==="none"?"Due (optional)":"Next due"}</label>
        <input type="date" id="e-due" value="${esc(d.due)}"></div>
    </div>
    <div class="field" id="e-weeksField" ${d.rep==="weeks"?"":"hidden"} style="max-width:200px"><label class="label" for="e-weeks">Every how many weeks</label>
      <input type="number" id="e-weeks" min="2" max="12" value="${esc(d.weeks)}"></div>
    <div class="row" id="e-monthField" ${d.rep==="monthly"?"":"hidden"}>
      <div class="field"><label class="label" for="e-mwhen">Which</label><select id="e-mwhen">${[["1","1st"],["2","2nd"],["3","3rd"],["4","4th"],["-1","Last"],["day","Same date each month"]].map(([v,l])=>`<option value="${v}" ${v===d.mwhen?"selected":""}>${l}</option>`).join("")}</select></div>
      <div class="field" id="e-mdowF" ${d.mwhen==="day"?"hidden":""}><label class="label" for="e-mdow">Day</label><select id="e-mdow">${[1,2,3,4,5,6,0].map(i=>`<option value="${i}" ${String(i)===d.mdow?"selected":""}>${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][i]}</option>`).join("")}</select></div></div>
    <div class="field" id="e-daysField" ${d.rep==="days"||d.rep==="weeks"?"":"hidden"}><span class="label" id="e-daysLbl">On these days</span>
      <div class="seg" role="group" aria-labelledby="e-daysLbl">${[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" name="e-day" id="e-day-${i}" value="${i}" ${d.days.includes(i)?"checked":""}><span>${DOW[i]}</span></label>`).join("")}</div></div>
    <div class="field" id="e-everyField" ${d.rep==="every"?"":"hidden"} style="max-width:200px"><label class="label" for="e-every">Every how many days</label>
      <input type="number" id="e-every" min="2" max="60" value="${esc(d.every)}"></div>
    <div class="field habitfield" id="e-habitField" ${d.rep==="none"?"hidden":""}>
      <span class="label" id="e-kindLbl">What kind of repeat?</span>
      <div class="kindseg" role="radiogroup" aria-labelledby="e-kindLbl">
        <label class="kindopt"><input type="radio" name="e-kind" id="e-routine" value="routine" ${d.habit?"":"checked"}><span><b>🔁 Routine</b><small>A chore on a schedule. Keeps its threat level, goes overdue if skipped.</small></span></label>
        <label class="kindopt"><input type="radio" name="e-kind" id="e-habit" value="habit" ${d.habit?"checked":""}><span><b>🥚 Habit</b><small>Something you're building. Trash mob size, never overdue, forgives one miss.</small></span></label>
      </div>
      <label class="habitat" id="e-habitAtRow" ${d.habit?"":"hidden"}><span class="label">Remind me at (optional)</span> <input type="time" id="e-habitAt" value="${esc(d.at||"")}"></label></div>
    <div class="note" id="e-note"></div>
    ${ed.err?`<div class="err">${esc(ed.err)}</div>`:""}
    <div class="qact"><button class="btn ghost" type="button" data-ecancel>Cancel</button><button class="btn gold" type="button" data-esave>Save changes</button></div>
  </div>`;
}
function editNote(t){
  const d=ui.editing.d;const r=rewardFor(player,{effort:d.habit&&d.rep!=="none"?1:d.effort,est:+d.est},null);
  let n=`Worth ${r.xp} XP after this change.`;
  if(t.rec&&recKey(t.rec)!==recKey(repToRec(d))&&d.rep!=="none")n+=" Changing the schedule restarts its chain.";
  if(d.rep!=="none"&&!t.rec)n+=" The date becomes its first due date.";
  if(d.habit&&d.rep!=="none")n+=t.habit?"":" As a habit it becomes Trash mob size; its XP grows with the chain instead.";
  return n;
}
function wireEdit(card,t){
  const box=card.querySelector(".editbox");if(!box)return;
  const d=ui.editing.d;
  const sync=()=>{
    d.title=$("e-title").value;
    d.effort=+box.querySelector("input[name=e-effort]:checked").value;
    d.est=+$("e-est").value;d.stat=$("e-stat").value;d.rep=$("e-rep").value;d.due=$("e-due").value;
    d.days=[...box.querySelectorAll("input[name=e-day]:checked")].map(i=>+i.value);
    d.every=$("e-every").value;d.habit=$("e-habit").checked;d.at=$("e-habitAt").value;
    d.weeks=$("e-weeks").value;d.mwhen=$("e-mwhen").value;d.mdow=$("e-mdow").value;
    $("e-daysField").hidden=d.rep!=="days"&&d.rep!=="weeks";$("e-everyField").hidden=d.rep!=="every";$("e-weeksField").hidden=d.rep!=="weeks";$("e-monthField").hidden=d.rep!=="monthly";$("e-mdowF").hidden=d.mwhen==="day";$("e-habitField").hidden=d.rep==="none";$("e-habitAtRow").hidden=!d.habit||d.rep==="none";
    $("e-dueLbl").textContent=d.rep==="none"?"Due (optional)":"Next due";
    $("e-note").textContent=editNote(t);
  };
  box.addEventListener("input",sync);box.addEventListener("change",sync);
  $("e-note").textContent=editNote(t);
  box.querySelector("[data-ecancel]").onclick=()=>{ui.editing=null;render();};
  box.querySelector("[data-esave]").onclick=saveEdit;
  box.addEventListener("keydown",e=>{
    if(e.key==="Escape"){ui.editing=null;render();}
    if(e.key==="Enter"&&e.target.id==="e-title"){e.preventDefault();saveEdit();}
  });
}
function deleteQuest(id){
  const t=tasks.find(x=>x.id===id);if(t&&!t.done){bump("abandoned");if(godState()&&godState().id==="hephaestus"&&!/^Example:/.test(t.title||"")){addFavor(-5);toast("Hephaestus hates an unfinished job: −5 favor.","bad");}}
  if(t&&!t.done&&(t.stepXp||t.stepGold)){
    // Abandoning returns what its steps paid, so steps can't be farmed from quests that never get finished.
    player.xp=Math.max(0,player.xp-(t.stepXp||0));player.gold=Math.max(0,player.gold-(t.stepGold||0));
    player.stats[t.stat]=Math.max(0,(player.stats[t.stat]||0)-(t.stepXp||0));
    undoDamage(t.stepXp||0);
    persist();
  }
  tasks=tasks.filter(t=>t.id!==id);ui.confirmDel=null;
  store.deleteTask(id).catch(writeFailed);
  if(t&&!t.done){const quip=say("abandon");toast(`<b>Quest abandoned.</b><br><span class="quip">${esc(quip)}</span>`,"quest");checkAch(["abandon"]);}
  render();
}
function buy(itemId){
  SFX.play("coin");
  const it=SHOP.find(i=>i.id===itemId);if(!it||player.owned.includes(it.id)||player.gold<priceOf(it.price))return;
  player.gold-=priceOf(it.price);player.owned=player.owned.concat(it.id);bump("bought");
  // v3.26.1: bought gear goes into the backpack; it isn't put on unless you tap Wear it. (Its bonus still counts if
  // it's your best in the slot; rings only count while worn.)
  pushEvent(`Bought ${it.n}`);
  persist();render();
  toast(`Bought ${it.n}. It's in your Inventory.${it.slot==="ring"?" Rings only work while you wear them.":""}`,"",()=>equip(it.slot,it.id),"Wear it");checkAch();
}
/* Each gear slot has its own equip sound (sfx/equip-<slot>.mp3); anywhere the clips can't play uses the synth. */
const EQUIP_SND={belt:.9,weapon:.85,armor:.9,head:.9,gloves:1,boots:.9,cape:.9,ring:.85,trinket:.85};
/* A boss shows up: one of five recorded stings at random, never the same one twice in a row. */
let bossSting=0;
// Random boss-arrival sting (sfx/boss-appear-N.mp3), never the same one twice in a row. Add new numbers to the list.
const BOSS_STINGS=[1,2,3,4,5,7,8];
function bossAppear(){let n;do{n=BOSS_STINGS[Math.floor(Math.random()*BOSS_STINGS.length)];}while(n===bossSting&&BOSS_STINGS.length>1);bossSting=n;if(!clip("boss-appear-"+n,.85))SFX.play("hurt");}
/* Tapping a piece of gear to look at it (not equipping it, which has its own per-slot sounds). */
function zoomSound(){if(!clip("card-zoom",.9))SFX.play("tick");}
function selectSound(){if(!clip("select-gear",.8))SFX.play("tick");}
function equipSound(slot){if(!(EQUIP_SND[slot]&&clip("equip-"+slot,EQUIP_SND[slot])))SFX.play("equip");}
function equip(slot,id){
  if(id)equipSound(slot);else if(wearing(player)[slot]&&!clip("unequip",.9))SFX.play("tick"); // back into the backpack
  player.equipped=Object.assign({},wearing(player),{[slot]:id||null});
  persist();render();
}
function buyPotion(){if(player.gold<priceOf(POTION.price))return;SFX.play("coin");player.gold-=priceOf(POTION.price);player.potions++;persist();render();}
function drink(o){if(player.potions<1||player.hp>=maxHp(player))return;if(!quaff(o===true))return;if(!clip("potion-drink",.9))SFX.play("pop");player.potions--;player.hp=Math.min(maxHp(player),player.hp+healAmt(player));bump("potions");persist();render();checkAch();}
function rename(n){n=n.trim().slice(0,40);if(n&&n!==player.name){player.name=n;persist();}ui.editingName=false;render();}
function loadExamples(){
  const td=today();ui.quiet=true;setTimeout(()=>{ui.quiet=false;},0);
  [{title:"Example: Clear out the garage",effort:4,est:120,stat:"STR",due:addDays(td,3)},
   {title:"Example: Reply to the three emails I've been avoiding",effort:2,est:20,stat:"CHA",due:td},
   {title:"Example: Review this month's budget",effort:3,est:45,stat:"INT",due:addDays(td,5)},
   {title:"Example: Water the plants",effort:1,est:5,stat:"STR",due:addDays(td,-1)},
   {title:"Example: Practice for 30 minutes",effort:3,est:30,stat:"DEX",due:td,rec:{type:"daily"}},
   {title:"Example: Go for a walk",effort:2,est:20,stat:"CON",due:td,rec:{type:"days",days:[0,3]}}].forEach(addQuest);
}
function clearLog(){
  const done=tasks.filter(t=>t.done);tasks=tasks.filter(t=>!t.done);
  done.forEach(t=>store.deleteTask(t.id).catch(writeFailed));render();
}

/* ---------- Rendering ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);

function setSync(cls,text){const el=$("sync");if(!el)return;el.className="sync "+cls;el.querySelector("span").textContent=text;el.title=text;
  el.dataset.short=cls==="ok"?"":cls==="saving"?"Saving…":/offline/i.test(text)?"Offline":/loading/i.test(text)?"Loading…":cls==="local"?"This device":"Not saving";}
/* Save status that means it: a change counts as saved when the server has acknowledged it. Writes still in flight
   for more than 1.5 s show "Saving…" (or "Offline", where they wait for a connection and then sync). */
const SYNCQ={n:0,t:null,at:0};
function syncTrack(p){SYNCQ.n++;clearTimeout(SYNCQ.t);SYNCQ.t=setTimeout(syncShow,1500);
  const done=()=>{SYNCQ.n=Math.max(0,SYNCQ.n-1);if(!SYNCQ.n){SYNCQ.at=Date.now();syncShow();}};p.then(done,done);}
function syncShow(){const el=$("sync");if(!el||!/\b(ok|saving)\b/.test(el.className))return;
  if(SYNCQ.n>0)setSync("saving",navigator.onLine?"Saving…":"Offline. Saves will sync when you reconnect");
  else setSync("ok","Synced to your account");}
function syncInfo(){const el=$("sync");if(!el)return;const t=el.querySelector("span").textContent;
  toast(t+(SYNCQ.at?` · last saved ${new Date(SYNCQ.at).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})}`:"")+". Restore points are in Settings → Backup.");}

/* Panels on a side tab you can't see aren't redrawn: they're marked dirty and drawn when their tab opens
   (applyTab → paneFlush). On a phone only the open tab shows; on a wide screen the Quests column plus one side tab.
   The quest board and floor map count as the Quests pane; the boss, mob and rival cards, header, tabs, hotbar and
   ticker always draw (the stage, entrances and hit numbers work off them). */
const PANE_FNS=new Map();const PANE_DIRTY=new Set();
function paneOn(){const t=ui.tab||"quests",phone=window.matchMedia&&matchMedia("(max-width:860px)").matches,side=t==="quests"?(prefs.sideTab||"hero"):t;
  return phone?[t]:["quests",side];} // the panes on screen
function paneSkip(fn,on){const p=PANE_FNS.get(fn);if(!p||p.some(x=>on.includes(x)))return false;PANE_DIRTY.add(fn);return true;}
function paneFlush(){if(!PANE_DIRTY.size)return;const on=paneOn();for(const fn of [...PANE_DIRTY])if(!paneSkip(fn,on)){PANE_DIRTY.delete(fn);try{fn();}catch(e){console.error(fn.name,e);}}}
function render(){
  if(!PANE_FNS.size){[[renderGods,"hero"],[renderBooth,"hero"],[renderRc,"hero"],[renderSheet,"hero"],[renderSpellbook,"hero"],[renderPet,"hero"],[renderParty,"party"],[renderSafe,"safe"],
    [renderRank,"show"],[renderTalk,"show"],[renderAch,"show"],[renderEpisodes,"show"],[renderLog,"show"],[renderAccuracy,"show"],[renderInsights,"show"],[renderInv,"loot"],[renderRewards,"loot"],[renderShop,"loot"],[renderBoxes,["loot","safe"]],[renderBoard,"quests"],[renderMap,"quests"]]
    .forEach(([f,p])=>PANE_FNS.set(f,[].concat(p)));
    if(window.matchMedia)try{matchMedia("(max-width:860px)").addEventListener("change",paneFlush);}catch(e){}}
  const ae=document.activeElement;const aeId=ae&&ae.id;const sel=ae&&typeof ae.selectionStart==="number"?ae.selectionStart:null;
  if(loadedP&&loadedT&&playerExists&&!ui.inTick){ui.inTick=true;try{systemsTick();}catch(e){console.error("systemsTick",e);}ui.inTick=false;}
  try{goldWatch();renderPurse();}catch(e){}
  if(loadedP&&playerExists)try{spellTick();}catch(e){console.error("spellTick",e);}
  try{partySync();}catch(e){console.error("partySync",e);}
  try{gcalSoon();}catch(e){}
  const st=staged(),fxRects=st?null:fxSnap(),on=paneOn();
  // Each panel draws independently, so a bug in one can't blank the others.
  for(const fn of [renderTheme,renderMobAlert,renderRivalAlert,renderAchInbox,renderGods,renderParty,renderIdeas,renderTabs,renderHeader,renderBooth,renderRc,renderSafe,renderRank,renderEpBanner,renderSheet,renderSpellbook,renderPet,renderBestiary,renderInv,renderTalk,renderMap,renderBoxes,renderAch,renderEpisodes,renderBoss,renderRewards,renderShop,renderBoard,renderLog,renderAccuracy,renderInsights,renderBackup,renderTicker,renderHotbar]){if(st&&STAGE_FROZEN.has(fn))continue;if(paneSkip(fn,on))continue;try{fn();}catch(e){console.error(fn.name,e);}}
  if(aeId){const el=$(aeId);if(el&&el!==document.activeElement){el.focus();try{if(sel!=null)el.setSelectionRange(sel,sel);}catch(e){}}}
  if(!st)try{fxTick(fxRects);}catch(e){console.warn("fx",e);}
  try{entrWatch();}catch(e){console.warn("entr",e);}
  try{rpTick();}catch(e){}
  try{guideTick();}catch(e){}
  tourTick();
  try{pushTouch();}catch(e){}
  try{pushSummary();}catch(e){}
}