/* ---------- Home-screen shortcuts and sharing into the app (v3.25.0) ----------
   manifest.webmanifest: long-press the app icon for "New quest" (?go=add) or "What's due" (?go=due); sharing text or a
   link from another app to The Crawl opens it with ?st=title&sx=text&su=url, which lands in the quest box to edit.
   Runs once, after the save loads. Only removes its own parameters (?join= and ?open= are partyFromLink's). */
function shareTitle(st,sx,su){
  let t=String(sx||"").trim();const url=String(su||"").trim()||((t.match(/https?:\/\/\S+/)||[])[0]||"");
  if(url)t=t.replace(url,"").trim();
  if(!t)t=String(st||"").trim();
  if(!t&&url){try{const u=new URL(url);t=u.hostname.replace(/^www\./,"")+(u.pathname.length>1?u.pathname.replace(/\/$/,""):"");}catch(e){t=url;}}
  t=t.replace(/\s+/g," ").replace(/^["“]|["”]$/g,"").trim();
  if(url&&t.length+url.length+3<=140&&!t.includes(url))t+=" — "+url;
  return t.slice(0,140);
}
function launchFromLink(){
  let q;try{q=new URLSearchParams(location.search);}catch(e){return;}
  const go=q.get("go"),st=q.get("st"),sx=q.get("sx"),su=q.get("su");
  if(!go&&st==null&&sx==null&&su==null)return;
  ["go","st","sx","su"].forEach(k=>q.delete(k));
  try{history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:""));}catch(e){}
  // Quiet start stays on, so opening-time popups wait in the 📬 pill instead of covering the box.
  const box=()=>{setTab("quests");render();const i=$("q-title");return i;};
  setTimeout(()=>{
    if(go==="due"){setTab("quests");render();voiceAnswer("Today's board",true);return;}
    const i=box();if(!i)return;
    if(st!=null||sx!=null||su!=null){const t=shareTitle(st,sx,su);if(t){i.value=t;i.dispatchEvent(new Event("input",{bubbles:true}));}
}
    i.scrollIntoView({block:"center"});i.focus();
  },350);
}
function partyFromLink(){
  try{const op=new URLSearchParams(location.search).get("open");if(op){history.replaceState(null,"",location.pathname);setTimeout(()=>{if(op==="quests"){setTab("quests");render();}else openPartyView(op);},300);}}catch(e){}
  try{const q=new URLSearchParams(location.search).get("join");if(!q)return;
    ui.ptCode=q.toUpperCase().slice(0,12);history.replaceState(null,"",location.pathname);setTab("party");}catch(e){}
}

