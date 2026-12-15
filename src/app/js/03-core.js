/* ---------- Announcer ---------- */
const QUIPS = {
  celestial:["It came from the sky. It went straight into your backpack. The universe is very generous and slightly confused.","The producers did not plan for this. The producers are hiding under the desk.","Chat has stopped typing. Chat is just staring."],
  complete:["{name} finishes a quest. The crowd briefly looks up from their phones.","Another one down. Don't let it go to your head. There isn't much room up there.",
    "Quest complete. Our sponsors have been notified and are mildly surprised.","Look at that: productivity. In this economy.",
    "{name} did the thing. Somebody check whether they're feeling okay.","One more off the board. Only {open} left between you and the sweet release of an empty list."],
  late:["{name} finally finishes an overdue quest. Late, sweaty and technically a win.","Overdue, but done. The audience gives it a slow clap. A very slow clap."],
  add:["New quest added. Writing things down: the most fun part of not doing them.","Another quest on the pile. Bold of you to assume you'll get to it.",
    "Quest added. The dungeon has made a note. The dungeon remembers everything."],
  abandon:["Bold. Cowardly, but bold.","{name} gives up on a quest. The audience respects honesty. They're still booing."],
  level:["Level {L}! The audience is shocked. Frankly, so are we.","{name} hits Level {L}. Somebody get this crawler a participation trophy."],
  boss:["{boss} is down! The crowd goes wild. Some of them had money on the other guy.","{boss} has been defeated. Producers are pretending they always believed in you."],
  escaped:["The stairwell closed and {boss} walks away untouched. {name} was nowhere near the stairs."],
  theme:["Welcome to Floor {floor}: {theme}. Management apologizes for nothing.","Floor {floor} is {theme} this week. The producers insist it's for your growth.","{theme}, Floor {floor}. Please keep your hands, feet and dignity inside the dungeon."],
  shelter:["{name} is sheltering in the safe room today. No cameras allowed. The producers are furious.","No cameras in the safe room, and {name} knows it. Ratings are in free fall.","{name} has gone into hiding. Chat is speculating wildly."],
  chosen:["Ladies and gentlemen, {name} is now a {race} {cls}. The betting markets are in chaos.","{name} has chosen: {race}, {cls}. Somewhere, a focus group is screaming.","A {race} {cls}. Bold. Questionable. Extremely watchable."],
  reroll:["{name} rerolls. Nobody liked those options anyway.","A reroll! The producers love indecision. It's cheap content."],
  rankup:["{name} climbs to #{rank}. {rival} just felt a chill and doesn't know why.","New rank for {name}: #{rank}. The producers pretend they saw it coming.","#{rank}! {name} is moving up. {rival} has asked to speak to a manager."],
  signed:["{name} signs with {brand}. Integrity: sold. Price: one box.","{brand} welcomes {name} to the family. The family has a very strict contract.","Brought to you by {brand}, as of about four seconds ago."],
  declined:["{name} turns down {brand}. Bold. Broke, but bold.","{brand} has been rejected. They're taking it about as well as you'd expect.","No deal for {brand}. {name} remains independent and slightly poorer."],
  teaser:["{boss} has been watching the footage. Taking notes.","Coming up: {boss}. The producers say it's personal.","{boss} is next. Bring snacks. Bring a helmet."],
  pet:["{pet} joins the show. The audience immediately likes it more than you.","Say hello to {pet}. Ratings just went up, and it wasn't because of you."],
  hatch:["{pet} has hatched! Chat is already arguing about its name. You've been overruled.","It's alive! {pet} enters the dungeon and immediately bites a producer."],
  next:["Next up: {boss}, the {tier}. They've heard about you.","{boss} steps out of the shadows. {tier}. The crowd leans in.","Here comes {boss}, the {tier}. Try not to embarrass us."],
  knocked:["{name} has been knocked out by their own to-do list. A first for the show. Well, not a first."],
  dupeask:["A duplicate! Cash it in for {gold} gold, or hoard it like a dragon? Your call, crawler.","You already own that one. Sell it for {gold} gold, or keep a spare for the Crafting Studio?",
    "Déjà vu! The audience wants to know: sell for {gold} gold, or keep it?","Two of the same. Pawn it for {gold} gold, or tuck it in the backpack just in case?"],
  dupe:["A duplicate! The audience boos. Here's {gold} gold to stop the crying.","You already own that. The crowd laughs. Have {gold} gold for your trouble."],
  legendary:["LEGENDARY! Chat is losing its mind. Somebody fetch the confetti cannon."],
  gold:["It's gold. Not a sword, not a crown. Just money. Thrilling.","Coins. Shiny, spendable, deeply anticlimactic."],
  potion:["A healing potion. Practical. Boring. Very you."],
  cons:["A consumable. Use it wisely. You won't, but the thought is nice.","Single use. Like most of your good intentions."],
  focus:["{name} drinks a Potion of Focus. Eyes wide. Jaw clenched. Next quest is getting destroyed.","Focus potion down. The next quest has no idea what's coming."],
  scroll:["{name} reads a Scroll of Extension. Procrastination, but make it magic.","A Scroll of Extension. The deadline blinks and quietly moves back."],
  smoke:["Smoke bomb! {name} vanishes. The chore will be back. Chores always come back.","{name} throws a smoke bomb and skips a chore. The crowd boos. The crowd also respects it."],
  god:["{name} has pledged themselves to {god}. The sponsor's stock is up two percent.","{god} has a new worshipper: {name}. Terms and conditions were not read.","Breaking: {name} kneels before {god}. Somewhere, a marketing team high-fives."],
  stairwell:["Final day on Floor {floor}. The stairwell closes tonight. {boss} is still standing.","Tick tock. The Floor {floor} stairwell shuts tonight and {boss} knows it."],
  item:["New gear! Try not to trip over it.","Fresh loot. The fashion critics in chat have opinions."],
  // Welcomes always address you as "crawler", never by name
  welcome:["Welcome back, crawler. The quests didn't do themselves. We checked.",
    "Oh, you're back, crawler. The audience had started a betting pool.",
    "And we're live! Welcome back, crawler. Try to look busy.",
    "Welcome back, crawler. Your quests missed you. Not in a nice way.",
    "Welcome back, crawler. Please keep your hands, feet and excuses inside the dungeon at all times.",
    "Welcome back, crawler. The dungeon has been rearranged in your absence. Not really. We just like watching you check.",
    "Look who crawled back. Welcome, crawler. The cameras never stopped rolling.",
    "Welcome back, crawler. The mobs have been practicing. You should too.",
    "Welcome back, crawler. Your rivals were hoping you'd stay gone.",
    "Welcome back, crawler. Hydrate, stretch, and try not to die on camera. Dying off camera is worse for ratings.",
    "Welcome back, crawler. Your loot is exactly where you left it. Probably. Somebody did ask about it.",
    "Welcome back, crawler. The stairwell clock didn't stop while you were gone. It never does.",
    "There you are, crawler. The audience was about to switch to the cooking channel.",
    "Welcome back, crawler. We saved your seat. It's a rock. It's a nice rock.",
    "Welcome back, crawler. Remember: every quest you finish is one the dungeon can't use against you.",
    "Welcome back, crawler. The sponsors are watching. Smile. No, not like that.",
    "Welcome back, crawler. Your pet has been staring at the door the whole time. It's fine. It's totally fine.",
    "Welcome back, crawler. Today's forecast: quests, with a chance of glory and a strong chance of paperwork.",
    "Welcome back, crawler. Chat is already typing. Brace yourself.",
    "Welcome back, crawler. Let's make this one count. Or at least make it entertaining."],
  idle:["It's {time} and you've finished nothing today. Bold strategy. Let's see if it pays off."],
  poke:["Our crawler is poking the mob. Not attacking it. Poking it.","Breaking news: crawler pokes monster. Monster unimpressed.","The mob would like everyone to know it did not consent to the poke.","Poking a monster. Bold strategy. Medically inadvisable.","Fun fact: the mob is now angrier. Thanks for that.","Our analysts confirm: that was a poke. A weak one."],
  reward:["{name} cashes in for a real-world prize. Treat yourself. Allegedly, you earned it."]};
