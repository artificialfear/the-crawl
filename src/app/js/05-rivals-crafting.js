/* ---------- Rival crawlers ----------
   The crawlers on the weekly rankings sometimes come after you for your loot. Each finished quest hits the one
   on you; it hits back each quest (never below 1 HP) and every night (never a knockout on its first night).
   Beat it and it's knocked out for the week (rewards, maybe an item it's wearing). Get knocked out while it's
   on you and it steals one spare backpack item, then comes back 2-4 days later for a rematch carrying it.
   A rare psycho won't take a bribe, and running or a shrine only buys a day: it has to be killed.
   Crewmates can turn on Help: their quests chip at your rival (it can't die to them; the last hit is yours).
   player.rival = the one on you now; player.rvwk = this floor's tally; player.rvq = rematches waiting. */
const RV_RATE=.04,RV_MAX=3,RV_PSYCHO=.12,RV_FEM=new Set(["Brenda Ashcombe","Tamsin Vee","Priya Kettleworth","Juno Sparks","Ines Calloway","Hattie Bramble","Lottie Grim","Marguerite Bloom"]);
const RV_TAUNTS=["Nice loot. Shame about the owner.","Nothing personal. It's a ratings thing.","I've seen your inventory. I want it.","The audience wants a crawler fight. Who am I to say no?",
  "You're in my way on the leaderboard.","Hand over the backpack and nobody gets hurt. Much.","I've been following you for three rooms. You hum when you walk."];
const RV_PSY=["You can run. I enjoy that part.","I'm not here for the loot anymore.","I memorized your schedule.","Every room. Every floor. I'll be there."];
const rvIdx=n=>RIVALS.findIndex(r=>r[0]===n);
const rvStr=n=>{const i=rvIdx(n);return i<0?.5:1-i/(RIVALS.length-1);}; // 1 = top of the board, 0 = Doug
function rvWeek(){const b=player.boss;const wk=b&&b.week||null;if(!player.rvwk||player.rvwk.wk!==wk)player.rvwk={wk,n:0,ko:[],kill:[]};return player.rvwk;}
/* What a rival looks like and wears: fixed per name, so Brenda is always Brenda. */
function rvLook(n){const r=srand("rvlook|"+n),pk=a=>a[Math.floor(r()*a.length)],face=RV_FEM.has(n)?"f":"m";
  const rare=(arr,p)=>r()<p?pk(arr.slice(1))[0]:arr[0][0];
  return {skin:Math.floor(r()*SKINS.length),face,body:pk(BODIES)[0],hair:pk(HAIRS)[0],hc:Math.floor(r()*HAIRC.length),beard:face==="f"?"none":pk(BEARDS)[0],
    eyes:pk(EYEC)[0],brow:pk(["angry","thick","auto"]),mouth:pk(["smirk","scowl","grin","shout"]),tee:pk(TEES)[0],print:pk(PRINTS)[0],pants:pk(PANTSC)[0],
    eyewear:rare(EYEWEAR,.4),ears:rare(EARS,.3),marks:rare(MARKS,.5),paint:rare(PAINTS,.35)};}
function rvGear(n){const r=srand("rvgear|"+n),s=rvStr(n);
  const pool=s>.75?["epic","legendary"]:s>.5?["rare","epic"]:s>.25?["uncommon","rare"]:["common","uncommon"];const out={};
  for(const slot of ["weapon","armor","head","boots","gloves","cape"]){if(slot!=="weapon"&&r()<.3)continue;
    const c=ITEMS.filter(i=>i.slot===slot&&pool.includes(i.rar)&&!i.base&&!i.craft);if(c.length)out[slot]=c[Math.floor(r()*c.length)].id;}
  return out;}
/* Each rival has their own stance and face (from their name); a psycho grins like a maniac. As the fight wears on
   they get angry (under half HP), then winded (under a fifth). */
function rvMood(rv){let h=0;for(const ch of String(rv.n||""))h=(h*31+ch.charCodeAt(0))>>>0;
  let pose=["crossed","hips","ready","crossed","hips","ready"][h%6],expr=["smug","determined","angry","smug","happy","determined"][(h>>>3)%6];
  if(rv.psy){pose="ready";expr="unhinged";}
  if(rv.hp!=null&&rv.max){const f=rv.hp/rv.max;if(f<.2){pose="hurt";expr="hurt";}else if(f<.5&&!rv.psy)expr="angry";}
  return {pose,expr};}
/* A rival's race, seeded by name: about 1 in 5 stays human, the rest get one of the 9 races (look only, no stats). */
function rvRace(n){const r=srand("rvrace|"+n);return r()<.2?"human":RACES[Math.floor(r()*RACES.length)].id;}
const rvRaceName=n=>(RACE_ALL.find(x=>x.id===rvRace(n))||HUMAN).n;
function rvAvatar(rv,plate){try{return inkCard(Object.assign({},rvGear(rv.n),{look:rvLook(rv.n),race:rvRace(rv.n)},rvMood(rv)),{psy:!!(rv&&rv.psy),name:rv.n,plate:plate?rv.n:null});}catch(e){return "";}}
const rvHit=()=>{const fl=floorOf(),psy=player.rival&&player.rival.psy;return Math.round((6+3*fl)*(1-armorCut(player))*(psy?1.25:1));};
const rvNight=()=>{const fl=floorOf(),psy=player.rival&&player.rival.psy;return Math.round((10+4*fl)*(1-armorCut(player))*(psy?1.25:1));};
const rvBribe=()=>30+15*floorOf();
const rvRunOdds=()=>Math.min(.9,.25+2*(gearFx(player).spd||0));
/* Who's free to come after you: not dead on the board, not already beaten this floor. */
function rvPool(){const b=player.boss;if(!b)return [];const W=rvWeek();let dead=[];try{dead=rivalBoard(b).filter(x=>x.dead).map(x=>x.n);}catch(e){}
  return RIVALS.map(r=>r[0]).filter(n=>!dead.includes(n)&&!W.ko.includes(n)&&!W.kill.includes(n));}
function spawnRival(opts){
  opts=opts||{};const W=rvWeek();let n=opts.n;
  if(!n){const pool=rvPool();if(!pool.length)return null;n=pool[Math.floor(Math.random()*pool.length)];}
  const i=rvIdx(n),s=rvStr(n),psy=opts.psy!=null?opts.psy:Math.random()<RV_PSYCHO;
  const hp=Math.max(20,Math.round(mobScale().hit*(2.5+1.5*s)*(.9+Math.random()*.2)*(psy?1.5:1)*(opts.item?1.25:1)));
  const rv={id:newId(),n,c:(RIVALS[i]||[])[1]||"Crawler",hp,max:hp,psy:!!psy,item:opts.item||null,rematch:!!opts.rematch,from:opts.from||"wander",
    at:Date.now(),day:today(),nights:0,fresh:true,ran:null,as:{},purse:Math.round(10+floorOf()*8+s*30)};
  player.rival=rv;if(!opts.rematch)W.n++;bump("rivalsMet");ui.rvSnd=1;
  return rv;}
function rvIntro(rv){const it=rv.item&&itemOf(rv.item);
  if(rv.rematch&&it)return `${rv.n} is back, and they're wearing your ${it.n}. Rematch!`;
  if(rv.rematch&&(rv.boxes||[]).length)return `${rv.n} is back, still lugging your unopened ${BOXES[rv.boxes[0].tier].n}. Rematch!`;
  if(rv.rematch)return `${rv.n} found you again. ${rv.psy?"Of course they did.":""}`.trim();
  return `${rv.n}, the ${rv.c}, wants your loot! “${spick(Math.random,rv.psy?RV_PSY:RV_TAUNTS)}”${rv.psy?" Something is very wrong with this one.":""}`;}
/* One spare backpack item: a duplicate first if you have any, else gear you aren't wearing. Never Unique, never worn. */
function rivalSteal(){
  const worn=new Set(Object.values(wearing(player)).filter(Boolean)),ok=id=>{const it=itemOf(id);return it&&!it.base&&it.rar!=="magical";};
  const spares=Object.keys(player.spare||{}).filter(id=>spareN(id)>0&&ok(id));
  const loose=(player.owned||[]).filter(id=>!worn.has(id)&&ok(id)&&!spares.includes(id));
  const pool=spares.length?spares:loose;if(!pool.length)return null;
  const id=pool[Math.floor(Math.random()*pool.length)];return takeItem(id)?id:null;}
/* The rival on you knocked you out: it takes something and leaves, to be found again later. */
function rivalKO(){
  const rv=player.rival;if(!rv)return null;player.rival=null;
  // unopened loot is the first thing they grab; then a spare from the backpack; then gold
  const bxs=player.boxes||[];let box=null;
  if(bxs.length){box=bxs[Math.floor(Math.random()*bxs.length)];player.boxes=bxs.filter(b=>b.id!==box.id);}
  if(box){const due=addDays(today(),2+Math.floor(Math.random()*3));
    player.rvq=(player.rvq||[]).concat({n:rv.n,item:rv.item||null,item2:rv.item2||null,boxes:(rv.boxes||[]).concat({tier:box.tier,from:box.from}),psy:rv.psy,due});
    bump("rivalLosses");pushEvent(`${rv.n} knocked you out and made off with your unopened ${BOXES[box.tier].n}`,true);
    return {n:rv.n,box:box.tier};}
  let item=rivalSteal(),gold=0;if(!item){gold=Math.floor(player.gold/10);player.gold-=gold;}
  // a rematch rival who wins again keeps what it already had, on top of anything new
  const carry=item||rv.item||null,second=item&&rv.item?rv.item:(rv.item2||null);
  const due=addDays(today(),2+Math.floor(Math.random()*3));
  player.rvq=(player.rvq||[]).concat({n:rv.n,item:carry,item2:second,boxes:rv.boxes||[],psy:rv.psy,due});
  const it=itemOf(item);bump("rivalLosses");
  pushEvent(item?`${rv.n} knocked you out and stole your ${it.n}`:`${rv.n} knocked you out and took ${gold} more gold`,true);
  return {n:rv.n,item,gold};}
/* Damage to the rival: a quest of yours (can kill), or a crewmate's help (stops at 1 HP). */
function rivalDown(out,t){
  const rv=player.rival;player.rival=null;ui.rvLastKO=Date.now();const W=rvWeek(),sc=mobScale(),s=rvStr(rv.n),kill=rv.psy;
  const bx=Math.round(sc.xp*.6),g=20+Math.floor(Math.random()*21)+rv.purse;player.xp+=bx;player.gold+=g;if(t)player.stats[t.stat]=(player.stats[t.stat]||0)+bx;
  const mats=[matDrop("ess",kill?3:1+Math.floor(Math.random()*3)),kill?matDrop("star",1):""].filter(Boolean);
  player.viewers=(player.viewers||0)+(kill?6000:2500);
  (kill?W.kill:W.ko).push(rv.n);bump(kill?"rivalKills":"rivalKOs");
  const extra=[];
  if(rv.item){const r=receiveItem(rv.item,true);const it=itemOf(rv.item);extra.push(`You got your ${it?it.n:"item"} back`);if(rv.item2){receiveItem(rv.item2,true);const i2=itemOf(rv.item2);extra.push(`and your ${i2?i2.n:"other item"}`);}
    giveBox("silver",`Revenge on ${rv.n}`);extra.push("plus a Silver Box for the rematch");}
  const gear=Object.values(rvGear(rv.n));
  if(gear.length&&(kill||Math.random()<.35)){const id=gear[Math.floor(Math.random()*gear.length)],it=itemOf(id),r=receiveItem(id);
    extra.push(r==="new"?`they dropped their ${RARITY[it.rar].n} ${it.n}`:`they dropped a ${it.n} you already own`);
    if(r==="new"&&["epic","legendary"].includes(it.rar))partyPost("loot",`took a ${RARITY[it.rar].n} ${it.n} off ${rv.n}`);}
  if((rv.boxes||[]).length){rv.boxes.forEach(b=>giveBox(b.tier,`Taken back from ${rv.n}`));extra.push(`you took back ${rv.boxes.length>1?rv.boxes.length+" stolen loot boxes":"your stolen "+BOXES[rv.boxes[0].tier].n}`);if(!rv.item)giveBox("silver",`Revenge on ${rv.n}`),extra.push("plus a Silver Box for the rematch");}
  if(kill)giveBox("gold",`Put down ${rv.n} for good`);
  const helpers=[...new Set(Object.keys(rv.as||{}).filter(u=>rv.as[u]>0).concat(Object.keys(rv.asp||{}).filter(u=>{const x=rv.asp[u];return typeof x==="number"?x>0:!!(x&&x.n>0);})))];
  if(helpers.length)player.rvDone={id:rv.id,n:rv.n,by:helpers,at:Date.now()};
  const names=helpers.map(u=>memberName(u));
  partyPost("rival",`${kill?"killed":"knocked out"} ${rv.n}, the ${rv.c}${names.length?` with help from ${names.join(" and ")}`:""}`);
  pushEvent(`${kill?"Killed":"Knocked out"} rival crawler ${rv.n}`);
  if(Math.random()<.2){const tm=tomeDrop(rv.n);if(tm)extra.push(tm);}
  out.push(`${kill?"☠ You killed":"💫 You knocked out"} ${rv.n}! +${bx} XP, +${g} gold, ${mats.join(", ")}${kill?", a Gold Box":""}${extra.length?"; "+extra.join(", "):""}.`);
  ui.rivalWin={n:rv.n,kill};
}
/* One finished quest: fight the rival on you, or maybe meet one. */
function rivalStep(fx,t){
  const out=[];if(!player.boss)return out;rvWeek();
  const rv=player.rival;
  if(rv){
    if(rv.fresh){rv.fresh=false;return out;}  // the quest that brought them in doesn't hit them
    const d=Math.min(rv.hp,Math.round(heroHit(fx)*(rv.hex>0?1.5:1)));rv.hp-=d;if(rv.hex>0)rv.hex--;
    if(rv.hp<=0){rivalDown(out,t);return out;}
    const h=Math.min(Math.max(0,player.hp-1),rvHit());player.hp-=h;
    out.push(`You hit ${rv.n} for ${d} (${rv.hp}/${rv.max} HP left)${h?`. They hit back for ${h} HP`:""}.`);
    return out;}
  // A rematch that's come due finds you first
  const td=today(),q=(player.rvq||[]).find(x=>x.due<=td);
  if(q){player.rvq=player.rvq.filter(x=>x!==q);const r=spawnRival({n:q.n,psy:q.psy,item:q.item||((q.boxes||[]).length?"__box":null),rematch:true});if(r){if(r.item==="__box")r.item=null;r.item2=q.item2||null;r.boxes=q.boxes||[];out.push(rvIntro(r));}return out;}
  const W=rvWeek();
  // unopened loot boxes draw rivals: twice the odds while you carry any
  if(!(player.mobs||[]).length&&W.n<(grinding()?5:RV_MAX)&&Math.random()<RV_RATE*(grinding()?2:1)*((player.boxes||[]).length?2:1)){const r=spawnRival({});if(r)out.push(rvIntro(r));}
  return out;}