/* ---------- Drawing ---------- */
function ago(ms){const m=Math.round((Date.now()-ms)/6e4);return m<1?"just now":m<60?m+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago";}
function miniAvatar(c){
  const eq=Object.assign({scene:avScene()},c.wear||{},c.look?{look:c.look}:{},rcLook(c),c.pet&&PETS[c.pet]?{pet:c.pet}:{},c.win&&c.win>Date.now()?{pose:"victory",expr:"happy"}:{});
  const k=JSON.stringify(eq);let v=avCache.get(k);
  if(!v){try{v=avatarSVG(eq);}catch(e){v="";}avCache.set(k,v);if(avCache.size>40)avCache.delete(avCache.keys().next().value);}
  return v;
}
/* A collapsible Party-tab section. Open/closed is remembered per device; key changes (e.g. a new week, a slain boss) reset to the default. */
function ptSec(key,title,sum,body,defOpen,cls,peek){
  const st=(prefs.ptSec||{})[key],open=st==null?defOpen:st;
  return `<div class="pt-sec${open?" open":""}${cls?" "+cls:""}"><button type="button" class="pt-sech" data-ptsec="${esc(key)}" aria-expanded="${open}"><span class="label">${esc(title)}</span><span class="pt-secsum">${sum}</span><span class="pt-chev" aria-hidden="true">▾</span></button>${open?`<div class="pt-secb">${body}</div>`:peek?`<div class="pt-peek">${peek}</div>`:""}</div>`;
}
function rfSummary(){
  const r=rfState();if(!r)return "";
  if(r.pos===RF_LAIR)return "You're in the lair";
  if(r.tgt==null||r.tgt===r.pos)return "Standing still";
  const p=rfPath(rfMaze(r.code,r.wk).adj,r.pos,r.tgt),n=p?p.length-1:0,ra=rfRally();
  return `${n} quest${n===1?"":"s"} to ${r.tgt===RF_LAIR?"the lair":ra&&r.tgt===ra.cell?"the rally flag":"your marker"}`;
}
/* Party listening and publishing run on every render, whichever tab is open (v3.27.0). They used to live in
   renderParty, which hidden tabs skip on phones, so a crew's view of you went stale until you opened the Party tab. */
function partySync(){
  if(!(fb&&loadedP&&loadedT))return;
  if(!ui.partyLinked){ui.partyLinked=true;partyFromLink();}
  const want=player.party&&player.party.code;
  if(want&&(!party||party.code!==want))partyListen(want);
  else if(!want&&party)partyStop();
  if(party)partyPublish();
}
function renderParty(){
  const el=$("party");if(!el)return;
  {const h=$("ptH2");if(h)h.innerHTML=`Party${party&&party.doc?` <span class="pt-hname">(${esc(party.doc.name||"Party")})</span>`:""}`;}
  if(!fb){el.innerHTML=`<p class="muted">Party mode is part of the hosted version of The Crawl, where everyone signs in with Google.</p>`;return;}
  if(!loadedP){el.innerHTML=`<p class="muted">Opening…</p>`;return;}
  const err=ui.partyErr?`<div class="err">${esc(ui.partyErr)}</div>`:"";
  if(!party){
    el.innerHTML=`<p class="muted pt-intro">Team up with up to ${PARTY_MAX-1} friends. Your crew sees your level, floor, streak and how many quests you clear each day, never what the quests are.</p>
      <ul class="pt-rules"><li><b>Party buff:</b> when everyone clears at least one quest in a day, the whole party gets +${Math.round(PARTY_BUFF*100)}% XP the next day.</li>
      <li><b>Weekly raid boss:</b> every quest you clear hits it for the XP you earned. Take it down by Sunday night and everyone who landed a hit gets a Gold Box.</li>
      <li><b>Feed:</b> level ups, big loot and cleared floors show up for the crew to cheer. You can nudge a quiet crewmate once a day.</li></ul>
      <div class="pt-forms">
        <form class="pt-form" id="ptJoinForm" autocomplete="off"><label class="label" for="ptCode">Join with a code</label>
          <div class="pt-row"><input type="text" id="ptCode" maxlength="12" placeholder="ABCD-2345" value="${esc(ui.ptCode||"")}" autocapitalize="characters" spellcheck="false"><button class="btn gold" type="submit"${ui.partyBusy?" disabled":""}>Join</button></div></form>
        <form class="pt-form" id="ptNewForm" autocomplete="off"><label class="label" for="ptName">Or start a new party</label>
          <div class="pt-row"><input type="text" id="ptName" maxlength="40" placeholder="Party name (optional)" value="${esc(ui.ptName||"")}"><button class="btn" type="submit"${ui.partyBusy?" disabled":""}>Start</button></div></form>
      </div>${err}`;
    $("ptCode").oninput=e=>{ui.ptCode=e.target.value;};$("ptName").oninput=e=>{ui.ptName=e.target.value;};
    $("ptJoinForm").onsubmit=e=>{e.preventDefault();ui.ptCode=$("ptCode").value;partyJoin();};
    $("ptNewForm").onsubmit=e=>{e.preventDefault();ui.ptName=$("ptName").value;partyCreate();};
    return;
  }
  if(!party.doc){el.innerHTML=`<p class="muted">Opening your party…</p>`;return;}
  const me=myUid(),mem=partyMembers(),td=today(),wk=weekOf(td);
  const r=raidState(wk);const daysLeft=7-Math.round((new Date(td+"T12:00:00")-new Date(wk+"T12:00:00"))/864e5);
  const left=Math.max(0,r.hp-r.tot),pct=Math.round(left/r.hp*100);
  const cards=mem.map(uid=>({uid,c:cardOf(uid)})).filter(x=>x.c);
  const todayDone=cards.filter(x=>(x.c.days||{})[td]>0).length;
  const pb=player.pbuff&&player.pbuff.d===td?player.pbuff:null;
  let buff;
  const bp=Math.round(PARTY_BUFF*100);
  if(pb&&pb.on)buff=`<div class="pt-buff on" title="Everyone cleared a quest yesterday."><b>⚡ Party buff: +${bp}% XP today</b> <span class="muted">· ${todayDone} of ${cards.length} quested today</span></div>`;
  else buff=`<div class="pt-buff" title="If everyone clears a quest today, the whole party gets +${bp}% XP tomorrow.${pb&&pb.of>=2?` Yesterday: ${pb.done} of ${pb.of}.`:""}"><b>${todayDone} of ${cards.length}</b> quested today <span class="muted">· all in = +${bp}% XP tomorrow</span></div>`;
  const contrib=Object.entries(r.per).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const maxC=contrib.length?contrib[0][1]:1;
  const spread=cards.length>1?`<div class="tc-spread" role="list" aria-label="Your party as a spread of cards">${cards.map(({uid,c})=>`<button type="button" role="listitem" class="tc-mini${uid===me?" me":""}" data-zcrew="${esc(uid)}" aria-label="${esc(c.name||"Crawler")}, level ${c.lvl||1}, up close"><span class="tc-num">${roman(c.lvl||1)}</span><span class="tc-art">${miniAvatar(c)}</span><span class="tc-nm">${esc(c.name||"Crawler")}</span><span class="tc-sub">${esc(cardName(c,c.lvl||1))}</span></button>`).join("")}</div>`:"";
  const roster=cards.map(({uid,c})=>{
    const n=(c.days||{})[td]||0;let mia=true;for(let i=0;i<PARTY_MIA_DAYS;i++)if((c.days||{})[addDays(td,-i)]){mia=false;break;}
    const nudged=player.nudged&&player.nudged.d===td&&player.nudged.u.includes(uid);
    const cls=CLASSES.find(x=>x.id===c.cls);
    return `<div class="pt-mrow${uid===me?" me":""}"><div class="pt-mav zoomable" data-zcrew="${esc(uid)}" role="button" tabindex="0" aria-label="${esc(c.name||"Crawler")} up close">${miniAvatar(c)}</div>
      <div class="pt-minfo"><div class="pt-who"><b>${esc(c.name||"Crawler")}</b>${skullsOf(skullsFor(uid))}${uid===me?` <span class="muted">(you)</span>`:""}</div>
        <div class="pt-meta">Lv ${c.lvl||1}${cls?` ${esc(cls.n)}`:""} · Floor ${c.floor||1}${c.streak>1?` · 🔥 ${c.streak}`:""}${c.hb?` · <span class="pt-hab" title="Habits: ${c.hb.n}, longest chain ${c.hb.best}${c.hb.left?`, ${c.hb.left} still to do today`:", all done today"}">🥚 ${c.hb.best}${c.hb.left?` <i>${c.hb.left} left</i>`:" ✔"}</span>`:""}</div>
        <div class="pt-today${n?" yes":""}">${n?`✔ ${n} quest${n===1?"":"s"} today`:mia&&uid!==me?"Missing in action":"No quests yet today"}</div></div>
      <div class="pt-cbtns"><button class="btn ghost sm" type="button" data-inspect="${esc(uid)}">${uid===me?"My gear":"Gear"}</button>${uid!==me?`<button class="btn ghost sm" type="button" data-trade="${esc(uid)}" aria-label="Trade">🎁</button>`:""}${uid!==me&&(!n||(c.hb&&c.hb.left))?`<button class="btn ghost sm" type="button" data-nudge="${esc(uid)}"${nudged?" disabled":""}>${nudged?"Nudged":"Nudge"}</button>`:""}</div></div>`;}).join("");
  const fp=ui.feedPrev,isNew=f=>fp!=null&&f.uid!==me&&f.at>fp,nNew=party.feed.slice(0,25).filter(isNew).length;
  const feed=party.feed.slice(0,25).map(f=>{const ch=Object.keys(f.cheers||{}).length,mine=(f.cheers||{})[me];
    return `<li class="pt-ev k-${esc(f.kind||"")}${isNew(f)?" new":""}"><div>${isNew(f)?`<span class="pt-new">New</span> `:""}<b>${esc(f.uid===me?"You":f.name||"Crawler")}</b> ${esc(f.uid===me?String(f.text||"").replace(/^hit /,"hit "):f.text||"")}<span class="pt-ago">${ago(f.at||0)}</span></div>
      ${f.uid!==me&&f.kind!=="leave"?`<button type="button" class="pt-cheer${mine?" on":""}" data-cheer="${esc(f.id)}" aria-pressed="${mine?"true":"false"}" aria-label="Cheer">🔥${ch?` ${ch}`:""}</button>`:ch?`<span class="pt-cheer static">🔥 ${ch}</span>`:""}</li>`;}).join("")||`<li class="muted">Nothing yet. Clear a quest and get the show started.</li>`;
  const cu=chatUnseen(),view=ui.ptView||"crew",fu=view==="chat"?feedUnseen():0;
  const seg=`<div class="pt-seg" role="tablist"><button type="button" role="tab" data-ptview="crew" class="${view==="crew"?"on":""}" aria-selected="${view==="crew"}"${fu?` aria-label="Crew, ${fu} new update${fu===1?"":"s"}"`:""}>Crew${fu?` <span class="pt-badge">${fu}</span>`:""}</button><button type="button" role="tab" data-ptview="chat" class="${view==="chat"?"on":""}" aria-selected="${view==="chat"}">Chat${cu?` <span class="pt-badge">${cu}</span>`:""}</button></div>`;
  if(view==="chat"){
    const box0=$("chatBox"),atBottom=!box0||box0.scrollHeight-box0.scrollTop-box0.clientHeight<40,keepTop=box0?box0.scrollTop:0;
    el.innerHTML=`${seg}${chatHTML()}`;
    el.querySelectorAll("[data-ptview]").forEach(b=>b.onclick=()=>{ui.ptView=b.dataset.ptview;if(ui.ptView==="chat")markChatSeen();else markFeedSeen();render();});
    // Re-rendering rebuilds the chat box: stick to the newest message if you were there, otherwise stay exactly where you were
    const box=$("chatBox");if(box)box.scrollTop=atBottom?box.scrollHeight:keepTop;
    $("ptChatIn").oninput=e=>{ui.chatDraft=e.target.value;};
    $("ptChatForm").onsubmit=e=>{e.preventDefault();ui.chatDraft=$("ptChatIn").value;partyChatSend();};
    el.querySelectorAll("[data-cdel]").forEach(b=>b.onclick=()=>partyChatDelete(b.dataset.cdel));
    el.querySelectorAll("[data-react]").forEach(b=>b.onclick=()=>partyChatReact(b.dataset.react,b.dataset.rk));
    el.querySelectorAll("[data-reactopen]").forEach(b=>b.onclick=()=>{ui.reactOpen=ui.reactOpen===b.dataset.reactopen?null:b.dataset.reactopen;render();});
    wireNotifyCtl();updateTitle();
    if(cu&&ui.tab==="party")markChatSeen();
    return;
  }
  const chargeHTML=stormOn(wk)&&!r.dead?(()=>{const ch=mem.map(uid=>({uid,c:cardOf(uid)})).filter(x=>x.c&&x.c.wk===wk&&(x.c.chg||0)>0);
    return ch.length?`<div class="pt-charge">⚡ Charge waiting: ${ch.map(x=>`${esc(x.uid===me?"You":x.c.name||"Crawler")} <b>${x.c.chg}</b>`).join(" · ")}</div>`:"";})():"";
  const raidBody=`<div class="pt-raid">
      <div class="pt-raidart bossart${r.dead?" slain":""}" id="ptRaidArt" role="button" tabindex="0" aria-label="${esc(r.boss.n)}: tap to enlarge">${bossSVG(r.boss.n,r.dead,{art:r.boss.art,num:"raid"})}${r.dead?`<div class="vstamp still" aria-hidden="true">Slain</div>`:""}<span class="pt-zoom" aria-hidden="true">⤢</span></div>
      <div class="pt-raidinfo"><h3>${esc(r.boss.n)}</h3><p class="muted">${esc(r.boss.line)}</p>
        <div class="pt-hp" role="img" aria-label="${left} of ${r.hp} HP left"><i style="width:${pct}%"></i></div>
        <div class="pt-hpnum">${r.dead?"<b>Defeated!</b> Everyone who landed a hit gets a Gold Box.":`${left.toLocaleString()} / ${r.hp.toLocaleString()} HP · ${daysLeft} day${daysLeft===1?"":"s"} left`}</div>
        ${contrib.length?`<ul class="pt-dmg">${contrib.map(([uid,v])=>{const c=cardOf(uid);return `<li><span>${esc(uid===me?"You":c&&c.name||"Crawler")}</span><i style="width:${Math.max(4,Math.round(v/maxC*100))}%"></i><b>${v.toLocaleString()}</b></li>`;}).join("")}</ul>`:`<p class="muted" style="font-size:14px">No hits yet this week. ${stormOn(wk)?"Damage only lands in the lair: walk there on the raid floor below. Quests on the way store half their damage as ⚡ Charge.":"Every quest you clear does damage equal to its XP."}</p>`}
        ${chargeHTML}
      </div></div>`;
  const myHit=r.per[me]||0;
  const raidSum=r.dead?`<b class="pt-slain">Slain</b> · Gold Box for every hitter${myHit?` · you hit ${myHit.toLocaleString()}`:""}`:`${pct}% HP left · ${daysLeft} day${daysLeft===1?"":"s"} left${myHit?` · you ${myHit.toLocaleString()}`:""}`;
  const cr=crewRanks(wk),crTop=Math.max(0,...cr.filter(x=>!x.pending).map(x=>x.s));
  const standBody=cr.length<2?"":`<ol class="pt-stand">${cr.map((x,i)=>x.pending?`<li class="pend"><span class="ps-pos">–</span><span class="ps-dot" style="background:${x.col}"></span><b>${esc(x.n)}${skullsOf(x.sk)}</b><span class="muted ps-why">${x.pending==="old"?"Needs to open the latest version":"Hasn't played this week yet"}</span></li>`
        :`<li class="${x.me?"me":""}"><span class="ps-pos">${i===0&&x.s>0?"👑":"#"+(i+1)}</span><span class="ps-dot" style="background:${x.col}"></span><b>${esc(x.n)}${skullsOf(x.sk)}</b><span class="muted">Floor ${x.f||1}</span><i style="width:${crTop?Math.max(3,Math.round(x.s/crTop*100)):3}%"></i><span class="num">${x.s.toLocaleString()}</span></li>`).join("")}</ol>
        <div class="muted" style="font-size:14px">Boss damage on this week's floor. Crewmates also appear on your Crawler rankings in the Show tab.</div>`;
  const myRank=cr.filter(x=>!x.pending).findIndex(x=>x.me),lead=cr.find(x=>!x.pending&&x.s>0);
  const standSum=lead?`👑 ${esc(lead.me?"You":lead.n)}${myRank>0?` · you're #${myRank+1}`:""}`:"No hits yet";
  const floorBody=raidFloorHTML(),hunts=rivalCrewHTML();
  el.innerHTML=seg+`${err}${hunts?`<div class="pt-alerts">${hunts}</div>`:""}
    ${buff}
    ${ptSec("raid-"+wk+(r.dead?"-d":""),"Weekly raid boss",raidSum,raidBody,!r.dead,"sec-raid",chargeHTML)}
    ${chargeHTML?`<div class="pt-chargeout">${chargeHTML}</div>`:""}
    ${floorBody?ptSec("floor","Raid floor",rfSummary(),floorBody,true):""}
    ${standBody?ptSec("stand","This week's standings",standSum,standBody,true):""}
    ${ptSec("crew","Crew",`${cards.length} crawler${cards.length===1?"":"s"}${hunts?" · ⚔ one's being hunted":""}`,`${spread}<div class="pt-mlist">${roster}</div><div class="muted" style="font-size:14px;margin-top:6px">Tap a face for the full card.</div>`,true)}
    ${(()=>{const at=party.feed[0]&&party.feed[0].at||0,fresh=Date.now()-at<864e5;
      // new updates open the feed and say so (its own remembered open/closed key, so a collapsed feed still shows news)
      return ptSec("feed"+(nNew?"-new":fresh?"":"-quiet"),"Party feed",nNew?`<b class="pt-newsum">${nNew} new</b>${at?` · latest ${ago(at)}`:""}`:at?`latest ${ago(at)}`:"quiet",`<ul class="pt-feed">${feed}</ul>`,fresh||!!nNew);})()}
    <div class="pt-foot">
      <div class="pt-head">${ui.partyRenaming?`<form id="ptRenameForm" class="pt-row"><input type="text" id="ptRename" maxlength="40" value="${esc(ui.ptRename||party.doc.name||"")}"><button class="btn sm" type="submit">Save</button></form>`
        :`<span class="label">Invite your crew</span><button class="linkbtn" type="button" id="ptRenameBtn">Rename party</button>`}
      <div class="pt-codebar"><span class="pt-code">${esc(party.code)}</span><span class="muted">${mem.length} of ${PARTY_MAX}</span><button class="btn gold sm" type="button" id="ptInvite">Copy invite link</button></div>
      ${ui.partyLink?`<input type="text" class="pt-link" readonly value="${esc(ui.partyLink)}">`:""}</div>
    <div class="pt-leave">${ui.partyLeaveAsk?`<span>Leave ${esc(party.doc.name||"the party")}? Your own progress stays.</span><button class="btn sm" type="button" id="ptLeaveYes">Leave</button><button class="btn ghost sm" type="button" id="ptLeaveNo">Stay</button>`
      :`<button class="linkbtn" type="button" id="ptLeave">Leave party</button>`}</div></div>`;
  el.querySelectorAll("[data-ptsec]").forEach(b=>b.onclick=()=>{const k=b.dataset.ptsec,o=b.getAttribute("aria-expanded")!=="true";prefs.ptSec=Object.assign({},prefs.ptSec,{[k]:o});savePrefs();render();});
  const on=(id,f)=>{const x=$(id);if(x)x.onclick=f;};
  on("ptInvite",partyInvite);on("ptRenameBtn",()=>{ui.partyRenaming=true;ui.ptRename=party.doc.name||"";render();const i=$("ptRename");if(i){i.focus();i.select();}});
  const rf=$("ptRenameForm");if(rf){rf.onsubmit=e=>{e.preventDefault();ui.ptRename=$("ptRename").value;partyRename();};$("ptRename").oninput=e=>{ui.ptRename=e.target.value;};}
  on("ptLeave",()=>{ui.partyLeaveAsk=true;render();});on("ptLeaveNo",()=>{ui.partyLeaveAsk=false;render();});on("ptLeaveYes",partyLeave);
  el.querySelectorAll("[data-cheer]").forEach(b=>b.onclick=()=>partyCheer(b.dataset.cheer));
  el.querySelectorAll("[data-nudge]").forEach(b=>b.onclick=()=>partyNudge(b.dataset.nudge));
  el.querySelectorAll("[data-rvhelp]").forEach(b=>b.onclick=()=>rivalHelp(b.dataset.rvhelp));
  el.querySelectorAll("[data-zhunt]").forEach(b=>{b.onclick=()=>zoomCrewRival(b.dataset.zhunt);b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomCrewRival(b.dataset.zhunt);}};});
  el.querySelectorAll("[data-zcrew]").forEach(b=>{b.onclick=()=>zoomCrew(b.dataset.zcrew);b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomCrew(b.dataset.zcrew);}};});
  {const ra=$("ptRaidArt");if(ra){ra.onclick=openRaidBoss;ra.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openRaidBoss();}};}}
  el.querySelectorAll("[data-ptview]").forEach(b=>b.onclick=()=>{ui.ptView=b.dataset.ptview;if(ui.ptView==="chat")markChatSeen();else markFeedSeen();render();});
  el.querySelectorAll("[data-inspect]").forEach(b=>b.onclick=()=>openInspect(b.dataset.inspect));
  el.querySelectorAll("[data-trade]").forEach(b=>b.onclick=()=>openTradeWith(b.dataset.trade,null));
  wireRaidFloor(el);
  if(ui.inspect)renderInspect();
  updateTitle();
}

/* ---------- Raid floor (party) ----------
   A shared 7×7 maze for the party, new each Monday, with the weekly raid boss's lair at the center.
   Every crawler starts at their own edge room, picks a room to head for (the lair by default), and each finished
   quest walks them one step along the shortest route. The maze is generated from the party code and week,
   so every device draws the same one; positions, revealed rooms and rally flags travel on each member's card.
   Crawlers sharing a room lend each other a small class aura; standing in the lair together adds 25% raid damage. */