const SPONSORS = ["This floor is brought to you by Cold Coffee. It was hot when you started that task.",
  "Sponsored by The Couch. It's not going anywhere, and neither are you.",
  "Brought to you by Snooze Button Deluxe: nine more minutes of regret.",
  "Today's episode is sponsored by Tabs You'll Read Later. You won't.",
  "Sponsored by the Junk Drawer. Everything you need, somewhere."];

/* ---------- Dates ---------- */
const pad=n=>String(n).padStart(2,"0");
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
/* The crawl's day ends at 3 a.m., not midnight: a quest finished at 1 a.m. counts for the day before (due dates, streaks,
   overdue damage, routines, habits, daily limits, the weekly floor). Must match DAY_END_H in tools/push/send.mjs. */
const DAY_END_H=3,DAY_END_TXT="3 a.m.";
const dayOf=ms=>iso(new Date(ms-DAY_END_H*36e5));       // the crawl day a moment belongs to
const dayStartMs=d=>new Date(d+"T00:00:00").getTime()+DAY_END_H*36e5; // when crawl day d begins
const today=()=>dayOf(Date.now());
function addDays(s,n){const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return iso(d);}
const daysBetween=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
function fmtDue(s){const d=new Date(s+"T12:00:00");return d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});}

/* ---------- Repeating quests ---------- */
const DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const dow=s=>new Date(s+"T12:00:00").getDay();
function recMatch(rec,s){
  if(rec.type==="daily")return true;
  if(rec.type==="days")return rec.days.includes(dow(s));
  if(rec.type==="every"){const d=daysBetween(rec.anchor,s);return d>=0&&d%rec.n===0;}
  // v3.31.0: every few weeks on chosen days, a weekday of the month (1st–4th or last), or a date each month
  if(rec.type==="weeks"){if(!rec.days.includes(dow(s)))return false;const w=Math.floor(daysBetween(sunOf(rec.anchor),sunOf(s))/7);return w>=0&&w%rec.n===0;}
  if(rec.type==="mnth"){if(dow(s)!==rec.dow)return false;const dm=+s.slice(8,10);return rec.nth>0?Math.ceil(dm/7)===rec.nth:dm+7>monthLen(s);}
  if(rec.type==="mday"){const dm=+s.slice(8,10);return dm===Math.min(rec.day,monthLen(s));}
  return false;
}
const sunOf=s=>addDays(s,-dow(s));
const monthLen=s=>{const y=+s.slice(0,4),m=+s.slice(5,7);return new Date(y,m,0).getDate();};
const ORD=["","1st","2nd","3rd","4th"];
function recNextAfter(rec,s){for(let i=1;i<=400;i++){const d=addDays(s,i);if(recMatch(rec,d))return d;}return addDays(s,1);}
const recFirstOnOrAfter=(rec,s)=>recMatch(rec,s)?s:recNextAfter(rec,s);
/* A repeating quest opens on its scheduled day and stays open (then overdue) until it's done. */
function opensOn(t){return t.snoozed&&t.snoozed>today()?t.snoozed:t.rec&&t.due?t.due:null;}
function isResting(t){if(t.done)return false;if(t.snoozed&&t.snoozed>today())return true;if(!t.rec)return false;const o=opensOn(t);return !!o&&o>today();}
function recLabel(rec){
  if(!rec)return "";
  if(rec.type==="daily")return "Every day";
  if(rec.type==="every")return rec.n===7?"Every week":`Every ${rec.n} days`;
  if(rec.type==="weeks")return `Every ${rec.n===2?"other":rec.n} week${rec.n===2?"":"s"} on ${[...rec.days].sort().map(i=>DOW[i]).join(", ")}`;
  if(rec.type==="mnth")return `${rec.nth>0?ORD[rec.nth]:"Last"} ${DOW[rec.dow]} of the month`;
  if(rec.type==="mday")return `Monthly on the ${rec.day}${[,"st","nd","rd"][rec.day%10]&&![11,12,13].includes(rec.day)?[,"st","nd","rd"][rec.day%10]:"th"}`;
  const d=[...rec.days].sort();
  if(d.length===7)return "Every day";
  if(d.join()==="1,2,3,4,5")return "Weekdays";
  if(d.join()==="0,6")return "Weekends";
  return d.map(i=>DOW[i]).join(", ");
}

/* ---------- Habits ----------
   A repeating quest can be marked as a habit you're building (t.habit = {since, slip, paid, at, hist}). Habits are
   always Trash mob size (their boss damage is a Trash mob's), but their XP and gold grow with the chain, and the first
   week pays at least double. They never go overdue and never hurt you: an occurrence that passes undone is a miss,
   rolled forward by habitTick. One miss is forgiven ("never miss twice"); a second miss in a row breaks the chain. The
   habit day ends at 4 am, so brushing your teeth at 12:30 still counts for the night before. Each habit has a creature
   that grows with the chain, milestone boxes at 3/7/14/30/66 days (paid once per habit), a 14-day dot strip on its card,
   an optional reminder time (sent by the push job), and a summary on your party card. */
const HABIT_MS=[[3,"bronze"],[7,"silver"],[14,"silver"],[30,"gold"],[66,"gold"]];
const HABIT_STAGES=[[0,"Egg"],[3,"Hatchling"],[7,"Youngling"],[14,"Grown"],[30,"Bonded"],[66,"Tamed"]];
const habitDay=()=>today(); // habits used to roll at 4 a.m.; now every day ends at DAY_END_H
const isLate=(t,td)=>!!(t&&!t.done&&t.due&&t.due<(td||today())&&!t.habit);
const habitStage=c=>{let i=0;HABIT_STAGES.forEach(([n],k)=>{if((c||0)>=n)i=k;});return i;};
function habitMul(t,chain){const c=chain==null?(t.chain||0):chain;let m=c>=30?4:c>=14?3:c>=7?2:c>=3?1.5:1;
  const h=t.habit;if(h&&h.since&&daysBetween(h.since,habitDay())<7)m=Math.max(m,2);return m;}
