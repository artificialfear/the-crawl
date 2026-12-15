/* ---------- Seeded randomness ----------
   Safe-room bounties, fan mail, sponsors and rival crawlers come from a hash of the date or week,
   so they're stable across reloads and never touch Math.random. */
function hashStr(x){x=String(x);let h=2166136261;for(let i=0;i<x.length;i++){h^=x.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function srand(seed){let a=hashStr(seed);return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const spick=(r,a)=>a[Math.floor(r()*a.length)];

/* ---------- Goals (safe-room bounties and sponsor contracts share these) ---------- */
const GOAL_KINDS={
  count:   {label:c=>`Finish ${c.need} quests`,                                                    hit:()=>true},
  effort:  {label:c=>`Finish ${c.need>1?c.need+" quests":"a quest"} rated ${EFFORT[c.param].n} or harder`, hit:(t,x,c)=>t.effort>=c.param},
  overdue: {label:c=>c.need>1?`Clear ${c.need} overdue quests`:"Clear an overdue quest",            hit:(t,x)=>x.late},
  stat:    {label:c=>`Finish ${c.need>1?c.need+" quests":"a quest"} that trains ${STATS[c.param]?STATS[c.param].n:c.param}`, hit:(t,x,c)=>t.stat===c.param},
  ontarget:{label:c=>`Finish ${c.need>1?c.need+" quests":"a quest"} within your estimate (enter the time)`, hit:(t,x)=>x.onTarget},
  repeat:  {label:c=>`Finish ${c.need>1?c.need+" routines or habits":"a routine or habit"}`,          hit:t=>!!t.rec}};
const goalText=c=>GOAL_KINDS[c.kind].label(c);
function goalPool(){
  const open=tasks.filter(t=>!t.done&&!isResting(t)),td=today();
  const pool=[{kind:"count",need:3,gold:50},{kind:"effort",param:3,need:1,gold:45},{kind:"ontarget",need:1,gold:55}];
  if(open.some(t=>t.effort>=4))pool.push({kind:"effort",param:4,need:1,gold:80,box:"bronze"});
  if(open.some(t=>isLate(t,td)))pool.push({kind:"overdue",need:1,gold:60});
  [...new Set(open.map(t=>t.stat))].filter(k=>STATS[k]).forEach(k=>pool.push({kind:"stat",param:k,need:1,gold:35}));
  if(open.some(t=>t.rec))pool.push({kind:"repeat",need:1,gold:35});
  return pool;
}

/* ---------- Safe room ----------
   The first time you open the app each day you land in the safe room: rest once, take one bounty,
   read the fan mail and deal with sponsor offers. The cook is an original character. */
const COOK="Gristle";
function safeToday(){const x=player.safe;return x&&x.day===today()?x:null;}
function enterSafe(){
  const td=today(),r=srand("safe|"+td+"|"+(player.safeVisits||0));
  const pool=goalPool(),opts=[],used=new Set();
  while(opts.length<3&&used.size<pool.length){const i=Math.floor(r()*pool.length);if(used.has(i))continue;used.add(i);opts.push(pool[i]);}
  player.safe={day:td,rested:false,left:false,opts,bounty:null,mail:fanMail(r),host:cookLine(r)};
  player.safeVisits=(player.safeVisits||0)+1;
  ui.safeOpen=null;
}
function cookLine(r){
  const p=player,od=tasks.filter(t=>isLate(t,today())).length;
  if(!(p.safeVisits||0))return "First time? House rules: no fighting, no crying in the stew, and you bus your own bowl.";
  if(p.hp<maxHp(p)*.4)return "Sit. Eat. You look like a sandwich somebody dropped on the stairs.";
  if(od>=3)return `Heard you've got ${od} quests rotting out there. Not my business. Eat anyway.`;
  if((p.streak||0)>=5)return `${p.streak} days straight. The kitchen's running a pool on when you crack. I've got Thursday.`;
  return spick(r,["Soup's mostly soup today. Don't ask about the rest.","You again. Good. The regulars were getting boring.",
    "Rest up. The hallway out there doesn't care how tired you are. I do, a little. Don't spread it around.",
    "Bounty board's fresh. Pick one you'll actually finish this time.","Somebody left you mail. It smells like a fan. Most of them do."]);
}
function fanMail(r){
  const p=player,od=tasks.filter(t=>isLate(t,today())).length,ap=activePet(),rk=p.rank&&p.rank.last;
  const L=[`I've watched all ${p.doneCount||0} of your quests. I have no other hobbies. Please never stop.`,
    "My family argues every night about whether you're a genius or a disaster. Dinner is tense. Keep going.",
    "I tried doing my own to-do list after watching you. I lasted four minutes. You're my hero."];
  if(od)L.push(`You have ${od} overdue quest${od===1?"":"s"}. I started a support group about it. It's just me. We meet daily.`);
  if((p.streak||0)>=3)L.push(`A ${p.streak}-day streak! I built a shrine. My landlord has questions.`);
  if(ap)L.push(`Please tell ${ap.name} I said hi. Don't tell ${ap.name} about my other favorite pets.`);
  if(p.hp<maxHp(p)*.4)L.push("Your HP is scary low. I'm not worried. I'm emotionally invested, which is worse.");
  if(rk)L.push(`Ranked #${rk}? Robbed. I've written to the producers ${rk*3} times. They've blocked me ${rk*2} times.`);
  return {from:spick(r,CHAT_HANDLES),text:spick(r,L)};
}
function rest(){
  const x=safeToday();if(!x||x.rested)return;
  const mx=maxHp(player),gain=Math.min(mx-player.hp,Math.round(mx*.3));if(gain<=0)return;
  x.rested=true;player.hp+=gain;bump("rests");pushEvent(`Rested in the safe room: +${gain} HP`);
  persist();render();toast(`You napped in a booth. +${gain} HP. ${COOK} put a blanket on you and will deny it.`);
}
function takeBounty(i){
  const x=safeToday();if(!x||x.bounty||!x.opts[i])return;
  x.bounty=Object.assign({have:0,done:false},x.opts[i]);
  persist();render();
  toast(`Bounty taken: ${goalText(x.bounty)}. Pays ${x.bounty.gold} gold${x.bounty.box?" and a Bronze Box":""} if you finish it today.`);
}
/* Shelter day: once per floor, hide out for the day. Tomorrow morning's overdue damage (and the boss
   healing that comes with it) is blocked, but your quests earn no viewers today. */
const shelterUsed=()=>{const b=player.boss;return !!(b&&player.shelter&&player.shelter.week===b.week);};
const shelteredToday=()=>!!(player.shelter&&player.shelter.day===today());
function takeShelter(){
  if(!player.boss||shelterUsed())return;
  if(!ui.confirmShelter){ui.confirmShelter=true;render();return;}
  ui.confirmShelter=false;
  player.shelter={week:player.boss.week,day:today()};bump("shelters");
  pushEvent("Sheltered in the safe room for the day");say("shelter",{});
  persist();render();
  toast(`Sheltering today. Tomorrow morning's overdue damage can't reach you, and your quests earn no viewers until ${DAY_END_TXT}`);
}
function leaveSafe(){const x=safeToday();if(x){x.left=true;persist();}setTab("quests");render();}

/* ---------- Sponsors ----------
   Each viewer milestone brings one sponsor offer. Taking the deal pays a box up front and signs you to
   a 3-day contract: finish it for a gold bonus, miss it and you forfeit the stake. Brands are invented. */
const VIEWER_STEPS=[10e3,25e3,50e3,100e3,250e3,500e3,1e6,2.5e6,5e6,1e7,2.5e7,5e7,1e8];
const STEP_BOX=["bronze","silver","silver","gold","gold","legendary"];
const BRANDS=[["Cold Coffee Co.","It was hot when you started."],["Snooze Button Deluxe","Nine more minutes of regret."],
  ["The Couch","It's not going anywhere. Neither are you."],["Tabs You'll Read Later","You won't."],["The Junk Drawer","Everything you need, somewhere."],
  ["Grimdark Granola","Breakfast for people who've seen things."],["Spite Energy","Finish it just to prove them wrong."],["Overdue Fines LLC","We'll wait. We're very good at waiting."]];
const viewerStep=v=>{let i=0;while(i<VIEWER_STEPS.length&&v>=VIEWER_STEPS[i])i++;return i;};
function makeOffer(i){
  const r=srand("sponsor|"+i),[brand,pitch]=BRANDS[i%BRANDS.length];
  const c=spick(r,[{kind:"count",need:4+Math.min(4,i)},{kind:"effort",param:4,need:1+Math.floor(i/4)},{kind:"effort",param:3,need:2+Math.min(2,Math.floor(i/2))},
    {kind:"ontarget",need:2},{kind:"count",need:6+Math.min(6,i)}]);
  const base=40+30*i;
  return {id:newId(),brand,pitch,tier:STEP_BOX[Math.min(i,STEP_BOX.length-1)],cond:Object.assign({have:0},c),stake:Math.round(base*rcFx(player,null).stake),bonus:base*2,milestone:VIEWER_STEPS[i]};
}
function acceptOffer(id){
  const o=(player.offers||[]).find(x=>x.id===id);if(!o)return;
  player.offers=player.offers.filter(x=>x.id!==id);
  const box=giveBox(o.tier,`Sponsor: ${o.brand}`);
  player.contracts=(player.contracts||[]).concat({id:o.id,brand:o.brand,cond:o.cond,deadline:addDays(today(),3),stake:o.stake,bonus:o.bonus});
  player.sponsorsTaken=(player.sponsorsTaken||0)+1;
  pushEvent(`Signed with ${o.brand}: ${goalText(o.cond)} by ${fmtDue(addDays(today(),3))}`);
  say("signed",{brand:o.brand});
  persist();render();
  toast(`${o.brand} sent a ${BOXES[o.tier].n}. Now hold up your end: ${goalText(o.cond)} by ${fmtDue(addDays(today(),3))}.`,"",()=>goBoxes(),"To the Safe Room");
  checkAch();
}
function declineOffer(id){
  const o=(player.offers||[]).find(x=>x.id===id);if(!o)return;
  player.offers=player.offers.filter(x=>x.id!==id);pushEvent(`Turned down ${o.brand}`);say("declined",{brand:o.brand});bump("declined");
  persist();render();checkAch();
}

/* Quest completion feeds today's bounty and every open contract. */
function progressGoals(t,x){
  const msgs=[],evs=[];
  const sr=safeToday();
  if(sr&&sr.bounty&&!sr.bounty.done&&GOAL_KINDS[sr.bounty.kind].hit(t,x,sr.bounty)){
    const c=sr.bounty;c.have=(c.have||0)+1;
    if(c.have>=c.need){c.done=true;c.gold=Math.round(c.gold*(1+rcFx(player,null).bounty));player.gold+=c.gold;if(c.box)giveBox(c.box,"Safe-room bounty");player.viewers=(player.viewers||0)+3000;
      player.bounties=(player.bounties||0)+1;pushEvent(`Bounty complete: +${c.gold} gold`);
      msgs.push(`<span class="big">Bounty complete</span> ${esc(goalText(c))}: +${c.gold} gold${c.box?" and a Bronze Box":""}. ${COOK} nods. That's the nicest thing he does.`);}
  }
  const keep=[];
  for(const k of (player.contracts||[])){
    if(GOAL_KINDS[k.cond.kind].hit(t,x,k.cond))k.cond.have=(k.cond.have||0)+1;
    if(k.cond.have>=k.cond.need){k.bonus=Math.round(k.bonus*(1+rcFx(player,null).bounty+themeFx(player).contract));player.gold+=k.bonus;player.viewers=Math.round((player.viewers||0)*1.08);player.contractsDone=(player.contractsDone||0)+1;
      pushEvent(`Contract complete for ${k.brand}: +${k.bonus} gold`);evs.push("contract");
      msgs.push(`<span class="big">Contract complete</span> ${esc(k.brand)} pays you ${k.bonus} gold. They'd like you to hold the product more naturally next time.`);}
    else keep.push(k);
  }
  player.contracts=keep;
  const pm=progressPledge(t,x);if(pm){msgs.push(pm);evs.push("pledgekept");}
  return {msgs,evs};
}

/* ---------- The talk show ----------
   After a standout moment (top 10, a Floor boss kill, a hot streak, a big week) one of three invented hosts
   invites you on. Three questions built from your real stats, three ways to answer each, then the host puts
   you on the spot with a public pledge. Keep it for a big payout; break it and the ticker won't let it go.
   At most one invitation per floor. */
const HOSTS={
  chet:{n:"Chet Velvet",show:"Tonight with Chet Velvet",style:"soft",bg:"#4b2385",
    hi:["Folks, you know them, you tolerate them, it's {name}!","Please welcome a crawler who is, legally, still alive: {name}!","Our next guest has done several things. Some on purpose. {name}!"],
    pledge:"So here's my challenge, and I say this with love and a contract: {goal} by {due}. On live TV. Yes?",
    good:["Ha! Love it. The audience loves it. Mostly the audience.","That's going straight into the promo reel.","Smooth. Suspiciously smooth."],
    bad:["Oof. We'll cut that. We won't, but we'll say we will.","The silence you're hearing is the audience reconsidering.","Let's go to commercial. Emotionally."]},
  spill:{n:"Marla & Dex",show:"The Morning Spill",style:"gossip",bg:"#11706f",
    hi:["Good morning! Today's tea is piping hot and it is {name}!","Dex, look who finally said yes to us! {name}, everybody!","Grab your coffee, we've got {name} on the couch!"],
    pledge:"Okay, okay, before we let you go: {goal} by {due}. Pinky promise, on air. Deal?",
    good:["Dex is literally clapping. Dex never claps.","Oh, that's going in the group chat.","We stan an honest crawler. Or a liar with confidence."],
    bad:["...Marla, I don't think they meant that as a joke.","We'll be discussing that one tomorrow. And the day after.","Yikes. Respectfully. Yikes."]},
  coach:{n:"Coach Brick Halloran",show:"Crawl Center",style:"stats",bg:"#1e5a2a",
    hi:["Welcome to Crawl Center. I've got the tape, I've got the numbers, and I've got {name}.","Let's break down the film with the crawler herself or himself or themselves: {name}!","Here's a crawler with stats. Some of them good. {name}, welcome."],
    pledge:"Here's what I want to see this week: {goal} by {due}. I'll be watching the tape. Commit?",
    good:["That's a winner's answer. I'm writing it on the whiteboard.","Now THAT is some fundamentals talk.","Good. Put that in the playbook."],
    bad:["That's a turnover. Right there. Turnover.","I'd bench you for that answer if I could.","Back to the film room with you."]}};
const HOST_KEYS=Object.keys(HOSTS);

function hostSVG(k){
  const H=HOSTS[k],K="#111";
  let s=`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="100" height="100" fill="${H.bg}"/><circle cx="50" cy="42" r="38" fill="#fff" opacity=".12"/><g stroke="${K}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">`;
  const eye=(x,y,r,px,py,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c||"#fff"}"/><circle cx="${x+(px||0)}" cy="${y+(py||0)}" r="${(r*.45).toFixed(1)}" fill="${K}"/><circle cx="${x+(px||0)-r*.18}" cy="${y+(py||0)-r*.2}" r="${(r*.14).toFixed(1)}" fill="#fff" stroke="none"/>`;
  if(k==="chet"){ // a grinning lime jelly in a tux, three eye-stalks and a tentacle pompadour
    s+=`<path d="M14 100 Q16 80 30 76 L70 76 Q84 80 86 100 Z" fill="#2a1840"/><path d="M40 76 L50 94 L60 76 Z" fill="#fff"/><path d="M41 80 L50 85 L59 80 L59 89 L50 85 L41 89 Z" fill="#ff3fa4"/>`;
    s+=`<path d="M22 54 Q18 22 50 20 Q82 22 78 54 Q78 80 50 80 Q22 80 22 54 Z" fill="#9be15d"/><path d="M26 60 Q30 74 50 76 Q36 70 32 56 Z" fill="#6fb33a" stroke="none"/>`;
    s+=`<path d="M30 24 Q20 2 40 6 Q34 12 40 18 Q46 0 62 6 Q54 10 58 20 Q72 8 76 22" fill="#b44dff"/>`;
    s+=`<path d="M34 30 Q30 18 26 12 M50 26 L50 8 M66 30 Q72 18 78 14" fill="none" stroke-width="3"/>`+eye(26,11,6,1,1,"#fff6a8")+eye(50,7,7.5,0,1.5)+eye(78,13,5,-1,1,"#ffb3e0");
    s+=`<path d="M28 50 Q50 74 72 50 Q50 58 28 50 Z" fill="#fff"/>`;
    for(let x=31;x<=69;x+=4.75)s+=`<path d="M${x.toFixed(1)} ${(50+Math.sin((x-28)/44*Math.PI)*6).toFixed(1)} L${(x+2.4).toFixed(1)} ${(55+Math.sin((x-28)/44*Math.PI)*7).toFixed(1)}" stroke-width="1.2"/>`;
    s+=[[30,64,3],[70,66,2.4],[40,30,2],[68,34,2.6],[26,46,1.8]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#6fb33a" stroke="none"/>`).join("")+`<path d="M58 62 Q62 72 58 78 Q55 72 56 64 Z" fill="#7fd8ff" stroke-width="1.6"/>`;
    s+=`<circle cx="36" cy="40" r="2" fill="${K}" stroke="none"/><circle cx="64" cy="40" r="2" fill="${K}" stroke="none"/><path d="M82 26 l6 -6 M86 34 l8 -2" stroke="#d4ad55" stroke-width="2"/>`;
  }
  if(k==="spill"){ // one body, two heads: a lipsticked cyclops and a four-eyed frilly gremlin in glasses
    s+=`<path d="M10 100 Q14 72 50 70 Q86 72 90 100 Z" fill="#ff7a1f"/><path d="M38 72 Q50 84 62 72" fill="none" stroke="#d4ad55" stroke-width="3"/>`;
    s+=`<path d="M34 72 Q30 60 30 54" fill="none" stroke-width="9"/><path d="M34 72 Q30 60 30 54" fill="none" stroke="#ff6fb5" stroke-width="5"/><path d="M66 72 Q72 62 72 58" fill="none" stroke-width="9"/><path d="M66 72 Q72 62 72 58" fill="none" stroke="#56d68a" stroke-width="5"/>`;
    s+=`<path d="M10 36 Q10 12 30 12 Q50 12 50 36 Q50 56 30 58 Q10 56 10 36 Z" fill="#ff6fb5"/><path d="M22 12 Q18 2 12 0 M38 12 Q42 2 48 2" fill="none" stroke-width="2"/><circle cx="12" cy="1" r="3.4" fill="#fff6c8"/><circle cx="48" cy="2" r="3.4" fill="#fff6c8"/>`;
    s+=eye(30,32,12,2,1)+`<path d="M18 24 Q30 14 42 24" fill="none" stroke-width="2"/><path d="M20 47 Q30 54 40 47 Q30 50 20 47 Z" fill="#e8283c"/><circle cx="9" cy="42" r="3" fill="#7fd8ff"/>`;
    s+=`<path d="M56 44 L52 38 L58 38 L56 32 L62 34 L64 28 L68 33 L74 28 L76 34 L82 32 L80 38 L88 38 L84 44 Q86 60 72 62 Q56 60 56 44 Z" fill="#56d68a"/>`;
    s+=eye(64,42,4,1,0)+eye(77,42,4,-1,0)+eye(66,51,3,1,0,"#fff6a8")+eye(76,51,3,-1,0,"#fff6a8")+`<path d="M58 42 L84 42" stroke-width="1.6"/><circle cx="64" cy="42" r="5.4" fill="none" stroke-width="1.8"/><circle cx="77" cy="42" r="5.4" fill="none" stroke-width="1.8"/>`;
    s+=`<path d="M67 57 Q71 59 75 57" fill="none" stroke-width="1.8"/>`;
  }
  if(k==="coach"){ // a rock-shelled crab-thing: six eyes in a row, mandibles, a headset on an antenna, whistle in a claw
    s+=`<path d="M16 100 Q18 78 50 76 Q82 78 84 100 Z" fill="#e8283c"/><path d="M40 78 L50 90 L60 78" fill="#fff"/><text x="50" y="98" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" stroke="none" font-family="system-ui">00</text>`;
    s+=`<path d="M8 74 Q2 58 12 50 Q20 56 18 64 Q24 60 26 66 Q22 76 8 74 Z" fill="#ff8a5c"/><rect x="2" y="44" width="12" height="7" rx="3" fill="#c9cdd6" transform="rotate(-25 8 47)"/>`;
    s+=`<path d="M92 74 Q98 58 88 50 Q80 56 82 64 Q76 60 74 66 Q78 76 92 74 Z" fill="#ff8a5c"/>`;
    s+=`<path d="M22 60 Q16 30 34 20 Q50 12 66 20 Q84 30 78 60 Q72 76 50 76 Q28 76 22 60 Z" fill="#8a7a6a"/><path d="M30 28 L38 34 M60 22 L64 30 M72 40 L66 44 M28 48 L34 46" stroke-width="1.6"/>`;
    s+=`<path d="M22 37 L78 37 L75 53 L25 53 Z" fill="#2a2438"/>`+[30,39.5,49,58.5,68].map((x,i)=>`<circle cx="${x}" cy="45" r="${i%2?5.5:6.5}" fill="#ffe14d" opacity=".35" stroke="none"/>`+eye(x,45,i%2?3.6:4.4,0,.6,"#ffe14d")).join("")+eye(76,32,2.6,0,.4,"#ffe14d")+eye(24,32,2.2,0,.4,"#ffe14d");
    s+=`<path d="M40 60 Q36 70 42 74 L44 66 Z M60 60 Q64 70 58 74 L56 66 Z" fill="#c9cdd6"/><path d="M42 62 Q50 66 58 62" fill="none" stroke-width="2"/>`;
    s+=`<path d="M50 18 L50 4" stroke-width="2.4"/><circle cx="50" cy="4" r="3" fill="#ff3fa4"/><path d="M30 24 Q50 10 70 24" fill="none" stroke-width="3"/><rect x="24" y="22" width="9" height="12" rx="3" fill="#1d1a2e"/><path d="M28 34 Q30 54 40 58" fill="none" stroke-width="1.8"/><circle cx="40" cy="58" r="2.2" fill="#1d1a2e"/>`;
  }
  return s+`</g><rect x="0" y="0" width="100" height="100" fill="none" stroke="${K}" stroke-width="5"/></svg>`;
}

/* Everything the questions can talk about, from your real save */
function showCtx(){
  const p=player,td=today(),open=tasks.filter(t=>!t.done&&!isResting(t)),od=open.filter(t=>isLate(t,td)).sort((a,b)=>a.due<b.due?-1:1);
  const wk=Date.now()-7*864e5,done=tasks.filter(t=>t.done&&t.doneAt>=wk).sort((a,b)=>(b.xpEarned||0)-(a.xpEarned||0));
  const ap=activePet(p),wr=wearing(p),wpn=ITEMS.find(i=>i.id===wr.weapon),arm=ITEMS.find(i=>i.id===wr.armor);
  const stats=Object.keys(STATS).sort((a,b)=>(p.stats[b]||0)-(p.stats[a]||0));
  return {name:p.name,od:od.length,oldT:od[0]&&od[0].title,oldD:od[0]?daysBetween(od[0].due,td):0,streak:(p.lastDoneDate===td||p.lastDoneDate===addDays(td,-1))?(p.streak||0):0,
    done:p.doneCount||0,week:done.length,big:done[0]&&done[0].title,pet:ap&&ap.name,petKind:ap&&PETS[ap.key].n,bond:ap?bondLevel(ap.bond):0,
    lvl:levelInfo(p.xp||0).L,floor:p.boss?p.boss.floor:1,boss:p.boss&&!hunting(p.boss)?p.boss.name:null,rank:p.rank&&p.rank.last,viewers:fmtViewers(p.viewers||0),gold:p.gold||0,
    topStat:STATS[stats[0]].n,lowStat:STATS[stats[stats.length-1]].n,best:C(p,"bestDay"),wpn:wpn&&wpn.n,arm:arm&&arm.n,kos:C(p,"kos"),quit:C(p,"abandoned"),
    rc:raceOf(p)?`${raceOf(p).n} ${classOf(p)?classOf(p).n:""}`.trim():null,ach:Object.keys(p.ach||{}).length,open:open.length};
}
/* Question bank: tag (soft/gossip/stats/any), when it applies, the question and three answers (humble, cocky, chaotic) */
const SHOW_Q=[
  {tag:"stats",when:c=>c.od>0&&c.oldT,v:"That one quest has been overdue for a while now. Walk us through that.",q:c=>`"${c.oldT}" has been overdue for ${c.oldD} day${c.oldD===1?"":"s"}. Walk us through that.`,a:["It's on my list. Which is, I realize, the problem.","I'm letting it build suspense. Ratings, Coach.","I've grown attached to it. It's family now."]},
  {tag:"stats",when:c=>c.od>=3,v:"So many overdue quests on your board. Is that a strategy, or a cry for help?",q:c=>`${c.od} overdue quests on your board. Is that a strategy or a cry for help?`,a:["A cry for help. A quiet one.","Strategy. They're bait. The bosses get cocky.","I don't look at that part of the board. Out of respect."]},
  {tag:"soft",when:c=>c.streak>=3,v:"Look at that streak! How do you stay so consistent?",q:c=>`A ${c.streak}-day streak! How do you stay so consistent?`,a:["Honestly? Fear. Mostly fear.","Discipline. Talent. A face built for television.","I don't sleep. I just reboot."]},
  {tag:"gossip",when:c=>!!c.pet,v:"Be honest. Is your pet the real star of your show?",q:c=>`Be honest: is ${c.pet} the real star of your show?`,a:c=>[`Absolutely. I'm just ${c.pet}'s driver.`,`${c.pet} is a supporting character and knows it.`,`${c.pet} has a better agent than I do.`]},
  {tag:"gossip",when:c=>!!c.pet&&c.bond>=5,v:"You and your pet are getting close. Are you two... exclusive?",q:c=>`Bond level ${c.bond} with ${c.pet}. Are you two... exclusive?`,a:["We're taking it one quest at a time.","Everyone wants a piece of this partnership.","We don't label it. We just loot."]},
  {tag:"gossip",when:c=>!!c.wpn,v:"Let's talk fashion. That weapon: statement piece, or cry for help?",q:c=>`Let's talk fashion. The ${c.wpn}: statement piece or cry for help?`,a:["It was what the box gave me. I work with what I have.","Statement piece. The statement is 'I win.'","I named it. I won't tell you the name. It's personal."]},
  {tag:"gossip",when:c=>!!c.arm,v:"Who dressed you? That armor is getting a lot of chatter.",q:c=>`Who dressed you? That ${c.arm} is getting a lot of chatter.`,a:["Mostly the loot box. I just said yes.","I dress myself. Clearly. Look at me.","A goblin. I owe him money now."]},
  {tag:"gossip",when:c=>!c.arm&&!c.wpn,q:()=>"Still in the jeans and the stained T-shirt. Is that a look?",a:["It's a budget.","It's a brand. People recognize the stain.","The stain is load-bearing at this point."]},
  {tag:"stats",when:c=>c.best>=5,v:"That many quests in a single day? Walk me through that game plan.",q:c=>`${c.best} quests in a single day. Walk me through that game plan.`,a:["Small quests, one at a time. Nothing fancy.","I simply decided to be incredible that day.","I don't remember. I blacked out. Productively."]},
  {tag:"stats",when:c=>!!c.rank,v:"Look at your rank this floor. What's the gap between you and number one?",q:c=>`You're ranked #${c.rank} this floor. What's the gap between you and number one?`,a:["Effort, mostly. I'm working on it.","The gap is called 'they haven't met me yet.'","The gap is a sandwich. I paused for a sandwich."]},
  {tag:"stats",when:c=>c.week>=1&&!!c.big,v:"Your biggest hit this week. Was that the plan all along?",q:c=>`Your biggest hit this week was "${c.big}". Was that the plan all along?`,a:["Honestly I just started and kept going.","Every move is planned. Several moves ahead.","No. I thought it was a different quest."]},
  {tag:"soft",when:c=>c.week===0,q:()=>"Quiet week on the board. Are you saving yourself for the big moments?",a:["Just a slow week. I'll pick it up.","Absolutely. You don't waste peak performance on Tuesdays.","I was building a fort. A metaphorical fort. Also a real one."]},
  {tag:"stats",when:()=>true,v:"Your best stat is way ahead of your worst one. Is that a weakness?",q:c=>`Your ${c.topStat} is way ahead of your ${c.lowStat}. Is that a weakness?`,a:c=>[`Yeah. ${c.lowStat} is on the to-do list.`,`I prefer to call it specialization.`,`${c.lowStat} and I are on a break.`]},
  {tag:"soft",when:()=>true,v:"Another level, and still going. What keeps you crawling?",q:c=>`Level ${c.lvl} and still going. What keeps you crawling?`,a:["The quests aren't going to finish themselves. I checked.","Destiny. And the sponsors.","The snacks in the safe room. Gristle's soup changed me."]},
  {tag:"any",when:c=>!!c.boss,v:"There's a boss waiting for you right now. Any message for them?",q:c=>`${c.boss} is waiting for you right now. Any message for them?`,a:c=>["Respect. See you soon.","Start writing your farewell speech.",`${c.boss}, if you're watching: I left the oven on in your lair.`]},
  {tag:"any",when:c=>c.kos>=1,v:"You've been knocked out before. Do you think about it?",q:c=>`You've been knocked out ${c.kos} time${c.kos===1?"":"s"}. Do you think about it?`,a:["Every day. It keeps me humble.","Strategic naps. Very advanced.","I was resting my eyes. Aggressively."]},
  {tag:"any",when:c=>c.quit>=2,v:"You've abandoned a few quests. Commitment issues?",q:c=>`You've abandoned ${c.quit} quests. Commitment issues?`,a:["Some quests weren't meant to be.","I don't abandon quests. I release them into the wild.","Who's asking? Is this about the gym membership?"]},
  {tag:"soft",when:c=>c.done>=25,v:"Look at all those finished quests! What's the secret?",q:c=>`${c.done} quests finished! What's the secret?`,a:["Breaking things into small steps.","Talent. You can't teach it. You can sell it, though.","I outsource to my future self. He hates me."]},
  {tag:"gossip",when:c=>!!c.rc,v:"That race and class combo! The fans have opinions. Any regrets?",q:c=>`A ${c.rc}! The fans have opinions. Any regrets?`,a:["No regrets. Some adjustments.","It was the only correct choice and everyone knows it.","I pointed at the screen with my eyes closed."]},
  {tag:"gossip",when:c=>c.ach>=20,v:"All those achievements. Do you even look at them anymore?",q:c=>`${c.ach} achievements. Do you even look at them anymore?`,a:["I appreciate every single one.","I have a guy who looks at them for me.","The System sends them like spam. I've set up a filter."]},
  {tag:"any",when:c=>c.gold>=300,v:"You're sitting on a pile of gold. Any big purchases planned?",q:c=>`You're sitting on ${c.gold} gold. Any big purchases planned?`,a:["Saving it. Responsibly.","A statue. Of me. Outside your studio.","Seventeen loot boxes and a hat for the hat."]},
  {tag:"soft",when:c=>c.open>=10,v:"Look at all those quests on the board right now! How do you decide what to do first?",q:c=>`${c.open} quests on the board right now! How do you decide what to do first?`,a:["The scariest one first, usually.","Whatever the cameras are pointed at.","I close my eyes and point. Like with the race and class booth."]},
  {tag:"stats",when:()=>true,v:"All those viewers tuned in. Does the pressure get to you?",q:c=>`${c.viewers} viewers are tuned in. Does the pressure get to you?`,a:["Sometimes. I try to focus on the next quest.","Pressure? I am the pressure.","I pretend they're all wearing pajamas. It doesn't help."]},
  {tag:"any",when:()=>true,v:"Look how deep you've crawled. Where do you see yourself in five floors?",q:c=>`Floor ${c.floor}. Where do you see yourself in five floors?`,a:["Hopefully a little further along. One floor at a time.","Floor one hundred. Top of the rankings. Own show.","In a safe room, asleep, finally."]},
];
const ANSWER_STYLES=[["humble","Humble"],["cocky","Cocky"],["chaotic","Chaotic"]];

/* Invitations: one per floor, after a standout moment */
function showReason(p){
  const b=p.boss;if(!b)return null;
  if(b.defeated)return `You cleared Floor ${b.floor}. The bookers noticed.`;
  if(p.rank&&p.rank.week===b.week&&p.rank.top10)return `You cracked the crawler top 10 on Floor ${b.floor}.`;
  const td=today(),st=(p.lastDoneDate===td||p.lastDoneDate===addDays(td,-1))?(p.streak||0):0;
  if(st>=5)return `Your ${st}-day streak is the talk of the dungeon.`;
  if((b.kills||[]).length>=3)return `Three bosses down already on Floor ${b.floor}.`;
  return null;
}
function showTick(){
  const p=player,S=p.show=p.show||{},b=p.boss;let ch=false;
  if(S.invite&&Date.now()>S.invite.expires){S.invite=null;S.lastFloor=b?b.floor:S.lastFloor;pushEvent("A talk show invitation expired. The booker has moved on to a juggling act.");ch=true;}
  if(!S.invite&&!S.pledge&&b&&S.lastFloor!==b.floor&&(p.doneCount||0)>=3){
    const why=showReason(p);
    if(why){const r=srand("host|"+b.week+"|"+(S.n||0)),host=spick(r,HOST_KEYS);
      S.invite={id:newId(),host,why,at:Date.now(),expires:Date.now()+48*36e5,floor:b.floor};S.lastFloor=b.floor;ch=true;
      pushEvent(`Invited onto ${HOSTS[host].show}`);
      setTimeout(()=>toast(`<span class="big">You're invited on ${esc(HOSTS[host].show)}</span> ${esc(why)} The invitation expires in 48 hours.`,"lvl",()=>openShow(),"Go on the show"),700);}
  }
  const pl=S.pledge;
  if(pl&&today()>pl.deadline){ // broken
    const lost=Math.round((p.viewers||0)*(pl.ante?.2:.15));p.viewers=Math.max(0,(p.viewers||0)-lost);
    S.pledge=null;S.broken=(S.broken||0)+1;S.mock={until:addDays(today(),3),host:pl.host,goal:goalText(pl.cond)};ch=true;
    pushEvent(`Broke a promise made on ${HOSTS[pl.host].show}: −${fmtViewers(lost)} viewers`,true);
    setTimeout(()=>toast(`You broke your promise on ${esc(HOSTS[pl.host].show)}. ${fmtViewers(lost)} viewers left, and ${esc(HOSTS[pl.host].n)} will be bringing it up for days.`,"bad"),800);
    setTimeout(()=>checkAch(["pledgebroken"]),1200);
  }
  return ch;
}
function declineShow(){
  if(godState()&&godState().id==="anansi"){addFavor(-10);setTimeout(()=>toast("Anansi wanted that story: −10 favor.","bad"),600);}
  const S=player.show||{};if(!S.invite)return;
  S.invite=null;player.viewers=Math.round((player.viewers||0)*.98);pushEvent("Turned down a talk show. The audience is calling it cowardice.");
  S.dodge={until:addDays(today(),1)};persist();render();toast("You declined. The booker sighed audibly. −2% viewers.");
}
/* Pledge: scaled to what you actually do */
function pledgeOffer(cocky){
  const wk=Date.now()-7*864e5,perDay=tasks.filter(t=>t.done&&t.doneAt>=wk).length/7;
  const r=srand("pledge|"+today()+"|"+(player.show&&player.show.n||0)),od=tasks.filter(t=>isLate(t,today())).length;
  const need=Math.max(3,Math.round(perDay*3*1.25)+cocky);
  const pool=[{kind:"count",need},{kind:"effort",param:3,need:Math.max(2,Math.round(need/2))}];
  if(od>=2)pool.push({kind:"overdue",need:Math.min(od,3+cocky)});
  const weak=Object.keys(STATS).sort((a,b)=>(player.stats[a]||0)-(player.stats[b]||0))[0];pool.push({kind:"stat",param:weak,need:2+cocky});
  const c=spick(r,pool);return Object.assign({have:0},c);
}
function pledgeReward(cond,ante,cocky){const g=Math.round((90+35*cond.need)*(ante?2:1)*(1+.25*cocky));return {gold:g,box:ante?"gold":"silver"};} // Celestial Boxes are too rare to promise on a talk show

/* The interview */
function openShow(){
  const S=player.show||{},inv=S.invite;if(!inv)return;
  const H=HOSTS[inv.host],ctx=showCtx(),r=srand("qs|"+inv.id);
  const fit=SHOW_Q.filter(q=>{try{return q.when(ctx);}catch(e){return false;}});
  const pri=fit.filter(q=>q.tag===H.style),rest=fit.filter(q=>q.tag!==H.style);
  const pickN=(arr,n)=>{arr=arr.slice();const out=[];while(arr.length&&out.length<n)out.push(arr.splice(Math.floor(r()*arr.length),1)[0]);return out;};
  const qs=pickN(pri,2).concat(pickN(rest,3)).slice(0,3);
  const st={step:0,hype:0,cocky:0,viral:false,log:[]};
  const ansOf=q=>typeof q.a==="function"?q.a(ctx):q.a;
  document.querySelectorAll(".victory").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory talkshow";
  const meter=()=>`<div class="hype"><span>Audience</span><i><b style="width:${Math.max(4,Math.min(100,50+st.hype*8))}%"></b></i></div>`;
  const frame=(inner)=>`<div class="vcard tcard" role="dialog" aria-label="${esc(H.show)}"><div class="tbar"><span class="onair">● On air</span><span class="tshow">${esc(H.show)}</span></div>
    <div class="tstage"><div class="thost">${hostSVG(inv.host)}<span>${esc(H.n)}</span></div><div class="tbody">${inner}</div></div>${meter()}</div>`;
  const draw=()=>{
    if(st.step===0){ov.innerHTML=frame(`<div class="bubble tq">${esc(fill(spick(r,H.hi),{name:player.name}))}</div><div class="tsub muted">${esc(inv.why)} Three questions, then ${esc(H.n.split(" ")[0])} will put you on the spot.</div><button class="btn gold" type="button" data-t="go">Take a seat</button>`);}
    else if(st.step<=qs.length){const q=qs[st.step-1];
      ov.innerHTML=frame(`<div class="tqn">Question ${st.step} of ${qs.length}</div><div class="bubble tq">${esc((()=>{const t=q.q(ctx);voNote(t,q.v||t);return t;})())}</div><div class="tans">${ANSWER_STYLES.map(([k,lab],i)=>`<button class="btn tbtn t-${k}" type="button" data-a="${i}"><b>${lab}</b><span>${esc(ansOf(q)[i])}</span></button>`).join("")}</div>`);}
    else if(st.step===qs.length+1){
      st.offer=st.offer||pledgeOffer(st.cocky);const due=addDays(today(),3),rw=pledgeReward(st.offer,false,st.cocky),hard=Object.assign({},st.offer,{need:Math.ceil(st.offer.need*1.5)}),rh=pledgeReward(hard,true,st.cocky);
      st.hard=hard;
      ov.innerHTML=frame(`<div class="tqn">The pledge</div><div class="bubble tq">${esc(fill(H.pledge,{goal:goalText(st.offer).replace(/^./,c=>c.toLowerCase()),due:fmtDue(due)}))}</div>
        <div class="tans">
          <button class="btn gold tbtn" type="button" data-p="accept"><b>Accept</b><span>${esc(goalText(st.offer))} by ${esc(fmtDue(due))}. Keep it: +${rw.gold} gold and a ${esc(BOXES[rw.box].n)}. Break it: −15% viewers.</span></button>
          <button class="btn tbtn t-cocky" type="button" data-p="ante"><b>Up the ante</b><span>${esc(goalText(hard))} instead. Keep it: +${rh.gold} gold and a ${esc(BOXES[rh.box].n)}. Break it: −20% viewers.</span></button>
          <button class="btn tbtn" type="button" data-p="dodge"><b>Dodge</b><span>No promise. −5% viewers and some jeering.</span></button></div>`);}
    else{ov.innerHTML=frame(st.final);}
    wire();
    {const q=ov.querySelector(".bubble.tq");if(q)hostSpeak(inv.host,q.textContent);}
    if(st.step===0)crowd("cheer");
  };
  const react=(good)=>{const t=good?spick(r,H.good):spick(r,H.bad);return t;};
  const wire=()=>{
    ov.querySelectorAll("[data-t=go]").forEach(b=>b.onclick=()=>{st.step=1;draw();});
    ov.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{
      const i=+b.dataset.a,q=qs[st.step-1],style=ANSWER_STYLES[i][0];let good=true,d=0;
      if(style==="humble"){d=1;}
      else if(style==="cocky"){st.cocky++;good=Math.random()<.7;d=good?2:-1;}
      else{good=Math.random()<.5;d=good?4:-2;if(good)st.viral=true;}
      st.hype+=d;st.log.push({q:q.q(ctx),a:ansOf(q)[i],style,good});
      SFX.play(good?"coin":"shake");
      ov.querySelector(".tbody").innerHTML=`<div class="bubble tq treact ${good?"good":"bad"}">${esc(react(good))}</div><div class="tsub">${good?(style==="chaotic"?"That clip is already everywhere.":"The audience liked that."):"The audience did not like that."}</div><button class="btn gold" type="button" data-t="next">Next</button>`;
      ov.querySelector(".hype b").style.width=Math.max(4,Math.min(100,50+st.hype*8))+"%";
      {const q=ov.querySelector(".bubble.treact");if(q)hostSpeak(inv.host,q.textContent);}
      crowd(good?(style==="chaotic"?"laugh":"cheer"):(style==="chaotic"?"shock":"disgust"));
      ov.querySelector("[data-t=next]").onclick=()=>{st.step++;draw();};});
    ov.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>finishShow(b.dataset.p));
    ov.querySelectorAll("[data-t=close]").forEach(b=>b.onclick=()=>{ov.classList.add("out");setTimeout(()=>ov.remove(),300);});
  };
  const finishShow=(choice)=>{
    if(choice==="ante"){crowd("shock");setTimeout(()=>crowd("cheer"),1100);}else crowd(choice==="dodge"?"disgust":"cheer");
    const p=player,S2=p.show,v0=p.viewers||0,pct=Math.max(-.08,Math.min(.25,.02+st.hype*.025));
    const dv=Math.round(Math.max(500,v0)*pct);p.viewers=Math.max(0,v0+dv);
    S2.invite=null;S2.n=(S2.n||0)+1;S2.appearances=(S2.appearances||0)+1;
    let pl=null,lines=[];
    if(choice==="dodge"&&godState()&&godState().id==="anansi")addFavor(-10);
    if(choice!=="dodge"&&godState()&&godState().id==="anansi")addFavor(st.log.filter(l=>l.style==="chaotic").length*3);
    if(choice==="dodge"){const lost=Math.round((p.viewers||0)*.05);p.viewers-=lost;S2.dodge={until:addDays(today(),1)};lines.push(`You dodged. −${fmtViewers(lost)} viewers.`);}
    else{const ante=choice==="ante",cond=ante?st.hard:st.offer,rw=pledgeReward(cond,ante,st.cocky);
      pl=S2.pledge={host:inv.host,cond:Object.assign({},cond,{have:0}),deadline:addDays(today(),3),ante,gold:rw.gold,box:rw.box,made:today()};
      lines.push(`You promised: ${goalText(cond)} by ${fmtDue(pl.deadline)}.`);}
    if(st.viral){bump("viral");}
    let sponsor=false;
    if(st.hype>=6){const o=makeOffer(Math.max(0,(p.sponsorStep||1)-1));o.fromShow=true;p.offers=(p.offers||[]).concat(o).slice(-3);sponsor=true;pushEvent(`${o.brand} saw you on ${H.show} and wants a deal`);}
    pushEvent(`Appeared on ${H.show}: ${dv>=0?"+":"−"}${fmtViewers(Math.abs(dv))} viewers`);
    pushEpisode({kind:"talk",floor:p.boss?p.boss.floor:1,title:`${H.show}: ${p.name} Takes the Couch`,host:inv.host,log:st.log,pledge:pl?{text:goalText(pl.cond),due:pl.deadline,ante:pl.ante}:null,dodged:choice==="dodge",viewers:{from:v0,to:p.viewers},viral:st.viral,
      count:0,xp:0,top:[],boxes:[],kills:[]});
    store.savePlayer(p).catch(writeFailed);render();
    st.final=`<div class="tqn">That's a wrap</div><div class="bubble tq">${esc(choice==="dodge"?"Well. That happened. Thanks for coming, I guess.":"You heard it here first, folks!")}</div>
      <div class="twrap"><div>Audience: <b class="${dv>=0?"up":"down"}">${dv>=0?"+":"−"}${fmtViewers(Math.abs(dv))} viewers</b></div>${lines.map(l=>`<div>${esc(l)}</div>`).join("")}${pl?`<div>Keep it: <b>+${pl.gold} gold</b> and a ${esc(BOXES[pl.box].n)}. Break it: −${pl.ante?20:15}% viewers.</div>`:""}${sponsor?`<div>A sponsor saw the show. There's an offer waiting in the safe room.</div>`:""}${st.viral?`<div>One of your answers went viral.</div>`:""}<div class="muted">The episode is in your Show tab.</div></div>
      <button class="btn gold" type="button" data-t="close">Leave the studio</button>`;
    st.step=99;draw();SFX.play("ach");
    checkAch(["onshow"].concat(st.viral?["viral"]:[]));
  };
  document.body.appendChild(ov);draw();
}
/* Pledge progress rides along with quest completion */
function progressPledge(t,x){
  const S=player.show,pl=S&&S.pledge;if(!pl)return null;
  if(!GOAL_KINDS[pl.cond.kind].hit(t,x,pl.cond))return null;
  pl.cond.have=(pl.cond.have||0)+1;
  if(pl.cond.have<pl.cond.need)return null;
  player.gold+=pl.gold;giveBox(pl.box,`Promise kept on ${HOSTS[pl.host].show}`);player.viewers=Math.round((player.viewers||0)*1.2);
  S.kept=(S.kept||0)+1;S.brag={until:addDays(today(),2),host:pl.host,goal:goalText(pl.cond)};S.pledge=null;
  pushEvent(`Kept the promise made on ${HOSTS[pl.host].show}: +${pl.gold} gold`);
  return `<span class="big">Promise kept</span> ${esc(HOSTS[pl.host].n)} is eating crow on air. +${pl.gold} gold, a ${esc(BOXES[pl.box].n)} and +20% viewers.`;
}
/* Ticker lines: mockery, bragging, cowardice */
function showTicker(){
  const S=player.show||{},td=today(),L=[];
  if(S.mock&&td<=S.mock.until){const h=HOSTS[S.mock.host];L.push(spick(srand("mk|"+td),[`${h.n} on last night's show: "${player.name} promised to ${S.mock.goal.toLowerCase()}. They did not. We have the tape."`,`Still no word from ${player.name} on that broken promise. ${h.show} has started a countdown clock anyway.`,`${h.show} is now selling "I kept my promise (unlike ${player.name})" T-shirts.`]));}
  if(S.brag&&td<=S.brag.until)L.push(`${player.name} kept their promise from ${HOSTS[S.brag.host].show}. ${HOSTS[S.brag.host].n} is being a good sport about it. Barely.`);
  if(S.dodge&&td<=S.dodge.until)L.push(`Chat is calling ${player.name} a coward for dodging a talk show question. Chat is not wrong.`);
  if(S.pledge){const pl=S.pledge;L.push(`On ${HOSTS[pl.host].show}, ${player.name} promised to ${goalText(pl.cond).toLowerCase()} by ${fmtDue(pl.deadline)}. Progress: ${pl.cond.have||0} of ${pl.cond.need}.`);}
  return L;
}
/* Show tab panel */
function renderTalk(){
  const el=$("talk");if(!el||!playerExists)return;
  const S=player.show||{},inv=S.invite,pl=S.pledge;
  let h="";
  if(inv){const H=HOSTS[inv.host],left=Math.max(0,inv.expires-Date.now());
    h+=`<div class="tinv"><div class="tportrait">${hostSVG(inv.host)}</div><div class="what"><b>${esc(H.show)}</b><span>${esc(H.n)} wants you on the couch. ${esc(inv.why)}</span><span class="muted">Expires in ${fmtLeft(left)}</span>
      <div class="acts"><button class="btn gold sm" type="button" id="showGo">Go on the show</button><button class="btn ghost sm" type="button" id="showNo">Decline</button></div></div></div>`;}
  if(pl){const H=HOSTS[pl.host],pctDone=Math.min(100,Math.round((pl.cond.have||0)/pl.cond.need*100));
    h+=`<div class="tpledge"><div class="label">Your promise on ${esc(H.show)}${pl.ante?" · upped the ante":""}</div><div><b>${esc(goalText(pl.cond))}</b> by ${esc(fmtDue(pl.deadline))}</div>
      <div class="bar"><b style="width:${pctDone}%"></b></div><div class="muted" style="font-size:14px">${pl.cond.have||0} of ${pl.cond.need} · keep it for +${pl.gold} gold and a ${esc(BOXES[pl.box].n)}; break it and lose ${pl.ante?20:15}% of your viewers</div></div>`;}
  if(!inv&&!pl)h+=`<div class="muted" style="font-size:14px">No bookings right now. Do something worth talking about: crack the top 10, clear a floor or put together a 5-day streak. One invitation per floor.</div>`;
  if(S.appearances)h+=`<div class="muted" style="font-size:14px;margin-top:8px">Appearances: ${S.appearances} · promises kept: ${S.kept||0} · broken: ${S.broken||0}</div>`;
  el.innerHTML=h;
  const g=$("showGo");if(g)g.onclick=openShow;const n=$("showNo");if(n)n.onclick=declineShow;
}
/* Episode scenes for a talk show appearance */
function talkScenes(ep){
  const H=HOSTS[ep.host]||HOSTS.chet,sc=[];
  sc.push({dur:3200,html:`<div class="sc sc-title"><div class="ep-kicker">Last night on</div><div class="ep-logo">${esc(H.show)}</div><div class="ep-title">${esc(player.name)} takes the couch</div><div class="ep-sub">Episode ${ep.no} · with ${esc(H.n)}</div></div>`});
  (ep.log||[]).forEach((l,i)=>sc.push({dur:4200,html:`<div class="sc sc-talk"><div class="ep-kicker">Question ${i+1}</div><div class="talk-row"><div class="talk-host">${hostSVG(ep.host)}</div><div class="bubble">${esc(l.q)}</div></div>
    <div class="talk-ans ${l.good?"good":"bad"}"><b>${esc(player.name)}:</b> "${esc(l.a)}"</div><div class="ep-sub">${l.style==="chaotic"?(l.good?"Went viral.":"Did not land."):l.style==="cocky"?(l.good?"Bold. It worked.":"Bold. It did not work."):"Humble. The audience nodded."}</div></div>`}));
  sc.push({dur:4200,html:`<div class="sc sc-high"><div class="ep-kicker">The pledge</div>${ep.dodged?`<div class="high-q">Dodged it.</div><div class="ep-sub">The audience booed. Loudly. Some of them are still booing.</div>`:`<div class="high-q">${esc(ep.pledge.text)}</div><div class="ep-sub">by ${esc(fmtDue(ep.pledge.due))}${ep.pledge.ante?" · upped the ante, on live TV":""}</div>`}</div>`});
  const v=ep.viewers||{from:0,to:player.viewers},hs=shuffle(CHAT_HANDLES);
  const chat=shuffle([ep.viral?"THAT CLIP. i've watched it 40 times":"solid interview tbh",ep.dodged?"COWARD":"they're never keeping that promise","the host was SO mean lmao","i'd watch a whole show of just this",`${H.n} is my roman empire`,"clip it","respectfully, who dressed them"]).slice(0,6);
  sc.push({dur:4500,html:`<div class="sc sc-chat"><div class="chat-top"><span class="live">Live chat</span><span class="num">${fmtViewers(v.from)} → <b>${fmtViewers(v.to)}</b> viewers</span></div><div class="chat">${chat.map((m,i)=>`<div class="cl" style="animation-delay:${.2+i*.45}s"><b>${esc(hs[i])}</b> ${esc(m)}</div>`).join("")}</div></div>`});
  return sc;
}

/* ---------- Mobs ----------
   Small fry that fill the floor between bosses. They live in corridor rooms (packs are tougher), guard some chests,
   and now and then a wanderer jumps you on any quest. Each finished quest hits whatever is on you for the same
   damage it does to a boss, but mob damage is free: it never comes out of the boss fight. Most mobs die in one hit;
   a survivor follows you and nips for a little HP each quest until it falls. Kills pay a little bonus XP and gold. */
/* Three mob families, each drawn as a pack of the same creature closing in. Names are collectives,
   so "A Rat Swarm jumps you!" reads right. Older saved mobs get their family from their name. */
const MOB_KINDS={
  rat:   {n:"Skitterlings",names:["Rat Swarm","Skitterling Nest","Plague Rat Swarm","Gnawer Swarm"],packs:["Rat King's Court","Gnawing Horde"],
          line:"Red eyes in the dark, and the dark is moving."},
  goblin:{n:"Goblin grunts",names:["Goblin Gang","Kobold Telemarketing Team","Goblin Repo Crew","Gremlin Audit Squad"],packs:["Goblin Union Meeting","Kobold Call Center"],
          line:"Rusty knives, bad teeth, and a clipboard of grievances."},
  ooze:  {n:"Oozes",names:["Mildew Slime Cluster","Gelatinous Inbox Cluster","Mold Sprite Bloom","Sewer Ooze Cluster"],packs:["Sludge Committee","Ooze Pit"],
          line:"They don't have mouths. They have several."}};
/* Bestiary titles: kills of one family earn a title at each milestone. */
const BEST_MS=[10,25,50,100];
const BEST_TITLES={rat:["Rat Catcher","Exterminator","Pied Piper","Rat King's Nightmare"],
  goblin:["Goblin Bouncer","Union Buster","Debt Collector","Goblin Tax Auditor"],
  ooze:["Mop Wielder","Sludge Scrubber","Ooze Whisperer","The Sponge"]};
const bestTitle=(k,n)=>{let t=null;BEST_MS.forEach((m,i)=>{if(n>=m)t=BEST_TITLES[k][i];});return t;};
function renderBestiary(){
  const el=$("bestiary");if(!el||!playerExists)return;
  const key=Object.keys(MOB_KINDS).map(k=>[C(player,"mk_"+k),C(player,"ms_"+k),C(player,"poke_"+k)].join(".")).join("|")+(player.mobs||[]).map(m=>m.k).join("");if(el.dataset.k===key)return;el.dataset.k=key;
  const rows=Object.keys(MOB_KINDS).map(k=>{const K=MOB_KINDS[k],n=C(player,"mk_"+k),seen=n>0||C(player,"ms_"+k)>0||C(player,"mobKills")>Object.keys(MOB_KINDS).reduce((t,x)=>t+C(player,"mk_"+x),0)||(player.mobs||[]).some(m=>mobKind(m)===k);
    if(!seen)return [1,`<div class="bst unseen"><div class="bst-art"><svg viewBox="40 40 240 84" aria-hidden="true"><rect width="320" height="124" fill="#111"/><text x="160" y="96" text-anchor="middle" font-size="48" fill="#444" font-family="Georgia,serif">?</text></svg></div><div><b>???</b><div class="muted" style="font-size:14px">Not met yet. ${K.th&&themeById(K.th)?`Lives on ${esc(themeById(K.th).n)} floors.`:"Keep crawling."}</div></div></div>`];
    const t=bestTitle(k,n),nx=BEST_MS.find(m=>n<m),pk=C(player,"poke_"+k);
    return `<div class="bst"><div class="bst-art">${mobScene({k,pack:false,n:K.names[0]})}</div><div class="bst-txt"><b>${esc(K.n)}</b>${t?` <span class="bst-title">${esc(t)}</span>`:""}
      <div class="muted" style="font-size:14px">${esc(K.line)}</div>
      <div class="bst-num"><b class="num">${n}</b> beaten${pk?` · poked ${pk}×`:""}</div>
      ${nx?`<div class="bar"><b style="width:${Math.round(n/nx*100)}%"></b></div><div class="muted" style="font-size:12px">${nx-n} more for <b>${esc(BEST_TITLES[k][BEST_MS.indexOf(nx)])}</b></div>`:`<div class="muted" style="font-size:12px">Every title earned. They tell stories about you down here.</div>`}</div></div>`;}).map(x=>Array.isArray(x)?x:[0,x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join("");
  const h=`<p class="muted" style="font-size:14px;margin:0 0 8px">Every mob family you've met, how many you've beaten, and the titles you've earned off their backs.</p><div class="bstlist">${rows}</div>`;
  el.innerHTML=h;
}
/* What a mob says when you poke it. */
const MOB_TAUNTS={
  rat:["Squeak. That means 'your snacks are ours' in rat.","We've chewed through tougher to-do lists than yours.","The King says hi. The King says bye.","There are more of us. There are always more of us.","We were here first. We were here before the walls."],
  goblin:["Per section four of the dungeon code, you owe us lunch money.","This is a robbery. Also a survey. Rate us one to five.","We're union. Hit one of us, you hit the whole clipboard.","Your file says 'easy target'. We wrote the file.","Sir, this is a goblin shakedown. Please hold."],
  ooze:["Blorp.","Glrrk. Translation: hello, food.","We have absorbed eleven crawlers and one very confused mop.","You smell like unfinished chores. Delicious.","Don't step back. We're already on your shoe."]};
/* Theme mob families: each floor theme has its own family with a twist. On a floor with that theme, 40% of the mobs
   you meet are from it; the rest are rats, goblins and oozes as usual. Twist keys, read by mobFight and friends:
   noPhys (quests pass through; only spells), fade (leaves at 6 a.m., no loot), regen (heals that share of max HP per
   quest it survives), steal (nips take gold, given back on the kill), hide (HP hidden), miss (chance a quest whiffs),
   quick (quests of 30 min or less ×2, 90 min or more ×½), flee (bolts after that many quests), noNip, box (a kill
   drops one), stat/offMul (that stat ×2, other stats ×offMul), nipMul, xpMul, viewMul, split (survivors split, up
   to that many), hpMul (spawn HP). col = [scene glow, scene dark, eye glint, alert border]. */
const BASE_MOBS=["rat","goblin","ooze"],THEME_MOB=.4;
Object.assign(MOB_KINDS.rat,{col:["#5a1a1a","#1a0d0d","#ff2e2e","#e8283c"]});
Object.assign(MOB_KINDS.goblin,{col:["#4a3a14","#141008","#d4ad55","#ffb21f"]});
Object.assign(MOB_KINDS.ooze,{col:["#2c5a1a","#0f1a0c","#e8ff3a","#8adf3a"]});
Object.assign(MOB_KINDS,{
  ghost:{th:"haunted",n:"Ghosts",names:["Wailing Shade","Hallway Haunt","Weeping Wisp","Cold Spot Specter"],packs:["Séance Gone Wrong","Poltergeist Pair"],
    line:"Quests pass right through them. Only Firebolt, Chain Lightning or Ward can touch one. Otherwise it haunts you until 6 a.m.",
    noPhys:true,fade:true,xpMul:2,col:["#2c2350","#08060f","#7fd8ff","#b48cff"]},
  leech:{th:"flooded",n:"Bog Leeches",names:["Bog Leech","Leech Clot","Bloated Bloodsucker","Drain Leech"],packs:["Leech Bed","Sump Swarm"],
    line:"Soft, slow and patient. Each quest one survives, it drinks back a quarter of its HP. Hit it hard.",
    regen:.25,col:["#1a4a4a","#061416","#e8ff3a","#3ac8c8"]},
  imp:{th:"market",n:"Pickpocket Imps",names:["Pickpocket Imp","Cutpurse Imp","Haggling Imp","Sticky-Finger Sprite"],packs:["Fence Ring","Thieves' Bazaar"],
    line:"They don't want your blood, just your gold. Kill one and you get back everything it took.",
    steal:true,col:["#4a1a4a","#120812","#d4ad55","#c25ac8"]},
  stalker:{th:"fog",n:"Mist Stalkers",names:["Mist Stalker","Fogbound Lurker","Grey Watcher","Murk Haunter"],packs:["The Grey Choir","Fogbank Pack"],
    line:"You can't see how hurt they are, and some swings hit nothing but fog.",
    hide:true,miss:.3,col:["#3a4656","#0c1016","#e6f0ff","#9aaabb"]},
  scuttler:{th:"speed",n:"Clockwork Scuttlers",names:["Clockwork Scuttler","Brass Skitterbug","Wind-Up Biter","Stopwatch Crab"],packs:["Gearbox Swarm","Tick-Tock Brigade"],
    line:"Quick quests hit them twice as hard, long ones half. Dawdle for 3 quests and they're gone, loot and all.",
    quick:true,flee:3,col:["#5a3a10","#140c04","#ff4a2a","#d8a03a"]},
  lootgob:{th:"goblins",n:"Loot Goblins",names:["Loot Goblin","Sack-Hauling Goblin","Shiny-Snatcher","Treasure Gremlin"],packs:["Goblin Heist Crew","Loot Parade"],
    line:"They never fight back, but they run after one quest. Kill one in a single hit and its sack is yours: a Bronze Box.",
    noNip:true,flee:1,box:"bronze",hpMul:.6,col:["#4a4a10","#121204","#d4ad55","#e8d23a"]},
  mascot:{th:"showcase",n:"Rogue Mascots",names:["Rogue Mascot","Off-Brand Foam Head","Disgruntled Spokescritter","Promo Mascot"],packs:["Halftime Show","Brand Ambassador Squad"],
    line:"Sponsor mascots gone feral. Charisma quests hit them twice as hard, and the cameras love a takedown: 3× viewers.",
    stat:"CHA",viewMul:3,col:["#5a2a0a","#140a04","#ff8a1f","#ff8a1f"]},
  pitfighter:{th:"arena",n:"Pit Fighters",names:["Pit Fighter","Sand Brawler","Net Thrower","Arena Veteran"],packs:["Gladiator Troupe","Undercard Gang"],
    line:"They nip twice as hard and pay twice the XP. Strength quests hit them twice as hard.",
    stat:"STR",nipMul:2,xpMul:2,col:["#5a3a1a","#160e06","#ff5a3a","#d8b04a"]},
  shusher:{th:"library",n:"Shushers",names:["Shusher","Overdue Notice","Stack Warden","Margin Scribbler"],packs:["Quiet Committee","Card Catalog Patrol"],
    line:"Intelligence quests hit them twice as hard. Everything else lands at half.",
    stat:"INT",offMul:.5,col:["#3a2a1a","#0e0a06","#f4ead0","#c9a46a"]},
  bunny:{th:"petday",n:"Shed Bunnies",names:["Shed Bunny","Dust Bunny","Fluff Clump","Fur Tumbleweed"],packs:["Fluff Warren","Shedding Season"],
    line:"Leave one standing and it splits in two (up to 4). Kill them fast or the room fills with fluff.",
    split:4,col:["#4a4038","#12100c","#e8a0a8","#e8dccb"]}});
Object.assign(BEST_TITLES,{ghost:["Ghost Spotter","Spook Sweeper","Exorcist","The Lights Stay On"],leech:["Salt Shaker","Leech Lifter","Bog Drainer","Dry Land"],
  imp:["Purse Guard","Fence Breaker","Market Sheriff","Untouchable Wallet"],stalker:["Fog Cutter","Lamplighter","Mist Breaker","Clear Skies"],
  scuttler:["Gear Grinder","Spring Breaker","Clock Stopper","Frame Perfect"],lootgob:["Sack Snatcher","Goblin Tripper","Heist Breaker","Loot Lord"],
  mascot:["Brand Breaker","Foam Popper","Halftime Hero","Ratings Gold"],pitfighter:["Pit Survivor","Sand Champion","Arena Darling","Undefeated"],
  shusher:["Late Fee","Bookworm","Head Librarian","Out Loud"],bunny:["Lint Roller","Dust Buster","Fluff Sweeper","Vacuum Sealed"]});
const mobFam=k=>MOB_KINDS[k]||MOB_KINDS.goblin;
const mobHpTxt=mb=>mobFam(mobKind(mb)).hide?"???":`${mb.hp}/${mb.max}`;
const mobHpPct=mb=>mobFam(mobKind(mb)).hide?100:Math.round(mb.hp/mb.max*100);
function themeMobKind(){const th=themeOf(player);return th?Object.keys(MOB_KINDS).find(k=>MOB_KINDS[k].th===th.id)||null:null;}
function nextDawn(){const d=new Date();if(d.getHours()>=6)d.setDate(d.getDate()+1);d.setHours(6,0,0,0);return d.getTime();}
function mobNip(mb,floor){const K=mobFam(mobKind(mb));if(K.noNip)return 0;return Math.round((mb.pack?4+floor*2:2+floor)*(K.nipMul||1));}
function mobHitMul(mb,t,o){const K=mobFam(mobKind(mb));if(o.spell)return 1;if(K.noPhys)return 0;if(!t)return 1;
  if(K.stat)return t.stat===K.stat?2:(K.offMul||1);if(K.quick)return t.est&&t.est<=30?2:(t.est||0)>=90?.5:1;return 1;}
/* Ghosts that outlast the night drift off at 6 a.m. Returns lines for a toast. */
function mobUpkeep(){const ms=player&&player.mobs||[],out=[],now=Date.now();if(!ms.length)return out;
  player.mobs=ms.filter(mb=>{if(mb.exp&&now>=mb.exp){out.push(`Dawn breaks. The ${mb.n} fades away with the dark.`);bump("faded");return false;}return true;});return out;}
/* The theme families' creatures: same frame as the others (about 64 wide, feet at y=0, facing you). */
const MOB_ART={
  ghost:(eye,K)=>`<ellipse cx="0" cy="-1" rx="20" ry="3.4" fill="#7fd8ff" opacity=".3" stroke="none"/>
    <g opacity=".93"><path d="M-24 -32 Q-40 -28 -44 -12 Q-34 -22 -23 -21 Z M24 -32 Q40 -28 44 -12 Q34 -22 23 -21 Z" fill="#d8d0f4" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-26 -8 Q-30 -46 -16 -66 Q0 -82 16 -66 Q30 -46 26 -8 L20 -16 L14 -6 L8 -15 L2 -5 L-4 -15 L-10 -5 L-16 -15 L-21 -6 Z" fill="#ece8ff" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-16 -62 Q-8 -72 2 -70 Q-10 -64 -12 -48 Z" fill="#fff" stroke="none" opacity=".75"/><path d="M14 -60 Q22 -40 20 -14 L14 -8 Q18 -36 10 -58 Z" fill="#b8aee0" stroke="none" opacity=".7"/></g>
    <path d="M-13 -58 L-4 -55 M13 -58 L4 -55" stroke="${K}" stroke-width="2"/>
    <ellipse cx="-8" cy="-49" rx="4.2" ry="6.2" fill="#1b1530" stroke="${K}" stroke-width="1.4"/><ellipse cx="8" cy="-49" rx="4.2" ry="6.2" fill="#1b1530" stroke="${K}" stroke-width="1.4"/>
    <circle cx="-8" cy="-48" r="1.7" fill="#7fd8ff" stroke="none"/><circle cx="8" cy="-48" r="1.7" fill="#7fd8ff" stroke="none"/>
    <ellipse cx="0" cy="-33" rx="5" ry="8" fill="#1b1530" stroke="${K}" stroke-width="1.6"/>`,
  leech:(eye,K)=>`<ellipse cx="-6" cy="0" rx="34" ry="5" fill="#2a5a6a" opacity=".6" stroke="none"/><ellipse cx="-6" cy="0" rx="22" ry="3" fill="none" stroke="#7fc8d8" stroke-width="1.4" opacity=".7"/>
    <path d="M-26 0 Q-30 -24 -6 -32 Q16 -40 10 -60" fill="none" stroke="${K}" stroke-width="24" stroke-linecap="round"/>
    <path d="M-26 0 Q-30 -24 -6 -32 Q16 -40 10 -60" fill="none" stroke="#4e5a2a" stroke-width="19" stroke-linecap="round"/>
    <path d="M-31 -4 Q-34 -26 -9 -35 Q9 -42 5 -58" fill="none" stroke="#8a9a4a" stroke-width="3" stroke-linecap="round"/>
    <path d="M-37 -10 L-19 -12 M-30 -27 L-14 -21 M-14 -40 L-2 -26 M0 -48 L18 -42" stroke="#2e3a16" stroke-width="1.6"/>
    <circle cx="10" cy="-62" r="12" fill="#5a6a32" stroke="${K}" stroke-width="2.6"/>
    <circle cx="13" cy="-63" r="7" fill="#3a0e14" stroke="${K}" stroke-width="2"/><circle cx="13" cy="-63" r="4.6" fill="none" stroke="#f4f0e0" stroke-width="2" stroke-dasharray="1.5 1.3"/>
    ${eye(1,-71,1.8,"#e8ff3a")}${eye(20,-72,1.8,"#e8ff3a")}<path d="M-3 -46 Q0 -41 -3 -37 Q-6 -41 -3 -46 Z" fill="#c0392b" stroke="none"/>`,
  imp:(eye,K)=>`<path d="M8 -12 Q30 -10 30 -30" fill="none" stroke="${K}" stroke-width="4.4"/><path d="M8 -12 Q30 -10 30 -30" fill="none" stroke="#9a4aa0" stroke-width="2.4"/><path d="M30 -30 L37 -39 L26 -36 Z" fill="#9a4aa0" stroke="${K}" stroke-width="1.6"/>
    <path d="M-8 0 L-6 -16 M8 0 L6 -16" stroke="${K}" stroke-width="6"/><path d="M-8 0 L-6 -16 M8 0 L6 -16" stroke="#7a3a80" stroke-width="3.4"/>
    <ellipse cx="-10" cy="-1" rx="5" ry="2.4" fill="#5a2a5a" stroke="${K}" stroke-width="1.4"/><ellipse cx="10" cy="-1" rx="5" ry="2.4" fill="#5a2a5a" stroke="${K}" stroke-width="1.4"/>
    <ellipse cx="0" cy="-24" rx="14" ry="12" fill="#9a4aa0" stroke="${K}" stroke-width="2.4"/><ellipse cx="0" cy="-21" rx="8" ry="7" fill="#c27ac6" stroke="none"/>
    <path d="M-12 -28 L-20 -22 M12 -28 L22 -36" stroke="${K}" stroke-width="4.4"/><path d="M-12 -28 L-20 -22 M12 -28 L22 -36" stroke="#9a4aa0" stroke-width="2.4"/>
    <circle cx="-21" cy="-13" r="9" fill="#c9a46a" stroke="${K}" stroke-width="2.2"/><path d="M-25 -22 L-17 -22" stroke="${K}" stroke-width="2.4"/>
    <text x="-21" y="-9" text-anchor="middle" font-size="10" font-weight="800" fill="#7a4a1a" stroke="none">$</text>
    <circle cx="25" cy="-39" r="5" fill="#d4ad55" stroke="${K}" stroke-width="1.6"/><path d="M23 -41 L26 -42" stroke="#fff" stroke-width="1.2"/>
    <path d="M-12 -52 L-34 -62 L-14 -42 Z M12 -52 L34 -62 L14 -42 Z" fill="#b45ab8" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-14 -50 L-28 -58 L-15 -45 Z M14 -50 L28 -58 L15 -45 Z" fill="#e88ae0" stroke="none"/>
    <circle cx="0" cy="-48" r="15" fill="#b45ab8" stroke="${K}" stroke-width="2.6"/>
    <path d="M-7 -61 L-9 -71 L-2 -62 Z M7 -61 L9 -71 L2 -62 Z" fill="#f4e0b0" stroke="${K}" stroke-width="1.6"/>
    <path d="M-11 -57 L-2 -53 M11 -57 L2 -53" stroke="${K}" stroke-width="2.4"/>${eye(-6,-50,2.4,"#d4ad55")}${eye(6,-50,2.4,"#d4ad55")}
    <path d="M-8 -42 Q0 -35 9 -43 Q2 -39 -8 -42 Z" fill="#1a0e10" stroke="${K}" stroke-width="1.6"/><path d="M-4 -41 L-3.4 -39 M4 -41 L4.6 -39" stroke="#fff" stroke-width="1.3"/>`,
  stalker:(eye,K)=>`<path d="M-12 -54 Q-30 -40 -32 -16 M12 -54 Q30 -40 32 -16" fill="none" stroke="${K}" stroke-width="6"/><path d="M-12 -54 Q-30 -40 -32 -16 M12 -54 Q30 -40 32 -16" fill="none" stroke="#4a5868" stroke-width="3.4"/>
    <path d="M-32 -16 L-38 -7 M-32 -16 L-33 -5 M-32 -16 L-27 -6 M32 -16 L38 -7 M32 -16 L33 -5 M32 -16 L27 -6" stroke="#d8dee8" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M-16 0 Q-20 -44 -11 -72 Q0 -88 11 -72 Q20 -44 16 0 Z" fill="#3a4656" stroke="${K}" stroke-width="2.6"/>
    <path d="M-6 -50 L-8 -14 M6 -50 L8 -14 M0 -54 L0 -10" stroke="#2a3440" stroke-width="1.6"/>
    <path d="M-9 -70 Q0 -82 9 -70 Q8 -58 0 -56 Q-8 -58 -9 -70 Z" fill="#10151c" stroke="none"/>
    <circle cx="-4.5" cy="-66" r="5" fill="#bcd6ff" opacity=".35" stroke="none"/><circle cx="4.5" cy="-66" r="5" fill="#bcd6ff" opacity=".35" stroke="none"/>
    <path d="M-7 -67 L-2 -65 M7 -67 L2 -65" stroke="#f0f6ff" stroke-width="2.4" stroke-linecap="round"/>
    <g fill="#c9d2dc" stroke="none" opacity=".4"><ellipse cx="-20" cy="-4" rx="20" ry="7"/><ellipse cx="12" cy="-8" rx="24" ry="8"/><ellipse cx="0" cy="-18" rx="16" ry="6"/><ellipse cx="-30" cy="-16" rx="10" ry="5"/></g>`,
  scuttler:(eye,K)=>`<path d="M-14 -14 L-28 -22 L-34 0 M-6 -10 L-18 -16 L-20 0 M14 -14 L28 -22 L34 0 M6 -10 L18 -16 L20 0" fill="none" stroke="${K}" stroke-width="4.4" stroke-linejoin="round"/>
    <path d="M-14 -14 L-28 -22 L-34 0 M-6 -10 L-18 -16 L-20 0 M14 -14 L28 -22 L34 0 M6 -10 L18 -16 L20 0" fill="none" stroke="#a8782a" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-22 -14 Q-36 -14 -34 -4 L-29 -8 Q-31 -12 -22 -10 Z M22 -14 Q36 -14 34 -4 L29 -8 Q31 -12 22 -10 Z" fill="#c9963a" stroke="${K}" stroke-width="1.6"/>
    <ellipse cx="0" cy="-18" rx="24" ry="14" fill="#c9963a" stroke="${K}" stroke-width="2.6"/><path d="M-24 -18 Q0 -10 24 -18" fill="none" stroke="#8a6020" stroke-width="1.6"/>
    <circle cx="-12" cy="-25" r="1.4" fill="#f4d48a" stroke="none"/><circle cx="12" cy="-25" r="1.4" fill="#f4d48a" stroke="none"/><circle cx="16" cy="-14" r="1.4" fill="#f4d48a" stroke="none"/>
    <circle cx="4" cy="-33" r="10.5" fill="none" stroke="${K}" stroke-width="5" stroke-dasharray="3.2 2.6"/><circle cx="4" cy="-33" r="8.4" fill="#b8862e" stroke="${K}" stroke-width="1.6"/><circle cx="4" cy="-33" r="2.8" fill="#5a3a10" stroke="none"/>
    <path d="M4 -42 L4 -50" stroke="${K}" stroke-width="3"/><path d="M-5 -56 Q-6 -50 0 -51 L8 -51 Q14 -50 13 -56 Q11 -62 4 -53 Q-3 -62 -5 -56 Z" fill="#d8b04a" stroke="${K}" stroke-width="1.6"/>
    <circle cx="-11" cy="-15" r="6.4" fill="#5a3a10" stroke="${K}" stroke-width="2"/>${eye(-11,-15,3.6,"#ff4a2a")}`,
  lootgob:(eye,K)=>`<path d="M-2 -18 Q-16 -64 14 -70 Q42 -66 34 -24 Q30 -8 12 -8 Q-2 -8 -2 -18 Z" fill="#9a6a3a" stroke="${K}" stroke-width="2.6"/>
    <path d="M6 -60 Q16 -54 28 -58 M4 -30 L10 -26" fill="none" stroke="#6a4420" stroke-width="1.6"/><path d="M8 -66 Q14 -74 20 -66" fill="none" stroke="${K}" stroke-width="2.4"/>
    <text x="17" y="-30" text-anchor="middle" font-size="17" font-weight="800" fill="#d4ad55" stroke="${K}" stroke-width=".9">$</text>
    ${[[22,-72],[29,-77],[15,-78],[33,-70]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" fill="#d4ad55" stroke="${K}" stroke-width="1.2"/>`).join("")}
    <path d="M38 -82 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1 Z" fill="#fff" stroke="none"/>
    <path d="M-16 0 L-13 -14 M-4 0 L-5 -14" stroke="${K}" stroke-width="5.4"/><path d="M-16 0 L-13 -14 M-4 0 L-5 -14" stroke="#8aa83a" stroke-width="3"/>
    <ellipse cx="-9" cy="-22" rx="11" ry="10" fill="#7a5a3a" stroke="${K}" stroke-width="2.4"/>
    <path d="M-3 -26 L8 -38" stroke="${K}" stroke-width="4.4"/><path d="M-3 -26 L8 -38" stroke="#a6b83a" stroke-width="2.4"/>
    <path d="M-22 -44 L-38 -50 L-23 -35 Z M-6 -46 L2 -58 L-3 -40 Z" fill="#a6b83a" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="-14" cy="-40" r="11" fill="#a6b83a" stroke="${K}" stroke-width="2.4"/>${eye(-18,-42,2.2,"#d4ad55")}${eye(-9,-42,2.2,"#d4ad55")}
    <path d="M-20 -35 Q-14 -29 -7 -35 Q-14 -32 -20 -35 Z" fill="#1a0e10" stroke="${K}" stroke-width="1.4"/>`,
  mascot:(eye,K)=>`<path d="M-10 0 L-9 -18 M10 0 L9 -18" stroke="${K}" stroke-width="7"/><path d="M-10 0 L-9 -18 M10 0 L9 -18" stroke="#2a2a3a" stroke-width="4.4"/>
    <ellipse cx="-12" cy="-1" rx="7" ry="3.4" fill="#f4f0e0" stroke="${K}" stroke-width="1.6"/><ellipse cx="12" cy="-1" rx="7" ry="3.4" fill="#f4f0e0" stroke="${K}" stroke-width="1.6"/>
    <path d="M-20 -42 L-30 -28 M20 -42 L30 -58" stroke="${K}" stroke-width="6"/><path d="M-20 -42 L-30 -28 M20 -42 L30 -58" stroke="#2a7aff" stroke-width="3.6"/>
    <circle cx="-31" cy="-26" r="5" fill="#f4f0e0" stroke="${K}" stroke-width="1.8"/><circle cx="31" cy="-61" r="5" fill="#f4f0e0" stroke="${K}" stroke-width="1.8"/>
    <path d="M-18 -18 L-20 -44 Q0 -50 20 -44 L18 -18 Z" fill="#2a7aff" stroke="${K}" stroke-width="2.6"/>
    <path d="M0 -38 l2.4 5 5.4 .6 -4 3.6 1.2 5.4 -5 -2.8 -5 2.8 1.2 -5.4 -4 -3.6 5.4 -.6 Z" fill="#d4ad55" stroke="${K}" stroke-width="1"/>
    <circle cx="0" cy="-66" r="22" fill="#ff8a1f" stroke="${K}" stroke-width="2.6"/><path d="M-14 -82 Q-4 -88 6 -86" fill="none" stroke="#ffc07a" stroke-width="3" stroke-linecap="round"/>
    <path d="M14 -84 L10 -77 L14 -75 L11 -70" fill="none" stroke="${K}" stroke-width="1.3"/>
    <circle cx="-8" cy="-70" r="6.4" fill="#fff" stroke="${K}" stroke-width="2"/><circle cx="8" cy="-70" r="6.4" fill="#fff" stroke="${K}" stroke-width="2"/>
    <circle cx="-6.4" cy="-68" r="1.8" fill="${K}"/><circle cx="10" cy="-72.4" r="1.8" fill="${K}"/>
    <path d="M-14 -58 Q0 -46 14 -58" fill="none" stroke="${K}" stroke-width="2.4"/><path d="M-10 -56 L-11 -52 M-4 -53 L-4 -49 M4 -53 L4 -49 M10 -56 L11 -52" stroke="${K}" stroke-width="1.4"/>`,
  pitfighter:(eye,K)=>`<path d="M-9 0 L-8 -22 M9 0 L8 -22" stroke="${K}" stroke-width="7"/><path d="M-9 0 L-8 -22 M9 0 L8 -22" stroke="#c98a5a" stroke-width="4.4"/>
    <path d="M-11 -4 L-6 -6 M-11 -9 L-6 -11 M11 -4 L6 -6 M11 -9 L6 -11" stroke="#5a3418" stroke-width="1.6"/>
    <path d="M14 -52 L26 -44" stroke="${K}" stroke-width="6"/><path d="M14 -52 L26 -44" stroke="#c98a5a" stroke-width="3.6"/>
    <path d="M26 -46 L40 -74" stroke="${K}" stroke-width="5"/><path d="M26 -46 L40 -74" stroke="#d5d9e2" stroke-width="2.6"/><path d="M21 -49 L31 -42" stroke="${K}" stroke-width="3.4"/>
    <path d="M-14 -20 L-16 -31 L16 -31 L14 -20 Z" fill="#8a2a1a" stroke="${K}" stroke-width="2"/><path d="M-8 -30 L-8 -20 M0 -30 L0 -20 M8 -30 L8 -20" stroke="#5a1a10" stroke-width="1.4"/>
    <path d="M-16 -30 Q-20 -54 -10 -58 L10 -58 Q20 -54 16 -30 Z" fill="#c98a5a" stroke="${K}" stroke-width="2.6"/>
    <path d="M-8 -46 Q-4 -42 0 -46 Q4 -42 8 -46" fill="none" stroke="${K}" stroke-width="1.2"/><path d="M-16 -31 L16 -31" stroke="#5a3418" stroke-width="3"/>
    <path d="M-12 -56 L12 -36" stroke="#5a3418" stroke-width="2.6"/>
    <circle cx="-24" cy="-38" r="13" fill="#8a2a1a" stroke="${K}" stroke-width="2.4"/><circle cx="-24" cy="-38" r="10" fill="none" stroke="#d8b04a" stroke-width="1.4"/><circle cx="-24" cy="-38" r="4" fill="#d8b04a" stroke="${K}" stroke-width="1.2"/>
    <circle cx="0" cy="-66" r="9" fill="#c98a5a" stroke="${K}" stroke-width="2.2"/>
    <path d="M-8 -80 Q0 -98 12 -82 Q2 -87 -8 -80 Z" fill="#c0392b" stroke="${K}" stroke-width="1.6"/>
    <path d="M-11 -66 Q-11 -80 0 -80 Q11 -80 11 -66 L11 -58 L4 -58 L4 -67 L-4 -67 L-4 -58 L-11 -58 Z" fill="#b8bec9" stroke="${K}" stroke-width="2.2"/>
    <path d="M-7 -76 Q0 -79 7 -76" fill="none" stroke="#fff" stroke-width="1.2" opacity=".7"/><circle cx="0" cy="-63" r="1.7" fill="#ff5a3a" stroke="none"/>`,
  shusher:(eye,K)=>`${[[-18,-10,36,"#7a2a2a"],[-16,-20,32,"#2a4a7a"],[-19,-30,38,"#3a6a3a"],[-15,-40,30,"#8a6a2a"]].map(([x,y,w,c])=>`<rect x="${x}" y="${y}" width="${w}" height="10" rx="1.4" fill="${c}" stroke="${K}" stroke-width="2"/><rect x="${x+w-6}" y="${y+2}" width="4.4" height="6" fill="#f4ead0" stroke="none"/><path d="M${x+4} ${y+3} L${x+4} ${y+7} M${x+8} ${y+3} L${x+8} ${y+7}" stroke="#d4ad55" stroke-width="1" opacity=".7"/>`).join("")}
    <path d="M-15 -36 L-28 -28" stroke="${K}" stroke-width="5"/><path d="M-15 -36 L-28 -28" stroke="#c9c2b0" stroke-width="3"/>
    <rect x="-36" y="-30" width="11" height="7" rx="1" fill="#8a2a1a" stroke="${K}" stroke-width="1.6"/><path d="M-31 -30 L-31 -36" stroke="${K}" stroke-width="3"/>
    <path d="M-13 -56 Q-14 -70 0 -70 Q14 -70 13 -56" fill="#6a6a72" stroke="${K}" stroke-width="2"/><circle cx="0" cy="-72" r="6" fill="#6a6a72" stroke="${K}" stroke-width="2"/>
    <circle cx="0" cy="-54" r="13" fill="#c9c2b0" stroke="${K}" stroke-width="2.4"/>
    <circle cx="-5" cy="-56" r="4.2" fill="#dfe8ff" fill-opacity=".45" stroke="${K}" stroke-width="1.6"/><circle cx="5" cy="-56" r="4.2" fill="#dfe8ff" fill-opacity=".45" stroke="${K}" stroke-width="1.6"/><path d="M-1 -56 L1 -56" stroke="${K}" stroke-width="1.4"/>
    <path d="M-7 -56 L-3 -55 M7 -56 L3 -55 M-9 -62 L-2 -61 M9 -62 L2 -61" stroke="${K}" stroke-width="1.6"/>
    <circle cx="0" cy="-46" r="1.7" fill="${K}"/>
    <path d="M16 -38 Q22 -48 5 -47" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M16 -38 Q22 -48 5 -47" fill="none" stroke="#c9c2b0" stroke-width="3" stroke-linecap="round"/>
    <path d="M4 -46 L1 -52" stroke="${K}" stroke-width="3.6" stroke-linecap="round"/><path d="M4 -46 L1 -52" stroke="#c9c2b0" stroke-width="1.8" stroke-linecap="round"/>`,
  bunny:(eye,K)=>{const fl=(cx,cy,rx,ry,n)=>"M"+Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,r=i%2?1.1:.96;return `${(cx+Math.cos(a)*rx*r).toFixed(1)} ${(cy+Math.sin(a)*ry*r).toFixed(1)}`;}).join(" L")+" Z";
    return `<path d="M-10 -30 Q-20 -60 -9 -63 Q0 -60 -3 -30 Z M6 -30 Q10 -59 21 -57 Q25 -50 12 -28 Z" fill="#d8cfc0" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-8 -34 Q-14 -54 -9 -57 Q-5 -54 -5 -34 Z M8 -33 Q12 -52 18 -52 Q19 -48 10 -32 Z" fill="#e8a0a8" stroke="none"/>
    <ellipse cx="-10" cy="-1" rx="6" ry="3" fill="#c9bfae" stroke="${K}" stroke-width="1.6"/><ellipse cx="10" cy="-1" rx="6" ry="3" fill="#c9bfae" stroke="${K}" stroke-width="1.6"/>
    <path d="${fl(0,-18,23,18,30)}" fill="#d8cfc0" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="${fl(-6,-24,10,7,14)}" fill="#ece4d6" stroke="none"/>
    <circle cx="-7" cy="-22" r="3" fill="#140c0c"/><circle cx="7" cy="-22" r="3" fill="#140c0c"/><circle cx="-8" cy="-23" r="1" fill="#fff"/><circle cx="6" cy="-23" r="1" fill="#fff"/>
    <path d="M-2 -17 L2 -17 L0 -14.6 Z" fill="#e8a0a8" stroke="${K}" stroke-width="1"/><path d="M-1.6 -13 L-1.6 -10 L1.6 -10 L1.6 -13" fill="#fff" stroke="${K}" stroke-width="1"/>
    <path d="M-4 -16 L-16 -18 M-4 -15 L-15 -13 M4 -16 L16 -18 M4 -15 L15 -13" stroke="${K}" stroke-width=".9" opacity=".7"/>
    <path d="M-30 -42 q3 -3 5 0 t5 0 M26 -38 q2 -3 4 0 t4 0" fill="none" stroke="#a89a86" stroke-width="1.4"/>`;}};
Object.assign(MOB_TAUNTS,{
  ghost:["Boooo. Sorry. Force of habit.","Swing all you like. I'm mostly draft.","I died with three unread emails. I'm not resting till you have more.","Lights out at six. Until then, I'm all yours.","You can't hit me. You can only hurry the sun."],
  leech:["Slurp.","We're not greedy. We just want all of it.","Your blood type is 'available'.","Hit us harder. We'll wait.","Every quest you dither, we top up."],
  imp:["Lovely purse. Lighter than it was, though.","Prices are going up. Specifically, yours.","No refunds. That's the market.","Check your pockets. Go on. I'll wait.","Two for me, none for you."],
  stalker:["Over here. No, here.","You swing at the mist. The mist doesn't mind.","How much HP do I have? Guess.","I've been behind you for four rooms.","Visibility: poor. For you."],
  scuttler:["Tick. Tick. Tick.","Personal best: 4.2 seconds. Yours?","Long quest? We'll be gone before you're done.","Wind us up and watch us go.","Your splits are looking bad, crawler."],
  lootgob:["Mine! Mine! Also mine!","Can't stop, got a sack to run with.","Shiny. Shiny. Oh, a crawler. Bye.","Catch me and I'll share. You won't catch me.","Heavy sack. Light feet."],
  mascot:["Brought to you by violence!","Smile for the sponsors!","My contract says I can't take the head off. Ever.","Like, subscribe, and hold still.","This beating is sponsored content."],
  pitfighter:["The crowd wants blood. Yours is closest.","I've fought bigger. Never slower.","One more win and I'm free. Sorry.","Thumbs down, crawler.","Sand in your boots yet? It will be."],
  shusher:["Shhh.","SHHHHH.","That quest is forty years overdue.","Inside voice, crawler.","Fines are payable in HP."],
  bunny:["Floof.","There's always more fur.","We're what's under the couch.","Achoo. Now there are two of us.","Two of us now. Soon, four."]});
function mobKind(mb){if(mb&&MOB_KINDS[mb.k])return mb.k;const n=String(mb&&mb.n||"").toLowerCase();
  return /rat|gnaw|skitter/.test(n)?"rat":/slime|ooze|inbox|mold|mildew|sludge|lint/.test(n)?"ooze":"goblin";}
/* One creature, about 64 wide, feet at y=0, facing you. d = animation delay so the pack doesn't bob in step. */
function mobCreature(k,x,y,s,d){
  const K="#0e0a08",g=(inner)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="mc" style="animation-delay:-${d}s">${inner}</g></g>`;
  const eye=(cx,cy,r,c)=>`<circle cx="${cx}" cy="${cy}" r="${r*2.2}" fill="${c}" opacity=".35" stroke="none"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="${K}" stroke-width="1.4"/><circle cx="${cx-r*.3}" cy="${cy-r*.3}" r="${r*.35}" fill="#fff" stroke="none"/>`;
  if(MOB_ART[k])return g(MOB_ART[k](eye,K));
  if(k==="rat")return g(`<path d="M18 -10 Q40 -14 36 -34 Q32 -46 22 -40 Q30 -30 22 -20" fill="none" stroke="${K}" stroke-width="5"/><path d="M18 -10 Q40 -14 36 -34 Q32 -46 22 -40 Q30 -30 22 -20" fill="none" stroke="#b07a7a" stroke-width="2.4"/>
      <path d="M-30 0 Q-34 -26 -14 -36 Q4 -44 20 -32 Q34 -20 28 0 Z" fill="#4a3d38" stroke="${K}" stroke-width="2.6"/>
      <path d="M-22 -30 L-18 -42 L-12 -33 L-6 -44 L0 -35 L6 -45 L10 -34 L16 -42 L18 -30" fill="#3a2f2b" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-26 -18 Q-36 -30 -26 -40 Q-14 -40 -8 -30 Q-2 -18 -10 -6 Q-22 -4 -26 -18 Z" fill="#5b4a44" stroke="${K}" stroke-width="2.4"/>
      <circle cx="-30" cy="-38" r="6" fill="#7a5a58" stroke="${K}" stroke-width="2"/><circle cx="-8" cy="-40" r="6" fill="#7a5a58" stroke="${K}" stroke-width="2"/>
      ${eye(-24,-26,2.8,"#ff2e2e")}${eye(-13,-27,2.8,"#ff2e2e")}
      <path d="M-24 -12 Q-18 -8 -12 -12 L-14 -6 L-16 -10 L-18 -5 L-20 -10 L-22 -6 Z" fill="#f4f0e0" stroke="${K}" stroke-width="1.4"/>
      <path d="M-26 0 L-28 -6 M-20 0 L-20 -6 M14 0 L14 -6 M22 0 L24 -6" stroke="${K}" stroke-width="3"/>`);
  if(k==="goblin")return g(`<path d="M-16 0 L-14 -20 L-4 -20 L-6 0 Z M16 0 L14 -20 L4 -20 L6 0 Z" fill="#5a3920" stroke="${K}" stroke-width="2.4"/>
      <path d="M-20 -18 Q-24 -46 0 -48 Q24 -46 20 -18 Q0 -12 -20 -18 Z" fill="#6f8f3a" stroke="${K}" stroke-width="2.6"/>
      <path d="M-20 -30 L-32 -18 L-26 -14 L-16 -24 Z" fill="#6f8f3a" stroke="${K}" stroke-width="2.2"/>
      <path d="M20 -32 L34 -46 L30 -36 L36 -34 L26 -26 Z" fill="#6f8f3a" stroke="${K}" stroke-width="2.2"/>
      <path d="M30 -38 L44 -62 L40 -36 Z" fill="#b9bec9" stroke="${K}" stroke-width="2"/><path d="M28 -36 L36 -40" stroke="#5a3920" stroke-width="4"/>
      <path d="M-18 -58 Q-20 -80 0 -82 Q20 -80 18 -58 Q16 -44 0 -42 Q-16 -44 -18 -58 Z" fill="#7fa64a" stroke="${K}" stroke-width="2.6"/>
      <path d="M-17 -66 L-34 -74 L-18 -58 Z M17 -66 L34 -74 L18 -58 Z" fill="#7fa64a" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-12 -70 L-3 -66 M12 -70 L3 -66" stroke="${K}" stroke-width="3"/>
      ${eye(-7,-62,2.6,"#d4ad55")}${eye(7,-62,2.6,"#d4ad55")}
      <path d="M-10 -52 Q0 -46 10 -52 L8 -48 L5 -51 L2 -47 L-1 -51 L-4 -47 L-7 -51 Z" fill="#f4f0e0" stroke="${K}" stroke-width="1.4"/>`);
  return g(`<path d="M-30 0 Q-36 -30 -20 -44 Q-6 -58 10 -52 Q32 -46 32 -20 Q34 -6 30 0 Z" fill="#6bbf3a" stroke="${K}" stroke-width="2.6" opacity=".95"/>
      <path d="M-30 0 Q-34 -24 -24 -36 Q-26 -18 -18 0 Z" fill="#4e9a2a" stroke="none"/>
      <ellipse cx="-12" cy="-40" rx="5" ry="8" fill="#fff" opacity=".45" stroke="none"/>
      <circle cx="14" cy="-18" r="3" fill="#c9cdd6" opacity=".7" stroke="none"/><rect x="-22" y="-14" width="7" height="4" fill="#c9cdd6" opacity=".6" stroke="none" transform="rotate(25 -18 -12)"/>
      ${eye(-14,-30,3.2,"#e8ff3a")}${eye(4,-38,4,"#e8ff3a")}${eye(16,-28,2.6,"#e8ff3a")}
      <path d="M-14 -16 Q2 -6 18 -16 Q14 -4 2 -4 Q-10 -4 -14 -16 Z" fill="#1a0e10" stroke="${K}" stroke-width="2"/>
      <path d="M-10 -14 L-8 -9 L-6 -13 L-3 -8 L0 -12 L3 -7 L6 -12 L9 -8 L12 -13 L14 -10" fill="none" stroke="#f4f0e0" stroke-width="2"/>
      <path d="M26 -2 Q30 8 26 12 Q22 8 26 -2 Z M-24 -2 Q-21 6 -24 10 Q-27 6 -24 -2 Z" fill="#6bbf3a" stroke="${K}" stroke-width="1.6"/>`);
}
/* Mob finish, to match the crawlers: each family's creature runs once through a small cel filter (cool, moonlit
   light for ghosts and stalkers) with a detail pass on top, and is turned into a picture that the scene reuses for
   the whole pack. The bob then only moves pictures, so a pack of five costs no more than today's flat art.
   (Filtering live creatures made a 5-pack drop from ~58 to ~42 fps on a throttled phone; pictures keep it at ~58.)
   Map icons still use the plain mobCreature drawing at their tiny size. */
const MOB_DETAIL={
  rat:`<path d="M-20 -30 l2 -4 M-12 -33 l1 -4 M-2 -36 l1 -4 M8 -36 l1 -4 M14 -33 l2 -3 M-4 -28 Q4 -32 14 -28" stroke="#2a201d" stroke-width="1.2" fill="none"/>
    <path d="M20 -20 l3 1 M25 -26 l3 0 M30 -33 l3 -1" stroke="#7a4a4a" stroke-width="1.4"/>
    <circle cx="-29.5" cy="-38" r="2.6" fill="#c98a8a" stroke="none"/><circle cx="-8" cy="-40" r="2.6" fill="#c98a8a" stroke="none"/>
    <ellipse cx="-30" cy="-16" rx="2.4" ry="1.8" fill="#e8909a" stroke="#0e0a08" stroke-width="1"/><path d="M-30 -16 L-40 -19 M-30 -15 L-40 -14 M-28 -16 L-20 -20 M-28 -15 L-19 -14" stroke="#e8e0d0" stroke-width=".7" opacity=".8"/>
    <path d="M-29 0 l-1.4 2 M-27 0 l0 2.2 M-21 0 l-.6 2.2 M-19 0 l.8 2 M13 0 l-.8 2 M15 0 l.6 2.2 M21 0 l0 2.2 M24 0 l1.2 2" stroke="#e8e0d0" stroke-width="1"/>
    <path d="M2 -40 Q14 -42 22 -34" stroke="#fff" stroke-width="1.6" fill="none" opacity=".25"/>`,
  goblin:`<path d="M-19 -26 Q0 -20 19 -26" stroke="#5a3920" stroke-width="4" fill="none"/><rect x="-3.4" y="-28" width="6.8" height="5" rx="1" fill="#d8b04a" stroke="#0e0a08" stroke-width="1.2"/>
    <path d="M-16 -40 L12 -22" stroke="#5a3920" stroke-width="3"/><circle cx="-8" cy="-35" r="1.4" fill="#d8b04a" stroke="none"/>
    <path d="M-14 -10 l6 0 l0 4 l-6 0 Z" fill="#7a5530" stroke="#0e0a08" stroke-width="1"/><path d="M8 -12 l6 0 l0 4 l-6 0 Z" fill="#7a5530" stroke="#0e0a08" stroke-width="1"/>
    <circle cx="10" cy="-56" r="1.6" fill="#5e8a32" stroke="#0e0a08" stroke-width=".8"/><circle cx="-12" cy="-74" r="1.2" fill="#5e8a32" stroke="#0e0a08" stroke-width=".8"/>
    <path d="M-13 -58 Q-10 -55 -6 -57 M13 -58 Q10 -55 6 -57" stroke="#4e7a2a" stroke-width="1.2" fill="none"/>
    <path d="M-28 -71 L-20 -64 M28 -71 L20 -64" stroke="#5e8a32" stroke-width="1.2"/><path d="M38 -56 L34 -42" stroke="#fff" stroke-width="1.2" opacity=".7"/>
    <path d="M4 -79 Q14 -78 16 -66" stroke="#fff" stroke-width="1.6" fill="none" opacity=".25"/>`,
  ooze:`<circle cx="-20" cy="-14" r="2.6" fill="none" stroke="#b6ff8a" stroke-width="1.2" opacity=".8"/><circle cx="22" cy="-36" r="1.8" fill="none" stroke="#b6ff8a" stroke-width="1" opacity=".8"/>
    <circle cx="-4" cy="-48" r="1.4" fill="#d8ffb8" stroke="none" opacity=".8"/><circle cx="26" cy="-10" r="3.2" fill="none" stroke="#b6ff8a" stroke-width="1.1" opacity=".7"/>
    <path d="M6 -50 Q22 -48 28 -30" stroke="#e8ffd0" stroke-width="2" fill="none" opacity=".45"/><path d="M-2 0 Q0 6 -2 9 Q-4 6 -2 0 Z" fill="#6bbf3a" stroke="#0e0a08" stroke-width="1.2"/>
    <path d="M-28 -6 Q-10 -2 8 -4" stroke="#3e8a1a" stroke-width="1.4" fill="none" opacity=".8"/>`,
  ghost:`<path d="M-18 -30 Q-20 -18 -16 -10 M-8 -32 Q-10 -20 -8 -8 M8 -32 Q10 -20 8 -8 M18 -30 Q20 -18 16 -10" stroke="#c8c0ec" stroke-width="1.2" fill="none" opacity=".8"/>
    <ellipse cx="0" cy="-44" rx="18" ry="24" fill="#bfe8ff" opacity=".18" stroke="none"/><path d="M-6 -72 Q6 -76 14 -66" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>`,
  leech:`<path d="M-24 -8 Q-28 -26 -6 -33 Q12 -40 8 -56" stroke="#e8f0c0" stroke-width="1.6" fill="none" opacity=".35"/>
    <path d="M-20 -2 q1 4 0 6 M-6 -30 q1 4 0 6" stroke="#a8c86a" stroke-width="1.4" fill="none" opacity=".8"/>
    <circle cx="4" cy="-66" r="1.2" fill="#a8c86a" stroke="none"/><circle cx="20" cy="-58" r="1" fill="#a8c86a" stroke="none"/><path d="M14 -70 Q20 -72 22 -66" stroke="#fff" stroke-width="1.2" fill="none" opacity=".4"/>`,
  imp:`<path d="M-14 -50 L-28 -58 M-14 -48 L-24 -50 M14 -50 L28 -58 M14 -48 L24 -50" stroke="#7a3a80" stroke-width="1.1"/>
    <path d="M-6 -30 Q0 -26 6 -30" stroke="#7a3a80" stroke-width="1.2" fill="none"/><path d="M-27 -15 l1.4 1.6 M-24 -18 l1.4 1.4 M-18 -18 l1.4 1.4" stroke="#7a4a1a" stroke-width=".9"/>
    <path d="M2 -60 Q10 -62 13 -54" stroke="#fff" stroke-width="1.6" fill="none" opacity=".3"/><path d="M4 -30 Q10 -30 12 -24" stroke="#fff" stroke-width="1.2" fill="none" opacity=".3"/>`,
  stalker:`<path d="M-16 0 L-12 -6 L-8 0 L-4 -5 L0 0 L4 -6 L8 0 L12 -5 L16 0" fill="#3a4656" stroke="#0e0a08" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M-10 -68 Q-12 -58 -10 -50 M10 -68 Q12 -58 10 -50" stroke="#2a3440" stroke-width="1.4" fill="none"/>
    <path d="M-38 -7 l-1 -1 M38 -7 l1 -1" stroke="#fff" stroke-width="1.2"/><path d="M4 -80 Q12 -76 14 -64" stroke="#cfe0ff" stroke-width="1.4" fill="none" opacity=".4"/>`,
  scuttler:`${[[-16,-22],[-6,-27],[6,-27],[16,-22]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.1" fill="#6a4a14" stroke="none"/>`).join("")}
    <path d="M-2 -40 Q4 -42 10 -38" stroke="#fff4c8" stroke-width="1.4" fill="none" opacity=".55"/><path d="M8 -26 Q18 -26 22 -18" stroke="#fff4c8" stroke-width="1.6" fill="none" opacity=".45"/>
    <path d="M-34 0 l-2 1 M-20 0 l-2 1 M34 0 l2 1 M20 0 l2 1" stroke="#a8782a" stroke-width="1.4"/>`,
  lootgob:`<path d="M2 -46 l6 -2 l1 6 l-6 2 Z" fill="#7a5430" stroke="#0e0a08" stroke-width="1"/><path d="M3 -45 l5 3 M7 -47 l-3 5" stroke="#d8c08a" stroke-width=".7"/>
    <path d="M20 -18 l2 -1 M24 -16 l2 -1 M28 -18 l2 -1" stroke="#d8c08a" stroke-width=".8"/><path d="M-18 -26 Q-9 -28 0 -24" stroke="#5a3a1a" stroke-width="2" fill="none"/>
    <path d="M18 -66 Q30 -62 32 -48" stroke="#fff" stroke-width="1.6" fill="none" opacity=".3"/><path d="M-10 -48 Q-4 -50 -2 -44" stroke="#fff" stroke-width="1.2" fill="none" opacity=".3"/>`,
  mascot:`<path d="M-19 -36 L19 -36 M-19 -30 L19 -30" stroke="#f4f0e0" stroke-width="2" opacity=".9"/><path d="M-18 -18 L18 -18" stroke="#1a4aaa" stroke-width="2"/>
    <path d="M-12 -2 l-3 0 M-12 -1 l-3 1 M12 -2 l3 0 M12 -1 l3 1" stroke="#0e0a08" stroke-width=".8"/>
    <path d="M-20 -60 Q-22 -72 -14 -80" stroke="#c46a10" stroke-width="1.2" fill="none"/><path d="M6 -84 Q16 -80 18 -70" stroke="#fff" stroke-width="1.8" fill="none" opacity=".35"/>`,
  pitfighter:`<path d="M-10 -50 Q-6 -46 -2 -50 M2 -50 Q6 -46 10 -50 M-6 -40 L-6 -34 M6 -40 L6 -34" stroke="#8a5a32" stroke-width="1.1" fill="none"/>
    <path d="M8 -54 l4 6" stroke="#f0c0a0" stroke-width="1.2"/><path d="M-26 -46 Q-20 -48 -16 -44" stroke="#fff" stroke-width="1.4" fill="none" opacity=".4"/>
    <path d="M4 -78 Q10 -76 10 -68" stroke="#fff" stroke-width="1.4" fill="none" opacity=".5"/><path d="M-20 0 q-3 -2 -6 0 M20 0 q3 -2 6 0" stroke="#d8b88a" stroke-width="1.2" fill="none" opacity=".7"/>`,
  shusher:`${[[-14,-6,"#e8c070"],[-12,-16,"#d8d0b8"],[-15,-26,"#e8c070"],[-11,-36,"#d8d0b8"]].map(([x,y,c])=>`<path d="M${x} ${y} l14 0" stroke="${c}" stroke-width="1.2" opacity=".85"/>`).join("")}
    <path d="M-7 -58 l2 1 M3 -58 l2 1" stroke="#fff" stroke-width="1.1"/><path d="M3 -78 l4 -6" stroke="#c9a46a" stroke-width="1.6"/>
    <path d="M4 -66 Q12 -64 12 -56" stroke="#fff" stroke-width="1.4" fill="none" opacity=".35"/>`,
  bunny:`<path d="M-18 -10 l-3 2 M-20 -20 l-3 0 M18 -10 l3 2 M20 -20 l3 0 M-10 -34 l-1 -3 M10 -34 l1 -3" stroke="#a89a86" stroke-width="1.1"/>
    <path d="M-10 -48 Q-9 -40 -8 -34 M14 -48 Q12 -40 10 -33" stroke="#c8909a" stroke-width="1" fill="none" opacity=".8"/>
    <circle cx="-34" cy="-30" r="1.4" fill="#d8cfc0" stroke="none" opacity=".8"/><circle cx="32" cy="-22" r="1" fill="#d8cfc0" stroke="none" opacity=".8"/><circle cx="-28" cy="-8" r="1.2" fill="#d8cfc0" stroke="none" opacity=".7"/>
    <path d="M4 -34 Q14 -34 18 -24" stroke="#fff" stroke-width="1.6" fill="none" opacity=".35"/>`};
const mobFxDef=(u,cool)=>`<filter id="${u}" x="-12%" y="-10%" width="124%" height="120%" color-interpolation-filters="sRGB">
<feFlood flood-color="${cool?"#e8f4ff":"#fff0dc"}" result="warm"/><feBlend in="SourceGraphic" in2="warm" mode="multiply" result="lit"/>
<feOffset in="SourceAlpha" dx="4.2" dy="-1.4" result="so"/><feComposite in="SourceAlpha" in2="so" operator="out" result="sb"/>
<feFlood flood-color="#120a24" flood-opacity=".45"/><feComposite in2="sb" operator="in" result="shd"/>
<feOffset in="SourceAlpha" dx="-1.5" dy=".4" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="rim"/>
<feFlood flood-color="${cool?"#bfe8ff":"#ffb04a"}" flood-opacity=".9"/><feComposite in2="rim" operator="in" result="rimc"/>
<feComposite in="lit" in2="SourceAlpha" operator="in" result="litc"/>
<feMerge><feMergeNode in="litc"/><feMergeNode in="shd"/><feMergeNode in="rimc"/></feMerge></filter>`;
const MOB_IMG={};
/* Engraving (v3.29.0): hatch lines laid over a drawing wherever it's dark, so the cel-shaded creatures read as
   etchings beside the boss cards. The mask is the drawing's own darkness (1 - luminance) times its alpha, so the
   hatching follows the shading and never spills outside the outline. Used on mob and pet pictures, which are
   rendered once per kind, so it costs nothing per frame. */
const ENGRAVE_DEFS=`<pattern id="egH" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V3" stroke="#120e08" stroke-width=".85"/></pattern>
<pattern id="egX" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><path d="M0 0V3.4" stroke="#120e08" stroke-width=".7"/></pattern>
<filter id="egInv" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="-.3 -.59 -.11 0 1 -.3 -.59 -.11 0 1 -.3 -.59 -.11 0 1 0 0 0 1 0"/></filter>
<filter id="egDeep" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="-.6 -1.2 -.22 0 1.15 -.6 -1.2 -.22 0 1.15 -.6 -1.2 -.22 0 1.15 0 0 0 1 0"/></filter>`;
function engraveOver(inner,vb){const [x,y,w,h]=vb.split(" ");
  return `<mask id="egM" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><g filter="url(#egInv)">${inner}</g></mask>
<mask id="egM2" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><g filter="url(#egDeep)">${inner}</g></mask>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#egH)" mask="url(#egM)" opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#egX)" mask="url(#egM2)" opacity=".45"/>`;}
function mobArtImg(k){
  if(MOB_IMG[k])return MOB_IMG[k];const cool=k==="ghost"||k==="stalker";
  const inner=mobCreature(k,0,0,1,0).replace(/^<g transform="[^"]*"><g class="mc"[^>]*>/,"").replace(/<\/g><\/g>$/,"");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -100 104 110"><defs>${mobFxDef("f",cool)}${ENGRAVE_DEFS}</defs><g filter="url(#f)">${inner}${MOB_DETAIL[k]||""}</g>${engraveOver(inner+(MOB_DETAIL[k]||""),"-52 -100 104 110")}</svg>`;
  return MOB_IMG[k]="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
/* The encounter scene: the pack crowding toward you out of the dark, lit by a torch off to the right, on a flagstone
   floor, each creature with its own contact shadow. */
function mobScene(mb){
  const k=mobKind(mb),u="ms"+(++avUid),img=mobArtImg(k);
  const spots=mb.pack?[[70,104,.9,0],[250,104,.9,.5],[115,112,1.05,.9],[205,112,1.05,1.3],[160,118,1.25,.2]]:[[100,108,.95,.4],[220,108,.95,1.1],[160,116,1.2,0]];
  const col=mobFam(k).col,bg=col[1];
  return `<svg class="mobscene" viewBox="0 0 320 124" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="${u}g" cx="50%" cy="80%" r="70%"><stop offset="0" stop-color="${col[0]}"/><stop offset="1" stop-color="${bg}"/></radialGradient>
    <radialGradient id="${u}t" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb04a" stop-opacity=".45"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs>
    <rect width="320" height="124" fill="url(#${u}g)"/>
    <g opacity=".5" stroke="#000" stroke-width="2" fill="none"><path d="M0 30 L60 30 L60 0 M60 30 L120 30 M180 24 L240 24 L240 0 M240 24 L320 24 M30 30 L30 60 M150 0 L150 26 M280 24 L280 56"/></g>
    <circle cx="300" cy="22" r="46" fill="url(#${u}t)"/>
    <path d="M0 96 L320 96 L320 124 L0 124 Z" fill="url(#${u}f)"/><path d="M0 96 L320 96 M40 96 L28 124 M110 96 L104 124 M200 96 L206 124 M280 96 L292 124" stroke="#000" stroke-width="1.2" opacity=".35" fill="none"/>
    <ellipse cx="160" cy="122" rx="170" ry="16" fill="#000" opacity=".5"/>
    ${[[40,46],[288,40],[20,80],[300,86]].map(([x,y],i)=>`<g class="mc-eyes" style="animation-delay:-${i*.7}s"><circle cx="${x}" cy="${y}" r="2.2" fill="${col[2]}"/><circle cx="${x+7}" cy="${y}" r="2.2" fill="${col[2]}"/></g>`).join("")}
    ${spots.map(([x,y,sc])=>`<ellipse cx="${x}" cy="${y+1}" rx="${(26*sc).toFixed(1)}" ry="${(4*sc).toFixed(1)}" fill="#000" opacity=".45"/>`).join("")}
    ${spots.map(([x,y,sc,d])=>`<g transform="translate(${x} ${y}) scale(${sc})"><g class="mc" style="animation-delay:-${d}s"><image href="${img}" x="-52" y="-100" width="104" height="110"/></g></g>`).join("")}</svg>`;
}
const MOB_WANDER=.12;
/* After a floor is cleared: grind mode. Mobs show up on 40% of quests (a third of them packs) and pay +50% XP;
   rival crawlers turn up twice as often, up to 5 a floor. */
const GRIND_MOB=.40,GRIND_XP=1.5;
const grinding=()=>!!(typeof player!=="undefined"&&player&&player.boss&&player.boss.defeated); // doubled on hidden-lair floors, whose rooms are mostly lairs
function heroHit(xp){return Math.round(xp*(1+statFx(player).dmg+petFx(player).dmg+gearFx(player).dmg));}
function mobScale(){const x=rewardFor(player,{effort:3,est:30,stat:"STR",title:""},null).xp;return {xp:x,hit:Math.max(8,heroHit(x))};}
function spawnMob(kind,room){
  const sc=mobScale(),pack=kind==="pack";
  const tk=themeMobKind(),k=tk&&Math.random()<THEME_MOB?tk:BASE_MOBS[Math.floor(Math.random()*BASE_MOBS.length)],K=MOB_KINDS[k];
  const n=pack?K.packs[Math.floor(Math.random()*K.packs.length)]:K.names[Math.floor(Math.random()*K.names.length)];
  const hp=Math.max(5,Math.round(sc.hit*(pack?1.4+Math.random()*.6:.35+Math.random()*.6)*(K.hpMul||1)));
  ui.mobSnd=k;bump("ms_"+k);
  const mb={id:newId(),n,k,a:pack?"The":/^[AEIOU]/.test(n)?"An":"A",pack,hp,max:hp,room:room==null?null:room};if(K.fade)mb.exp=nextDawn();return mb;
}
/* A mob turning up during a quest gets its entrance (the card slams in with its cry), so the report skips the
   "…jumps you!" line then. Quick mode has no entrances, and walking the map by hand isn't a quest, so those keep it. */
const mobEntrance=()=>!!STAGE.on&&prefs.showMode!=="quick";
/* One quest's hit against everything on you, in the order they showed up. Returns toast lines. */
function mobFight(fx,t,o){
  o=o||{};const out=[];if(!player.mobs)player.mobs=[];
  out.push(...mobUpkeep());
  // Grinding: once a floor's bosses are all down, the leftovers come out of the walls until the stairwell opens
  const G=grinding(),wr=G?GRIND_MOB:(player.boss&&player.boss.hunt?MOB_WANDER*2:MOB_WANDER);
  if(t&&!player.mobs.length&&Math.random()<wr){const pk=G&&Math.random()<.35,w=spawnMob(pk?"pack":"mob",null);player.mobs.push(w);bump(G?"grindMobs":"wanderers");
    if(!mobEntrance())out.push(pk?`A pack of leftovers crawls out of the walls: ${w.n}!`:`${w.a} wandering ${w.n} jumps you!`);}
  if(!player.mobs.length)return out;
  // Charm: the first mob that isn't a ghost lays down its weapons (the dead don't care). A waiting Charm keeps waiting.
  if(player.charm||o.charm){const lead=player.mobs.find(mb=>!mobFam(mobKind(mb)).noPhys);
    if(lead){lead.hp=0;lead.charmed=true;if(player.charm&&!o.charm)out.push(`Your Charm takes hold: the ${lead.n} lays down its weapons.`);player.charm=false;bump("charmed");}}
  let pool=o.raw!=null?o.raw:heroHit(fx);const sc=mobScale(),floor=floorOf(),m=player.map;
  const left=[];
  for(const mb of player.mobs){
    const k=mobKind(mb),K=mobFam(k);
    if(pool>0&&mb.hp>0){const mul=mobHitMul(mb,t,o);
      if(K.miss&&!o.spell&&t&&Math.random()<K.miss){out.push(`Your swing at the ${mb.n} hits nothing but fog.`);bump("fogMiss");}
      else if(mul>0){const d=Math.min(Math.round(pool*mul),mb.hp);mb.hp-=d;pool=Math.max(0,pool-Math.ceil(d/mul));
        if(t&&mul!==1&&d)out.push(mul>1?`${K.stat?({STR:"Strength",INT:"Intelligence",CHA:"Charisma"})[K.stat]+" hits":"A quick quest hits"} the ${mb.n} twice as hard.`:`The ${mb.n} only takes half.`);}
      else if(t)out.push(`Your quest passes right through the ${mb.n}. Only spells can touch it.`);}
    if(mb.hp<=0){
      const nyxB=isChosen("nyx")&&(new Date().getHours()>=21||new Date().getHours()<6)?2:1;
      const bx=Math.round(sc.xp*(mb.pack?.3:.15)*nyxB*(grinding()?GRIND_XP:1)*(K.xpMul||1)),g=(mb.pack?10+Math.floor(Math.random()*11):3+Math.floor(Math.random()*6))+(mb.stolen||0);
      player.xp+=bx;player.gold+=g;if(t)player.stats[t.stat]=(player.stats[t.stat]||0)+bx;
      bump("mobKills");{bump("mk_"+k);const n=C(player,"mk_"+k),i=BEST_MS.indexOf(n);if(i>=0){player.viewers=(player.viewers||0)+1000*(i+1);mb.best=`Bestiary: ${n} ${K.n.toLowerCase()} beaten. New title: ${BEST_TITLES[k][i]}!`;}}if(mb.pack)bump("packKills");
      let box="";if(K.box){giveBox(K.box,`${mb.n}'s sack`);box=` and its sack: a ${K.box[0].toUpperCase()+K.box.slice(1)} Box`;}
      else if(mb.pack&&Math.random()<.25){giveBox("bronze",`Mob pack: ${mb.n}`);box=" and a Bronze Box";}
      if(m&&mb.room!=null&&m.rooms[mb.room])m.rooms[mb.room].cleared=true;
      player.viewers=(player.viewers||0)+(mb.pack?900:250)*(K.viewMul||1);
      const md=Math.random()<(mb.pack?.4:.2)?matDrop("scrap",mb.pack?1+Math.floor(Math.random()*2):1):"";
      const verb=K.noPhys?"Banished":mb.pack?"Wiped out":"Squashed";
      out.push(`${verb} ${mb.a.toLowerCase()==="the"?"the":mb.a.toLowerCase()} ${mb.n}: +${bx} XP, +${g} gold${mb.stolen?` (${mb.stolen} of it yours to begin with)`:""}${box}${md?`, ${md}`:""}${K.viewMul?`, and ${K.viewMul}× the viewers`:""}.`);if(mb.best)out.push(mb.best);
    }else left.push(mb);
  }
  // What the survivors do after a quest: leeches drink, scuttlers and loot goblins bolt, bunnies split.
  const kept=[];
  for(const mb of left){const K=mobFam(mobKind(mb));
    if(!t){kept.push(mb);continue;}
    mb.q=(mb.q||0)+1;
    if(K.flee&&mb.q>=K.flee){out.push(`The ${mb.n} bolts off into the dark${K.box?" with its sack":""}. Gone.`);bump("fled");continue;}
    if(K.regen&&mb.hp<mb.max){const h=Math.min(mb.max-mb.hp,Math.max(1,Math.round(mb.max*K.regen)));mb.hp+=h;out.push(`The ${mb.n} drinks back ${h} HP.`);}
    kept.push(mb);
    if(K.split){const n=kept.concat(left.slice(left.indexOf(mb)+1)).filter(x=>mobKind(x)===mobKind(mb)).length;
      if(n<K.split){const hp=Math.max(3,Math.ceil(mb.max*.5));kept.push({id:newId(),n:mb.n,k:mb.k,a:mb.a,pack:false,hp,max:hp,room:null,q:1});out.push(`The ${mb.n} splits in two!`);bump("splits");}}}
  player.mobs=kept;
  if(kept.length){
    let shield=petFx(player).ability==="gargoyle";try{shield=shield||auraFx().shield;}catch(e){}
    const quiet=shield||o.charm||o.spell||!t;
    const nip=quiet?0:Math.min(Math.max(0,player.hp-1),kept.filter(mb=>!mobFam(mobKind(mb)).steal).reduce((a,mb)=>a+mobNip(mb,floor),0));
    if(nip>0){player.hp-=nip;}
    let stole=0;if(!quiet)for(const mb of kept.filter(x=>mobFam(mobKind(x)).steal)){const s=Math.min(player.gold,mobNip(mb,floor));if(s>0){player.gold-=s;mb.stolen=(mb.stolen||0)+s;stole+=s;}}
    const lead=kept[0];
    out.push(`${lead.a} ${lead.n} is still on you (${mobHpTxt(lead)} HP)${kept.length>1?` with ${kept.length-1} more`:""}${nip?` and nips you for ${nip} HP`:""}${stole?`${nip?",":" and"} picks your pocket for ${stole} gold`:""}.`);
  }
  return out;
}
function mobIcon(x,y,s,pack,k){
  k=k||"goblin";const one=(dx,dy,sc)=>`<g transform="translate(${x+dx} ${y+dy}) scale(${(s||1)*sc*.26})">${mobCreature(k,0,20,1,0).replace(/class="mc"[^>]*/,"")}</g>`;
  return pack?one(-6,3,.75)+one(6,3,.75)+one(0,-5,.8):one(0,0,1);}