const RF_N=7,RF_LAIR=24,RF_LAIR_BONUS=.25;
const RF_COLORS=["#d6455b","#8fb8c8","#d4ad55","#9cc27a","#ab8fd6","#ff8a1f"];
const AURAS={
  berserker:{n:"War Cry",d:"+5% boss damage",dmg:.05},necro:{n:"Grave Pact",d:"+10% XP on overdue quests",od:.10},
  monk:{n:"Morning Bell",d:"+10% XP on the first quest of the day",first:.10},rogue:{n:"Quick Hands",d:"+10% gold on quests of 15 minutes or less",quick:.10},
  paladin:{n:"Shield Wall",d:"mobs can't bite you",shield:1},warlock:{n:"Deadline Sigil",d:"+5% XP on quests finished by their due date",ontime:.05},
  druid:{n:"Regrowth",d:"+3 HP per quest",hp:3},ranger:{n:"Spotter",d:"+5% XP on on-target quests",target:.05},
  hunter:{n:"Tracker",d:"+10% gold",gold:.10},bard:{n:"Hype Man",d:"+20% viewers",view:.2},cleric:{n:"Field Medic",d:"+5 HP per quest",hp:5},
  none:{n:"Strength in Numbers",d:"+3% XP",xp:.03}};
const rfMazeCache=new Map();
function rfMaze(code,wk){
  const key=code+"|"+wk;let m=rfMazeCache.get(key);if(m)return m;
  const r=srand("raid|"+key),N=RF_N,adj=Array.from({length:N*N},()=>new Set());
  const nb=i=>{const x=i%N,y=Math.floor(i/N),o=[];if(x>0)o.push(i-1);if(x<N-1)o.push(i+1);if(y>0)o.push(i-N);if(y<N-1)o.push(i+N);return o;};
  const seen=new Set([RF_LAIR]),st=[RF_LAIR];
  while(st.length){const c=st[st.length-1],opts=nb(c).filter(n=>!seen.has(n));if(!opts.length){st.pop();continue;}
    const n=opts[Math.floor(r()*opts.length)];adj[c].add(n);adj[n].add(c);seen.add(n);st.push(n);}
  let extra=0;for(let t=0;t<300&&extra<14;t++){const c=Math.floor(r()*N*N),o=nb(c),n=o[Math.floor(r()*o.length)];if(!adj[c].has(n)){adj[c].add(n);adj[n].add(c);extra++;}}
  m={adj:adj.map(s=>[...s])};rfMazeCache.set(key,m);return m;
}
function rfSpawn(uid,wk){const e=[];for(let i=0;i<RF_N*RF_N;i++){const x=i%RF_N,y=Math.floor(i/RF_N);if(!x||!y||x===RF_N-1||y===RF_N-1)e.push(i);}return e[hashStr("spawn|"+uid+"|"+wk)%e.length];}
function rfPath(adj,a,b){if(a===b)return [a];const prev=new Map([[a,-1]]),q=[a];
  while(q.length){const c=q.shift();for(const n of adj[c])if(!prev.has(n)){prev.set(n,c);if(n===b){const p=[b];let x=c;while(x!==-1){p.unshift(x);x=prev.get(x);}return p;}q.push(n);}}return null;}
/* This crawler's raid-floor state for the current week, reset each Monday or on joining a new party. */
function rfState(){
  if(!fb||!player||!player.party||!player.party.code)return null;
  const wk=weekOf(today()),code=player.party.code,me=myUid();let r=player.raid;
  if(!r||r.wk!==wk||r.code!==code){const sp=rfSpawn(me,wk),adj=rfMaze(code,wk).adj;r=player.raid={wk,code,pos:sp,tgt:RF_LAIR,rv:[sp].concat(adj[sp]),met:{},rally:null};}
  return r;
}
function rfReveal(r,c){const adj=rfMaze(r.code,r.wk).adj,s=new Set(r.rv||[]);s.add(c);adj[c].forEach(n=>s.add(n));r.rv=[...s];}
function rfCrew(){const r=rfState();if(!r||!party)return [];const out=[],mem=partyMembers();
  mem.forEach((uid,i)=>{if(uid===myUid())return;const c=party.cards[uid];if(c&&c.rw===r.wk&&c.rpos!=null)out.push({uid,i,pos:c.rpos,cls:c.cls||null,name:c.name||"Crawler",rv:c.rv||[],rally:c.rally||null});});
  return out;}
function rfRoommates(){const r=rfState();return r?rfCrew().filter(c=>c.pos===r.pos):[];}
function auraFx(t,onTarget){
  const z={xp:0,gold:0,dmg:0,hp:0,view:0,shield:false,list:[]};
  let mates=[];try{mates=rfRoommates();}catch(e){}
  const td=today();
  for(const c of mates){const a=AURAS[c.cls]||AURAS.none;z.list.push(Object.assign({who:c.name},a));
    z.xp+=a.xp||0;z.dmg+=a.dmg||0;z.gold+=a.gold||0;z.hp+=a.hp||0;z.view+=a.view||0;if(a.shield)z.shield=true;
    if(t){if(a.od&&isLate(t,td))z.xp+=a.od;if(a.first&&player.lastDoneDate!==td)z.xp+=a.first;if(a.quick&&t.est>0&&t.est<=15)z.gold+=a.quick;
      if(a.ontime&&t.due&&t.due>=td)z.xp+=a.ontime;if(a.target&&onTarget)z.xp+=a.target;}}
  z.xp=Math.min(.10,z.xp);z.gold=Math.min(.20,z.gold);z.dmg=Math.min(.10,z.dmg);z.hp=Math.min(10,z.hp);z.view=Math.min(.4,z.view);
  return z;
}
function rfLairCount(){const r=rfState();return r?rfCrew().filter(c=>c.pos===RF_LAIR).length:0;}
function rfLairCrew(){const r=rfState();return !!r&&r.pos===RF_LAIR&&rfCrew().some(c=>c.pos===RF_LAIR);}
/* One finished quest: a step toward your target, then say hello to anyone you've walked in on. */
function raidStep(){
  const r=rfState();if(!r)return [];const out=[],adj=rfMaze(r.code,r.wk).adj;
  if(r.tgt!=null&&r.tgt!==r.pos){const p=rfPath(adj,r.pos,r.tgt);
    if(p&&p.length>1){r.pos=p[1];rfReveal(r,r.pos);bump("raidSteps");
      if(r.pos===r.tgt)out.push(r.tgt===RF_LAIR?(stormOn(r.wk)?"You reached the raid lair. Your raid damage now lands, and every crewmate in here with you adds 10%.":"You reached the raid lair. Stand here with your crew for +25% raid damage."):"You reached your marker.");}}
  for(const c of rfRoommates()){if(r.met&&r.met[c.uid])continue;r.met=Object.assign({},r.met||{},{[c.uid]:1});bump("regroups");
    const a=AURAS[c.cls]||AURAS.none;out.push(`You found ${c.name}! ${a.n}: ${a.d} while you share a room.`);
    partyPost("meet",`regrouped with ${c.name} on the raid floor`,"meet-"+r.wk+"-"+[myUid(),c.uid].sort().join("-"));}
  return out;
}
function rfRally(){const r=rfState();if(!r)return null;let best=r.rally&&r.rally.wk===r.wk?Object.assign({who:"You",mine:true},r.rally):null;
  for(const c of rfCrew())if(c.rally&&c.rally.wk===r.wk&&(!best||c.rally.at>best.at))best=Object.assign({who:c.name},c.rally);return best;}
function rfSetTarget(cell){const r=rfState();if(!r)return;r.tgt=cell;persist();partyPublish();render();}
function rfPlantRally(){const r=rfState();if(!r)return;r.rally={cell:r.pos,at:Date.now(),wk:r.wk};partyPost("rally","planted a rally flag on the raid floor");
  persist();partyPublish(true);render();toast("Rally flag planted. Your crew can tap Join rally to head your way.");}