/* A shrine on the map: hallowed ground. A normal rival gives up; a psycho waits a day. */
function rivalSanctuary(m,out){const rv=player.rival;if(!rv)return;player.rival=null;
  if(rv.psy){player.rvq=(player.rvq||[]).concat({n:rv.n,item:rv.item,item2:rv.item2||null,boxes:rv.boxes||[],psy:true,due:addDays(today(),1)});out.push(mapLog(m,`The shrine's light drives ${rv.n} back. They'll be waiting tomorrow.`));}
  else{if(rv.item||(rv.boxes||[]).length)player.rvq=(player.rvq||[]).concat({n:rv.n,item:rv.item,item2:rv.item2||null,boxes:rv.boxes||[],psy:false,due:addDays(today(),2)});
    out.push(mapLog(m,`You reach the shrine. ${rv.n} won't follow you onto hallowed ground and slinks off.`));}
  bump("rivalShrine");}
function rivalBribe(){const rv=player.rival;if(!rv||rv.psy)return;const c=rvBribe();if(player.gold<c){toast(`You need ${c} gold to pay ${rv.n} off.`,"bad");return;}
  player.gold-=c;player.rival=null;bump("rivalBribes");SFX.play("coin");
  if(rv.item||(rv.boxes||[]).length)player.rvq=(player.rvq||[]).concat({n:rv.n,item:rv.item,item2:rv.item2||null,boxes:rv.boxes||[],psy:false,due:addDays(today(),2)});
  pushEvent(`Paid ${rv.n} ${c} gold to go away`);persist();render();
  toast(`${rv.n} pockets your ${c} gold. “Pleasure doing business.”${rv.item?" They kept your item, though. They'll be back.":""}`);}
function rivalRun(){const rv=player.rival;if(!rv||rv.ran===today())return;rv.ran=today();
  if(Math.random()<rvRunOdds()){player.rival=null;bump("rivalRuns");
    if(rv.psy||rv.item||(rv.boxes||[]).length)player.rvq=(player.rvq||[]).concat({n:rv.n,item:rv.item,item2:rv.item2||null,boxes:rv.boxes||[],psy:rv.psy,due:addDays(today(),rv.psy?1:2)});
    pushEvent(`Outran ${rv.n}`);toast(rv.psy?`You lose ${rv.n} in the corridors. For today.`:`You outran ${rv.n}! ${gearFx(player).spd?"Good boots.":"Barely."}`,"quest");}
  else{const h=Math.min(Math.max(0,player.hp-1),rvHit());player.hp-=h;SFX.play("hurt");toast(`${rv.n} cuts you off${h?` and hits you for ${h} HP`:""}. You can try running again tomorrow.`,"bad");}
  persist();render();}
/* Crewmates' Help: their cards carry a running total of damage aimed at your rival. Apply what's new. */
/* One skull beside a crawler's name for every rival they've killed (psychos; knockouts don't count). */
const mySkulls=()=>playerExists&&player?C(player,"rivalKills"):0;
const skullsOf=n=>n>0?` <span class="skulls" title="${n} crawler kill${n===1?"":"s"}" aria-label="${n} crawler kill${n===1?"":"s"}">${n>10?"☠×"+n:"☠".repeat(n)}</span>`:"";
const skullsFor=uid=>uid===myUid()?mySkulls():((party&&party.cards&&party.cards[uid])||{}).sk||0;
function rivalCrew(){
  if(!party||!party.cards||!playerExists)return;const rv=player.rival,me=myUid();let ch=false;
  if(rv){rv.as=rv.as||{};
    for(const [uid,c] of Object.entries(party.cards)){if(uid===me||!c||!c.as||c.as.to!==me||c.as.rid!==rv.id)continue;
      const fresh=(c.as.dmg||0)-(rv.as[uid]||0);if(fresh<=0)continue;rv.as[uid]=c.as.dmg;ch=true;
      const d=Math.min(fresh,rv.hp-1);if(d<=0)continue;rv.hp-=d;
      setTimeout(()=>toast(`<b>${esc(c.name||"A crewmate")}</b> hit ${esc(rv.n)} for ${d}${rv.hp<=1?". They're hanging on by a thread: finish them!":` (${rv.hp}/${rv.max} HP left)`}.`,"quest"),300);}
    // Crewmates' attack spells: share this rival's daily spell cap with yours, and never land the final blow.
    rv.asp=rv.asp||{};
    for(const [uid,c] of Object.entries(party.cards)){const a=uid!==me&&c&&c.asp&&c.asp[rv.id];if(!a||a.to!==me)continue;
      let seen=rv.asp[uid];if(typeof seen==="number")seen={n:seen,c:0};seen=seen||{n:0,c:0};
      const fn=(a.n||0)-seen.n,fc=a.c!=null?a.c-seen.c:(fn>0?1:0);if(fn<=0&&fc<=0)continue;
      rv.asp[uid]={n:Math.max(seen.n,a.n||0),c:a.c!=null?a.c:seen.c+fc};ch=true;
      const casts=Math.min(Math.max(1,fc),rvCastsLeft(rv));if(!casts||fn<=0)continue;
      const d=Math.min(fn,rvHitCap(rv)*casts,rv.hp-1);if(d<=0)continue;rv.hp-=d;rvSpNote(rv,d,casts);
      setTimeout(()=>toast(`<b>${esc(c.name||"A crewmate")}</b> cast a spell at ${esc(rv.n)} for ${d}${rv.hp<=1?". They're hanging on by a thread: finish them!":` (${rv.hp}/${rv.max} HP left)`}.`,"quest"),300);}}
  // Thank-you for helping take one down
  for(const [uid,c] of Object.entries(party.cards)){if(uid===me||!c||!c.rvDone||!(c.rvDone.by||[]).includes(me))continue;
    player.asPaid=player.asPaid||{};if(player.asPaid[c.rvDone.id])continue;player.asPaid[c.rvDone.id]=Date.now();ch=true;
    const x=Math.round(mobScale().xp*.2),g=15;player.xp+=x;player.gold+=g;bump("rivalAssists");
    if(player.helping&&player.helping.rid===c.rvDone.id)player.helping=null;
    setTimeout(()=>toast(`<b>${esc(c.name||"Your crewmate")}</b> took down ${esc(c.rvDone.n)} with your help. +${x} XP, +${g} gold.`,"lvl"),400);}
  const ks=Object.keys(player.asPaid||{});if(ks.length>40)ks.sort((a,b)=>player.asPaid[a]-player.asPaid[b]).slice(0,ks.length-40).forEach(k=>delete player.asPaid[k]);
  // Help ends when the rival is gone
  // Help ends when the crewmate is clearly past that fight: a different rival, that one taken down, or 3 days without a sign of it.
  // A card that's briefly missing the rival (their device still loading) doesn't count.
  if(player.helping){const h=player.helping,c=party.cards[h.to];
    if(c&&c.rvl&&c.rvl.id===h.rid){if(h.seen!==today()){h.seen=today();ch=true;}}
    else if((c&&c.rvl&&c.rvl.id!==h.rid)||(c&&c.rvDone&&c.rvDone.id===h.rid)||daysBetween(h.seen||today(),today())>=3){player.helping=null;ch=true;}}
  if(ch)persist();
}
/* Your quest, while helping a crewmate: half your hit lands on their rival. */
function rivalAssist(fx){
  const h=player.helping;if(!h||!party)return null;const c=party.cards[h.to];if(!c||!c.rvl||c.rvl.id!==h.rid||c.rvl.hp<=1)return null;
  const d=Math.max(1,Math.round(heroHit(fx)*.5));const prev=player.assist&&player.assist.rid===h.rid?player.assist.dmg||0:0;
  player.assist={to:h.to,rid:h.rid,dmg:prev+d};bump("assistHits");
  return `Helping ${c.name||"your crewmate"}: your quest also hit ${c.rvl.n} for ${d}.`;}
function rivalHelp(uid){const c=party&&party.cards[uid];if(!c||!c.rvl)return;
  if(player.helping&&player.helping.to===uid&&player.helping.rid===c.rvl.id)player.helping=null;
  else{player.helping={to:uid,rid:c.rvl.id,seen:today()};toast(`You're helping ${esc(c.name||"your crewmate")} fight ${esc(c.rvl.n)}. Each quest you finish chips at them.`);}
  persist();partyPublish(true);render();}
