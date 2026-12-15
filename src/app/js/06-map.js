/* ---------- Floor map ----------
   Each floor is a winding corridor of 16 rooms on a 5×5 grid, drawn like a hand-inked dungeon map.
   Every finished quest moves you one room deeper and resolves what's in it. Two secret rooms hang off
   the corridor; a big day (4 quests) or a Mini-boss/Raid quest uncovers one. Rebuilt each floor. */
const MAP_W=5,MAP_H=5,MAP_LEN=16;
/* Backtracking: m.pos is where you stand, m.far the deepest room you've reached, m.tgt a visited room you're
   walking to or holding at (null = keep pushing forward). Secret rooms open from the room they hang off. */
const farOf=m=>m&&m.far!=null?m.far:(m?m.pos:0);
const mapLen=m=>(m&&m.len)||MAP_LEN;
const ROOM={
  entrance:{n:"Entrance",d:"Where the floor begins. Smells like regret and wet stone."},
  empty:{n:"Corridor",d:"Nothing here but footprints. Some of them yours."},
  chest:{n:"Treasure chest",d:"Gold, sometimes a box. Opened as you pass."},
  trap:{n:"Trap",d:"A small HP hit, unless your map already showed it or your Dexterity is 3+."},
  shrine:{n:"Shrine",d:"Heals 15% of your max HP."},
  lair:{n:"Monster lair",d:"Costs a little HP. Pays a Bronze Box."},
  mob:{n:"Mob",d:"A small monster. Most die to one quest; a survivor chases you and nips for a little HP until you finish it. Kills pay a little bonus XP and gold."},
  ambush:{n:"Crawler ambush",d:"A rival crawler from the rankings lies in wait. Walking in starts a fight: bribe, run, reach a shrine, or beat them."},
  pack:{n:"Mob pack",d:"A tougher group. Usually takes two quests. Pays more XP and gold, and sometimes a Bronze Box."},
  merchant:{n:"Wandering merchant",d:"Sells one item until the floor ends."},
  door:{n:"Sealed door",d:"Opens on any Elite or harder quest, or after 3 lock-picking quests."},
  stairs:{n:"Stairwell",d:"The end of the map. Reaching it pays an exploration bonus."},
  boss:{n:"Boss lair",d:"A boss hides here. Walking in starts the fight and unleashes your Charge. It blocks the corridor until it falls."},
  secret:{n:"Secret room",d:"A hidden stash off the side of the corridor. Found on a 4-quest day or a Mini-boss quest. Once it's marked (by a map, or a cracked wall you notice on the way), walk to the room it hangs off and finish any quest there, or finish an Elite quest anywhere."}};
/* Maps drop from bosses. The floor starts in fog: you only know rooms you've walked or a map has shown you. */
const MAP_DROPS=[
  {n:"Map Fragment",d:"reveals the next 4 rooms",chance:.4,ahead:4,secrets:0},
  {n:"Torn Floor Plan",d:"reveals half the floor and locates a secret room",chance:.6,ahead:8,secrets:1},
  {n:"Full Floor Map",d:"reveals the whole floor and both secret rooms",chance:1,ahead:99,secrets:2}];
const mapDropFor=tier=>tier>=5?MAP_DROPS[2]:tier>=3?MAP_DROPS[1]:MAP_DROPS[0];
function revealMap(m,drop){
  m.rev=m.rev||[];const fresh=[];
  let left=drop.ahead;for(let i=farOf(m)+1;i<mapLen(m)&&left>0;i++){if(!m.rev.includes(i)){m.rev.push(i);fresh.push(i);left--;}}
  let sl=drop.secrets;for(const se of (m.secrets||[])){if(sl<=0)break;if(!se.located&&!se.found){se.located=true;se.fresh=Date.now();sl--;}}
  m.fresh={at:Date.now(),rooms:fresh};m.drops=(m.drops||0)+1;
  return fresh.length;
}
/* Hunt floors size the corridor to your pace: about half a typical week's quests are steps,
   so a normal week reaches the stairwell around day five or six, whether you do 12 quests a week or 30. */