function rfColor(uid){const i=partyMembers().indexOf(uid);return RF_COLORS[(i<0?0:i)%RF_COLORS.length];}
function raidFloorHTML(){
  const r=rfState();if(!r)return "";
  const adj=rfMaze(r.code,r.wk).adj,crew=rfCrew(),me=myUid();
  const known=new Set(r.rv||[]);crew.forEach(c=>{(c.rv||[]).forEach(i=>known.add(i));known.add(c.pos);});known.add(r.pos);
  const S=40,P=6,W=RF_N*S+P*2,K="#2a1c10",cxy=i=>[P+(i%RF_N)*S+S/2,P+Math.floor(i/RF_N)*S+S/2];
  const path=r.tgt!=null?rfPath(adj,r.pos,r.tgt):null,rally=rfRally();
  let s=`<svg class="rfmap" viewBox="0 0 ${W} ${W}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Raid floor map"><defs>${MAP_HATCH("rp")}</defs>`+mapParchment(W,W,"rp","raid"+r.wk+r.code);
  const tilt=mapRand("rtilt"+r.wk+r.code),ang=[...Array(RF_N*RF_N)].map(()=>((tilt()*2-1)*2.4).toFixed(1));
  for(let i=0;i<RF_N*RF_N;i++)for(const n of adj[i])if(n>i&&known.has(i)&&known.has(n)){const [a,b]=cxy(i),[x,y]=cxy(n);s+=`<path d="M${a} ${b} L${x} ${y}" stroke="#3a2814" stroke-width="7" stroke-linecap="round"/><path d="M${a} ${b} L${x} ${y}" stroke="#e6d2a2" stroke-width="2.8" stroke-linecap="round"/>`;}
  if(path&&path.length>1)s+=`<path d="${path.map((c,j)=>{const [x,y]=cxy(c);return (j?"L":"M")+x+" "+y;}).join(" ")}" fill="none" stroke="#e8283c" stroke-width="2.4" stroke-dasharray="4 4" opacity=".8"/>`;
  for(let i=0;i<RF_N*RF_N;i++){const [x,y]=cxy(i);
    if(!known.has(i)){s+=`<rect x="${x-S/2+1}" y="${y-S/2+1}" width="${S-2}" height="${S-2}" rx="7" fill="#3a2a1c" opacity=".82"/><rect data-rf="${i}" x="${x-S/2+1}" y="${y-S/2+1}" width="${S-2}" height="${S-2}" rx="7" fill="url(#rphatch)" class="rfcell"/>`;continue;}
    s+=`<rect data-rf="${i}" x="${x-14}" y="${y-14}" width="28" height="28" rx="5" fill="${i===RF_LAIR?"#f0c0b4":"#f2e4c2"}" stroke="${K}" stroke-width="2" class="rfcell" transform="rotate(${ang[i]} ${x} ${y})"/>`;
    if(i===RF_LAIR)s+=`<g transform="translate(${x} ${y}) scale(.8)" pointer-events="none">${mapIcon("boss",0,0)}</g>`;}
  if(r.tgt!=null&&r.tgt!==r.pos){const [x,y]=cxy(r.tgt);s+=`<rect x="${x-17}" y="${y-17}" width="34" height="34" rx="7" fill="none" stroke="#e8283c" stroke-width="2.6" stroke-dasharray="5 3" pointer-events="none"/>`;}
  if(rally){const [x,y]=cxy(rally.cell);s+=`<g pointer-events="none"><path d="M${x+6} ${y-18} L${x+6} ${y-2}" stroke="${K}" stroke-width="2"/><path d="M${x+6} ${y-18} L${x+17} ${y-14} L${x+6} ${y-10} Z" fill="#d4ad55" stroke="${K}" stroke-width="1.4"/></g>`;}
  const at={};[{uid:me,pos:r.pos,name:partyName()}].concat(crew).forEach(c=>{(at[c.pos]=at[c.pos]||[]).push(c);});
  for(const [cell,list] of Object.entries(at)){const [x,y]=cxy(+cell);list.forEach((c,j)=>{const ox=(j-(list.length-1)/2)*11,oy=list.length>1?5:3;
    const cd=c.uid===me?{wear:wearing(player),look:player.look,race:player.race||null,cls:player.cls||null}:(party&&party.cards&&party.cards[c.uid])||{};
    s+=`<g pointer-events="none">${headToken(Object.assign({},cd.wear||{},cd.look?{look:cd.look}:{},rcLook(cd)),x+ox,y+oy,c.uid===me?10:9,rfColor(c.uid),"rf"+cell+"_"+j)}</g>`;});}
  s+=`</svg>`;
  const steps=path?path.length-1:null,mates=rfRoommates(),au=auraFx();
  const near=crew.map(c=>({c,d:(rfPath(adj,r.pos,c.pos)||[]).length-1})).filter(x=>x.d>0).sort((a,b)=>a.d-b.d)[0];
  const tgtTxt=r.tgt==null||r.tgt===r.pos?(r.pos===RF_LAIR?"You're in the lair.":"You're standing still. Tap a room to head there."):`Heading to ${r.tgt===RF_LAIR?"the lair":rally&&r.tgt===rally.cell?`${rally.mine?"your":esc(rally.who)+"'s"} rally flag`:"your marker"}: <b>${steps}</b> quest${steps===1?"":"s"} away.`;
  const lair=rfLairCrew();
  return `<div class="rfwrap"><div class="rfmapbox">${s}</div>
    <div class="rfinfo"><div>${tgtTxt}</div>
      ${mates.length?`<div class="rfaura"><b>Sharing a room with ${esc(mates.map(m=>m.name).join(" and "))}</b>${au.list.map(a=>`<span>${esc(a.who)}: <b>${esc(a.n)}</b>, ${esc(a.d)}</span>`).join("")}</div>`
        :`<div class="muted">${near?`Nearest crewmate: ${esc(near.c.name)}, ${near.d} room${near.d===1?"":"s"} away.`:crew.length?"":"Your crew shows up here once they open the app this week."} Share a room with a crewmate to borrow their class aura.</div>`}
      ${stormOn(r.wk)?(()=>{const pt=ptNow(),n=rfLairCount(),inL=r.pos===RF_LAIR;
        return inL?`<div class="rfaura storm"><b>⚡ In the lair.</b> <span>Your quests hit the raid boss${n?` with +${Math.round(Math.min(STORM_CREW_MAX,STORM_CREW*n)*100)}% from ${n} crewmate${n===1?"":"s"} beside you`:". Each crewmate who joins you adds 10%"}.</span></div>`
          :raid2(r.wk)?`<div class="rfaura storm"><b>⚔ Not in the lair yet.</b> <span>Raid damage only lands in the lair at the center. Quests on the way move you closer but don't hurt the raid boss.</span></div>`
          :`<div class="rfaura storm"><b>⚡ Charge stored: ${pt.chg||0}</b> <span>Raid damage only lands in the lair. Until you get there, each quest stores half its damage, released in one hit when you arrive.</span></div>`;})()
        :lair?`<div class="rfaura"><b>Lair crew bonus:</b> <span>+25% raid damage while you're in the lair together.</span></div>`:""}
      <div class="rfbtns"><button class="btn sm" type="button" id="rfLair"${r.tgt===RF_LAIR?" disabled":""}>Head to the lair</button>
        ${r.rally&&r.rally.wk===r.wk?`<button class="btn sm" type="button" id="rfUnplant">Remove my rally flag</button>`:""}
        <button class="btn sm" type="button" id="rfPlant">${r.rally&&r.rally.wk===r.wk?"Move rally flag here":"Plant rally flag here"}</button>
        ${rally&&!rally.mine&&r.tgt!==rally.cell&&r.pos!==rally.cell?`<button class="btn gold sm" type="button" id="rfJoin">Join ${esc(rally.who)}'s rally</button>`:""}</div>
      <div class="muted" style="font-size:14px">Tap any room to head there. Each quest you finish moves you one room along the red route.</div></div></div>`;
}
function wireRaidFloor(el){
  el.querySelectorAll("[data-rf]").forEach(c=>c.addEventListener("click",()=>rfSetTarget(+c.dataset.rf)));
  const on=(id,f)=>{const x=$(id);if(x)x.onclick=f;};
  on("rfLair",()=>rfSetTarget(RF_LAIR));on("rfPlant",rfPlantRally);on("rfUnplant",rfClearRally);on("rfJoin",()=>{const ra=rfRally();if(ra)rfSetTarget(ra.cell);});
}

/* ---------- Party: inspect a crewmate, party chat ----------
   Inspect shows a crewmate's worn gear, backpack and pet from their party card, using the shared item catalog
   for names and properties. Chat lives in parties/{code}/chat: members post as themselves and can delete their own. */
function rfClearRally(){const r=rfState();if(!r||!r.rally)return;r.rally=null;persist();partyPublish(true);render();toast("Rally flag removed.");}
function openInspect(uid){ui.inspect=uid;ui.inspectItem=null;renderInspect();}
function closeInspect(){ui.inspect=null;const o=$("inspWrap");if(o)o.remove();}
function renderInspect(){
  const uid=ui.inspect;let o=$("inspWrap");if(!uid){if(o)o.remove();return;}
  const c=uid===myUid()?myCard():party&&party.cards[uid];if(!c){closeInspect();return;}
  if(!o){o=document.createElement("div");o.id="inspWrap";o.className="gearwrap";document.body.appendChild(o);
    o.addEventListener("click",e=>{if(e.target===o)closeInspect();});}
  const wear=c.wear||{},own=(c.own||[]).map(id=>ITEMS.find(i=>i.id===id)).filter(Boolean)
    .sort((a,b)=>SLOTS.findIndex(x=>x[0]===a.slot)-SLOTS.findIndex(x=>x[0]===b.slot)||RAR_ORDER.indexOf(a.rar)-RAR_ORDER.indexOf(b.rar));
  const cls=CLASSES.find(x=>x.id===c.cls),pet=c.pet&&PETS[c.pet]?PETS[c.pet].n:null,me=uid===myUid();
  const cell=it=>`<button type="button" class="invcell r-${it.rar}${wear[it.slot]===it.id?" eq":""}${ui.inspectItem===it.id?" sel":""}"${it.rar!=="magical"?` style="background:${RAR_BG[it.rar]}"`:` style="background:${UNIQUE_BG}"`} data-insp="${it.id}" aria-label="${esc(it.n)}">${lootIconSVG(it.id).replace(/<rect width="100" height="100" fill="[^"]+"\/>/,"")}${wear[it.slot]===it.id?`<span class="eqtag">E</span>`:""}</button>`;
  const sel=ITEMS.find(i=>i.id===ui.inspectItem);
  const det=sel?`<div class="insp-det"><div class="thead"><span class="tico">${tierIcon(sel.id,sel.rar==="magical"?"legendary":sel.rar)}</span><div><b class="rar-${sel.rar}">${esc(sel.n)}</b><div class="tsub">${RARITY[sel.rar].n} · ${SLOT_NAME[sel.slot]}${wear[sel.slot]===sel.id?" · Equipped":""}</div></div></div>
      <ul class="tstats">${itemLines(sel,{mw:{}}).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>${!me&&player.owned.includes(sel.id)?`<div class="tline muted">You own one too.</div>`:""}${!me?`<div class="tacts"><button class="btn gold sm" type="button" data-asktrade="${sel.id}">🎁 Trade for this</button></div>`:""}</div>`
    :`<div class="insp-det muted">Tap an item to see what it does.</div>`;
  const worn=SLOTS.map(([slot,label,none])=>{const it=ITEMS.find(x=>x.id===wear[slot]);
    return `<li><span class="muted">${label}:</span> ${it?`<button type="button" class="linkbtn rar-${it.rar}" data-insp="${it.id}">${esc(it.n)}</button>`:`<span class="muted">${esc(slot==="armor"?"Starter outfit":none)}</span>`}</li>`;}).join("");
  o.innerHTML=`<div class="geardlg inspdlg" role="dialog" aria-modal="true" aria-label="${esc(c.name)}'s gear">
    <div class="gearhead"><h2>${esc(c.name||"Crawler")}${skullsOf(c.sk||0)}</h2><button class="btn ghost sm" type="button" id="inspClose">Close</button></div>
    <div class="insp-top"><div class="insp-av print">${miniAvatar(c)}</div>
      <div><div><b>Level ${c.lvl||1}</b> · ${esc(c.title||"")}</div><div class="muted">Floor ${c.floor||1}${c.streak>1?` · 🔥 ${c.streak}-day streak`:""}</div>
        <div class="muted">${cls?`Class: <b>${esc(cls.n)}</b>`:"No class yet"}${pet?` · Pet: ${esc(pet)}`:""}</div>
        ${cls&&AURAS[cls.id]?`<div class="insp-aura">Raid floor aura: <b>${esc(AURAS[cls.id].n)}</b>, ${esc(AURAS[cls.id].d)}</div>`:""}
        <ul class="insp-worn">${worn}</ul></div></div>
    <div class="label">Backpack · ${own.length} item${own.length===1?"":"s"}${c.pot?` · ${c.pot} healing potion${c.pot===1?"":"s"}`:""}</div>
    ${own.length?`<div class="insp-grid">${own.map(cell).join("")}</div>`:`<p class="muted">Nothing in the backpack yet${c.own?"":" (their app hasn't shared it yet)"}.</p>`}
    ${det}</div>`;
  $("inspClose").onclick=closeInspect;
  o.querySelectorAll("[data-insp]").forEach(b=>b.onclick=()=>{if(ui.inspectItem!==b.dataset.insp)selectSound();ui.inspectItem=b.dataset.insp;renderInspect();});
  o.querySelectorAll("[data-asktrade]").forEach(b=>b.onclick=()=>{const w=b.dataset.asktrade;closeInspect();openTradeWith(uid,w);});
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.inspect)closeInspect();});

let chatLast=0;
function partyChatSend(){
  if(!party||!fb)return;const text=String(ui.chatDraft||"").trim().slice(0,300);if(!text)return;
  if(Date.now()-chatLast<1200){toast("Easy there. One message at a time.");return;}chatLast=Date.now();
  const me=myUid(),msg={uid:me,name:partyName(),text,at:Date.now()};
  ui.chatDraft="";const i=$("ptChatIn");if(i)i.value="";
  party.chat=(party.chat||[]).concat(Object.assign({id:"local"+msg.at,pending:true},msg));render();
  fb.fs.collection(`parties/${party.code}/chat`).doc().set(msg).catch(e=>{toast("That message didn't send. Check your connection and try again.","bad");console.warn("chat",e&&e.code);});
  bump("chats");setTimeout(()=>checkAch(),300);
}
function partyChatDelete(id){if(!party||!fb)return;party.chat=(party.chat||[]).filter(m=>m.id!==id);render();
  fb.fs.doc(`parties/${party.code}/chat/${id}`).delete().catch(e=>console.warn("chat delete",e&&e.code));}
/* Reactions: each crewmate can leave one small emoji on someone else's message (tap again to take it back). */
const REACTS=[["like","👍","Like"],["love","❤️","Love"],["shock","😮","Shocked"],["laugh","😂","Laugh"],["cry","😢","Cry"]];
function partyChatReact(id,kind){
  if(!party||!fb)return;const m=(party.chat||[]).find(x=>x.id===id),me=myUid();if(!m||m.uid===me||m.pending||!REACTS.some(r=>r[0]===kind))return;
  const on=(m.reacts||{})[me]!==kind;
  m.reacts=Object.assign({},m.reacts||{});if(on)m.reacts[me]=kind;else delete m.reacts[me];ui.reactOpen=null;render();
  fb.fs.doc(`parties/${party.code}/chat/${id}`).update({["reacts."+me]:on?kind:firebase.firestore.FieldValue.delete()}).catch(e=>{console.warn("react",e&&e.code);toast("That reaction didn't stick. Try again.","bad");});
  if(on){bump("reacts");SFX.play("tick");checkAch();persist();}
}
function reactRow(m,me){
  const rs=m.reacts||{},mineK=rs[me],mine=m.uid===me;
  const chips=REACTS.map(([k,e,n])=>{const who=Object.keys(rs).filter(u=>rs[u]===k);if(!who.length)return "";
    const names=who.map(u=>u===me?"You":(cardOf(u)||{}).name||"Crawler").join(", ");
    return mine?`<span class="creact static" title="${esc(n)}: ${esc(names)}">${e}${who.length>1?` ${who.length}`:""}</span>`
      :`<button type="button" class="creact${mineK===k?" on":""}" data-react="${esc(m.id)}" data-rk="${k}" aria-pressed="${mineK===k}" title="${esc(n)}: ${esc(names)}">${e}${who.length>1?` ${who.length}`:""}</button>`;}).join("");
  const add=!mine&&!m.pending?`<button type="button" class="creact add" data-reactopen="${esc(m.id)}" aria-label="React" aria-expanded="${ui.reactOpen===m.id}" title="React">☺+</button>`:"";
  const pick=ui.reactOpen===m.id?`<div class="cpick" role="group" aria-label="Pick a reaction">${REACTS.map(([k,e,n])=>`<button type="button" class="${mineK===k?"on":""}" data-react="${esc(m.id)}" data-rk="${k}" aria-label="${n}" title="${n}">${e}</button>`).join("")}</div>`:"";
  return chips||add||pick?`<div class="creacts">${chips}${add}</div>${pick}`:"";
}
function chatUnseen(){if(!party)return 0;const me=myUid(),s=prefs.chatSeen||0;return (party.chat||[]).filter(m=>m.uid!==me&&m.at>s).length;}
function chatHTML(){
  const me=myUid(),msgs=(party.chat||[]).slice(-60);
  const body=msgs.map((m,i)=>{const mine=m.uid===me,prev=msgs[i-1],same=prev&&prev.uid===m.uid&&m.at-prev.at<5*6e4;
    const t=new Date(m.at).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
    return `<div class="cmsg${mine?" mine":""}${same?" cont":""}">${same?"":`<div class="cwho" style="color:${rfColor(m.uid)}">${esc(mine?"You":m.name||"Crawler")}${skullsOf(skullsFor(m.uid))} <span>${t}</span></div>`}
      <div class="cbub">${esc(m.text)}${mine&&!m.pending?`<button type="button" class="cdel" data-cdel="${esc(m.id)}" aria-label="Delete message" title="Delete">×</button>`:""}</div>${reactRow(m,me)}</div>`;}).join("")
    ||`<p class="muted cempty">No messages yet. Say hi to your crew.</p>`;
  return `<div class="chatbox" id="chatBox">${body}</div>
    <form class="pt-row chatform" id="ptChatForm" autocomplete="off"><input type="text" id="ptChatIn" maxlength="300" placeholder="Message your party" value="${esc(ui.chatDraft||"")}"><button class="btn gold" type="submit">Send</button></form>
    <div class="muted" style="font-size:14px">Only your party can read this. You can delete your own messages.</div>${notifyCtl()}`;
}