/* The big encounter card above the quest board. */
function renderRivalAlert(){
  const el=$("rivalAlert");if(!el)return;const rv=playerExists&&player.rival;
  if(!rv){if(el.innerHTML)el.innerHTML="";el.hidden=true;return;}
  const it=rv.item&&itemOf(rv.item),bribe=rvBribe(),odds=Math.round(rvRunOdds()*100),ran=rv.ran===today();
  const key=JSON.stringify([rv.id,rv.hp,ran,player.gold>=bribe,odds,rv.nights]);if(el.dataset.k===key&&!el.hidden)return;el.dataset.k=key;el.hidden=false;
  const helpers=[...new Set(Object.keys(rv.as||{}).filter(u=>rv.as[u]>0).concat(Object.keys(rv.asp||{}).filter(u=>{const x=rv.asp[u];return typeof x==="number"?x>0:!!(x&&x.n>0);})))].map(u=>esc(memberName(u)));
  el.innerHTML=`<div class="rvalert${rv.psy?" psy":""}" role="status" aria-live="polite">
    <div class="rv-av zoomable" id="rvAv" role="button" tabindex="0" aria-label="${esc(rv.n)} up close">${rvAvatar(rv)}</div>
    <div class="rv-body"><div class="ma-k">${rv.psy?"☠ Psycho crawler":"⚔ Rival crawler"}${rv.rematch?" · Rematch":""}</div>
      <div class="rv-n"><b>${esc(rv.n)}</b> <span class="muted">${esc(rvRaceName(rv.n))} · the ${esc(rv.c)} · #${rvIdx(rv.n)+1} on the board</span></div>
      <div class="mobhp"><div class="bar"><b style="width:${Math.round(rv.hp/rv.max*100)}%"></b></div><span class="num">${rv.hp}/${rv.max} HP</span></div>
      <div class="rv-tip">Each quest you finish hits them. They hit back for <b>${rvHit()} HP</b> a quest and <b>${rvNight()} HP</b> overnight${rv.nights?"":" (they won't knock you out tonight)"}. ${(player.boxes||[]).length?`If they knock you out, they'll grab one of your <b>${player.boxes.length} unopened loot box${player.boxes.length===1?"":"es"}</b>. Open them in the Safe Room to keep them safe.`:"If they knock you out, they steal a spare item from your backpack."}${it?` They're carrying your <b>${esc(it.n)}</b>: win to get it back.`:""}${(rv.boxes||[]).length?` They're carrying your unopened <b>${esc(BOXES[rv.boxes[0].tier].n)}</b>${rv.boxes.length>1?` and ${rv.boxes.length-1} more`:""}: win to get ${rv.boxes.length>1?"them":"it"} back.`:""}</div>
      ${rv.psy?`<div class="rv-psy">This one won't take a bribe, and running or a shrine only buys you a day. You'll have to kill them.</div>`:""}
      ${helpers.length?`<div class="rv-help">👥 ${helpers.join(", ")} ${helpers.length>1?"are":"is"} helping.</div>`:party?`<div class="rv-help muted">Your crew can see this on the Party tab and help.</div>`:""}
      <div class="rv-acts">${rv.psy?"":`<button type="button" class="btn sm gold" id="rvBribe"${player.gold<bribe?" disabled":""}>Bribe · ${bribe}g</button>`}
        <button type="button" class="btn sm ghost" id="rvRun"${ran?" disabled":""}>${ran?"Ran today":`Run · ${odds}%`}</button>
        <span class="muted rv-shr">or walk to a shrine on your map</span></div></div></div>`;
  const b=$("rvBribe");if(b)b.onclick=rivalBribe;$("rvRun").onclick=rivalRun;
  {const av=$("rvAv");if(av){av.onclick=zoomRival;av.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomRival();}};}}
}
/* Party tab: crewmates being hunted, with a Help toggle. */
/* Crewmates with a rival crawler on them right now: [[uid, card], …] */
function huntedMates(){
  if(!party||!party.cards)return [];const me=myUid();
  return partyMembers().filter(u=>u!==me).map(u=>[u,party.cards[u]]).filter(([u,c])=>c&&c.rvl&&c.rvl.hp>0);
}
function rivalCrewHTML(){
  if(!party||!party.cards)return "";
  const hunted=huntedMates();
  if(!hunted.length)return "";
  return hunted.map(([u,c])=>{const on=player.helping&&player.helping.to===u&&player.helping.rid===c.rvl.id;
    return `<div class="pt-hunt${c.rvl.psy?" psy":""}"><div class="pt-hunt-in"><div class="pt-hunt-av zoomable" data-zhunt="${esc(u)}" role="button" tabindex="0" aria-label="${esc(c.rvl.n)} up close">${rvAvatar({n:c.rvl.n,psy:c.rvl.psy,hp:c.rvl.hp,max:c.rvl.max})}</div><div><div class="label">${c.rvl.psy?"☠ Psycho on the loose":"⚔ Crewmate in trouble"}</div>
      <b>${esc(c.rvl.n)}</b> is hunting <b>${esc(c.name||"your crewmate")}</b>
      <div class="mobhp"><div class="bar"><b style="width:${Math.round(c.rvl.hp/c.rvl.max*100)}%"></b></div><span class="num">${c.rvl.hp}/${c.rvl.max}</span></div>
      <div class="muted" style="font-size:14px">${on?"Each quest you finish hits them for half your damage. You can't land the final blow: that's theirs.":"Help, and each quest you finish also hits this rival for half your damage."}${knows("firebolt")||knows("chain")?" You can also cast Firebolt or Chain Lightning at them.":""}</div></div>
      <button type="button" class="btn sm ${on?"":"gold"}" data-rvhelp="${esc(u)}" aria-pressed="${on}">${on?"Helping ✓":"Help"}</button></div></div>`;}).join("");
}
/* ---------- Personal Quarters ----------
   A private room behind a portal in the Safe Room, sold by Mortimer Plinth, Dungeon Realtor, for 1,500 gold
   (or a Deed Coupon). Upgrades show up in the drawn room and each does something real. Private by default:
   tick crewmates onto the guest list and they can visit, admire the Trophy Wall and cook in your Kitchen.
   player.quarters = {at, up:{bed:1,...}, train:{stat,wk}, guests:[uid]}; player.meal = the day you last ate;
   player.deeds = unused Deed Coupons. */
const QT_PRICE=1500,QT_REALTOR="Mortimer Plinth";
const QT_UP=[
  {k:"bed",n:"Bed",price:400,d:"Heals 10% of your max HP every morning, after overnight damage."},
  {k:"kitchen",n:"Kitchen",price:600,d:"Cook once a day for +5% XP on every quest until 3 a.m. Guests on your list can cook here too."},
  {k:"bath",n:"Bath",price:500,d:"Your pet never sulks, and its bond grows 15% faster."},
  {k:"train",n:"Training Room",price:900,d:"+10% XP on quests of one stat you choose. You can switch stats once a week."},
  {k:"craft",n:"Crafting Studio",price:1200,d:"A full workbench: salvage gear into materials, craft the slot you want (Magic up to Legendary ✦), masterwork your gear up to ★★★, and fuse 3 unworn items into something rarer. Crafting levels unlock better recipes."},
  {k:"screen",n:"Quest Screen",price:800,d:"+10% viewers from quests. Shows which rivals are planning a rematch, and replays your recap episodes."},
  {k:"trophy",n:"Trophy Wall",price:300,d:"Shows off your crawler kills, boss takedowns and best rank. Purely for bragging."}];
const QT_PITCH=["Location, location, location! And by location I mean a pocket dimension behind a door. Very exclusive.",
  "Fully private. Nobody gets in unless you say so. The previous owner said so far too often, but that's a different story.",
  "Comes unfurnished, which is realtor for 'empty.' But the bones are good. Mostly not literal bones.",
  "I work purely on commission, so please, I am begging you, buy the house."];
const hasQt=p=>!!((p||player).quarters);
/* ---------- Communal Hall (conjoined quarters) ----------
   Crewmates who own quarters can each tap Conjoin. Everyone conjoined shares one hall: an upgrade any of them
   owns works for all of them at half strength (full strength if you own it yourself), and on any day two or
   more of them finish a quest, everyone in the hall gets +5% XP. Runs on party cards (card.qt.cj). */
function hallMates(){if(!party||!party.cards||!hasQt()||!player.quarters.cj)return [];const me=myUid();
  return partyMembers().filter(u=>u!==me).map(u=>[u,party.cards[u]]).filter(([u,c])=>c&&c.qt&&c.qt.cj);}
const inHall=()=>hallMates().length>0;
/* 1 = you own it, .5 = someone in your hall does, 0 = neither */
function qtLvl(k){if(qtHas(k))return 1;try{if(hallMates().some(([u,c])=>(c.qt.up||[]).includes(k)))return .5;}catch(e){}return 0;}
function hallActiveToday(){if(!inHall())return 0;const td=today();let n=(((player.pt||{}).days)||{})[td]?1:0;
  for(const [u,c] of hallMates())if(c.days&&c.days[td])n++;return n;}
const qtHas=(k,p)=>!!(((p||player).quarters||{}).up||{})[k];
const ateToday=p=>(p||player).meal===today();
/* XP bonuses for rewardFor: today's meal, and the Training Room's chosen stat. */
function qtXp(p,t){let x=0;if(p!==player){if(ateToday(p))x+=.05;return x;}
  // a meal you cooked (or a guest meal), or the hall kitchen's daily half-strength meal, whichever is better
  x+=Math.max(ateToday(p)?.05:0,qtLvl("kitchen")===.5?.025:0);
  const tl=qtLvl("train"),tr=p.quarters&&p.quarters.train;if(tl&&tr&&t&&tr.stat===t.stat)x+=.10*tl;
  if(hallActiveToday()>=2)x+=.05;
  return x;}
const qtView=()=>.10*qtLvl("screen");
function qtBuy(){if(hasQt())return;
  const deed=(player.deeds||0)>0;if(!deed&&player.gold<QT_PRICE){toast(`You need ${QT_PRICE.toLocaleString()} gold, or a Deed Coupon.`,"bad");return;}
  if(deed)player.deeds--;else player.gold-=QT_PRICE;
  player.quarters={at:Date.now(),up:{},guests:[]};bump("quarters");SFX.play("coin");pushEvent("Bought Personal Quarters");
  partyPost("loot","bought Personal Quarters. Housewarming party when?");
  persist();partyPublish(true);render();renderQt();
  toast(`<span class="big">Keys!</span> ${QT_REALTOR} hands over a key shaped like a question mark. “Pleasure. Truly. Please leave a review.”`,"lvl");}
function qtUpgrade(k){const u=QT_UP.find(x=>x.k===k);if(!u||!hasQt()||qtHas(k))return;
  if(player.gold<u.price){toast(`You need ${u.price.toLocaleString()} gold for the ${u.n}.`,"bad");return;}
  player.gold-=u.price;player.quarters.up=Object.assign({},player.quarters.up,{[k]:Date.now()});bump("qtUpgrades");SFX.play("coin");
  if(k==="train")player.quarters.train={stat:"STR",wk:null};
  pushEvent(`Installed a ${u.n} in their quarters`);persist();partyPublish(true);render();renderQt();
  toast(`${u.n} installed. ${QT_REALTOR} is already invoicing you for the delivery.`,"quest");}
function qtCook(hostUid){if(ateToday())return;
  if(hostUid){const c=party&&party.cards[hostUid];if(!c||!c.qt||!(c.qt.up||[]).includes("kitchen")||!(c.qt.g||[]).includes(myUid()))return;}
  else if(!qtHas("kitchen"))return;
  if(!clip("cooking",.75))SFX.play("coin");
  player.meal=today();bump("meals");const host=hostUid?memberName(hostUid):null;
  pushEvent(host?`Cooked dinner in ${host}'s kitchen`:"Cooked a meal at home");persist();render();renderQt();
  toast(`${spick(Math.random,["Dungeon stew","Suspiciously good mushroom risotto","Mimic-shaped pancakes","Grilled cave fish","Mystery casserole"])}${host?` at ${esc(host)}'s place`:""}. +5% XP until ${DAY_END_TXT}`,"quest");}
function qtTrain(stat){const q=player.quarters;if(!q||!qtLvl("train")||!STATS[stat])return;const wk=weekOf(today());
  if(q.train&&q.train.wk===wk&&q.train.stat!==stat){toast("You already switched this week. Your muscles need a minute.","bad");return;}
  q.train={stat,wk:q.train&&q.train.stat===stat?q.train.wk:wk};persist();renderQt();
  toast(`Training ${STATS[stat].n}: +${qtHas("train")?10:5}% XP on ${STATS[stat].n} quests.`);}
function qtConjoin(){const q=player.quarters;if(!q)return;q.cj=!q.cj;bump(q.cj?"conjoins":"unjoins");
  if(q.cj)partyPost("loot","opened their quarters to the Communal Hall");
  persist();partyPublish(true);render();renderQt();
  toast(q.cj?"Your quarters are conjoined. Any crewmate who conjoins too shares the Communal Hall with you.":"Your quarters are back to private. Your upgrades are yours alone again.");}
const QT_FUSE=["common","uncommon","rare","epic"],QT_NEXT={common:"uncommon",uncommon:"rare",rare:"epic",epic:"legendary"};
/* Fusion fodder of one rarity: every spare copy, plus gear you own but aren't wearing. Never worn gear, never the
   item giving your active bonus in its slot (your best one counts even when it isn't worn), never Uniques. */
function qtSpares(rar){const out=[],worn=new Set(Object.values(wearing(player)).filter(Boolean));
  const active=new Set(MW_SLOTS.map(sl=>{const b=bestOwned(player,sl);return b&&b.id;}).filter(Boolean));
  for(const it of ITEMS){if(it.rar!==rar||it.base)continue;
    for(let i=0;i<spareN(it.id);i++)out.push({id:it.id,spare:true});
    if(player.owned.includes(it.id)&&!worn.has(it.id)&&!active.has(it.id))out.push({id:it.id,spare:false});}
  return out;}
const qtFuseN=()=>qtHas("craft")?3:qtLvl("craft")?5:0;
function qtFuse(rar){const need=qtFuseN();if(!need||!QT_NEXT[rar])return;const sp=qtSpares(rar);if(sp.length<need)return;
  // spares go first (most copies first), then unworn gear; an item's last copy takes its masterwork stars with it
  sp.sort((a,b)=>(b.spare?1:0)-(a.spare?1:0)||spareN(b.id)-spareN(a.id)||mwOf(player,a.id)-mwOf(player,b.id));
  for(const x of sp.slice(0,need)){if(x.spare)addSpare(x.id,-1);else{takeItem(x.id);if(player.mw&&player.mw[x.id]){player.mw=Object.assign({},player.mw);delete player.mw[x.id];}}}
  const pool=ITEMS.filter(i=>i.rar===QT_NEXT[rar]&&!i.base&&!i.craft),fresh=pool.filter(i=>!player.owned.includes(i.id)),pk=(fresh.length?fresh:pool);
  const it=pk[Math.floor(Math.random()*pk.length)],r=receiveItem(it.id);bump("fusions");craftSound();
  pushEvent(`Fused ${need} ${crN(rar)} items into ${it.n}`);persist();render();renderQt();
  craftReveal(it,r,"Fused",`${need===3?"Three":"Five"} ${crN(rar)} items became…`);}
function qtGuest(uid){const q=player.quarters;if(!q)return;const g=new Set(q.guests||[]);if(g.has(uid))g.delete(uid);else g.add(uid);q.guests=[...g];
  persist();partyPublish(true);renderQt();}
/* What goes on the party card: just enough for a guest's visit. */
function qtCard(){const q=player.quarters;if(!q)return null;
  return {up:Object.keys(q.up||{}),g:(q.guests||[]).slice(0,6),cj:!!q.cj,tr:{k:C(player,"rivalKills"),ko:C(player,"rivalKOs"),b:C(player,"bossKills"),r:player.bestRank||null}};}
/* The room, drawn. up = installed upgrades; av = avatar markup (the hero without the dungeon); tr = trophies.
   Cel-shaded like the crawlers: the furniture goes through one cheap cel filter (a shadow band on the left, a warm
   rim on the right, lit by the sconce and the window), with its detail drawn in (wood grain, quilting, rivets,
   stitches, carved runes). Anything that moves (portal swirl, steam, bubbles, the screen, the gem, the flame) sits
   outside the filter, so the room doesn't re-light itself every frame. Same layout as before, so the empty-slot
   outlines and the hall crowd still line up. */
function quartersSVG(up,av,tr,showEmpty){
  const K="#15131c",has=k=>up.includes(k),u="qt"+(++avUid),f=v=>(+v).toFixed(1);
  const P=(d,c,x)=>`<path d="${d}" fill="${c}" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"${x||""}/>`;
  const O=(d,c,x)=>`<path d="${d}" fill="${c}" stroke="none"${x||""}/>`,L=(d,w,c,x)=>`<path d="${d}" fill="none" stroke="${c||K}" stroke-width="${w}" stroke-linecap="round"${x||""}/>`;
  const empty=(x,y,w,h,k)=>{const U=QT_UP.find(z=>z.k===k);return showEmpty?`<g class="qt-empty"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="rgba(169,205,217,.07)" stroke="#a9cdd9" stroke-width="1.6" stroke-dasharray="5 4"/><text x="${x+w/2}" y="${y+h/2-2}" text-anchor="middle" font-size="10" font-weight="700" fill="#bff4ff">${U.n}</text><text x="${x+w/2}" y="${y+h/2+11}" text-anchor="middle" font-size="9" fill="#a9cdd9">${U.price}g</text></g>`:"";};
  const grain=(x1,x2,ys,c)=>ys.map(y=>L(`M${x1} ${y} Q${f((x1+x2)/2)} ${y-1.4} ${x2} ${y+.6}`,1,c,' opacity=".55"')).join("");
  let s=`<svg class="qtroom" viewBox="0 0 400 250" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>
<radialGradient id="${u}p" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e6fbff"/><stop offset=".35" stop-color="#a9cdd9"/><stop offset=".75" stop-color="#7a3ff0"/><stop offset="1" stop-color="#2a0f5a"/></radialGradient>
<radialGradient id="${u}l" cx="68%" cy="12%" r="75%"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".42"/><stop offset=".5" stop-color="#ffb04a" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}w" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#a9cdd9" stop-opacity=".35"/><stop offset="1" stop-color="#a9cdd9" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}v" cx="50%" cy="45%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#103a52"/><stop offset="1" stop-color="#072030"/></linearGradient>
<linearGradient id="${u}wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2547"/><stop offset="1" stop-color="#43365f"/></linearGradient>
<linearGradient id="${u}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e3d24"/><stop offset="1" stop-color="#8a5c36"/></linearGradient>
<filter id="${u}fx" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
<feFlood flood-color="#fff0dc" result="warm"/><feBlend in="SourceGraphic" in2="warm" mode="multiply" result="lit"/>
<feOffset in="SourceAlpha" dx="6" dy="-2" result="so"/><feComposite in="SourceAlpha" in2="so" operator="out" result="sb"/>
<feFlood flood-color="#1a1030" flood-opacity=".42"/><feComposite in2="sb" operator="in" result="shd"/>
<feOffset in="SourceAlpha" dx="-2" dy=".6" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="rim"/>
<feFlood flood-color="#ffb04a" flood-opacity=".85"/><feComposite in2="rim" operator="in" result="rimc"/>
<feComposite in="lit" in2="SourceAlpha" operator="in" result="litc"/>
<feMerge><feMergeNode in="litc"/><feMergeNode in="shd"/><feMergeNode in="rimc"/></feMerge></filter></defs>`;
  // Walls: plaster panels with stone trim, a dark wainscot with a carved rail, floorboards with grain and nails
  s+=`<rect width="400" height="250" fill="#2d2440"/><rect width="400" height="150" fill="url(#${u}wl)"/>`;
  for(let x=12;x<400;x+=52)s+=`<rect x="${x}" y="8" width="44" height="98" rx="2" fill="none" stroke="#4d3f70" stroke-width="2"/><path d="M${x+2} 10 L${x+42} 10" stroke="#5a4b80" stroke-width="1.2" opacity=".8"/>`;
  s+=`<rect x="0" y="0" width="400" height="6" fill="#241c36"/>`;
  s+=`<rect x="0" y="116" width="400" height="36" fill="#4e3220" stroke="${K}" stroke-width="2.4"/><path d="M0 121 L400 121" stroke="#7a5236" stroke-width="2.4"/><path d="M0 124 L400 124" stroke="#2e1c10" stroke-width="1.2"/>`;
  for(let x=20;x<400;x+=40)s+=`<rect x="${x}" y="129" width="30" height="18" rx="2" fill="none" stroke="#3a2416" stroke-width="1.4"/><path d="M${x+2} 130 L${x+28} 130" stroke="#6a4a2e" stroke-width="1" opacity=".8"/>`;
  s+=`<path d="M0 152 L400 152 L400 250 L0 250 Z" fill="url(#${u}fl)" stroke="${K}" stroke-width="2.4"/>`;
  for(const x of [-160,-80,0,80,160,240,320,400,480,560])s+=`<path d="M${200+(x-200)*.45} 152 L${x} 250" stroke="#4a2f1a" stroke-width="2"/>`;
  s+=`<path d="M0 186 L400 186 M0 222 L400 222" stroke="#4a2f1a" stroke-width="1.6"/>`;
  s+=[[60,168],[140,170],[220,168],[300,170],[34,204],[118,206],[278,206],[366,204],[90,238],[310,238]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.1" fill="#2e1c10"/>`).join("");
  s+=[[30,176,70],[150,198,60],[250,176,70],[330,232,50]].map(([x,y,w])=>L(`M${x} ${y} Q${x+w/2} ${y-2} ${x+w} ${y+1}`,1,"#a8744a",' opacity=".45"')).join("");
  // A round window onto the pocket dimension, and a sconce between the screen and the trophies
  s+=`<circle cx="112" cy="46" r="24" fill="url(#${u}w)"/><circle cx="112" cy="46" r="17" fill="#120a2e" stroke="${K}" stroke-width="2.4"/>`
    +[[104,40,1.2],[118,36,.9],[114,52,1.4],[106,54,.8],[121,47,.7]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6c8"/>`).join("")
    +`<path d="M100 50 Q112 40 124 46" fill="none" stroke="#7a3ff0" stroke-width="3" opacity=".6"/>`
    +`<circle cx="112" cy="46" r="17" fill="none" stroke="#8a7aa8" stroke-width="3"/><path d="M95 46 L129 46 M112 29 L112 63" stroke="#8a7aa8" stroke-width="2"/>`;
  // ---- furniture, lit by the cel filter ----
  let fx="",live="";
  // The portal home (always here): a stone arch with carved runes
  fx+=P("M14 150 L14 70 Q14 34 43 34 Q72 34 72 70 L72 150 Z","#6b7383")+O("M14 150 L14 70 Q14 38 36 35 Q22 46 22 70 L22 150 Z","#565d6c");
  fx+=L("M18 70 Q18 40 43 38 Q68 40 68 70",1.2,"#8a92a4")+[[19,90],[19,112],[19,134],[67,90],[67,112],[67,134],[30,44],[56,44]].map(([x,y])=>`<path d="M${x-2} ${y-3} L${x} ${y+3} L${x+2} ${y-3} M${x-1.6} ${y} L${x+1.6} ${y}" fill="none" stroke="#3a3f4c" stroke-width="1.1"/>`).join("");
  fx+=P("M10 150 L76 150 L76 156 L10 156 Z","#565d6c")+P("M38 30 L43 24 L48 30 L43 36 Z","#a9cdd9",' stroke-width="1.6"');
  live+=`<ellipse class="qt-portal" cx="43" cy="96" rx="20" ry="46" fill="url(#${u}p)" stroke="${K}" stroke-width="2"/>`
    +`<path class="qt-swirl" d="M43 62 Q60 80 43 96 Q26 112 43 130" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/><path class="qt-swirl" d="M43 72 Q54 84 43 96 Q32 108 43 120" fill="none" stroke="#e6fbff" stroke-width="1.2" opacity=".45"/>`;
  // Quest Screen: a bezel with a LIVE light, the chart, a glare across the glass
  if(has("screen")){fx+=P("M146 12 L254 12 L254 84 L146 84 Z","#2a2733")+L("M150 16 L250 16",1.2,"#4a4658")+P("M192 84 L208 84 L213 96 L187 96 Z","#2a2733")+`<circle cx="246" cy="79" r="1.6" fill="#9cc27a"/>`;
    live+=`<rect x="154" y="20" width="92" height="56" fill="url(#${u}s)"/><g class="qt-screen"><circle cx="164" cy="30" r="3.4" fill="#e8283c"/><text x="171" y="33.4" font-size="9" font-weight="800" fill="#fff">LIVE</text>
      <path d="M160 64 L176 50 L190 58 L206 42 L222 52 L240 36" fill="none" stroke="#8fb8c8" stroke-width="2.4"/><circle cx="240" cy="36" r="2.4" fill="#8fb8c8"/><rect x="160" y="68" width="${30+Math.round((tr&&tr.b||0)%5)*10}" height="4" fill="#d4ad55"/></g>
      <path d="M158 22 L178 22 L160 46 Z" fill="#fff" opacity=".1"/>`;}
  else s+=empty(150,16,100,66,"screen");
  // Trophy Wall: a framed plaque with mounted skulls, the crown and a brass nameplate
  if(has("trophy")){fx+=`<g transform="translate(0 -10)">`+P("M284 18 L388 18 L388 80 L284 80 Z","#6b4426")+O("M284 18 L292 18 L292 80 L284 80 Z","#4e3018")+`<path d="M288 22 L384 22 L384 76 L288 76 Z" fill="#5a3a20" stroke="#a87a4a" stroke-width="1.6"/>`
      +grain(290,382,[30,44,58,70],"#7a5232");
    const k=Math.min(5,tr&&tr.k||0);for(let i=0;i<k;i++)fx+=`<path d="M${294+i*15} 44 L${306+i*15} 44 L${304+i*15} 48 L${296+i*15} 48 Z" fill="#7a5232" stroke="${K}" stroke-width="1"/>`+skullIcon(300+i*15,38,6);
    if(!k)fx+=`<text x="336" y="42" text-anchor="middle" font-size="8" fill="#f4e8c8" opacity=".75">no kills yet</text>`;
    fx+=`<g transform="translate(298 64)">${crownIcon()}</g><text x="314" y="68" font-size="9" font-weight="700" fill="#ffe07a">${tr&&tr.r?"#"+tr.r:"–"}</text>`
      +`<rect x="338" y="56" width="16" height="14" rx="2" fill="#c9cdd6" stroke="${K}" stroke-width="1.4"/><text x="346" y="66" text-anchor="middle" font-size="8" font-weight="700" fill="${K}">B</text><text x="358" y="66" font-size="9" font-weight="700" fill="#f4e8c8">×${tr&&tr.b||0}</text>`
      +[[288,22],[384,22],[288,76],[384,76]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4" fill="#d8b04a"/>`).join("")+`</g>`;}
  else s+=`<g transform="translate(0 -10)">${empty(284,18,104,62,"trophy")}</g>`;
  // Crafting Studio: a grained workbench, an anvil and hammer, tongs on the wall, a glowing gem
  if(has("craft")){fx+=P("M78 112 L146 112 L146 121 L78 121 Z","#8a5a32")+grain(80,144,[116],"#5e3d24")+P("M84 121 L90 121 L90 158 L84 158 Z","#5a3b26")+P("M134 121 L140 121 L140 158 L134 158 Z","#5a3b26")+L("M87 140 L137 140",2.4,"#5a3b26");
    fx+=P("M96 100 L124 100 L120 106 L128 112 L92 112 L100 106 Z","#5b5f6e")+O("M96 100 L104 100 L102 106 L96 112 L92 112 L100 106 Z","#454956")+L("M100 101.6 L122 101.6",1,"#9aa0ad");
    fx+=P("M128 88 L132 84 L142 94 L138 98 Z","#c9cdd6")+P("M126 98 L136 90 L139 93 L129 101 Z","#7a4a26")+L("M130 86.6 L139 95.6",.9,"#fff",' opacity=".7"');
    fx+=P("M106 134 L120 134 L120 140 L106 140 Z","#a0702e");
    live+=`<circle class="qt-gem" cx="88" cy="106" r="8" fill="#ff5fa8" opacity=".25"/><circle class="qt-gem" cx="88" cy="106" r="5" fill="#ff5fa8" stroke="${K}" stroke-width="1.6"/><circle cx="86.6" cy="104.4" r="1.4" fill="#fff"/>`;}
  else s+=empty(78,88,68,70,"craft");
  // Kitchen: panelled cabinets with brass pulls, a stove with a steaming pot, a red pan, jars on the counter
  if(has("kitchen")){fx+=P("M282 104 L394 104 L394 158 L282 158 Z","#b8863a")+O("M282 104 L290 104 L290 158 L282 158 Z","#9a6e2c")+P("M280 100 L396 100 L396 106 L280 106 Z","#d8c8a8")+`<path d="M282 112 L394 112" stroke="${K}" stroke-width="2"/>`;
    fx+=P("M290 118 L332 118 L332 152 L290 152 Z","#a0702e")+P("M340 118 L386 118 L386 152 L340 152 Z","#a0702e")+`<rect x="294" y="122" width="34" height="26" rx="2" fill="none" stroke="#7a5222" stroke-width="1.4"/><rect x="344" y="122" width="38" height="26" rx="2" fill="none" stroke="#7a5222" stroke-width="1.4"/>`
      +`<circle cx="327" cy="135" r="2.2" fill="#d4ad55" stroke="${K}" stroke-width="1"/><circle cx="345" cy="135" r="2.2" fill="#d4ad55" stroke="${K}" stroke-width="1"/>`;
    fx+=P("M300 100 L300 94 L338 94 L338 100 Z","#2a2733")+P("M308 94 Q308 80 320 80 Q332 80 332 94 Z","#5b5f6e")+P("M316 80 L324 80 L322 76 L318 76 Z","#3a3f4c")+L("M312 88 Q320 84 328 88",1,"#9aa0ad")+`<path d="M304 94 L306 92 M334 94 L332 92" stroke="#ff8a1f" stroke-width="1.6"/>`;
    fx+=P("M352 92 L370 92 L368 100 L354 100 Z","#d8343c")+L("M370 95 L386 93",2.4,"#3a2416")+P("M374 100 L378 86 L384 86 L388 100 Z","#e8f0f4")+P("M384 100 L386 90 L392 90 L394 100 Z","#c9e8a0");
    live+=`<g class="qt-steam" fill="none" stroke="#f4f2f8" stroke-width="2" stroke-linecap="round"><path d="M314 74 Q310 66 316 60"/><path style="animation-delay:-.8s" d="M320 72 Q324 64 318 56"/><path style="animation-delay:-1.6s" d="M326 74 Q330 66 324 60"/></g>`;}
  else s+=empty(282,86,112,72,"kitchen");
  // Training dummy: burlap with stitches, a straw tuft, a painted target, a nicked post
  if(has("train")){fx+=P("M266 222 L272 222 L272 150 L266 150 Z","#7a4a26")+L("M268 200 l3 2 M268 212 l3 -2",1,"#4e2e16")+P("M254 226 L284 226 L284 233 L254 233 Z","#5a3b26");
    fx+=P("M252 156 L286 156 L282 200 L256 200 Z","#e8c25a")+O("M252 156 L260 156 L262 200 L256 200 Z","#c9a040")+`<path d="M256 168 L282 168 M257 184 L281 184" stroke="#a8862a" stroke-width="2"/>`
      +L("M262 160 l2 3 l2 -3 l2 3 l2 -3 M266 192 l2 3 l2 -3 l2 3",1,"#7a5a1a")+P("M240 160 L298 160 L298 168 L240 168 Z","#7a4a26")+L("M244 164 L294 164",1,"#4e2e16");
    fx+=`<circle cx="269" cy="140" r="14" fill="#e8c25a" stroke="${K}" stroke-width="2.4"/>`+L("M262 136 L266 140 M266 136 L262 140 M272 136 L276 140 M276 136 L272 140",1.8)+L("M263 147 Q269 150 275 147",1.4)
      +L("M260 128 Q262 122 266 126 M270 126 Q273 120 276 126",1.6,"#c9a040")+L("M262 132 Q264 129 268 131",1,"#fff",' opacity=".4"');
    fx+=`<circle cx="269" cy="178" r="8" fill="none" stroke="#e8283c" stroke-width="2.4"/><circle cx="269" cy="178" r="3" fill="#e8283c"/>`;}
  else s+=empty(244,124,52,104,"train");
  // Bed: a carved headboard, a quilted blanket, a plump pillow, little feet
  if(has("bed")){fx+=P("M4 168 L24 168 L24 238 L4 238 Z","#5a3b26")+O("M4 168 L10 168 L10 238 L4 238 Z","#3e2818")+P("M6 164 Q14 156 22 164 Z","#7a4a26")+L("M8 180 L20 180 M8 216 L20 216",1.2,"#7a5236");
    fx+=P("M14 196 L124 196 L124 230 L14 230 Z","#7a4a26")+grain(18,122,[206,220],"#5a3b26")+P("M18 186 L122 186 L122 204 L18 204 Z","#f4f2f8");
    fx+=P("M22 180 Q22 170 33 170 L52 170 Q61 170 61 180 L61 192 L22 192 Z","#ffffff")+L("M28 178 Q40 174 54 178",1,"#c9cdd6");
    fx+=P("M54 186 L124 186 Q128 200 124 214 L54 214 Q50 200 54 186 Z","#6b4aa8")+O("M54 206 L124 206 Q126 210 124 214 L54 214 Q52 210 54 206 Z","#4e3488");
    fx+=`<path d="M70 186 L70 214 M88 186 L88 214 M106 186 L106 214 M54 196 L124 196" stroke="#8a6ac8" stroke-width="1.4"/>`+[[62,191],[79,191],[97,191],[115,191],[62,205],[79,205],[97,205],[115,205]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.2" fill="#d4ad55"/>`).join("");
    fx+=P("M116 230 L124 230 L124 240 L116 240 Z","#5a3b26")+P("M14 230 L22 230 L22 240 L14 240 Z","#5a3b26");}
  else s+=empty(8,168,118,70,"bed");
  // Bath: a clawfoot tub with a rolled rim, brass taps and a towel
  if(has("bath")){fx+=P("M298 198 L394 198 Q396 236 352 238 L340 238 Q296 236 298 198 Z","#f4f2f8")+O("M300 202 Q300 230 330 236 Q310 226 308 202 Z","#d5d9e2")+P("M296 194 L396 194 L396 200 L296 200 Z","#e6e9f0");
    fx+=P("M306 236 L312 236 L310 245 L303 245 Z","#d4ad55")+P("M382 236 L388 236 L391 245 L384 245 Z","#d4ad55");
    fx+=P("M386 186 L390 168 L398 168 L396 186 Z","#c9cdd6")+P("M376 192 L380 178 L386 178 L384 192 Z","#d4ad55")+P("M300 200 L314 200 L314 222 Q307 226 300 222 Z","#e8283c")+L("M302 206 L312 206 M302 212 L312 212",1,"#fff");
    fx+=L("M372 204 Q380 214 376 228",2,"#fff",' opacity=".6"');
    live+=`<g class="qt-bub">${[[312,188,6],[326,184,8],[342,188,6],[358,183,9],[376,188,6],[334,176,4],[366,174,3]].map(([x,y,r],i)=>`<circle style="animation-delay:-${i*.4}s" cx="${x}" cy="${y}" r="${r}" fill="#e8f6ff" stroke="${K}" stroke-width="1.6"/>`).join("")}</g>`
      +[[310,186],[324,181],[356,180]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`).join("");}
  else s+=empty(296,170,100,72,"bath");
  // The rug the owner stands on: patterned, with a border and tassels
  s+=`<ellipse cx="196" cy="212" rx="96" ry="23" fill="#2a1420" opacity=".5"/>`;
  const rug=`<ellipse cx="196" cy="212" rx="92" ry="22" fill="#8a2e4a" stroke="${K}" stroke-width="2.4"/><ellipse cx="196" cy="212" rx="74" ry="15" fill="none" stroke="#d4ad55" stroke-width="1.6" stroke-dasharray="4 3"/>`
    +`<ellipse cx="196" cy="212" rx="50" ry="9" fill="#6a1e38" stroke="#d8b04a" stroke-width="1.2"/><path d="M180 212 L196 207 L212 212 L196 217 Z" fill="#d8b04a" opacity=".85"/>`
    +[-1,1].map(d=>[0,1,2,3,4].map(i=>L(`M${196+d*92} ${208+i*2} l${d*5} 0`,1.2,"#d8b04a")).join("")).join("");
  s+=`<g filter="url(#${u}fx)">${rug}${fx}</g>${live}`;
  // the sconce: an iron bracket, a candle and a flickering flame, with its light falling across the room
  s+=P("M264 40 L272 40 L272 48 L264 48 Z","#3a3f4c")+P("M266 30 L270 30 L270 40 L266 40 Z","#f4ead0")+`<path class="qt-gem" d="M268 21 Q264 26 268 30 Q272 26 268 21 Z" fill="#ffb04a" stroke="${K}" stroke-width="1"/>`;
  s+=`<rect width="400" height="250" fill="url(#${u}l)"/>`;
  // The owner, standing on the rug
  const avs=Array.isArray(av)?av.filter(Boolean):av?[av]:[];
  // One owner stands on the rug; a hall crowd fans out between the bed and the dummy, in two rows past three
  const n=avs.length,rows=n<=3?[avs]:[avs.slice(0,Math.ceil(n/2)),avs.slice(Math.ceil(n/2))];
  rows.forEach((row,ri)=>{const back=n>3&&ri===0,w=n===1?98:n<=3?84:back?64:76,feet=n===1?219:n<=3?229:back?210:238,h=w*1.4;
    row.forEach((a,i)=>{const c=n===1?194:row.length===1?186:(back?148:140)+i*((back?224:232)-(back?148:140))/(row.length-1);
      s+=a.replace(/^<svg viewBox="0 0 300 420"/,`<svg x="${(c-w/2).toFixed(1)}" y="${(feet-h*.93).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" viewBox="0 0 300 420"`);});});
  return s+`<rect width="400" height="250" fill="url(#${u}v)" pointer-events="none"/></svg>`;
}
function skullIcon(x,y,r){return `<g><path d="M${x-r} ${y} Q${x-r} ${y-r*1.2} ${x} ${y-r*1.2} Q${x+r} ${y-r*1.2} ${x+r} ${y} L${x+r*.6} ${y+r*.5} L${x+r*.6} ${y+r} L${x-r*.6} ${y+r} L${x-r*.6} ${y+r*.5} Z" fill="#f4f2f8" stroke="#15131c" stroke-width="1.2"/><circle cx="${x-r*.38}" cy="${y-r*.1}" r="${r*.26}" fill="#15131c"/><circle cx="${x+r*.38}" cy="${y-r*.1}" r="${r*.26}" fill="#15131c"/></g>`;}
function crownIcon(){return `<path d="M0 10 L0 2 L4 6 L8 0 L12 6 L16 2 L16 10 Z" fill="#d4ad55" stroke="#15131c" stroke-width="1.2"/>`;}
/* The hero without the dungeon set, for standing in other rooms. */
/* A crawler's face in a coin-sized ring, for map markers: the bare avatar cropped to the head (flat style, no
   lighting, so a map full of them stays cheap). Cached per look. */
const headCache=new Map();
function headToken(eq,cx,cy,r,ring,id){let art=headCache.get(JSON.stringify(eq));
  if(art==null){try{art=avatarSVG(Object.assign({},eq,{bare:true,style:"flat",pose:"ready"})).replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"");}catch(e){art="";}headCache.set(JSON.stringify(eq),art);if(headCache.size>30)headCache.delete(headCache.keys().next().value);}
  const k="ht"+id,sc=(2*r/104).toFixed(4);
  return `<defs><clipPath id="${k}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs><circle cx="${cx}" cy="${cy}" r="${r+2.6}" fill="${ring}" stroke="#111" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#2b2440"/>
<g clip-path="url(#${k})"><g transform="translate(${cx-r} ${cy-r}) scale(${sc}) translate(-98 -30)">${art}</g></g><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#111" stroke-width="1.6"/>`;}
function bareAvatar(eq){try{return avatarSVG(Object.assign({},eq,{bare:true}));}catch(e){return "";}}
/* Your avatar reacts: a victory pose for 10 minutes after a boss kill, a rival knocked out or a level-up; winded
   below 30% HP. Otherwise (mobs and rivals included) your chosen pose and face; the look editor says when a
   reaction is showing instead. */
function myMood(){const p=player;if(!p||!playerExists)return {};
  const sig=C(p,"bossKills")+C(p,"rivalKills")+C(p,"rivalKOs")+levelInfo(p.xp||0).L;
  if(ui.winSig==null)ui.winSig=sig;else if(sig>ui.winSig){ui.winSig=sig;ui.winAt=Date.now();}
  if(ui.winAt&&Date.now()-ui.winAt<10*6e4)return {pose:"victory",expr:"happy"};
  if(p.hp<maxHp(p)*.3)return {pose:"hurt",expr:"hurt"};
  if((p.mobs||[]).length||p.rival)return {threat:true}; // only your pet reacts: it hisses at whatever's on you
  return {};}
function moodNote(){const m=myMood();if(m.pose==="victory")return "You're celebrating a big win, so your Hero tab shows the victory pose and a grin for a few more minutes. Your pose and face come back after that.";
  if(m.pose==="hurt")return "You're below 30% HP, so your Hero tab shows you winded with a worried face until you heal. Your pose and face come back after that.";return "";}
function myAvatarEq(){const a=activePet();return Object.assign({},wearing(player),player.look?{look:player.look}:{},rcLook(player),myMood());}
/* The Portal card in the Safe Room tab. */
function qtSafeBox(){
  const q=player.quarters,n=q?Object.keys(q.up||{}).length:0,vis=qtVisitable();
  return `<div class="safebox wide qtbox"><div class="label">Portal · Personal Quarters</div>
    <div class="qt-mini">${quartersSVG(q?Object.keys(q.up||{}):[],"",null,false)}</div>
    <p>${q?`Your own private room. ${n} of ${QT_UP.length} upgrades installed.`:`A private room of your own, through the portal. ${QT_REALTOR}, Dungeon Realtor, is selling: ${QT_PRICE.toLocaleString()} gold${(player.deeds||0)?", or use your Deed Coupon":""}.`}</p>
    <div class="qt-acts"><button class="btn gold" type="button" id="qtOpen">${q?"Step through the portal":"Talk to the realtor"}</button>
    ${inHall()?`<button class="btn sm" type="button" id="qtHallOpen">Enter the Communal Hall</button>`:""}
    ${vis.map(([uid,c])=>`<button class="btn ghost sm" type="button" data-qtvisit="${esc(uid)}">Visit ${esc(c.name||"crewmate")}</button>`).join("")}</div></div>`;}
function qtVisitable(){if(!party||!party.cards)return [];const me=myUid();
  return partyMembers().filter(u=>u!==me).map(u=>[u,party.cards[u]]).filter(([u,c])=>c&&c.qt&&(c.qt.g||[]).includes(me));}
function openQt(host){if(host||player.quarters)portalSound();ui.qt={host:host||null};renderQt();}
function portalSound(){if(!clip("portal",.6))SFX.play("reveal","magical");}
function hallSound(){if(!clip("hall-enter",.85))SFX.play("tick");}
function enterHall(){hallSound();ui.qt={hall:true};renderQt();}
function closeQt(){ui.qt=null;const o=$("qtWrap");if(o)o.remove();}
function renderQt(){
  if(!ui.qt){const o=$("qtWrap");if(o)o.remove();return;}
  let o=$("qtWrap");if(!o){o=document.createElement("div");o.id="qtWrap";o.className="gearwrap";document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o)closeQt();});}
  const host=ui.qt.host,c=host&&party&&party.cards[host];let body="",title="";
  if(ui.qt.hall){
    const mates=hallMates();if(!mates.length){ui.qt={host:null};return renderQt();}
    const all=[[myUid(),myCard()]].concat(mates),up=[...new Set([].concat(...all.map(([u,x])=>(x.qt&&x.qt.up)||[])))];
    const avs=all.slice(0,6).map(([u,x])=>bareAvatar(Object.assign({},x.wear||{},x.look?{look:x.look}:{},rcLook(x))));
    const tr=all.reduce((a,[u,x])=>{const t=(x.qt&&x.qt.tr)||{};return {k:a.k+(t.k||0),ko:a.ko+(t.ko||0),b:a.b+(t.b||0),r:t.r&&(!a.r||t.r<a.r)?t.r:a.r};},{k:0,ko:0,b:0,r:null});
    const act=hallActiveToday(),names=all.map(([u,x])=>u===myUid()?"You":esc(x.name||"Crawler"));
    const who=k=>all.filter(([u,x])=>((x.qt&&x.qt.up)||[]).includes(k)).map(([u,x])=>u===myUid()?"you":esc(x.name||"Crawler"));
    const fx={bed:l=>`Heals ${l===1?10:5}% of your max HP each morning.`,kitchen:l=>l===1?"Cook once a day for +5% XP (your own kitchen).":"A hot meal every day: +2.5% XP, no cooking needed.",
      bath:l=>l===1?"Your pet never sulks; +15% bond.":"Your pet takes twice as long to sulk; +7.5% bond.",train:l=>`+${l===1?10:5}% XP on the stat you train.`,
      craft:l=>(l===1?"The full workbench: salvage, craft, masterwork and fuse.":"Use their workbench: materials cost 50% more and fusing takes 5 items.")+(twinShop()?` Twin workshops: ${hallStudios()} studios here, so everyone's materials cost 15% less.`:" With 2 or more studios in the hall, everyone's materials cost 15% less."),screen:l=>`+${l===1?10:5}% viewers from quests.`,trophy:()=>"Everyone's trophies, on one wall."};
    title="The Communal Hall";
    body=`<div class="qt-scene">${quartersSVG(up,avs,tr,false)}</div>
      <div class="qt-hallbar${act>=2?" on":""}">${act>=2?`🔥 Hall bonus on: ${act} of ${all.length} of you have finished a quest today. +5% XP for everyone in the hall.`:`Hall bonus: when 2 or more of you finish a quest on the same day, everyone here gets +5% XP. ${act} of ${all.length} so far today.`}</div>
      ${(player.boxes||[]).length?`<div class="label">Your loot boxes</div><div class="boxes">${boxListHTML()}</div>`:""}
      <div class="muted" style="font-size:14px">In the hall: ${names.join(", ")}. Upgrades you own work at full strength; ones only a hallmate owns work for you at half strength.</div>
      <div class="label">Shared upgrades</div>
      ${QT_UP.map(u=>{const l=qtLvl(u.k),w=who(u.k);let extra="";
        if(u.k==="train"&&l===.5){const t2=(player.quarters.train||{});extra=`<div class="qt-stats">${Object.keys(STATS).map(k=>`<button type="button" class="chipbtn${t2.stat===k?" on":""}" data-qttrain="${k}">${STATS[k].n}</button>`).join("")}</div>`;}
        if(u.k==="craft"&&l===.5)extra=`<div class="qt-stats"><button type="button" class="btn sm gold" data-qtbench>Use the workbench</button></div>`;
        return `<div class="qt-row${l?" own":""}"><div><b>${u.n}</b> <span class="muted">${w.length?"· "+w.join(", "):""}</span><div class="muted">${l?fx[u.k](l):"Nobody in the hall has one yet."}</div>${extra}</div><span class="qt-on">${l===1?"Full":l?"Half":"–"}</span></div>`;}).join("")}
      ${up.includes("trophy")?`<div class="qt-troph">Hall trophies: ☠ ${tr.k} · 💫 ${tr.ko} · 🗡 ${tr.b} bosses · 👑 best rank ${tr.r?"#"+tr.r:"–"}</div>`:""}`;
  }else if(host){
    if(!c||!c.qt||!(c.qt.g||[]).includes(myUid())){closeQt();toast("That door's locked now.");return;}
    const up=c.qt.up||[],eq=Object.assign({},c.wear||{},c.look?{look:c.look}:{},rcLook(c));title=`${c.name||"Crawler"}'s Quarters`;
    body=`<div class="qt-scene">${quartersSVG(up,bareAvatar(eq),c.qt.tr,false)}</div>
      <p class="muted">You're a guest. ${up.length?`They've installed: ${up.map(k=>QT_UP.find(z=>z.k===k)).filter(Boolean).map(z=>z.n).join(", ")}.`:"It's a little bare in here. Don't say anything."}</p>
      ${up.includes("trophy")&&c.qt.tr?`<div class="qt-troph">${(()=>{const T=c.qt.tr,pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`;return `☠ ${pl(T.k||0,"kill")} · 💫 ${pl(T.ko||0,"knockout")} · 🗡 ${pl(T.b||0,"boss")}`.replace("bosss","bosses")+` · 👑 best rank ${T.r?"#"+T.r:"–"}`;})()}</div>`:""}
      ${up.includes("kitchen")?`<div class="qt-row"><div><b>Kitchen</b><div class="muted">Cook a meal here: +5% XP on every quest until ${DAY_END_TXT} One meal a day, anywhere.</div></div><button class="btn gold sm" type="button" id="qtCookHost"${ateToday()?" disabled":""}>${ateToday()?"Already ate today":"Cook here"}</button></div>`:""}`;
  }else if(!hasQt()){
    title="Mortimer Plinth, Dungeon Realtor";const deed=(player.deeds||0)>0;
    body=`<div class="qt-scene">${quartersSVG([],"",null,false)}</div>
      <div class="qt-realtor"><b>${QT_REALTOR}:</b> “${esc(spick(Math.random,QT_PITCH))}”</div>
      <p>Your own room behind the portal: private, permanent, and yours to upgrade with a bed, kitchen, bath, training room, crafting studio, quest screen and trophy wall. Each upgrade does something real.</p>
      <div class="qt-row"><div><b>Personal Quarters</b><div class="muted">${deed?"You have a Deed Coupon: this one's free.":`${QT_PRICE.toLocaleString()} gold · you have ${player.gold.toLocaleString()}`}</div></div>
        <button class="btn gold" type="button" id="qtBuy"${!deed&&player.gold<QT_PRICE?" disabled":""}>${deed?"Use Deed Coupon":"Buy"}</button></div>
      ${!deed&&player.gold<QT_PRICE?`<p class="muted" style="font-size:14px">About ${Math.ceil((QT_PRICE-player.gold)/12)} more medium quests' worth of gold. Deed Coupons sometimes turn up in Gold and Celestial boxes, and the weekly #1 rankings prize.</p>`:""}`;
  }else{
    const q=player.quarters,up=Object.keys(q.up||{});title="Your Quarters";
    const row=u=>{const own=qtHas(u.k);let act="";
      if(!own)act=`<button class="btn gold sm" type="button" data-qtup="${u.k}"${player.gold<u.price?" disabled":""}>${u.price.toLocaleString()}g</button>`;
      else if(u.k==="kitchen")act=`<button class="btn sm" type="button" id="qtCook"${ateToday()?" disabled":""}>${ateToday()?"Ate today":"Cook"}</button>`;
      else act=`<span class="qt-on">Installed</span>`;
      let extra="";
      if(own&&u.k==="train"){const tr=q.train||{};extra=`<div class="qt-stats">${Object.keys(STATS).map(k=>`<button type="button" class="chipbtn${tr.stat===k?" on":""}" data-qttrain="${k}">${STATS[k].n}</button>`).join("")}</div>`;}
      if(own&&u.k==="craft"){extra=`<div class="qt-stats"><button type="button" class="btn sm gold" data-qtbench>Open the workbench</button></div>`;}
      if(own&&u.k==="screen"){const rq=(player.rvq||[]);const eps=(player.episodes||[]).slice(0,4);
        extra=`<div class="muted" style="font-size:14px">${rq.length?"Rematches coming: "+rq.map(x=>`${esc(x.n)}${x.psy?" ☠":""} (${fmtDue(x.due)})`).join(", "):"No rivals are planning a rematch."}</div>${eps.length?`<div class="qt-stats">${eps.map(e=>`<button type="button" class="chipbtn" data-qtep="${esc(e.id)}">▶ Ep. ${e.no}</button>`).join("")}</div>`:""}`;}
      return `<div class="qt-row${own?" own":""}"><div><b>${u.n}</b><div class="muted">${u.d}</div>${extra}</div>${act}</div>`;};
    const crew=party?partyMembers().filter(u=>u!==myUid()):[];
    body=`<div class="qt-scene">${quartersSVG(up,bareAvatar(myAvatarEq()),qtCard().tr,true)}</div>
      <div class="muted" style="font-size:14px">Purse: ${player.gold.toLocaleString()} gold</div>
      ${(player.boxes||[]).length?`<div class="label">Loot boxes</div><div class="boxes">${boxListHTML()}</div>`:""}
      <div class="label">Upgrades</div>${QT_UP.map(row).join("")}
      <div class="label">Communal Hall</div>
      <div class="qt-row${q.cj?" own":""}"><div><b>${q.cj?"Conjoined":"Conjoin your quarters"}</b><div class="muted">${q.cj?(inHall()?`Sharing a hall with ${hallMates().map(([u,c])=>esc(c.name||"Crawler")).join(", ")}. Their upgrades work for you at half strength, yours for them.`:"Waiting for a crewmate with quarters to conjoin too.")
          :party?"Join your quarters to any crewmates who conjoin theirs. Every upgrade in the hall works for everyone at half strength, and on days 2+ of you finish a quest, the whole hall gets +5% XP.":"Join a party to share a Communal Hall."}</div></div>
        ${party?`<button class="btn sm ${q.cj?"ghost":"gold"}" type="button" id="qtConjoin">${q.cj?"Leave hall":"Conjoin"}</button>`:""}</div>
      ${inHall()?`<button class="btn sm" type="button" id="qtToHall">Walk into the Communal Hall</button>`:""}
      <div class="label">Guest list</div>
      ${crew.length?`<div class="muted" style="font-size:14px">Private by default. Guests can visit from their Safe Room, see your trophies and cook in your kitchen.</div><div class="qt-stats">${crew.map(u=>{const on=(q.guests||[]).includes(u);return `<button type="button" class="chipbtn${on?" on":""}" data-qtguest="${esc(u)}" aria-pressed="${on}">${on?"✓ ":""}${esc(memberName(u))}</button>`;}).join("")}</div>`
        :`<div class="muted" style="font-size:14px">Join a party to invite guests.</div>`}`;
  }
  o.innerHTML=`<div class="geardlg inspdlg qtdlg" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="gearhead"><h2>${esc(title)}</h2><button class="btn ghost sm" type="button" id="qtClose">Close</button></div>${body}</div>`;
  $("qtClose").onclick=closeQt;
  const on=(id,f)=>{const x=$(id);if(x)x.onclick=f;};
  on("qtBuy",qtBuy);on("qtCook",()=>qtCook(null));on("qtConjoin",qtConjoin);on("qtToHall",enterHall);on("qtCookHost",()=>qtCook(host));
  o.querySelectorAll("[data-qtup]").forEach(b=>b.onclick=()=>qtUpgrade(b.dataset.qtup));
  o.querySelectorAll("[data-qttrain]").forEach(b=>b.onclick=()=>qtTrain(b.dataset.qttrain));
  o.querySelectorAll("[data-qtfuse]").forEach(b=>b.onclick=()=>qtFuse(b.dataset.qtfuse));
  o.querySelectorAll("[data-qtbench]").forEach(b=>b.onclick=()=>{craftSound();openBench();});
  o.querySelectorAll("[data-qtguest]").forEach(b=>b.onclick=()=>qtGuest(b.dataset.qtguest));
  o.querySelectorAll("[data-openbox]").forEach(b=>b.onclick=()=>{openBox(b.dataset.openbox);const v=document.querySelector(".victory");if(v)v.style.zIndex=50;renderQt();});
  o.querySelectorAll("[data-qtep]").forEach(b=>b.onclick=()=>{closeQt();playEpisode(b.dataset.qtep);});
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.qt)closeQt();});
/* ---------- Crafting ----------
   Everything runs through the Crafting Studio in your Personal Quarters (or a hallmate's, at half strength:
   materials cost 50% more and fusion takes 5 spares). Salvage gear you aren't wearing into materials; craft a
   chosen slot at a chosen rarity; masterwork gear you own (up to ★★★, each +20% to its bonus). Every action earns
   crafting XP; levels unlock rarer recipes and trim gold costs. Clockwork Golems and Chore Druids learn 50% faster.
   player.mats = {scrap, ess, star}; player.craft = {xp}; player.mw = {itemId: stars}. Uniques stay drop-only. */
const MATS={scrap:{n:"Scrap",ic:"⚙"},ess:{n:"Essence",ic:"✨"},star:{n:"Starshard",ic:"💠"}};
/* A small tappable item icon for the workbench lists: hover shows its stats, tap opens the close-up */
function benchIco(it,ctx,cls){const s=mwOf(player,it.id),own=player.owned.includes(it.id);
  return `<button type="button" class="salv-ico invcell r-${it.rar}${cls?" "+cls:""}"${it.rar!=="magical"?` style="background:${RAR_BG[it.rar]}"`:""} data-zitem="${it.id}"${ctx?` data-zctx="${ctx}"`:""} title="${esc(it.n+" ("+RARITY[it.rar].n+" "+SLOT_NAME[it.slot]+")\n"+itemLines(it).join("\n")+(own?"":"\nNot in your collection yet")+"\nTap to look closer")}" aria-label="${esc(it.n)}: see its stats">${tierIcon(it.id,it.rar)}${s?`<span class="mwbadge" aria-hidden="true">${"★".repeat(s)}</span>`:""}${own?"":`<span class="newdot" aria-hidden="true">new</span>`}</button>`;}
/* The result of a craft or fusion, shown like a loot-box prize so it can't slip by */
function craftReveal(it,r,verb,lead){
  document.querySelectorAll(".victory").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory";ov.style.zIndex=50;const rar=it.rar;
  const note=r==="new"?"Added to your backpack.":r==="kept"?`You already own one: this one went in your backpack as a spare (you have ${1+spareN(it.id)}).`:`You already own one, so this copy sold for ${r} gold.`;
  ov.innerHTML=`<div class="vcard" role="status" aria-live="assertive"><div class="label vkicker">${esc(verb)} at the workbench</div>
    <div class="reveal show" style="color:${RAR_GLOW[rar]||"#d4ad55"}"><div class="muted" style="font-size:14px">${esc(lead)}</div>
      <div class="ico">${lootIconSVG(it.id)}</div><div class="rar rar-${rar}">${RARITY[rar].n}${r==="new"?" · new!":" · duplicate"}</div>
      <div class="rname">${esc(it.n)}</div><ul class="tstats" style="text-align:left">${itemLines(it).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>
      <div class="muted" style="font-size:14px">${esc(note)}</div>
      <div class="acts">${r==="new"?`<button class="btn gold" type="button" data-cequip>Equip</button>`:""}<button class="btn" type="button" data-cclose>Nice</button></div></div></div>`;
  document.body.appendChild(ov);try{coreSnd.reveal(rar);}catch(e){}
  const close=()=>{ov.classList.add("out");setTimeout(()=>ov.remove(),300);document.removeEventListener("keydown",onKey);};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{if(e.target.closest("[data-cequip]")){equip(it.slot,it.id);toast(`Equipped ${it.n}.`);renderBench();close();return;}
    if(e.target.closest("[data-cclose]")||!e.target.closest(".vcard"))close();});
  const b=ov.querySelector("[data-cequip]")||ov.querySelector("[data-cclose]");if(b)b.focus();
}
/* One more tap before anything gets used up: fusing, crafting and salvaging from the workbench or backpack ask first */
function confirmFuse(rar){const need=qtFuseN(),sp=qtSpares(rar);if(sp.length<need)return;
  sp.sort((a,b)=>(b.spare?1:0)-(a.spare?1:0)||spareN(b.id)-spareN(a.id)||mwOf(player,a.id)-mwOf(player,b.id));
  const use=sp.slice(0,need).map(x=>itemOf(x.id));
  zoomCard({kind:"confirm",title:"Fuse these?",art:`<div class="bench-designs confirm-row">${use.map(it=>benchIco(it,"fuse")).join("")}</div>`,
    sub:`These ${need} ${crN(rar)} items will be used up to make <b>one random ${crN(QT_NEXT[rar])} item</b>.`,
    body:`<ul class="tstats">${use.map(it=>`<li><span class="rar-${it.rar}">${esc(it.n)}</span>${spareN(it.id)?" (a spare)":" (your only copy)"}${mwOf(player,it.id)&&!spareN(it.id)?` · loses ${"★".repeat(mwOf(player,it.id))}`:""}</li>`).join("")}</ul>`,
    acts:[{label:"Fuse",gold:true,fn:()=>{qtFuse(rar);renderBench();}},{label:"Cancel",fn:()=>{}}]});
  wireZoomIcons();}
function confirmCraft(slot,rar){const R=RECIPES[rar];if(!R)return;const c=scaleCost(R.c),g=goldCost(R.g);
  zoomCard({kind:"confirm",title:`Craft ${crN(rar)} ${SLOT_NAME[slot]}?`,art:`<div class="bench-designs confirm-row">${ITEMS.filter(i=>i.slot===slot&&i.rar===rar&&!i.base&&!i.craft).slice(0,8).map(it=>benchIco(it,"design")).join("")}</div>`,
    sub:`Costs <b>${matTxt(c)}${g?` + ${g}g`:""}</b>. You'll get one of these at random, favouring ones you don't own.`,
    acts:[{label:"Craft",gold:true,fn:()=>craftItem(slot,rar)},{label:"Cancel",fn:()=>{}}]});
  wireZoomIcons();}
function confirmSalvage(id){const it=itemOf(id);if(!it||!canSalvage(id))return;const sp=spareN(id),s=mwOf(player,id),best=bestOwned(player,it.slot);
  zoomCard({kind:"confirm",title:`Salvage ${it.n}?`,art:`<div class="bench-designs confirm-row">${benchIco(it,"salv")}</div>`,
    sub:`${sp?"One spare copy":"Your only copy"} becomes <b>${matTxt(SALVAGE[it.rar])}</b>.`,
    body:`${!sp&&s?`<div class="rv-psy" style="color:var(--gold)">⚠ It's masterworked ${"★".repeat(s)}; the stars are lost.</div>`:""}${!sp&&best&&best.id===id?`<div class="rv-psy" style="color:var(--gold)">⚠ This is giving your active bonus in its slot.</div>`:""}`,
    acts:[{label:"Salvage",gold:true,fn:()=>salvage(id)},{label:"Cancel",fn:()=>{}}]});
  wireZoomIcons();}
/* Icons inside a confirm card open their own close-up (stacked on top) */
function wireZoomIcons(){const w=$("zoomWrap");if(!w)return;w.querySelectorAll("[data-zitem]").forEach(b=>b.onclick=e=>{e.stopPropagation();zoomItem(b.dataset.zitem,"view");});}
function craftSound(){if(!clip("crafting",.85))SFX.play("kill");}
const matN=k=>((player&&player.mats)||{})[k]||0;
function addMat(k,n){player.mats=Object.assign({},player.mats||{});player.mats[k]=Math.max(0,(player.mats[k]||0)+n);}
const matTxt=c=>Object.entries(c).filter(([k,v])=>v&&MATS[k]).map(([k,v])=>`${MATS[k].ic} ${v} ${MATS[k].n}`).join(" + ");
const SALVAGE={common:{scrap:2},uncommon:{scrap:4},rare:{ess:2},epic:{ess:4},legendary:{star:1,ess:4}};
const SALV_XP={common:5,uncommon:10,rare:20,epic:35,legendary:60};
const RECIPES={uncommon:{c:{scrap:8},g:50,lv:1,xp:20},rare:{c:{scrap:6,ess:4},g:120,lv:2,xp:40},epic:{c:{ess:10},g:250,lv:4,xp:80},legendary:{c:{ess:12,star:2},g:500,lv:6,xp:150}};
const MW_SLOTS=["weapon","armor","head","cape","gloves","boots"],MW_MAX=3;
/* The game shows two tiers as "Legendary"; at the workbench the top one is marked ✦ so recipes and fusions read clearly */
const crN=r=>r==="legendary"?"Legendary ✦":RARITY[r].n;
const RAR_IX={common:0,uncommon:1,rare:2,epic:3,legendary:4,magical:5};
function mwCost(it,s){const c={common:{scrap:4*s},uncommon:{scrap:6*s},rare:{ess:4*s},epic:{ess:8*s},legendary:{ess:10*s,star:s>2?2:1},magical:{ess:10*s,star:s}}[it.rar]||{scrap:4*s};
  return {c,g:20*s*(RAR_IX[it.rar]+1)};}
const mwOf=(p,id)=>(((p||player)||{}).mw||{})[id]||0;
/* An item's numeric bonus, with masterwork stars applied */
const bonusOf=(it,p)=>it?(it.bonus||0)*(1+.2*mwOf(p,it.id)):0;
const hpOf=(it,p)=>Math.round((it.hp||0)*(1+.2*mwOf(p,it.id)));
const craftLvXp=L=>30*L*(L-1); // total XP to reach level L: 0, 60, 180, 360, 600, 900...
function craftLevel(p){const x=(((p||player).craft)||{}).xp||0;let L=1;while(L<10&&x>=craftLvXp(L+1))L++;return L;}
const craftXpMul=()=>1+((player.race==="golem")?.5:0)+((player.cls==="druid")?.5:0);
function craftXp(n){const before=craftLevel();player.craft=Object.assign({},player.craft||{});player.craft.xp=(player.craft.xp||0)+Math.round(n*craftXpMul());
  const after=craftLevel();if(after>before){bump("craftLevels");setTimeout(()=>toast(`<span class="big">Crafting level ${after}</span> ${after===2?"Rare recipes unlocked. ":after===4?"Legendary recipes unlocked. ":after===6?"Legendary ✦ recipes unlocked. ":""}Gold costs at the workbench are now ${Math.round(craftDisc()*100)}% off.`,"lvl"),500);}}
const craftDisc=()=>Math.min(.25,.05*(craftLevel()-1));
/* 1 = your own studio, .5 = a hallmate's, 0 = none */
const craftAccess=()=>{try{return qtLvl("craft");}catch(e){return 0;}};
/* Twin workshops: 2+ studios in your Communal Hall cut everyone's material costs by 15% */
function hallStudios(){try{if(!inHall())return 0;return (qtHas("craft")?1:0)+hallMates().filter(([u,c])=>(c.qt.up||[]).includes("craft")).length;}catch(e){return 0;}}
const twinShop=()=>hallStudios()>=2;
const craftMatMul=()=>(craftAccess()===1?1:1.5)*(twinShop()?.85:1);
const scaleCost=c=>{const m=craftMatMul(),o={};for(const k of Object.keys(c))o[k]=Math.ceil(c[k]*m);return o;};
const goldCost=g=>Math.round(g*(1-craftDisc()));
const canPay=(c,g)=>Object.entries(c).every(([k,v])=>matN(k)>=v)&&player.gold>=(g||0);
function pay(c,g){for(const [k,v] of Object.entries(c))addMat(k,-v);player.gold-=g||0;}
/* What you could salvage: spares first, then gear you own but aren't wearing. Never worn, never Unique. */
function salvageable(){const worn=new Set(Object.values(wearing(player)).filter(Boolean)),out=[];
  for(const it of ITEMS){if(it.base||it.rar==="magical"||!SALVAGE[it.rar])continue;const sp=spareN(it.id),own=player.owned.includes(it.id);
    if(sp>0)out.push({it,spare:true,n:sp});else if(own&&!worn.has(it.id))out.push({it,spare:false,n:1});}
  return out.sort((a,b)=>RAR_IX[a.it.rar]-RAR_IX[b.it.rar]);}
function canSalvage(id){const it=itemOf(id);if(!it||!craftAccess()||it.base||it.rar==="magical"||!SALVAGE[it.rar])return false;
  if(spareN(id)>0)return true;return player.owned.includes(id)&&!Object.values(wearing(player)).includes(id);}
function salvage(id,quiet){if(!canSalvage(id))return false;const it=itemOf(id);
  const wasSpare=spareN(id)>0;if(!takeItem(id))return false;if(!wasSpare&&player.mw&&player.mw[id]){player.mw=Object.assign({},player.mw);delete player.mw[id];}
  const y=SALVAGE[it.rar];for(const [k,v] of Object.entries(y))addMat(k,v);craftXp(SALV_XP[it.rar]);bump("salvaged");craftSound();
  pushEvent(`Salvaged ${it.n} for ${matTxt(y)}`);
  if(!quiet){persist();render();renderBench();toast(`Salvaged ${esc(it.n)}: ${matTxt(y)}.`);}
  return true;}
/* Workbench-only patterns (v3.29.0): one exact item each, at a fixed cost by rarity. Uniques need crafting level 8. */
const CRAFT_ONLY={common:{c:{scrap:6},g:40,lv:1,xp:15},uncommon:{c:{scrap:12},g:90,lv:1,xp:30},rare:{c:{scrap:8,ess:6},g:180,lv:2,xp:50},
  epic:{c:{ess:14},g:350,lv:4,xp:100},legendary:{c:{ess:16,star:3},g:650,lv:6,xp:180},magical:{c:{ess:20,star:5},g:1200,lv:8,xp:300}};
const WEEKLY=()=>ITEMS.filter(i=>i.weekly);
// this week's pattern: the same for everyone in a week, a different one each week, cycling through all eight
function weeklyPattern(){const W=WEEKLY();if(!W.length)return null;const n=Math.round(daysBetween("2026-01-05",weekOf(today()))/7);return W[((n%W.length)+W.length)%W.length];}
const PATTERNS=()=>ITEMS.filter(i=>i.craft&&!i.weekly).sort((a,b)=>RAR_IX[a.rar]-RAR_IX[b.rar]);
function confirmPattern(id){const it=itemOf(id),R=it&&CRAFT_ONLY[it.rar];if(!R)return;const c=scaleCost(R.c),g=goldCost(R.g);
  zoomCard({kind:"confirm",title:`Make ${it.n}?`,art:`<div class="bench-designs confirm-row">${benchIco(it,"design")}</div>`,
    sub:`${esc(itemLines(it).join(" · "))}<br>Costs <b>${matTxt(c)}${g?` + ${g}g`:""}</b>. Workbench-only: it never drops from boxes or bosses.`,
    acts:[{label:"Make it",gold:true,fn:()=>craftPattern(id)},{label:"Cancel",fn:()=>{}}]});}
function craftPattern(id){const it=itemOf(id),R=it&&it.craft&&CRAFT_ONLY[it.rar];if(!R||!craftAccess())return;
  if(it.weekly&&(weeklyPattern()||{}).id!==it.id){toast("That pattern has left the bench for now. It comes back in a later week.","bad");return;}
  if(craftLevel()<R.lv){toast(`Reach crafting level ${R.lv} to make ${crN(it.rar)} patterns.`,"bad");return;}
  const c=scaleCost(R.c),g=goldCost(R.g);if(!canPay(c,g)){toast("You don't have the materials and gold for that yet.","bad");return;}
  pay(c,g);const r=receiveItem(it.id);craftXp(R.xp);bump("crafted");bump("patterns");craftSound();pushEvent(`Made ${RARITY[it.rar].n} ${it.n} at the workbench`);
  if(r==="new"&&["epic","legendary","magical"].includes(it.rar))partyPost("loot",`made a ${RARITY[it.rar].n} ${it.n} at the workbench`);
  persist();render();renderBench();
  craftReveal(it,r,"Made",`Workbench-only ${crN(it.rar)} ${SLOT_NAME[it.slot].toLowerCase()}, from your own pattern`);checkAch();}
function craftItem(slot,rar){const R=RECIPES[rar];if(!R||!craftAccess())return;if(craftLevel()<R.lv){toast(`Reach crafting level ${R.lv} to craft ${crN(rar)} gear.`,"bad");return;}
  const c=scaleCost(R.c),g=goldCost(R.g);if(!canPay(c,g)){toast("You don't have the materials and gold for that yet.","bad");return;}
  const pool=ITEMS.filter(i=>i.slot===slot&&i.rar===rar&&!i.base&&!i.craft);if(!pool.length)return;
  pay(c,g);const fresh=pool.filter(i=>!player.owned.includes(i.id)),pk=fresh.length?fresh:pool,it=pk[Math.floor(Math.random()*pk.length)];
  const r=receiveItem(it.id);craftXp(R.xp);bump("crafted");craftSound();pushEvent(`Crafted ${RARITY[rar].n} ${it.n}`);
  if(r==="new"&&["epic","legendary"].includes(rar))partyPost("loot",`crafted a ${RARITY[rar].n} ${it.n}`);
  persist();render();renderBench();
  craftReveal(it,r,"Crafted",`Fresh off the workbench: ${crN(rar)} ${SLOT_NAME[slot].toLowerCase()}`);}
function masterwork(id){const it=itemOf(id);if(!it||!craftAccess()||!MW_SLOTS.includes(it.slot)||!player.owned.includes(id))return;
  const s=mwOf(player,id)+1;if(s>MW_MAX)return;const {c:c0,g:g0}=mwCost(it,s),c=scaleCost(c0),g=goldCost(g0);
  if(!canPay(c,g)){toast("You don't have the materials and gold for that yet.","bad");return;}
  pay(c,g);player.mw=Object.assign({},player.mw||{},{[id]:s});craftXp(15*s*(RAR_IX[it.rar]+1));bump("masterworks");craftSound();
  pushEvent(`Masterworked ${it.n} to ${"★".repeat(s)}`);persist();render();renderBench();
  toast(`<span class="big">${"★".repeat(s)}</span> ${esc(it.n)} is now masterwork ${s} of ${MW_MAX}: +${s*20}% to its bonus.`,"lvl");}
/* Material drops, called from mobs, chests, rivals, bosses and boxes. Returns a short note. */
function matDrop(k,n){if(!n)return "";addMat(k,n);bump("matsFound",n);return `${MATS[k].ic} ${n} ${MATS[k].n}`;}
/* ---- The workbench ---- */
function openBench(tab){ui.bench={tab:tab||ui.benchTab||"pat",slot:(ui.bench&&ui.bench.slot)||"boots"};ui.benchTab=ui.bench.tab;renderBench();}
function closeBench(){ui.bench=null;const o=$("benchWrap");if(o)o.remove();}
function renderBench(){
  if(!ui.bench){const o=$("benchWrap");if(o)o.remove();return;}
  if(!craftAccess()){closeBench();return;}
  let o=$("benchWrap");if(!o){o=document.createElement("div");o.id="benchWrap";o.className="gearwrap";document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o)closeBench();});}
  const B=ui.bench,L=craftLevel(),x=(player.craft||{}).xp||0,lo=craftLvXp(L),hi=craftLvXp(L+1),half=craftAccess()<1;
  const mats=Object.keys(MATS).map(k=>`<span class="mat"><b>${MATS[k].ic} ${matN(k)}</b> ${MATS[k].n}</span>`).join("");
  const tabs=[["pat","Patterns"],["craft","Craft"],["mw","Masterwork"],["salv","Salvage"],["fuse","Fuse"]].map(([k,n])=>`<button type="button" role="tab" class="${B.tab===k?"on":""}" data-btab="${k}" aria-selected="${B.tab===k}">${n}</button>`).join("");
  const cost=(c,g)=>`${matTxt(c)||"free"}${g?` + ${g}g`:""}`;
  let body="";
  if(B.tab==="pat"){
    const by={};PATTERNS().forEach(it=>(by[it.rar]=by[it.rar]||[]).push(it));
    const WP=weeklyPattern(),mk=makerPieces();
    const weekly=WP?(()=>{const R=CRAFT_ONLY[WP.rar],c=scaleCost(R.c),g=goldCost(R.g),lock=L<R.lv,own=player.owned.includes(WP.id),left=7-daysBetween(weekOf(today()),today());
      return `<div class="pat-group pat-week"><div class="pat-head"><b>This week's pattern</b><span class="muted">gone in ${left} day${left===1?"":"s"}</span></div>
        <div class="qt-row pat-row${own?" own":""}">${benchIco(WP,"design")}<div><b class="rar-${WP.rar} salv-n" data-zitem="${WP.id}" role="button" tabindex="0">${esc(WP.n)}</b><div class="muted">${SLOT_NAME[WP.slot]} · ${crN(WP.rar)} · ${esc(itemLines(WP).join(" · ")||WP.d)} · ${lock?`crafting level ${R.lv}`:cost(c,g)}</div></div>
        <button class="btn sm gold" type="button" data-bpat="${WP.id}"${lock||!canPay(c,g)?" disabled":""}>${lock?"🔒":own?"Make another":"Make"}</button></div></div>`;})():"";
    const setLine=`<div class="pat-set${mk>=3?" on":""}"><b>Maker's set</b> · wearing ${mk} workbench piece${mk===1?"":"s"}. 3 pieces: +5% XP. 5 pieces: also +5% boss damage.</div>`;
    body=weekly+setLine+Object.keys(by).map(rar=>{const R=CRAFT_ONLY[rar],c=scaleCost(R.c),g=goldCost(R.g),lock=L<R.lv;
      return `<div class="pat-group"><div class="pat-head"><b class="rar-${rar}">${crN(rar)}</b><span class="muted">${lock?`Unlocks at crafting level ${R.lv}`:cost(c,g)}</span></div>
        ${by[rar].map(it=>{const own=player.owned.includes(it.id);
          return `<div class="qt-row pat-row${own?" own":""}">${benchIco(it,"design")}<div><b class="rar-${rar} salv-n" data-zitem="${it.id}" role="button" tabindex="0">${esc(it.n)}</b><div class="muted">${SLOT_NAME[it.slot]} · ${esc(itemLines(it).join(" · ")||it.d)}</div></div>
            <button class="btn sm gold" type="button" data-bpat="${it.id}"${lock||!canPay(c,g)?" disabled":""}>${lock?"🔒":own?"Make another":"Make"}</button></div>`;}).join("")}</div>`;}).join("")
      +`<div class="muted" style="font-size:14px">Patterns are workbench-only gear: none of it drops from boxes, bosses or the shop, and each piece is a notch better than drops of the same rarity. Another copy goes to your spares.</div>`;
  }else if(B.tab==="craft"){
    const slots=SLOTS.map(([s])=>s);
    body=`<div class="qt-stats">${slots.map(s=>`<button type="button" class="chipbtn${B.slot===s?" on":""}" data-bslot="${s}">${SLOT_NAME[s]}</button>`).join("")}</div>
      ${Object.entries(RECIPES).map(([rar,R])=>{const c=scaleCost(R.c),g=goldCost(R.g),lock=L<R.lv,pool=ITEMS.filter(i=>i.slot===B.slot&&i.rar===rar&&!i.base&&!i.craft),fresh=pool.filter(i=>!player.owned.includes(i.id)).length;
        return `<div class="qt-row${lock?"":" own"}"><div><b class="rar-${rar}">${crN(rar)} ${SLOT_NAME[B.slot]}</b><div class="muted">${lock?`Unlocks at crafting level ${R.lv}`:`${cost(c,g)} · ${pool.length?`${fresh} of ${pool.length} you don't own yet`:"no designs for this slot"}`}</div>
          ${pool.length?`<div class="bench-designs">${pool.slice(0,12).map(it=>benchIco(it,"design","mini")).join("")}</div>`:""}</div>
          <button class="btn sm gold" type="button" data-bcraft="${rar}"${lock||!pool.length||!canPay(c,g)?" disabled":""}>${lock?"🔒":"Craft"}</button></div>`;}).join("")}
      <div class="muted" style="font-size:14px">You get a random ${SLOT_NAME[B.slot].toLowerCase()} item of that rarity, one you don't own yet when possible. Unique gear only comes from Patterns.</div>`;
  }else if(B.tab==="mw"){
    const mine=ITEMS.filter(i=>MW_SLOTS.includes(i.slot)&&player.owned.includes(i.id)&&(i.bonus>0||i.hp)).sort((a,b)=>{const ba=bestOwned(player,a.slot),bb=bestOwned(player,b.slot);return ((bb&&bb.id===b.id)?1:0)-((ba&&ba.id===a.id)?1:0)||RAR_IX[b.rar]-RAR_IX[a.rar];});
    body=mine.length?mine.map(it=>{const s=mwOf(player,it.id),act=bestOwned(player,it.slot),on=act&&act.id===it.id;
      if(s>=MW_MAX)return `<div class="qt-row own">${benchIco(it,"mw")}<div><b class="rar-${it.rar} salv-n" data-zitem="${it.id}" data-zctx="mw" role="button" tabindex="0">${esc(it.n)}</b> <span class="mwst">${"★".repeat(s)}</span><div class="muted">${SLOT_NAME[it.slot]} · fully masterworked (+60%)${on?" · active":""}</div></div><span class="qt-on">Max</span></div>`;
      const {c:c0,g:g0}=mwCost(it,s+1),c=scaleCost(c0),g=goldCost(g0);
      return `<div class="qt-row${on?" own":""}">${benchIco(it,"mw")}<div><b class="rar-${it.rar} salv-n" data-zitem="${it.id}" data-zctx="mw" role="button" tabindex="0">${esc(it.n)}</b> <span class="mwst">${"★".repeat(s)}<span class="dim">${"☆".repeat(MW_MAX-s)}</span></span><div class="muted">${SLOT_NAME[it.slot]}${on?" · active":""} · next ★: ${cost(c,g)} → ${itemLines(Object.assign({},it,{bonus:it.bonus*(1+.2*(s+1)),hp:Math.round((it.hp||0)*(1+.2*(s+1)))}),{mw:{}})[0]}</div></div>
        <button class="btn sm gold" type="button" data-bmw="${it.id}"${canPay(c,g)?"":" disabled"}>★</button></div>`;}).join("")
      :`<p class="muted">No gear to masterwork yet. Weapons, body armor, helmets, capes, gloves and boots can all be masterworked.</p>`;
    body+=`<div class="muted" style="font-size:14px">Each star adds +20% to the item's bonus. Your best item in each slot is the one that counts, so masterwork the ones you use. Rings and pet trinkets can't be masterworked.</div>`;
  }else if(B.tab==="salv"){
    const list=salvageable();
    body=list.length?list.map(({it,spare,n})=>`<div class="qt-row">${benchIco(it,"salv")}<div><b class="rar-${it.rar} salv-n" data-zitem="${it.id}" role="button" tabindex="0">${esc(it.n)}</b>${spare?` <span class="muted">· ${n} spare${n===1?"":"s"}</span>`:` <span class="muted">· not worn</span>`}<div class="muted">→ ${matTxt(SALVAGE[it.rar])}${mwOf(player,it.id)&&!spare?" · its masterwork stars are lost":""}</div></div>
        <button class="btn sm" type="button" data-bsalv="${it.id}">Salvage</button></div>`).join("")
      :`<p class="muted">Nothing to salvage. Spares, and gear you own but aren't wearing, show up here. Equipped gear and Unique items are never salvaged.</p>`;
  }else{
    const need=qtFuseN();
    body=QT_FUSE.map(r=>{const sp=qtSpares(r),n=sp.length;if(!n)return "";
        sp.sort((a,b)=>(b.spare?1:0)-(a.spare?1:0)||spareN(b.id)-spareN(a.id)||mwOf(player,a.id)-mwOf(player,b.id));
        const next=sp.slice(0,need);
        return `<div class="qt-row${n>=need?" own":""}"><div><b>${crN(r)} ×${need} → ${crN(QT_NEXT[r])}</b> <span class="muted">(${n} available)</span>
          <div class="muted" style="font-size:14px">${n>=need?"Next fuse uses:":`Needs ${need-n} more. You have:`}</div><div class="bench-designs">${(n>=need?next:sp).map(x=>benchIco(itemOf(x.id),"fuse","mini")).join("")}</div></div>
          <button class="btn sm gold" type="button" data-qtfuse="${r}"${n<need?" disabled":""}>Fuse</button></div>`;}).join("")||`<p class="muted">Nothing to fuse yet. Spares and gear you aren't wearing show up here.</p>`;
    body+=`
      <div class="muted" style="font-size:14px">Fuse any ${need} items of one rarity you aren't wearing (spares are used first) into a random item one rarity higher. No materials needed. The gear giving your active bonus in each slot is kept safe even when it isn't worn.</div>`;
  }
  o.innerHTML=`<div class="geardlg inspdlg benchdlg" role="dialog" aria-modal="true" aria-label="Workbench"><div class="gearhead"><h2>Workbench</h2><button class="btn ghost sm" type="button" id="benchClose">Close</button></div>
    <div class="bench-top"><div><b>Crafting level ${L}</b>${L<10?` <span class="muted">· ${x-lo} / ${hi-lo} XP</span>`:" · max"}${craftDisc()?` <span class="muted">· ${Math.round(craftDisc()*100)}% off gold costs</span>`:""}${craftXpMul()>1?` <span class="muted">· +${Math.round((craftXpMul()-1)*100)}% crafting XP</span>`:""}</div>${zbar(L>=10?1:(x-lo)/(hi-lo),"bond")}
      <div class="mats">${mats}<span class="mat"><b>🪙 ${player.gold.toLocaleString()}</b> gold</span></div>
      ${half?`<div class="muted" style="font-size:14px">Using a hallmate's studio: materials cost 50% more.</div>`:""}
      ${twinShop()?`<div class="twinbar">🔧 Twin workshops: ${hallStudios()} studios in your Communal Hall, so materials cost 15% less.</div>`:""}</div>
    <div class="pt-seg bench-tabs" role="tablist">${tabs}</div>${body}</div>`;
  $("benchClose").onclick=closeBench;
  o.querySelectorAll("[data-btab]").forEach(b=>b.onclick=()=>{B.tab=ui.benchTab=b.dataset.btab;renderBench();});
  o.querySelectorAll("[data-bslot]").forEach(b=>b.onclick=()=>{B.slot=b.dataset.bslot;renderBench();});
  o.querySelectorAll("[data-bcraft]").forEach(b=>b.onclick=()=>confirmCraft(B.slot,b.dataset.bcraft));
  o.querySelectorAll("[data-bpat]").forEach(b=>b.onclick=()=>confirmPattern(b.dataset.bpat));
  o.querySelectorAll("[data-bmw]").forEach(b=>b.onclick=()=>masterwork(b.dataset.bmw));
  o.querySelectorAll("[data-bsalv]").forEach(b=>b.onclick=()=>confirmSalvage(b.dataset.bsalv));
  o.querySelectorAll("[data-zitem]").forEach(b=>{b.onclick=()=>zoomItem(b.dataset.zitem,b.dataset.zctx);b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomItem(b.dataset.zitem,b.dataset.zctx);}};});
  o.querySelectorAll("[data-qtfuse]").forEach(b=>b.onclick=()=>confirmFuse(b.dataset.qtfuse));
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.bench)closeBench();});