function huntLen(b){
  const since=Date.now()-28*864e5;
  const recent=tasks.filter(t=>t.done&&(t.doneAt||0)>=since).length;
  let q=recent>=8?recent/4:20;
  const days=7-Math.max(0,Math.min(6,daysBetween(b.week,today())));
  q=q*days/7;
  return Math.max(b.firstWeek?8:10,Math.min(MAP_LEN,Math.round(q*.55)+1));
}
function buildMap(b){
  const r=srand("map|"+b.week+"|"+b.floor);
  const LEN=b.hunt?huntLen(b):MAP_LEN;
  let path=null;
  for(let tries=0;tries<200&&!path;tries++){ // self-avoiding walk, bottom-left upward
    const p=[[0,MAP_H-1]],seen=new Set(["0,"+(MAP_H-1)]);
    while(p.length<LEN){const [x,y]=p[p.length-1];
      const opts=[[1,0],[-1,0],[0,-1],[0,1]].map(([dx,dy])=>[x+dx,y+dy]).filter(([a,c])=>a>=0&&c>=0&&a<MAP_W&&c<MAP_H&&!seen.has(a+","+c));
      if(!opts.length)break;const w=opts.map(([a,c])=>(c<y?3:1)+(a>x?1:0));let t=r()*w.reduce((s,v)=>s+v,0),k=0;for(;k<w.length;k++){if((t-=w[k])<0)break;}
      const nx=opts[Math.min(k,opts.length-1)];p.push(nx);seen.add(nx[0]+","+nx[1]);}
    if(p.length===LEN)path=p;}
  if(!path){path=[];for(let i=0;i<LEN;i++){const row=Math.floor(i/4),col=row%2?3-i%4:i%4;path.push([col,MAP_H-1-row]);}}
  const kinds=["chest","chest","chest","trap","trap","shrine","shrine","pack","merchant","door","mob","mob","mob","empty"];
  for(let i=kinds.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
  if(kinds[0]==="door"){const j=kinds.indexOf("empty");[kinds[0],kinds[j]]=[kinds[j],kinds[0]];}
  const rooms=path.map(([x,y],i)=>({x,y,t:i===0?"entrance":i===LEN-1?"stairs":kinds[(i-1)%kinds.length]}));
  if(b.hunt&&!b.lairs){
    // Five lairs in ladder order, one in each fifth of the corridor (never the entrance or the stairwell); the Floor boss guards the stairs.
    const inner=LEN-3;let prev=1; // rooms 2..LEN-2: the first step out of the entrance is never a lair
    for(let k=0;k<5;k++){const lo=Math.max(prev+1,2+Math.floor(inner*k/5)),hi=Math.max(lo,Math.min(LEN-2-(4-k),1+Math.floor(inner*(k+1)/5)));
      const i=lo+Math.floor(r()*(hi-lo+1));rooms[i].t="boss";rooms[i].boss=k;prev=i;}
    rooms[LEN-1].boss=5;
  }
  const used=new Set(path.map(([x,y])=>x+","+y)),secrets=[],lairCells=[];
  if(b.lairs){ // lairs open off side rooms, loosely by size (see makeLairs)
    const free=i=>[[1,0],[-1,0],[0,-1],[0,1]].map(([dx,dy])=>[rooms[i].x+dx,rooms[i].y+dy]).filter(([a,c])=>a>=0&&c>=0&&a<MAP_W&&c<MAP_H&&!used.has(a+","+c));
    b.lairs.forEach((L,li)=>{if(L.t===5||L.roam)return;
      const want=Math.max(.1,Math.min(.92,(L.t+.6)/5.6+(r()-.5)*.55)),lo=2,hi=LEN-2,tgt=Math.round(lo+(hi-lo)*want);
      for(let d=0;d<LEN;d++){let done=false;for(const i of [tgt+d,tgt-d]){if(i<lo||i>hi||lairCells.some(c=>c.link===i))continue;const f=free(i);if(!f.length)continue;
        const [a,c]=f[Math.floor(r()*f.length)];used.add(a+","+c);lairCells.push({x:a,y:c,link:i,li});done=true;break;}if(done)break;}});
    b.lairs.forEach((L,li)=>{if(L.t<5&&!L.roam&&!lairCells.some(c=>c.li===li))L.roam=true;}); // no room for a lair: it roams instead
  }
  const cand=rooms.map((rm,i)=>i).filter(i=>i>=3&&i<=LEN-3);
  for(let n=0;n<40&&secrets.length<2;n++){const i=cand[Math.floor(r()*cand.length)],rm=rooms[i];
    const nb=[[1,0],[-1,0],[0,-1],[0,1]].map(([dx,dy])=>[rm.x+dx,rm.y+dy]).filter(([a,c])=>a>=0&&c>=0&&a<MAP_W&&c<MAP_H&&!used.has(a+","+c));
    if(nb.length&&!secrets.some(s=>s.link===i)){const [a,c]=nb[Math.floor(r()*nb.length)];used.add(a+","+c);secrets.push({x:a,y:c,link:i,found:false});}}
  rooms.forEach((rm,i)=>{if(rm.t==="merchant"){const pool=ITEMS.filter(it=>["common","uncommon","rare"].includes(it.rar)&&!it.base&&!it.craft);rm.item=pool[Math.floor(r()*pool.length)].id;}});
  rooms.forEach(rm=>{if(rm.t==="chest"&&r()<.5)rm.guard=1;});
  return {week:b.week,floor:b.floor,rooms,secrets,lairs:lairCells,pos:0,lock:0,log:[],rev:[0],drops:0,len:LEN,hunt:!!b.hunt,mobs:1};
}
function ensureMap(){const b=player.boss;if(!b)return null;if(!player.map||player.map.week!==b.week||player.map.floor!==b.floor){player.map=buildMap(b);}
  const m=player.map;
  if(!m.mobs){m.mobs=1;m.rooms.forEach((rm,i)=>{if(i<=m.pos)return;if(rm.t==="empty"&&Math.random()<.75)rm.t="mob";else if(rm.t==="lair")rm.t="pack";else if(rm.t==="chest"&&Math.random()<.5)rm.guard=1;});}
  if(!m.rev){m.rev=[];for(let i=0;i<=Math.min(mapLen(m)-1,m.pos+1);i++)m.rev.push(i);} // older saves keep what they could already see
  if(m.far==null)m.far=m.pos;
  if(!m.links)m.links=mapShortcuts(m);
  if(!m.amb){m.amb=1;const roll=Math.random(),k=roll<.3?0:roll<.75?1:2;
    const c=m.rooms.map((rm,i)=>i).filter(i=>i>m.pos+1&&i<mapLen(m)-1&&(m.rooms[i].t==="empty"||m.rooms[i].t==="mob")&&!m.rooms[i].guard);
    for(let j=0;j<k&&c.length;j++){const i=c.splice(Math.floor(Math.random()*c.length),1)[0];m.rooms[i].t="ambush";}}
  return m;}
/* Shortcuts: a few rooms that sit side by side on the grid but far apart along the corridor get a passage
   between them. Once you've explored both ends you can cut through when walking around the floor. */
function mapShortcuts(m){
  const r=srand("links|"+m.week+"|"+m.floor),c=[],R=m.rooms;
  for(let i=0;i<R.length;i++)for(let j=i+3;j<R.length;j++)if(Math.abs(R[i].x-R[j].x)+Math.abs(R[i].y-R[j].y)===1)c.push([i,j]);
  for(let k=c.length-1;k>0;k--){const q=Math.floor(r()*(k+1));[c[k],c[q]]=[c[q],c[k]];}
  const out=[],used=new Set();for(const [a,b] of c){if(out.length>=3)break;if(used.has(a)||used.has(b))continue;out.push([a,b]);used.add(a);used.add(b);}
  return out;
}
/* Shortest walk between two explored rooms, along the corridor or through any shortcut with both ends explored. */
function mapPath(m,a,b){
  const far=farOf(m),adj=i=>{const o=[];if(i>0)o.push(i-1);if(i<far)o.push(i+1);for(const [x,y] of (m.links||[]))if(x<=far&&y<=far){if(x===i)o.push(y);if(y===i)o.push(x);}return o;};
  if(a===b)return [a];const prev=new Map([[a,-1]]),q=[a];
  while(q.length){const cur=q.shift();for(const n of adj(cur))if(!prev.has(n)){prev.set(n,cur);if(n===b){const p=[b];let x=cur;while(x!==-1){p.unshift(x);x=prev.get(x);}return p;}q.push(n);}}
  return null;
}
const MERCH_PRICE={common:90,uncommon:200,rare:420};
function mapLog(m,t){m.log=[t].concat(m.log||[]).slice(0,4);return t;}
/* One finished quest: maybe uncover a secret, then step forward and resolve the room. Returns toast lines. */
function mapStep(t,dash){
  const m=ensureMap();if(!m)return [];
  const out=[],floor=m.floor;
  if(!dash){
  // Secrets: a big day or a big quest finds one next to a room you've already walked through
  const bigDay=(player.dayCnt&&player.dayCnt.n===4)||t.effort>=4||(isChosen("nyx")&&t.effort>=3);
  if(bigDay||t.effort>=3){
    const s=(m.secrets||[]).find(s=>!s.found&&s.link<=farOf(m)&&(bigDay||s.located));
    if(s)openSecret(m,s,out);
  }
  }
  const hb=player.boss;
  if(hb&&hb.hunt&&hb.engaged&&!hb.defeated){if(!dash)spareBank(out);return out;} // in a fight: you stay put until it falls or you retreat (the step is banked)
  if(lairMode(hb)&&!hb.defeated&&hb.cur==null&&farOf(m)>=3){const ri=hb.lairs.findIndex(l=>l.roam&&!l.dead&&!l.found);
    if(ri>=0&&Math.random()<.1){const L=hb.lairs[ri],res=engageLair(ri);if(res){ui.ambush={name:L.n,tier:L.t,charge:res.charge,roam:true};if(res.loot)ui.ambushLoot=res.loot;
      out.push(mapLog(m,`${L.n} doesn't keep a lair. It roams, and it just found you!`));return out;}}}
  // Walking on rooms you've already explored: back toward a target, or forward again to the frontier.
  if(m.tgt!=null&&m.tgt>farOf(m))m.tgt=null;
  if(m.tgt!=null&&m.tgt===m.pos){if(!secretDoor(m,out)&&!dash)spareBank(out);return out;} // holding position (a step that opens nothing is banked)
  if(m.tgt!=null||m.pos<farOf(m)){mapWalkOne(m,out);return out;}
  if(hb&&hb.hunt&&hb.engaged&&!hb.defeated)return out; // the boss you found blocks the corridor
  if(m.pos>=mapLen(m)-1){if(!dash)spareBank(out);return out;}
  const next=m.rooms[m.pos+1];
  if(next.t==="door"&&!next.open){
    if(t.effort>=3){next.open=true;out.push(mapLog(m,"You shoulder the sealed door open."));}
    else{m.lock=(m.lock||0)+1;if(m.lock>=3){next.open=true;out.push(mapLog(m,"Click. Three tries later, the lock gives."));}
      else{out.push(mapLog(m,`The door is sealed. Lock picking: ${m.lock} of 3 (or finish an Elite quest).`));return out;}}
  }
  const known=(m.rev||[]).includes(m.pos+1);
  m.pos++;m.far=m.pos;const rm=m.rooms[m.pos];rm.seen=true;crackCheck(m,out);if(!(m.rev||[]).includes(m.pos))(m.rev=m.rev||[]).push(m.pos);const H=maxHp(player);
  if(rm.t==="chest"){const g=20+floor*6+Math.round(Math.random()*30);player.gold+=g;let box="";if(Math.random()<.25){giveBox("bronze","A chest on the map");box=" and a Bronze Box";}
    const md=Math.random()<.3?matDrop("scrap",1+Math.floor(Math.random()*2)):"";
    out.push(mapLog(m,`Room ${m.pos+1}: a treasure chest! +${g} gold${box}${md?`, ${md}`:""}.`));}
  if(rm.t==="trap"){if(known)out.push(mapLog(m,`Room ${m.pos+1}: the trap your map warned you about. You step around it.`));
    else if(lvlOf(player,"DEX")>=3)out.push(mapLog(m,`Room ${m.pos+1}: a tripwire. Your Dexterity saw it coming. No damage.`));
    else{const d=Math.min(player.hp-1,6+floor*2);player.hp-=Math.max(0,d);out.push(mapLog(m,`Room ${m.pos+1}: a trap! The floor bit you for ${d} HP.`));}}
  if(rm.t==="shrine"){const h=Math.min(H-player.hp,Math.round(H*.15));player.hp+=h;out.push(mapLog(m,`Room ${m.pos+1}: a flickering shrine. ${h?`+${h} HP.`:"You were already healthy. It flickered at you anyway."}`));rivalSanctuary(m,out);}
  if(rm.t==="ambush"&&!rm.cleared){rm.cleared=true;
    if(player.rival)out.push(mapLog(m,`Room ${m.pos+1}: an abandoned crawler camp. Whoever camped here is already after you.`));
    else{const r=spawnRival({from:"ambush"});out.push(mapLog(m,r?`Room ${m.pos+1}: ambush! ${rvIntro(r)}`:`Room ${m.pos+1}: an empty crawler camp. Its owner must be dead on the board.`));}}
  if((rm.t==="mob"||rm.t==="pack"||(rm.t==="chest"&&rm.guard))&&!rm.cleared){
    const mb=spawnMob(rm.t==="pack"?"pack":"mob",m.pos);player.mobs=(player.mobs||[]).concat(mb);
    const ml=mapLog(m,rm.t==="chest"?`Room ${m.pos+1}: ${mb.a} ${mb.n} was guarding the chest!`:`Room ${m.pos+1}: ${mb.a} ${mb.n}${rm.t==="pack"?" (a whole pack of them)":""}!`);
    if(rm.t==="chest"||!mobEntrance())out.push(ml);} // the map's own log always keeps it
  if(rm.t==="lair"){const d=Math.min(player.hp-1,4+floor);player.hp-=Math.max(0,d);giveBox("bronze","A monster lair on the map");out.push(mapLog(m,`Room ${m.pos+1}: a monster lair. You lost ${d} HP and took their Bronze Box.`));}
  if(rm.t==="merchant"){const it=ITEMS.find(i=>i.id===rm.item);out.push(mapLog(m,`Room ${m.pos+1}: a wandering merchant is selling ${it?it.n:"something"}. Check the map.`));}
  if(rm.t==="door")out.push(mapLog(m,`Room ${m.pos+1}: through the door.`));
  if(hb&&hb.hunt&&!hb.defeated&&rm.boss===hb.tier){
    const c=hb.charge||0;hb.engaged=true;hb.charge=0;bump("ambushes");
    out.push(mapLog(m,rm.t==="stairs"?`The stairwell! ${hb.name}, the Floor boss, stands in the way.`:`Room ${m.pos+1}: you found ${hb.name}'s lair!`));
    ui.ambush={name:hb.name,tier:hb.tier,charge:c};
    if(c>0){const l=applyDamage(c);if(l)ui.ambushLoot=l;}
  }
  if(rm.t==="empty"&&Math.random()<.3)out.push(mapLog(m,`Room ${m.pos+1}: ${spick(srand("e"+m.pos+m.week),["just a corridor. A rat waves.","nothing here but a suspicious puddle.","an empty room with excellent acoustics.","a hallway lined with other crawlers' abandoned to-do lists."])}`));
  lairCheck(m,out);
  if(rm.t==="stairs"){if(!m.drops)bump("fogwar");giveBox("gold","Explored the whole floor");player.viewers=(player.viewers||0)+15000;bump("explored");out.push(mapLog(m,`You mapped the whole floor and found the stairwell! +a Gold Box and 15K viewers.`));}
  mapTrail(m,m.pos-1,hb&&hb.hunt&&hb.engaged&&!hb.defeated?"mob":({chest:"chest",trap:"trap",shrine:"shrine",merchant:"merchant",door:"door",stairs:"stairs",mob:"mob",pack:"mob",ambush:"mob",lair:"mob",empty:"empty"})[rm.t]||"step");
  return out;
}
/* One step through rooms you've already explored: toward the room you picked, or back up to the frontier. */
let RK=null; // what the room you just walked back into did (for its reaction on the map)
function mapWalkOne(m,out){
  const p=mapPath(m,m.pos,m.tgt!=null?m.tgt:farOf(m))||[m.pos,m.pos+(m.tgt!=null&&m.tgt<m.pos?-1:1)];
  const from=m.pos;m.pos=p[1];RK=null;if(Math.abs(m.pos-from)>1)out.push(mapLog(m,`You duck through the shortcut from room ${from+1} to room ${m.pos+1}.`));revisit(m,out);lairCheck(m,out);
  if(m.tgt===m.pos)out.push(mapLog(m,`You're back at room ${m.pos+1}. You'll hold here until you pick somewhere else.`));
  if(m.tgt==null&&m.pos===farOf(m))out.push(mapLog(m,`Back at the frontier: room ${m.pos+1}. Onward.`));
  mapTrail(m,from,RK||"step");
}
/* Spare steps: a finished quest that can't move you (holding in a room, stuck in a boss fight, nowhere left to go)
   banks its step instead, up to SPARE_MAX. Spend them from the map to walk through rooms you've already explored,
   no quest needed. They never explore: every new room still takes a quest. */
const SPARE_MAX=3;
function spareBank(out){const n=+player.spSteps||0;if(n>=SPARE_MAX)return;player.spSteps=n+1;
  out.push(`No room to move, so you bank a spare step (${player.spSteps} of ${SPARE_MAX}). Spend it on the map to walk through rooms you've explored.`);}
function spareDest(m){if(!m)return null;const d=m.tgt!=null?Math.min(m.tgt,farOf(m)):farOf(m);return d===m.pos?null:d;}
function spareNeed(m){const d=spareDest(m);if(d==null)return 0;const p=mapPath(m,m.pos,d);return p?p.length-1:Math.abs(d-m.pos);}
function spareWalk(){
  const m=ensureMap(),hb=player.boss;if(!m||!(player.spSteps>0))return;
  if(hb&&hb.hunt&&hb.engaged&&!hb.defeated){toast("You can't walk away mid-fight. Beat it or retreat first.");return;}
  const out=[],mobs0=(player.mobs||[]).length;let n=0;
  while(player.spSteps>0&&spareDest(m)!=null&&n<20){mapWalkOne(m,out);player.spSteps--;n++;if((player.mobs||[]).length>mobs0)break;} // a mob jumping you stops the walk
  if(!n)return;
  const li=ui.lairFound;ui.lairFound=null;
  persist();render();
  toast(`You spend ${n} spare step${n===1?"":"s"}${player.spSteps?` (${player.spSteps} left)`:""}.${out.length?" "+out.join(" "):""}`);
  if(li!=null&&lairDoor(m,li)===m.pos)setTimeout(()=>lairPrompt(li),500);
}
/* Arriving in a room: any lair whose door opens off it is found (the Floor boss waits at the stairwell). */
function lairCheck(m,out){
  const b=player.boss;if(!lairMode(b)||b.defeated)return;
  const hits=(m.lairs||[]).filter(c=>c.link===m.pos).map(c=>c.li);if(m.pos===mapLen(m)-1){const f=b.lairs.findIndex(l=>l.t===5);if(f>=0)hits.push(f);}
  for(const li of hits){const L=b.lairs[li];if(!L||L.dead)continue;
    if(!L.found){L.found=true;bump("lairsFound");out.push(mapLog(m,L.t===5?`The stairwell! ${L.n}, the Floor boss, is waiting in front of it.`:`Room ${m.pos+1}: a lair! Something big is breathing behind the door: ${L.n}, the ${TIERS[L.t].n}.`));}
    if(ui.lairFound==null)ui.lairFound=li;}
}
function openSecret(m,s,out){s.found=true;bump("secrets");const roll=Math.random(),tier=roll<.03?"celestial":roll<.5?"gold":"silver";giveBox(tier,"A secret room on the map");
  out.push(mapLog(m,`Secret room found! A hidden stash held a ${BOXES[tier].n}.`));
  if(Math.random()<.15){const tm=tomeDrop("a secret room");if(tm)out.push(`On a dusty lectern: ${tm}.`);}}
/* Standing in the room a marked secret hangs off: any quest pries it open. */
function secretDoor(m,out){const s=(m.secrets||[]).find(s=>!s.found&&s.located&&s.link===m.pos);if(s){openSecret(m,s,out);RK="chest";}return !!s;}
/* Arriving in a room: maybe notice a cracked wall hiding a secret. */
function crackCheck(m,out){for(const s of (m.secrets||[]))if(!s.found&&!s.located&&s.link===m.pos&&Math.random()<.25){s.located=true;s.fresh=Date.now();
  out.push(mapLog(m,`Room ${m.pos+1}: a draft from a cracked wall. A secret room is marked on your map. Finish a quest here to pry it open.`));}}
/* Back in a room you've explored: shrines heal again once a day, cleared mob rooms sometimes get a new tenant. */
function revisit(m,out){const rm=m.rooms[m.pos],td=today(),H=maxHp(player);
  if(rm.t==="shrine"&&rm.shr!==td){rm.shr=td;RK="shrine";const h=Math.min(H-player.hp,Math.round(H*.15));player.hp+=h;out.push(mapLog(m,`Room ${m.pos+1}: the shrine flickers back to life. ${h?`+${h} HP.`:"You were already healthy."}`));}
  if(rm.t==="shrine")rivalSanctuary(m,out);
  if((rm.t==="mob"||rm.t==="pack"||rm.t==="lair")&&!(player.mobs||[]).length&&rm.rsp!==td&&Math.random()<.2){rm.rsp=td;
    const mb=spawnMob("mob",null);player.mobs=[mb];bump("wanderers");RK="mob";const ml=mapLog(m,`Room ${m.pos+1}: something moved back in. ${mb.a} ${mb.n} jumps you!`);out.push(mobEntrance()?`Room ${m.pos+1}: something moved back in.`:ml);}
  crackCheck(m,out);secretDoor(m,out);}
/* Tap a room on the map: walk back to a visited room, or (frontier or beyond) head forward again. */
function mapGo(i){const m=player.map;if(!m)return;const far=farOf(m);
  m.tgt=i<=far?i:null;if(m.tgt===null&&m.pos===far){}
  persist();render();}
function buyMerchant(){
  const m=player.map;if(!m)return;const rm=m.rooms.find((r,i)=>r.t==="merchant"&&i<=farOf(m));if(!rm||rm.sold)return;
  const it=ITEMS.find(i=>i.id===rm.item);const price=priceOf(MERCH_PRICE[it.rar]||200);
  if(player.gold<price||player.owned.includes(it.id))return;
  player.gold-=price;player.owned=player.owned.concat(it.id);rm.sold=true;bump("merchant");SFX.play("coin");
  pushEvent(`Bought ${it.n} from a wandering merchant`);mapLog(m,`You bought ${it.n} from the merchant.`);
  persist();render();toast(`Bought ${it.n}. The merchant vanishes into a wall, as merchants do.`,"",()=>{equip(it.slot,it.id);},"Equip");checkAch();
}
/* Worn parchment for the dungeon maps: torn edges with a scorched rim, an aged border, paper grain, fold creases,
   a coffee ring and a few stains. Seeded, so a given map keeps the same wear every time it's drawn. */
function mapRand(seed){let h=2166136261;for(const ch of String(seed))h=Math.imul(h^ch.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
const MAP_HATCH=id=>`<pattern id="${id}hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0 L0 6" stroke="#1a1008" stroke-width="1.4" opacity=".55"/></pattern>`;
function mapParchment(W,H,id,seed){
  const R=mapRand(seed),f=v=>v.toFixed(1),pts=[];
  // ragged outline: walk the edge with small bites, plus a couple of deeper tears
  const tears=new Set([Math.floor(R()*4)*1000+Math.floor(R()*10),Math.floor(R()*4)*1000+Math.floor(R()*10)]);
  const edge=(x0,y0,x1,y1,side)=>{const len=Math.hypot(x1-x0,y1-y0),n=Math.max(4,Math.round(len/12)),nx=(y1-y0)/len,ny=-(x1-x0)/len;
    for(let i=0;i<n;i++){const t=i/n;let d=1.5+R()*3.6;if(tears.has(side*1000+i%10)&&i>1&&i<n-2)d+=6+R()*5;pts.push([x0+(x1-x0)*t-nx*d,y0+(y1-y0)*t-ny*d]);}};
  edge(0,0,W,0,0);edge(W,0,W,H,1);edge(W,H,0,H,2);edge(0,H,0,0,3);
  const outline="M"+pts.map(p=>f(p[0])+" "+f(p[1])).join(" L")+" Z";
  let s=`<defs><radialGradient id="${id}pg" cx="50%" cy="46%" r="70%"><stop offset="0" stop-color="#f1e3bf"/><stop offset=".62" stop-color="#e6d1a0"/><stop offset="1" stop-color="#c9a76a"/></radialGradient>`
    +`<filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${Math.floor(R()*99)}"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .1  0 0 0 .55 -.18"/></filter>`
    +`<clipPath id="${id}pc"><path d="${outline}"/></clipPath></defs>`;
  s+=`<path d="${outline}" fill="#5a3a18" opacity=".55" transform="translate(1.6 2.2)"/>`; // shadow under the sheet
  s+=`<path d="${outline}" fill="url(#${id}pg)"/>`;
  s+=`<g clip-path="url(#${id}pc)"><rect width="${W}" height="${H}" filter="url(#${id}grain)" opacity=".55"/>`;
  // stains: a couple of tea blotches, a coffee ring and a scorch near one corner
  for(let i=0;i<3;i++){const x=W*(.15+R()*.7),y=H*(.15+R()*.7),rx=14+R()*30,ry=rx*(.6+R()*.5);s+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="#8a5a20" opacity="${(.06+R()*.06).toFixed(2)}" transform="rotate(${Math.floor(R()*180)} ${f(x)} ${f(y)})"/>`;}
  {const x=W*(.2+R()*.6),y=H*(.2+R()*.6),r=16+R()*10;s+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="#7a4a18" stroke-width="2.4" opacity=".16" stroke-dasharray="${f(r*4.2)} ${f(r*.8)}"/><circle cx="${f(x+1)}" cy="${f(y+1)}" r="${f(r-2.4)}" fill="none" stroke="#7a4a18" stroke-width="1" opacity=".1"/>`;}
  {const cx=R()<.5?0:W,cy=R()<.5?0:H;s+=`<circle cx="${cx}" cy="${cy}" r="${f(Math.min(W,H)*.22)}" fill="#3a2008" opacity=".22"/>`;}
  // fold creases
  s+=`<path d="M${f(W/2+R()*6-3)} 0 L${f(W/2+R()*6-3)} ${H}" stroke="#7a5a2a" stroke-width="1.4" opacity=".22"/><path d="M${f(W/2+2)} 0 L${f(W/2+2)} ${H}" stroke="#fff6dc" stroke-width="1.2" opacity=".35"/>`
    +`<path d="M0 ${f(H/2+R()*6-3)} L${W} ${f(H/2+R()*6-3)}" stroke="#7a5a2a" stroke-width="1.4" opacity=".2"/><path d="M0 ${f(H/2+2)} L${W} ${f(H/2+2)}" stroke="#fff6dc" stroke-width="1.2" opacity=".3"/>`;
  // a few ink flecks
  for(let i=0;i<6;i++)s+=`<circle cx="${f(W*R())}" cy="${f(H*R())}" r="${f(.6+R()*1.4)}" fill="#2a1c10" opacity=".35"/>`;
  s+=`</g>`;
  // scorched, slightly darker rim right at the torn edge
  s+=`<path d="${outline}" fill="none" stroke="#8a5a24" stroke-width="5" opacity=".35"/><path d="${outline}" fill="none" stroke="#3a2410" stroke-width="1.4" opacity=".75"/>`;
  return s;
}
/* Hand-drawn map */
function mapIcon(t,cx,cy){
  const K="#2a1c10",x=cx,y=cy,P=(d,f,w,e)=>`<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w==null?1.6:w}"${e||""}/>`,L=(d,c,w,e)=>`<path d="${d}" fill="none" stroke="${c||K}" stroke-width="${w||1.2}" stroke-linecap="round"${e||""}/>`;
  if(t==="chest")return P(`M${x-10} ${y-3} L${x+10} ${y-3} L${x+10} ${y+8} L${x-10} ${y+8} Z`,"#b8742e",1.8)+L(`M${x-10} ${y+2.4} L${x+10} ${y+2.4}`,"#7a4a1a",1)
    +P(`M${x-10} ${y-3} Q${x} ${y-14} ${x+10} ${y-3} Z`,"#9a5a22",1.8)+L(`M${x-6} ${y-6.6} Q${x} ${y-11} ${x+6} ${y-6.6}`,"#c98a4a",1)
    +P(`M${x-7.6} ${y-8.4} L${x-5.6} ${y-8.8} L${x-5.6} ${y+8} L${x-7.6} ${y+8} Z M${x+5.6} ${y-8.8} L${x+7.6} ${y-8.4} L${x+7.6} ${y+8} L${x+5.6} ${y+8} Z`,"#8a8f9c",.9)
    +P(`M${x-2.4} ${y-3.6} L${x+2.4} ${y-3.6} L${x+2.4} ${y+2.6} L${x-2.4} ${y+2.6} Z`,"#d4ad55",1)+`<circle cx="${x}" cy="${y-1}" r=".9" fill="${K}"/>`+L(`M${x-8} ${y-1.4} L${x-3.4} ${y-1.4}`,"#fff",.8,` opacity=".5"`);
  if(t==="ambush")return [-1,1].map(d=>L(`M${x-9*d} ${y-10} L${x+6*d} ${y+5}`,K,4.4)+L(`M${x-9*d} ${y-10} L${x+6*d} ${y+5}`,"#d5d9e2",2.4)+L(`M${x-8*d} ${y-9.4} L${x+1*d} ${y-.4}`,"#fff",.8)
      +L(`M${x+2.4*d} ${y+6} L${x+8*d} ${y+.4}`,K,1.6)+L(`M${x+5.4*d} ${y+5.4} L${x+9.6*d} ${y+9.6}`,K,4.2)+L(`M${x+5.4*d} ${y+5.4} L${x+9.6*d} ${y+9.6}`,"#7a4a26",2.4)+`<circle cx="${x+10.4*d}" cy="${y+10.4}" r="1.6" fill="#d4ad55" stroke="${K}" stroke-width=".8"/>`).join("")
    ;
  if(t==="trap")return `<ellipse cx="${x}" cy="${y+6}" rx="12" ry="4.4" fill="#3a2410" stroke="${K}" stroke-width="1.6"/>`
    +[[-8,-4],[-3,-8],[2,-6],[7,-9]].map(([dx,h])=>P(`M${x+dx-2.4} ${y+6} L${x+dx} ${y+h} L${x+dx+2.4} ${y+6} Z`,"#c9cdd6",1.1)+L(`M${x+dx-.6} ${y+5} L${x+dx} ${y+h+2}`,"#fff",.7)).join("")
    +`<path d="M${x+7} ${y-9} l0 4" stroke="#c0392b" stroke-width="1.6"/>`+L(`M${x-14} ${y+11} L${x-8} ${y+9} M${x+8} ${y+10} L${x+14} ${y+12}`,K,1);
  if(t==="shrine")return `<circle cx="${x}" cy="${y-8}" r="7" fill="#d4ad55" opacity=".35"/>`+P(`M${x-9} ${y+6} L${x+9} ${y+6} L${x+10} ${y+10} L${x-10} ${y+10} Z`,"#a89a86",1.4)+P(`M${x-6} ${y+3} L${x+6} ${y+3} L${x+6} ${y+6} L${x-6} ${y+6} Z`,"#c9bca6",1.2)
    +P(`M${x-3} ${y-2} L${x+3} ${y-2} L${x+3} ${y+3} L${x-3} ${y+3} Z`,"#f5ead0",1.4)+P(`M${x+1.4} ${y-2} Q${x+2.2} ${y} ${x+1.4} ${y+1.4}`,"none",.8)
    +P(`M${x} ${y-12} Q${x+5} ${y-6.4} ${x} ${y-3} Q${x-5} ${y-6.4} ${x} ${y-12} Z`,"#ff8a1f",1.1)+`<path d="M${x} ${y-9} Q${x+2} ${y-6} ${x} ${y-4.4} Q${x-2} ${y-6} ${x} ${y-9} Z" fill="#ffe58a" stroke="none"/>`;
  if(t==="lair")return P(`M${x-8} ${y+1} Q${x-9} ${y-10} ${x} ${y-10} Q${x+9} ${y-10} ${x+8} ${y+1} L${x+5} ${y+4} L${x+5} ${y+8} L${x-5} ${y+8} L${x-5} ${y+4} Z`,"#f5ead0",1.8)
    +`<circle cx="${x-3.5}" cy="${y-3}" r="2.4" fill="${K}"/><circle cx="${x+3.5}" cy="${y-3}" r="2.4" fill="${K}"/>`+L(`M${x-2} ${y+5} L${x-2} ${y+8} M${x+2} ${y+5} L${x+2} ${y+8} M${x+4} ${y-9} L${x+2} ${y-6}`,K,1);
  if(t==="merchant")return P(`M${x-8} ${y-2} Q${x-11} ${y+10} ${x} ${y+10} Q${x+11} ${y+10} ${x+8} ${y-2} Z`,"#7a4a26",1.8)+P(`M${x-5} ${y-2} L${x-3.4} ${y-8} L${x+3.4} ${y-8} L${x+5} ${y-2}`,"#a86a24",1.5)
    +L(`M${x-6} ${y-2.4} Q${x} ${y} ${x+6} ${y-2.4}`,"#e8c89a",1.6)+L(`M${x-5} ${y+2} Q${x-6} ${y+6} ${x-3} ${y+8}`,"#a86a24",1)
    +`<text x="${x}" y="${y+7}" text-anchor="middle" font-size="9" font-weight="800" fill="#d4ad55" stroke="${K}" stroke-width=".4">$</text>`+[[x+10,y+8],[x+12.4,y+5]].map(([a,b])=>`<ellipse cx="${a}" cy="${b}" rx="3" ry="1.6" fill="#d4ad55" stroke="${K}" stroke-width=".8"/>`).join("");
  if(t==="door")return P(`M${x-8} ${y+10} L${x-8} ${y-3} Q${x-8} ${y-11} ${x} ${y-11} Q${x+8} ${y-11} ${x+8} ${y-3} L${x+8} ${y+10} Z`,"#7a4a26",1.8)
    +L(`M${x-2.6} ${y-10.4} L${x-2.6} ${y+10} M${x+2.6} ${y-10.4} L${x+2.6} ${y+10}`,"#5a3418",1)+L(`M${x-8} ${y-4} L${x+8} ${y-4} M${x-8} ${y+5} L${x+8} ${y+5}`,"#3a3a46",1.8)
    +`<circle cx="${x+4}" cy="${y+1}" r="2.2" fill="none" stroke="#d4ad55" stroke-width="1.4"/><circle cx="${x+4}" cy="${y-1}" r="1.1" fill="#d4ad55" stroke="${K}" stroke-width=".6"/>`+P(`M${x-11} ${y+10} L${x+11} ${y+10} L${x+11} ${y+12} L${x-11} ${y+12} Z`,"#8a7a6a",1);
  if(t==="stairs")return P(`M${x-11} ${y+10} L${x-11} ${y+4} L${x-5} ${y+4} L${x-5} ${y-2} L${x+1} ${y-2} L${x+1} ${y-8} L${x+11} ${y-8} L${x+11} ${y+10} Z`,"#8a7a6a",1.8)
    +L(`M${x-11} ${y+4.8} L${x-5} ${y+4.8} M${x-5} ${y-1.2} L${x+1} ${y-1.2} M${x+1} ${y-7.2} L${x+11} ${y-7.2}`,"#c9bca6",1.2)+`<path d="M${x+5} ${y-8} L${x+11} ${y-8} L${x+11} ${y+10} L${x+5} ${y+10} Z" fill="#000" opacity=".2"/>`+L(`M${x-8} ${y+7} L${x-6} ${y+9}`,"#5a4a3a",1);
  if(t==="entrance")return P(`M${x-10} ${y+11} L${x-10} ${y-2} Q${x-10} ${y-12} ${x} ${y-12} Q${x+10} ${y-12} ${x+10} ${y-2} L${x+10} ${y+11}`,"none",1.6)+`<path d="M${x-7} ${y+11} L${x-7} ${y-1} Q${x-7} ${y-9} ${x} ${y-9} Q${x+7} ${y-9} ${x+7} ${y-1} L${x+7} ${y+11} Z" fill="#3a2410" opacity=".25"/>`
    +L(`M${x} ${y+9} L${x} ${y-5} M${x-5} ${y} L${x} ${y-6} L${x+5} ${y}`,K,2.4)+L(`M${x-12} ${y-6} L${x-12} ${y-2} M${x+12} ${y-6} L${x+12} ${y-2}`,"#ff8a1f",2);
  if(t==="mob")return mobIcon(cx,cy,1.25,false);
  if(t==="pack")return mobIcon(cx,cy,1.2,true);
  if(t==="boss")return P(`M${x-9} ${y-4} L${x-12} ${y-13} L${x-5} ${y-8} Z M${x+9} ${y-4} L${x+12} ${y-13} L${x+5} ${y-8} Z`,"#e8283c",1.4)
    +P(`M${x-8} ${y+1} Q${x-9} ${y-10} ${x} ${y-10} Q${x+9} ${y-10} ${x+8} ${y+1} L${x+5} ${y+4} L${x+5} ${y+9} L${x-5} ${y+9} L${x-5} ${y+4} Z`,"#f5ead0",1.8)
    +`<circle cx="${x-3.5}" cy="${y-3}" r="2.6" fill="#e8283c" stroke="${K}" stroke-width="1"/><circle cx="${x+3.5}" cy="${y-3}" r="2.6" fill="#e8283c" stroke="${K}" stroke-width="1"/><circle cx="${x-4.2}" cy="${y-3.8}" r=".8" fill="#fff"/><circle cx="${x+2.8}" cy="${y-3.8}" r=".8" fill="#fff"/>`
    +L(`M${x-3} ${y+6} L${x-3} ${y+9} M${x} ${y+6} L${x} ${y+9} M${x+3} ${y+6} L${x+3} ${y+9}`,K,1.2)+L(`M${x+4} ${y-9.4} L${x+2} ${y-6.4} L${x+3.4} ${y-5}`,K,.9)+P(`M${x-1} ${y+1.6} L${x+1} ${y+1.6} L${x} ${y+3.6} Z`,K,.6);
  if(t==="secret")return `<circle cx="${x}" cy="${y}" r="10" fill="#d4ad55" opacity=".3"/>`+P(`M${x} ${y-11} L${x+3} ${y-3} L${x+11} ${y} L${x+3} ${y+3} L${x} ${y+11} L${x-3} ${y+3} L${x-11} ${y} L${x-3} ${y-3} Z`,"#d4ad55",1.4)
    +P(`M${x} ${y-6} L${x+1.6} ${y-1.6} L${x+6} ${y} L${x+1.6} ${y+1.6} L${x} ${y+6} L${x-1.6} ${y+1.6} L${x-6} ${y} L${x-1.6} ${y-1.6} Z`,"#fff6c8",.6)
    +`<path d="M${x+8} ${y-10} l.8 1.8 1.8 .8 -1.8 .8 -.8 1.8 -.8 -1.8 -1.8 -.8 1.8 -.8 Z" fill="#fff" stroke="none"/>`;
  return "";
}
/* ---------- Map walk ----------
   Each move on the Floor map is added to a trail. The next time the map is on screen with nothing else showing
   (no report, victory card or entrance), your head token walks the trail room by room, with a little hop along
   each corridor or shortcut, and every room it reaches plays a short reaction on its icon: a chest pops and
   spits coins, a trap snaps, a shrine flares, a door swings, a mob room bursts. Kept in memory only (a reload just
   shows where you are). Quick mode and reduced motion skip it. Rendering is time-based, so a redraw mid-walk
   carries on from the same moment. */
const MWALK={w:null,timer:null},MW_STEP=430,MW_LEAD=280,MW_KEEP=7;
function mapTrail(m,from,kind){
  if(calmMotion()||prefs.showMode==="quick"||from===m.pos)return;
  const key=m.week+"|"+m.floor;let w=MWALK.w;
  if(!w||w.key!==key||w.at||w.pts[w.pts.length-1]!==from)w=MWALK.w={key,pts:[from],kinds:[null],at:0};
  w.pts.push(m.pos);w.kinds.push(kind);
  if(w.pts.length>MW_KEEP){w.pts=w.pts.slice(-MW_KEEP);w.kinds=w.kinds.slice(-MW_KEEP);w.kinds[0]=null;}
  if(!MWALK.timer)MWALK.timer=setInterval(mwCheck,400);
}
function mwLive(m){const w=MWALK.w;if(!w)return null;
  if(!m||w.key!==m.week+"|"+m.floor||w.pts[w.pts.length-1]!==m.pos){MWALK.w=null;return null;}return w;} // undone, or a new floor
const mwDur=w=>MW_LEAD+(w.pts.length-1)*MW_STEP;
const mwXY=(m,i)=>[10+m.rooms[i].x*58+29,10+m.rooms[i].y*58+29]; // room centres, as mapSVG lays them out
function mwCheck(){
  const w=MWALK.w;if(!w){clearInterval(MWALK.timer);MWALK.timer=null;return;}
  if(w.at)return;const m=player&&player.map;if(!mwLive(m))return;
  if(document.hidden||showBusy()||SHOWQ.busy||ENTR.going||ENTR.wait.size||document.querySelector("#zoomWrap"))return;
  const svg=document.querySelector("#mapBox .mapwrap svg");if(!svg)return;const r=svg.getBoundingClientRect();if(!r.height)return;
  const vb=svg.viewBox.baseVal,{head,bottom}=viewBand();
  const at=w.pts.map(i=>{const [x,y]=mwXY(m,i);return [r.left+x/vb.width*r.width,r.top+y/vb.height*r.height];}),pad=r.width/vb.width*30;
  if(!at.every(([x,y])=>y>head+10&&y<bottom-10))return; // every room on the walk is in view
  const pops=[...document.querySelectorAll("#toasts .toast,#crawlCam")].map(t=>t.getBoundingClientRect()).filter(q=>q.height);
  if(at.some(([x,y])=>pops.some(q=>x>q.left-pad&&x<q.right+pad&&y>q.top-pad&&y<q.bottom+pad)))return; // a popup over the walk
  w.at=Date.now();renderMap();
  setTimeout(()=>{if(MWALK.w===w)MWALK.w=null;},mwDur(w)+2000);
}
// After the map is drawn: park the token at the start of an unplayed walk, or run (or resume) the walk.
function mwApply(m){
  const w=mwLive(m),tok=document.getElementById("mapTok");if(!tok||!w)return;
  const e=mwXY(m,m.pos),off=w.pts.map(i=>{const p=mwXY(m,i);return [p[0]-e[0],p[1]-e[1]];}),T=([x,y],h)=>`translate(${x}px,${y-(h||0)}px)`;
  if(tok.__an){try{tok.__an.cancel();}catch(e){}tok.__an=null;}
  const fr=document.getElementById("mapHere");
  if(!w.at){tok.style.transform=T(off[0]);if(fr)fr.style.transform=T(off[0]);return;}
  tok.style.transform="";
  if(fr){const fk=[{transform:T(off[0]),offset:0,easing:"step-end"}];for(let k=1;k<off.length;k++)fk.push({transform:T(off[k]),offset:(MW_LEAD+k*MW_STEP)/mwDur(w),easing:"step-end"});
    if(fk[fk.length-1].offset<1)fk.push({transform:T(off[off.length-1]),offset:1});
    try{const fa=fr.animate(fk,{duration:mwDur(w),fill:"both"});fa.currentTime=Math.min(mwDur(w),Date.now()-w.at);
      fa.onfinish=()=>{setTimeout(()=>{if(MWALK.w===w)MWALK.w=null;if(fr.isConnected)renderMap();},1900);};}catch(e){}}
  const dur=mwDur(w),kf=[{transform:T(off[0]),offset:0},{transform:T(off[0]),offset:MW_LEAD/dur,easing:"ease-in-out"}];
  for(let k=1;k<off.length;k++){const a=off[k-1],b=off[k],t0=MW_LEAD+(k-1)*MW_STEP;
    kf.push({transform:T([(a[0]+b[0])/2,(a[1]+b[1])/2],7),offset:(t0+MW_STEP*.5)/dur,easing:"ease-in"},{transform:T(b),offset:(t0+MW_STEP)/dur,easing:"ease-out"});}
  try{const an=tok.__an=tok.animate(kf,{duration:dur,fill:"backwards"});an.currentTime=Math.min(dur,Date.now()-w.at);}catch(err){}
}
// Reactions for the rooms on a walk that's playing: {room: [kind, ms until it plays (negative once it has started)]}
function mwReacts(m){const w=MWALK.w,o={};if(!w||!w.at||!m||w.key!==m.week+"|"+m.floor)return o;const t=Date.now()-w.at;
  w.pts.forEach((i,k)=>{if(k&&w.kinds[k]&&MW_LEAD+k*MW_STEP-t>-1900)o[i]=[w.kinds[k],Math.round(MW_LEAD+k*MW_STEP-t)];});return o;}
const MW_ICON={chest:"mrx-hop",merchant:"mrx-hop",trap:"mrx-shake",mob:"mrx-shake",door:"mrx-swing",shrine:"mrx-pulse",stairs:"mrx-pulse"};
function mwFx(kind,x,y,d){
  const D=v=>` style="animation-delay:${d+(v||0)}ms`,q=[];
  const fly=(el,dx,dy,v)=>`<g class="mrp-fly"${D(v)};--dx:${dx}px;--dy:${dy}px">${el}</g>`;
  const ring=(c,r,w,v)=>`<circle class="mrp-ring"${D(v)}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const puff=(px,py,r,v)=>`<circle class="mrp-puff"${D(v)}" cx="${px}" cy="${py}" r="${r}" fill="#cbb48a" stroke="#6a5440" stroke-width="1"/>`;
  const coin=(r)=>`<circle cx="${x}" cy="${y-4}" r="${r}" fill="#d4ad55" stroke="#2a1c10" stroke-width="1.1"/><circle cx="${x-.8}" cy="${y-4.8}" r="${r*.35}" fill="#fff6c8"/>`;
  const star=(px,py,r)=>`<path d="M${px} ${py-r} L${px+r*.28} ${py-r*.28} L${px+r} ${py} L${px+r*.28} ${py+r*.28} L${px} ${py+r} L${px-r*.28} ${py+r*.28} L${px-r} ${py} L${px-r*.28} ${py-r*.28} Z" fill="#fff" stroke="none"/>`;
  const dust=()=>puff(x-12,y+15,4)+puff(x+12,y+15,4,60)+puff(x,y+17,3.4,120);
  if(kind==="chest"||kind==="merchant"){q.push(ring("#d4ad55",14,2.4));
    const n=kind==="chest"?7:4;for(let i=0;i<n;i++){const a=-Math.PI*(.12+.76*i/(n-1));q.push(fly(coin(kind==="chest"?3:2.4),Math.cos(a)*24,Math.sin(a)*24-6,40+i*35));}
    q.push(fly(star(x+10,y-12,4.5),4,-8,120),fly(star(x-11,y-8,3.4),-4,-8,220));}
  else if(kind==="trap"){q.push(ring("#e8283c",15,3));
    for(const dx of [-10,0,10])q.push(`<path class="mrp-snap"${D(Math.abs(dx)*6)}" d="M${x+dx-4} ${y+18} L${x+dx} ${y+5} L${x+dx+4} ${y+18} Z" fill="#c9bca6" stroke="#2a1c10" stroke-width="1.3"/>`);
    for(const a of [-2.4,-1.57,-.7])q.push(fly(`<path d="M${x} ${y} l${Math.cos(a)*5} ${Math.sin(a)*5}" stroke="#e8283c" stroke-width="2.6" stroke-linecap="round"/>`,Math.cos(a)*20,Math.sin(a)*20,60));}
  else if(kind==="shrine"){q.push(ring("#d4ad55",13,3),ring("#9fe8a0",9,2,160));
    [[-9,0],[2,120],[10,240]].forEach(([dx,v])=>q.push(fly(`<path d="M${x+dx} ${y-2} l0 -7 M${x+dx-3.5} ${y-5.5} l7 0" stroke="#7fe08a" stroke-width="2.4" stroke-linecap="round"/>`,0,-18,v)));}
  else if(kind==="stairs"){q.push(ring("#d4ad55",15,3));
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;q.push(fly(`<path d="M${x+Math.cos(a)*10} ${y+Math.sin(a)*10} l${Math.cos(a)*6} ${Math.sin(a)*6}" stroke="#d4ad55" stroke-width="2.4" stroke-linecap="round"/>`,Math.cos(a)*12,Math.sin(a)*12,i*20));}}
  else if(kind==="mob"){q.push(ring("#e8283c",15,3));
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.3;q.push(fly(`<path d="M${x+Math.cos(a)*12} ${y+Math.sin(a)*12} L${x+Math.cos(a+.18)*18} ${y+Math.sin(a+.18)*18} L${x+Math.cos(a)*22} ${y+Math.sin(a)*22}" fill="none" stroke="#2a1c10" stroke-width="2.2" stroke-linejoin="round"/>`,Math.cos(a)*6,Math.sin(a)*6,i*25));}}
  else if(kind==="door")q.push(dust(),puff(x-16,y+8,3,180),puff(x+16,y+8,3,200));
  else q.push(dust()); // empty rooms, and rooms you walk back through
  return `<g class="mrxp" pointer-events="none" transform="translate(${x} ${y}) scale(1.3) translate(${-x} ${-y})">${q.join("")}</g>`; // 30% larger than drawn
}
function mapSVG(m){
  const S=58,P=10,W=MAP_W*S+P*2,H=MAP_H*S+P*2,K="#2a1c10",c=(x,y)=>[P+x*S+S/2,P+y*S+S/2];
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Floor ${m.floor} map, room ${m.pos+1} of ${mapLen(m)}"><defs><pattern id="mapgrid" width="${S}" height="${S}" patternUnits="userSpaceOnUse" x="${P}" y="${P}"><path d="M${S} 0 L0 0 0 ${S}" fill="none" stroke="#a88a5a" stroke-width=".8" stroke-dasharray="2 3"/></pattern>${MAP_HATCH("mp")}</defs>`;
  s+=mapParchment(W,H,"mp","map"+m.week+"-"+m.floor)+`<rect x="${P}" y="${P}" width="${MAP_W*S}" height="${MAP_H*S}" fill="url(#mapgrid)" opacity=".7"/>`;
  const tilt=mapRand("tilt"+m.week+m.floor),ang=m.rooms.map(()=>((tilt()*2-1)*2.2).toFixed(1));
  const RX=mwReacts(m),WK=mwLive(m);let tok="";
  const far=farOf(m),rev=new Set(m.rev||[]),visible=i=>i<=far||rev.has(i),fresh=m.fresh&&Date.now()-m.fresh.at<6000?new Set(m.fresh.rooms):new Set();
  // corridors (secret links only once found)
  m.rooms.forEach((rm,i)=>{if(!i||!visible(i)||!visible(i-1))return;const [a,b]=c(m.rooms[i-1].x,m.rooms[i-1].y),[x,y]=c(rm.x,rm.y);
    s+=`<path${fresh.has(i)?' class="mapnew"':""} d="M${a} ${b} L${x} ${y}" stroke="#3a2814" stroke-width="7.4" stroke-linecap="round"/><path${fresh.has(i)?' class="mapnew"':""} d="M${a} ${b} L${x} ${y}" stroke="#e6d2a2" stroke-width="3" stroke-linecap="round"/><path${fresh.has(i)?' class="mapnew"':""} d="M${a} ${b} L${x} ${y}" stroke="#a88a5a" stroke-width="1" stroke-dasharray="2 4"/>`;});
  (m.secrets||[]).forEach(se=>{if(!se.found)return;const r0=m.rooms[se.link],[a,b]=c(r0.x,r0.y),[x,y]=c(se.x,se.y);s+=`<path d="M${a} ${b} L${x} ${y}" stroke="${K}" stroke-width="5" stroke-dasharray="4 3"/>`;});
  // Fog over every cell nobody has charted
  const known=new Set();m.rooms.forEach((rm,i)=>{if(visible(i))known.add(rm.x+","+rm.y);});(m.secrets||[]).forEach(se=>{if(se.found||se.located)known.add(se.x+","+se.y);});
  {const b=player.boss;if(lairMode(b)&&b.week===m.week)(m.lairs||[]).forEach(lc=>{const L=b.lairs[lc.li];if(L&&(L.found||visible(lc.link)))known.add(lc.x+","+lc.y);});}
  for(let gx=0;gx<MAP_W;gx++)for(let gy=0;gy<MAP_H;gy++){if(known.has(gx+","+gy))continue;const [x,y]=c(gx,gy);s+=`<rect x="${x-S/2+1}" y="${y-S/2+1}" width="${S-2}" height="${S-2}" rx="10" fill="#3a2a1c" opacity=".8"/><rect x="${x-S/2+1}" y="${y-S/2+1}" width="${S-2}" height="${S-2}" rx="10" fill="url(#mphatch)"/><path d="M${x-14} ${y+4} q6 -8 12 -2 q6 -9 14 0" fill="none" stroke="#6a5440" stroke-width="2" stroke-linecap="round"/>`;}
  // The walk to a target you picked, as a dotted red route
  // Shortcut passages: drawn once both rooms are on your map; usable once you've walked both
  (m.links||[]).forEach(([i,j])=>{if(!visible(i)||!visible(j))return;const [a,b]=c(m.rooms[i].x,m.rooms[i].y),[x,y]=c(m.rooms[j].x,m.rooms[j].y),open=i<=far&&j<=far;
    s+=`<path d="M${a} ${b} L${x} ${y}" stroke="${K}" stroke-width="6" stroke-linecap="round"${open?"":' opacity=".45"'}/><path d="M${a} ${b} L${x} ${y}" stroke="#9fd0a0" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="3 3"${open?"":' opacity=".45"'}/>`;});
  if(m.tgt!=null&&m.tgt!==m.pos){const pth=mapPath(m,m.pos,m.tgt)||[];let d="";pth.forEach((i,k)=>{const [x,y]=c(m.rooms[i].x,m.rooms[i].y);d+=(k?"L":"M")+x+" "+y+" ";});
    if(d)s+=`<path d="${d}" fill="none" stroke="#e8283c" stroke-width="2.6" stroke-dasharray="5 5" opacity=".85"/>`;}
  m.rooms.forEach((rm,i)=>{if(!visible(i))return;const [x,y]=c(rm.x,rm.y),here=i===m.pos&&!WK,past=i<=far&&!here,nw=fresh.has(i); // mid-walk, the red frame travels with the token instead
    s+=`<g${nw?' class="mapnew"':""}><rect x="${x-21}" y="${y-21}" width="42" height="42" rx="6" fill="${here?"#fff3c4":past?"#f2e4c2":"#dcc596"}" stroke="${here?"#e8283c":K}" stroke-width="${here?4:2.4}" ${!past&&!here?'stroke-dasharray="5 3"':""} transform="rotate(${ang[i]} ${x} ${y})"/>`;
    const bossDead=(rm.boss!=null&&player.boss&&player.boss.week===m.week&&(player.boss.defeated||player.boss.tier>rm.boss))||((rm.t==="mob"||rm.t==="pack")&&rm.cleared);
    const rx=RX[i],rxc=rx&&MW_ICON[rx[0]];
    s+=`<g opacity="${(past&&rm.t!=="merchant")||bossDead?.55:1}"${rxc?` class="mrx ${rxc}" style="animation-delay:${rx[1]}ms"`:""}>${mapIcon(rm.t==="door"&&rm.open?"entrance":rm.t,x,y)}</g>`
      +(rm.t==="stairs"&&rm.boss!=null&&!bossDead?`<g transform="translate(${x+12} ${y+12}) scale(.55)">${mapIcon("boss",0,0)}</g>`:"")
      +(rm.t==="chest"&&rm.guard&&!rm.cleared&&i>far?`<g transform="translate(${x+13} ${y-13})">${mobIcon(0,0,.7,false)}</g>`:"")
      +(bossDead?`<path d="M${x-12} ${y-12} L${x+12} ${y+12} M${x+12} ${y-12} L${x-12} ${y+12}" stroke="#e8283c" stroke-width="3"/>`:"")+(rm.t==="merchant"&&rm.sold?`<path d="M${x-12} ${y+12} L${x+12} ${y-12}" stroke="#e8283c" stroke-width="3"/>`:"")+`</g>`;
    if(i<=far+1)s+=`<rect class="maproom" data-maproom="${i}" x="${x-23}" y="${y-23}" width="46" height="46" rx="7" fill="transparent" stroke="none"><title>${i<=far?(i===m.pos?"You are here":"Walk back to room "+(i+1)):"Head forward"}</title></rect>`;
    if(m.tgt!=null&&i===m.tgt&&i!==m.pos)s+=`<rect x="${x-25}" y="${y-25}" width="50" height="50" rx="8" fill="none" stroke="#e8283c" stroke-width="2.6" stroke-dasharray="6 4" pointer-events="none"/>`;
    if(rx)s+=mwFx(rx[0],x,y,rx[1]);
    if(i===m.pos&&WK)tok+=`<g id="mapHere" pointer-events="none"><rect x="${x-21}" y="${y-21}" width="42" height="42" rx="6" fill="none" stroke="#e8283c" stroke-width="4" transform="rotate(${ang[i]} ${x} ${y})"/></g>`;
    if(i===m.pos)tok+=`<g id="mapTok" pointer-events="none"><g class="mapme">${headToken(Object.assign({},wearing(player),player.look?{look:player.look}:{},rcLook(player)),x+16,y-16,12,"#e8283c","mm"+i)}</g></g>`;});
  (m.secrets||[]).forEach(se=>{if(!se.found&&!se.located)return;const [x,y]=c(se.x,se.y);
    if(se.found)s+=`<rect x="${x-19}" y="${y-19}" width="38" height="38" rx="6" fill="#fff3c4" stroke="${K}" stroke-width="2.4" stroke-dasharray="5 3"/>${mapIcon("secret",x,y)}`;
    else{const r0=m.rooms[se.link],[a,b]=c(r0.x,r0.y);if(se.link<=far)s+=`<rect class="maproom" data-maproom="${se.link}" x="${x-21}" y="${y-21}" width="42" height="42" fill="transparent" stroke="none"><title>Walk to its door in room ${se.link+1}</title></rect>`;s+=`<g class="${se.fresh&&Date.now()-se.fresh<6000?"mapnew":""}"><path d="M${a} ${b} L${x} ${y}" stroke="#e8283c" stroke-width="2.4" stroke-dasharray="3 4"/><rect x="${x-17}" y="${y-17}" width="34" height="34" rx="6" fill="#e2cfa2" stroke="#e8283c" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M${x-8} ${y-8} L${x+8} ${y+8} M${x+8} ${y-8} L${x-8} ${y+8}" stroke="#e8283c" stroke-width="3.4" stroke-linecap="round"/></g>`;}});
  {const b=player.boss,LM=lairMode(b)&&b.week===m.week;
   (m.lairs||[]).forEach(lc=>{const L=LM?b.lairs[lc.li]:null;if(!L)return;const seen=L.found||visible(lc.link);if(!seen)return;
    const r0=m.rooms[lc.link],[a,bb]=c(r0.x,r0.y),[x,y]=c(lc.x,lc.y),fighting=b.cur===lc.li;
    s+=`<path d="M${a} ${bb} L${x} ${y}" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M${a} ${bb} L${x} ${y}" stroke="#c96a5a" stroke-width="2.6" stroke-linecap="round"/>`;
    s+=`<rect x="${x-19}" y="${y-19}" width="38" height="38" rx="6" fill="${L.found?"#f3c6c6":"#e2cfa2"}" stroke="${fighting?"#e8283c":K}" stroke-width="${fighting?4:2.4}"${L.found?"":' stroke-dasharray="5 3"'}/>`;
    s+=L.found?`<g opacity="${L.dead?.5:1}">${mapIcon("boss",x,y)}</g>`:`<text x="${x}" y="${y+7}" text-anchor="middle" font-size="20" font-weight="800" fill="#7a3a2a" font-family="Georgia,serif">?</text>`;
    if(L.dead)s+=`<path d="M${x-12} ${y-12} L${x+12} ${y+12} M${x+12} ${y-12} L${x-12} ${y+12}" stroke="#e8283c" stroke-width="3"/>`;
    if(L.found&&!L.dead)s+=`<rect class="maproom" data-lair="${lc.li}" x="${x-21}" y="${y-21}" width="42" height="42" fill="transparent" stroke="none"><title>${esc(L.n)}: tap for the fight</title></rect>`;});
   if(LM){const f=b.lairs.find(l=>l.t===5),st=m.rooms[mapLen(m)-1];if(f&&f.found&&visible(mapLen(m)-1)){const [x,y]=c(st.x,st.y);
     s+=f.dead?`<path d="M${x-12} ${y-12} L${x+12} ${y+12} M${x+12} ${y-12} L${x-12} ${y+12}" stroke="#e8283c" stroke-width="3"/>`:`<g transform="translate(${x+12} ${y+12}) scale(.55)">${mapIcon("boss",0,0)}</g><rect class="maproom" data-lair="${b.lairs.indexOf(f)}" x="${x+2}" y="${y+2}" width="20" height="20" fill="transparent" stroke="none"><title>${esc(f.n)}: tap for the fight</title></rect>`;}}}
  s+=tok+`<text x="${W-P-4}" y="${H-5}" text-anchor="end" font-size="10.5" font-style="italic" fill="#5a3a18" font-family="Georgia,serif">Floor ${m.floor}</text>`;
  // an inked compass rose in the top corner (v3.29.0)
  {const cx=W-26,cy=24,r=13,k="#3a2814";s+=`<g opacity=".7" aria-hidden="true"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${k}" stroke-width=".8"/><path d="M${cx} ${cy-r-5} L${cx+3} ${cy} L${cx} ${cy+r+3} L${cx-3} ${cy} Z" fill="${k}"/><path d="M${cx-r-3} ${cy} L${cx} ${cy-2.4} L${cx+r+3} ${cy} L${cx} ${cy+2.4} Z" fill="none" stroke="${k}" stroke-width=".8"/><text x="${cx}" y="${cy-r-7}" text-anchor="middle" font-size="7" font-family="Cinzel,Georgia,serif" fill="${k}">N</text></g>`;}
  return s+`</svg>`;
}
/* Lair buttons under the map / in the boss window: the doorway you're standing at, or the fight you're in. */
function lairFightHTML(m){
  const b=player.boss;if(!lairMode(b)||b.defeated||!m)return "";
  if(b.cur!=null)return `<div class="lairbar"><span>⚔ Fighting <b>${esc(b.name)}</b>.</span><button class="btn ghost sm" type="button" data-lretreat>Retreat</button></div>`;
  const here=b.lairs.map((L,i)=>({L,i})).filter(({L,i})=>!L.dead&&L.found&&lairDoor(m,i)===m.pos);
  return here.map(({L,i})=>`<div class="lairbar"><span><b>${esc(L.n)}</b>'s lair is right here.${b.charge?` ⚡ ${b.charge} Charge ready.`:""}</span><button class="btn gold sm" type="button" data-lfight="${i}">Enter the lair</button></div>`).join("");
}
function wireLairBtns(el){
  el.querySelectorAll("[data-lfight]").forEach(x=>x.onclick=()=>lairPrompt(+x.dataset.lfight));
  el.querySelectorAll("[data-lretreat]").forEach(x=>x.onclick=retreatLair);
  el.querySelectorAll("[data-lopen]").forEach(x=>x.onclick=()=>lairPrompt(+x.dataset.lopen));
}
/* Swap a panel's contents only when the markup actually changed: an identical redraw is skipped, which saves the
   rebuild and the re-layout. Only for panels whose wiring uses onclick= (re-assigning is harmless), never addEventListener. */
function setHTML(el,h){if(el.__h===h&&el.firstChild)return false;el.innerHTML=h;el.__h=h;return true;}
function renderMap(){
  const el=$("mapBox");if(!el||!playerExists||!player.boss)return;
  const had=player.map&&player.map.week===player.boss.week&&player.map.floor===player.boss.floor;
  const m=ensureMap();if(!had)persist();
  const cur=m.rooms[m.pos],nx=m.rooms[m.pos+1],found=(m.secrets||[]).filter(s=>s.found).length;
  const merch=m.rooms.find((r,i)=>r.t==="merchant"&&i<=farOf(m)&&!r.sold);let mh="";
  const far=farOf(m),away=m.tgt!=null?Math.max(0,((mapPath(m,m.pos,m.tgt)||[]).length||Math.abs(m.tgt-m.pos)+1)-1):0,doorHere=(m.secrets||[]).some(s=>!s.found&&s.located&&s.link===(m.tgt!=null?m.tgt:m.pos));
  const bt=m.tgt!=null?`<div class="mapbt"><span>${away?`Walking back to <b>room ${m.tgt+1}</b>: ${away} quest${away===1?"":"s"} away.`:`Holding at <b>room ${m.pos+1}</b>.`}${doorHere?" A marked secret room opens off this room: finish a quest here to pry it open.":""}</span>
      <button class="btn gold sm" type="button" id="mapFwd">Head forward</button></div>`
    :far>0?`<div class="muted mapbt-hint">Tap any room you've explored to walk back to it.${(m.links||[]).some(([i,j])=>i<=far&&j<=far)?" Green dotted passages are shortcuts you can cut through.":""}${(m.secrets||[]).some(s=>!s.found&&s.located&&s.link<=far)?" Tap a marked secret room to walk to its door.":""}</div>`:"";
  const sp=+player.spSteps||0,need=spareNeed(m),fight=!!(player.boss&&player.boss.hunt&&player.boss.engaged&&!player.boss.defeated);
  const spare=sp||need?`<div class="mapspare"><span class="sp-pips" title="Spare steps: ${sp} of ${SPARE_MAX}">${Array.from({length:SPARE_MAX},(_,i)=>`<i class="${i<sp?"on":""}"></i>`).join("")}</span><span>${sp?`<b>${sp} spare step${sp===1?"":"s"}</b>`:"No spare steps"}${!sp?". A quest that can't move you (holding, or stuck in a fight) banks one.":need&&!fight?"":". Spend them to walk through rooms you've explored, no quest needed."}</span>
      ${sp&&need&&!fight?`<button class="btn sm" type="button" id="spareGo">${need<=sp?`Walk there now (${need})`:`Walk ${sp} of ${need} rooms now`}</button>`:""}</div>`:"";
  if(merch){const it=ITEMS.find(i=>i.id===merch.item),price=priceOf(MERCH_PRICE[it.rar]||200),own=player.owned.includes(it.id);
    mh=`<div class="merch"><span class="mini-ico">${lootIconSVG(it.id)}</span><div class="what"><b class="rar-${it.rar}">${esc(it.n)}</b><span>${RARITY[it.rar].n} · ${esc(it.d)}</span></div>
      <button class="btn gold sm" type="button" id="buyMerch" ${own||player.gold<price?"disabled":""}>${own?"Owned":price+" gold"}</button></div>`;}
  setHTML(el,`<div class="mapwrap">${mapSVG(m)}</div>
    <div class="mapinfo"><div><b>Room ${m.pos+1} of ${mapLen(m)}</b> · ${esc(ROOM[cur.t].n)}${far>=mapLen(m)-1?" · floor fully mapped":""}</div>${bt}
      ${spare}${lairFightHTML(m)}
      <div class="muted">${player.boss&&player.boss.hunt&&player.boss.engaged&&!player.boss.defeated?(lairMode(player.boss)?`You're in ${esc(player.boss.name)}'s lair. Every quest hits it until it falls, or you retreat.`:`${esc(player.boss.name)} blocks the way. Beat it to keep exploring.`)
        :m.tgt!=null||m.pos<far?"":far>=mapLen(m)-1?"Nothing left to explore. The stairwell opens when the Floor boss falls.":!(m.rev||[]).includes(m.pos+1)?"The way ahead is fog. Each finished quest moves you one room deeper; bosses drop maps that chart what's coming.":nx.t==="door"&&!nx.open?`Next: a sealed door. Finish an Elite or harder quest, or ${3-(m.lock||0)} more quest${3-(m.lock||0)===1?"":"s"} to pick the lock.`:"Each finished quest moves you one room deeper."} Secret rooms found: ${found} of ${(m.secrets||[]).length}${(m.secrets||[]).some(se=>se.located&&!se.found)?" · one is marked with a red X: walk to the room it hangs off and finish any quest there, or finish an Elite quest anywhere":""}. Maps this floor: ${m.drops||0}.</div>
      ${(m.log||[]).length?`<ul class="maplog">${m.log.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`:""}</div>${mh}
    <details class="maplegend"><summary>Map key</summary>${(m.hunt?["boss"]:[]).concat(["mob","pack","ambush","chest","trap","shrine","merchant","door","stairs","secret"]).map(k=>`<div><svg viewBox="0 0 30 30" width="26" height="26">${mapIcon(k,15,15)}</svg><span><b>${ROOM[k].n}</b> ${esc(ROOM[k].d)}</span></div>`).join("")}</details>`);
  const bm=$("buyMerch");if(bm)bm.onclick=buyMerchant;
  el.querySelectorAll("[data-maproom],[data-lair]").forEach(r=>r.onclick=()=>{if(r.dataset.lair!=null)lairPrompt(+r.dataset.lair);else mapGo(+r.dataset.maproom);});
  wireLairBtns(el);
  const mf=$("mapFwd");if(mf)mf.onclick=()=>mapGo(9999);
  const sg=$("spareGo");if(sg)sg.onclick=spareWalk;
  mwApply(m);
}

/* ---------- Rival crawlers ----------
   Invented crawlers with set paces relative to your own boss budget, so the board scales with you.
   Score is boss damage this floor. Rivals start the week with a small head start, and some get eliminated
   partway through. The top-10 payout opens from day 3 and the #1 payout from midweek, so a big Monday
   morning can't buy them. */
const RIVALS=[["Brenda Ashcombe","Spreadsheet Paladin",1.6],["Duke Marrowby","Gym Bro Warlock",1.45],["Tamsin Vee","Inbox Zero Monk",1.32],
  ["Rolf the Adequate","Errand Barbarian",1.2],["Priya Kettleworth","Meal-Prep Cleric",1.1],["Gus Harrow","Reply-All Rogue",1.02],
  ["Old Man Fennick","Lawn Druid",.96],["Juno Sparks","Side-Hustle Bard",.9],["Ines Calloway","Budget Necromancer",.84],
  ["Wendell Pike","Procrastimancer",.78],["Hattie Bramble","Garage Sorceress",.72],["Lottie Grim","Laundry Ranger",.66],
  ["Bartholomew Quill","Committee Knight",.6],["Rook Delacroix","Group-Chat Assassin",.54],["Marguerite Bloom","Calendar Witch",.48],
  ["Pip Tolliver","Snack Alchemist",.42],["Skeet","Chaos Gremlin",.36],["Barnaby Fitch","Nap Monk",.3],["Doug","Just Doug",.24]];
const DEATHS=["walked into an obviously trapped room","tried to pet the wrong goblin","opened a box marked DO NOT OPEN","rage-quit during a group project",
  "got out-negotiated by a vending machine","fell asleep in a hallway with no safe room","argued with the announcer. Live.","stepped on the one tile everyone warned about"];
const weekFrac=b=>Math.max(0,Math.min(1,(Date.now()-dayStartMs(b.week))/(7*864e5)));
function rivalBoard(b){
  const f=weekFrac(b),day=Math.min(6,Math.floor(f*7));
  return RIVALS.map(([n,c,pace])=>{
    const r=srand(b.week+"|"+n);
    const target=b.budget*pace*(.8+r()*.4)*.8,curve=.55+r()*.4,dies=r()<.1,deathF=.3+r()*.6,cause=spick(r,DEATHS);
    const fe=dies?Math.min(f,deathF):f,jr=srand(b.week+"|"+n+"|"+day);
    return {n,c,score:Math.round(target*(.08+.92*Math.pow(fe,curve))*(1+(jr()-.5)*.1)),dead:dies&&f>=deathF,cause};
  });
}
function standings(){
  const b=player.boss;if(!playerExists||!b||b.tier==null)return null;
  const rv=rivalBoard(b),me={n:player.name,c:"You",score:b.total||0,me:true,sk:mySkulls()};
  {const W=player.rvwk&&player.rvwk.wk===b.week?player.rvwk:null;if(W)for(const x of rv){
    if(W.kill.includes(x.n)&&!x.dead){x.dead=true;x.cause="came after you and didn't walk away. ☠ Killed by you.";}
    else if(W.ko.includes(x.n))x.c+=" · 💫 KO'd by you";}}
  const list=rv.filter(x=>!x.dead).concat(me).sort((a,c)=>c.score-a.score||(a.me?1:c.me?-1:0));
  // Crewmates show up on the board for bragging rights; rewards (rank) still count the invented rivals only.
  let crew=[];try{crew=crewRanks(b.week).filter(x=>!x.me&&!x.pending).map(x=>({n:x.n,c:`👥 Party · Floor ${x.f||1}`,score:x.s,crew:true,col:x.col,sk:x.sk}));}catch(e){}
  const shown=list.concat(crew).sort((a,c)=>c.score-a.score||(a.me?1:c.me?-1:0));
  return {list,shown,dead:rv.filter(x=>x.dead),rank:list.indexOf(me)+1,of:list.length,srank:shown.indexOf(me)+1,crew:crew.length};
}
/* This week's boss damage for everyone in your party (from their cards), you included. */
function crewRanks(wk){
  if(!party||!party.cards)return [];const me=myUid();
  return partyMembers().map(uid=>{const c=uid===me?myCard():party.cards[uid];if(!c)return null;
    const base={uid,me:uid===me,n:uid===me?"You":c.name||"Crawler",col:rfColor(uid),f:c.floor,sk:skullsFor(uid)};
    // No score yet: they haven't opened the latest version, or haven't played since this week's floor opened.
    if(!c.rk)return Object.assign(base,{s:0,pending:"old"});
    if(c.rk.wk!==wk)return Object.assign(base,{s:0,pending:"idle"});
    return Object.assign(base,{s:c.rk.s||0,f:c.rk.f});}).filter(Boolean).sort((a,b)=>(a.pending?1:0)-(b.pending?1:0)||b.s-a.s);
}
function checkRank(){
  const st=standings();if(!st)return {ch:false,evs:[]};
  const b=player.boss,me=b.total||0,evs=[];let ch=false;
  let R=player.rank;if(!R||R.week!==b.week){R=player.rank={week:b.week,last:st.rank,best:st.rank,top10:false,no1:false};ch=true;}
  if(st.rank!==R.last){if(st.rank<R.last&&me>0)say("rankup",{rank:st.rank,rival:st.list[st.rank]?st.list[st.rank].n:"nobody"});R.last=st.rank;ch=true;}
  if(st.rank<R.best){R.best=st.rank;ch=true;}
  if(me>0&&(!player.bestRank||st.rank<player.bestRank)){player.bestRank=st.rank;ch=true;}
  if(me>0&&st.rank<=10&&!R.top10&&weekFrac(b)>=2/7){R.top10=true;ch=true;player.viewers=(player.viewers||0)+10000;evs.push("topten");
    pushEvent(`Cracked the crawler top 10 at #${st.rank}`);toast(`<span class="big">Top 10</span> You're #${st.rank} of ${st.of} crawlers this floor. +10K viewers.`,"lvl");}
  if(me>0&&st.rank===1&&!R.no1&&weekFrac(b)>=.4){R.no1=true;ch=true;player.viewers=(player.viewers||0)+50000;giveBox("silver","Number one crawler");player.deeds=(player.deeds||0)+1;evs.push("number1");
    pushEvent("Reached #1 in the crawler rankings");toast(`<span class="big">Number one</span> You're the top crawler on Floor ${b.floor}. +50K viewers and a Silver Box.`,"lvl");}
  return {ch,evs};
}

/* Runs on every render once data has loaded: daily safe-room visit, sponsor milestones, contract deadlines, rankings. */
function systemsTick(){
  let ch=false;const evs=[];
  try{habitTick();}catch(e){console.error("habits",e);}
  try{if(godTick())ch=true;}catch(e){console.error("gods",e);}
  if(!safeToday()){enterSafe();ch=true;}
  const n=viewerStep(player.viewers||0);
  if(player.sponsorStep==null){player.sponsorStep=Math.max(0,n-1);ch=true;}
  while(player.sponsorStep<n){const o=makeOffer(player.sponsorStep++);player.offers=(player.offers||[]).concat(o).slice(-3);ch=true;
    pushEvent(`${o.brand} wants to sponsor you (${fmtViewers(o.milestone)} viewers)`);
    setTimeout(()=>toast(`<span class="big">Sponsor offer</span> ${esc(o.brand)} noticed your ${fmtViewers(o.milestone)} viewers. The offer's waiting in the safe room.`,"lvl",()=>setTab("safe"),"See offer"),500);}
  const td=today(),keep=[];
  for(const k of (player.contracts||[])){
    if(td>k.deadline){const lost=Math.min(player.gold,k.stake);player.gold-=lost;player.viewers=Math.round((player.viewers||0)*.95);ch=true;
      pushEvent(`Broke the ${k.brand} contract: −${lost} gold`,true);
      setTimeout(()=>toast(`You missed your ${esc(k.brand)} contract. They kept ${lost} gold and are "reevaluating the partnership."`,"bad"),700);}
    else keep.push(k);
  }
  player.contracts=keep;
  if(showTick())ch=true;
  if(ui.escapeNote){const e=ui.escapeNote;ui.escapeNote=null;
    setTimeout(()=>toast(`Caught on the stairs! The Floor ${e.floor} stairwell closed with ${e.left} boss${e.left===1?"":"es"} still standing. You dropped ${e.gold} gold and ${fmtViewers(e.view)} viewers changed the channel. You start this floor as a Straggler: −10% XP for two days.`,"bad"),900);}
  const bb=player.boss;
  if(bb&&bb.tier!=null){
    if(!player.created){player.created=Date.now();ch=true;}
    if(!bb.theme){bb.theme=themeFor(bb.floor);ch=true;}
    const key=bb.week+"|"+bb.theme;
    if(player.themeSeen!==key){
      player.themeSeen=key;ch=true;
      if(!(player.themesSeen||[]).includes(bb.theme))player.themesSeen=(player.themesSeen||[]).concat(bb.theme);
      const th=themeById(bb.theme);
      if(th&&th.id!=="lobby"){pushEvent(`Floor ${bb.floor} theme: ${th.n}`);say("theme",{theme:th.n,floor:bb.floor});
        setTimeout(()=>toast(`<span class="big">Floor ${bb.floor}: ${esc(th.n)}</span> ▲ ${esc(th.boon)}. ▼ ${esc(th.bane)}.<br><span class="quip">${esc(th.flavor)}</span>`,"lvl"),400);}
      evs.push("theme");
    }
  }
  if(bb&&finalDay(bb)&&player.finalSaid!==bb.week){player.finalSaid=bb.week;ch=true;say("stairwell",{floor:bb.floor,boss:bossLabel(bb,"an unseen boss").replace(/^a/,"A")});}
  if(rcUnlocked()&&!rcDone()&&!player.pick){
    if(!player.created)player.created=Date.now();
    player.pick={races:rollPicks("race",0),classes:rollPicks("class",0),rr:false,rc:false};ch=true;
    pushEvent("Floor 3: the selection booth opened");
    setTimeout(()=>toast(`<span class="big">Floor 3</span> The selection booth is open. Choose your race and class. It's permanent.`,"lvl",()=>setTab("hero"),"Go"),600);
  }
  const rk=checkRank();if(rk.ch)ch=true;evs.push(...rk.evs);
  if(ch)persist();
  if(evs.length)setTimeout(()=>checkAch(evs),900);
}
function renderSafe(){
  const el=$("safe");if(!el)return;
  const x=safeToday();
  if(!playerExists||!x){el.hidden=false;el.innerHTML=`<h2>Safe room</h2><div class="muted" style="font-size:14px;margin-top:8px">The safe room opens once the show starts. Add a quest to begin.</div>`;return;}
  el.hidden=false;
  const open=true;
  const offers=player.offers||[],cons=player.contracts||[];
  const chips=[shelteredToday()?"Sheltering":"",x.rested?"Rested":"Rest ready",x.bounty?(x.bounty.done?"Bounty done":`Bounty ${x.bounty.have}/${x.bounty.need}`):"Bounty open",
    offers.length?`${offers.length} sponsor offer${offers.length>1?"s":""}`:"",cons.length?`${cons.length} contract${cons.length>1?"s":""}`:""].filter(Boolean);
  if(!open){
    el.className="panel safepanel shut";
    el.innerHTML=`<button class="safehead" type="button" id="safeToggle" aria-expanded="false"><span class="label">Safe room</span><span class="chips">${chips.map(c=>`<span class="chip${/offer/.test(c)?" hot":""}">${esc(c)}</span>`).join("")}</span><span class="caret">▾</span></button>`;
    $("safeToggle").onclick=()=>{ui.safeOpen=true;render();};return;
  }
  el.className="panel safepanel";
  const mx=maxHp(player),gain=Math.min(mx-player.hp,Math.round(mx*.3));
  const bounty=x.bounty?`<div class="goal${x.bounty.done?" done":""}"><b>${esc(goalText(x.bounty))}</b><span>${x.bounty.done?"Paid out. Come back tomorrow for a new board.":`${x.bounty.have} of ${x.bounty.need} · pays ${x.bounty.gold} gold${x.bounty.box?" + Bronze Box":""} · expires at ${DAY_END_TXT}`}</span></div>`
    :x.opts.length?`<div class="opts">${x.opts.map((o,i)=>`<button class="opt" type="button" data-bounty="${i}"><b>${esc(goalText(o))}</b><span>${o.gold} gold${o.box?" + Bronze Box":""}</span></button>`).join("")}</div><div class="muted" style="font-size:14px">Pick one. It has to be done today.</div>`
    :`<div class="muted">The board's empty. Add some quests and come back tomorrow.</div>`;
  el.innerHTML=`<h2>Safe room</h2>
    <div class="host"><b>${COOK}, the cook:</b> “${esc(x.host)}”</div>
    <div class="safegrid">
      ${qtSafeBox()}
      <div class="safebox"><div class="label">Rest</div><p>${x.rested?"You've rested today.":gain>0?`Nap in a booth for +${gain} HP. Once a day.`:"You're at full HP."}</p>
        <button class="btn" type="button" id="restBtn" ${x.rested||gain<=0?"disabled":""}>${x.rested?"Rested":"Rest"}</button></div>
      <div class="safebox${shelteredToday()?" sheltering":""}"><div class="label">Shelter</div><p>${shelteredToday()?"You're sheltering today. Tomorrow morning's overdue damage can't reach you. Your quests earn no viewers until "+DAY_END_TXT+"."
          :shelterUsed()?`Used ${fmtDue(player.shelter.day)}. Once per floor.`
          :"Hide out for the day: tomorrow morning, overdue quests won't hurt you or heal the boss. Your quests earn no viewers today. Once per floor."}</p>
        ${shelterUsed()?"":ui.confirmShelter?`<div class="confirm"><span>Use your one shelter this floor?</span><button class="btn gold sm" type="button" id="shelterYes">Shelter today</button><button class="btn ghost sm" type="button" id="shelterNo">Cancel</button></div>`
          :`<button class="btn" type="button" id="shelterBtn">Shelter today</button>`}</div>
      <div class="safebox wide"><div class="label">Bounty board</div>${bounty}</div>
    </div>
    ${offers.length?`<div class="label" style="margin-top:12px">Sponsor offers</div>${offers.map(o=>`<div class="offer"><div class="what"><b>${esc(o.brand)}</b> <i>“${esc(o.pitch)}”</i>
      <span>Pays a <b>${esc(BOXES[o.tier].n)}</b> now. Contract: ${esc(goalText(o.cond))} within 3 days. Finish for <b>+${o.bonus} gold</b>; miss it and they keep <b>${o.stake} gold</b>.</span></div>
      <div class="offbtns"><button class="btn gold sm" type="button" data-accept="${o.id}">Take the deal</button><button class="btn ghost sm" type="button" data-decline="${o.id}">Stay independent</button></div></div>`).join("")}`:""}
    ${cons.length?`<div class="label" style="margin-top:12px">Active contracts</div>${cons.map(k=>`<div class="goal"><b>${esc(k.brand)}: ${esc(goalText(k.cond))}</b><span>${k.cond.have} of ${k.cond.need} · due by end of ${fmtDue(k.deadline)} · +${k.bonus}g or −${k.stake}g</span></div>`).join("")}`:""}
    <div class="mail"><div class="label">Fan mail</div><p>“${esc(x.mail.text)}”</p><span>— ${esc(x.mail.from)}</span></div>
    <div class="safefoot"><button class="btn ghost sm" type="button" id="toShop">Visit the shop</button><button class="btn sm" type="button" id="leaveSafe">Head back out</button></div>`;
  $("restBtn").onclick=rest;$("leaveSafe").onclick=leaveSafe;
  {const q=$("qtOpen");if(q)q.onclick=()=>openQt(null);const h=$("qtHallOpen");if(h)h.onclick=enterHall;el.querySelectorAll("[data-qtvisit]").forEach(b=>b.onclick=()=>openQt(b.dataset.qtvisit));}
  const sb=$("shelterBtn");if(sb)sb.onclick=takeShelter;
  const sy=$("shelterYes");if(sy)sy.onclick=takeShelter;
  const sn=$("shelterNo");if(sn)sn.onclick=()=>{ui.confirmShelter=false;render();};
  $("toShop").onclick=()=>{setTab("loot");const sh=$("shop");const sec=sh&&sh.closest("section");if(sec&&sec.scrollIntoView)setTimeout(()=>sec.scrollIntoView({behavior:"smooth",block:"start"}),50);};
  el.querySelectorAll("[data-bounty]").forEach(b=>b.onclick=()=>takeBounty(+b.dataset.bounty));
  el.querySelectorAll("[data-accept]").forEach(b=>b.onclick=()=>acceptOffer(b.dataset.accept));
  el.querySelectorAll("[data-decline]").forEach(b=>b.onclick=()=>declineOffer(b.dataset.decline));
}
function renderRank(){
  const el=$("ranks");if(!el)return;const st=standings();
  if(!st){el.innerHTML=`<div class="muted" style="font-size:14px;margin-top:8px">Rankings open with the floor. Add a quest to start.</div>`;return;}
  const row=(x,i)=>`<div class="rk${x.me?" me":""}${x.crew?" crew":""}"${x.crew?` style="--crew:${x.col}"`:""}><span class="pos">#${i+1}</span><div class="what"><b>${esc(x.n)}${skullsOf(x.sk)}</b><span>${esc(x.c)}</span></div><span class="num">${x.score}</span></div>`;
  const L=st.shown,R=st.srank,me=L[R-1];
  let h=`<div class="rklist">${L.slice(0,10).map(row).join("")}`;
  if(R>10)h+=`<div class="rkgap" aria-hidden="true">⋯</div>${row(me,R-1)}`;
  h+=`</div>`;
  const ahead=R>1?L[R-2]:null;
  h+=`<div class="rknote">${R===1?"You're on top. Everyone hates that.":R>10?`${L[9].score-me.score+1} more damage to crack the top 10.`:`${ahead.score-me.score+1} more damage to pass ${esc(ahead.n)}.`}</div>`;
  if(st.crew&&st.rank!==R)h+=`<div class="muted" style="font-size:14px;margin-top:4px">Prizes only count the rival crawlers: for those you're <b>#${st.rank}</b>.</div>`;
  if(st.dead.length)h+=`<div class="label" style="margin-top:10px">Eliminated this floor</div>${st.dead.map(d=>`<div class="rkdead"><s>${esc(d.n)}</s> ${esc(d.cause)}</div>`).join("")}`;
  h+=`<div class="muted" style="font-size:14px;margin-top:6px">Score is boss damage this floor. The board resets when the stairwell closes.</div>`;
  el.innerHTML=h;
}