/* ---------- Party notifications ----------
   New chat messages (and nudges) pop up inside the app when you're not looking at the chat, and become system
   notifications when The Crawl is open in the background and you've allowed them. Nothing arrives once the app is
   fully closed: that would need server-side push. */
const canNotify=()=>typeof window.Notification==="function";
function bgNotify(title,body,tag){
  if(prefs.notify===false||!canNotify()||Notification.permission!=="granted")return;
  const opts={body:String(body||"").slice(0,180),icon:"icon-192.png",badge:"icon-192.png",tag,renotify:true,data:{open:tag==="crawl-chat"?"chat":"party"}};
  try{
    if(navigator.serviceWorker&&navigator.serviceWorker.controller){navigator.serviceWorker.ready.then(r=>r.showNotification(title,opts)).catch(()=>{});return;}
    const n=new Notification(title,opts);n.onclick=()=>{try{window.focus();}catch(e){}openPartyView(opts.data.open);n.close();};
  }catch(e){}
}
function openPartyView(v){setTab("party");ui.ptView=v==="chat"?"chat":"crew";if(ui.ptView==="chat")markChatSeen();else markFeedSeen();render();}
function chatArrived(msgs){
  const last=msgs[msgs.length-1],onChat=ui.tab==="party"&&ui.ptView==="chat";
  const txt=String(last.text||""),short=txt.length>90?txt.slice(0,88)+"…":txt;
  if(document.visibilityState==="visible"){
    playChatSound(); // the chime plays even with the chat open; the pop-up only when you're elsewhere
    if(!onChat){toast(`<b>${esc(last.name||"Crawler")}</b> ${esc(short)}${msgs.length>1?` <span class="quip">+${msgs.length-1} more</span>`:""}`,"quest",()=>openPartyView("chat"),"Open chat");}
  }else bgNotify(`${last.name||"Crawler"} · ${party&&party.doc&&party.doc.name||"Party chat"}`,txt,"crawl-chat");
}
function updateTitle(){let n=0;try{n=partyUnseen();}catch(e){}const t=(n?`(${n}) `:"")+"The Crawl";if(document.title!==t)document.title=t;}
function notifyCtl(){
  if(!canNotify())return `<div class="muted" style="font-size:14px">This browser can't show notifications. On an iPhone, add The Crawl to your Home Screen first.</div>`;
  const p=Notification.permission;
  if(p==="denied")return `<div class="muted" style="font-size:14px">Notifications are blocked for this site. You can allow them in your browser's site settings.</div>`;
  if(p==="granted"&&prefs.notify!==false)return `<div class="ntfy">🔔 Notifications on while The Crawl is open in the background. <button class="linkbtn" type="button" id="ntfyOff">Turn off</button></div>`;
  return `<div class="ntfy"><button class="btn sm" type="button" id="ntfyOn">🔔 Notify me about new messages</button><span class="muted">Works while The Crawl is open in another tab or minimised. For pings with it closed, see Settings → Notifications.</span></div>`;
}
function wireNotifyCtl(){
  const on=$("ntfyOn"),off=$("ntfyOff");
  if(off)off.onclick=()=>{prefs.notify=false;savePrefs();render();};
  if(on)on.onclick=async()=>{prefs.notify=true;savePrefs();
    try{const r=Notification.permission==="granted"?"granted":await Notification.requestPermission();
      if(r==="granted")toast("Notifications on. You'll hear about new party messages while The Crawl is in the background.");}catch(e){}
    render();};
}
if(navigator.serviceWorker)try{navigator.serviceWorker.addEventListener("message",e=>{const o=e.data&&e.data.open;if(!o)return;if(o==="quests"){setTab("quests");render();}else openPartyView(o);});}catch(e){}

/* ---------- UI sounds, music and the announcer ---------- */
// The default click (sfx/ui-click.mp3) for any button, tab, box or gear cell. Skipped when the button already
// made its own sound (a synth effect or a recorded clip); falls back to the synth click where clips can't play.
document.addEventListener("click",e=>{
  if(prefs.sound===false)return;
  const t=e.target.closest&&e.target.closest("button,[role=tab],summary,a,label,.invcell,.rfcell,[role=button]");if(!t||t.disabled)return;
  const gear=t.matches(".invcell,[data-inv],[data-insp],[data-cons],[data-invslot]");
  const before=SFX.lastAt,t0=Date.now();setTimeout(()=>{if(SFX.lastAt!==before||clipAt>=t0)return;if(!clip("ui-click",.25))SFX.play(gear?"pop":"click",.5);},0); // half the old volume (2026-10-10)
},true);
// Music follows what's on screen: the recap loop during episode replays, the lounge loop during the talk show.
liveEvery(()=>{
  let want=null;
  const ep=document.querySelector(".episode:not(.out)");
  if(document.querySelector(".victory.talkshow")||(ep&&ep.dataset.kind==="talk"))want="talk";else if(ep)want="recap";
  if(document.visibilityState!=="visible"||prefs.sound===false)want=null;
  try{SFX.music(want);}catch(e){}
},400,()=>{try{SFX.music(null);}catch(e){}});
// Announcer: reads breaking news from the ticker aloud with the browser's built-in voice.
const tts={ok:typeof window.speechSynthesis!=="undefined"&&typeof window.SpeechSynthesisUtterance==="function",voice:null};
function ttsVoice(){
  if(!tts.ok)return null;if(tts.voice)return tts.voice;
  const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));if(!vs.length)return null;
  const rank=v=>(/natural|neural|online/i.test(v.name)?4:0)+(/google uk english male|daniel|guy|ryan|arthur|alex|aaron/i.test(v.name)?3:0)+(/en-gb/i.test(v.lang)?1:0)+(v.localService?0:1);
  tts.voice=vs.sort((a,b)=>rank(b)-rank(a))[0];return tts.voice;
}
if(tts.ok)try{speechSynthesis.onvoiceschanged=()=>{tts.voice=null;};}catch(e){}
/* ---------- Recorded voice ----------
   Announcer and talk-show lines are pre-recorded (Kokoro TTS + a dungeon PA filter; vo-tools/ builds them from voScript()).
   A clip is keyed by its line's template, before {name} and friends are filled in. Templates with fill-ins are recorded
   from a spoken version in VO_ALT that leaves the changing part out; the ticker still shows the real text.
   Clips live at vo/<voice>-<id>.mp3 and vo/index.json lists them. Anything without a clip falls back to the browser voice. */