/* Poke the mob: it snarls (its own sound), the scene flinches, then its close-up opens. */
/* Poking a mob plays its own poke sound when it has one (sfx/poke-<kind>.mp3), else its arrival cry. */
const MOB_POKE_SND={goblin:"poke-goblin"};
/* A poke does a little: 1 damage, at most POKE_MAX times per mob, never the kill (a quest finishes it), and now and
   then it nips back for 1 HP. Families react their own way: ghosts can't be touched, Mist Stalkers may dodge,
   Loot Goblins bolt with their sack, Shed Bunnies split. Returns the line for the close-up (or a toast). */
const POKE_MAX=5,POKE_NIP=.1;
function pokeHit(lead){const K=mobFam(mobKind(lead));
  if(K.noPhys)return {t:"Your finger goes right through it. It feels like sticking your hand in a fridge."};
  if((lead.pk||0)>=POKE_MAX)return {t:"It's ignoring you now. Finish a quest if you want its attention."};
  lead.pk=(lead.pk||0)+1;
  if(K.flee&&K.box){player.mobs=player.mobs.filter(m=>m!==lead);bump("pokeSpook");return {t:`The ${lead.n} shrieks, clutches its sack and bolts into the dark. Gone. Maybe don't poke the ones carrying loot.`,gone:true};}
  if(K.miss&&Math.random()<K.miss)return {t:`It melts into the fog. Your poke hits nothing.`};
  let t=lead.hp>1?(lead.hp--,`You poke it for 1 damage.`):`It's hanging on by a thread. A quest will finish it.`;
  if(K.split&&player.mobs.filter(m=>mobKind(m)===mobKind(lead)).length<K.split){const hp=Math.max(3,Math.ceil(lead.max*.5));
    player.mobs.push({id:newId(),n:lead.n,k:lead.k,a:lead.a,pack:false,hp,max:hp,room:null,q:0});t+=" It sneezes and splits in two. Oops.";bump("splits");}
  if(!K.noNip&&Math.random()<POKE_NIP&&player.hp>1){player.hp-=1;t+=" It nips your finger: −1 HP.";}
  return {t};}