const habitNextMs=c=>{const m=HABIT_MS.find(([n])=>n>(c||0));return m?m:null;};
function newHabit(at){return {since:habitDay(),slip:false,paid:0,at:at||null,hist:{}};}
/* Roll missed habit occurrences forward. Runs on every redraw (cheap: only habits whose day has passed). */
function habitTick(){
  const hd=habitDay();const notes=[];let ch=false;
  tasks=tasks.map(t=>{
    if(!t.habit||t.done||!t.rec||!t.due||t.due>=hd)return t;
    const h=Object.assign({},t.habit,{hist:Object.assign({},t.habit.hist||{})});let d=t.due,chain=t.chain||0,broke=false,slipped=false,n=0;
    while(d<hd&&n++<400){if(h.slip){h.hist[d]="m";if(chain>0)broke=true;chain=0;h.slip=false;}else{h.hist[d]="s";h.slip=true;slipped=true;}d=recNextAfter(t.rec,d);}
    for(const k of Object.keys(h.hist))if(k<addDays(hd,-35))delete h.hist[k];
    const nt=Object.assign({},t,{due:d,chain,habit:h});store.saveTask(nt).catch(writeFailed);ch=true;
    const cr=HABIT_STAGES[habitStage(t.chain)][1];
    notes.push(broke?`${t.title}: two misses in a row, so the chain broke${(t.chain||0)>=3?` and your ${cr.toLowerCase()} curled back into its egg`:""}. Start it again today.`
      :slipped?`${t.title}: one slip. Don't let it be two.`:"");
    return nt;});
  if(ch){const m=notes.filter(Boolean);if(m.length)setTimeout(()=>toast(m.join(" ")),1500);}
  return ch;
}
/* The habit's creature: an egg that hatches and grows with the chain. Colour from the habit's stat. */
function habitCritter(stage,stat,size){
  const col={STR:"#e8583c",INT:"#4aa3ff",CON:"#5fd068",DEX:"#ffb03a",CHA:"#d36bff"}[stat]||"#5fd068",K="#14101c",z=size||40;
  const eye=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${K}" stroke-width="1.2"/><circle cx="${x+.4}" cy="${y+.5}" r="${r*.5}" fill="${K}"/><circle cx="${x+r*.35}" cy="${y-r*.35}" r="${r*.22}" fill="#fff"/>`;
  let b="";
  if(stage===0)b=`<ellipse cx="20" cy="36" rx="11" ry="2.4" fill="#000" opacity=".35"/><path d="M20 5 C30 5 33 18 33 24 C33 32 27 36 20 36 C13 36 7 32 7 24 C7 18 10 5 20 5 Z" fill="#f3ead6" stroke="${K}" stroke-width="2"/>
    <circle cx="14" cy="18" r="2.4" fill="${col}"/><circle cx="24" cy="13" r="1.8" fill="${col}"/><circle cx="25" cy="25" r="2.8" fill="${col}"/><circle cx="15" cy="29" r="1.6" fill="${col}"/><path d="M26 9 Q29 13 29 17" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7"/>`;
  else{const s=[0,.72,.8,.88,.95,1][stage],ears=stage>=2,horn=stage>=3&&stage<5;
    b=`<ellipse cx="20" cy="36" rx="${12*s+2}" ry="2.4" fill="#000" opacity=".35"/><g transform="translate(20 36) scale(${s}) translate(-20 -36)">`
      +(ears?`<path d="M9 14 L6 3 L15 10 Z M31 14 L34 3 L25 10 Z" fill="${col}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`:"")
      +(horn?`<path d="M17 8 L20 1 L23 8 Z" fill="#d4ad55" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/>`:"")
      +`<path d="M20 7 C31 7 35 17 35 25 C35 33 29 36 20 36 C11 36 5 33 5 25 C5 17 9 7 20 7 Z" fill="${col}" stroke="${K}" stroke-width="2"/>
      <path d="M8 26 C9 32 14 35 20 35 C14 33 10 30 9 25 Z" fill="#000" opacity=".18"/><path d="M27 10 Q33 14 33 21" stroke="#fff" stroke-width="2" fill="none" opacity=".45"/>`
      +eye(14.5,21,3.6)+eye(25.5,21,3.6)+`<path d="M16.5 28 Q20 31 23.5 28" stroke="${K}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
      +(stage===1?`<path d="M5 30 L9 27 L12 31 L16 28 L20 31 L24 28 L28 31 L31 27 L35 30 L35 36 L5 36 Z" fill="#f3ead6" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/>`:"")
      +(stage>=4?`<path d="M31 6 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1 Z" fill="#fff6c8"/><path d="M6 9 l.7 1.6 1.6 .7 -1.6 .7 -.7 1.6 -.7 -1.6 -1.6 -.7 1.6 -.7 Z" fill="#fff6c8"/>`:"")
      +(stage>=5?`<path d="M12 6 L14 1 L17 4.5 L20 0 L23 4.5 L26 1 L28 6 Z" fill="#d4ad55" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/>`:"")+`</g>`;}
  return `<svg viewBox="0 0 40 40" width="${z}" height="${z}" aria-hidden="true" focusable="false">${b}</svg>`;
}
/* The habit block on a quest card: creature, chain and multiplier, next milestone, and the last 14 days as dots. */
function habitHTML(t){
  const h=t.habit,c=t.chain||0,st=habitStage(c),hd=habitDay(),m=habitMul(t,c+1),nx=habitNextMs(c),starter=h.since&&daysBetween(h.since,hd)<7;
  let dots="";for(let i=13;i>=0;i--){const d=addDays(hd,-i),v=(h.hist||{})[d],sch=recMatch(t.rec,d)&&d>=(h.since||d);
    const cls=v==="d"?"d":v==="m"?"m":v==="s"?"s":d===hd&&sch?(t.due>hd?"d":"p"):sch&&d>=(h.since||d)?"o":"x";
    dots+=`<i class="hd-${cls}" title="${fmtDue(d)}${v==="d"?": done":v==="m"?": missed":v==="s"?": slipped (forgiven)":d===hd&&sch?(t.due>hd?": done":": still to do"):""}"></i>`;}
  return `<div class="habit"><span class="habit-cr" title="${HABIT_STAGES[st][1]}">${habitCritter(st,t.stat,46)}</span><div class="habit-info">
    <div class="habit-top"><b>Habit</b> · ${c?`${c}-day chain`:"New"} · <span class="habit-mul">×${m} XP${starter&&m===2&&c<7?" (first week)":""}</span>${h.slip?` · <span class="habit-slip">one slip, don't let it be two</span>`:""}</div>
    <div class="habit-dots" aria-label="Last 14 days">${dots}</div>
    <div class="habit-next muted">${HABIT_STAGES[st][1]}${nx?` · ${nx[0]-c} more for a ${BOXES[nx[1]].n}`:" · fully tamed"}${h.at?` · reminder ${fmtClock(h.at)}`:""}</div></div></div>`;
}
const fmtClock=hm=>{const [h,m]=String(hm||"").split(":").map(Number);if(isNaN(h))return "";const d=new Date();d.setHours(h,m||0,0,0);return d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});};

/* ---------- State ---------- */
/* New crawlers get a number, like the show's intake desk hands out: "Crawler #48,213". Picked once per page load,
   so the number sticks the moment the save is first written. */
const NEW_CRAWLER="Crawler #"+(1+Math.floor(Math.random()*100000)).toLocaleString("en-US");
const isDefaultName=n=>!n||n==="Crawler"||/^Crawler #[\d,]+$/.test(n);
function defaultPlayer(){return {name:NEW_CRAWLER,pets:{},pet:null,eggs:[],boxes:[],ach:{},viewers:0,doneCount:0,onTargetCount:0,opened:0,xp:0,gold:0,hp:BASE_HP,streak:0,lastDoneDate:null,lastTick:today(),owned:[],potions:0,stats:{STR:0,INT:0,CON:0,DEX:0,CHA:0},events:[],rewards:[],samples:[],boss:null,bossCount:0,weekHist:[]};}
function normPlayer(d){const p=Object.assign(defaultPlayer(),d||{});if(p.show&&p.show.pledge&&p.show.pledge.box==="celestial")p.show.pledge.box="gold";if(!p.name||p.name==="Crawler")p.name=NEW_CRAWLER;p.stats=Object.assign({STR:0,INT:0,CON:0,DEX:0,CHA:0},p.stats||{});if(p.stats.WIS){p.stats.CON+=p.stats.WIS;}delete p.stats.WIS;p.owned=Array.isArray(p.owned)?p.owned:[];p.events=Array.isArray(p.events)?p.events:[];p.rewards=Array.isArray(p.rewards)?p.rewards:[];p.samples=Array.isArray(p.samples)?p.samples:[];p.weekHist=Array.isArray(p.weekHist)?p.weekHist:[];p.boxes=Array.isArray(p.boxes)?p.boxes:[];p.ach=p.ach&&typeof p.ach==="object"?p.ach:{};p.pets=p.pets&&typeof p.pets==="object"?p.pets:{};p.eggs=Array.isArray(p.eggs)?p.eggs:[];if(p.pet&&!p.pets[p.pet])p.pet=null;if(p.spare!=null&&(typeof p.spare!=="object"||Array.isArray(p.spare))){p.spare={};p.spareFix=1;}return p;}
let player=defaultPlayer(), playerExists=false, tasks=[], loadedP=false, loadedT=false, ticked=false;
let store=null; // backend
let ui={claiming:null, confirmDel:null, editingName:false, editing:null, addStep:null, menu:null, news:[]};
/* Per-device layout choices (boss panel open, more options open, last attribute). Not game data, so browser storage is fine. */
const PREF_KEY="crawl.ui";
const prefs=(()=>{try{return JSON.parse(localStorage.getItem(PREF_KEY)||"{}")||{};}catch(e){return {};}})();
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){}}
/* v3.28.0: "One beat" (quiet) is the new default after a quest. Anyone still on the old default moves to it once;
   a deliberate "Every quest" or "Quick" choice stays. */
if(!prefs.showV){prefs.showV=1;if(!prefs.showMode||prefs.showMode==="big")prefs.showMode="quiet";savePrefs();}
const showMode=()=>prefs.showMode||"quiet",quietShow=()=>showMode()==="quiet";
/* Table effects (v3.30.0): "auto" (default) watches the first seconds of frames and goes lite if this device struggles;
   "full" and "lite" are fixed choices from Settings. */
/* Light parchment (v3.31.0): a Settings choice; dark stays the default. Set on <html> as data-mode so it doesn't
   collide with the floor themes' data-theme. The floor palettes are skipped while it's on (see renderTheme). */
function modeApply(){const l=prefs.mode==="light",r=document.documentElement;if(l)r.dataset.mode="light";else delete r.dataset.mode;
  const mt=document.querySelector('meta[name="theme-color"]');if(mt&&l)mt.setAttribute("content","#efe4cc");}
modeApply();
function fxApply(){const m=prefs.fx||"auto";document.body.classList.toggle("lite",m==="lite"||(m==="auto"&&prefs.fxAuto==="lite"));}
function fxProbe(){if((prefs.fx||"auto")!=="auto"||prefs.fxAuto)return;
  const weak=(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2);
  if(weak){prefs.fxAuto="lite";savePrefs();fxApply();return;}
  let n=0,slow=0,last=0;const f=t=>{if(last){const dt=t-last;if(dt>34)slow++;n++;}last=t;if(n<150)requestAnimationFrame(f);else if(document.visibilityState==="visible"){prefs.fxAuto=slow>40?"lite":"full";savePrefs();fxApply();}};
  setTimeout(()=>requestAnimationFrame(f),4000);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{fxApply();fxProbe();});else setTimeout(()=>{fxApply();fxProbe();},0);
/* Receipts (one beat): a finished quest's card stays where it was for a few seconds, turned over to show what it
   earned and everything it set off, with Undo on it. m: quest id → receipt; cap: the quest whose popups are being
   caught; undo: {id,fn} for the newest one (older receipts lose Undo, as the old undo bar did). */
var RCPT={m:{},cap:null,undo:null},RCPT_MS=14000;

/* ---------- Backends ---------- */
function makeQueue(){const chains={};return (key,fn)=>{const prev=chains[key]||Promise.resolve();const next=prev.catch(()=>{}).then(fn);chains[key]=next;return next;};}

async function remoteStore(db,uid){
  const q=makeQueue();
  const pRef=db.doc("data/users/"+uid+"/player");
  const tCol=pRef.collection("tasks");
  // Snapshots arrive deep-frozen; work on a plain copy so the game can update it.
  const thaw=o=>o==null?o:JSON.parse(JSON.stringify(o));
  // Every save stamps a revision one higher than any this device has seen. A snapshot carrying an older
  // revision is a late echo of an earlier save (or a stale device); applying it would roll back newer
  // changes (loot just opened, gear just equipped) and the next save would write that rollback for good.
  let localRev=0,localTok=null; // localTok: the fingerprint of the newest save we know the server holds (v3.27.0)
  /* Stale-device guard: a device can open on its offline copy from days ago. Until the server's copy has arrived
     (or we're genuinely offline, or the server is unreachable for 20s), saves are held back, so an old copy can
     never be written over newer progress from another device. */
  let fresh=false;const t0=Date.now();
  /* Server-side guard (firestore.rules): every player save names the revision it was built on (_base), and the
     server rejects it unless that is still the current revision. So a device that wakes up holding an old copy
     can't write over newer progress, however it got stale. When a save is rejected we stop saving and wait for
     the server's real copy (no pending writes, not from cache), adopt it, and carry on from there. */
  let resync=false,resyncTimer=null,clean=null,warned=0;
  const adopt=(d,exists)=>{resync=false;clearTimeout(resyncTimer);localRev=d&&d._rev||0;localTok=d&&d._tok||null;
    player=normPlayer(d);playerExists=exists;loadedP=true;afterLoad();setSync("ok","Synced to your account");
    if(Date.now()-warned<8000)return;warned=Date.now();
    toast("Another device had newer progress, so this one loaded it. Your last change here didn't save. Please do it again.","bad");};
  onStaleSave=()=>{if(resync)return;
    // the server's copy may already be here (the rejection can arrive after it): use it straight away
    if(clean){adopt(thaw(clean.d),clean.exists);return;}
    resync=true;setSync("local","Loading your latest save…");
    // if the server copy somehow never arrives, a reload re-runs the startup guard
    resyncTimer=setTimeout(()=>{if(resync)location.reload();},10000);};
  const canSave=()=>!resync&&(fresh||!navigator.onLine||Date.now()-t0>20000);
  /* "Loading your latest save…" shows while saves are held. A held save isn't thrown away: once the server's copy
     is confirmed (or the 20 s wait runs out) it's written, as long as no newer progress arrived in the meantime.
     (Before, a change made in the first seconds after opening, like tapping Help for a crewmate, was silently
     dropped, and the red label stayed up until the next save.) */
  let held=false,heldRev=0;
  const unhold=()=>{if(!held)return;held=false;
    if(navigator.onLine)setSync("ok","Synced to your account");
    if(localRev===heldRev&&playerExists)api.savePlayer(player).catch(writeFailed);
    else if(Date.now()-warned>8000){warned=Date.now();toast("Another device had newer progress, so this one loaded it. Your last change here didn't save. Please do it again.","bad");}};
  setTimeout(()=>{if(held&&!resync)unhold();},20500);
  // includeMetadataChanges: without it, a cached copy that matches the server never gets a second, confirmed
  // snapshot, so the device would never learn it's up to date.
  pRef.onSnapshot({includeMetadataChanges:true},s=>{
    const d=s.exists?thaw(s.data()):null,rev=d&&d._rev||0;
    // the latest snapshot that is the server's own copy (nothing of ours pending on top of it)
    clean=s.metadata&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites?{d,exists:s.exists}:null;
    if(resync){if(clean)adopt(d,s.exists);return;}
    const confirmed=!(s.metadata&&s.metadata.fromCache);
    // our own save coming back (or the server confirming it): same revision we already hold, so keep the live copy
    if(loadedP&&rev===localRev&&playerExists===s.exists){if(confirmed&&!fresh){fresh=true;unhold();}return;}
    if(loadedP&&rev<localRev){if(confirmed&&!fresh){fresh=true;unhold();}return;}
    if(rev>localRev){localRev=rev;localTok=d&&d._tok||null;}
    player=normPlayer(d);playerExists=s.exists;loadedP=true;
    if(confirmed&&!fresh){fresh=true;unhold();}
    afterLoad();},e=>onDbError(e));
  // Same guard per quest: keep our newer local copy over a late echo, and don't resurrect quests we just deleted.
  const tRev={},gone=new Set();
  tCol.onSnapshot(s=>{
    const mine=new Map(tasks.map(t=>[t.id,t]));
    tasks=s.docs.filter(d=>!gone.has(d.id)).map(d=>{const t=Object.assign(thaw(d.data()),{id:d.id});t.stat=fixStat(t.stat);
      const loc=mine.get(d.id);return loc&&(t._rev||0)<(tRev[d.id]||0)?loc:t;});
    for(const [id,t] of mine)if((tRev[id]||0)>0&&!gone.has(id)&&!tasks.some(x=>x.id===id))tasks.push(t);
    loadedT=true;afterLoad();},e=>onDbError(e));
  const api={
    kind:"remote",
    isFresh:()=>fresh&&!resync,
    savePlayer:p=>{if(!canSave()){if(!held)heldRev=localRev;held=true;setSync("local","Loading your latest save…");return Promise.resolve();}
      if(held){held=false;if(navigator.onLine)setSync("ok","Synced to your account");} // this save carries the held change
      const base=Math.max(localRev,p._rev||0);localRev=base+1;p._rev=localRev;
      // Each save also carries a random fingerprint and the one it was built on: revision numbers alone can collide
      // (two devices can both write "save 11"), fingerprints can't. firestore.rules checks bt against the server's _tok.
      const bt=localTok;localTok=Math.random().toString(36).slice(2,10)+Date.now().toString(36);p._tok=localTok;
      const body=JSON.parse(JSON.stringify(p));body._base=base;body._bt=bt;
      return q("player",()=>pRef.set(body)).then(()=>{playerExists=true;});},
    saveTask:t=>{tRev[t.id]=Math.max(tRev[t.id]||0,t._rev||0)+1;t._rev=tRev[t.id];gone.delete(t.id);const {id,...body}=JSON.parse(JSON.stringify(t));return q("t:"+id,()=>tCol.doc(id).set(body));},
    deleteTask:id=>{gone.add(id);return q("t:"+id,()=>tCol.doc(id).delete());},
    // Restore points in the account (data/users/<uid>/player/backups/<id>); needs the backups rule in firestore.rules.
    backups:pRef.collection?{
      put:(id,d)=>pRef.collection("backups").doc(id).trySet(d),
      list:()=>pRef.collection("backups").list().then(ds=>ds.map(x=>Object.assign({id:x.id},x.data()))),
      del:id=>pRef.collection("backups").doc(id).tryDelete()}:null
  };
  RP.uid=uid;
  return api;
}
function localStore(){
  const KEY="crawl.v1";let mem=null;
  try{mem=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){}
  if(mem){player=normPlayer(mem.player);playerExists=!!mem.player;tasks=Array.isArray(mem.tasks)?mem.tasks.map(t=>Object.assign(t,{stat:fixStat(t.stat)})):[];}
  loadedP=loadedT=true;
  const writeLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify({player,tasks}));}catch(e){}return Promise.resolve();};
  setTimeout(afterLoad,0);
  return {kind:"local",savePlayer:()=>{playerExists=true;return writeLocal();},saveTask:()=>writeLocal(),deleteTask:()=>writeLocal()};
}
function onDbError(e){
  const code=e&&e.code;
  if(code==="revoked"){setSync("","Saving is unavailable right now");return;}
  toast("Couldn't reach your save ("+(code||"error")+"). Reload to try again.","bad");
}
let onStaleSave=null;
/* Skip rewriting a panel whose content hasn't changed (v3.27.0). Inline SVGs get fresh internal ids on every draw
   (gradients, clip paths), so they're left out of the comparison; anything else that differs means a real change.
   Rewriting a panel throws its DOM away and forces the whole page to lay out again, 30-100 ms on a phone. */
const HTML_IDS=/ id="[^"]*"|url\(#[^)]*\)|href="#[^"]*"| style="--ph:[^"]*"| begin="-[^"]*"/g; // --ph / begin: animation phases taken from the clock
function sameHtml(el,h){const k=h.replace(HTML_IDS,"");if(el.__hk===k&&el.isConnected&&el.firstChild)return true;el.__hk=k;return false;}
/* setInterval that sleeps while the app is in the background (v3.27.0), so a 1-second tick doesn't wake the phone
   all night. onHide runs when it goes to sleep. */
/* Ambient animation sleep (see .anim-off / body.anim-idle in the CSS). */
(function animSleep(){
  let t=null;const wake=()=>{document.body&&document.body.classList.remove("anim-idle");clearTimeout(t);t=setTimeout(()=>document.body&&document.body.classList.add("anim-idle"),45000);};
  ["pointerdown","keydown","wheel","touchstart","scroll"].forEach(ev=>addEventListener(ev,wake,{passive:true,capture:true}));
  if(document.body)wake();else addEventListener("DOMContentLoaded",wake);
  if(typeof IntersectionObserver!=="function")return;
  const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle("anim-off",!e.isIntersecting)));
  const watch=()=>document.querySelectorAll("main section.panel,#bossPanel,.side section,.mappanel").forEach(el=>{if(!el.__io){el.__io=1;io.observe(el);}});
  addEventListener("load",()=>{watch();liveEvery(watch,5000);});
})();
function liveEvery(fn,ms,onHide){
  let id=null;const on=()=>{if(id==null&&document.visibilityState!=="hidden")id=setInterval(fn,ms);};
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){clearInterval(id);id=null;if(onHide)onHide();}else{on();try{fn();}catch(e){}}});
  on();
}
/* Save the player, showing the usual message if it fails (v3.27.0: replaces 121 copies of the same line). */
function persist(){return store.savePlayer(player).catch(writeFailed);}
function writeFailed(e,path){
  const code=e&&e.code;
  if(code==="permission-denied"&&path&&/\/player$/.test(path)&&onStaleSave){onStaleSave();return;}
  let msg="Couldn't save that change. Check your connection and try again.";
  if(code==="resource-exhausted")msg="The Crawl's free daily save allowance ran out. Changes may not save until it resets (3 a.m.).";
  if(code==="invalid-argument"||code==="quota_exceeded")msg="Your save is too big to store. Clear old entries from the Highlight reel.";
  if(code==="invalid_argument"||(code==="permission-denied"&&!(path&&/\/player$/.test(path))))msg="The Crawl wasn't allowed to save that. Try signing out and back in.";
  toast(msg,"bad");
}

/* ---------- Weekly boss ---------- */
const weekStart=s=>addDays(s,-((dow(s)+6)%7)); // Monday of that week
const BOSS_HEAL=3; // overdue quests heal the current boss by 3× the damage they deal you, per day
/* Each floor is a ladder of six bosses. Killing one spawns the next, and damage left over from a killing
   blow carries up. Health shares split the floor's budget, which scales to your recent weekly damage. */
const TIERS=[
  // Shares of the floor's HP budget: a steep climb, with the Floor boss nearly half the floor on its own.
  {k:"neighborhood",n:"Neighborhood boss",share:.04,min:20, box:"bronze"},
  {k:"borough",     n:"Borough boss",     share:.06,min:30, box:"bronze"},
  {k:"city",        n:"City boss",        share:.09,min:45, box:"silver"},
  {k:"province",    n:"Province boss",    share:.14,min:60, box:"silver"},
  {k:"country",     n:"Country boss",     share:.21,min:100,box:"gold"},
  {k:"floor",       n:"Floor boss",       share:.46,min:200,box:"legendary"}];
const KILL_VIEWERS=[3000,6000,12000,20000,32000,60000];
/* ---------- The hunt (floors from HUNT_FROM on) ----------
   Bosses hide in lairs along the floor map; the Floor boss guards the stairwell. Until you walk into the
   current boss's lair, every quest moves you a room deeper and its damage is stored as Charge. Entering the
   lair starts the fight and unleashes all the Charge at once. A boss you've found blocks the corridor until
   it falls. Damage is never wasted: overflow from a kill goes back into Charge for the next lair. */
const HUNT_FROM="2026-10-12";
const hunting=b=>!!(b&&b.hunt&&!b.engaged&&!b.defeated);           // no boss fight on right now
/* ---------- Lairs (hunt floors) ----------
   A floor holds 3–6 bosses in side rooms off the corridor (the Floor boss waits at the stairwell), placed loosely by
   size: small ones usually near the entrance, but anything can turn up anywhere, and the map never says how many.
   Walking past a lair's doorway finds it; you choose to fight now or mark it for later. Some floors have a boss that
   roams instead of keeping a lair, and it finds you. Bosses are optional: no penalty for leaving them. While you're not
   in a fight, quest damage is stored as Charge, and walking into a lair unleashes it. b.cur is the lair you're fighting;
   b.tier/name/maxHp/dealt/healed mirror it during the fight. */
const lairMode=b=>!!(b&&b.lairs);
const lairsLeft=b=>(b.lairs||[]).filter(l=>!l.dead);
function lairOf(b,t){const T=TIERS[t];return {t,n:bossNameFor(b.floor,t),hp:Math.max(T.min,Math.round(b.budget*T.share/10)*10),d:0,h:0};}
function makeLairs(b){
  const r=Math.random(),n=r<.2?3:r<.55?4:r<.85?5:6;
  const pool=[0,1,2,3,4];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  b.lairs=pool.slice(0,n-1).sort((a,c)=>a-c).map(t=>lairOf(b,t)).concat(lairOf(b,5));
  if(n>=4&&Math.random()<.34){const c=b.lairs.filter(l=>l.t<5);c[Math.floor(Math.random()*c.length)].roam=true;}
  b.cur=null;b.engaged=false;
}
function lairSave(b){if(lairMode(b)&&b.cur!=null){const L=b.lairs[b.cur];if(L){L.d=b.dealt;L.h=b.healed;}}}
function lairLoad(b,i){const L=b.lairs[i];b.cur=i;b.tier=L.t;b.name=L.n;b.maxHp=L.hp;b.dealt=L.d||0;b.healed=L.h||0;b.engaged=true;L.found=true;}
/* Start the fight with lair i: stored Charge hits at once. Returns the kills, if any. */
function engageLair(i){
  const b=player.boss;if(!lairMode(b)||b.defeated)return null;const L=b.lairs[i];if(!L||L.dead)return null;
  lairSave(b);lairLoad(b,i);const c=b.charge||0;b.charge=0;bump("ambushes");
  pushEvent(`Floor ${b.floor}: ${L.roam?`${L.n} found you`:`walked into ${L.n}'s lair`}${c?` and unleashed ${c} Charge`:""}`);
  return {charge:c,loot:c>0?applyDamage(c):null};
}
const bossLabel=(b,fallback)=>hunting(b)?(fallback||"an unseen boss"):b.name;
function ladderBudget(hist,wk){
  let tot;
  if(hist.length){const avg=hist.reduce((a,x)=>a+x,0)/hist.length;tot=avg*1.25;}
  else{const daysLeft=7-daysBetween(wk,today());tot=500*daysLeft/7;}
  return Math.max(300,Math.min(6000,tot));
}
function spawnTier(b,tier){
  const t=TIERS[tier];b.tier=tier;b.name=bossNameFor(b.floor,tier);
  b.maxHp=Math.max(t.min,Math.round(b.budget*t.share/10)*10);b.dealt=0;b.healed=0;
}
/* Make sure this week's floor exists, resolving last week's first. Returns true if anything changed. */
function ensureBoss(){
  const wk=weekStart(today());let changed=false;
  let b=player.boss;
  const legacy=b&&b.tier==null?b:null; // a single boss from before the ladder existed
  if(legacy){b=null;changed=true;}
  if(b&&b.week!==wk){
    if(!b.defeated){
      if(lairMode(b)){const left=lairsLeft(b),fl=left.find(l=>l.t===5)||left[0];pushEvent(`The Floor ${b.floor} stairwell closed with ${left.length} boss${left.length===1?"":"es"} still out there. No shame in it.`);bump("escapes");ui.pendingSay=["escaped",{boss:fl?fl.n:b.name}];}
      else{pushEvent(`The Floor ${b.floor} stairwell closed with ${b.name}, the ${TIERS[b.tier].n}, still standing.`,true);ui.pendingSay=["escaped",{boss:b.name}];}}
    player.weekHist=[b.total||0].concat(player.weekHist||[]).slice(0,4);
    {const rb=Object.assign({},player.rbase||{});rb[wk]=b.total||0;for(const k of Object.keys(rb))if(k<addDays(wk,-14))delete rb[k];player.rbase=rb;} // sizes the party raid boss
    if(!b.defeated){if(loadedT)makeFull(b,false);else ui.pendingFinale=b;}
    b=null;changed=true;
  }
  if(!b){
    const hist=player.weekHist||[];
    const floor=legacy&&legacy.week===wk&&legacy.floor?legacy.floor:(player.bossCount||0)+1;
    b={week:wk,floor,startedAt:Date.now(),viewers0:player.viewers||0,budget:ladderBudget(hist,wk),total:legacy&&legacy.week===wk?legacy.dealt||0:0,kills:[],defeated:false,firstWeek:!hist.length};
    if(wk>=HUNT_FROM){b.hunt=true;b.charge=0;b.engaged=false;}
    if(!player.created)player.created=Date.now();
    b.theme=legacy&&legacy.theme?legacy.theme:themeFor(floor);
    spawnTier(b,0);if(b.hunt)makeLairs(b);player.boss=b;player.bossCount=floor;changed=true;
    if(!b.hunt&&playerExists)setTimeout(bossAppear,1200); // a new floor's first boss steps out (hunt floors hide theirs on the map)
  }
  return changed;
}
/* Escape penalty: if the stairwell closes with bosses still standing, you pay for it. 5% of your gold per
   boss left (up to 30%), 10% of your viewers, and the next floor starts with Stragglers: −10% XP on its
   first two days. Your very first floor is exempt. (Since lairs, a closing stairwell costs nothing; the old penalty
   function was removed in v3.27.0. escapeCost is still used to describe what's left standing.) */
function escapeCost(b){const left=TIERS.length-b.tier;return {left,goldPct:Math.min(.30,.05*left),viewPct:.10};}
const straggling=p=>{p=p||player;const s=p.straggler;return !!(s&&p.boss&&s.week===p.boss.week&&today()<=s.until);};
const bossHp=b=>Math.max(0,Math.min(b.maxHp,b.maxHp-(b.dealt-b.healed)));
/* Every XP you earn hits the current boss (Strength adds damage). Returns the kills this hit caused. */
function dealDamage(xp){
  ensureBoss();const b=player.boss;
  if(xp<=0)return null;
  const pf=petFx(player);
  let auD=0;try{auD=auraFx().dmg;}catch(e){}
  let dmg=Math.round(xp*(1+statFx(player).dmg+pf.dmg+gearFx(player).dmg+auD));
  if(pf.ability==="salamander"&&player.kindleDay!==today()){dmg*=2;player.kindleDay=today();ui.kindled=true;}
  ui.lastHit={dmg,at:Date.now()}; // the real hit, for the number that flies off the finished quest card
  b.total=(b.total||0)+dmg;
  if(b.defeated)return null; // the floor's cleared, but the damage still counts toward rankings and next floor's size
  if(hunting(b)){b.charge=(b.charge||0)+dmg;return null;}
  return applyDamage(dmg);
}
/* Raw damage into the boss you're fighting (a quest's hit, or Charge unleashed in an ambush). */
function applyDamage(dmg){
  const b=player.boss;if(!b||b.defeated||dmg<=0)return null;
  if(lairMode(b)&&b.cur==null)return null;
  const start=Math.max(0,(b.total||0)-dmg);let used=0;
  const kills=[];
  while(dmg>0&&!b.defeated){
    const left=bossHp(b);
    if(dmg<left){b.dealt+=dmg;break;}
    dmg-=left;b.dealt+=left;used+=left;
    const t=TIERS[b.tier];
    const box=giveBox(t.box,`${t.n}: ${b.name}`);
    const at=Date.now(),totalAt=start+used;
    kills.push({tier:b.tier,name:b.name,box,at,totalAt});bump("bossKills");
    if(Math.random()<.1+b.tier*.03){const tm=tomeDrop(b.name);if(tm){pushEvent(`${b.name} dropped ${tm}`);setTimeout(()=>toastH(`<b>Spell tome</b> ${esc(b.name)} dropped ${esc(tm)}.`),3200);}}
    {const md=[b.tier>=3?matDrop("ess",1+Math.floor(Math.random()*2)):"",b.tier>=5&&Math.random()<.25?matDrop("star",1):""].filter(Boolean);if(md.length){pushEvent(`${b.name} dropped ${md.join(" and ")}`);setTimeout(()=>toastH(`<b>Materials</b> ${esc(b.name)} dropped ${md.join(" and ")}.`),2600);}}
    try{const md=mapDropFor(b.tier);if(Math.random()<md.chance){const mm=ensureMap();if(mm){revealMap(mm,md);bump("maps");ui.mapDrop=md;pushEvent(`Floor ${b.floor}: ${b.name} dropped a ${md.n}`);}}}catch(e){console.error("mapdrop",e);}
    const clears=lairMode(b)?lairsLeft(b).length<=1:b.tier>=TIERS.length-1;
    if(clears){bump("cleared");if(b.week&&daysBetween(b.week,today())>=6)bump("clutch");}
    b.kills=(b.kills||[]).concat({tier:b.tier,name:b.name,at,totalAt});
    player.viewers=(player.viewers||0)+KILL_VIEWERS[b.tier];
    pushEvent(`Floor ${b.floor}: defeated ${b.name}, the ${t.n}, and won a ${BOXES[t.box].n}`);
    if(lairMode(b)){const L=b.lairs[b.cur];L.dead=true;L.d=L.hp;L.h=0;b.cur=null;b.engaged=false;b.charge=(b.charge||0)+dmg;dmg=0;
      if(clears){b.defeated=true;b.defeatedOn=today();
        if(Math.random()<.10){giveBox("celestial",`The stars watched you clear Floor ${b.floor}`);pushEvent(`Floor ${b.floor}: a Celestial Box fell from the ceiling`);ui.celestialNote=b.floor;}}
      break;}
    if(b.tier>=TIERS.length-1){b.defeated=true;b.defeatedOn=today();b.engaged=false;
      if(Math.random()<.10){giveBox("celestial",`The stars watched you clear Floor ${b.floor}`);pushEvent(`Floor ${b.floor}: a Celestial Box fell from the ceiling`);ui.celestialNote=b.floor;}}
    else{spawnTier(b,b.tier+1);
      if(b.hunt){b.engaged=false;b.charge=(b.charge||0)+dmg;dmg=0;break;} // the next boss is hiding deeper in the floor
    }
  }
  return kills.length?{kills}:null;
}
const floorOf=()=>player.boss&&player.boss.floor?player.boss.floor:Math.max(1,player.bossCount||1);
function undoDamage(xp){const b=player.boss;if(b&&b.defeated){const d=Math.round(xp*(1+statFx(player).dmg+petFx(player).dmg+gearFx(player).dmg));b.total=Math.max(0,(b.total||0)-d);return;}if(b&&!b.defeated){const d=Math.round(xp*(1+statFx(player).dmg+petFx(player).dmg+gearFx(player).dmg));
  if(hunting(b))b.charge=Math.max(0,(b.charge||0)-d);else b.dealt=Math.max(0,b.dealt-d);b.total=Math.max(0,(b.total||0)-d);}}
/* Small reactions: the avatar hops when you finish something, the boss flinches when hit. */
function react(hitBoss){
  requestAnimationFrame(()=>{
    const a=document.querySelector(".avatar");if(a){a.classList.remove("cheer");void a.offsetWidth;a.classList.add("cheer");}
    const b=$("bossPanel");if(hitBoss&&b){b.classList.remove("hit");void b.offsetWidth;b.classList.add("hit");}
  });
}
/* Victory: a card slashes the boss, stamps it slain, raises the loot, then flies the loot
   into its Wearing slot (or the Gold tile). Click or Esc skips. Reduced motion gets the message only. */
function lootToast(l){
  if(!l)return;
  makeEpisodes(l.kills);
  const kills=l.kills,last=kills[kills.length-1],t=TIERS[last.tier],bossName=last.name,floor=floorOf();
  const boxes=kills.map(k=>BOXES[k.box.tier].n);
  const boxText=boxes.length>1?boxes.slice(0,-1).join(", ")+" and "+boxes[boxes.length-1]:boxes[0];
  const nb=player.boss;
  const ep=(player.episodes||[])[0]&&!player.episodes[0].watched&&Date.now()-player.episodes[0].at<5000?player.episodes.find(e=>e.kind==="mini"&&Date.now()-e.at<5000)||player.episodes[0]:null;
  let done=false;
  const after=()=>{
    if(done)return;done=true;
    ui.mapDrop=null;
    if(nb&&!nb.defeated&&!hunting(nb))setTimeout(()=>{if(!ENTR.wait.has("boss"))bossAppear();},500); // the next boss on the ladder steps up (with its entrance, if it's waiting for one)
    if(ui.celestialNote){const f=ui.celestialNote;ui.celestialNote=null;setTimeout(()=>{SFX.play("reveal","magical");toast(`<span class="big">A Celestial Box</span> The ceiling of Floor ${f} cracked open and something from the stars landed at your feet. It's in your Inventory.`,"lvl");},1400);}
    if(!quietShow())toast(`<span class="big">${esc(t.n)} defeated</span> ${esc(boxText)} ${boxes.length>1?"are":"is"} waiting in your loot boxes.`,"lvl",()=>goBoxes(),"To the Safe Room"); // one beat: the victory card already said it
    if(nb&&!nb.defeated&&!hunting(nb))setTimeout(()=>say("next",{boss:nb.name,tier:TIERS[nb.tier].n}),1200);
    const evs=["kill"].concat(kills.some(k=>k.tier===TIERS.length-1)?["floorboss"]:[]).concat(ui.pendingAchAfterBoss||[]);
    if(evs.includes("floorboss"))partyPost("floor",`cleared Floor ${Math.max(1,(player.bossCount||1)-1)}`);
    checkAch(evs);ui.pendingAchAfterBoss=null;
  };
  say("boss",{boss:bossName});
  const target=()=>{const bp=$("boxPanel");return bp&&bp.offsetParent?bp:(document.querySelector('#tabbar [data-tab="loot"]')||bp);};
  const flash=()=>{const t=target();if(t){t.classList.remove("got");void t.offsetWidth;t.classList.add("got");}};
  const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(calm){flash();after();return;}
  // Let the quest attack land before the victory card covers the screen.
  const show=()=>{
  if(!clip("boss-kill",.8))SFX.play("kill");setTimeout(()=>{try{tarotSnd.bell();}catch(e){}},900); // a low bell tolls under the kill (v3.29.0)
  document.querySelectorAll(".victory,.flyloot").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory";
  setTimeout(()=>{ui.mapDrop=null;},0);
  ov.innerHTML=`<div class="vcard" role="status" aria-live="assertive">
      <div class="label vkicker">Floor ${floor} · ${esc(t.n)} defeated${kills.length>1?` · ${kills.length} bosses down`:""}</div>
      <div class="bubble vbubble">${esc(SLAIN_LINES[Math.floor(Math.random()*SLAIN_LINES.length)])}</div>
      <div class="vportrait bossart slain fresh-kill">${bossSVG(bossName,true,{tier:last.tier})}<div class="vstamp" aria-hidden="true">Slain</div></div>
      <div class="vname">${esc(bossName)}</div>
      ${ui.mapDrop?`<div class="vmap"><svg viewBox="0 0 60 40" aria-hidden="true"><path d="M4 6 L20 2 L38 8 L56 4 L56 34 L38 38 L20 32 L4 36 Z" fill="#ead9b0" stroke="#2a1c10" stroke-width="2" stroke-linejoin="round"/><path d="M20 2 L20 32 M38 8 L38 38" stroke="#c9b48a" stroke-width="1.4"/><path d="M10 26 Q18 14 28 20 T48 14" fill="none" stroke="#e8283c" stroke-width="2" stroke-dasharray="3 2"/><path d="M45 11 l4 4 m0 -4 l-4 4" stroke="#2a1c10" stroke-width="2"/></svg><div><b>${esc(ui.mapDrop.n)}</b><span>It ${esc(ui.mapDrop.d)}. Check the Floor map.</span></div></div>`:""}
      <div class="vloot"><div class="vico">${boxIconSVG(last.box.tier)}</div><div class="vtxt"><span class="label">You won</span><b>${esc(boxText)}</b><span>${nb&&!nb.defeated?(lairMode(nb)?"More bosses may be lurking on this floor":hunting(nb)?`The ${esc(TIERS[nb.tier].n)} waits deeper in the floor`:`Next up: ${esc(TIERS[nb.tier].n)}`):`Floor ${floor} cleared`}</span></div></div>
      ${ep?`<div class="vrecap"><span class="label">Since the last kill</span><span>${ep.count} quest${ep.count===1?"":"s"}${ep.biggest?` · biggest hit <b>${esc(ep.biggest.t)}</b> (−${ep.biggest.xp})`:""}</span><span class="muted">Episode ${ep.no} is ready to watch in the banner above the boss.</span></div>`:""}
      <button type="button" class="btn gold vgo" id="vGo">Collect loot</button>
      <div class="vskip">Take your time. The loot will wait.</div>
    </div>`;
  document.body.appendChild(ov);
  const timers=[];let flown=false;
  const finish=()=>{
    timers.forEach(clearTimeout);document.removeEventListener("keydown",onKey);
    document.querySelectorAll(".flyloot").forEach(n=>n.remove());
    ov.classList.add("out");setTimeout(()=>ov.remove(),350);
    flash();after();
  };
  const fly=()=>{
    if(flown)return;flown=true;
    const ico=ov.querySelector(".vico");const t=target();
    if(!ico||!t){finish();return;}
    const a=ico.getBoundingClientRect(),b=t.getBoundingClientRect(),vh=window.innerHeight||800,vw=window.innerWidth||1200;
    const pill=document.createElement("div");pill.className="flyloot";pill.innerHTML=boxIconSVG(last.box.tier);
    pill.style.left=a.left+"px";pill.style.top=a.top+"px";pill.style.width=a.width+"px";
    document.body.appendChild(pill);ico.style.visibility="hidden";
    const cx=Math.min(Math.max(b.left+40,20),vw-20),cy=Math.min(Math.max(b.top+30,20),vh-20);
    const tx=cx-(a.left+a.width/2),ty=cy-(a.top+a.height/2);
    ov.classList.add("dim");
    requestAnimationFrame(()=>requestAnimationFrame(()=>{pill.classList.add("go");pill.style.transform=`translate(${tx}px,${ty}px) scale(.35)`;}));
    timers.push(setTimeout(finish,760));
  };
  // Stays up until the player dismisses it: the button, Esc/Enter, or a tap outside the card.
  const dismiss=()=>{if(!flown)fly();else finish();};
  // If this card was swept away by a newer one, stop listening instead of swallowing Enter forever.
  const onKey=e=>{if(!ov.isConnected){document.removeEventListener("keydown",onKey);return;}if(e.key==="Escape"||e.key==="Enter"){e.preventDefault();dismiss();}};
  document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{if(e.target.closest("#vGo")||!e.target.closest(".vcard"))dismiss();});
  setTimeout(()=>{const g=ov.querySelector("#vGo");if(g)try{g.focus({preventScroll:true});}catch(e){}},50);
  };
  const wait=ui.atkAt&&Date.now()-ui.atkAt<400?820:0;
  if(wait)setTimeout(show,wait);else show();
}