const VO_ALT={"{name} finishes a quest. The crowd briefly looks up from their phones.": "Our crawler finishes a quest. The crowd briefly looks up from their phones.","{name} did the thing. Somebody check whether they're feeling okay.": "The crawler did the thing. Somebody check whether they're feeling okay.","One more off the board. Only {open} left between you and the sweet release of an empty list.": "One more off the board. Just the rest of them left between you and the sweet release of an empty list.","{name} finally finishes an overdue quest. Late, sweaty and technically a win.": "Our crawler finally finishes an overdue quest. Late, sweaty, and technically a win.","{name} gives up on a quest. The audience respects honesty. They're still booing.": "The crawler gives up on a quest. The audience respects honesty. They're still booing.","Level {L}! The audience is shocked. Frankly, so are we.": "Level up! The audience is shocked. Frankly, so are we.","{name} hits Level {L}. Somebody get this crawler a participation trophy.": "Our crawler levels up. Somebody get this crawler a participation trophy.","{boss} is down! The crowd goes wild. Some of them had money on the other guy.": "The boss is down! The crowd goes wild. Some of them had money on the other guy.","{boss} has been defeated. Producers are pretending they always believed in you.": "The boss has been defeated. Producers are pretending they always believed in you.","The stairwell closed and {boss} walks away untouched. {name} was nowhere near the stairs.": "The stairwell closed, and the boss walks away untouched. Our crawler was nowhere near the stairs.","Welcome to Floor {floor}: {theme}. Management apologizes for nothing.": "Welcome to the new floor. Check this week's theme. Management apologizes for nothing.","Floor {floor} is {theme} this week. The producers insist it's for your growth.": "There's a new theme on this floor this week. The producers insist it's for your growth.","{theme}, Floor {floor}. Please keep your hands, feet and dignity inside the dungeon.": "New floor, new theme. Please keep your hands, feet, and dignity inside the dungeon.","{name} is sheltering in the safe room today. No cameras allowed. The producers are furious.": "Our crawler is sheltering in the safe room today. No cameras allowed. The producers are furious.","No cameras in the safe room, and {name} knows it. Ratings are in free fall.": "No cameras in the safe room, and our crawler knows it. Ratings are in free fall.","{name} has gone into hiding. Chat is speculating wildly.": "The crawler has gone into hiding. Chat is speculating wildly.","Ladies and gentlemen, {name} is now a {race} {cls}. The betting markets are in chaos.": "Ladies and gentlemen, our crawler has picked a race and a class. The betting markets are in chaos.","{name} has chosen: {race}, {cls}. Somewhere, a focus group is screaming.": "The crawler has chosen. Somewhere, a focus group is screaming.","A {race} {cls}. Bold. Questionable. Extremely watchable.": "That race. That class. Bold. Questionable. Extremely watchable.","{name} rerolls. Nobody liked those options anyway.": "A reroll. Nobody liked those options anyway.","{name} climbs to #{rank}. {rival} just felt a chill and doesn't know why.": "Our crawler climbs the rankings. Somebody just above them felt a chill and doesn't know why.","New rank for {name}: #{rank}. The producers pretend they saw it coming.": "A new rank for our crawler. The producers pretend they saw it coming.","#{rank}! {name} is moving up. {rival} has asked to speak to a manager.": "Moving up the board! The crawler they just passed has asked to speak to a manager.","{name} signs with {brand}. Integrity: sold. Price: one box.": "Our crawler signs a sponsor deal. Integrity: sold. Price: one box.","{brand} welcomes {name} to the family. The family has a very strict contract.": "Our newest sponsor welcomes the crawler to the family. The family has a very strict contract.","Brought to you by {brand}, as of about four seconds ago.": "This crawler is now brought to you by a sponsor, as of about four seconds ago.","{name} turns down {brand}. Bold. Broke, but bold.": "Our crawler turns down a sponsor. Bold. Broke, but bold.","{brand} has been rejected. They're taking it about as well as you'd expect.": "The sponsor has been rejected. They're taking it about as well as you'd expect.","No deal for {brand}. {name} remains independent and slightly poorer.": "No deal. The crawler remains independent, and slightly poorer.","{pet} joins the show. The audience immediately likes it more than you.": "A new pet joins the show. The audience immediately likes it more than you.","Say hello to {pet}. Ratings just went up, and it wasn't because of you.": "Say hello to the new pet. Ratings just went up, and it wasn't because of you.","{pet} has hatched! Chat is already arguing about its name. You've been overruled.": "The egg has hatched! Chat is already arguing about its name. You've been overruled.","It's alive! {pet} enters the dungeon and immediately bites a producer.": "It's alive! The new pet enters the dungeon and immediately bites a producer.","Next up: {boss}, the {tier}. They've heard about you.": "Next up: a new boss. They've heard about you.","{boss} steps out of the shadows. {tier}. The crowd leans in.": "The next boss steps out of the shadows. The crowd leans in.","Here comes {boss}, the {tier}. Try not to embarrass us.": "Here comes the next boss. Try not to embarrass us.","{name} has been knocked out by their own to-do list. A first for the show. Well, not a first.": "Our crawler has been knocked out by their own to-do list. A first for the show. Well, not a first.","{name} drinks a Potion of Focus. Eyes wide. Jaw clenched. Next quest is getting destroyed.": "The crawler drinks a Potion of Focus. Eyes wide. Jaw clenched. The next quest is getting destroyed.","{name} reads a Scroll of Extension. Procrastination, but make it magic.": "A Scroll of Extension. Procrastination, but make it magic.","Smoke bomb! {name} vanishes. The chore will be back. Chores always come back.": "Smoke bomb! The crawler vanishes. The chore will be back. Chores always come back.","{name} throws a smoke bomb and skips a chore. The crowd boos. The crowd also respects it.": "Our crawler throws a smoke bomb and skips a chore. The crowd boos. The crowd also respects it.","{name} has pledged themselves to {god}. The sponsor's stock is up two percent.": "Our crawler has pledged themselves to a god. The sponsor's stock is up two percent.","{god} has a new worshipper: {name}. Terms and conditions were not read.": "A god has a new worshipper. Terms and conditions were not read.","Breaking: {name} kneels before {god}. Somewhere, a marketing team high-fives.": "Breaking: our crawler kneels before a god. Somewhere, a marketing team high-fives.","Final day on Floor {floor}. The stairwell closes tonight. {boss} is still standing.": "Tick tock. The stairwell shuts tonight, and the boss knows it.","Tick tock. The Floor {floor} stairwell shuts tonight and {boss} knows it.": "Tick tock. The stairwell shuts tonight, and the boss knows it.","It's {time} and you've finished nothing today. Bold strategy. Let's see if it pays off.": "It's getting late, and you've finished nothing today. Bold strategy. Let's see if it pays off.","{name} cashes in for a real-world prize. Treat yourself. Allegedly, you earned it.": "Our crawler cashes in for a real-world prize. Treat yourself. Allegedly, you earned it.","\"{title}\". Gripping. Truly the stuff of legend.": "That quest name. Gripping. Truly the stuff of legend.","\"{title}\" has been added. The bards are already struggling to rhyme it.": "Your new quest has been added. The bards are already struggling to rhyme it.","\"{title}\"? The dungeon has seen worse. Not much worse, but worse.": "That quest? The dungeon has seen worse. Not much worse, but worse.","\"{title}\". Our writers couldn't have come up with that. They tried.": "That quest. Our writers couldn't have come up with it. They tried.","Breaking: {name} vows to \"{title}\". Experts are cautiously unimpressed.": "Breaking: our crawler has made a vow. Experts are cautiously unimpressed.","\"{title}\" is on the board. It's staring at you. Stare back. Then do it.": "It's on the board now. It's staring at you. Stare back. Then do it.","{open} open quests. At this point the board is a lifestyle.": "That many open quests? At this point, the board is a lifestyle.","Quest number {open}. The board is applying for its own zip code.": "Another quest. The board is applying for its own zip code.","That's {adds} quests added today. Adding them is not the same as doing them. We checked.": "That's a lot of quests added today. Adding them is not the same as doing them. We checked.","Folks, you know them, you tolerate them, it's {name}!": "Folks, you know them, you tolerate them, it's our next crawler!","Please welcome a crawler who is, legally, still alive: {name}!": "Please welcome a crawler who is, legally, still alive!","Our next guest has done several things. Some on purpose. {name}!": "Our next guest has done several things. Some on purpose. Welcome, crawler!","So here's my challenge, and I say this with love and a contract: {goal} by {due}. On live TV. Yes?": "So here's my challenge, and I say this with love and a contract. The goal's on your screen, and so is the deadline. On live TV. Yes?","Good morning! Today's tea is piping hot and it is {name}!": "Good morning! Today's tea is piping hot, and it is our crawler!","Dex, look who finally said yes to us! {name}, everybody!": "Dex, look who finally said yes to us! Our crawler, everybody!","Grab your coffee, we've got {name} on the couch!": "Grab your coffee, we've got a crawler on the couch!","Okay, okay, before we let you go: {goal} by {due}. Pinky promise, on air. Deal?": "Okay, okay, before we let you go. That goal, by that date. Pinky promise, on air. Deal?","Welcome to Crawl Center. I've got the tape, I've got the numbers, and I've got {name}.": "Welcome to Crawl Center. I've got the tape, I've got the numbers, and I've got a crawler.","Let's break down the film with the crawler herself or himself or themselves: {name}!": "Let's break down the film with the crawler herself, or himself, or themselves!","Here's a crawler with stats. Some of them good. {name}, welcome.": "Here's a crawler with stats. Some of them good. Welcome.","Here's what I want to see this week: {goal} by {due}. I'll be watching the tape. Commit?": "Here's what I want to see this week. That goal, by that date. I'll be watching the tape. Commit?"};
const VO_KINDS=["poke","complete","late","abandon","level","boss","escaped","theme","shelter","chosen","reroll","rankup","signed","declined","pet","hatch","next","knocked","focus","scroll","smoke","god","stairwell","welcome","idle","reward"];
const VO_LIVE="The announcer is live. Try not to embarrass yourself.";
var voSrc=new Map();
function voNote(text,key){if(!voSrc||!text||text===key)return;voSrc.set(text,key);if(voSrc.size>80)voSrc.delete(voSrc.keys().next().value);}
function voHash(t){let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
const voSpoken=k=>/\{\w+\}/.test(k)?VO_ALT[k]||null:k;
var vo={idx:null,cur:null,loading:false};
function voLoad(){if(vo.idx||vo.loading||!window.CRAWL_FB||typeof fetch!=="function")return;vo.loading=true;
  fetch("vo/index.json").then(r=>r.ok?r.json():[]).then(a=>{vo.idx=new Set(a);}).catch(()=>{vo.idx=new Set();});}
voLoad();
function voStop(){if(vo.cur){try{vo.cur.pause();}catch(e){}vo.cur=null;}}
/* Plays the recorded clip for this line in this voice; false when there isn't one (the caller falls back). */
function voPlay(voice,text){
  if(!vo.idx||typeof Audio!=="function")return false;
  const key=voSrc.get(text)||text,id=voice+"-"+voHash(key);if(!vo.idx.has(id))return false;
  try{voStop();if(tts.ok)speechSynthesis.cancel();const a=new Audio(`vo/${id}.mp3`);a.volume=Math.max(.2,Math.min(1,prefs.vol==null?.6:+prefs.vol));vo.cur=a;
    const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{});return true;}catch(e){return false;}
}
/* Who says a Morning Spill line: lines that name Dex are Marla's, lines that name Marla are Dex's, the rest alternate. */
function spillVoice(key){return /\bMarla\b/.test(key)?"dex":/\bDex\b/.test(key)?"marla":(hostTurn++%2?"dex":"marla");}
/* Every recordable line: [{voice, key, text}] for the clip builder. */
function voScript(){
  const out=[],add=(voice,key)=>{if(!key)return;const text=voSpoken(key);if(text)out.push({voice,key,text,id:voice+"-"+voHash(key)});else out.push({voice,key,text:null,missing:true});};
  VO_KINDS.forEach(k=>(QUIPS[k]||[]).forEach(l=>add("sys",l)));
  Object.values(ADD_QUIPS).forEach(a=>a.forEach(l=>add("sys",l)));add("sys",VO_LIVE);
  const hostVoices=k=>k==="spill"?["marla","dex"]:[k];
  const lineVoices=(k,l)=>k!=="spill"?[k]:/\bMarla\b/.test(l)?["dex"]:/\bDex\b/.test(l)?["marla"]:["marla","dex"];
  for(const k of HOST_KEYS){const H=HOSTS[k];[...H.hi,H.pledge,...H.good,...H.bad].forEach(l=>lineVoices(k,l).forEach(v=>add(v,l)));
    SHOW_Q.forEach(q=>{const key=q.v||(q.q.length===0?q.q():null);if(key)hostVoices(k).forEach(v=>add(v,key));});}
  return out;
}
function announce(text,force,how){
  if(!force&&(prefs.tts!==true||prefs.sound===false||document.visibilityState!=="visible"))return;
  if(voPlay(how&&how.vo||"sys",text))return;
  if(!tts.ok)return;
  try{voStop();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text).slice(0,280));const v=how&&how.pref?ttsPick(how.pref):ttsVoice();if(v)u.voice=v;
    u.rate=how&&how.rate||1.06;u.pitch=how&&how.pitch||.92;u.volume=Math.max(.2,Math.min(1,prefs.vol==null?.6:+prefs.vol));speechSynthesis.speak(u);}catch(e){}
}
/* Studio audience: short crowd recordings (cheer, laughter, gasp, groan) served with the hosted site.
   Preloaded once; each play restarts its clip. Silent where the files aren't available. */
const CROWD={};
/* Recorded clips served with the hosted site (sfx/*.mp3). Returns false when the clip can't play here,
   so callers can fall back to a synthesized sound. */
let clipAt=0; // when a recorded clip last played, so the default button click can stay out of its way
function clip(name,gain){
  if(prefs.sound===false)return true;clipAt=Date.now();
  if(!window.CRAWL_FB||typeof Audio!=="function")return false;
  try{let a=CROWD[name];if(!a){a=CROWD[name]=new Audio(`sfx/${name}.mp3`);a.preload="auto";}
    a.volume=Math.max(0,Math.min(1,(prefs.vol==null?.6:+prefs.vol)*(gain==null?.75:gain)));a.currentTime=0;const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{});return true;}catch(e){return false;}
}
function crowd(kind){clip("crowd-"+kind,.75);}
/* Core game sounds: box opening, the heavenly reveal, gold coming in, achievements. */
const tarotSnd={flip:()=>SFX.play("tflip"),seal:()=>SFX.play("tseal"),shuffle:()=>SFX.play("tshuffle"),page:()=>SFX.play("tpage"),bell:()=>SFX.play("tbell")};
const coreSnd={box:()=>{if(prefs.sound!==false)SFX.play("tshuffle");}, // the card draw starts with a shuffle (the old crate rattle clip is retired)
  reveal:rar=>{if(!clip("choir",.7))SFX.play("reveal",rar);},
  gold:()=>{if(!clip("gold",1))SFX.play("coin");},
  ach:()=>{if(!clip("achievement",.9))SFX.play("ach");}};
/* Any time the purse goes up, the coins ring. Box openings hold the ring until the reveal. */
function renderPurse(){if(!player)return;const g=Math.max(0,Math.floor(player.gold||0)).toLocaleString();
  document.querySelectorAll("[data-purse]").forEach(el=>{const h=`<i aria-hidden="true">🪙</i>${g}<span class="pw"> gold</span>`;if(el.innerHTML!==h)el.innerHTML=h;});}
function goldWatch(){
  if(!player||!playerExists)return;const g=player.gold||0;
  if(ui.lastGold!=null&&g>ui.lastGold&&!ui.goldHush)coreSnd.gold();
  ui.lastGold=g;
}
/* Talk show hosts each get their own voice: the device's built-in voices, picked by name where the device has
   several, with pitch and speed doing most of the characterisation. Marla & Dex trade lines. */
const HOST_VOICE={chet:[{pitch:.78,rate:.93,pref:/daniel|guy|ryan|arthur|david|george|male/i}],
  spill:[{pitch:1.35,rate:1.15,pref:/samantha|zira|jenny|aria|sonia|libby|karen|moira|female|google us english/i},{pitch:.88,rate:1.06,pref:/guy|ryan|daniel|david|tom|male/i}],
  coach:[{pitch:.6,rate:1.2,pref:/fred|ralph|tom|david|guy|male/i}]};
let hostTurn=0;
function ttsPick(re){if(!tts.ok)return null;const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));if(!vs.length)return null;
  const rank=v=>(re.test(v.name)?5:0)+(/natural|neural|online/i.test(v.name)?3:0)+(v.localService?0:1);return vs.slice().sort((a,b)=>rank(b)-rank(a))[0];}
function hostSpeak(host,text){
  const key=voSrc.get(text)||text,v=host==="spill"?spillVoice(key):host;
  const vs=HOST_VOICE[host]||HOST_VOICE.chet;announce(text,false,Object.assign({vo:v},vs[host==="spill"&&v==="dex"?1:0]));}
function renderTtsBtn(){const b=$("ttsBtn");if(!b)return;if(!tts.ok){b.hidden=true;return;}const on=prefs.tts===true;
  b.innerHTML=ic("voice");b.classList.toggle("on",on);b.title=on?"Announcer on: breaking news is read aloud. Tap to turn off":"Turn on the announcer: read breaking news aloud";b.setAttribute("aria-pressed",String(on));}