function pokeMob(){
  const ms=player.mobs||[];if(!ms.length)return;const lead=ms[0],k=mobKind(lead);
  if(!clip(MOB_POKE_SND[k]||"mob-"+k,.85))SFX.play(k==="ghost"?"wail":"hurt");
  bump("pokes");bump("poke_"+k);const res=pokeHit(lead);persist();
  if(res.gone){render();toast(res.t,"bad");checkAch();return;}
  ui.pokeNote=res.t;
  if(Math.random()<.3)setTimeout(()=>say("poke",{}),1400); // the announcer has opinions
  checkAch(); // plays once the close-up is closed
  const a=document.querySelector(".mobalert");if(a){a.classList.remove("poked");void a.offsetWidth;a.classList.add("poked");}
  setTimeout(()=>{render();zoomMob();},calmMotion()?0:380);
}
function zoomMob(){
  const pn=ui.pokeNote;ui.pokeNote=null;const ms=player.mobs||[];if(!ms.length)return;const lead=ms[0],k=mobKind(lead),K=MOB_KINDS[k],floor=floorOf(),sc=mobScale();
  const shield=petFx(player).ability==="gargoyle",nip=shield?0:mobNip(lead,floor),bite=MOB_BITE?mobBite(player,floor):0;
  const hits=Math.max(1,Math.ceil(lead.hp/Math.max(1,sc.hit))),bx=Math.round(sc.xp*(lead.pack?.3:.15)*(grinding()?GRIND_XP:1)*(K.xpMul||1));
  const kills=C(player,"mk_"+k),canDrink=player.potions>0&&player.hp<maxHp(player);
  zoomCard({kind:"mob",title:`${lead.a} ${lead.n}`,art:mobScene(lead),
    sub:`${esc(K.n)} · ${lead.pack?"Mob pack":"Mob"} · Floor ${floor}${lead.room!=null?` · from room ${lead.room+1}`:" · wandered in"}`,
    tiles:[["HP",K.hide?"???":`${lead.hp} / ${lead.max}`],["Quests to kill",K.noPhys?"Spells only":K.hide?"???":`about ${hits}`],[K.steal?"Steals":"Nips you",K.noNip?"Never":K.steal?`${nip} gold / quest`:`${nip} HP / quest`],K.fade?["Fades at","6 a.m."]:K.flee?["Runs after",`${K.flee} quest${K.flee>1?"s":""}${lead.q?` (${lead.q} so far)`:""}`]:["Overnight bite",bite?`${bite} HP`:"–"],
      ["Bounty",`~${bx} XP + ${lead.pack?"10–20":"3–8"}g${lead.stolen?` + your ${lead.stolen}g`:""}`],["Your HP",`${Math.round(player.hp)} / ${maxHp(player)}`],["You've beaten",`${kills} ${esc(K.n.toLowerCase())}`],["Loot",K.box?"Bronze Box":lead.pack?"25% Bronze Box":"Scrap, maybe"]],
    body:`${pn?`<div class="poke-res">👉 ${esc(pn)}</div>`:""}<div class="bubble mobbub">“${esc(spick(Math.random,MOB_TAUNTS[k]))}”</div>${zbar(K.hide?1:lead.hp/lead.max,"rvbar")}
      ${ms.length>1?`<div class="label">Behind it</div><div class="muted" style="font-size:14px">${ms.slice(1).map(m=>`${esc(m.n)} (${mobHpTxt(m)})`).join(" · ")}</div>`:""}
      <div class="muted" style="font-size:14px">${esc(K.line)} ${K.noPhys?"Cast Firebolt or Chain Lightning and pick it as the target.":"Your next quest hits it first, and mob damage never comes out of your boss fight."}${shield&&!K.noNip?" Your gargoyle blocks its nips.":""}</div>`,
    acts:canDrink?[{label:`Drink a potion (+${POTION.heal} HP)`,gold:true,fn:drink}]:[]});
}
/* A big, hard-to-miss encounter card above the quest board while anything is chasing you. */
function renderMobAlert(){
  const el=$("mobAlert");if(!el)return;const ms=playerExists&&player.mobs||[];
  if(!ms.length){if(el.innerHTML)el.innerHTML="";el.hidden=true;return;}
  const lead=ms[0],k=mobKind(lead),floor=floorOf();
  const nip=ms.filter(mb=>!mobFam(mobKind(mb)).steal).reduce((a,mb)=>a+mobNip(mb,floor),0),steal=ms.filter(mb=>mobFam(mobKind(mb)).steal).reduce((a,mb)=>a+mobNip(mb,floor),0),bite=MOB_BITE?mobBite(player,floor):0,LK=mobFam(k);
  const key=JSON.stringify(ms.map(m=>[m.id,m.hp]))+bite;if(el.dataset.k===key&&!el.hidden)return;el.dataset.k=key;el.hidden=false;
  el.onclick=pokeMob;el.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pokeMob();}};
  el.innerHTML=`<div class="mobalert k-${k}${lead.pack?" pack":""} zoomable" style="border-color:${LK.col[3]}" role="button" tabindex="0" aria-label="${esc(lead.n)}: tap to poke it and see its stats">
    ${mobScene(lead)}
    <div class="ma-body"><div class="ma-k" style="color:${LK.col[3]}">⚠ ${lead.pack?"Mob pack":"Mob"} encounter · ${esc(LK.n)}</div>
      <div class="ma-n"><b>${esc(lead.a)} ${esc(lead.n)}</b> is on your heels${ms.length>1?` <span class="muted">(+${ms.length-1} more behind it)</span>`:""}</div>
      <div class="mobhp"><div class="bar"><b style="width:${mobHpPct(lead)}%"></b></div><span class="num">${mobHpTxt(lead)} HP</span></div>
      <div class="ma-tip">${esc(LK.line)} Tap to poke it.${LK.noPhys?"":` Your next quest hits ${ms.length>1?"them":"it"} first.`}${nip||steal?` Until ${ms.length>1?"they're":"it's"} gone: ${[nip?`${petFx(player).ability==="gargoyle"?0:nip} HP`:"",steal?`${steal} gold`:""].filter(Boolean).join(" and ")} per quest`:""}${bite?`, and ${bite} HP overnight`:""}.</div></div></div>`;
}