/* ---------- Gods ----------
   From Floor 2 a crawler may worship one god. The gods are old ones from real mythologies, retold for the dungeon,
   and each is quietly run by a Syndicate sponsor who wants ratings. Favor (0–100) rises when you do what your god
   likes and falls when you neglect or offend them. Favor unlocks blessings, and the first quest of each day rolls
   a divine whim: usually a gift, sometimes a smite, with the odds tilting toward gifts as favor grows.
   Renouncing a god is allowed, but their wrath follows you for three days. */
const GOD_UNLOCK_FLOOR=2,WRATH_DAYS=3;
const GODS=[
  {id:"hermes",n:"Hermes",dom:"Messenger of the gods, patron of errands and speed",from:"Greek myth",sponsor:"Swiftline Logistics",
    likes:"Quick quests of 15 minutes or less, and busy days",hates:"A whole day without a single quest",
    tenet:t=>t.est>0&&t.est<=15,power:"Every 5th quest in a day drops a Bronze Box",
    line:"\"Faster. No, faster. Swiftline thanks you for choosing speed.\"",color:"#8fb8c8"},
  {id:"tyr",n:"Tyr",dom:"One-handed god of oaths and justice",from:"Norse myth",sponsor:"Ironclad Compliance Group",
    likes:"Quests finished by their due date, and promises kept on the talk show",hates:"Letting three or more quests rot overdue",
    tenet:t=>!!t.due&&t.due>=today(),power:"On-time quests deal +20% boss damage",
    line:"\"An oath is a contract. Ironclad has lawyers for the rest.\"",color:"#c9cdd6"},
  {id:"bastet",n:"Bastet",dom:"Cat-headed goddess of hearth and home",from:"Egyptian myth",sponsor:"Purrfect Living Brands",
    likes:"Repeating chores and a well-kept pet",hates:"A sulking pet",
    tenet:t=>!!t.rec,power:"Your pet bonds 50% faster",
    line:"\"Keep the house. Feed the cat. Purrfect Living is watching your kitchen.\"",color:"#d4ad55"},
  {id:"anansi",n:"Anansi",dom:"Spider trickster, keeper of all stories",from:"Akan folklore",sponsor:"Spindle Media Holdings",
    likes:"Intelligence and Charisma quests, and wild answers on the talk show",hates:"Dodging or declining the talk show",
    tenet:t=>t.stat==="INT"||t.stat==="CHA",power:"+30% viewers from every quest",
    line:"\"Every crawler is a story. Spindle owns the streaming rights.\"",color:"#ab8fd6"},
  {id:"hephaestus",n:"Hephaestus",dom:"Smith of the gods, master of the forge",from:"Greek myth",sponsor:"Anvil & Sons Heavy Industries",
    likes:"Long and hard quests: an hour or more, or Elite and up",hates:"Abandoning a quest you started",
    tenet:t=>(t.est||0)>=60||(t.effort||0)>=4,power:"Long quests have a 15% chance to forge a Silver Box",
    line:"\"Strike while it's hot. Anvil & Sons bills by the hour.\"",color:"#ff8a1f"},
  {id:"nyx",n:"Nyx",dom:"Primordial goddess of the night",from:"Greek myth",sponsor:"Eventide Capital",
    likes:"Quests done late at night or before dawn",hates:"Breaking your streak",
    tenet:t=>{const h=new Date().getHours();return h>=21||h<6;},power:"Mobs you kill at night pay double XP, and Elite quests can uncover secret rooms",
    line:"\"The dark is patient. Eventide's quarterly targets are not.\"",color:"#7d6bff"}];
const godOf=id=>GODS.find(g=>g.id===id)||null;
const FAVOR_TIERS=[[0,"Unnoticed"],[25,"Noticed"],[50,"Favored"],[80,"Chosen"]];
const favorTier=f=>FAVOR_TIERS.reduce((a,[n,t],i)=>f>=n?i:a,0);
const godsUnlocked=()=>playerExists&&floorOf()>=GOD_UNLOCK_FLOOR;
function godState(){return player.god&&godOf(player.god.id)?player.god:null;}
function addFavor(n,why){const g=godState();if(!g||!n)return;const before=favorTier(g.favor);g.favor=Math.max(0,Math.min(100,(g.favor||0)+n));
  const after=favorTier(g.favor);if(after!==before){const G=godOf(g.id);setTimeout(()=>toastH(after>before?`<span class="big">${esc(FAVOR_TIERS[after][1])}</span> ${esc(G.n)} has noticed you more. ${after===3?`New power: ${esc(G.power)}.`:`+${after*5}% XP on quests ${esc(G.n)} likes.`}`:`${esc(G.n)}'s favor slipped to <b>${esc(FAVOR_TIERS[after][1])}</b>.`,after>before?"lvl":"bad"),900);
    if(after===3)bump("chosen");}}
const isChosen=id=>{const g=godState();return !!g&&g.id===id&&favorTier(g.favor)>=3;};
/* XP bonus on quests your god likes; a curse cuts XP while it lasts. */
function godXp(t){const g=godState();let x=0;if(g&&t&&godOf(g.id).tenet(t))x+=favorTier(g.favor)*.05;if(player.curse&&player.curse.left>0)x-=.2;return x;}
/* Once a day: neglect and your god's taboos cost favor; wrath and curses wear off. */
function godTick(){
  const td=today();if(player.godTick===td)return false;const prev=player.godTick;player.godTick=td;
  const g=godState();
  if(player.wrath&&player.wrath.until<td)player.wrath=null;
  if(!g||!prev)return true;
  const days=Math.max(0,daysBetween(prev,td));let loss=0;const why=[];
  const idle=player.lastDoneDate?daysBetween(player.lastDoneDate,td)-1:0;
  if(idle>0){loss+=Math.min(15,idle*(g.id==="hermes"?8:4));why.push(g.id==="hermes"?"a day without errands":"a quiet day");}
  if(g.id==="tyr"&&tasks.filter(t=>isLate(t,td)).length>=3){loss+=6;why.push("quests left to rot");}
  if(g.id==="bastet"&&petSulking()){loss+=6;why.push("a sulking pet");}
  if(loss){addFavor(-loss);pushEvent(`${godOf(g.id).n} frowned on ${why.join(" and ")}: −${loss} favor`,true);}
  return true;
}
/* A quest finished: favor for doing what your god likes, their power, and the day's first-quest whim. */
function godQuest(t,fx){
  const out=[];const g=godState(),td=today();
  if(player.curse&&player.curse.left>0){player.curse.left--;if(player.curse.left<=0){out.push("The curse has lifted.");player.curse=null;}}
  if(g){
    const G=godOf(g.id),liked=G.tenet(t);addFavor(liked?4:1);
    if(isChosen("hermes")){const n=player.dayCnt&&player.dayCnt.d===td?player.dayCnt.n:0;if(n>0&&n%5===0){giveBox("bronze","A gift from Hermes");out.push("Hermes tosses you a Bronze Box for the fifth errand.");}}
    if(isChosen("hephaestus")&&liked&&Math.random()<.15){giveBox("silver","Forged by Hephaestus");out.push("Hephaestus forged you a Silver Box from the sweat of that quest.");}
  }
  if(player.godDay!==td){player.godDay=td;const w=rollWhim();if(w)out.push(w);}
  return out;
}
/* The day's whim. Wrath from a god you renounced always strikes; otherwise favor tilts the odds toward gifts. */
function rollWhim(){
  const W=player.wrath,g=godState();
  if(W&&W.until>=today()){return smite(godOf(W.god),true);}
  if(!g)return null;const G=godOf(g.id),f=g.favor||0,r=Math.random();
  const good=.5+f*.0035,bad=Math.max(.06,.2-f*.0013);
  if(r<good){bump("blessings");const k=Math.random();
    if(k<.3){const gl=20+Math.round(f*.6+Math.random()*30);player.gold+=gl;return `${G.n} smiles. A pouch of ${gl} gold appears in your pack.`;}
    if(k<.55){const tier=favorTier(f)>=3&&Math.random()<.3?"silver":"bronze";giveBox(tier,`A gift from ${G.n}`);return `${G.n} leaves a ${BOXES[tier].n} at your feet.`;}
    if(k<.75){player.focused=true;return `${G.n} sharpens your mind: your next quest earns double XP.`;}
    if(k<.9){player.hp=maxHp(player);return `${G.n} breathes on you. Full health.`;}
    addFavor(8);return `${G.n} is in a generous mood: +8 favor.`;}
  if(r>1-bad)return smite(G,false);
  return `${G.n} watches in silence today. ${G.sponsor} is reviewing the numbers.`;
}
function smite(G,wrath){
  bump("smites");const k=Math.random(),who=wrath?`${G.n}, still furious you left,`:G.n;
  if(k<.4){const d=Math.min(Math.max(0,player.hp-1),Math.round(maxHp(player)*(.1+Math.random()*.1)));player.hp-=d;SFX.play("hurt");return `${who} smites you for ${d} HP.`;}
  if(k<.75){player.curse={left:3,by:G.id};return `${who} curses you: −20% XP on your next 3 quests.`;}
  const lost=Math.min(player.gold,Math.max(5,Math.round(player.gold*.05)));player.gold-=lost;return `${who} demands a tithe: −${lost} gold.`;
}
function worship(id){
  const G=godOf(id);if(!G||!godsUnlocked())return;const old=godState();
  if(old&&old.id!==id){player.wrath={god:old.id,until:addDays(today(),WRATH_DAYS-1)};bump("renounced");pushEvent(`Renounced ${godOf(old.id).n}. Their wrath follows.`,true);}
  player.god={id,favor:old&&old.id===id?old.favor:0,since:today()};player.godDay=today();player.godTick=today();ui.godPick=null;ui.godRenounce=false;
  pushEvent(`Began worshipping ${G.n}`);bump("worship");persist();render();
  SFX.play("reveal","rare");toast(`<span class="big">${esc(G.n)}</span> accepts your worship. ${esc(G.line)}`,"lvl");setTimeout(()=>checkAch(),600);
  try{say("god",{god:G.n});}catch(e){}
}
function renounce(){const g=godState();if(!g)return;const G=godOf(g.id);player.wrath={god:g.id,until:addDays(today(),WRATH_DAYS-1)};player.god=null;ui.godRenounce=false;
  bump("renounced");pushEvent(`Renounced ${G.n}. Their wrath follows.`,true);persist();render();
  toast(`You renounced ${esc(G.n)}. ${esc(G.sponsor)} has been notified. Expect ${WRATH_DAYS} days of wrath.`,"bad");setTimeout(()=>checkAch(),600);}
function makeOffering(){const g=godState();if(!g||player.offeredOn===today())return;const cost=Math.max(25,Math.round(player.gold*.1));if(player.gold<cost)return;
  player.gold-=cost;player.offeredOn=today();addFavor(8);SFX.play("coin");persist();render();toast(`You offer ${cost} gold to ${esc(godOf(g.id).n)}. +8 favor.`);}
function godSigil(id,size){const s=size||48,K="#111",G=godOf(id),c=G?G.color:"#888";const P={
  hermes:`<path d="M14 34 L34 34 L36 28 L22 26 Z" fill="${c}" stroke="${K}" stroke-width="2"/><path d="M20 26 Q14 14 6 16 Q14 18 16 24 Q10 18 4 22 Q12 22 16 28 Z" fill="#fff" stroke="${K}" stroke-width="1.6"/>`,
  tyr:`<path d="M24 6 L28 10 L26 32 L22 32 L20 10 Z" fill="${c}" stroke="${K}" stroke-width="2"/><path d="M14 32 L34 32 L34 35 L14 35 Z" fill="#8a7a6a" stroke="${K}" stroke-width="2"/><path d="M22 35 L26 35 L26 42 L22 42 Z" fill="#7a4a26" stroke="${K}" stroke-width="2"/>`,
  bastet:`<path d="M12 40 Q10 22 16 14 L18 6 L22 14 L26 14 L30 6 L32 14 Q38 22 36 40 Z" fill="${c}" stroke="${K}" stroke-width="2"/><circle cx="20" cy="24" r="2.4" fill="${K}"/><circle cx="28" cy="24" r="2.4" fill="${K}"/><path d="M22 30 L24 32 L26 30" fill="none" stroke="${K}" stroke-width="1.6"/>`,
  anansi:`<circle cx="24" cy="24" r="7" fill="${c}" stroke="${K}" stroke-width="2"/><path d="M18 20 L6 10 M18 24 L4 24 M18 28 L6 38 M30 20 L42 10 M30 24 L44 24 M30 28 L42 38 M20 18 L12 6 M28 18 L36 6" stroke="${K}" stroke-width="2.4"/><circle cx="21" cy="22" r="1.4" fill="#fff"/><circle cx="27" cy="22" r="1.4" fill="#fff"/>`,
  hephaestus:`<path d="M10 14 L30 14 L30 22 L10 22 Z" fill="#9aa0ad" stroke="${K}" stroke-width="2"/><path d="M30 16 L38 12 L38 24 L30 20 Z" fill="#9aa0ad" stroke="${K}" stroke-width="2"/><path d="M18 22 L22 22 L24 42 L16 42 Z" fill="#7a4a26" stroke="${K}" stroke-width="2"/><path d="M6 8 L10 12 M38 6 L34 10 M42 30 L38 28" stroke="${c}" stroke-width="2.4"/>`,
  nyx:`<path d="M30 6 A18 18 0 1 0 42 32 A14 14 0 1 1 30 6 Z" fill="${c}" stroke="${K}" stroke-width="2"/><circle cx="14" cy="12" r="1.6" fill="#fff"/><circle cx="38" cy="40" r="1.2" fill="#fff"/><circle cx="8" cy="34" r="1" fill="#fff"/>`};
  return `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#1a1230" stroke="${c}" stroke-width="2"/>${P[id]||""}</svg>`;}
function renderGods(){
  const el=$("gods");if(!el)return;const sec=el.closest("section");
  if(!playerExists){if(sec)sec.hidden=true;return;}if(sec)sec.hidden=false;
  if(!godsUnlocked()){el.innerHTML=`<p class="muted">The gods only notice crawlers who survive their first floor. Worship unlocks on Floor ${GOD_UNLOCK_FLOOR}.</p>`;return;}
  const g=godState(),W=player.wrath&&player.wrath.until>=today()?player.wrath:null;
  const wrathTxt=W?`<div class="godwrath">⚡ <b>${esc(godOf(W.god).n)}'s wrath</b> follows you through ${esc(fmtDue(W.until))}: each day's first quest brings a smite.</div>`:"";
  const curseTxt=player.curse&&player.curse.left>0?`<div class="godwrath">☠ Cursed: −20% XP on your next ${player.curse.left} quest${player.curse.left===1?"":"s"}.</div>`:"";
  if(!g||ui.godPick){
    el.innerHTML=`<p class="muted" style="margin-top:0">Every god down here has an owner. Pick a patron, keep them entertained, and their sponsor keeps the blessings coming. Anger them and they hit back.</p>${wrathTxt}${curseTxt}
      <div class="godlist">${GODS.filter(G=>!W||G.id!==W.god).map(G=>`<div class="godcard" style="--gc:${G.color}">
        <div class="godtop">${godSigil(G.id)}<div><b>${esc(G.n)}</b><div class="muted">${esc(G.dom)} · ${esc(G.from)}</div><div class="godsp">Sponsored by ${esc(G.sponsor)}</div></div></div>
        <div class="godline">${esc(G.line)}</div>
        <ul><li><b>Pleased by:</b> ${esc(G.likes)}</li><li><b>Angered by:</b> ${esc(G.hates)}</li><li><b>Chosen power:</b> ${esc(G.power)}</li></ul>
        ${g&&g.id===G.id?`<span class="muted">Your current god</span>`:`<button class="btn sm${g?"":" gold"}" type="button" data-worship="${G.id}">${g?`Switch to ${esc(G.n)}`:`Worship ${esc(G.n)}`}</button>`}</div>`).join("")}</div>
      ${g?`<p class="muted" style="font-size:14px">Switching means renouncing ${esc(godOf(g.id).n)}: ${WRATH_DAYS} days of wrath, and your new god starts at zero favor.</p><button class="btn ghost sm" type="button" id="godPickCancel">Keep ${esc(godOf(g.id).n)}</button>`:""}`;
    el.querySelectorAll("[data-worship]").forEach(b=>b.onclick=()=>worship(b.dataset.worship));
    const c=$("godPickCancel");if(c)c.onclick=()=>{ui.godPick=null;render();};
    return;
  }
  const G=godOf(g.id),f=g.favor||0,tier=favorTier(f),cost=Math.max(25,Math.round(player.gold*.1)),offered=player.offeredOn===today();
  el.innerHTML=`<div class="godhead" style="--gc:${G.color}">${godSigil(G.id,64)}<div><div class="label">Your patron</div><b class="godname">${esc(G.n)}</b><div class="muted">${esc(G.dom)}</div><div class="godsp">Sponsored by ${esc(G.sponsor)}</div></div></div>
    ${wrathTxt}${curseTxt}
    <div class="godfavor"><div class="top"><span><b>${esc(FAVOR_TIERS[tier][1])}</b></span><span class="num">${f} / 100 favor</span></div>
      <div class="bar"><b style="width:${f}%;background:${G.color}"></b></div>
      <div class="godticks">${FAVOR_TIERS.slice(1).map(([n,t])=>`<span style="left:${n}%">${t}</span>`).join("")}</div></div>
    <ul class="godperks"><li class="${tier>=1?"on":""}">Noticed (25): +5% XP on quests ${esc(G.n)} likes</li><li class="${tier>=2?"on":""}">Favored (50): +10% XP on those quests, and kinder daily whims</li>
      <li class="${tier>=3?"on":""}">Chosen (80): +15% XP on those quests, and ${esc(G.power.charAt(0).toLowerCase()+G.power.slice(1))}</li></ul>
    <div class="muted" style="font-size:14px"><b>Pleased by:</b> ${esc(G.likes)}. <b>Angered by:</b> ${esc(G.hates)}. Your first quest each day rolls ${esc(G.n)}'s whim: usually a gift, sometimes a smite.</div>
    <div class="acts" style="margin-top:10px"><button class="btn gold sm" type="button" id="godOffer"${offered||player.gold<cost?" disabled":""}>${offered?"Offering made today":`Make an offering (${cost} gold, +8 favor)`}</button>
      <button class="btn ghost sm" type="button" id="godSwitch">Switch god</button>
      ${ui.godRenounce?`<span class="godconfirm">Renounce ${esc(G.n)}? ${WRATH_DAYS} days of wrath. <button class="btn sm" type="button" id="godRenYes">Renounce</button><button class="btn ghost sm" type="button" id="godRenNo">Stay faithful</button></span>`:`<button class="linkbtn" type="button" id="godRen">Renounce</button>`}</div>`;
  $("godOffer").onclick=makeOffering;$("godSwitch").onclick=()=>{ui.godPick=true;render();};
  const on=(id,fn)=>{const x=$(id);if(x)x.onclick=fn;};on("godRen",()=>{ui.godRenounce=true;render();});on("godRenNo",()=>{ui.godRenounce=false;render();});on("godRenYes",renounce);
}

/* ---------- Boot ---------- */
/* Tap a panel's title to fold it away; remembered per device. */
/* Pop-up manners, for every dialog at once (v3.27.0). Each dialog closes itself on Escape, so one Escape over a card
   opened from Settings used to close both. Now, with two or more open, Escape closes only the top one (by pressing
   its close button). Tab stays inside the top dialog, and when a dialog closes, focus goes back to where it was. */
(function popupManners(){
  // no layout reads here: a dialog counts as open when it's in the page and not inside something hidden
  const open=()=>[...document.querySelectorAll('[aria-modal="true"]')].filter(d=>!d.closest("[hidden]")&&d.style.display!=="none");
  const closer=d=>d.querySelector('[data-hx],[data-close],button[id$="Close"],button[aria-label^="Close" i]');
  addEventListener("keydown",e=>{
    const ds=open();if(!ds.length)return;const top=ds[ds.length-1];
    if(e.key==="Escape"&&ds.length>1){const c=closer(top);if(c){e.preventDefault();e.stopImmediatePropagation();c.click();}return;}
    if(e.key!=="Tab")return;
    const f=[...top.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>x.getClientRects().length);
    if(!f.length)return;const first=f[0],last=f[f.length-1],a=document.activeElement;
    if(!top.contains(a)){e.preventDefault();first.focus();return;}
    if(e.shiftKey&&a===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus();}
  },true);
  // Remember what had focus when a dialog opened; give it back when that dialog goes away.
  const back=[];let n=0;
  const mo=new MutationObserver(()=>{const ds=open();
    if(ds.length>n){const a=document.activeElement;back.push(a&&a!==document.body&&!ds[ds.length-1].contains(a)?a:null);}
    else if(ds.length<n){while(back.length>ds.length){const el=back.pop();
      if(el&&el.isConnected&&(document.activeElement===document.body||!document.activeElement))try{el.focus({preventScroll:true});}catch(err){}}}
    n=ds.length;});
  // Watch only what can open or close a dialog: things added to or removed from <body>, and the built-in dialogs' hidden flag.
  const watch=()=>{mo.observe(document.body,{childList:true});
    document.querySelectorAll('[aria-modal="true"]').forEach(d=>{let w=d;while(w&&w!==document.body&&!w.hasAttribute("hidden"))w=w.parentElement;
      if(w&&w!==document.body&&!w.__pm){w.__pm=1;mo.observe(w,{attributes:true,attributeFilter:["hidden"]});}});};
  if(document.body)watch();else addEventListener("DOMContentLoaded",watch);
})();
function initPanelFolds(){
  const fold=prefs.fold=prefs.fold||{};
  document.querySelectorAll("main section.panel").forEach(sec=>{
    const h=sec.firstElementChild;if(!h||h.tagName!=="H2"||h.dataset.fold)return;
    const key=sec.id||sec.getAttribute("aria-label")||h.textContent.trim();h.dataset.fold=key;
    h.classList.add("foldh");h.setAttribute("role","button");h.tabIndex=0;
    const set=v=>{sec.classList.toggle("folded",v);h.setAttribute("aria-expanded",String(!v));};
    set(!!fold[key]);
    const flip=()=>{const v=!sec.classList.contains("folded");set(v);if(v)fold[key]=1;else delete fold[key];savePrefs();};
    h.addEventListener("click",e=>{if(e.target.closest("a,button,input,select,label")&&e.target!==h)return;flip();});
    h.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();flip();}});
  });
}
async function boot(){
  $("restoreFile").addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];if(f)readBackupFile(f);});
  // A drawing error must never stop the save from loading.
  try{setupForm();}catch(e){console.error(e);}
  try{renderTabs();
    $("gearBtn").onclick=openGear;try{changelogCheck();renderChangelog();}catch(e){console.warn(e);}setTimeout(checkForUpdate,5000);
    $("achInbox").onclick=openAchInbox;$("histBtn").onclick=openHistory;renderHistBtn();
    {const tb=$("ttsBtn");if(tb)tb.onclick=()=>{prefs.tts=prefs.tts!==true;savePrefs();renderTtsBtn();const c=$("ttsOn");if(c)c.checked=prefs.tts;
      if(prefs.tts){const r=$("tickerRun");announce(ui.news&&ui.news[0]||VO_LIVE,true);}else if(tts.ok)try{speechSynthesis.cancel();}catch(e){}};}
    $("lookWrap").addEventListener("click",e=>{if(e.target.id==="lookWrap")closeLook();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("lookWrap").hidden)closeLook();});
    $("sndBtn").onclick=()=>{prefs.sound=prefs.sound===false;savePrefs();renderSound();if(prefs.sound)SFX.play("coin");else if(player&&!C(player,"mutes")){bump("mutes");checkAch();}};
    renderSound();renderAiCtl();renderShowCtl();try{renderFxCtl();renderModeCtl();}catch(e){}renderInstallCtl();renderIdeas();$("gearClose").onclick=closeGear;
    $("gearWrap").addEventListener("click",e=>{if(e.target.id==="gearWrap")closeGear();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("gearWrap").hidden)closeGear();});
  }catch(e){console.error(e);}
  render();
  let db=null,user=null,uid=null,fbr=null;
  if(window.CRAWL_FB){
    try{fbr=await fbBoot();}catch(e){console.error(e);}
    if(fbr){db=fbr.db;uid=fbr.uid;}
  }
  try{
    if(!fbr&&window.claude&&typeof window.claude.use==="function"){
      [db,user]=await Promise.all([window.claude.use("db"),window.claude.use("user")]);
      uid=user?await user.id():null;
    }
  }catch(e){db=null;}
  try{if(window.claude&&typeof window.claude.use==="function")window.claude.use("downloads").then(n=>{dl=n;render();},()=>{});}catch(e){}
  if(db&&uid){store=await remoteStore(db,uid);setSync("ok","Synced to your account");if(fbr)fbr.net();}
  else{store=localStore();setSync("local","Saved on this device only");}
  const r=render;render=function(){r();if(window._qlUpd)window._qlUpd();};
  renderAccount();renderAiCtl();try{initPanelFolds();}catch(e){console.warn("folds",e);}
}
boot().catch(e=>{console.error(e);setSync("","Couldn't open your save. Reload the page to try again.");});
})();
</script>
