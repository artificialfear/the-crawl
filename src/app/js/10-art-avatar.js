/* ---------- Feedback FX (batch 1) ----------
   After every render, compare with the last one: damage to the boss, the mobs on you or your rival floats up off
   their card as a number (just "Hit!" where HP is hidden: fog floors, Mist Stalkers); the boss card shakes; your
   avatar flashes red and shakes when you lose HP, hops when you finish a quest and glows gold on a level-up.
   Numbers are positioned from where the card was before the render, so a mob killed outright still gets one. */
const FX_SEL={boss:"#bossPanel .bossart",mob:"#mobAlert .mobalert",rv:"#rivalAlert .rvalert",me:"#avatarBox"};
const fxEl=k=>k==="me"&&camOn()?$("crawlCam"):document.querySelector(FX_SEL[k]);
function fxSnap(){const o={};for(const k in FX_SEL){const el=fxEl(k);if(el){const r=el.getBoundingClientRect();if(r.width)o[k]={x:r.left+r.width/2+scrollX,y:r.top+Math.min(r.height,160)/2+scrollY};}}return o;}
function fxNum(at,txt,kind){if(!at)return;const d=document.createElement("div");d.className="fxnum fx-"+kind;d.textContent=txt;d.setAttribute("aria-hidden","true");
  d.style.left=Math.max(scrollX+34,Math.min(scrollX+innerWidth-34,at.x+(Math.random()*30-15)))+"px";d.style.top=at.y+"px";document.body.appendChild(d);setTimeout(()=>d.remove(),1400);}
/* A mob dies in its own way: rats and goblins vanish in a dust cloud, oozes and leeches splat, ghosts and stalkers
   dissolve into wisps, scuttlers fall apart into gears, imps and loot goblins drop coins, mascots burst into confetti,
   pit fighters kick up sand, shushers scatter pages, bunnies go up in fluff. */
const FX_DEATH={rat:["dust","#9a8a7a"],goblin:["dust","#8aa83a"],ooze:["drop","#6bbf3a"],leech:["drop","#3fb4e0"],ghost:["wisp","#e8e2ff"],stalker:["wisp","#c9d2dc"],
  scuttler:["gear","#d8a03a"],imp:["coin","#d4ad55"],lootgob:["coin","#d4ad55"],mascot:["confetti","#ff8a1f"],pitfighter:["dust","#c9a46a"],shusher:["page","#f4ead0"],bunny:["fluff","#e8dccb"]};
function fxDeath(at,kind){if(!at)return;const [t,c]=FX_DEATH[kind]||FX_DEATH.rat;const box=document.createElement("div");box.className="fxdeath fd-"+t;box.setAttribute("aria-hidden","true");
  box.style.left=at.x+"px";box.style.top=at.y+"px";box.style.setProperty("--c",c);
  const glyph={gear:"⚙",coin:"●",page:"▭",confetti:"■",fluff:"✺",drop:"●",wisp:"~",dust:"●"}[t];
  let h=`<span class="fd-puff"></span>`;for(let i=0;i<12;i++){const a=i/12*Math.PI*2+Math.random()*.4,d=70+Math.random()*70;
    const col=t==="confetti"?["#ff3a8a","#d4ad55","#8fb8c8","#7dff6a"][i%4]:c;
    h+=`<span class="fd-p" style="--dx:${(Math.cos(a)*d).toFixed(0)}px;--dy:${(Math.sin(a)*d-(t==="coin"||t==="drop"?-20:20)).toFixed(0)}px;--r:${Math.round(Math.random()*540-270)}deg;color:${col};animation-delay:${(Math.random()*.08).toFixed(2)}s">${glyph}</span>`;}
  box.innerHTML=h;document.body.appendChild(box);setTimeout(()=>box.remove(),1300);}
function fxPulse(el,cls,ms){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),ms||900);}
/* Boss strike: when damage lands on the boss, your weapon swings across the boss picture itself (blade slash with a
   streak, axe chop, hammer smash with a ring, fist punch), with an impact flash; the number pops as it lands. A hit worth
   15%+ of what the boss had left is heavy: bigger weapon, a shockwave, a comic burst word and a harder shake. Your crawler
   lunges on the Hero card and the crawler cam (which switches to the battle stance). Skipped for spell hits (they have
   their own effect), Quick mode, reduced motion, and when the boss picture is off screen. Returns whether it played. */
function bossStrike(d,before){
  if(calmMotion()||prefs.showMode==="quick"||(ui.castAt&&Date.now()-ui.castAt<4000))return null;
  const art=document.querySelector(FX_SEL.boss);if(!art)return null;const r=art.getBoundingClientRect(),vh=innerHeight||800;
  const h=Math.min(r.height,320),heavy=before>0&&d/before>=.15;
  if(r.width&&r.top+h>0&&r.top<vh){strikeOn(art,heavy);return {delay:260};}
  // Off screen (an ordinary hit in Big mode doesn't scroll up): the boss cam slides in and takes the hit instead.
  const cam=bossCamIn(art);if(!cam)return null;const ca=cam.querySelector(".bc-art");
  setTimeout(()=>strikeOn(ca,heavy),380);setTimeout(()=>bossCamOut(cam),2300);
  const cr=ca.getBoundingClientRect();return {delay:640,at:{x:cr.left+cr.width/2+scrollX,y:cr.top+cr.height/2+scrollY}};
}
function strikeOn(art,heavy){
  if(!art||!art.isConnected)return;const r=art.getBoundingClientRect(),h=Math.min(r.height,320);
  const w=weaponStyle(),split=w.kind==="slash"||w.kind==="chop";
  const sz=Math.max(r.width,h,150),L=document.createElement("div");L.className="atk-layer bstrike "+w.kind+(heavy?" heavy":"");L.setAttribute("aria-hidden","true");
  const vw=document.documentElement.clientWidth||innerWidth;
  Object.assign(L.style,{left:Math.max(4,Math.min(vw-sz-4,r.left+r.width/2-sz/2))+"px",top:(r.top+h/2-sz/2)+"px",width:sz+"px",height:sz+"px"}); // kept on screen beside a small picture
  L.innerHTML=`<div class="bs-flash"></div><div class="atk-weapon">${weaponArt(w.id)}</div>${split?`<div class="atk-streak"></div>`:`<div class="atk-ring"></div>`}`
    +(heavy?`<div class="bs-wave"></div><div class="atk-burst">${burstSVG(w.word,"#e8283c")}</div>`:"");
  document.body.appendChild(L);
  if(heavy){hitSound(w.kind,split?120:30);setTimeout(()=>fxPulse(art,"fx-shake-big",650),200);}else{setTimeout(()=>SFX.play("jab"),180);setTimeout(()=>fxPulse(art,"fx-shake",500),200);}
  setTimeout(crawlerAttack,120);
  setTimeout(()=>L.remove(),1300);
}
/* Boss cam: a small picture-in-picture of the boss, top left under the undo bar, for hits the page doesn't scroll up to. */
function bossCamIn(art){
  const old=$("bossCam");if(old)old.remove();
  const b=player.boss;if(!b)return null;const {head}=viewBand();
  const c=document.createElement("div");c.id="bossCam";c.className="bosscam";c.setAttribute("aria-hidden","true");c.style.top=(head+6)+"px";
  c.innerHTML=`<div class="bc-art">${art.innerHTML}<span class="camtag"><i>●</i> Boss cam</span></div>`;
  c.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));c.querySelectorAll("button,[data-zoom]").forEach(n=>n.remove());
  document.body.appendChild(c);void c.offsetWidth;c.classList.add("in");return c;
}
function bossCamOut(c){if(!c||!c.isConnected)return;c.classList.remove("in");setTimeout(()=>c.remove(),400);}
function crawlerAttack(){
  const c=$("crawlCam");
  if(c&&c.classList.contains("in")){const pr=c.querySelector(".print");
    if(pr&&!c.dataset.atk){c.dataset.atk="1";const p=player,pet=activePet(p);try{pr.innerHTML=avatarSVG(Object.assign({},wearing(p),{look:p.look},rcLook(p),pet?{pet:pet.key,petSulk:petSulking(p)}:{},{pose:"ready",expr:"determined",threat:true}));}catch(e){}}
    fxPulse(c,"av-atk",650);}
  const sh=$("sheet"),av=sh&&sh.querySelector(".avatar");if(av&&onScreen(av,innerHeight))fxPulse(sh,"av-atk",650);
}
function fxTick(pre){
  if(!loadedP||!playerExists)return false;const p=player,b=p.boss,live=b&&!b.defeated&&!hunting(b);
  if(!ui.fxKinds)ui.fxKinds=Object.fromEntries((p.mobs||[]).map(m=>[m.id,mobKind(m)]));
  const cur={bk:live?b.name+"|"+b.tier:null,bh:live?bossHp(b):null,ms:Object.fromEntries((p.mobs||[]).map(m=>[m.id,m.hp])),
    rk:p.rival?p.rival.id:null,rh:p.rival?p.rival.hp:null,hp:p.hp,lv:levelInfo(p.xp||0).L,dc:p.doneCount||0};
  const o=ui.fxPrev;ui.fxPrev=cur;if(!o)return false;let seen=false;
  const meP=(c,ms)=>{fxPulse($("sheet"),c,ms);if(camOn())fxPulse($("crawlCam"),c,ms);};
  const at=k=>{const el=fxEl(k);if(el){const r=el.getBoundingClientRect();if(r.width)return {x:r.left+r.width/2+scrollX,y:r.top+Math.min(r.height,160)/2+scrollY};}return pre[k];};
  if(o.bk&&o.bk===cur.bk&&cur.bh<o.bh){const d=o.bh-cur.bh,st=bossStrike(d,o.bh);const num=()=>fxNum((st&&st.at)||at("boss"),themeFx(p).fog?"Hit!":"−"+d,"boss");
    if(st)setTimeout(num,st.delay);else{num();fxPulse(document.querySelector(FX_SEL.boss),"fx-shake",500);}seen=true;}
  let md=0,hidden=false;for(const id in o.ms){const was=o.ms[id],now=cur.ms[id];const d=now==null?was:Math.max(0,was-now);if(d>0){md+=d;const mb=(p.mobs||[]).find(m=>m.id===id);if(mb&&mobFam(mobKind(mb)).hide)hidden=true;}}
  if(md>0){fxNum(at("mob"),hidden?"Hit!":"−"+md,"mob");seen=true;}
  for(const id in o.ms)if(cur.ms[id]==null&&ui.fxKinds&&ui.fxKinds[id]){fxDeath(pre.mob||at("mob"),ui.fxKinds[id]);seen=true;}
  ui.fxKinds=Object.fromEntries((p.mobs||[]).map(m=>[m.id,mobKind(m)]));
  if(o.rk&&o.rk===cur.rk&&cur.rh<o.rh){fxNum(at("rv"),"−"+(o.rh-cur.rh),"rv");seen=true;}
  else if(o.rk&&!cur.rk&&ui.rvLastKO&&Date.now()-ui.rvLastKO<5000){fxNum(pre.rv,"KO!","rv");seen=true;}
  if(cur.hp<o.hp){fxNum(at("me"),"−"+Math.round(o.hp-cur.hp),"hurt");meP("av-hit",700);seen=true;}
  else if(cur.hp>o.hp+.5)fxNum(at("me"),"+"+Math.round(cur.hp-o.hp),"heal");
  if(cur.lv>o.lv){meP("av-lvl",1600);seen=true;}else if(cur.dc>o.dc)meP("av-hop",700);
  return seen;
}

/* ---------- Avatar ---------- */
/* A woodcut-style engraving: ink, bone-white paper and one blood-red accent. Built in layers
   (backdrop, cloak, legs, body, arms, head, headgear, weapon). Each item is a few vector shapes
   plus hatching, so new loot only needs its shapes added here. */
/* Comic-book palette: black ink, white highlights, flat primaries. Each kind of art gets its own panel colour. */
const INK="#120e08",BONE="#f6efdc",PAPER="#e9dcbc",RAYC="#c9a56a",RED="#b8223a"; // v3.29.0: ink on parchment, not comic yellow
const SKIN="#f6c39c",DENIM="#3a6fd8",TEE="#eeeae0",STAIN="#c9a46a";
/* Avatar creator options */
const SKINS=["#f9d3b4","#f0bd94","#d69a6c","#b07548","#8a5531","#5e3920"];
const HAIRC=[["#1e1b24","Black"],["#5b3a22","Brown"],["#e0b44c","Blonde"],["#b9441f","Red"],["#a8a8b2","Gray"],["#ff5fa8","Pink"],["#3cc5f5","Blue"],
  ["#f2efe6","White"],["#8a5ad8","Purple"],["#3fae5a","Green"],["#8e3a1e","Auburn"]];
const HAIRS=[["messy","Messy"],["buzz","Buzz cut"],["long","Long"],["ponytail","Ponytail"],["mohawk","Mohawk"],["bald","Bald"],
  ["curly","Curly"],["bun","Top bun"],["bob","Bob"],["spiky","Spiky"],["braids","Braids"]];
const BODIES=[["broad","Broad"],["curvy","Curvy"],["lanky","Lanky"],["stocky","Stocky"],["muscular","Muscular"],["round","Round"]];
const BODY_W={broad:1,curvy:.86,lanky:.84,stocky:1.1,muscular:1.07,round:1.1},LEG_W={broad:30,curvy:27,lanky:25,stocky:34,muscular:32,round:33};
const EYEC=[["dark","#1e1b24","Dark"],["brown","#6b3e1e","Brown"],["hazel","#8a7a2e","Hazel"],["green","#2f9a55","Green"],["blue","#2f7fd8","Blue"],["gray","#8a93a6","Gray"],["amber","#e0961f","Amber"],["red","#e8283c","Red"]];
const BROWS=[["auto","Natural"],["thick","Thick"],["thin","Thin"],["angry","Angry"],["raised","Raised"],["worried","Worried"]];
const MOUTHS=[["auto","Natural"],["grin","Grin"],["smirk","Smirk"],["scowl","Scowl"],["deadpan","Deadpan"],["shout","Battle cry"],["ouch","Ouch"],["wild","Unhinged"]];
/* Poses (v3.9.0). "ready" is the original stance (weapon out). The rest put the weapon on the back, except victory,
   which raises it overhead. Expressions are brow + mouth presets; "unhinged" also shrinks the pupils. */
const POSES=[["ready","Battle ready"],["hips","Hands on hips"],["crossed","Arms crossed"],["victory","Victory"],["hurt","Winded"]];
const EXPRS={happy:{brow:"raised",mouth:"grin"},smug:{brow:"raised",mouth:"smirk"},angry:{brow:"angry",mouth:"scowl"},
  determined:{brow:"angry",mouth:"deadpan"},hurt:{brow:"worried",mouth:"ouch"},unhinged:{brow:"raised",mouth:"wild"},shout:{brow:"angry",mouth:"shout"}};
const BEARDS=[["none","None"],["stubble","Stubble"],["beard","Beard"],["mustache","Mustache"],["goatee","Goatee"]];
const TEES=[["white","#eeeae0","White"],["black","#2a2733","Black"],["red","#d8343c","Red"],["navy","#2c3f7a","Navy"],["green","#3d8a52","Green"],["yellow","#f0c93a","Yellow"],["pink","#f08ab4","Pink"],["gray","#9a9aa6","Gray"]];
const PRINTS=[["ratty","Ratty"],["clean","Clean"],["skull","Skull"],["bolt","Lightning"],["stripes","Stripes"],["heart","Heart"]];
const PANTSC=[["blue","#3a6fd8","Blue jeans"],["black","#2b2a35","Black"],["khaki","#b59a6a","Khaki"],["gray","#7c7f8c","Gray"],["red","#9c2c32","Red"],["olive","#5b6b3a","Olive"]];
const SHOEC=[["white","#ffffff","White"],["black","#2a2733","Black"],["red","#d8343c","Red"],["neon","#9bff4a","Neon"],["purple","#8a5ad8","Purple"]];
const EYEWEAR=[["none","None"],["glasses","Glasses"],["shades","Shades"],["eyepatch","Eyepatch"],["goggles","Goggles"]];
const EARS=[["none","None"],["stud","Studs"],["hoop","Hoops"]];
const MARKS=[["none","None"],["freckles","Freckles"],["eyescar","Eye scar"],["cheekscar","Cheek scar"],["bandage","Bandage"]];
const PAINTS=[["none","None"],["war","War stripes"],["eyeblack","Eye black"],["star","Star"]];
const LOOK_DEFAULT={skin:1,face:"m",body:"broad",hair:"messy",hc:0,beard:"stubble",eyes:"dark",brow:"auto",mouth:"auto",pose:"ready",
  tee:"white",print:"ratty",pants:"blue",shoes:"white",eyewear:"none",ears:"none",marks:"none",paint:"none"};
const pal=(arr,k)=>(arr.find(x=>x[0]===k)||arr[0])[1];
function darker(hex,f){const n=parseInt(hex.slice(1),16),c=x=>Math.max(0,Math.round(x*(f||.7)));return "#"+[c(n>>16),c((n>>8)&255),c(n&255)].map(v=>v.toString(16).padStart(2,"0")).join("");}
const CAPES={c1:"crimson",l2:"midnight",l6:"royal"};
let avUid=0;
/* ---------- Expansion II art: gloves, recoloured variants, and new armour, headgear and cape styles ---------- */
const itemOf=id=>id?ITEMS.find(i=>i.id===id):null;
/* A recoloured variant draws as its base item with some colours swapped (tint: {from: to}). */
function tintStr(str,map){if(!map)return str;for(const k in map)str=str.split(k).join(map[k]);return str;}
const artOf=id=>{const it=itemOf(id);return it&&it.base&&it.tint?it.base:id;};
/* Gloves on the avatar's fists (r≈15 circles). G is the glove item; sk = skin colour (for fingerless tips). */
function gloveFist(x,y,G,u,sk){
  const c=G.c||"#7a4a26",dk=darker(c,.62),f=v=>(+v).toFixed(1);let s="";
  const big=G.look==="boxing"||G.look==="mitt",r=big?19:16;
  if(G.magic==="storm")s+=`<circle class="mf-glow" cx="${x}" cy="${y}" r="26" fill="#7fb4ff" opacity=".7" filter="url(#${u}bl)"/>`;
  if(G.magic==="shadow")s+=`<circle class="mf-glow" cx="${x}" cy="${y}" r="26" fill="#7a4ad0" opacity=".7" filter="url(#${u}bl)"/>`;
  if(G.look==="claw")s+=[-9,0,9].map((dx,i)=>`<path d="M${f(x+dx-3)} ${f(y-12)} Q${f(x+dx*1.5-4)} ${f(y-26)} ${f(x+dx*1.7)} ${f(y-33)} Q${f(x+dx*1.2+1)} ${f(y-22)} ${f(x+dx+3)} ${f(y-12)} Z" fill="${BONE}"/>`).join("");
  if(G.look==="spiked")s+=[-10,0,10].map(dx=>`<path d="M${f(x+dx-4)} ${f(y-11)} L${f(x+dx*1.3)} ${f(y-27)} L${f(x+dx+4)} ${f(y-11)} Z" fill="#d5d9e2"/>`).join("");
  s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  if(G.look==="boxing")s+=`<circle cx="${x-13}" cy="${y+8}" r="8" fill="${c}"/>`+`<path d="M${x-12} ${y+15} L${x+12} ${y+15} L${x+11} ${y+22} L${x-11} ${y+22} Z" fill="#f4f2f8"/>`+`<ellipse cx="${x-6}" cy="${y-8}" rx="6" ry="3.4" fill="#fff" opacity=".55" stroke="none"/>`;
  if(G.look==="mitt"){s+=`<path d="M${x-14} ${y-8} L${x+8} ${y+14} M${x-6} ${y-15} L${x+15} ${y+6} M${x-15} ${y+4} L${x-2} ${y+17}" fill="none" stroke="#fff" stroke-width="2.2"/>`;}
  if(G.look==="rubber")s+=`<ellipse cx="${x-6}" cy="${y-7}" rx="5" ry="3" fill="#fff" opacity=".7" stroke="none"/>`;
  if(G.look==="wraps")s+=`<path d="M${x-14} ${y-6} L${x+4} ${y+14} M${x-8} ${y-13} L${x+12} ${y+9} M${x-1} ${y-15} L${x+15} ${y+1}" fill="none" stroke="#b9b29c" stroke-width="2"/>`;
  if(G.look==="fingerless")s+=[[-9,-11],[-3,-13],[3,-13],[9,-11]].map(([dx,dy])=>`<circle cx="${x+dx}" cy="${y+dy}" r="3.4" fill="${sk}" stroke-width="1.6"/>`).join("");
  if(G.look==="studded")s+=[-9,-3,3,9].map(dx=>`<circle cx="${x+dx}" cy="${y-6}" r="2.2" fill="#e3e6ee" stroke-width="1.2"/>`).join("");
  if(G.look==="plate"||G.look==="spiked"||G.look==="claw")s+=`<path d="M${x-14} ${y+2} Q${x} ${y+8} ${x+14} ${y+2} M${x-12} ${y+9} Q${x} ${y+14} ${x+12} ${y+9}" fill="none" stroke="${dk}" stroke-width="2"/><ellipse cx="${x-6}" cy="${y-8}" rx="5" ry="2.6" fill="#fff" opacity=".45" stroke="none"/>`;
  if(G.look!=="mitt"&&G.look!=="boxing")s+=`<path d="M${x-8} ${y-5} Q${x} ${y-9} ${x+8} ${y-5}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
  // Depth and each glove's signature detail
  s+=`<path d="M${x-3} ${y+r-2} A${r-1} ${r-1} 0 0 0 ${x+r-2} ${y-3}" fill="none" stroke="#000" stroke-width="3.4" opacity=".18"/><path d="M${x-r+4} ${y-2} A${r-4} ${r-4} 0 0 1 ${x-2} ${y-r+4}" fill="none" stroke="#fff" stroke-width="2" opacity=".35" stroke-linecap="round"/>`;
  if(G.look==="plate"||G.look==="spiked"||G.look==="claw")s+=[-8,0,8].map(d=>`<circle cx="${x+d}" cy="${y+4.6+Math.abs(d)*.12}" r="1.7" fill="#e3e6ee" stroke="${INK}" stroke-width="1"/>`).join("");
  if(G.look==="studded")s+=`<path d="M${x-11} ${y+4} Q${x} ${y+10} ${x+11} ${y+4}" fill="none" stroke="#c9a46a" stroke-width="1.3" stroke-dasharray="2.4 2"/>`;
  if(G.look==="fingerless")s+=`<path d="M${x-9} ${y+6} L${x+9} ${y+6}" stroke="#8fb8c8" stroke-width="2"/><path d="M${x-9} ${y+6} L${x-3} ${y+6}" stroke="#ff5fd0" stroke-width="2"/>`;
  if(G.look==="boxing")s+=`<path d="M${x+4} ${y-3} l1.8 3.8 4 .4 -3 2.7 .9 4 -3.7 -2.1 -3.7 2.1 .9 -4 -3 -2.7 4 -.4 Z" fill="#d4ad55" stroke="${INK}" stroke-width="1"/>`;
  if(G.id==="g10")s+=`<path d="M${x} ${y+6} L${x+4} ${y+10} L${x} ${y+14} L${x-4} ${y+10} Z" fill="#e8283c" stroke="${INK}" stroke-width="1.2"/>`;
  if(G.id==="g11")s+=`<path d="M${x+3} ${y+1} L${x-2} ${y+7} L${x+2} ${y+7} L${x-3} ${y+14}" fill="none" stroke="#bff4ff" stroke-width="2.2"/>`;
  if(G.id==="g9")s+=`<path d="M${x-2} ${y+5} a4.6 4.6 0 1 0 4.6 7 a3.6 3.6 0 1 1 -4.6 -7 Z" fill="#c9b8ff" stroke="${INK}" stroke-width=".9"/>`;
  if(G.magic==="storm")s+=`<g class="bz"><polyline points="${x-20},${y-14} ${x-12},${y-6} ${x-18},${y-2} ${x-8},${y+8}" fill="none" stroke="#f4fbff" stroke-width="2.6"/></g><g class="bz" style="animation-delay:-.7s"><polyline points="${x+18},${y-18} ${x+12},${y-8} ${x+20},${y-4} ${x+12},${y+6}" fill="none" stroke="#f4fbff" stroke-width="2.6"/></g>`;
  if(G.magic==="shadow")s+=`<g class="mf-smoke">${[[x-10,y-12,0],[x+8,y-14,1],[x,y-16,1.8]].map(([a,b,d])=>`<path style="animation-delay:-${d}s" d="M${a} ${b} Q${a-6} ${b-8} ${a-1} ${b-15} Q${a+4} ${b-21} ${a-2} ${b-28}" fill="none" stroke="#7a4ad0" stroke-width="4" stroke-linecap="round"/>`).join("")}</g>`;
  return s;
}
/* A glove for the loot icon (100 units): open hand, fingers up, cuff at the bottom. Strokes are pre-comic (x1.6 later). */
function gloveIcon(G){
  const c=G.c||"#7a4a26",dk=darker(c,.62),lt=shadeHex(c,.45),L=G.look,id=G.id,SK="#e9b48a",SKD="#c98e64";
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,O=(d,f,o)=>`<path d="${d}" fill="${f}" stroke="none"${o?` opacity="${o}"`:""}/>`,Ln=(d,w,col,x)=>`<path d="${d}" fill="none" stroke="${col||INK}" stroke-width="${w}" stroke-linecap="round"${x||""}/>`;
  const ST=(d,col,w)=>Ln(d,w||1,col,` stroke-dasharray="2.4 2"`),C=(x,y,r,f,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="${w==null?1.2:w}"/>`;
  const rivet=(x,y,col)=>C(x,y,1.8,col||lt,.9);
  let s="";
  if(G.magic==="storm")s+=`<circle class="mf-glow" cx="50" cy="50" r="40" fill="#7fb4ff" opacity=".45" stroke="none"/>`;
  if(G.magic==="shadow")s+=`<circle class="mf-glow" cx="50" cy="50" r="40" fill="#7a4ad0" opacity=".45" stroke="none"/>`;
  const fx=[29,40,51,62],tops=[19,12,14,22],W=10;
  const finger=(i,fill)=>{const x=fx[i],t=tops[i];return P(`M${x} 46 L${x} ${t+5} Q${x} ${t} ${x+W/2} ${t} Q${x+W} ${t} ${x+W} ${t+5} L${x+W} 46 Z`,fill);};
  const palm="M27 76 L27 45 Q27 40 32 40 L69 40 Q73 40 73 45 L73 76 Z",thumb="M27 64 Q13 58 11.5 44 Q11.5 35 18 35 Q24 38 28 49 Z";
  const sheen=()=>fx.map((x,i)=>Ln(`M${x+2.4} ${tops[i]+5} L${x+2.4} ${tops[i]+14}`,1.4,"#fff",` opacity=".55"`)).join("")+O("M62 42 L73 45 L73 76 L66 76 Q68 60 62 42 Z","#000",.16);
  if(L==="boxing"||L==="mitt"){
    s+=P("M28 76 Q18 56 23 34 Q31 11 52 11 Q77 11 79 38 Q81 60 72 76 Z",c)+P("M29 60 Q11 56 11 43 Q13 32 24 36 Z",c)+O("M66 16 Q80 26 79 44 Q79 62 72 76 L66 76 Q74 56 70 34 Q68 22 66 16 Z","#000",.15);
    if(L==="mitt"){s+=`<defs><clipPath id="gmc${id}"><path d="M28 76 Q18 56 23 34 Q31 11 52 11 Q77 11 79 38 Q81 60 72 76 Z"/></clipPath></defs><g clip-path="url(#gmc${id})">`+Ln("M10 20 L70 80 M22 8 L86 72 M34 0 L96 62 M0 34 L58 92 M90 20 L30 80 M78 8 L14 72 M66 0 L4 64 M100 34 L42 92",1.6,"#fff",` opacity=".85"`)+`</g>`;
      s+=O("M44 50 Q52 44 60 50 Q58 58 50 60 Q44 56 44 50 Z","#3a2a22",.45);}
    else s+=O("M34 22 Q42 13 54 14 Q44 18 38 28 Z","#fff",.65)+P("M45 33 l2.4 5 5.4 .6 -4 3.6 1.2 5.2 -5 -2.8 -5 2.8 1.2 -5.2 -4 -3.6 5.4 -.6 Z","#d4ad55",` stroke-width="1"`)+ST("M23 52 Q15 50 15 43",lt,1);
  }else{
    const fill=L==="wraps"?SK:c;
    for(let i=0;i<4;i++)s+=finger(i,fill);
    s+=P(palm,fill)+P(thumb,fill);
    if(L==="fingerless"){for(let i=0;i<4;i++){const x=fx[i],t=tops[i];s+=P(`M${x} ${t+13} L${x} ${t+5} Q${x} ${t} ${x+W/2} ${t} Q${x+W} ${t} ${x+W} ${t+5} L${x+W} ${t+13} Z`,SK)+Ln(`M${x+2.6} ${t+3.4} Q${x+5} ${t+2.4} ${x+7.4} ${t+3.4}`,.9,SKD)+O(`M${x} ${t+13} L${x+W} ${t+13} L${x+W} ${t+15} L${x} ${t+15} Z`,dk);}
      s+=P("M13 39 Q15 34 18 35 Q22 37 24 42 Z",SK)+[[36,46],[47,45],[58,47]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="3.4" ry="2" fill="#111" stroke="${INK}" stroke-width=".8"/>`).join("");
      s+=O("M34 54 L66 54 L66 70 L34 70 Z","#3a3646")+ST("M34 54 L66 54 L66 70 L34 70 Z","#5a5670",.8)+Ln("M37 62 L63 62",1.6,"#8fb8c8")+Ln("M41 62 L49 62",1.6,"#ff5fd0");}
    if(L==="rubber"){s+=sheen();for(let i=0;i<4;i++)s+=Ln(`M${fx[i]+2} ${tops[i]+16} Q${fx[i]+5} ${tops[i]+14} ${fx[i]+8} ${tops[i]+16}`,.9,dk);
      s+=O("M33 46 Q37 44 39 50 Q38 62 35 66 Q32 58 33 46 Z","#fff",.55)+`<circle cx="82" cy="24" r="4" fill="#cfefff" opacity=".8" stroke="${INK}" stroke-width=".8"/><circle cx="86" cy="34" r="2.4" fill="#cfefff" opacity=".8" stroke="${INK}" stroke-width=".7"/><circle cx="16" cy="22" r="3" fill="#cfefff" opacity=".8" stroke="${INK}" stroke-width=".7"/>`;}
    if(L==="wraps"){for(let i=0;i<4;i++)s+=Ln(`M${fx[i]+2.4} ${tops[i]+4} Q${fx[i]+5} ${tops[i]+2.6} ${fx[i]+7.6} ${tops[i]+4}`,.9,SKD);
      const wrap="#f2efe6",wd="#c9c2ac";s+=P("M27 40 L73 40 L73 52 L27 52 Z",wrap)+P("M27 52 L73 56 L73 64 L27 62 Z",wrap)+P("M27 64 L73 66 L73 76 L27 76 Z",wrap)+P("M29 60 Q15 55 13.6 46 L22 42 Q25 50 29 52 Z",wrap);
      s+=Ln("M27 44 L73 48 M30 56 L70 58 M30 69 L70 71",.9,wd)+Ln("M28 41 L28 51 M39 41 L39 51 M50 41 L50 51 M61 41 L61 51",.9,wd)+P("M70 74 Q82 80 84 90 L78 90 Q76 82 68 78 Z",wrap)+`<ellipse cx="45" cy="46" rx="3" ry="1.8" fill="#c0392b" opacity=".5" stroke="none"/>`;}
    if(L==="studded"){s+=sheen();for(let i=0;i<4;i++)s+=ST(`M${fx[i]+5} ${tops[i]+3} L${fx[i]+5} 44`,lt,.9)+Ln(`M${fx[i]} ${tops[i]+13} Q${fx[i]+5} ${tops[i]+15} ${fx[i]+W} ${tops[i]+13}`,.9,dk);
      s+=[34,45,56,67].map(x=>`<path d="M${x-3.4} 50 L${x} 45 L${x+3.4} 50 L${x} 55 Z" fill="#e3e6ee" stroke="${INK}" stroke-width="1"/><path d="M${x-1.4} 48 L${x} 46 L${x} 50 Z" fill="#fff" stroke="none"/>`).join("")+ST("M30 60 Q50 66 70 60",lt,1);}
    if(L==="plate"||L==="spiked"||L==="claw"){
      for(let i=0;i<4;i++){const x=fx[i],t=tops[i];s+=Ln(`M${x} ${t+11} Q${x+5} ${t+13.4} ${x+W} ${t+11} M${x} ${t+20} Q${x+5} ${t+22.4} ${x+W} ${t+20}`,1.2,dk)+Ln(`M${x+2.4} ${t+4} L${x+2.4} ${t+9}`,1.4,"#fff",` opacity=".5"`);}
      s+=P("M27 44 Q50 36 73 44 L73 52 Q50 46 27 52 Z",c)+O("M62 42 L73 45 L73 76 L66 76 Q68 60 62 42 Z","#000",.18)+Ln("M28 60 Q50 66 72 60",1.4,dk)+O("M33 55 Q40 52 46 55 Q40 58 33 55 Z","#fff",.45);
      s+=[31,42,53,64,70].slice(0,4).map((x,i)=>rivet(x+3,48-(i==1||i==2?2:0))).join("")+Ln("M18 42 Q14 46 15 52",1,dk);
      if(id==="g10"){s+=Ln("M36 62 Q42 58 46 63 Q50 68 54 63 Q58 58 64 62",1.2,"#a07a10")+`<path d="M50 50 L54 55 L50 60 L46 55 Z" fill="#e8283c" stroke="${INK}" stroke-width="1.1"/><path d="M48.6 53.4 L50 52 L50 55 Z" fill="#fff" stroke="none"/>`;}
      if(id==="g11"){s+=`<path class="mf-glow" d="M53 50 L46 58 L51 58 L46 68" fill="none" stroke="#a9cdd9" stroke-width="5" opacity=".6"/>`+Ln("M53 50 L46 58 L51 58 L46 68",1.8,"#e8fbff");}
      if(id==="g9")s+=`<path d="M48 54 a6 6 0 1 0 6 9 a4.6 4.6 0 1 1 -6 -9 Z" fill="#c9b8ff" stroke="${INK}" stroke-width=".8"/><circle cx="60" cy="55" r="1" fill="#c9b8ff" stroke="none"/><circle cx="64" cy="60" r=".8" fill="#c9b8ff" stroke="none"/>`;
      if(id==="g12")s+=Ln("M36 56 L42 62 L40 68 M60 54 L56 62 L62 68",1.4,"#b48cff")+`<path class="mf-glow" d="M36 56 L42 62 L40 68 M60 54 L56 62 L62 68" fill="none" stroke="#9b6bff" stroke-width="4" opacity=".5"/>`;}
    if(L==="claw")for(let i=0;i<4;i++){const x=fx[i],t=tops[i];s+=P(`M${x+1.6} ${t+3} Q${x+3} ${t-9} ${x+9} ${t-14} Q${x+8.4} ${t-4} ${x+8.4} ${t+3} Z`,"#f2ead8",` stroke-width="1.1"`)+Ln(`M${x+4} ${t} Q${x+5.4} ${t-6} ${x+8} ${t-10}`,.8,"#c9bfa6");}
    if(L==="spiked")s+=[33,44,55,66].map(x=>`<path d="M${x-4} 46 L${x} 30 L${x+4} 46 Z" fill="#d5d9e2" stroke="${INK}" stroke-width="1.2"/><path d="M${x-1.6} 44 L${x} 34 L${x} 44 Z" fill="#fff" stroke="none" opacity=".7"/>`).join("");
  }
  // Cuff: boxing white band, rubber rolled lip, mitt loop, plate a flared gauntlet, cloth a ribbed band
  if(L==="boxing")s+=P("M25 74 L75 74 L77 90 L23 90 Z","#f4f2f8")+P("M24 79 L76 79 L76 85 L24 85 Z","#d8343c",` stroke-width="1.2"`)+Ln("M42 79 L42 85 M58 79 L58 85",1,"#9a1422");
  else if(L==="rubber")s+=P("M24 74 L76 74 L80 92 L20 92 Z",c)+P("M19 88 Q50 84 81 88 L81 93 Q50 89 19 93 Z",lt,` stroke-width="1.2"`)+Ln("M28 78 L27 86 M38 78 L37.4 86 M50 78 L50 86 M62 78 L62.6 86 M72 78 L73 86",.9,dk);
  else if(L==="mitt")s+=P("M25 74 L75 74 L77 90 L23 90 Z","#9aa0ad")+ST("M27 78 L73 78",BONE,1)+P("M68 88 Q72 98 78 92",`none`,` stroke="${INK}" stroke-width="2.4"`);
  else if(L==="plate"||L==="spiked"||L==="claw"){s+=P("M25 74 L75 74 L82 92 L18 92 Z",c)+O("M66 74 L75 74 L82 92 L70 92 Z","#000",.18)+Ln("M24 80 L76 80",1.2,dk)+Ln("M38 82 L36 91 M50 82 L50 91 M62 82 L64 91",1,dk)+rivet(28,77)+rivet(72,77);
    if(L==="spiked")s+=[30,50,70].map(x=>`<path d="M${x-3} 92 L${x} 99 L${x+3} 92 Z" fill="#d5d9e2" stroke="${INK}" stroke-width="1"/>`).join("");
    if(id==="g10")s+=Ln("M24 86 L80 86",1.4,"#a07a10");}
  else if(L==="wraps")s+=P("M26 74 L74 74 L75 90 L25 90 Z","#f2efe6")+Ln("M26 78 L74 82 M25 84 L75 88",.9,"#c9c2ac");
  else s+=P("M26 74 L74 74 L76 90 L24 90 Z",dk)+Ln(L==="fingerless"?"M26 80 L74 80":"M26 80 L74 80",1.2,darker(dk,.6))+(L==="studded"?P("M44 78 L56 78 L56 86 L44 86 Z","#c9cdd6",` stroke-width="1.1"`)+Ln("M47 82 L53 82",1)+P("M24 79 L44 79 L44 85 L24 85 Z",darker(c,.5),` stroke-width="1"`):"")+(L==="fingerless"?P("M42 78 L58 78 L58 86 L42 86 Z","#3a3646",` stroke-width="1"`)+`<path d="M47 82 l3 -3 3 3 -3 3 Z" fill="#8fb8c8" stroke="none"/>`:"");
  if(G.magic==="storm")s+=`<g class="bz"><polyline points="14,30 24,40 16,44 28,56" fill="none" stroke="#f4fbff" stroke-width="2.6"/></g><g class="bz" style="animation-delay:-.8s"><polyline points="86,24 78,36 88,40 76,52" fill="none" stroke="#f4fbff" stroke-width="2.6"/></g>`;
  if(G.magic==="shadow")s+=`<g class="mf-smoke">${[[36,12,0],[64,10,1],[50,6,2]].map(([a,b,d])=>`<path style="animation-delay:-${d}s" d="M${a} ${b} Q${a-4} ${b-5} ${a-1} ${b-9} Q${a+2} ${b-12} ${a-2} ${b-16}" fill="none" stroke="#9b6bff" stroke-width="3" stroke-linecap="round"/>`).join("")}</g>`;
  return s;
}
/* Boots on the avatar: a shaft over the shin and a foot shaped like the sneaker it replaces.
   x = shoe anchor, dir = which way the toe points, B = the boot item. */
/* sk: in the wide battle stance the shins slant outward, so the whole boot is skewed (about the ankle) to follow the
   shin, and a tall shaft stops just under the bent knee instead of standing straight up beside the leg. */
function bootArt(x,dir,B,u,sk){
  if(sk){const lx0=x-4*dir;return `<g transform="translate(${lx0} 376) skewX(${sk}) translate(${-lx0} -376)">${bootArt(x,dir,Object.assign({},B,{_knee:1}),u)}</g>`;}
  const c=B.c||"#7a4a26",dk=darker(c,.6),lx=x-4*dir,f=v=>(+v).toFixed(1);
  const sh=(d,fill,ex)=>`<path d="${d}" fill="${fill}"${ex||""}/>`,ln=(d,w,col)=>`<path d="${d}" fill="none" stroke="${col||INK}" stroke-width="${w}"/>`;
  const L=B.look,top=Math.max(B._knee?324:0,{flip:376,sneaker:358,slipper:350,roller:344,work:334,hiker:330,ranger:316,greave:314,seven:304,shadow:312,ember:318,frost:314}[L]||330);
  const foot=`M${x-22*dir} 372 Q${x-24*dir} 356 ${x-8*dir} 354 L${x+10*dir} 356 Q${x+30*dir} 364 ${x+30*dir} 376 L${x-22*dir} 376 Z`;
  let s="";
  if(B.magic==="fire")s+=`<ellipse class="mf-glow" cx="${lx}" cy="352" rx="30" ry="34" fill="#ff7a1f" opacity=".5" filter="url(#${u}bl)"/>`;
  if(B.magic==="frost")s+=`<ellipse class="mf-glow" cx="${lx}" cy="352" rx="30" ry="34" fill="#7fd8ff" opacity=".5" filter="url(#${u}bl)"/>`;
  if(L==="flip"){s+=sh(`M${x-22*dir} 378 L${x+30*dir} 378 L${x+30*dir} 384 L${x-22*dir} 384 Z`,c)+ln(`M${x+2*dir} 378 L${lx} 366 M${x+2*dir} 378 L${x+14*dir} 368`,3,dk);return s;}
  if(L!=="sneaker"&&L!=="slipper")s+=sh(`M${f(lx-16)} ${top} L${f(lx+16)} ${top} L${f(lx+16)} 368 L${f(lx-16)} 368 Z`,c)+ln(`M${f(lx-16)} ${top+4} L${f(lx+16)} ${top+4}`,2.4,dk);
  s+=sh(L==="slipper"?`M${x-24*dir} 374 Q${x-26*dir} 350 ${x-6*dir} 350 L${x+12*dir} 352 Q${x+34*dir} 360 ${x+33*dir} 376 L${x-24*dir} 376 Z`:foot,c);
  s+=sh(`M${x-24*dir} 376 L${x+31*dir} 376 L${x+31*dir} 384 L${x-24*dir} 384 Z`,L==="slipper"?"#f4f2f8":INK);
  if(L!=="slipper")s+=ln([0,1,2,3,4,5].map(i=>`M${x+(-18+i*9)*dir} 384 L${x+(-18+i*9)*dir} 381`).join(" "),1.6,"#555")+`<ellipse cx="${x+18*dir}" cy="364" rx="5" ry="2.4" fill="#fff" opacity=".3" stroke="none"/>`;
  if(L==="sneaker")s+=ln(`M${x-10*dir} 366 Q${x+6*dir} 360 ${x+20*dir} 368`,4,"#fff")+sh(`M${x+16*dir} 362 Q${x+30*dir} 366 ${x+30*dir} 376 L${x+18*dir} 376 Z`,"#f4f2f8")+ln(`M${x-4*dir} 358 L${x+4*dir} 362 M${x+4*dir} 358 L${x-4*dir} 362`,1.6,"#fff");
  if(L==="slipper")s+=sh(`M${x+6*dir} 352 Q${x+2*dir} 336 ${x+8*dir} 332 Q${x+14*dir} 340 ${x+12*dir} 352 Z`,c)+sh(`M${x+14*dir} 352 Q${x+18*dir} 336 ${x+24*dir} 336 Q${x+26*dir} 344 ${x+20*dir} 354 Z`,c);
  if(L==="ranger"||L==="seven")s+=sh(`M${f(lx-17)} ${top+16} L${f(lx+17)} ${top+16} L${f(lx+17)} ${top+21} L${f(lx-17)} ${top+21} Z`,darker(c,.45))+`<rect x="${f(lx-4)}" y="${top+14.5}" width="8" height="8" rx="1" fill="none" stroke="#c9cdd6" stroke-width="2"/>`;
  if(L==="greave"||L==="frost")s+=[-11,11].map(d=>`<circle cx="${f(lx+d)}" cy="${top+26}" r="2" fill="#e3e6ee" stroke="${INK}" stroke-width="1.2"/>`).join("");
  if(L==="hiker")s+=`<path d="M${x-20*dir} 382 Q${x-10*dir} 376 ${x} 382 Q${x+10*dir} 386 ${x+20*dir} 380" fill="none" stroke="#6b4a2a" stroke-width="3" opacity=".75"/>`;
  if(L==="roller")s+=sh(`M${f(lx-10)} 362 Q${f(lx-6)} 352 ${f(lx-2)} 358 Q${lx} 350 ${f(lx+4)} 358 Q${f(lx+8)} 354 ${f(lx+10)} 362 Z`,"#ff7a1f");
  if(L==="shadow")s+=ln(`M${f(lx-16)} ${top+5} L${f(lx+16)} ${top+5}`,2,"#9b6bff");
  if(L==="slipper")s+=`<circle cx="${x+16*dir}" cy="356" r="5" fill="#fff"/><circle cx="${x+14*dir}" cy="355" r="1.4" fill="${INK}"/><circle cx="${x+19*dir}" cy="355" r="1.4" fill="${INK}"/>`;
  if(L==="work")s+=sh(`M${x+14*dir} 358 Q${x+30*dir} 362 ${x+30*dir} 376 L${x+14*dir} 376 Z`,"#9aa0ad")+ln(`M${f(lx-10)} 344 L${f(lx+10)} 350 M${f(lx-10)} 354 L${f(lx+10)} 360`,2,"#f0d23a");
  if(L==="hiker"||L==="ranger")s+=ln(`M${f(lx-10)} ${top+12} L${f(lx+10)} ${top+18} M${f(lx+10)} ${top+12} L${f(lx-10)} ${top+18} M${f(lx-10)} ${top+26} L${f(lx+10)} ${top+32} M${f(lx+10)} ${top+26} L${f(lx-10)} ${top+32}`,2,L==="hiker"?"#e8283c":"#e8d8b0")+(L==="ranger"?sh(`M${f(lx-18)} ${top-4} L${f(lx+18)} ${top-4} L${f(lx+16)} ${top+8} L${f(lx-16)} ${top+8} Z`,dk):"");
  if(L==="greave"||L==="frost")s+=ln(`M${f(lx-16)} ${top+18} L${f(lx+16)} ${top+18} M${f(lx-16)} ${top+34} L${f(lx+16)} ${top+34}`,2.4,dk)+sh(`M${f(lx-10)} ${top-2} L${f(lx+10)} ${top-2} L${lx} ${top+14} Z`,L==="frost"?"#e6fbff":"#d5d9e2")+`<ellipse cx="${f(lx-6)}" cy="${top+24}" rx="3" ry="8" fill="#fff" opacity=".4"/>`;
  if(L==="roller")s+=[x-12*dir,x+4*dir,x+20*dir].map(wx=>`<circle cx="${wx}" cy="390" r="6" fill="#ff5fa8" stroke="${INK}" stroke-width="2.4"/><circle cx="${wx}" cy="390" r="2.2" fill="#f4f2f8" stroke="none"/>`).join("")+ln(`M${f(lx-14)} 350 L${f(lx+14)} 350`,3,"#fff");
  if(L==="seven")s+=[top+14,top+30,top+46].map(y=>sh(`M${f(lx-17)} ${y} L${f(lx+17)} ${y} L${f(lx+17)} ${y+5} L${f(lx-17)} ${y+5} Z`,dk)+`<rect x="${f(lx-4)}" y="${y-1}" width="8" height="7" rx="1" fill="#d4ad55" stroke="${INK}" stroke-width="1.4"/>`).join("")+sh(`M${f(lx+16)} ${top+6} Q${f(lx+34*dir)} ${top-8} ${f(lx+38*dir)} ${top+14} Q${f(lx+26*dir)} ${top+10} ${f(lx+16)} ${top+18} Z`,"#f4f2f8");
  if(L==="shadow")s+=`<g class="mf-smoke">${[0,1,2].map(i=>`<path style="animation-delay:-${i*.7}s" d="M${f(lx-8+i*8)} ${top} Q${f(lx-14+i*8)} ${top-10} ${f(lx-6+i*8)} ${top-20}" fill="none" stroke="#6b4aa8" stroke-width="4" stroke-linecap="round"/>`).join("")}</g>`;
  if(L==="ember")s+=`<g class="mf-fire" fill="#ffb21f" stroke="${INK}" stroke-width="1.4">${[-10,0,10].map((dx,i)=>`<path style="animation-delay:-${(i*.13).toFixed(2)}s" d="M${f(lx+dx)} ${top+2} Q${f(lx+dx+8)} ${top-8} ${f(lx+dx+2)} ${top-20} Q${f(lx+dx-6)} ${top-8} ${f(lx+dx)} ${top+2} Z"/>`).join("")}</g>`+ln(`M${f(lx-12)} ${top+20} L${f(lx-2)} ${top+30} L${f(lx-10)} ${top+40}`,2.4,"#ff7a1f");
  if(L==="frost")s+=`<g class="mf-frost" fill="#f2fcff" stroke="#2f7fc0" stroke-width="1">${_st(lx-20,top+10,5,0)+_st(lx+20,top+30,4,.7)}</g>`;
  return s;
}
/* A boot for the loot icon (100 units), side view: shaft up top, toe to the right. Strokes are pre-comic. */
function bootIcon(B){
  const c=B.c||"#7a4a26",dk=darker(c,.6),lt=shadeHex(c,.45),L=B.look,id=B.id;
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,O=(d,f,o)=>`<path d="${d}" fill="${f}" stroke="none"${o?` opacity="${o}"`:""}/>`,Ln=(d,w,col,x)=>`<path d="${d}" fill="none" stroke="${col||INK}" stroke-width="${w}" stroke-linecap="round"${x||""}/>`;
  const ST=(d,col,w)=>Ln(d,w||1,col,` stroke-dasharray="2.4 2"`),C=(x,y,r,f,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="${w==null?1.2:w}"/>`;
  const top={flip:70,sneaker:48,slipper:46,roller:34,work:28,hiker:26,ranger:14,greave:14,seven:10,shadow:14,ember:24,frost:14}[L]||28;
  const boot=`M22 ${top} L54 ${top} L55 56 Q60 60 74 64 Q88 68 88 78 L88 82 L20 82 Q19 70 22 ${top} Z`;
  let s="";
  if(B.magic==="fire")s+=`<circle class="mf-glow" cx="50" cy="56" r="40" fill="#ff7a1f" opacity=".4" stroke="none"/>`;
  if(B.magic==="frost")s+=`<circle class="mf-glow" cx="50" cy="56" r="40" fill="#7fd8ff" opacity=".4" stroke="none"/>`;
  const sole=(col,h,tread)=>P(`M17 80 L90 80 Q92 ${80+h/2} 89 ${80+h} L17 ${80+h} Z`,col)+(tread?Ln(Array.from({length:8},(_,i)=>`M${23+i*8.4} ${80+h} L${23+i*8.4} ${80+h-2.6}`).join(" "),1.2,tread):"");
  const shade=()=>O(`M22 ${top} L30 ${top} Q26 ${(top+80)/2} 27 80 L20 80 Q19 70 22 ${top} Z`,"#fff",.16)+O("M60 62 Q78 66 86 72 Q88 76 88 80 L70 80 Q72 70 60 62 Z","#000",.14);
  if(L==="flip"){
    s+=P("M10 76 Q12 70 30 70 L76 70 Q90 70 90 76 Q90 82 76 82 L24 82 Q10 82 10 76 Z",c)+P("M10 80 Q12 86 24 86 L76 86 Q90 86 90 80 L90 76 Q90 82 76 82 L24 82 Q10 82 10 76 Z",dk)+Ln("M18 74 Q34 71 50 72",1.2,lt);
    s+=Ln("M58 73 L46 56 M58 73 L72 56",4.4)+Ln("M58 73 L46 56 M58 73 L72 56",2.4,"#d4ad55")+C(58,73,2.6,"#d4ad55",1)+`<g transform="translate(59 56)">${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-4" rx="2.6" ry="4" fill="#fff" stroke="${INK}" stroke-width=".8" transform="rotate(${a})"/>`).join("")}<circle r="2" fill="#ff8a1f" stroke="${INK}" stroke-width=".8"/></g>`
      +`<circle cx="30" cy="92" r="1.2" fill="#e8d0a0" stroke="none"/><circle cx="36" cy="94" r="1" fill="#e8d0a0" stroke="none"/><circle cx="70" cy="93" r="1.2" fill="#e8d0a0" stroke="none"/>`;
    return s;}
  if(L==="slipper"){ // a fuzzy bunny slipper: scalloped fluff collar, ears, face
    s+=P("M70 44 Q66 24 74 20 Q80 28 76 46 Z",c)+P("M71.6 42 Q70 30 74 25 Q76 32 74.4 42 Z","#ffd0e4",` stroke="none"`)+P("M80 46 Q84 26 92 26 Q94 36 84 50 Z",c);
    s+=P("M12 82 Q10 56 34 50 L62 48 Q90 52 90 76 L90 82 Z",c)+O("M66 52 Q86 56 88 76 L80 80 Q80 62 66 52 Z","#000",.12);
    let fluff="M14 58";for(let x=14;x<60;x+=6)fluff+=` Q${x+3} ${53+(x%12?1:-1)} ${x+6} 58`;s+=P(fluff+" L60 64 L14 64 Z","#fff",` stroke-width="1.4"`);
    s+=C(72,62,2,INK,0)+C(82,62,2,INK,0)+`<circle cx="72.6" cy="61.4" r=".7" fill="#fff"/><circle cx="82.6" cy="61.4" r=".7" fill="#fff"/>`+P("M75 67 L79 67 L77 69.4 Z","#ff5fa8",` stroke-width=".8"`)+Ln("M77 69.4 Q75 72 73 71 M77 69.4 Q79 72 81 71",.9)+Ln("M70 68 L64 66 M70 70 L64 71 M84 68 L90 66 M84 70 L90 71",.7,"#c06090");
    s+=P("M12 82 L90 82 L90 90 L12 90 Z","#f4f2f8")+ST("M16 86 L86 86","#c9c6d6",.9);return s;}
  if(L==="roller"){s+=O("M14 70 Q2 72 4 66 Q10 68 14 64 Q6 62 10 58 Q14 62 18 60","#ff7a1f",.9)+Ln("M17 66 Q6 64 5 66 M18 62 Q10 58 9 60",1.4,"#d4ad55");}
  s+=P(boot,c)+shade();
  // per-boot details
  if(L==="sneaker"){
    s+=P("M54 58 Q74 62 86 72 Q88 76 88 80 L72 80 Q74 68 54 64 Z","#f4f2f8",` stroke-width="1.2"`)+P(`M22 ${top} Q30 ${top-4} 38 ${top}`,"none",` stroke="${INK}" stroke-width="2"`)+P(`M20 ${top+2} L27 ${top+2} L26 ${top+14} L20 ${top+14} Z`,dk,` stroke-width="1"`);
    s+=P("M30 68 L46 60 L44 66 L62 60 L40 74 L42 68 Z","#d4ad55",` stroke-width="1.1"`);
    for(let i=0;i<4;i++){const x=36+i*5,y=top+2+i*2.6;s+=C(x,y,1.2,"#fff",.7);}s+=Ln(`M36 ${top+2} L46 ${top+7.2} M41 ${top+4.6} L51 ${top+9.8} M46 ${top+7.2} L36 ${top+12} M51 ${top+9.8} L42 ${top+14}`,1.4,"#fff");
    s+=sole("#f4f2f8",6,"#9aa0ad")+Ln("M90 66 Q94 62 96 56 M92 72 Q97 70 99 66",1.4,INK);}
  if(L==="work"){
    s+=P("M62 62 Q82 64 88 74 L88 80 L66 80 Q66 68 62 62 Z","#9aa0ad",` stroke-width="1.4"`)+O("M66 64 Q78 66 84 72 Q76 68 68 68 Z","#fff",.55)+C(70,72,1.4,"#e3e6ee",.8);
    s+=ST(`M22 ${top+5} L54 ${top+5}`,lt,.9)+ST("M22 76 L62 76",lt,.9)+P(`M48 ${top-6} L54 ${top-6} L54 ${top+3} L48 ${top+3} Z`,dk,` stroke-width="1"`);
    for(let y=top+10;y<58;y+=8)s+=`<path d="M52 ${y} l4 0" stroke="#c9cdd6" stroke-width="2.4"/>`+C(56,y,1.3,"#c9cdd6",.7);s+=Ln(`M38 ${top+10} L56 ${top+18} M56 ${top+10} L38 ${top+18} M38 ${top+18} L56 ${top+26} M56 ${top+18} L38 ${top+26}`,1.4,"#f0d23a");
    s+=sole(INK,8,"#555");}
  if(L==="hiker"){
    s+=P(`M20 ${top-4} Q38 ${top-10} 56 ${top-4} L55 ${top+6} Q38 ${top} 21 ${top+6} Z`,shadeHex(c,-.25),` stroke-width="1.4"`)+P("M60 62 Q80 64 88 74 L88 80 L68 80 Q70 70 60 62 Z","#3a3a40",` stroke-width="1.2"`);
    for(let y=top+10;y<56;y+=8)s+=`<path d="M53 ${y-2.4} Q58 ${y} 53 ${y+2.4}" fill="none" stroke="#c9cdd6" stroke-width="1.6"/>`;
    s+=Ln(`M34 ${top+10} L54 ${top+18} M54 ${top+10} L34 ${top+18} M34 ${top+18} L54 ${top+26} M54 ${top+18} L34 ${top+26}`,1.6,"#e8283c")+Ln(`M54 ${top+10} Q62 ${top+16} 60 ${top+24}`,1.4,"#e8283c")+ST(`M23 ${top+30} L50 ${top+30}`,lt,.9);
    s+=sole("#3a3a40",8,"#777")+O("M24 86 Q32 82 40 86 Q46 90 52 85 L52 88 L24 88 Z","#6b4a2a",.75);}
  if(L==="ranger"){
    s+=P(`M18 ${top-6} L58 ${top-6} L56 ${top+10} L20 ${top+10} Z`,dk,` stroke-width="1.4"`)+O(`M20 ${top-4} L34 ${top-4} L33 ${top+8} L21 ${top+8} Z`,"#fff",.12)+ST(`M20 ${top+7} L56 ${top+7}`,lt,.9);
    for(const y of [top+22,top+38]){s+=P(`M21 ${y} L55 ${y-2} L55 ${y+4} L21 ${y+6} Z`,shadeHex(c,-.35),` stroke-width="1.1"`)+P(`M40 ${y-3} L48 ${y-3.6} L48 ${y+5.4} L40 ${y+6} Z`,"none",` stroke="#c9cdd6" stroke-width="1.6"`)+Ln(`M42 ${y+1.4} L47 ${y+1}`,1.2,"#c9cdd6");}
    s+=ST("M54 58 Q70 62 84 70",lt,.9)+`<ellipse cx="72" cy="72" rx="4" ry="1.6" fill="#fff" opacity=".18" stroke="none"/>`+sole("#2a1a10",7,"#5a4030");}
  if(L==="greave"||L==="frost"){
    const pl=L==="frost"?"#d9f4ff":c;
    s+=P(`M20 ${top} L56 ${top} L55 ${top+40} L21 ${top+40} Z`,pl)+P(`M29 ${top-2} L47 ${top-2} L38 ${top+14} Z`,L==="frost"?"#e6fbff":"#d5d9e2")+Ln(`M38 ${top+14} L38 ${top+38}`,1.6,dk)+O(`M24 ${top+4} L30 ${top+4} L29 ${top+38} L23 ${top+38} Z`,"#fff",.35);
    for(const y of [top+18,top+30])s+=C(24,y,1.6,lt,.8)+C(52,y,1.6,lt,.8);
    s+=[0,1,2].map(i=>P(`M${56+i*9} ${60+i*2.6} Q${66+i*9} ${60+i*3} ${70+i*7} ${68+i*3} L${66+i*7} ${72+i*2.4} Q${60+i*9} ${66+i*2} ${54+i*9} ${66+i*2} Z`,pl,` stroke-width="1.2"`)).join("")+Ln(`M21 ${top+40} L55 ${top+40}`,2,dk);
    s+=sole(darker(pl,.4),7,null);
    if(L==="frost")s+=`<path d="M30 ${top+24} L46 ${top+24} M38 ${top+16} L38 ${top+32} M32 ${top+18} L44 ${top+30} M44 ${top+18} L32 ${top+30}" stroke="#fff" stroke-width="1.4"/>`+[[26,88],[44,90],[62,89],[80,88]].map(([x,y])=>`<path d="M${x-3} ${y} L${x} ${y+5} L${x+3} ${y} Z" fill="#e6fbff" stroke="${INK}" stroke-width=".8"/>`).join("");}
  if(L==="roller"){
    s+=P("M54 58 Q74 62 86 72 Q88 76 88 80 L72 80 Q74 68 54 64 Z","#f4f2f8",` stroke-width="1.2"`)+P(`M18 ${top-4} Q36 ${top-10} 56 ${top-4} L55 ${top+6} Q36 ${top} 19 ${top+6} Z`,"#f4f2f8",` stroke-width="1.2"`);
    s+=P("M24 62 Q30 52 34 58 Q38 48 44 56 Q48 50 52 60 L52 70 L24 70 Z","#ff7a1f",` stroke-width="1"`)+O("M28 66 Q32 60 35 64 Q39 58 43 63 Q47 60 49 66 L49 70 L28 70 Z","#d4ad55");
    for(let y=top+10;y<56;y+=7)s+=Ln(`M40 ${y} L56 ${y+4} M56 ${y} L40 ${y+4}`,1.2,"#fff");
    s+=P("M20 80 L90 80 L90 86 L20 86 Z","#c9cdd6",` stroke-width="1.4"`)+P("M86 82 Q96 82 94 90 L88 90 Z","#e8283c",` stroke-width="1.2"`);
    s+=[30,52,74].map(x=>C(x,92,6.4,"#ff5fa8",1.6)+C(x,92,2.4,"#f4f2f8",1)).join("")+P("M8 62 L18 60 L18 70 L8 68 Z","#9aa0ad",` stroke-width="1.2"`);}
  if(L==="seven"){
    for(const y of [top+12,top+28,top+44])s+=P(`M21 ${y} L56 ${y-1} L56 ${y+5} L21 ${y+6} Z`,dk,` stroke-width="1.1"`)+`<rect x="36" y="${y-1.6}" width="8" height="8.6" rx="1" fill="#d4ad55" stroke="${INK}" stroke-width="1.1"/>`+Ln(`M40 ${y+1} L40 ${y+5}`,1);
    s+=P(`M20 ${top} Q4 ${top-8} 2 ${top+8} Q10 ${top+4} 12 ${top+12} Q6 ${top+14} 8 ${top+22} Q14 ${top+16} 21 ${top+20} Z`,"#f4f2f8",` stroke-width="1.2"`)+Ln(`M6 ${top+2} L19 ${top+8} M8 ${top+12} L20 ${top+14}`,.8,"#c9c6d6");
    s+=P("M60 58 L72 56 L74 66 L62 68 Z","#f2e6c8",` stroke-width="1"`)+Ln("M63 59.6 L63.6 65.6 M65.4 59.2 L66 65.2 M67.8 58.8 L68.4 64.8 M70.2 58.4 L70.8 64.4 M62.4 62.6 L71.6 61.2 M72.2 58 L72.8 64",.8)
      +`<path d="M84 50 l1.2 2.6 2.8 .3 -2.1 1.9 .6 2.8 -2.5 -1.4 -2.5 1.4 .6 -2.8 -2.1 -1.9 2.8 -.3 Z" fill="#d4ad55" stroke="${INK}" stroke-width=".7"/>`+sole("#2a1a10",7,"#5a4030");}
  if(L==="shadow"){
    s+=Ln(`M22 ${top+4} L54 ${top+4}`,1.6,"#9b6bff")+ST(`M38 ${top+8} L38 56 Q50 60 70 64`,"#b48cff",1.1)+`<path class="mf-glow" d="M22 ${top+4} L54 ${top+4}" stroke="#9b6bff" stroke-width="4" opacity=".5"/>`;
    s+=P("M74 66 Q86 70 88 78 L80 78 Q78 72 72 70 Z","#3b2a5a",` stroke-width="1"`)+sole("#1a1426",5,null);
    s+=`<g class="mf-smoke">${[[30,92,0],[52,93,.8],[74,92,1.6]].map(([x,y,d])=>`<path style="animation-delay:-${d}s" d="M${x} ${y} Q${x-6} ${y-4} ${x-2} ${y-8}" fill="none" stroke="#6b4aa8" stroke-width="3" stroke-linecap="round"/>`).join("")}</g>`;}
  if(L==="ember"){
    s+=Ln(`M30 ${top+10} L36 ${top+22} L30 ${top+32} L38 ${top+46} M48 ${top+14} L44 ${top+28} M60 62 L68 68 L64 74`,2.6,"#ff7a1f")+Ln(`M30 ${top+10} L36 ${top+22} L30 ${top+32} L38 ${top+46} M48 ${top+14} L44 ${top+28} M60 62 L68 68 L64 74`,1,"#d4ad55");
    s+=`<g class="mf-fire" fill="#ffb21f" stroke="${INK}" stroke-width="1.2">${[26,38,50].map((x,i)=>`<path style="animation-delay:-${(i*.13).toFixed(2)}s" d="M${x} ${top+2} Q${x+7} ${top-8} ${x+2} ${top-18} Q${x-5} ${top-8} ${x} ${top+2} Z"/>`).join("")}</g>`+sole("#2a0e08",6,null)+Ln("M18 86 L88 86",1.6,"#ff7a1f");}
  if(L==="frost"||L==="greave");else if(L!=="sneaker"&&L!=="work"&&L!=="hiker"&&L!=="ranger"&&L!=="roller"&&L!=="seven"&&L!=="shadow"&&L!=="ember")s+=sole(INK,8,null);
  return s;
}
/* ---------- Expansion art: armour, headgear and capes drawn from a style table ---------- */
const ONE_HANDED=new Set(["w1","w2","w4","w6","w7","w11","w12","w14","w15","w16","w19"]);
const WEAPON_SCALE={w3:.68,w24:.68,w8:.6,w10:.64,w9:.72,w5:.74,w13:.62,w17:.7,w18:.62,w20:.56};
const _sh=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,_ov=(d,f)=>`<path d="${d}" fill="${f}" stroke="none"/>`,_ln=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c||INK}" stroke-width="${w}"/>`;
const _st=(x,y,r,d)=>`<path class="st" style="animation-delay:${d}s" d="M${x} ${y-r} L${x+r*.28} ${y-r*.28} L${x+r} ${y} L${x+r*.28} ${y+r*.28} L${x} ${y+r} L${x-r*.28} ${y+r*.28} L${x-r} ${y} L${x-r*.28} ${y-r*.28} Z"/>`;
/* Body armour: torso fill, sleeve colour (null = the tee), forearm colour (null = skin), glove colour, detail style.
   tee:true = an open garment worn over the crawler's own tee. Colours "TEE" = the tee colour, "MAIL" = the chain-mail pattern.
   Every armour (avatar and loot icon) is drawn by armorBase + armorDetail, more ornate the rarer it is. */
const ARMOR_STYLE={
  a1:{fill:"#8b5a2b",tee:true,draw:"vest"},
  a18:{fill:"#8a6a3a",sleeve:"#8a6a3a",arm:"#8a6a3a",draw:"quilt"},a19:{fill:"#b8783a",sleeve:null,arm:null,draw:"breast",rim:"#e6b070",dk:"#6a3a14"},
  a20:{fill:"#1f2a4a",sleeve:"#1f2a4a",arm:"#1f2a4a",draw:"robe"},a21:{fill:"#4a4440",sleeve:"#4a4440",arm:null,draw:"scale",lt:"#6a625c",acc:"#2a2420"},
  k4:{fill:"#6a4426",tee:true,draw:"vest"},q7:{fill:"#5a1f2a",sleeve:"#5a1f2a",arm:"#5a1f2a",draw:"quilt"},k10:{fill:"#3a3330",sleeve:"#3a3330",arm:"#3a3330",hand:"#5a4e48",draw:"plate"},
  k17:{fill:"#8a7a6a",sleeve:"#8a7a6a",arm:"#8a7a6a",hand:"#d4ad55",draw:"plate"},
  a2:{fill:"MAIL",sleeve:"MAIL",arm:null,hand:"#c3c9d4",draw:"mail"},
  l5:{fill:RED,tee:true,sleeve:RED,arm:RED,draw:"stage"},
  a3:{fill:"#d5d9e2",sleeve:"#d5d9e2",arm:"#d5d9e2",hand:"#d5d9e2",draw:"plate"},
  a4:{fill:"#7d8597",sleeve:"#7d8597",arm:"#7d8597",draw:"hoodie"},
  a5:{fill:"#c9b48a",sleeve:"#c9b48a",arm:"#c9b48a",draw:"quilt"},
  a6:{fill:"#c98a3c",sleeve:null,arm:null,draw:"breast",rim:"#f0c070",dk:"#7a4a1a"},
  a7:{fill:"#2f8f5a",sleeve:"#2f8f5a",arm:null,draw:"scale",lt:"#46b277",acc:"#164a2e"},
  a8:{fill:"#2a2438",sleeve:"#2a2438",arm:"#2a2438",hand:"#3a3150",draw:"obsidian"},
  m7:{fill:"#1a1426",sleeve:"#1a1426",arm:"#1a1426",hand:"#3b2a5a",draw:"shadow"},
  a9:{fill:"#cfe83a",sleeve:null,arm:null,draw:"hivis"},
  a10:{fill:"TEE",tee:true,sleeve:null,arm:null,draw:"apron"},
  a11:{fill:"#1d1a2e",sleeve:"#1d1a2e",arm:"#1d1a2e",draw:"tux"},
  a12:{fill:"#3b2a8a",sleeve:"#3b2a8a",arm:"#3b2a8a",draw:"robe"},
  a13:{fill:"#5b6b3a",sleeve:null,arm:null,draw:"tactical"},
  a14:{fill:"#2a2438",sleeve:"#2a2438",arm:null,draw:"ribs"},
  a15:{fill:"#a32a2a",sleeve:"#a32a2a",arm:null,draw:"scale",lt:"#c94040",acc:"#5a1010",gold:true},
  a16:{fill:"#9fe6ff",sleeve:"#9fe6ff",arm:"#9fe6ff",hand:"#cff4ff",draw:"crystal"},
  a17:{fill:"#b9bec9",sleeve:null,arm:null,draw:"breast",rim:"#eef0f4",dk:"#5e6472",flute:true},
  m12:{fill:"#2e2222",sleeve:"#2e2222",arm:"#2e2222",hand:"#4a2a22",draw:"molten"}};
const A_TORSO="M100 150 Q150 136 200 150 L194 212 Q188 240 186 262 L114 262 Q112 240 106 212 Z";
const A_MAILPAT=u=>`<pattern id="${u}m" width="8" height="7" patternUnits="userSpaceOnUse"><rect width="8" height="7" fill="#c3c9d4" stroke="none"/><path d="M0 3.5 Q4 -1 8 3.5 M-4 7 Q0 2.5 4 7 M4 7 Q8 2.5 12 7" fill="none" stroke="${INK}" stroke-width="1.2"/></pattern>`;
/* The torso shell with soft side shading (open garments draw their own panels in armorDetail). */
function armorBase(st,u,tee){
  if(st.tee)return "";
  const f=st.fill==="TEE"?tee:st.fill==="MAIL"?`url(#${u}m)`:st.fill;
  return _sh(A_TORSO,f)+`<path d="M166 146 Q186 145 200 150 L194 212 Q188 240 186 262 L168 262 Q178 204 166 146 Z" fill="#000" opacity=".2" stroke="none"/>`
    +`<path d="M101 151 Q110 146 122 146 Q112 200 120 262 L114 262 Q112 240 106 212 Z" fill="#fff" opacity=".13" stroke="none"/>`;
}
function armorDetail(st,u,magic,shouldersOnly){ // avatar coordinates (torso about x 100-200, y 140-262; the belt covers y 244-256)
  // Shoulder pieces go through SH() so they can be drawn again on top of arms held in front (two-handed pose).
  let shOut="";const SH=x=>{shOut+=x;return x;};
  u=u||"ad";
  const R=(x,y,r,c)=>{r=r||3;return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c||"#d4ad55"}" stroke="${INK}" stroke-width="1.5"/><circle cx="${(x-r*.35).toFixed(1)}" cy="${(y-r*.35).toFixed(1)}" r="${(r*.36).toFixed(1)}" fill="#fff" opacity=".75" stroke="none"/>`;};
  const ST=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w||1.4}" stroke-dasharray="3.5 3" stroke-linecap="round"/>`;
  const GL=(d,o)=>`<path d="${d}" fill="#fff" opacity="${o||.22}" stroke="none"/>`;
  const DK=(d,o)=>`<path d="${d}" fill="#000" opacity="${o||.2}" stroke="none"/>`;
  const CL=x=>`<g clip-path="url(#${u}tq)">${x}</g>`;
  const glow=(d,c,w)=>`<path class="mf-glow" d="${d}" fill="none" stroke="${c}" stroke-width="${w||8}" opacity=".7" filter="url(#${u}bl)"/>`;
  const pauldron=(dir,c,lame,spike)=>{ // layered shoulder plates; dir -1 = left shoulder
    const x=150+50*dir;let p=`<ellipse cx="${x}" cy="160" rx="28" ry="19" fill="${c}"/>`+GL(`M${x-24*dir} 158 Q${x-14*dir} 144 ${x+4*dir} 143 Q${x-8*dir} 150 ${x-12*dir} 160 Z`,.35);
    if(spike)p=_sh(`M${x+2*dir} 146 L${x+16*dir} 118 L${x+16*dir} 150 Z`,spike)+_sh(`M${x-10*dir} 146 L${x-4*dir} 124 L${x+6*dir} 146 Z`,spike)+p;
    p+=_sh(`M${x-26*dir} 166 Q${x} 156 ${x+26*dir} 166 Q${x+24*dir} 180 ${x} 182 Q${x-24*dir} 180 ${x-26*dir} 166 Z`,c)+_sh(`M${x-22*dir} 178 Q${x} 170 ${x+22*dir} 178 Q${x+18*dir} 190 ${x} 191 Q${x-18*dir} 190 ${x-22*dir} 178 Z`,c);
    p+=_ln(`M${x-26*dir} 166 Q${x} 156 ${x+26*dir} 166 M${x-22*dir} 178 Q${x} 170 ${x+22*dir} 178`,2,lame)+DK(`M${x+4*dir} 182 Q${x+24*dir} 180 ${x+26*dir} 166 Q${x+20*dir} 176 ${x+4*dir} 182 Z`,.25);
    return p+R(x-14*dir,170,2.4,"#eef0f4")+R(x+14*dir,170,2.4,"#eef0f4");};
  let s=`<defs><clipPath id="${u}tq"><path d="${A_TORSO}"/></clipPath></defs>`;
  const d=st.draw;
  if(d==="vest"){ // open leather vest over the tee: stitched panels, laced front, pockets, a patch
    const L="M100 150 Q120 144 136 148 L134 262 L114 262 Q112 240 106 212 Z",Rp="M200 150 Q180 144 164 148 L166 262 L186 262 Q188 240 194 212 Z";
    s+=_sh(L,"#8b5a2b")+_sh(Rp,"#8b5a2b")+GL("M102 151 Q112 147 120 147 Q112 200 118 260 L114 262 Q112 240 106 212 Z",.16)+DK("M178 147 Q190 147 200 150 L194 212 Q188 240 186 262 L178 262 Q186 204 178 147 Z",.22);
    s+=_sh("M118 147 L136 148 L128 182 Z","#6e4520")+_sh("M182 147 L164 148 L172 182 Z","#6e4520");
    s+=ST("M131 180 L130 240 M106 160 Q112 200 116 240",`#d9b98a`)+ST("M169 180 L170 240 M194 160 Q188 200 184 240",`#d9b98a`);
    let lace="";for(let y=186;y<=230;y+=14){lace+=`M136 ${y} L164 ${y+10} M164 ${y} L136 ${y+10} `;}
    s+=_ln(lace,2.2,"#e6cf9e");for(let y=186;y<=240;y+=14)s+=`<circle cx="134" cy="${y}" r="2.2" fill="#c9cdd6" stroke="${INK}" stroke-width="1"/><circle cx="166" cy="${y}" r="2.2" fill="#c9cdd6" stroke="${INK}" stroke-width="1"/>`;
    s+=_sh("M110 206 L128 204 L128 214 L111 216 Z","#7a4c22")+R(119,210,1.8,"#c9cdd6")+_sh("M172 204 L190 206 L189 216 L172 214 Z","#7a4c22")+R(181,210,1.8,"#c9cdd6");
    s+=_sh("M174 222 L188 222 L187 236 L175 236 Z","#a8743c")+ST("M176 224 L186 224 L185 234 L177 234 Z","#5a3412",1.1)+`<ellipse cx="116" cy="232" rx="5" ry="3" fill="#fff" opacity=".12" stroke="none"/>`;}
  if(d==="mail"){ // riveted mail with a leather collar, baldric and a dagged brass-ringed hem
    s+=_sh("M124 146 Q150 160 176 146 L178 156 Q150 172 122 156 Z","#6b4a2a")+ST("M126 151 Q150 164 174 151","#c9a46a",1.1)+R(130,154,2,"#d4ad55")+R(170,154,2,"#d4ad55")+R(150,162,2,"#d4ad55");
    s+=_sh("M104 166 L112 158 L196 236 L188 244 Z","#6b4a2a")+ST("M108 164 L192 240","#c9a46a",1.1)+_sh("M140 196 L154 196 L154 210 L140 210 Z","#d4ad55")+_ln("M143 199 L151 199 L151 207 L143 207 Z",1.6);
    let hem="M114 262";for(let x=114;x<186;x+=8)hem+=` L${x+4} 270 L${x+8} 262`;s+=_sh(hem+" Z","url(#"+u+"m)")+_ln("M112 258 L188 258",2.6,"#c9a046");}
  if(d==="stage"){ // studded biker jacket over the tee: wide lapels, epaulettes, an asymmetric zip, a chain and a patch
    const L="M100 150 Q120 144 138 148 L134 262 L114 262 Q112 240 106 212 Z",Rp="M200 150 Q180 144 162 148 L166 262 L186 262 Q188 240 194 212 Z";
    s+=_sh(L,RED)+_sh(Rp,RED)+GL("M102 151 Q112 147 120 147 Q112 200 118 260 L114 262 Q112 240 106 212 Z",.18)+DK("M178 147 Q190 147 200 150 L194 212 Q188 240 186 262 L178 262 Q186 204 178 147 Z",.25);
    s+=_sh("M138 148 L124 190 L116 150 Z",RED)+_sh("M162 148 L176 190 L184 150 Z",RED)+DK("M138 148 L124 190 L130 160 Z",.18)+DK("M162 148 L176 190 L170 160 Z",.18);
    s+=_sh("M100 150 L124 146 L124 156 L102 162 Z",INK)+_sh("M200 150 L176 146 L176 156 L198 162 Z",INK)+R(112,153,1.8,"#eef0f4")+R(188,153,1.8,"#eef0f4");
    for(const [x,y] of [[121,160],[124,172],[127,183],[179,160],[176,172],[173,183]])s+=`<path d="M${x} ${y-3} L${x+3} ${y} L${x} ${y+3} L${x-3} ${y} Z" fill="#eef0f4" stroke="${INK}" stroke-width="1"/>`;
    for(let y=200;y<=236;y+=12)s+=`<circle cx="124" cy="${y}" r="2.6" fill="${BONE}" stroke="${INK}" stroke-width="1"/><circle cx="176" cy="${y}" r="2.6" fill="${BONE}" stroke="${INK}" stroke-width="1"/>`;
    s+=_ln("M180 196 L170 240",2.6,"#c9cdd6")+_ln("M180 196 L170 240",1.2,INK).replace("/>",' stroke-dasharray="1.5 2"/>')+_sh("M178 192 L184 194 L182 202 L177 200 Z","#c9cdd6");
    s+=_ln("M134 226 Q148 246 166 232",2.4,"#c9cdd6")+[[138,232],[144,237],[151,239],[158,237],[163,234]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.8" fill="none" stroke="#eef0f4" stroke-width="1.4"/>`).join("");
    s+=_sh("M106 206 L120 204 L121 220 L107 222 Z","#2a2733")+_sh("M115 207 L109 214 L113 214 L110 220 L118 211 L114 211 Z","#d4ad55",` stroke="none"`)+_ln("M188 214 L194 226",2,"#c9cdd6")+`<circle cx="194" cy="228" r="2.4" fill="none" stroke="#c9cdd6" stroke-width="1.6"/>`;}
  if(d==="plate"){ // knightly plate: gorget, ridged breastplate, abdominal lames, tassets, layered pauldrons
    const C="#d5d9e2",LM="#8a90a0";
    s+=CL(GL("M120 156 Q132 150 140 156 Q134 186 126 206 Q118 190 120 156 Z",.45)+_ln("M108 206 Q150 220 192 206 M110 222 Q150 236 190 222 M112 238 Q150 252 188 238",2.6)+DK("M108 208 Q150 222 192 208 L192 214 Q150 228 108 214 Z",.12)+DK("M110 224 Q150 238 190 224 L190 230 Q150 244 110 230 Z",.12));
    s+=_ln("M150 156 L150 204",3)+_ln("M147 158 L147 202",1.4,"#fff").replace("/>",' opacity=".6"/>');
    s+=_sh("M124 144 Q150 160 176 144 L180 152 Q150 172 120 152 Z",C)+_ln("M122 148 Q150 166 178 148",1.6,LM)+R(126,151,2,"#eef0f4")+R(174,151,2,"#eef0f4");
    s+=_sh("M114 258 L146 260 L144 286 L116 282 Z",C)+_sh("M186 258 L154 260 L156 286 L184 282 Z",C)+_ln("M115 270 L145 272 M185 270 L155 272",1.8,LM)+R(120,264,1.8,"#eef0f4")+R(180,264,1.8,"#eef0f4");
    for(const [x,y] of [[112,212],[188,212],[114,228],[186,228]])s+=R(x,y,2,"#eef0f4");
    s+=SH(pauldron(-1,C,LM)+pauldron(1,C,LM));
    if(magic==="radiant"){ // gilded filigree and a sunburst
      s+=_ln("M150 152 L150 204 M108 206 Q150 220 192 206 M110 222 Q150 236 190 222",2.4,"#d4ad55")+SH(_ln("M76 166 Q100 154 124 166 M176 166 Q200 154 224 166",2.4,"#d4ad55"));
      s+=_ln("M118 172 Q126 164 134 172 Q126 180 118 172 M182 172 Q174 164 166 172 Q174 180 182 172",1.6,"#d4ad55");
      s+=`<circle class="mf-glow" cx="150" cy="182" r="18" fill="#fff6c8" filter="url(#${u}bl)"/>`;
      let rays="";for(let i=0;i<12;i++){const a=i*Math.PI/6,r1=i%2?11:12,r2=i%2?16:20;rays+=`M${(150+r1*Math.cos(a)).toFixed(1)} ${(182+r1*Math.sin(a)).toFixed(1)} L${(150+r2*Math.cos(a)).toFixed(1)} ${(182+r2*Math.sin(a)).toFixed(1)} `;}
      s+=_ln(rays,2.4,"#d4ad55")+`<circle cx="150" cy="182" r="9" fill="#d4ad55" stroke="${INK}" stroke-width="2.4"/><circle cx="147" cy="179" r="3" fill="#fff" opacity=".8" stroke="none"/>`;}}
  if(d==="hivis"){ // mesh, silver-edged reflective bands, zip, pen pocket and an ID badge
    s+=`<defs><pattern id="${u}hv" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".9" fill="#7f9418"/></pattern></defs>`+CL(`<rect x="96" y="136" width="108" height="130" fill="url(#${u}hv)" opacity=".3" stroke="none"/>`);
    const band=(d0,d1)=>_sh(d0,"#e8ecf2")+_ln(d1,1.2,"#9aa3b2");
    s+=band("M116 149 L127 148 L127 200 L116 200 Z","M121.5 151 L121.5 198")+band("M173 148 L184 149 L184 200 L173 200 Z","M178.5 151 L178.5 198");
    s+=band("M105 200 L195 200 L193 212 L107 212 Z","M107 206 L193 206")+band("M110 230 L190 230 L188 242 L112 242 Z","M112 236 L188 236");
    s+=_ln("M150 150 L150 258",2.6)+_ln("M150 152 L150 256",1.4,"#c9cdd6").replace("/>",' stroke-dasharray="1.6 1.6"/>')+_sh("M147 214 L153 214 L152 222 L148 222 Z","#c9cdd6");
    s+=_sh("M130 166 L146 166 L146 186 L130 186 Z","#b8cf2a")+_ln("M130 171 L146 171",1.4,"#7f9418")+_ln("M135 158 L135 172",3.4,"#2c3f7a")+_sh("M133.5 156 L136.5 156 L136.5 160 L133.5 160 Z","#c9cdd6");
    s+=_ln("M162 150 L160 166",1.4,"#2c3f7a")+_sh("M155 166 L169 166 L169 184 L155 184 Z","#f4f2f8")+_sh("M158 170 L164 170 L164 176 L158 176 Z","#9aa1b2")+_ln("M158 180 L166 180",1.2,"#9aa1b2");}
  if(d==="apron"){ // a bib apron over the tee, tools in the pocket, a towel and some honest stains
    s+=_ln("M128 178 Q130 152 140 146 M172 178 Q170 152 160 146",3.4)+_ln("M128 178 Q130 152 140 146 M172 178 Q170 152 160 146",1.6,"#f2efe6");
    s+=_sh("M122 176 L178 176 L182 258 L118 258 Z","#f2efe6")+GL("M124 178 L132 178 L128 256 L120 256 Z",.4)+DK("M170 178 L178 176 L182 258 L174 258 Z",.1);
    s+=ST("M125 180 L175 180 M120 254 L180 254","#b9b2a0",1.2)+_sh("M134 212 L166 212 L166 236 L134 236 Z","#f2efe6")+ST("M136 214 L164 214","#b9b2a0",1.1)+_ln("M150 212 L150 236",1.4,"#b9b2a0");
    s+=_ln("M156 214 L161 194 M160 214 L165 195",2.2,"#c9cdd6")+_ln("M142 214 L139 194",3.2,"#6b4a2a");
    s+=`<ellipse cx="160" cy="194" rx="8" ry="6" fill="#c0392b" opacity=".75" stroke="none"/><path d="M160 199 Q161 206 159 210" stroke="#c0392b" stroke-width="2.4" opacity=".75" fill="none"/>`
      +`<ellipse cx="130" cy="246" rx="5" ry="4" fill="#8a5a2b" opacity=".7" stroke="none"/><ellipse cx="140" cy="190" rx="4" ry="3" fill="#e0b020" opacity=".7" stroke="none"/>`;
    s+=_ln("M120 206 L104 220 M180 206 L196 220",2.4)+_sh("M172 236 L184 234 L186 258 L176 260 Z","#d0dcef")+_ln("M174 242 L184 240 M175 250 L185 248",1.4,"#2c3f7a");}
  if(d==="tux"){ // satin lapels, pleated shirt with studs, bow tie, boutonniere, pocket square, pleated cummerbund
    s+=_sh("M132 148 L168 148 L150 214 Z","#f4f2f8")+_ln("M144 158 L147 204 M156 158 L153 204",1.2,"#c9c6d6")+R(150,184,1.8,INK)+R(150,198,1.8,INK);
    s+=_sh("M132 148 L150 214 L138 214 L122 158 Z","#2f2b40")+_sh("M168 148 L150 214 L162 214 L178 158 Z","#2f2b40")+GL("M132 150 L146 204 L141 204 L126 160 Z",.18)+GL("M168 150 L154 204 L159 204 L174 160 Z",.1);
    s+=_sh("M150 160 L136 152 L136 168 Z M150 160 L164 152 L164 168 Z",RED)+_ln("M140 156 L140 164 M160 156 L160 164",1.2,"#9a1422")+`<circle cx="150" cy="160" r="3.4" fill="${RED}"/>`;
    s+=`<circle cx="130" cy="176" r="4" fill="${RED}"/><circle cx="127" cy="172" r="2.6" fill="#ff6b7a" stroke="none"/>`+_sh("M128 180 L122 188 L130 184 Z","#3d8a52");
    s+=_sh("M168 186 L184 183 L182 192 Z","#d4ad55")+_sh("M171 182 L176 176 L180 183 Z","#d4ad55")+_ln("M166 192 L186 188",2.4);
    s+=_sh("M110 226 Q150 236 190 226 L189 244 Q150 252 111 244 Z","#2f2b40")+_ln("M112 232 Q150 242 188 232 M112 238 Q150 248 188 238",1.2,"#4a4560");}
  if(d==="robe"){ // starry robe: gold-edged front, pointed collar, constellations, a rune hem and a pocket watch
    s+=_sh("M142 148 L158 148 L160 262 L140 262 Z","#d4ad55")+_ln("M146 150 L146 260 M154 150 L154 260",1.2,"#c9a23a");
    for(let y=160;y<=236;y+=13)s+=`<path d="M150 ${y-4} L153 ${y} L150 ${y+4} L147 ${y} Z" fill="#3b2a8a" stroke="none"/>`;
    s+=_sh("M128 146 L112 128 L142 150 Z","#3b2a8a")+_sh("M172 146 L188 128 L158 150 Z","#3b2a8a")+_ln("M128 146 L112 128 L142 150 M172 146 L188 128 L158 150",1.6,"#d4ad55");
    s+=`<path d="M122 184 l2.6 6 6.4 .6 -4.8 4.2 1.4 6.2 -5.6 -3.2 -5.6 3.2 1.4 -6.2 -4.8 -4.2 6.4 -.6 Z" fill="#d4ad55" stroke="${INK}" stroke-width="1.2"/>`
      +`<path d="M178 178 a9 9 0 1 0 8 13 a7 7 0 1 1 -8 -13 Z" fill="#fff6c8" stroke="${INK}" stroke-width="1.2"/>`;
    s+=`<path d="M112 166 L120 160 L132 166 M168 214 L182 206 L190 216" fill="none" stroke="#b9a8ff" stroke-width="1" stroke-dasharray="2 2"/>`+[[112,166],[120,160],[132,166],[168,214],[182,206],[190,216],[116,220],[128,236],[178,166]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.6:2.2}" fill="#fff6c8" stroke="none"/>`).join("");
    s+=_ln("M108 232 Q150 246 192 232",5,"#c9a23a")+_ln("M108 232 Q150 246 192 232",1.4,"#ffe58a")+_ln("M170 239 L172 258 M176 238 L180 256",3,"#c9a23a")+`<circle cx="172" cy="259" r="2.6" fill="#d4ad55"/><circle cx="180" cy="257" r="2.6" fill="#d4ad55"/>`;
    s+=_ln("M116 254 L120 258 L124 254 M128 255 L128 260 M132 256 L136 256 M164 256 L168 260 L168 255 M182 254 L184 260",1.4,"#d4ad55");
    s+=_ln("M160 210 Q170 220 182 212",1.6,"#d4ad55")+`<circle cx="186" cy="210" r="6" fill="#d4ad55" stroke="${INK}" stroke-width="1.6"/><circle cx="186" cy="210" r="3.8" fill="#fff6c8" stroke="none"/>`+_ln("M186 210 L186 207.4 M186 210 L188 211",1,INK);}
  if(d==="tactical"){ // MOLLE webbing, name tape, radio with a coiled cable, mag pouches, shoulder straps and a morale patch
    for(const y of [182,192])s+=_sh(`M106 ${y} L194 ${y} L194 ${y+6} L106 ${y+6} Z`,"#4a5830")+_ln(Array.from({length:9},(_,i)=>`M${112+i*10} ${y} L${112+i*10} ${y+6}`).join(" "),1.4,"#2f3a1c");
    s+=_sh("M114 146 L126 146 L124 182 L112 182 Z","#4a5830")+_sh("M186 146 L174 146 L176 182 L188 182 Z","#4a5830")+_sh("M113 160 L125 160 L125 166 L113 166 Z","#2a2733")+_sh("M175 160 L187 160 L187 166 L175 166 Z","#2a2733");
    s+=_sh("M128 164 L154 164 L154 174 L128 174 Z","#c9b48a")+ST("M130 166 L152 166 L152 172 L130 172 Z","#6b5a3a",1)+_ln("M133 169 L149 169",1.6,"#4a3a20");
    s+=_sh("M160 152 L174 152 L174 178 L160 178 Z","#2a2733")+_ln("M170 152 L172 132",2.4)+`<circle cx="164" cy="158" r="2" fill="#6dff6a" stroke="none"/>`+_ln("M162 172 L166 172 M162 175 L166 175",1,"#555")+_ln("M160 166 Q152 160 156 154 Q160 148 154 144 Q150 140 156 136",1.6);
    for(const x of [112,136,160]){s+=_sh(`M${x+3} 202 L${x+9} 202 L${x+9} 208 L${x+3} 208 Z M${x+13} 202 L${x+19} 202 L${x+19} 208 L${x+13} 208 Z`,"#b08a4a")+_sh(`M${x} 206 L${x+24} 206 L${x+24} 236 L${x} 236 Z`,"#4a5830")+_sh(`M${x} 206 L${x+24} 206 L${x+24} 216 L${x} 216 Z`,"#55663a")+_sh(`M${x+9} 214 L${x+15} 214 L${x+15} 220 L${x+9} 220 Z`,"#2a2733");}
    s+=`<circle cx="186" cy="226" r="6" fill="#d4ad55" stroke="${INK}" stroke-width="1.4"/><path d="M183 228 Q186 231 189 228" fill="none" stroke="${INK}" stroke-width="1.2"/><circle cx="184" cy="224" r=".9" fill="${INK}" stroke="none"/><circle cx="188" cy="224" r=".9" fill="${INK}" stroke="none"/>`;}
  if(d==="quilt"){ // padded gambeson: quilted diamonds with tufts, a stand collar and wooden toggles
    let q="",dots="";
    for(let a=-260;a<=160;a+=16)q+=`M96 ${96+a} L204 ${204+a} `;
    for(let b=240;b<=480;b+=16)q+=`M96 ${b-96} L204 ${b-204} `;
    for(let a=-260;a<=160;a+=16)for(let b=240;b<=480;b+=16){const x=(b-a)/2,y=(a+b)/2;if(x>100&&x<200&&y>146&&y<262)dots+=`<circle cx="${x}" cy="${y}" r="1.7" fill="#6b5a3a" stroke="none"/>`;}
    s+=CL(_ln(q,1.8,"#8a7650")+dots);
    s+=_sh("M126 148 Q150 158 174 148 L172 138 Q150 148 128 138 Z","#b9a47a")+ST("M129 143 Q150 152 171 143","#6b5a3a",1.1);
    s+=_ln("M150 152 L150 262",2.4,"#8a7650");for(const y of [172,198,224])s+=_ln(`M140 ${y} L160 ${y}`,1.6,"#4a3a20")+_sh(`M143 ${y-2.6} L157 ${y-2.6} L157 ${y+2.6} L143 ${y+2.6} Z`,"#7a4c22");
    s+=ST("M108 236 Q150 246 192 236","#6b5a3a",1.2);}
  if(d==="hoodie"){ // hood, raglan seams, drawstrings with aglets, kangaroo pocket and a small logo
    s+=_ln("M122 152 L106 200 M178 152 L194 200",1.6,"#5a6070");
    s+=_sh("M112 150 Q150 116 188 150 Q170 162 150 163 Q130 162 112 150 Z","#656c7d")+_sh("M128 148 Q150 134 172 148 Q150 157 128 148 Z","#474d5c")+ST("M116 152 Q150 168 184 152","#9aa1b2",1.2);
    s+=_ln("M141 160 Q137 176 140 194 M159 160 Q163 176 160 194",2.6,"#eeeae0")+`<circle cx="141" cy="160" r="2.4" fill="#c9cdd6" stroke="${INK}" stroke-width="1"/><circle cx="159" cy="160" r="2.4" fill="#c9cdd6" stroke="${INK}" stroke-width="1"/>`
      +_sh("M138 193 L142 193 L142 201 L138 201 Z","#c9cdd6",` stroke-width="1.2"`)+_sh("M158 193 L162 193 L162 201 L158 201 Z","#c9cdd6",` stroke-width="1.2"`);
    s+=_sh("M122 214 L178 214 L188 244 L112 244 Z","#717889")+_ln("M124 216 Q116 230 114 242 M176 216 Q184 230 186 242",2.2)+ST("M126 218 L174 218","#9aa1b2",1.2)+DK("M124 216 Q118 230 116 242 L122 242 Q122 228 128 218 Z",.25);
    s+=`<circle cx="172" cy="184" r="6" fill="${RED}" stroke="${INK}" stroke-width="1.4"/><path d="M172 180 L175 187 L169 187 Z" fill="#fff" stroke="none"/>`;}
  if(d==="breast"){ // a shaped cuirass: rolled rims, shoulder straps, rivets; bronze is muscled, steel is fluted
    const rim=st.rim,dk=st.dk;
    s+=CL(GL("M118 160 Q132 154 142 162 Q136 186 126 200 Q116 186 118 160 Z",.4)+DK("M166 214 Q186 200 194 176 L194 262 L160 262 Z",.12));
    if(st.flute)s+=_ln("M150 240 L126 156 M150 240 L174 156 M150 240 L112 186 M150 240 L188 186",1.8,dk)+_ln("M152 238 L129 156 M152 238 L177 158",1.2,"#fff").replace("/>",' opacity=".55"/>')+_ln("M150 152 L150 240",2.6)
      +`<path d="M150 170 L156 180 L150 190 L144 180 Z" fill="#d4ad55" stroke="${INK}" stroke-width="1.6"/>`;
    else s+=_ln("M116 178 Q132 198 148 186 M152 186 Q168 198 184 178",2.4,dk)+_ln("M150 152 L150 240",2.2,dk)+_ln("M136 208 Q143 213 148 209 M152 209 Q157 213 164 208 M137 224 Q143 229 148 225 M152 225 Q157 229 163 224",1.8,dk)+`<circle cx="134" cy="182" r="2" fill="${dk}" stroke="none"/><circle cx="166" cy="182" r="2" fill="${dk}" stroke="none"/>`;
    s+=_ln("M126 147 Q150 162 174 147",6)+_ln("M126 147 Q150 162 174 147",3.2,rim)+_ln("M115 259 L185 259",6)+_ln("M115 259 L185 259",3.2,rim);
    s+=_sh("M110 145 L128 145 L126 162 L108 162 Z","#6b4a2a")+_sh("M190 145 L172 145 L174 162 L192 162 Z","#6b4a2a")+R(117,154,2.6)+R(183,154,2.6);
    for(const [x,y] of [[108,176],[192,176],[110,200],[190,200],[112,224],[188,224]])s+=R(x,y,2.2);
    if(st.flute)s+=_sh("M114 262 L146 262 L144 286 L116 282 Z",st.fill)+_sh("M186 262 L154 262 L156 286 L184 282 Z",st.fill)+_ln("M115 273 L145 274 M185 273 L155 274",1.8,dk)+R(121,267,1.8)+R(179,267,1.8);
    else for(let x=116;x<184;x+=11)s+=_sh(`M${x} 262 L${x+10} 262 L${x+10} 284 L${x} 284 Z`,"#6b4a2a")+R(x+5,280,1.8);}
  if(d==="scale"){ // overlapping filled scales, a gold centre and clasps; the legendary one adds horns, gilding and a gem
    const lt=st.lt,acc=st.acc;let sc="";
    for(let r=9;r>=0;r--){const y=146+r*11;for(let x=r%2?101:108;x<204;x+=14)sc+=`<path d="M${x-7} ${y} Q${x-7} ${y+11} ${x} ${y+14} Q${x+7} ${y+11} ${x+7} ${y} Z" fill="${(r+x)%3?st.fill:lt}" stroke="${acc}" stroke-width="1.3"/><path d="M${x-4} ${y+3} Q${x-4} ${y+8} ${x-1} ${y+10}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".4"/>`;}
    s+=CL(sc+`<path d="M166 146 Q186 145 200 150 L194 212 Q188 240 186 262 L168 262 Q178 204 166 146 Z" fill="#000" opacity=".2" stroke="none"/>`);
    s+=_ln("M150 150 L150 258",2.8,"#d4ad55")+[176,204,230].map(y=>_sh(`M144 ${y-4} L156 ${y-4} L156 ${y+4} L144 ${y+4} Z`,"#d4ad55",` stroke-width="1.6"`)+_ln(`M147 ${y} L153 ${y}`,1.2)).join("");
    s+=_sh("M124 146 Q150 160 176 146 L178 154 Q150 170 122 154 Z",acc)+_ln("M126 150 Q150 164 174 150",1.2,lt);
    if(st.gold){
      s+=_ln("M100 150 Q150 136 200 150",3.4,"#d4ad55")+_ln("M108 160 Q120 170 112 196 M192 160 Q180 170 188 196",1.6,"#d4ad55");
      s+=SH(_sh("M98 150 L84 120 L110 146 Z","#f2e6c8")+_sh("M106 148 L100 128 L116 146 Z","#f2e6c8")+_sh("M202 150 L216 120 L190 146 Z","#f2e6c8")+_sh("M194 148 L200 128 L184 146 Z","#f2e6c8")+_ln("M90 132 L96 136 M210 132 L204 136",1.2,"#b9a880"));
      s+=`<circle cx="150" cy="190" r="10" fill="#d4ad55" stroke="${INK}" stroke-width="2"/><path d="M150 182 L157 190 L150 198 L143 190 Z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.4"/><path d="M148 186 L151 189" stroke="#fff" stroke-width="1.6" opacity=".8"/>`;}}
  if(d==="obsidian"){ // faceted volcanic glass, spiked layered pauldrons, a gorget and a glowing rune
    const O1="#3a3150",O2="#1f1a2c",V="#9b6bff";
    s+=CL(_sh("M150 148 L126 172 L150 196 Z",O1)+_sh("M150 148 L174 172 L150 196 Z",O2)+_sh("M108 168 L126 172 L120 206 Z",O1)+_sh("M192 168 L174 172 L180 206 Z",O2)+_sh("M120 206 L150 196 L180 206 L150 220 Z","#2f2844")
      +GL("M130 170 L150 152 L144 170 Z",.2)+GL("M110 172 L122 176 L118 196 Z",.14));
    const seam="M150 152 L150 258 M112 206 Q150 220 188 206 M114 236 Q150 248 186 236 M126 172 L150 196 L174 172";
    if(u!=="ad")s+=glow(seam,V,7);
    s+=_ln(seam,3,V)+_ln("M150 152 L150 258",1.2,"#d8c4ff");
    s+=`<circle cx="150" cy="176" r="8" fill="${O2}" stroke="${V}" stroke-width="2"/><path d="M150 170 L155 180 L145 180 Z" fill="none" stroke="#d8c4ff" stroke-width="1.6"/>`;
    s+=_sh("M124 144 Q150 160 176 144 L180 152 Q150 170 120 152 Z",O1)+_ln("M122 148 Q150 166 178 148",1.6,V);
    s+=_sh("M114 258 L146 260 L144 286 L116 282 Z",O1)+_sh("M186 258 L154 260 L156 286 L184 282 Z",O2)+_ln("M115 271 L145 272 M185 271 L155 272",1.8,V);
    s+=SH(pauldron(-1,"#2a2438",V,O1)+pauldron(1,"#2a2438",V,O1));}
  if(d==="shadow"){ // dark weave, a deep cowl, glowing seams, an envelope sigil with an unread dot, and smoke
    s+=`<defs><pattern id="${u}sw" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 L0 6 M3 0 L3 6" stroke="#3b2a5a" stroke-width="1"/></pattern></defs>`+CL(`<rect x="96" y="136" width="108" height="130" fill="url(#${u}sw)" opacity=".7" stroke="none"/>`);
    s+=_sh("M116 148 Q150 182 184 148 Q172 138 150 146 Q128 138 116 148 Z","#241a36")+_ln("M126 152 Q150 172 174 152 M134 156 Q150 166 166 156",1.4,"#3b2a5a");
    s+=_ln("M150 166 L150 258 M112 206 Q150 220 188 206",2.6,"#9b6bff")+`<path class="mf-glow" d="M150 166 L150 258 M112 206 Q150 220 188 206" fill="none" stroke="#b48cff" stroke-width="6" opacity=".5"/>`;
    s+=`<g class="mf-glow"><rect x="136" y="180" width="28" height="19" rx="2" fill="#1a1426" stroke="#b48cff" stroke-width="2"/><path d="M136 181 L150 192 L164 181" fill="none" stroke="#b48cff" stroke-width="2"/></g><circle cx="164" cy="180" r="4.4" fill="${RED}" stroke="${INK}" stroke-width="1.4"/>`;
    const wisp=(x,y,dl)=>`<path style="animation-delay:-${dl}s" d="M${x} ${y} Q${x-10} ${y-12} ${x-2} ${y-22} Q${x+6} ${y-30} ${x-4} ${y-40}" fill="none" stroke="#6b4aa8" stroke-width="5" stroke-linecap="round"/>`;
    s+=`<g class="mf-smoke">${wisp(104,170,0)+wisp(198,172,1)+wisp(118,258,.5)+wisp(184,256,1.6)}</g>`;}
  if(d==="ribs"){ // a bone cage: sternum, shaded ribs, collarbones, scapula pauldrons and a strap of finger bones
    const BN="#f2ead8",BS="#c9bfa6";
    s+=_sh("M100 160 Q100 140 122 146 Q112 156 110 178 Q100 174 100 160 Z",BN)+_sh("M200 160 Q200 140 178 146 Q188 156 190 178 Q200 174 200 160 Z",BN)+_ln("M104 158 Q108 150 116 149 M196 158 Q192 150 184 149",1.2,BS);
    for(let i=0;i<6;i++){const y=166+i*13,k=1-i*.06;
      s+=_sh(`M146 ${y} Q${150-34*k} ${y-5} ${150-42*k} ${y+8} Q${150-28*k} ${y+3} 146 ${y+7} Z`,BN)+_sh(`M154 ${y} Q${150+34*k} ${y-5} ${150+42*k} ${y+8} Q${150+28*k} ${y+3} 154 ${y+7} Z`,BN)
        +_ln(`M146 ${y+5} Q${150-28*k} ${y+1} ${150-40*k} ${y+7} M154 ${y+5} Q${150+28*k} ${y+1} ${150+40*k} ${y+7}`,1.2,BS);}
    s+=_sh("M144 150 L156 150 L158 168 L155 240 L150 246 L145 240 L142 168 Z",BN)+_ln("M146 176 L154 176 M146 196 L154 196 M146 216 L154 216",1.2,BS);
    s+=_ln("M112 154 Q130 148 146 156 M188 154 Q170 148 154 156",5.4)+_ln("M112 154 Q130 148 146 156 M188 154 Q170 148 154 156",3,BN);
    s+=_sh("M104 214 L112 206 L196 248 L188 256 Z","#5a3920")+[0,1,2,3,4].map(i=>{const x=118+i*15,y=216+i*7.5;return `<rect x="${x-3}" y="${y-5}" width="6" height="10" rx="3" fill="${BN}" stroke="${INK}" stroke-width="1.2" transform="rotate(-62 ${x} ${y})"/>`;}).join("")
      +`<g transform="translate(150 231)"><path d="M-8 -1 Q-8 -11 0 -11 Q8 -11 8 -1 Q8 3 4 4 L4 7 L-4 7 L-4 4 Q-8 3 -8 -1 Z" fill="${BN}" stroke="${INK}" stroke-width="1.6"/><circle cx="-3.2" cy="-3" r="2.2" fill="${INK}" stroke="none"/><circle cx="3.2" cy="-3" r="2.2" fill="${INK}" stroke="none"/></g>`;}
  if(d==="crystal"){ // cut facets in several blues, bright edges, shard clusters on the shoulders, an inner light and sparkles
    s+=CL(_ov("M130 190 L150 152 L170 190 L150 210 Z","#e6fbff")+_ov("M100 150 L130 190 L112 232 Z","#c6f0ff")+_ov("M200 150 L170 190 L188 232 Z","#7fd0ef")+_ov("M112 232 L150 210 L150 262 L118 262 Z","#b3e9fb")+_ov("M188 232 L150 210 L150 262 L182 262 Z","#8fd8f2")+_ov("M100 150 L150 152 L130 190 Z","#d6f6ff")+_ov("M200 150 L150 152 L170 190 Z","#a9e4f7"));
    if(u!=="ad")s+=`<circle class="mf-glow" cx="150" cy="186" r="16" fill="#fff" opacity=".7" filter="url(#${u}bl)"/>`;
    s+=_ln("M100 150 L130 190 L150 152 L170 190 L200 150 M130 190 L112 232 L150 210 L188 232 L170 190 M130 190 L150 210 L170 190 M112 232 L118 262 M150 210 L150 262 M188 232 L182 262",2,"#3a9ac8")+_ln("M131 188 L150 155 L169 188",1.2,"#fff").replace("/>",' opacity=".9"/>');
    for(const dir of [-1,1]){const x=150+52*dir;s+=SH(_sh(`M${x-6*dir} 158 L${x+2*dir} 120 L${x+12*dir} 154 Z`,"#bff0ff")+_sh(`M${x+6*dir} 160 L${x+20*dir} 132 L${x+20*dir} 162 Z`,"#9fe6ff")+_sh(`M${x-16*dir} 156 L${x-12*dir} 136 L${x-2*dir} 156 Z`,"#e6fbff")+_ln(`M${x+1*dir} 124 L${x+4*dir} 154`,1.2,"#fff"));}
    s+=[[162,170,4.4,0],[122,214,3.4,.7],[178,226,3.6,1.3],[140,244,2.8,1.9]].map(([x,y,r,dl])=>`<path class="st" style="animation-delay:${dl}s" d="M${x} ${y-r} L${x+r*.28} ${y-r*.28} L${x+r} ${y} L${x+r*.28} ${y+r*.28} L${x} ${y+r} L${x-r*.28} ${y+r*.28} L${x-r} ${y} L${x-r*.28} ${y-r*.28} Z" fill="#fff" stroke="none"/>`).join("");}
  if(d==="molten"){ // rock plates split by glowing cracks, a magma core, cracked pauldrons and drifting embers
    const cr="M110 160 L126 186 L118 214 L134 240 M190 162 L172 190 L182 220 L166 246 M140 150 L150 176 L160 152 M126 186 L150 200 L172 190 M150 200 L150 256";
    s+=CL(_ov("M110 160 L140 150 L150 176 L126 186 Z","#3a2c2a")+_ov("M190 162 L160 152 L150 176 L172 190 Z","#271d1d")+_ov("M126 186 L150 200 L150 256 L134 240 L118 214 Z","#352828")+_ov("M172 190 L150 200 L150 256 L166 246 L182 220 Z","#241a1a"));
    for(const dir of [-1,1]){const x=150+50*dir;s+=SH(`<ellipse cx="${x}" cy="160" rx="27" ry="18" fill="#2e2222"/>`+GL(`M${x-22*dir} 156 Q${x-10*dir} 146 ${x+6*dir} 145 Q${x-6*dir} 152 ${x-10*dir} 160 Z`,.12));}
    if(u!=="ad")s+=`<path class="mf-glow" d="${cr}" fill="none" stroke="#ff7a1f" stroke-width="9" opacity=".75" filter="url(#${u}bl)"/><circle class="mf-glow" cx="150" cy="200" r="14" fill="#ff7a1f" filter="url(#${u}bl)"/>`;
    s+=_ln(cr,4,"#ff7a1f")+_ln(cr,1.6,"#d4ad55")+SH(_ln("M84 162 L96 168 L92 176 M216 162 L204 168 L208 176",2.4,"#ff7a1f")+_ln("M84 162 L96 168 L92 176 M216 162 L204 168 L208 176",1,"#d4ad55"));
    s+=`<circle cx="150" cy="200" r="7" fill="#d4ad55" stroke="#ff7a1f" stroke-width="3"/><circle cx="148" cy="198" r="2.4" fill="#fff" stroke="none"/>`;
    s+=`<g class="mf-fire" stroke="none">${[[118,150,0],[186,148,.4],[104,200,.8],[196,214,1.2]].map(([x,y,dl])=>`<circle style="animation-delay:-${dl}s" cx="${x}" cy="${y}" r="1.8" fill="#ffb21f"/>`).join("")}</g>`;}
  return shouldersOnly?shOut:s;
}
/* 100-unit loot icon: the same armour as worn, on a stand-in torso (white tee under open garments) */
function armorIcon(st,u,magic){
  u=u||"ai"+(++avUid);
  const sl=st.sleeve==="MAIL"?`url(#${u}m)`:st.sleeve||"#eeeae0",stub=(d)=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="36" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${sl}" stroke-width="28" stroke-linecap="round"/>`;
  let s=`<defs>${A_MAILPAT(u)}<filter id="${u}bl" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5"/></filter></defs><g transform="translate(50 49) scale(.56) translate(-150 -207)" stroke-width="2.8">`;
  s+=stub("M108 160 L98 186")+stub("M192 160 L202 186");
  if(st.tee)s+=_sh(A_TORSO,"#eeeae0")+_sh("M132 146 Q150 166 168 146","#eeeae0")+_ln("M130 146 Q150 170 170 146",4);
  s+=armorBase(st,u,"#eeeae0")+armorDetail(st,u,magic)+`</g>`;
  // Magical icons go through the comic outline pass twice (once as the raw icon, once wrapped), so thin them back.
  return magic?s.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):s;
}
/* Rings: every ring has its own setting on a shared, shaded band (100-unit loot icon, band centred at 50,64).
   Strokes here are pre-comic: comicize() thickens them 1.6x afterwards. */
const RING_LOOK={r1:"knuckle",r2:"mood",r14:"mood",r3:"coin",r4:"signet",r5:"hourglass",r6:"shield",r7:"claw",r8:"princess",r9:"gumball",r10:"twist",
  r11:"halo",r12:"opal",r13:"owl",r15:"iron",r16:"thorn",r17:"emerald",r18:"moon",r19:"batwing",r20:"syndicate",m5:"heart",m15:"frost",r21:"twist",r22:"signet",r23:"princess",k6:"twist",k15:"signet",q6:"princess"};
function shadeHex(c,k){ // k<0 darkens toward black, k>0 lightens toward white
  const n=parseInt(c.slice(1),16),f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);
  return "#"+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,"0")).join("");}
function ringIcon(it,u){
  const K=INK,lk=RING_LOOK[it.id]||"plain";
  const lum=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255;};
  const raw=it.band||"#d4ad55",M=lum(raw)<.2?shadeHex(raw,.22):raw,MD=shadeHex(M,-.42),ML=shadeHex(M,.55),G=it.gem||"#fff",GD=shadeHex(G,-.45),GL=shadeHex(G,.6);
  const E=(cx,cy,rx,ry)=>`M${cx-rx} ${cy} a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`;
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,O=(d,f,o)=>`<path d="${d}" fill="${f}" stroke="none"${o?` opacity="${o}"`:""}/>`,L=(d,w,c,x)=>`<path d="${d}" fill="none" stroke="${c||K}" stroke-width="${w}" stroke-linecap="round"${x||""}/>`;
  const C=(x,y,r,f,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${K}" stroke-width="${w==null?1.4:w}"/>`;
  const glint=(x,y,r)=>`<path d="M${x} ${y-r} L${x+r*.3} ${y-r*.3} L${x+r} ${y} L${x+r*.3} ${y+r*.3} L${x} ${y+r} L${x-r*.3} ${y+r*.3} L${x-r} ${y} L${x-r*.3} ${y-r*.3} Z" fill="#fff" stroke="none"/>`;
  let defs="",gid=0;
  const rad=(a,b,c)=>{const id=`${u}rg${gid++}`;defs+=`<radialGradient id="${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;return `url(#${id})`;};
  // The band: outer face, the inner wall seen through the hole, a highlight and a shadow
  let s=P(`${E(50,64,31,21)} ${E(50,67,19,10)}`,M,` fill-rule="evenodd" stroke-width="2"`)+P(`${E(50,62,21,13)} ${E(50,67,19,10)}`,MD,` fill-rule="evenodd" stroke-width="1.2"`)
    +L("M23 60 Q27 48 42 44.5",2.6,ML)+L("M60 83.6 Q75 81 79.6 69",3,MD,` opacity=".7"`)+L("M36 77.5 Q50 80 64 77.5",1.2,ML,` opacity=".6"`);
  const prong=(x,y,a)=>`<ellipse cx="${x}" cy="${y}" rx="2.4" ry="4" fill="${M}" stroke="${K}" stroke-width="1.1" transform="rotate(${a} ${x} ${y})"/>`;
  const gallery=(w)=>P(`M${50-w} 44 L${50+w} 44 L${50+w*.6} 51 L${50-w*.6} 51 Z`,M,` stroke-width="1.4"`)+L(`M${50-w*.7} 47.5 L${50+w*.7} 47.5`,1,MD);
  const brilliant=(cx,cy,r,c)=>{const cd=shadeHex(c,-.4),cl=shadeHex(c,.55);let f=C(cx,cy,r,c,1.6);
    const t=r*.5,o=[];for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;o.push([cx+t*Math.cos(a),cy+t*Math.sin(a)]);}
    f+=O(`M${cx} ${cy} L${cx+r} ${cy} A${r} ${r} 0 0 1 ${cx} ${cy+r} Z`,cd,.45)+`<path d="M${o.map(p=>p.map(v=>v.toFixed(1)).join(" ")).join(" L")} Z" fill="${cl}" opacity=".55" stroke="${cd}" stroke-width=".8"/>`;
    for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;f+=L(`M${o[i][0].toFixed(1)} ${o[i][1].toFixed(1)} L${(cx+r*Math.cos(a)).toFixed(1)} ${(cy+r*Math.sin(a)).toFixed(1)}`,.8,cd);}
    return f+O(`M${cx-r*.55} ${cy-r*.2} Q${cx-r*.5} ${cy-r*.62} ${cx-r*.12} ${cy-r*.7} Q${cx-r*.3} ${cy-r*.45} ${cx-r*.55} ${cy-r*.2} Z`,"#fff",.85);};
  const cab=(cx,cy,rx,ry,a,b,c)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${rad(a,b,c)}" stroke="${K}" stroke-width="1.6"/>`+O(`M${cx-rx*.6} ${cy-ry*.15} Q${cx-rx*.55} ${cy-ry*.75} ${cx-rx*.05} ${cy-ry*.8} Q${cx-rx*.35} ${cy-ry*.5} ${cx-rx*.6} ${cy-ry*.15} Z`,"#fff",.8);
  const milgrain=(cx,cy,rx,ry,n)=>{let f="";for(let i=0;i<n;i++){const a=i*2*Math.PI/n;f+=`<circle cx="${(cx+rx*Math.cos(a)).toFixed(1)}" cy="${(cy+ry*Math.sin(a)).toFixed(1)}" r=".9" fill="${ML}" stroke="none"/>`;}return f;};
  switch(lk){
    case "knuckle": // three raised brass knuckles with dark studs
      s+=L("M28 75 Q50 89 72 75",1.2,MD);
      for(const [x,y,r] of [[33,46,8],[50,40,9],[67,46,8]])s+=C(x,y,r,M,1.6)+L(`M${x-r*.65} ${y} Q${x-r*.55} ${y-r*.6} ${x-r*.05} ${y-r*.75}`,1.6,ML)+P(`M${x-3.4} ${y+1} L${x} ${y-7} L${x+3.4} ${y+1} Z`,"#3a3140",` stroke-width="1.1"`);
      break;
    case "mood": { // a domed mood stone with a face that matches its mood
      const happy=it.id==="r14";s+=gallery(10)+`<ellipse cx="50" cy="38" rx="17" ry="13" fill="${M}" stroke="${K}" stroke-width="1.6"/>`+milgrain(50,38,15.6,11.6,18);
      s+=cab(50,38,13,9.6,GL,G,GD)+L(happy?"M40 41 Q46 33 52 38 Q57 43 61 35":"M40 36 Q46 44 52 38 Q57 33 61 41",1.6,happy?"#7fe8d8":"#9b6bd0",` opacity=".75"`);
      s+=`<circle cx="45.5" cy="36.5" r="1.3" fill="${happy?"#5a1840":"#e6d6ff"}" stroke="none"/><circle cx="54.5" cy="36.5" r="1.3" fill="${happy?"#5a1840":"#e6d6ff"}" stroke="none"/>`
        +L(happy?"M45.5 40.5 Q50 44.5 54.5 40.5":"M45.5 43 Q50 39.5 54.5 43",1.3,happy?"#5a1840":"#e6d6ff");break;}
    case "coin": // a milgrained gold coin bezel: green enamel round a stamped cent
      s+=gallery(9)+C(50,37,14,M,1.6)+milgrain(50,37,12.4,12.4,20)+C(50,37,9.4,G,1.2)+C(50,37,5.8,ML,1.1)+L("M52.6 34.6 A3 3 0 1 0 52.6 39.4 M50.4 32.6 L50.4 41.4",1.2,MD)+glint(43,31,2.6);break;
    case "signet": { // a thick oval signet, red enamel with an engraved check mark
      s+=P("M28 46 Q32 38 50 37 Q68 38 72 46 L64 48 L36 48 Z",M,` stroke-width="1.4"`);
      s+=`<ellipse cx="50" cy="38" rx="18" ry="11" fill="${MD}" stroke="${K}" stroke-width="1.6"/><ellipse cx="50" cy="35" rx="18" ry="11" fill="${M}" stroke="${K}" stroke-width="1.6"/><ellipse cx="50" cy="35" rx="13" ry="7.4" fill="${G}" stroke="${K}" stroke-width="1.2"/>`;
      s+=L("M43.5 35 L48 39.5 L57 30.5",3.4,"#fff")+L("M36 31 Q41 27.8 47 27.5",1.4,ML);break;}
    case "hourglass": // a little gold hourglass with cyan glass and running sand
      s+=gallery(9)+P("M41 44 L59 44 L59 48 L41 48 Z",M,` stroke-width="1.3"`)+P("M41 20 L59 20 L59 24 L41 24 Z",M,` stroke-width="1.3"`);
      s+=P("M43 24 L57 24 Q57 31 51.5 34 Q57 37 57 44 L43 44 Q43 37 48.5 34 Q43 31 43 24 Z",GL,` stroke-width="1.4"`)+O("M44.5 44 Q45 39.5 50 37.6 Q55 39.5 55.5 44 Z","#d4ad55")+O("M46.8 28 L53.2 28 Q52 31.4 50 32.6 Q48 31.4 46.8 28 Z","#d4ad55")+L("M50 33 L50 40",1,"#d4ad55");
      s+=L("M42 24.5 L42 43.5 M58 24.5 L58 43.5",1.6,MD)+L("M45 26 Q45 30 47 32",1.2,"#fff",` opacity=".8"`);break;
    case "shield": // a hammered band and a riveted heater shield with a hide-brown stone
      for(const [x,y] of [[28,70],[36,79],[70,72],[62,80],[25,62]])s+=L(`M${x-2} ${y} Q${x} ${y-2} ${x+2} ${y}`,1.1,ML);
      s+=gallery(10)+P("M33 26 L67 26 L66 40 Q62 50 50 54 Q38 50 34 40 Z",M,` stroke-width="1.6"`)+P("M38 30 L62 30 L61.5 40 Q58 47 50 49.6 Q42 47 38.5 40 Z",G,` stroke-width="1.2"`);
      s+=L("M50 31 L50 48 M39 38 L61 38",1.6,shadeHex(G,-.4))+L("M41 33 Q44 31 48 31",1.2,shadeHex(G,.5));
      for(const [x,y] of [[36,28.5],[64,28.5],[50,52]])s+=C(x,y,1.6,ML,.8);break;
    case "claw": // four hooked gold claws grip a cut amethyst; a gold coin dangles from the band
      s+=gallery(9);for(const [x,a] of [[38,-30],[62,30]])s+=P(`M${x} 46 Q${x+(x<50?-6:6)} 34 ${x+(x<50?2:-2)} 24`,"none",` stroke="${K}" stroke-width="5.4" stroke-linecap="round"`)+P(`M${x} 46 Q${x+(x<50?-6:6)} 34 ${x+(x<50?2:-2)} 24`,"none",` stroke="${M}" stroke-width="2.8" stroke-linecap="round"`);
      s+=brilliant(50,35,10.5,G);for(const [x,y,a] of [[40.5,27,-40],[59.5,27,40],[41,43.5,40],[59,43.5,-40]])s+=prong(x,y,a);
      s+=L("M66 81 Q67.5 83 67 84.5",1.4,M)+C(67,88,4.6,M,1.4)+C(67,88,2.7,ML,.9);break;
    case "princess": { // a black band edged in gold; a square-cut topaz in sharp crown prongs
      s+=P(`${E(50,64,31,21)}`,"none",` stroke="#d4ad55" stroke-width="1.2" transform="translate(50 64) scale(.9) translate(-50 -64)"`)+L("M28 74 Q50 84 72 74",1,"#d4ad55");
      s+=P("M40 46 L60 46 L56 51 L44 51 Z","#d4ad55",` stroke-width="1.3"`)+P("M50 21 L65 36 L50 51 L35 36 Z",G,` stroke-width="1.6"`)+P("M50 28 L57.5 36 L50 44 L42.5 36 Z",GL,` stroke-width=".9"`)+L("M50 21 L50 28 M65 36 L57.5 36 M50 51 L50 44 M35 36 L42.5 36",.9,GD);
      for(const [x,y,a] of [[50,19,0],[67,36,90],[33,36,-90]])s+=`<path d="M${x-2.6} ${y+3} L${x} ${y-4} L${x+2.6} ${y+3} Z" fill="#d4ad55" stroke="${K}" stroke-width="1" transform="rotate(${a} ${x} ${y})"/>`;
      s+=O("M44 32 L49 27 L48 31 Z","#fff",.85)+C(34,48,2.2,"#2a2a33",.9)+C(66,48,2.2,"#2a2a33",.9);break;}
    case "gumball": // a moulded plastic band with a seam, a scalloped cup and a glossy gumball
      s+=L("M20 66 Q50 92 80 66",1,ML,` opacity=".9"`)+`<path d="M43 80 l1.6 3 3.2 .3 -2.4 2.1 .7 3.1 -3.1 -1.6 -3.1 1.6 .7 -3.1 -2.4 -2.1 3.2 -.3 Z" fill="#d4ad55" stroke="${K}" stroke-width=".8"/>`;
      s+=P("M36 42 Q40 37 43 41 Q46.5 36 50 41 Q53.5 36 57 41 Q60 37 64 42 L60 51 L40 51 Z",M,` stroke-width="1.4"`);
      s+=`<circle cx="50" cy="31" r="13" fill="${rad("#ffffff",G,GD)}" stroke="${K}" stroke-width="1.8"/>`+O("M41 28 Q42 21 49 19.4 Q44 23 43.4 29 Z","#fff",.9)+`<circle cx="57" cy="36" r="1.8" fill="#fff" opacity=".6"/>`;break;
    case "twist": { // a twisted copper rope band with spots of verdigris
      let tw="";for(let i=0;i<24;i++){const a=i*Math.PI/12,x=50+25*Math.cos(a),y=65+15.5*Math.sin(a);if(y<60&&Math.abs(x-50)<18)continue;
        tw+=`M${(x-2.6).toFixed(1)} ${(y-3.4).toFixed(1)} L${(x+2.6).toFixed(1)} ${(y+3.4).toFixed(1)} `;}
      s+=L(tw,1.6,MD)+`<circle cx="30" cy="74" r="2.2" fill="#4fb59a" stroke="none" opacity=".8"/><circle cx="68" cy="79" r="1.6" fill="#4fb59a" stroke="none" opacity=".8"/>`;
      s+=P("M38 44 Q50 38 62 44 L60 50 Q50 45 40 50 Z",M,` stroke-width="1.4"`)+L("M42 44 L45 49 M48 42 L51 47 M54 42 L57 47",1.2,MD);break;}
    case "halo": // a round sapphire ringed by little diamonds, wind swirls on the shoulders
      s+=gallery(10)+C(50,35,15,M,1.6);
      for(let i=0;i<12;i++){const a=i*Math.PI/6;s+=C((50+12.4*Math.cos(a)).toFixed(1),(35+12.4*Math.sin(a)).toFixed(1),2.2,"#f4f8ff",.8);}
      s+=brilliant(50,35,8.6,G);break;
    case "opal": // an oval opal flashing colour in a milgrain bezel, with two side diamonds
      s+=gallery(10)+`<ellipse cx="50" cy="36" rx="16" ry="12.4" fill="${M}" stroke="${K}" stroke-width="1.6"/>`+milgrain(50,36,14.4,11,22)+cab(50,36,12,9,"#ffffff",G,"#c9b8e8");
      for(const [x,y,c,r] of [[45,34,"#ff8ad0",2.6],[54,32,"#7fe8d8",2.2],[49,40,"#7fb4ff",2.4],[56,38.5,"#d4ad55",1.8],[43,39,"#9fffa0",1.6]])s+=`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.7}" fill="${c}" opacity=".8" stroke="none" transform="rotate(-25 ${x} ${y})"/>`;
      s+=C(31,46,2.8,"#f4f8ff",1)+C(69,46,2.8,"#f4f8ff",1);break;
    case "owl": // an owl's head on a dark band: violet eyes, ear tufts, a gold beak and feathers
      s+=glint(30,74,2.4)+glint(70,74,2)+P("M32 30 L36 16 L43 26 Q50 23 57 26 L64 16 L68 30 Q72 44 50 52 Q28 44 32 30 Z",M,` stroke-width="1.6"`);
      s+=L("M38 44 Q41 47 44 44 M44 47 Q47 50 50 47 M50 47 Q53 50 56 47 M56 44 Q59 47 62 44",1.1,ML);
      for(const x of [41.5,58.5])s+=C(x,34,7,ML,1.2)+`<circle cx="${x}" cy="34" r="5.4" fill="${rad(GL,G,GD)}" stroke="${K}" stroke-width="1.2"/>`+`<circle cx="${x}" cy="34" r="2.2" fill="${K}" stroke="none"/><circle cx="${x-1.8}" cy="32" r="1.3" fill="#fff" stroke="none"/>`;
      s+=P("M47.6 39 L52.4 39 L50 44.6 Z","#d4ad55",` stroke-width="1"`);break;
    case "iron": // a bolted iron band: hex bolts, a raised ridge, hammer dents and rust
      s+=L("M21 66 Q50 94 79 66",1.4,MD);
      for(const [x,y] of [[26,72],[37,80],[50,82.6],[63,80],[74,72]])s+=`<path d="M${x-3} ${y} L${x-1.5} ${y-2.6} L${x+1.5} ${y-2.6} L${x+3} ${y} L${x+1.5} ${y+2.6} L${x-1.5} ${y+2.6} Z" fill="${ML}" stroke="${K}" stroke-width=".9"/>`;
      s+=P("M36 44 Q50 38 64 44 L64 50 Q50 45 36 50 Z",M,` stroke-width="1.4"`)+[[42,45.6],[50,43.6],[58,45.6]].map(([x,y])=>`<path d="M${x-3} ${y} L${x-1.5} ${y-2.6} L${x+1.5} ${y-2.6} L${x+3} ${y} L${x+1.5} ${y+2.6} L${x-1.5} ${y+2.6} Z" fill="${ML}" stroke="${K}" stroke-width=".9"/>`).join("");
      s+=`<circle cx="31" cy="78" r="1.6" fill="#a0522d" stroke="none" opacity=".8"/><circle cx="71" cy="80" r="2" fill="#a0522d" stroke="none" opacity=".7"/>`;break;
    case "thorn": { // a pear-cut garnet held point up, a thorny vine wrapped round the band
      let th="";for(const [x,y,a] of [[26,73,-150],[33,79.6,-120],[45,81.4,-95],[57,82.4,-80],[67,81,-60],[75,73,-30]])th+=`<path d="M${x-1.6} ${y} L${x} ${y-5} L${x+1.6} ${y} Z" fill="#2f5a2a" stroke="${K}" stroke-width=".7" transform="rotate(${a+90} ${x} ${y})"/>`;
      s+=L("M22 66 Q28 80 40 80 Q50 79 60 82 Q72 83 78 66",2.4,"#2f5a2a")+th+gallery(8);
      s+=P("M50 18 Q61 32 59 41 Q56 49 50 49 Q44 49 41 41 Q39 32 50 18 Z",G,` stroke-width="1.6"`)+P("M50 26 Q55 34 54.4 40 Q52.6 44 50 44 Q47.4 44 45.6 40 Q45 34 50 26 Z",GL,` stroke-width=".8" opacity=".5"`)+L("M50 18 L50 26 M41 41 L45.6 40 M59 41 L54.4 40 M50 49 L50 44",.8,GD);
      s+=O("M45 33 Q46 27 49 23 Q48 29 47 34 Z","#fff",.85)+prong(50,17,0)+prong(41.5,46,45)+prong(58.5,46,-45);break;}
    case "emerald": // a step-cut emerald with cut corners, double claws, ledger-line engraving and baguettes
      s+=L("M24 70 Q50 86 76 70 M28 75 Q50 89 72 75",1,MD)+gallery(11);
      s+=P("M36 25 L64 25 L68 29 L68 43 L64 47 L36 47 L32 43 L32 29 Z",G,` stroke-width="1.6"`)+P("M40 29 L60 29 L63 32 L63 40 L60 43 L40 43 L37 40 L37 32 Z",shadeHex(G,.25),` stroke-width=".9"`)+P("M44 32.5 L56 32.5 L58 34.5 L58 37.5 L56 39.5 L44 39.5 L42 37.5 L42 34.5 Z",GL,` stroke-width=".8"`);
      s+=L("M36 25 L40 29 M64 25 L60 29 M68 43 L63 40 M32 43 L37 40",.8,GD)+O("M38 27 L45 27 L41 31 Z","#fff",.8);
      for(const [x,y] of [[33.5,26.5],[66.5,26.5],[33.5,45.5],[66.5,45.5]])s+=C(x,y,2.4,M,1);
      s+=P("M23 50 L29 48 L30 52 L24 54 Z","#e6fff0",` stroke-width=".8"`)+P("M77 50 L71 48 L70 52 L76 54 Z","#e6fff0",` stroke-width=".8"`);break;
    case "moon": // a glowing moonstone; a crescent moon and stars engraved on the band
      s+=`<path d="M30 70 a5 5 0 1 0 4 7 a4 4 0 1 1 -4 -7 Z" fill="#d4ad55" stroke="${K}" stroke-width=".8"/>`+glint(66,76,2.4)+glint(73,69,1.6)+glint(58,81,1.4)+gallery(9);
      s+=C(50,35,14.4,M,1.6)+cab(50,35,11,11,"#ffffff",G,"#8fa8d8")+O("M42 38 Q50 30 59 33 Q51 33 44 41 Z","#7fb4ff",.55)+glint(55,30,2.4);break;
    case "batwing": // a blood-red oval with dark flecks, spread bat wings and a black bezel
      for(const d of [-1,1])s+=P(`M${50+10*d} 36 Q${50+22*d} 22 ${50+36*d} 24 Q${50+31*d} 30 ${50+33*d} 36 Q${50+27*d} 33 ${50+25*d} 40 Q${50+20*d} 36 ${50+14*d} 44 Z`,"#2a2438",` stroke-width="1.4"`)+L(`M${50+13*d} 37 L${50+33*d} 26 M${50+14*d} 40 L${50+25*d} 33`,1,"#5a4a78");
      s+=gallery(8)+`<ellipse cx="50" cy="37" rx="12" ry="14.4" fill="${M}" stroke="${K}" stroke-width="1.6"/>`+cab(50,37,8.6,11,GL,G,GD)+`<circle cx="47" cy="41" r="1.2" fill="#1f3a26" stroke="none"/><circle cx="53" cy="35" r="1" fill="#1f3a26" stroke="none"/><circle cx="51" cy="44" r=".9" fill="#1f3a26" stroke="none"/>`;break;
    case "syndicate": // a heavy octagonal signet: violet inlay and a gold fedora
      s+=L("M27 52 L27 70 M73 52 L73 70",1.2,"#d4ad55")+P("M34 50 L66 50 L62 54 L38 54 Z",MD,` stroke-width="1.2"`);
      s+=P("M38 22 L62 22 L70 30 L70 44 L62 52 L38 52 L30 44 L30 30 Z",M,` stroke-width="1.6"`)+P("M40 26 L60 26 L66 32 L66 42 L60 48 L40 48 L34 42 L34 32 Z",G,` stroke-width="1.1"`)+L("M38 22 L62 22 L70 30",1.4,ML);
      s+=`<ellipse cx="50" cy="42" rx="12" ry="2.6" fill="#d4ad55" stroke="${K}" stroke-width="1"/>`+P("M42 41.5 Q42 30 46 30 Q50 33 54 30 Q58 30 58 41.5 Z","#d4ad55",` stroke-width="1"`)+P("M42.4 38 L57.6 38 L57.8 41 L42.2 41 Z",MD,` stroke="none"`);break;
    case "heart": // a faceted heart in flame-shaped gold prongs
      s+=gallery(9);for(const [x,y,a] of [[36,28,-35],[64,28,35],[50,50,180]])s+=`<path d="M${x} ${y+5} Q${x-4} ${y} ${x} ${y-6} Q${x+1} ${y-1} ${x+3} ${y-2} Q${x+4} ${y+3} ${x} ${y+5} Z" fill="#ffb21f" stroke="${K}" stroke-width="1" transform="rotate(${a} ${x} ${y})"/>`;
      s+=P("M50 50 Q34 40 35 29 Q36 21 43 21 Q48 21 50 27 Q52 21 57 21 Q64 21 65 29 Q66 40 50 50 Z",G,` stroke-width="1.6"`)+P("M50 44 Q40 37 41 30 Q42 26 45 26 Q48 26 50 31 Q52 26 55 26 Q58 26 59 30 Q60 37 50 44 Z",GL,` stroke-width=".8" opacity=".45"`)+L("M50 27 L50 50 M35 29 L41 30 M65 29 L59 30",.8,GD)+O("M39 27 Q40 23 44 23 Q41 25 41 29 Z","#fff",.85);break;
    case "frost": // a frosted band with ice shards round a hexagonal crystal that burns inside
      s+=L("M27 72 L32 70 L31 75 M70 74 L67 71 L72 70",1,"#7fb4d0")+`<path d="M47 80 L53 80 M50 77 L50 83 M47.6 77.6 L52.4 82.4 M52.4 77.6 L47.6 82.4" stroke="#fff" stroke-width="1.2"/>`;
      for(const [x,a,h] of [[36,-30,14],[64,30,14],[43,-12,10],[57,12,10]])s+=`<path d="M${x-3} 46 L${x} ${46-h} L${x+3} 46 Z" fill="#e6fbff" stroke="${K}" stroke-width="1" transform="rotate(${a} ${x} 46)"/>`;
      s+=P("M50 20 L63 27.5 L63 42.5 L50 50 L37 42.5 L37 27.5 Z",G,` stroke-width="1.6"`)+P("M50 20 L50 35 L63 27.5 M50 35 L37 27.5 M50 35 L50 50",GD,` fill="none" stroke-width=".8"`);
      s+=`<ellipse cx="50" cy="37" rx="5.4" ry="7" fill="#ff7a1f" stroke="none" opacity=".9"/><ellipse cx="50" cy="38.6" rx="2.6" ry="3.6" fill="#d4ad55" stroke="none"/>`+O("M41 30 L47 26.4 L45 32 Z","#fff",.85);break;
    default:if(it.gem)s+=gallery(9)+brilliant(50,34,11,G);
  }
  return (defs?`<defs>${defs}</defs>`:"")+`<g transform="translate(50 54) scale(1.1) translate(-50 -54)">${s}</g>`;
}
/* Headgear in avatar coordinates (head about x 116-184, crown at y 40, eyes at y 94) */
const HIDES_HAIR=new Set(["l3","h1","l1","h3","h4","h5","h10","h11","h12","h14"]);
const HEAD_CENTER={h1:[126,72,.6],l1:[150,56,.8],l3:[150,54,.52],l7:[150,30,.92],h2:[150,53,.8],h3:[150,56,.72],h4:[150,46,.64],h5:[150,56,.62],h6:[150,24,1.1],m8:[150,66,.85],
  h7:[150,24,.62],h9:[150,76,.6],h10:[174,52,.56],h11:[150,82,.5],h12:[150,82,.6],h13:[150,28,.52],h14:[150,54,.6],m13:[150,44,.72]};
/* The four oldest helms, drawn at shop scale and enlarged to fit the head (same placement as before). */
function headLegacy(id,u){
  const HA=`url(#${u}a)`,HB=`url(#${u}b)`,hg=(d,t)=>`<g transform="${t||"translate(150 86) scale(1.45) translate(-150 -84)"}" stroke-width="${t?2.3:2.1}">${d}</g>`;
  const R=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c||"#eef0f4"}" stroke="${INK}" stroke-width="1"/>`;
  if(id==="h1")return hg(`<g class="plume">`+_sh("M150 60 Q128 26 92 38 Q120 46 138 68 Z",RED)+_ov("M150 60 Q128 26 92 38 Q112 40 126 52 Z",HB)
      +_ln("M146 58 Q130 40 108 38 M140 60 Q126 46 104 44 M134 62 Q122 52 108 50",1,"#9a1422")+_ln("M150 60 Q128 30 96 38",1.2,"#ff6b7a")+`</g>`
    +_sh("M128 92 Q128 60 150 58 Q172 60 172 92 L168 120 L132 120 Z","#d5d9e2")+_ov("M128 92 Q128 60 150 58 Q138 66 138 92 L138 120 L132 120 Z",HA)
    +`<path d="M160 64 Q168 72 168 90 L168 118 L162 118 Q164 90 160 64 Z" fill="#000" opacity=".16" stroke="none"/><path d="M134 70 Q138 62 146 60" fill="none" stroke="#fff" stroke-width="2" opacity=".7" stroke-linecap="round"/>`
    +_ln("M132 92 L168 92",5)+_ln("M134 99 L148 99 M152 99 L166 99",2)+_ln("M150 62 L150 88 M150 98 L150 118",2)+_sh("M146 56 L154 56 L153 62 L147 62 Z","#d4ad55",` stroke-width="1"`)
    +[[160,106],[160,112],[140,106],[140,112],[164,106],[136,112]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6" fill="${INK}" stroke="none"/>`).join("")
    +R(133,84,1.4,"#d4ad55")+R(167,84,1.4,"#d4ad55")+R(134,116,1.4,"#d4ad55")+R(166,116,1.4,"#d4ad55")+_ln("M130 120 L170 120",2.4,"#d4ad55"));
  if(id==="l1")return _sh("M112 76 Q110 30 150 28 Q190 30 188 76 Z","#7a4a26")+_ov("M112 76 Q110 30 150 28 Q128 40 128 76 Z",HA)
    +`<path d="M172 34 Q188 46 188 76 L178 76 Q180 50 172 34 Z" fill="#000" opacity=".18" stroke="none"/><path d="M122 46 Q130 34 142 31" fill="none" stroke="#c98a5a" stroke-width="2.4" opacity=".6" stroke-linecap="round"/>`
    +_ln("M128 32 Q122 50 124 72 M172 32 Q178 50 176 72",1.4,"#5a3418")+`<path d="M150 30 L150 72 M126 40 Q124 56 126 72 M174 40 Q176 56 174 72" fill="none" stroke="#e8c89a" stroke-width="1.4" stroke-dasharray="3 3"/>`
    +_sh("M104 72 L196 72 Q198 80 192 84 L108 84 Q102 80 104 72 Z","#5a3418")+`<path d="M110 78 L190 78" fill="none" stroke="#e8c89a" stroke-width="1.2" stroke-dasharray="3 3"/>`
    +`<circle cx="150" cy="28" r="4" fill="#c98a3c" stroke="${INK}" stroke-width="1.6"/>`
    +`<path d="M170 44 Q166 52 170 54 Q174 52 170 44 Z" fill="#9fd6ff" stroke="${INK}" stroke-width="1"/><path d="M186 82 Q183 88 186 90 Q189 88 186 82 Z" fill="#9fd6ff" stroke="${INK}" stroke-width="1"/><path d="M134 54 Q131 59 134 61 Q137 59 134 54 Z" fill="#9fd6ff" stroke="${INK}" stroke-width=".9"/>`;
  if(id==="l3")return hg(_sh("M126 72 Q100 66 94 34 Q108 54 128 60 Z",BONE)+_ln("M104 50 l6 -4 M110 58 l6 -4 M117 63 l5 -4",1.5)
      +_sh("M174 72 Q200 66 206 34 Q192 54 172 60 Z",BONE)+_ln("M196 50 l-6 -4 M190 58 l-6 -4 M183 63 l-5 -4",1.5)
      +_sh("M122 72 L128 58 L132 60 L127 74 Z","#7a4a26",` stroke-width="1.2"`)+_sh("M178 72 L172 58 L168 60 L173 74 Z","#7a4a26",` stroke-width="1.2"`)
      +_ln("M197 44 Q202 48 201 52",1,"#c9b48a")+_sh("M196 52 L207 51 L208 60 L197 61 Z","#f4f2f8",` stroke-width="1"`)+`<circle cx="199" cy="55" r="1" fill="${INK}" stroke="none"/>`+_ln("M201.4 54.4 L206 54 M201.4 57.4 L205.4 57",.8)
      +_sh("M124 86 Q124 50 150 48 Q176 50 176 86 Z","#d5d9e2")+_ov("M124 86 Q124 50 150 48 Q136 56 136 86 Z",HA)
      +`<path d="M162 52 Q174 58 176 80 L168 80 Q168 62 162 52 Z" fill="#000" opacity=".16" stroke="none"/><path d="M130 66 Q134 56 142 52" fill="none" stroke="#fff" stroke-width="2" opacity=".7" stroke-linecap="round"/>`
      +_ln("M150 49 L150 80",2.4)+_ln("M128 66 Q150 58 172 66",1.4,"#8a90a0")
      +_sh("M121 80 L179 80 L179 89 L121 89 Z","#d5d9e2")+[130,140,160,170].map(x=>`<circle cx="${x}" cy="84.5" r="1.8" fill="#eef0f4" stroke="${INK}" stroke-width="1"/>`).join(""))
    +_sh("M146 84 L154 84 L153 112 L147 112 Z","#d5d9e2")+_ln("M150 88 L150 108",1.2,"#8a90a0");
  if(id==="l7")return hg(_sh("M126 76 Q150 66 174 76 L173 62 Q150 54 127 62 Z","#a01828",` stroke-width="1.2"`)+_ln("M134 62 Q138 70 136 74 M150 58 L150 72 M166 62 Q162 70 164 74",.8,"#6a0e18")
      +_sh("M127 74 L127 50 L136 62 L143 42 L150 58 L157 42 L164 62 L173 50 L173 74 Z","#d4ad55")+_ov("M127 74 L127 50 L136 62 L140 52 L138 74 Z",HB)
      +`<path d="M165 56 L173 52 L173 74 L166 74 Z" fill="#000" opacity=".14" stroke="none"/>`+_ln("M129 56 L134 62 M145 47 L148 54",1,"#fff6c8")
      +_ln("M127 68 L173 68",2)+_ln("M127 74.6 L173 74.6",1.2,"#c99a1a")
      +[[127,49],[143,41],[157,41],[173,49]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#f4f2f8" stroke="${INK}" stroke-width="1"/>`).join("")+`<path d="M150 50 l2.6 5 -2.6 5 -2.6 -5 Z" fill="#8fb8c8" stroke="${INK}" stroke-width="1"/>`
      +[[137,"#e8283c"],[150,"#2f78d0"],[163,"#e8283c"]].map(([x,c])=>`<circle cx="${x}" cy="71" r="3.4" fill="${c}"/><circle cx="${x-1}" cy="70" r="1" fill="#fff" stroke="none"/>`).join(""),
      'translate(150 40) scale(1.3) translate(-150 -66)');
  return "";
}
/* Extra detail laid over each headArt drawing (same coordinates), so silhouettes and fit stay exactly as they were. */
function headDetail(id,u){
  const R=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c||"#eef0f4"}" stroke="${INK}" stroke-width="1.2"/>`;
  const SH=(d,o)=>`<path d="${d}" fill="#000" opacity="${o||.16}" stroke="none"/>`,HI=(d,w,o)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w||2.4}" opacity="${o||.6}" stroke-linecap="round"/>`;
  const gl=(x,y,r)=>`<path d="M${x} ${y-r} L${x+r*.3} ${y-r*.3} L${x+r} ${y} L${x+r*.3} ${y+r*.3} L${x} ${y+r} L${x-r*.3} ${y+r*.3} L${x-r} ${y} L${x-r*.3} ${y-r*.3} Z" fill="#fff" stroke="none"/>`;
  switch(id){
    case "h2":return _ln("M130 54 L130 62 M150 52 L150 62 M170 54 L170 62",1,"#e0cf90")+_ln("M120 46 L124 50 L128 46 M172 46 L176 50 L180 46",1.2,"#ff8a1f")+`<ellipse cx="160" cy="58" rx="5" ry="3" fill="#e0b060" opacity=".45" stroke="none"/>`+_sh("M176 60 L186 58 L186 66 L176 68 Z","#e8f0ff",` stroke-width="1" opacity=".85"`)+SH("M172 54 L182 42 L182 70 L172 70 Z",.12);
    case "h3":return SH("M168 32 Q186 40 186 74 L174 74 Q176 46 168 32 Z",.16)+HI("M122 56 Q126 40 140 32",3,.55)+_ln("M138 31 Q136 50 137 70 M162 31 Q164 50 163 70",1.6,"#d99a00")
      +_sh("M120 58 L134 58 L134 64 L120 64 Z","#2a2733",` stroke-width="1"`)+_ln("M122 64 L125 58 M127 64 L130 58 M132 64 L134 60",1.6,"#d4ad55")+R(112,76,2.2,"#c9cdd6")+R(188,76,2.2,"#c9cdd6")+_ln("M150 30 L150 70",1.2,"#fff3b0");
    case "h4":return _sh("M144 64 L156 64 L157 74 L143 74 Z","#d4ad55",` stroke-width="1.6"`)+_sh("M147 67 L153 67 L153.4 71 L146.6 71 Z","#3b2a8a",` stroke="none"`)
      +_sh("M124 50 L134 48 L135 57 L125 59 Z","#5b45c0",` stroke-width="1.2"`)+`<path d="M125.4 51 L133.4 49.4 L134.2 56 L126.2 57.6 Z" fill="none" stroke="#d4ad55" stroke-width=".9" stroke-dasharray="2 1.6"/>`
      +gl(176,62,2.6)+gl(156,18,2.2)+gl(132,36,1.8)+gl(170,32,1.6)+`<path d="M204 14 q4 -4 0 -8 q-4 -4 0 -8" fill="none" stroke="#c9b8ff" stroke-width="1.4"/>`;
    case "h5":case "h15":return SH("M164 36 Q184 44 184 70 L174 70 Q176 48 164 36 Z",.16)+HI("M124 60 Q128 44 140 36",3,.5)+_ln("M150 33 L150 70",2.2)+_ln("M120 52 Q150 44 180 52",1.4,"#a86a24")
      +_sh("M116 54 L126 50 L128 60 L118 62 Z","#7a4a26",` stroke-width="1.2"`)+_sh("M184 54 L174 50 L172 60 L182 62 Z","#7a4a26",` stroke-width="1.2"`)
      +[[118,57],[182,57]].map(([x,y])=>R(x+(x<150?4:-4),y-1,1.6,"#e3e6ee")).join("")+[131,169].map(x=>R(x,75,1.8,"#e3e6ee")).join("")+R(150,90,1.6,"#e3e6ee")+R(150,100,1.6,"#e3e6ee");
    case "h6":return `<ellipse cx="150" cy="24" rx="32" ry="9" fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"/>`+gl(118,14,3.4)+gl(186,30,2.8)+gl(150,8,2.4)+`<g class="mf-frost" fill="#fff6c8" stroke="none">${_st(104,30,3,0)+_st(196,12,3,.8)}</g>`;
    case "h7":return HI("M147 -8 L136 40",2.6,.45)+SH("M156 -12 L178 56 Q172 60 164 61 Z",.14)+_ln("M134 30 L166 30",1,"#c9cdd6")+_ln("M142 6 L158 6",1,"#c9cdd6")+`<ellipse cx="140" cy="50" rx="3" ry="1.6" fill="#8a3a0a" opacity=".5" stroke="none"/>`;
    case "h9":return `<ellipse cx="112" cy="94" rx="7.4" ry="13" fill="#4a4656" stroke="${INK}" stroke-width="1.6"/><ellipse cx="188" cy="94" rx="7.4" ry="13" fill="#4a4656" stroke="${INK}" stroke-width="1.6"/>`
      +_ln("M120 46 L124 42 M180 46 L176 42",2,"#7d8597")+_ln("M128 38 Q150 28 172 38",1.2,"#5a5670")+`<circle cx="140" cy="126" r="6.6" fill="#3a3646" stroke="${INK}" stroke-width="1.6"/>`+_ln("M136 123 L144 129 M136 129 L144 123",.8,"#5a5670")
      +R(194,104,2,"#e8283c")+`<g fill="#d4ad55" stroke="${INK}" stroke-width="1"><path d="M206 66 L206 54 L214 52 L214 63"  fill="none" stroke="${INK}" stroke-width="1.6"/><ellipse cx="204" cy="66" rx="3" ry="2.2"/><ellipse cx="212" cy="64" rx="3" ry="2.2"/></g>`;
    case "h10":return HI("M122 60 L124 34",2.6,.5)+SH("M170 30 L184 30 L188 70 Q180 72 174 72 Z",.16)+_ln("M120 40 Q150 44 180 40",1,"#7d8597")+R(192,46,2,"#9aa0ad")+R(198,44,2,"#9aa0ad")+`<circle cx="236" cy="35" r="3" fill="none" stroke="#5a5670" stroke-width="1.6"/>`+`<path d="M156 18 q-4 -6 0 -10 M164 20 q-4 -6 0 -10" fill="none" stroke="#e6e9ef" stroke-width="2" opacity=".7" stroke-linecap="round"/>`;
    case "h11":return _ln("M108 120 Q110 80 120 60 M192 120 Q190 80 180 60 M130 30 Q126 24 132 20 M150 18 Q160 30 160 44",1.4,"#1f3a1c")+`<path d="M104 138 Q100 90 118 50 Q134 26 150 20" fill="none" stroke="#c9b48a" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M196 138 Q200 90 182 50 Q166 26 150 20" fill="none" stroke="#c9b48a" stroke-width="1.4" stroke-dasharray="3 3"/>`
      +`<path d="M98 140 q8 -10 14 0 q-6 8 -14 0 Z" fill="#7fbf4a" stroke="${INK}" stroke-width="1.2"/><path d="M98 140 L112 140" stroke="#3a5a1a" stroke-width="1"/>`+R(104,146,2.4,"#c9a46a");
    case "h12":return SH("M168 32 Q188 40 188 128 Q178 132 172 132 L172 52 Q170 38 168 32 Z",.16)+HI("M118 60 Q120 40 134 32",3,.55)+_sh("M146 30 L154 30 L154 86 L146 86 Z","#c9a046",` stroke-width="1.4"`)+_sh("M112 76 L188 76 L188 82 L112 82 Z","#c9a046",` stroke-width="1.4"`)
      +[118,130,170,182].map(x=>R(x,79,1.6,"#ffe58a")).join("")+R(150,40,1.6,"#ffe58a")+R(150,62,1.6,"#ffe58a")+_ln("M118 91 L182 91",1,"#5a5670")+_sh("M128 46 Q132 50 128 54",`none`,` stroke="${INK}" stroke-width="1.2"`);
    case "h13":return [[112,30],[188,30],[100,38],[200,38],[104,10],[196,10]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4" fill="#e8283c" stroke="${INK}" stroke-width="1"/>`).join("")
      +[[138,56],[162,56]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#5a9a3a" stroke="${INK}" stroke-width="1" transform="rotate(25 ${x} ${y})"/>`).join("")
      +`<path d="M176 64 Q176 56 182 56 Q188 56 188 64 Z" fill="#e8283c" stroke="${INK}" stroke-width="1.2"/><path d="M180 64 L180 70 L184 70 L184 64" fill="#f4f2f8" stroke="${INK}" stroke-width="1"/><circle cx="180" cy="59" r="1" fill="#fff" stroke="none"/><circle cx="185" cy="60" r=".8" fill="#fff" stroke="none"/>`;
    case "h14":return SH("M168 30 Q190 38 190 84 L178 84 Q180 46 168 30 Z",.14)+_ln("M108 24 L112 30 M104 32 L110 36 M192 24 L188 30 M196 32 L190 36",1.6,"#5a4a78")+_ln("M126 34 L132 42 L128 48 M174 38 L170 46",1.4)
      +`<ellipse class="mf-glow" cx="135" cy="57" rx="6" ry="6" fill="${RED}" opacity=".5" stroke="none"/><ellipse class="mf-glow" cx="165" cy="57" rx="6" ry="6" fill="${RED}" opacity=".5" stroke="none"/>`+HI("M118 60 Q120 40 134 32",2.6,.5);
    case "m13":return [130,150,170].map(x=>`<path d="M${x-1.4} 70 L${x} 68.6 L${x} 72 Z" fill="#fff" stroke="none"/>`).join("")+[[134,30],[150,20],[166,30]].map(([x,y])=>R(x,y,2.4,"#d4ad55")).join("")
      +`<path d="M112 84 q6 -8 14 -2 q6 -8 14 0 q6 -6 12 0 q8 -8 16 0 q6 -6 12 0 q6 -4 8 4" fill="#c9d4ff" stroke="${INK}" stroke-width="1.4" opacity=".9"/>`+_ln("M118 58 L182 58",1,"#7a8aff");
    case "m8":return _ln("M122 70 Q128 64 134 68 Q138 72 142 66 M178 70 Q172 64 166 68 Q162 72 158 66",1.2,"#a07a10")+R(126,70,2.2,"#ff5fd0")+R(174,70,2.2,"#ff5fd0")+`<path d="M148 58 L150 60 L152 58" fill="none" stroke="#fff" stroke-width="1.2"/>`;
  }
  return "";
}
function headArt(id,u){
  if(id==="h1"||id==="l1"||id==="l3"||id==="l7")return headLegacy(id,u);
  const HA=`url(#${u}a)`;let s="";
  if(id==="h2")s+=_sh("M118 70 L118 42 L130 54 L140 34 L150 52 L160 34 L170 54 L182 42 L182 70 Z","#fff3c4")+_ln("M118 62 L182 62",2)+`<circle cx="130" cy="66" r="3" fill="${RED}"/><circle cx="150" cy="66" r="3" fill="#2f78d0"/><circle cx="170" cy="66" r="3" fill="#3fae5a"/>`+_ln("M126 48 l4 6 M156 44 l3 7",1.4,"#ff8a1f");
  if(id==="h3")s+=_sh("M114 74 Q114 30 150 28 Q186 30 186 74 Z","#ffc21f")+_ov("M114 74 Q114 30 150 28 Q130 38 128 74 Z",HA)+_sh("M104 70 L196 70 Q198 80 192 82 L108 82 Q102 80 104 70 Z","#ffb000")+_ln("M150 30 L150 70",3)+_sh("M158 44 L172 44 L172 56 L158 56 Z","#fff")+_ln("M161 50 L169 50",1.6,RED);
  if(id==="h4"){ // a classic wizard's hat: concave cone that still covers the crown of the head, wide thin brim, floppy tip
    s+=_sh("M112 78 Q118 36 142 12 Q150 2 162 2 Q180 4 200 22 Q184 17 172 19 Q178 40 188 78 Z","#4b35a8")
      +`<path d="M168 20 Q178 40 188 78 L176 78 Q172 44 160 22 Z" fill="#000" opacity=".2" stroke="none"/><path d="M120 66 Q124 40 140 20" fill="none" stroke="#fff" stroke-width="3" opacity=".22" stroke-linecap="round"/>`
      +_sh("M84 80 Q150 62 216 80 Q150 98 84 80 Z","#3b2a8a")+`<path d="M92 80 Q150 92 208 80" fill="none" stroke="#2a1d66" stroke-width="2"/><path d="M98 77 Q150 66 202 77" fill="none" stroke="#6b55d0" stroke-width="1.6" opacity=".7"/>`
      +_sh("M113 72 Q150 62 187 72 L188 79 Q150 69 112 79 Z","#d4ad55")
      +`<circle cx="201" cy="23" r="4.5" fill="#d4ad55" stroke="${INK}" stroke-width="2"/>`
      +`<path d="M146 34 l2 5 5 .6 -4 3.4 1.2 5 -4.2 -2.6 -4.2 2.6 1.2 -5 -4 -3.4 5 -.6 Z" fill="#d4ad55" stroke="${INK}" stroke-width="1"/><path d="M164 46 a6 6 0 1 0 6 8 a4.5 4.5 0 1 1 -6 -8 Z" fill="#d4ad55" stroke="${INK}" stroke-width="1"/>`;}
  if(id==="h5")s+=_sh("M122 62 Q94 54 90 18 Q104 44 124 50 Z",BONE)+_sh("M178 62 Q206 54 210 18 Q196 44 176 50 Z",BONE)+_ln("M100 36 l7 -4 M106 46 l7 -4 M200 36 l-7 -4 M194 46 l-7 -4",1.6)
    +_sh("M116 76 Q116 34 150 32 Q184 34 184 76 Z","#c98a3c")+_ov("M116 76 Q116 34 150 32 Q132 42 130 76 Z",HA)+_sh("M110 70 L190 70 L190 80 L110 80 Z","#a86a24")+_sh("M146 76 L154 76 L153 106 L147 106 Z","#c98a3c")+[124,138,162,176].map(x=>`<circle cx="${x}" cy="75" r="2" fill="${INK}" stroke="none"/>`).join("");
  if(id==="h6")s+=`<ellipse class="mf-glow" cx="150" cy="24" rx="36" ry="11" fill="none" stroke="#fff6c8" stroke-width="12" opacity=".6"/>`+`<ellipse cx="150" cy="24" rx="32" ry="9" fill="none" stroke="${INK}" stroke-width="9"/><ellipse cx="150" cy="24" rx="32" ry="9" fill="none" stroke="#d4ad55" stroke-width="4.5"/>`;
  if(id==="h7")s+=_sh("M106 64 Q150 78 194 64 L190 54 Q150 66 110 54 Z","#e8661a")+_sh("M120 58 L144 -14 Q150 -18 156 -14 L180 58 Q150 66 120 58 Z","#ff7a1f")+_ov("M120 58 L144 -14 Q147 -16 150 -16 L138 60 Z",HA)
    +_sh("M131 26 L169 26 L174 40 Q150 46 126 40 Z","#f4f2f8")+_sh("M140 2 L160 2 L163 12 Q150 15 137 12 Z","#f4f2f8");
  if(id==="h9")s+=_ln("M114 92 Q110 34 150 32 Q190 34 186 92",9)+_ln("M114 92 Q110 34 150 32 Q190 34 186 92",4.5,"#2a2733")
    +_sh("M102 80 Q102 76 106 76 L118 76 Q122 76 122 80 L122 108 Q122 112 118 112 L106 112 Q102 112 102 108 Z","#2a2733")+_sh("M178 80 Q178 76 182 76 L194 76 Q198 76 198 80 L198 108 Q198 112 194 112 L182 112 Q178 112 178 108 Z","#2a2733")
    +_ln("M112 110 Q116 128 136 126",4,"#2a2733")+`<ellipse cx="140" cy="126" rx="5.4" ry="4.4" fill="#2a2733"/><circle cx="112" cy="90" r="2.4" fill="#9cc27a" stroke="none"/>`;
  if(id==="h10")s+=_sh("M186 42 L238 30 Q245 30 245 37 L243 42 L188 54 Z","#2a2733")+`<circle cx="232" cy="36" r="2.4" fill="${PAPER}" stroke="none"/>`+_sh("M112 70 L116 30 Q150 24 184 30 L188 70 Q150 78 112 70 Z","#b9bec9")+_ov("M112 70 L116 30 Q126 28 132 28 L126 74 Z",HA)
    +_ln("M114 50 Q150 56 186 50",2)+_sh("M106 66 Q150 80 194 66 L194 73 Q150 87 106 73 Z","#9aa0ad")+`<ellipse cx="166" cy="40" rx="8" ry="3" fill="#fff" opacity=".55" stroke="none"/>`;
  if(id==="h11")s+=_sh("M98 150 Q90 40 150 16 Q210 40 202 150 Q190 132 186 96 Q184 50 150 46 Q116 50 114 96 Q110 132 98 150 Z","#2f4a2a")+_ov("M98 150 Q90 40 150 16 Q120 40 116 96 Q112 132 98 150 Z",HA)
    +_ln("M150 18 Q140 36 150 46",2)+_ln("M116 96 Q118 54 150 50 Q182 54 184 96",5,"rgba(0,0,0,.35)");
  if(id==="h12")s+=_sh("M112 128 L112 52 Q112 30 150 28 Q188 30 188 52 L188 128 Q150 140 112 128 Z","#9aa0ad")+_ov("M112 128 L112 52 Q112 30 150 28 Q128 34 126 56 L126 134 Z",HA)
    +_sh("M116 86 L184 86 L184 97 L116 97 Z",INK)+_sh("M146 97 L154 97 L154 128 L146 128 Z","#7d8597")+_ln("M150 30 L150 86",3)+[[164,108],[172,108],[164,116],[172,116],[128,108],[136,108],[128,116],[136,116]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.8" fill="${INK}" stroke="none"/>`).join("");
  if(id==="h13")s+=_ln("M130 58 Q118 30 98 14 M120 38 Q104 34 94 38 M110 26 Q112 8 104 -4 M170 58 Q182 30 202 14 M180 38 Q196 34 206 38 M190 26 Q188 8 196 -4",10)+_ln("M130 58 Q118 30 98 14 M120 38 Q104 34 94 38 M110 26 Q112 8 104 -4 M170 58 Q182 30 202 14 M180 38 Q196 34 206 38 M190 26 Q188 8 196 -4",5,"#e8d8b0")
    +_ln("M114 66 Q150 54 186 66",8)+_ln("M114 66 Q150 54 186 66",3.6,"#5a7a2a")+[[126,60],[150,56],[174,60]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="6" ry="3.6" fill="#7fbf4a" transform="rotate(-20 ${x} ${y})"/>`).join("");
  if(id==="h14")s+=_sh("M118 52 Q94 40 96 12 Q108 34 124 42 Z","#3a3150")+_sh("M182 52 Q206 40 204 12 Q192 34 176 42 Z","#3a3150")+_sh("M110 84 Q108 28 150 24 Q192 28 190 84 Z",BONE)+_ov("M110 84 Q108 28 150 24 Q128 32 126 84 Z",HA)
    +`<ellipse cx="134" cy="56" rx="9" ry="10" fill="${INK}"/><ellipse cx="166" cy="56" rx="9" ry="10" fill="${INK}"/><circle cx="135" cy="57" r="2.6" fill="${RED}" stroke="none"/><circle cx="165" cy="57" r="2.6" fill="${RED}" stroke="none"/>`+_sh("M150 64 L145 74 L155 74 Z",INK)
    +[118,126,134,142,150,158,166,174].map(x=>_sh(`M${x} 80 L${x+8} 80 L${x+7} 90 L${x+1} 90 Z`,BONE,' stroke-width="1.6"')).join("")+_ln("M172 34 L166 44 L170 48",1.6);
  if(id==="m13")s+=`<ellipse class="mf-glow" cx="150" cy="54" rx="44" ry="26" fill="#7fb4ff" opacity=".45" stroke="none"/>`+_sh("M114 78 L114 46 L126 58 L134 30 L144 54 L150 20 L156 54 L166 30 L174 58 L186 46 L186 78 Z","#4a5ad8")+_ln("M114 68 L186 68",2.4)+_ln("M112 78 L188 78",4,"#d4ad55")
    +[130,150,170].map(x=>`<circle cx="${x}" cy="72" r="3.4" fill="#8fb8c8"/>`).join("")
    +`<g class="bz"><polyline points="150,18 142,4 152,0 144,-14" fill="none" stroke="#f4fbff" stroke-width="3"/></g><g class="bz" style="animation-delay:-.6s"><polyline points="126,30 114,22 122,16 108,8" fill="none" stroke="#f4fbff" stroke-width="3"/></g><g class="bz" style="animation-delay:-1.1s"><polyline points="174,30 186,22 178,16 192,8" fill="none" stroke="#f4fbff" stroke-width="3"/></g>`;
  if(id==="m8")s+=_ln("M116 72 Q150 58 184 72",8)+_ln("M116 72 Q150 58 184 72",4,"#d4ad55")+`<circle class="mf-glow" cx="150" cy="63" r="10" fill="#8fb8c8" opacity=".6"/><path d="M150 54 L157 63 L150 72 L143 63 Z" fill="#8fb8c8" stroke="${INK}" stroke-width="2"/>`+`<g class="mf-frost" fill="#e6fbff" stroke="${INK}" stroke-width="1">${_st(120,52,5,0)+_st(182,50,4,.6)+_st(108,84,4,1.2)+_st(192,86,5,.9)}</g>`;
  s+=headDetail(id,u);
  return s;
}
/* Capes: drawn inside the cape group (local coordinates: top 110-190 at y 130, hem 74-226 at y 376).
   On the avatar only the sides and hem show past the body, so those get the most detail; the icon shows it all. */
const CAPE_STYLE={c1:"crimson",l2:"midnight",l6:"royal",c2:"towel",c3:"picnic",c4:"velvet",c5:"phoenix",m9:"starfield",c6:"tarp",c7:"picnic",c8:"shower",c9:"shroud",c10:"velvet",c11:"batwing",c12:"banner",m14:"embers",c13:"picnic",c14:"velvet",c15:"phoenix",k9:"velvet",q2:"picnic"};
const CAPE_MAIN={crimson:RED,midnight:"#1d1a2e",royal:RED,towel:"#7fc8f0",picnic:"#e8283c",velvet:"#5b1f7a",phoenix:"#ff7a1f",starfield:"#141838",tarp:"#2f78d0",shower:"#c6ecff",shroud:"#cfc6b0",batwing:"#1d1a2e",banner:"#2c3f7a",embers:"#3a1a10"};
function capeArt(style,cloth,shade,u){
  const clip=`<defs><clipPath id="${u}cl"><path d="M110 130 Q90 260 74 376 L226 376 Q210 260 190 130 Z"/></clipPath></defs>`,IN=x=>`${clip}<g clip-path="url(#${u}cl)">${x}</g>`;
  const folds=(c,o)=>`<path d="M126 136 Q114 260 104 376 M174 136 Q186 260 196 376 M150 134 L150 376 M92 300 Q90 340 86 376 M208 300 Q210 340 214 376" fill="none" stroke="${c||"#000"}" stroke-width="5" opacity="${o||.16}"/>`;
  const edges=(c,w)=>_ln("M112 134 Q93 260 78 372 M188 134 Q207 260 222 372",w||5,c);
  const ST=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w||2}" stroke-dasharray="6 5"/>`;
  const st5=(x,y,r,c)=>`<path d="M${x} ${y-r} l${r*.3} ${r*.68} ${r*.72} .08 -${r*.55} ${r*.48} .17 ${r*.72} -${r*.64} -${r*.38} -${r*.64} ${r*.38} .17 -${r*.72} -${r*.55} -${r*.48} ${r*.72} -.08 Z" fill="${c}" stroke="none"/>`;
  if(style==="crimson")return cloth(RED)+shade()+IN(folds()+edges("#d4ad55",4)+_ln("M76 366 L224 366",4,"#d4ad55"))+`<path d="M142 136 L158 136 L158 156 L142 156 Z" fill="#f4f2f8" stroke="${INK}" stroke-width="2"/><circle cx="150" cy="146" r="4.6" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="M146 150 L154 142" stroke="${INK}" stroke-width="1.6"/>`;
  if(style==="midnight")return cloth("#1d1a2e")+IN(folds("#000",.3)+edges("#5a3a8a",9)+edges("#9a96c0",2.4)+_ln("M98 230 Q92 300 86 368 M202 230 Q208 300 214 368",2,"#6b6690")
      +`<path d="M198 320 L214 320 L214 352 L198 352 Z" fill="none" stroke="#c9c6e0" stroke-width="2.4"/><path d="M204 338 L212 338 M208 334 L212 338 L208 342" fill="none" stroke="#c9c6e0" stroke-width="2"/><path d="M96 330 a8 8 0 1 0 7 11 a6 6 0 1 1 -7 -11 Z" fill="#c9c6e0" stroke="none"/>`);
  if(style==="royal"){let sp="";for(let x=82;x<222;x+=16)sp+=`<path d="M${x} 360 l3 8 3 -8 Z" fill="${INK}" stroke="none"/>`;let cr="";[[104,300],[196,300],[120,230],[180,230],[150,270],[92,350],[208,350]].forEach(([x,y])=>cr+=`<path d="M${x-7} ${y+4} L${x-7} ${y-4} L${x-3.4} ${y} L${x} ${y-6} L${x+3.4} ${y} L${x+7} ${y-4} L${x+7} ${y+4} Z" fill="#d4ad55" stroke="none"/>`);
    return cloth(RED)+shade()+IN(folds()+cr+edges("#d4ad55",4)+`<path d="M70 352 L230 352 L230 380 L70 380 Z" fill="${BONE}" stroke="${INK}" stroke-width="3"/>`+sp+_ln("M70 352 L230 352",2,"#d4ad55"));}
  if(style==="towel"){let tx="";for(let y=140;y<372;y+=14)for(let x=(y%28?82:89);x<220;x+=14)tx+=`<circle cx="${x}" cy="${y}" r="1.6" fill="#fff" opacity=".35" stroke="none"/>`;
    let fr="";for(let x=80;x<222;x+=8)fr+=`<path d="M${x} 376 L${x} 388" stroke="#fff" stroke-width="3"/>`;
    return cloth("#7fc8f0")+shade()+IN(tx+folds("#1a6aa0",.2)+_ln("M60 300 L240 300 M60 318 L240 318",6,"#ffffff")+_ln("M60 150 L240 150",4,"#ffffff")+_ln("M60 290 L240 290 M60 328 L240 328",1.6,"#4fa8d8"))+fr
      +[[96,382],[150,386],[206,382]].map(([x,y])=>`<path d="M${x} ${y} Q${x-5} ${y+10} ${x} ${y+12} Q${x+5} ${y+10} ${x} ${y} Z" fill="#9fd6ff" stroke="${INK}" stroke-width="1.6"/>`).join("")+`<path d="M144 134 L156 134 L156 148 L144 148 Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;}
  if(style==="picnic"){let g="";for(let x=80;x<=220;x+=20)g+=`<rect x="${x}" y="130" width="10" height="250" fill="#fff" opacity=".55" stroke="none"/>`;for(let y=140;y<=370;y+=20)g+=`<rect x="70" y="${y}" width="160" height="10" fill="#fff" opacity=".55" stroke="none"/>`;
    const ant=(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})"><ellipse cx="-5" cy="0" rx="3" ry="2.4" fill="${INK}"/><ellipse cx="1" cy="0" rx="2.4" ry="2" fill="${INK}"/><ellipse cx="6" cy="0" rx="3.4" ry="2.8" fill="${INK}"/><path d="M-2 0 L-4 -5 M-2 0 L-4 5 M2 0 L2 -6 M2 0 L2 6 M4 0 L6 -5 M4 0 L6 5 M-8 0 L-11 -3 M-8 0 L-11 3" stroke="${INK}" stroke-width="1.2"/></g>`;
    let sc="";for(let x=74;x<226;x+=12)sc+=`<path d="M${x} 374 Q${x+6} 384 ${x+12} 374" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    return cloth("#e8283c")+IN(g+folds("#000",.14))+shade()+sc+`<circle cx="198" cy="268" r="3" fill="#e0b060" stroke="${INK}" stroke-width="1.4"/><circle cx="96" cy="300" r="2.4" fill="#e0b060" stroke="${INK}" stroke-width="1.2"/>`;}
  if(style==="velvet"){let sc="";for(let x=86;x<214;x+=22)sc+=`<path d="M${x} 352 q6 -10 12 0 q-6 8 -12 0 M${x+12} 352 q5 6 10 0" fill="none" stroke="#d4ad55" stroke-width="2.4"/>`;
    const tassel=x=>`<path d="M${x} 372 L${x} 382" stroke="#d4ad55" stroke-width="3"/><path d="M${x-5} 382 L${x+5} 382 L${x+6} 398 L${x-6} 398 Z" fill="#d4ad55" stroke="${INK}" stroke-width="2"/><path d="M${x-3} 386 L${x-3} 396 M${x} 386 L${x} 396 M${x+3} 386 L${x+3} 396" stroke="#c99a1a" stroke-width="1.2"/>`;
    return cloth("#5b1f7a")+shade()+IN(folds("#000",.26)+`<path d="M120 140 Q110 260 100 376 M180 140 Q190 260 200 376" fill="none" stroke="#fff" stroke-width="4" opacity=".1"/>`+sc+_ln("M76 364 L224 364",3,"#d4ad55"))+_ln("M114 140 Q96 260 82 368 M186 140 Q204 260 218 368",3.4,"#d4ad55")+tassel(80)+tassel(220);}
  if(style==="phoenix"){let f="",fe="";for(let x=78;x<226;x+=16)f+=`<path d="M${x} 362 Q${x+8} 384 ${x+16} 362" fill="#d4ad55" stroke="${INK}" stroke-width="2.4"/>`;
    const C=["#ffb21f","#ff7a1f","#e8483c"];for(let r=0;r<9;r++){const y=140+r*26;for(let x=(r%2?72:84);x<232;x+=24)fe+=`<path d="M${x} ${y} Q${x-12} ${y+20} ${x} ${y+34} Q${x+12} ${y+20} ${x} ${y} Z" fill="${C[(r+x/24|0)%3]}" stroke="${INK}" stroke-width="1.6"/><path d="M${x} ${y+4} L${x} ${y+30}" stroke="#7a2a0a" stroke-width="1.4"/>`;}
    return cloth("#ff7a1f")+shade()+IN(fe+f+_ln("M110 200 Q130 260 116 330 M150 190 Q160 260 150 340 M190 200 Q172 260 184 330",2,"#d4ad55"));}
  if(style==="starfield"){let d="";[[120,170],[176,190],[140,240],[196,280],[110,300],[160,330],[130,200],[184,236],[100,250],[150,280],[90,350],[210,340],[204,170]].forEach(([x,y],i)=>d+=i<6?_st(x,y,6,(i*.37).toFixed(2)):`<circle cx="${x}" cy="${y}" r="2" fill="#fff" stroke="none"/>`);
    const neb=`<ellipse cx="116" cy="260" rx="40" ry="24" fill="#b04ad0" opacity=".28" stroke="none"/><ellipse cx="190" cy="320" rx="36" ry="22" fill="#3f8aff" opacity=".28" stroke="none"/><ellipse cx="160" cy="190" rx="30" ry="16" fill="#ff5fa8" opacity=".2" stroke="none"/>`;
    const gal=`<g transform="translate(196 214)"><ellipse rx="12" ry="5" fill="#c9b8ff" opacity=".5" stroke="none"/><path d="M-12 0 Q-6 -8 0 -2 Q6 4 12 -2 M-10 4 Q0 10 10 2" fill="none" stroke="#fff6c8" stroke-width="1.6"/><circle r="2.4" fill="#fff" stroke="none"/></g>`;
    return cloth("#141838")+shade()+IN(neb+gal+`<path d="M120 170 L130 200 L140 240 L110 300 M176 190 L184 236 L196 280" fill="none" stroke="#9fb4ff" stroke-width="1.4" stroke-dasharray="4 4"/>`+`<g class="mf-frost" fill="#fff6c8" stroke="none">${d}</g>`+edges("#d4ad55",3));}
  if(style==="tarp"){let gr="";for(const [x,y] of [[96,220],[86,290],[78,350],[204,220],[214,290],[222,350]])gr+=`<circle cx="${x}" cy="${y}" r="5" fill="#c9cdd6" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2" fill="#1f5aa8" stroke="none"/>`;
    return cloth("#2f78d0")+shade()+IN(folds("#0f3a7a",.3)+_ln("M110 200 L130 230 L118 270 M180 190 L170 240 L190 290 M140 300 L160 330 M100 320 L120 340 M196 330 L210 350",2.4,"#1f5aa8")
      +`<path d="M184 296 L216 288 L220 300 L188 308 Z M196 280 L204 312" fill="#c9cdd6" stroke="${INK}" stroke-width="2"/>`)+gr+`<circle cx="118" cy="142" r="5" fill="#c9cdd6"/><circle cx="182" cy="142" r="5" fill="#c9cdd6"/>`;}
  if(style==="shower"){let b="";[[116,190,9],[170,214,7],[134,262,11],[188,300,8],[110,320,6],[160,344,9],[96,250,5],[206,250,6],[214,336,4]].forEach(([x,y,r])=>b+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".35" stroke="#5fa8d0" stroke-width="2"/><circle cx="${x-r*.35}" cy="${y-r*.35}" r="${(r*.25).toFixed(1)}" fill="#fff" stroke="none"/>`);
    let pl="";for(let x=90;x<220;x+=18)pl+=`<path d="M${x+20} 136 Q${x+6} 260 ${x} 376" fill="none" stroke="#8fcbe8" stroke-width="2.4"/>`;
    return cloth("#c6ecff")+shade()+IN(pl+b+`<g transform="translate(150 290)"><ellipse cx="0" cy="6" rx="16" ry="11" fill="#d4ad55" stroke="${INK}" stroke-width="2.4"/><circle cx="9" cy="-8" r="8" fill="#d4ad55" stroke="${INK}" stroke-width="2.4"/><path d="M16 -8 L24 -5 L16 -3 Z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.6"/><circle cx="10" cy="-10" r="1.6" fill="${INK}"/></g>`)
      +[104,124,144,164,184].map(x=>`<circle cx="${x+6}" cy="134" r="5" fill="none" stroke="#c9cdd6" stroke-width="3"/>`).join("");}
  if(style==="shroud"){let h="";[[118,200,7,10],[170,232,9,6],[140,286,6,8],[186,312,7,9],[112,330,5,7],[206,262,5,6],[92,282,4,6]].forEach(([x,y,rx,ry])=>h+=`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2b2440" stroke="${INK}" stroke-width="2"/>`);
    let t="";for(let x=70;x<230;x+=14)t+=`<path d="M${x} 380 L${x+7} ${358+(x*7)%14} L${x+14} 380 Z" fill="#2b2440" stroke="none"/>`;
    const moth=`<g transform="translate(200 236)"><path d="M0 0 Q-12 -10 -14 0 Q-12 8 0 2 Q12 8 14 0 Q12 -10 0 0 Z" fill="#8a7e66" stroke="${INK}" stroke-width="1.6"/><path d="M0 -4 L0 6 M0 -4 L-3 -10 M0 -4 L3 -10" stroke="${INK}" stroke-width="1.4"/></g>`;
    return cloth("#cfc6b0")+shade()+IN(folds("#6a604a",.25)+`<ellipse cx="130" cy="350" rx="22" ry="10" fill="#a69c84" opacity=".5" stroke="none"/><ellipse cx="190" cy="180" rx="14" ry="20" fill="#a69c84" opacity=".4" stroke="none"/>`+h+t+_ln("M120 160 Q116 240 108 320 M180 160 Q186 240 194 320",2,"#a69c84")
      +`<path d="M90 236 L104 234 L106 252 L92 254 Z" fill="#b9ae94" stroke="${INK}" stroke-width="1.6"/>`+ST("M92 238 L104 236 L105 250 L93 252 Z","#5a4a38",1.4)+_ln("M100 376 Q98 388 104 396 M168 378 Q172 390 166 398",1.6,"#a69c84"))+moth;}
  if(style==="batwing"){let sc="";for(let x=70;x<230;x+=38)sc+=`<path d="M${x} 382 Q${x+19} 344 ${x+38} 382 Z" fill="#2b2440" stroke="none"/>`;
    let vn="";for(const [a,b] of [[100,106],[136,142],[164,158],[200,194]])vn+=`M${a} 300 Q${(a+b)/2-10} 320 ${b-14} 344 M${a} 250 Q${a+12} 270 ${b+10} 290 `;
    return cloth("#1d1a2e")+IN(_ln("M150 140 L88 376 M150 140 L124 376 M150 140 L176 376 M150 140 L212 376",3,"#5a4a32")+_ln(vn,1.4,"#3a2a5a")+sc+edges("#8a2030",8))
      +_ln("M112 136 Q96 250 80 370 M188 136 Q204 250 220 370",2.4,"#8a2030")+[[88,376],[124,376],[176,376],[212,376]].map(([x,y])=>`<path d="M${x-3} ${y} Q${x} ${y+12} ${x+5} ${y+8}" fill="none" stroke="#e8dcc8" stroke-width="3"/>`).join("");}
  if(style==="banner")return cloth("#2c3f7a")+shade()+`${clip}<g clip-path="url(#${u}cl)">${_ln("M114 140 Q96 260 84 370 M186 140 Q204 260 216 370",6,"#d4ad55")}${_ln("M124 140 Q108 260 98 362 M176 140 Q192 260 202 362",2,"#d4ad55")}
      ${(()=>{let ch="";for(let y=150;y<360;y+=16)ch+=`<rect x="${92-(y-150)*.09}" y="${y}" width="6" height="8" fill="#d4ad55" stroke="none" opacity=".8"/><rect x="${202+(y-150)*.09}" y="${y+8}" width="6" height="8" fill="#d4ad55" stroke="none" opacity=".8"/>`;return ch;})()}
      <path d="M126 210 L174 210 L174 250 Q174 278 150 290 Q126 278 126 250 Z" fill="${RED}" stroke="${INK}" stroke-width="3"/><path d="M130 252 L150 232 L170 252 L170 262 L150 242 L130 262 Z" fill="#d4ad55" stroke="${INK}" stroke-width="2"/><path d="M130 214 L170 214" stroke="#ff6b7a" stroke-width="2"/>
      ${[[140,222],[160,222],[150,272]].map(([x,y])=>`<path d="M${x} ${y-5} l1.5 3.4 3.6 .4 -2.7 2.4 .8 3.6 -3.2 -1.9 -3.2 1.9 .8 -3.6 -2.7 -2.4 3.6 -.4 Z" fill="#d4ad55" stroke="none"/>`).join("")}
      ${(()=>{let f="";for(let x=74;x<228;x+=8)f+=`<path d="M${x} 366 L${x} 378" stroke="#d4ad55" stroke-width="3"/>`;return f;})()}</g>`
      +[80,220].map(x=>`<path d="M${x} 370 Q${x+(x<150?-6:6)} 384 ${x} 394" fill="none" stroke="#d4ad55" stroke-width="3"/><circle cx="${x}" cy="398" r="5" fill="#d4ad55" stroke="${INK}" stroke-width="2"/>`).join("");
  if(style==="embers"){let e="";[[118,200],[176,226],[136,276],[190,300],[112,330],[160,346],[150,196],[96,280],[208,262]].forEach(([x,y],i)=>e+=`<circle class="mf-glow" style="animation-delay:-${(i*.3).toFixed(1)}s" cx="${x}" cy="${y}" r="${4+i%3*2}" fill="#ff7a1f" stroke="none"/>`);
    let fl="";for(let x=80;x<224;x+=16)fl+=`<path style="animation-delay:-${((x%5)*.13).toFixed(2)}s" d="M${x} 372 Q${x+9} 356 ${x+3} 340 Q${x-6} 356 ${x} 372 Z"/>`;
    let ch="";for(let x=70;x<230;x+=18)ch+=`<path d="M${x} 382 L${x+9} ${364+(x*5)%12} L${x+18} 382 Z" fill="#1a0a06" stroke="none"/>`;
    const cr="M114 160 Q124 220 112 290 M186 170 Q174 240 188 320 M150 180 Q156 250 146 330 M112 290 L98 312 M188 320 L204 340 M124 220 L136 236";
    return cloth("#3a1a10")+shade()+IN(folds("#000",.3)+_ln(cr,5,"#ff7a1f")+_ln(cr,2,"#d4ad55")+e+ch)+`<g class="mf-fire" fill="#ffb21f" stroke="${INK}" stroke-width="1.6">${fl}</g>`
      +[[96,330],[204,300],[150,360]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="1.8" fill="#9a8a80" stroke="none"/>`).join("");}
  return "";
}
/* Cape loot icon: the same cape art squeezed into the tile, with a collar and two clasps on top. */
function capeIcon(style,u){
  u=u||"ci"+(++avUid);
  const CL="M110 130 Q90 260 74 376 L226 376 Q210 260 190 130 Z",CLS="M110 130 Q90 260 74 376 L110 376 Q112 260 124 136 Z";
  const cloth=f=>_sh(CL,f),shade=()=>`<path d="${CLS}" fill="#fff" opacity=".12" stroke="none"/>`;
  const col=CAPE_MAIN[style]||RED; // the cloth colour itself, so recoloured capes recolour the collar too
  return `<g transform="translate(50 17) scale(.5 .29) translate(-150 -130)" stroke-width="6">${capeArt(style,cloth,shade,u)}</g>`
    +_sh("M28 14 Q50 24 72 14 L74 22 Q50 34 26 22 Z",style==="royal"?BONE:col,` stroke-width="2"`)+(style==="royal"?[34,44,56,66].map(x=>`<path d="M${x} 21 l1.4 4 -2.8 0 Z" fill="${INK}" stroke="none"/>`).join(""):"")
    +_ln("M36 22 Q50 28 64 22",1.4,"#c99a1a")+`<circle cx="32" cy="19" r="4.6" fill="#d4ad55" stroke="${INK}" stroke-width="1.6"/><circle cx="68" cy="19" r="4.6" fill="#d4ad55" stroke="${INK}" stroke-width="1.6"/><circle cx="30.6" cy="17.6" r="1.4" fill="#fff" stroke="none"/><circle cx="66.6" cy="17.6" r="1.4" fill="#fff" stroke="none"/>`;
}
/* Weapon art drawn upright around the grip (origin at the lower hand, blade toward -y). Shared by the avatar
   (which rotates it into the pose) and the inventory's tall weapon slot. u = id prefix for patterns/filters. */
function weaponUpright(weapon,MW,u){
  const sh=(d,f,extra)=>`<path d="${d}" fill="${f}"${extra||""}/>`;
  const ov=(d,f)=>`<path d="${d}" fill="${f}" stroke="none"/>`;
  const ln=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c||INK}" stroke-width="${w}"/>`;
  const HA=`url(#${u}a)`,HB=`url(#${u}b)`;
  let w="";
  // Each weapon is drawn upright with its lower hand at the origin (blade toward -y), then tilted into the pose.
  if(weapon==="w1"){ // table leg club, one hand
    w+=sh("M-6 22 L6 22 L7 -8 L-7 -8 Z","#7a4a26")+sh("M-8 -8 L8 -8 Q16 -62 13 -116 Q0 -128 -13 -116 Q-16 -62 -8 -8 Z","#a8723f")+ov("M-8 -8 L-3 -8 Q-6 -62 -6 -122 Q-10 -120 -13 -116 Q-16 -62 -8 -8 Z",HB);
    w+=ln("M-11 -42 Q0 -38 11 -42 M-13 -82 Q0 -78 13 -82",2)+`<circle cx="5" cy="-100" r="3" fill="${INK}"/><circle cx="-5" cy="-66" r="2.6" fill="${INK}"/><circle cx="6" cy="-54" r="2.2" fill="${INK}"/>`;
  }
  if(weapon==="w2"){ // longsword, one hand
    w+=`<circle cx="0" cy="20" r="7" fill="#c9cdd6"/>`+sh("M-5 14 L5 14 L5 -16 L-5 -16 Z","#5a3920");
    w+=sh("M-7 -24 L7 -24 L6 -146 L0 -164 L-6 -146 Z","#d5d9e2")+ov("M-7 -24 L-1 -24 L-1 -160 L-6 -146 Z",HB)+ln("M1 -32 L1 -136",1.5);
    w+=sh("M-26 -15 L26 -15 L23 -25 L-23 -25 Z","#8a8f9c");
  }
  if(weapon==="w3"){ // greatsword, two hands low on the grip: broad, long blade with a centre ridge
    w+=`<circle cx="0" cy="20" r="8" fill="${RED}"/>`+sh("M-6 13 L6 13 L6 -44 L-6 -44 Z","#3a2412")+ln("M-6 -36 L6 -42",1.6);
    w+=sh("M-15 -56 L15 -56 L14 -232 L0 -266 L-14 -232 Z","#d5d9e2")+ov("M-15 -56 L-2 -56 L-2 -260 L-14 -232 Z",HB)+ln("M0 -62 L0 -252",1.4,"#9aa0ad");
    w+=`<g class="rune">`+ln("M6 -84 l0 -14 M6 -124 l0 -14 M6 -164 l0 -14 M6 -204 l0 -12",3,RED)+`</g>`;
    w+=sh("M-41 -44 L41 -44 L38 -58 L-38 -58 Z","#5b5f6e")+`<circle cx="-42" cy="-51" r="5.5" fill="#d4ad55"/><circle cx="42" cy="-51" r="5.5" fill="#d4ad55"/>`;
  }
  if(weapon==="l4"){ // traditional fire axe: yellow fibreglass haft, red head, flared blade with a bright steel edge, pick on the back
    w+=sh("M-11 20 Q-14 12 -12 2 L-10 -200 L10 -200 L12 2 Q14 12 11 20 Z","#d4ad55")+ov("M-11 20 Q-14 12 -12 2 L-10 -200 L-4 -200 L-5 2 Q-6 12 -5 20 Z",HB)+`<circle cx="2" cy="-60" r="1.8" fill="${INK}" stroke="none"/><circle cx="2" cy="-130" r="1.8" fill="${INK}" stroke="none"/>`;
    w+=ln("M-12 4 L12 -2 M-12 -6 L12 -12 M-12 -16 L12 -22",2.4);
    let head="";
    head+=sh("M-9 -234 L9 -234 L9 -194 L-9 -194 Z","#d62828"); // eye
    head+=sh("M9 -232 L38 -244 Q46 -216 38 -186 L9 -198 Z","#d62828")+ov("M9 -205 L38 -192 Q42 -196 43 -202 L9 -214 Z",HA); // blade
    head+=sh("M38 -244 L45 -247 Q54 -216 45 -183 L38 -186 Q46 -216 38 -244 Z","#e3e6ee")+ln("M42 -240 Q49 -216 42 -190",1.2,"#fff"); // steel edge
    head+=ln("M20 -224 L20 -208 M26 -226 L26 -206 M32 -228 L32 -204",2);
    head+=sh("M-9 -234 Q-24 -238 -34 -256 Q-38 -264 -40 -270 Q-30 -252 -20 -236 Q-14 -226 -9 -214 Z","#d62828")+ov("M-9 -224 Q-20 -232 -26 -244 Q-18 -232 -9 -214 Z",HA); // pick, curving up
    w+=`<g transform="translate(0 -210) scale(1.62) translate(0 210)">${head}</g>`;
  }
  if(weapon==="l8"){ // spine blade, two hands low on the grip: chunky vertebrae, wide guard
    w+=sh("M-8 13 L8 13 L8 -40 L-8 -40 Z","#3a2412")+ln("M-8 6 L8 0 M-8 -8 L8 -14 M-8 -22 L8 -28",1.8)+sh("M0 13 L-11 30 L0 25 L11 30 Z",INK);
    w+=sh("M-34 -40 Q0 -60 34 -40 L29 -30 Q0 -46 -29 -30 Z",BONE);
    for(let k=0;k<8;k++){const y=-64-k*19,r=16-k*1.1;w+=sh(`M${-r-11} ${y+3} L${-r} ${y-4} L${r} ${y-4} L${r+11} ${y+3} L${r} ${y+6} L${-r} ${y+6} Z`,BONE)+`<ellipse cx="0" cy="${y}" rx="${r}" ry="9.5" fill="${BONE}"/>`;}
    w+=sh("M-8 -200 L8 -200 L0 -232 Z",BONE)+`<g class="rune">`+ln("M0 -50 L0 -216",3,RED)+`</g>`;
  }
  if(weapon==="w4"){ // spatula
    w+=sh("M-4 24 L4 24 L5 -40 L-5 -40 Z","#7a4a26")+sh("M-3 -40 L3 -40 L3 -66 L-3 -66 Z","#9aa0ad");
    w+=sh("M-15 -66 L15 -66 Q17 -66 17 -70 L15 -120 Q15 -124 11 -124 L-11 -124 Q-15 -124 -15 -120 L-17 -70 Q-17 -66 -15 -66 Z","#c9cdd6")+ov("M-15 -66 L-8 -66 L-9 -124 L-11 -124 Q-15 -124 -15 -120 L-17 -70 Q-17 -66 -15 -66 Z",HB);
    w+=ln("M-6 -78 L-6 -112 M0 -78 L0 -112 M6 -78 L6 -112",2.4)+`<circle cx="-9" cy="-96" r="2.4" fill="#8a3a1a" stroke="none"/><circle cx="10" cy="-84" r="2.8" fill="#a0522d" stroke="none"/><circle cx="7" cy="-116" r="1.8" fill="#8a3a1a" stroke="none"/>`;
  }
  if(weapon==="w5"){ // broom: stout handle, a wide bristle fan with a twine band
    w+=ln("M0 18 L0 -150",17)+ln("M0 18 L0 -150",10,"#a8723f")+ln("M-2 12 L-2 -146",1.6,"#c9945e")+sh("M-11 -146 L11 -146 L12 -164 L-12 -164 Z",RED);
    w+=sh("M-12 -164 L12 -164 L40 -234 L-40 -234 Z","#e8c66a")+ov("M-12 -164 L-3 -164 L-16 -234 L-40 -234 Z",HB);
    w+=ln("M-5 -170 L-15 -230 M0 -170 L0 -230 M5 -170 L15 -230 M-9 -174 L-27 -230 M9 -174 L27 -230",1.8,"#8a6a2a");
    w+=sh("M-17 -180 L17 -180 L19 -190 L-19 -190 Z","#8a6a2a");
  }
  if(weapon==="w6"){ // dagger
    w+=`<circle cx="0" cy="18" r="6" fill="#d4ad55"/>`+sh("M-4 13 L4 13 L4 -12 L-4 -12 Z","#3a2412")+ln("M-4 4 L4 0 M-4 -4 L4 -8",1.4);
    w+=sh("M-7 -20 L7 -20 L5 -80 L0 -94 L-5 -80 Z","#d5d9e2")+ov("M-7 -20 L-1 -20 L-1 -90 L-5 -80 Z",HB)+ln("M1 -26 L1 -78",1.3);
    w+=sh("M-17 -12 L17 -12 L14 -20 L-14 -20 Z","#8a8f9c");
  }
  if(weapon==="w7"){ // flanged mace
    w+=sh("M-5 22 L5 22 L5 -74 L-5 -74 Z","#5a3920")+ln("M-5 8 L5 4 M-5 -4 L5 -8",1.6);
    for(let k=0;k<8;k++){const a=k*Math.PI/4,c=Math.cos(a),s2=Math.sin(a),px=-s2,py=c,f=v=>v.toFixed(1);
      w+=sh(`M${f(c*14+px*6)} ${f(-96+s2*14+py*6)} L${f(c*31)} ${f(-96+s2*31)} L${f(c*14-px*6)} ${f(-96+s2*14-py*6)} Z`,"#8a8f9c");}
    w+=`<circle cx="0" cy="-96" r="17" fill="#b9bec9"/>`+ov("M-17 -96 A17 17 0 0 1 0 -113 Q-8 -104 -8 -96 Q-8 -86 0 -79 A17 17 0 0 1 -17 -96 Z",HA)+`<circle cx="6" cy="-102" r="3" fill="#fff" stroke="none" opacity=".7"/>`;
  }
  if(weapon==="w8"){ // spear: thick shaft, a big leaf-shaped head with a ridge, a steel collar and red tassels
    w+=ln("M0 18 L0 -200",15)+ln("M0 18 L0 -200",8.5,"#a8723f")+ln("M-2 12 L-2 -196",1.6,"#c9945e")+sh("M-9 -194 L9 -194 L8 -212 L-8 -212 Z","#5b5f6e");
    w+=`<path d="M-6 -200 Q-20 -184 -15 -164 M6 -200 Q20 -184 15 -164 M0 -200 Q-4 -182 0 -162" fill="none" stroke="${INK}" stroke-width="7"/><path d="M-6 -200 Q-20 -184 -15 -164 M6 -200 Q20 -184 15 -164 M0 -200 Q-4 -182 0 -162" fill="none" stroke="${RED}" stroke-width="4"/>`;
    w+=sh("M0 -282 Q22 -244 13 -210 L-13 -210 Q-22 -244 0 -282 Z","#d5d9e2")+ov("M0 -282 Q-22 -244 -13 -210 L-2 -210 Q-6 -244 0 -282 Z",HB)+ln("M0 -276 L0 -214",1.8);
  }
  if(weapon==="w9"){ // warhammer: thick haft with steel straps, a big squared head with dark striking faces and a top spike
    w+=ln("M0 18 L0 -170",17)+ln("M0 18 L0 -170",10,"#5a3920")+ln("M-2 12 L-2 -166",1.6,"#7a5232")+ln("M0 8 L0 -8",10,INK)+ln("M0 8 L0 -8",6,"#2a2438");
    w+=sh("M-7 -136 L7 -136 L7 -172 L-7 -172 Z","#8a8f9c")+`<circle cx="0" cy="-144" r="2" fill="${INK}" stroke="none"/><circle cx="0" cy="-160" r="2" fill="${INK}" stroke="none"/>`;
    w+=sh("M-12 -228 L12 -228 L0 -252 Z","#8a8f9c");
    w+=sh("M-46 -170 L46 -170 L46 -218 L-46 -218 Z","#8a8f9c")+ov("M-46 -170 L-30 -170 L-30 -218 L-46 -218 Z",HA);
    w+=sh("M-52 -166 L-40 -166 L-40 -222 L-52 -222 Z","#5b5f6e")+sh("M52 -166 L40 -166 L40 -222 L52 -222 Z","#5b5f6e");
    w+=sh("M-11 -166 L11 -166 L11 -222 L-11 -222 Z","#6b7383");
    w+=`<circle cx="-24" cy="-182" r="2.6" fill="${INK}" stroke="none"/><circle cx="24" cy="-182" r="2.6" fill="${INK}" stroke="none"/><circle cx="-24" cy="-206" r="2.6" fill="${INK}" stroke="none"/><circle cx="24" cy="-206" r="2.6" fill="${INK}" stroke="none"/>`+ln("M-36 -176 L-36 -212",1.6,"#d5d9e2");
  }
  if(weapon==="w10"){ // scythe: a long snath held mid-way (it runs on past the hands), two grips, and a huge curved blade
    w+=ln("M3 96 L-4 -214",16)+ln("M3 96 L-4 -214",9,"#2a2438")+ln("M1 90 L-6 -208",1.6,"#4a4060");
    w+=ln("M-1 -46 L20 -56",10)+ln("M-1 -46 L20 -56",5,"#2a2438")+ln("M2 46 L22 38",10)+ln("M2 46 L22 38",5,"#2a2438");
    w+=sh("M-2 92 L8 92 L8 104 L-2 104 Z","#5b5f6e");
    w+=`<g transform="translate(-4 -206) scale(2.05) translate(4 206)">`+sh("M-4 -208 Q-52 -240 -88 -184 Q-58 -214 -6 -192 Z","#d5d9e2")+ov("M-6 -192 Q-52 -216 -88 -184 Q-62 -202 -6 -198 Z",HB)
      +ln("M-10 -204 Q-52 -230 -84 -188",.9,"#fff")+`<g class="rune">`+ln("M-34 -212 l-6 5 M-56 -206 l-6 7",2.2,RED)+`</g></g>`;
    w+=sh("M-12 -198 L6 -198 L6 -220 L-12 -220 Z","#5b5f6e")+`<circle cx="-3" cy="-209" r="2.4" fill="${INK}" stroke="none"/>`;
  }
  if(weapon==="w11"){ // plunger
    w+=sh("M-5 24 L5 24 L5 -112 L-5 -112 Z","#a8723f")+ov("M-5 24 L-1 24 L-1 -112 L-5 -112 Z",HB);
    w+=sh("M-26 -146 Q-30 -112 -8 -108 L8 -108 Q30 -112 26 -146 Q0 -154 -26 -146 Z","#c0392b")+ov("M-26 -146 Q-30 -112 -8 -108 L-2 -108 Q-18 -116 -16 -148 Z",HA)+ln("M-26 -146 Q0 -138 26 -146",2.4)+`<ellipse cx="10" cy="-128" rx="4" ry="8" fill="#fff" opacity=".35" stroke="none"/>`;
  }
  if(weapon==="w12"){ // mechanical keyboard, swung like a club
    w+=sh("M-6 22 L6 22 L6 -20 L-6 -20 Z","#2a2733")+ln("M-6 12 L6 6 M-6 0 L6 -6 M-6 -12 L6 -18",1.4,"#7d8597");
    w+=sh("M-18 -20 L18 -20 L18 -150 L-18 -150 Z","#2a2733");
    for(let y=-30;y>=-142;y-=12)for(const x of [-14,-5,4])w+=`<rect x="${x}" y="${y-8}" width="${x===4?10:7}" height="8" rx="1.4" fill="${y===-138&&x===-14?RED:"#eeeae0"}" stroke="${INK}" stroke-width="1.2"/>`;
  }
  if(weapon==="w13"){ // walking stick with a step counter strapped on
    w+=ln("M0 30 L-2 -226",17)+ln("M0 30 L-2 -226",10,"#8a5a2b")+ln("M-2 24 L-4 -220",1.6,"#a87442")+`<circle cx="-2" cy="-232" r="15" fill="#6b3e1e"/><circle cx="-7" cy="-237" r="4" fill="#fff" stroke="none" opacity=".35"/>`+sh("M-8 30 L8 30 L7 44 L-7 44 Z",INK);
    w+=ln("M-9 -44 L9 -50 M-9 -54 L9 -60 M-9 -64 L9 -70",3.6,"#3a2412");
    w+=sh("M6 -96 L30 -96 L30 -68 L6 -68 Z","#2a2733")+sh("M10 -91 L26 -91 L26 -80 L10 -80 Z","#9cc27a");
  }
  if(weapon==="w14"){ // cleaver
    w+=sh("M-5 22 L5 22 L5 -14 L-5 -14 Z","#3a2412")+`<circle cx="0" cy="0" r="1.8" fill="#c9cdd6" stroke="none"/><circle cx="0" cy="12" r="1.8" fill="#c9cdd6" stroke="none"/>`;
    w+=sh("M-8 -14 L30 -14 L34 -96 L-8 -96 Z","#d5d9e2")+ov("M-8 -14 L-1 -14 L-1 -96 L-8 -96 Z",HB)+`<circle cx="0" cy="-84" r="4.4" fill="${INK}"/>`+ln("M27 -20 L31 -90",1.4,"#fff");
  }
  if(weapon==="w15"){ // rapier with a swept gold guard
    w+=`<circle cx="0" cy="20" r="6" fill="#d4ad55"/>`+sh("M-4 14 L4 14 L4 -14 L-4 -14 Z","#3a2412");
    w+=ln("M-4 -14 Q-24 -4 -14 16",3.4,"#d4ad55")+ln("M4 -14 Q22 -26 18 -4",3,"#d4ad55")+sh("M-18 -14 L18 -14 L16 -21 L-16 -21 Z","#d4ad55");
    w+=sh("M-3 -21 L3 -21 L1.6 -186 L0 -194 L-1.6 -186 Z","#d5d9e2")+ln("M0 -28 L0 -180",1);
  }
  if(weapon==="w16"){ // morning star
    w+=sh("M-5 22 L5 22 L5 -78 L-5 -78 Z","#5a3920")+ln("M-5 8 L5 4 M-5 -4 L5 -8",1.6)+sh("M-8 -74 L8 -74 L8 -84 L-8 -84 Z","#8a8f9c");
    for(let k=0;k<10;k++){const a=k*Math.PI/5,c=Math.cos(a),s2=Math.sin(a),px=-s2,py=c,f=v=>v.toFixed(1);
      w+=sh(`M${f(c*16+px*5)} ${f(-104+s2*16+py*5)} L${f(c*31)} ${f(-104+s2*31)} L${f(c*16-px*5)} ${f(-104+s2*16-py*5)} Z`,"#d5d9e2");}
    w+=`<circle cx="0" cy="-104" r="19" fill="#8a8f9c"/><circle cx="6" cy="-110" r="3.4" fill="#fff" stroke="none" opacity=".7"/>`;
  }
  if(weapon==="w17"){ // katana: wrapped grip, big guard, a broad curved blade with a temper line
    w+=sh("M-7 20 L7 20 L7 -38 L-7 -38 Z","#1d1a2e")+ln("M-7 14 L7 4 M7 14 L-7 4 M-7 0 L7 -10 M7 0 L-7 -10 M-7 -14 L7 -24 M7 -14 L-7 -24 M-7 -28 L7 -38 M7 -28 L-7 -38",1.8,RED);
    w+=`<ellipse cx="0" cy="-43" rx="20" ry="6.5" fill="#d4ad55"/>`;
    w+=sh("M-9 -49 L9 -49 Q13 -152 26 -236 Q12 -246 7 -230 Q-2 -152 -9 -49 Z","#e3e6ee")+ov("M-9 -49 L-2 -49 Q2 -152 12 -238 Q7 -236 5 -230 Q-3 -152 -9 -49 Z",HB)+ln("M3 -56 Q6 -152 17 -228",1.6,"#9aa0ad");
  }
  if(weapon==="w18"){ // trident: a stout shaft with a grip wrap, a metal collar, and a wide head of three barbed prongs
    w+=ln("M0 22 L0 -196",17)+ln("M0 22 L0 -196",10,"#5a3920")+ln("M-2 14 L-2 -190",1.6,"#7a5232");
    w+=ln("M-8 8 L8 0 M-8 -2 L8 -10 M-8 -12 L8 -20 M-8 -22 L8 -30",3.2)+ln("M-8 8 L8 0 M-8 -2 L8 -10 M-8 -12 L8 -20 M-8 -22 L8 -30",1.6,RED);
    w+=sh("M-10 -192 L10 -192 L11 -212 L-11 -212 Z","#c9cdd6")+ln("M-10 -202 L10 -202",2);
    // crossbar
    w+=sh("M-44 -206 Q-44 -232 0 -236 Q44 -232 44 -206 L34 -202 Q0 -220 -34 -202 Z","#e0b84a");
    // centre prong
    w+=sh("M-7 -232 L7 -232 L7 -270 L16 -270 L0 -306 L-16 -270 L-7 -270 Z","#e0b84a");
    // side prongs, flaring out slightly
    w+=sh("M-44 -210 L-31 -214 L-31 -254 L-22 -256 L-40 -290 L-52 -252 L-44 -252 Z","#e0b84a")+sh("M44 -210 L31 -214 L31 -254 L22 -256 L40 -290 L52 -252 L44 -252 Z","#e0b84a");
    // shine
    w+=ln("M-2 -236 L-2 -276 M-37 -216 L-37 -254 M37 -216 L37 -254",1.8,"#fff6c8");
  }
  if(weapon==="w19"){ // flail: a spiked ball on a chain
    w+=sh("M-5 22 L5 22 L5 -54 L-5 -54 Z","#5a3920")+sh("M-7 -54 L7 -54 L6 -64 L-6 -64 Z","#8a8f9c");
    for(let k=0;k<6;k++){const t=k/5,x=-t*18-Math.sin(t*3)*4,y=-68-t*48;w+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${k%2?3:4.6}" ry="${k%2?5:3.4}" fill="none" stroke="${INK}" stroke-width="4.6"/><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${k%2?3:4.6}" ry="${k%2?5:3.4}" fill="none" stroke="#9aa0ad" stroke-width="2"/>`;}
    for(let k=0;k<8;k++){const a=k*Math.PI/4,c=Math.cos(a),s2=Math.sin(a),px=-s2,py=c,f=v=>v.toFixed(1),cx=-22,cy=-136;
      w+=sh(`M${f(cx+c*13+px*4.5)} ${f(cy+s2*13+py*4.5)} L${f(cx+c*25)} ${f(cy+s2*25)} L${f(cx+c*13-px*4.5)} ${f(cy+s2*13-py*4.5)} Z`,"#d5d9e2");}
    w+=`<circle cx="-22" cy="-136" r="16" fill="#5b5f6e"/><circle cx="-17" cy="-141" r="3" fill="#fff" stroke="none" opacity=".6"/>`;
  }
  if(weapon==="w20"){ // halberd: thick haft, a big axe blade, back hook and spike
    w+=ln("M0 22 L0 -236",17)+ln("M0 22 L0 -236",10,"#5a3920")+ln("M-2 16 L-2 -230",1.6,"#7a5232")+ln("M-9 -10 L9 -16 M-9 -22 L9 -28",2.4);
    let hd=sh("M4 -228 L38 -240 Q50 -210 40 -180 L4 -192 Z","#d5d9e2")+ov("M4 -200 L40 -186 Q44 -190 45 -196 L4 -210 Z",HA)+ln("M44 -234 Q52 -210 44 -186",1.4,"#fff");
    hd+=sh("M-4 -224 L-26 -234 Q-34 -222 -30 -210 L-24 -214 Q-26 -220 -20 -222 L-4 -212 Z","#d5d9e2");
    hd+=sh("M-4 -238 L4 -238 L3 -268 L0 -282 L-3 -268 Z","#d5d9e2")+sh("M-7 -230 L7 -230 L7 -240 L-7 -240 Z","#8a8f9c");
    w+=`<g transform="translate(0 -214) scale(1.34) translate(0 214)">${hd}</g>`;
  }
  // Magical weapon effects, drawn in the weapon's own upright coordinates so they follow every pose.
  const fy=weapon==="w20"?-90:weapon==="w18"?2:weapon==="w10"?34:0,G=x=>fy?`<g transform="translate(0 ${fy})">${x}</g>`:x;
  const sparkle=(x,y,r,d)=>`<path class="st" style="animation-delay:${d}s" d="M${x} ${y-r} L${x+r*.28} ${y-r*.28} L${x+r} ${y} L${x+r*.28} ${y+r*.28} L${x} ${y+r} L${x-r*.28} ${y+r*.28} L${x-r} ${y} L${x-r*.28} ${y-r*.28} Z"/>`;
  if(MW==="fire"){
    const fl=(x,y,h,wd,d)=>`<path style="animation-delay:-${d}s" d="M${x} ${y} Q${x+wd} ${y-h*.5} ${x+wd*.25} ${y-h} Q${x-wd*.5} ${y-h*.45} ${x} ${y} Z"/>`;
    const spots=[[-7,-34],[7,-48],[-7,-66],[7,-82],[-6,-100],[6,-116],[-5,-132],[5,-146],[0,-162]];
    const outer=spots.map(([x,y],i)=>fl(x,y,24+(i%3)*6,x<0?-11:x>0?11:6,(i*.11).toFixed(2))).join(""),inner=spots.map(([x,y],i)=>fl(x,y-2,14+(i%3)*3,x<0?-5:x>0?5:3,(i*.07).toFixed(2))).join("");
    w=G(`<path class="mf-glow" d="M0 -20 L0 -168" stroke="#ff7a1f" stroke-width="42" stroke-linecap="round" fill="none" filter="url(#${u}bl)"/>`)+w.replace(/#d5d9e2/g,"#ffe3c2")
      +G(`<g class="mf-fire" fill="#ff7a1f" stroke="${INK}" stroke-width="1.8">${outer}</g><g class="mf-fire mf-in" fill="#d4ad55" stroke="none">${inner}</g>`);
  }
  if(MW==="frost"){
    let st="";[[-24,-70,11],[24,-96,9],[-24,-124,13],[25,-150,10],[-22,-178,9],[22,-204,12],[0,-244,11],[-30,-226,7],[30,-120,7]].forEach(([x,y,r],i)=>st+=sparkle(x,y,r,(i*.23).toFixed(2)));
    w=`<path class="mf-glow" d="M0 -50 L0 -224" stroke="#7fd8ff" stroke-width="56" stroke-linecap="round" fill="none" filter="url(#${u}bl)"/>`+w.replace(/#d5d9e2/g,"#d9f4ff")
      +ln("M-7 -60 L-6 -196 M7 -60 L6 -196",2,"#7fd8ff")+`<g class="mf-frost" fill="#f2fcff" stroke="#2f7fc0" stroke-width="1.4">${st}</g>`;
  }
  if(MW==="storm"){
    const bz=(pts,d)=>`<g class="bz" style="animation-delay:-${d}s"><polyline points="${pts}" fill="none" stroke="#7fd8ff" stroke-width="9" stroke-linejoin="miter" opacity=".65"/><polyline points="${pts}" fill="none" stroke="#f4fbff" stroke-width="3.4" stroke-linejoin="miter"/></g>`;
    w=G(`<ellipse class="mf-glow" cx="4" cy="-222" rx="62" ry="44" fill="#7fb4ff" filter="url(#${u}bl)"/>`)+w.replace(/#d62828/g,"#2c3f9e").replace(/#e0b84a/g,"#9fc4ff")
      +G(bz("50,-236 66,-222 54,-216 76,-192",0)+bz("-30,-262 -50,-250 -38,-242 -60,-224",.55)+bz("8,-246 18,-268 6,-274 22,-300",.95)+bz("-8,-150 -24,-130 -10,-124 -26,-100",1.3)+bz("52,-196 70,-182 58,-176 80,-156",.3)+bz("10,-70 -6,-52 8,-46 -8,-24",1.6));
  }
  if(MW==="venom"){
    const drop=(x,y,d)=>`<path style="animation-delay:-${d}s" d="M${x} ${y} Q${x+3.5} ${y+6} ${x} ${y+10} Q${x-3.5} ${y+6} ${x} ${y} Z"/>`;
    w=`<path class="mf-glow" d="M0 -18 L0 -96" stroke="#6dff6a" stroke-width="30" stroke-linecap="round" fill="none" filter="url(#${u}bl)"/>`+w.replace(/#d5d9e2/g,"#c8f7b8")
      +`<g class="mf-drip" fill="#6dff6a" stroke="${INK}" stroke-width="1.2">${drop(-7,-40,0)+drop(6,-58,.5)+drop(-5,-74,1)+drop(4,-30,1.3)}</g>`
      +`<g class="mf-frost" fill="#b8ffb0" stroke="${INK}" stroke-width="1">${sparkle(-12,-64,5,0)+sparkle(12,-84,4,.7)}</g>`;
  }
  return w;
}
/* Bounding box of each weapon's upright drawing: [minX,maxX,minY,maxY] */
const WEAPON_BOX={w4:[-18,18,-125,25],w5:[-42,42,-236,20],w6:[-18,18,-95,25],w7:[-31,31,-128,24],w8:[-24,24,-284,20],w9:[-54,54,-254,20],w10:[-182,26,-278,106],w1:[-16,16,-128,24],w2:[-27,27,-168,28],w3:[-48,48,-268,29],l4:[-68,90,-312,22],l8:[-36,36,-234,32],
  w11:[-30,30,-154,24],w12:[-20,20,-152,24],w13:[-19,32,-249,46],w14:[-10,36,-98,24],w15:[-24,22,-196,26],w16:[-32,32,-136,24],w17:[-22,30,-246,22],w18:[-54,54,-308,24],w19:[-48,10,-162,24],w20:[-48,70,-306,24]};
/* The inventory weapon slot: the weapon stood upright and scaled to fill a tall frame. */
function tallWeaponSVG(id,bg){
  const it=ITEMS.find(i=>i.id===id);if(!it)return "";
  const base=it.base||id,u="tw"+(++avUid),W=76,H=124,m=9;
  const [x0,x1,y0,y1]=WEAPON_BOX[base]||[-30,30,-200,30];
  const k=Math.min((H-2*m)/(y1-y0),(W-2*m)/(x1-x0)),kx=Math.min((W-2*m)/(x1-x0),k*1.4),cx=(x0+x1)/2,cy=(y0+y1)/2; // chunkier horizontally so slim blades read at this size
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>
<pattern id="${u}a" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"></pattern>
<pattern id="${u}b" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"></pattern>
<pattern id="${u}d" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"></pattern>
<filter id="${u}bl" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5"/></filter></defs>
${bg&&bg!=="none"?`<rect width="${W}" height="${H}" fill="${bg}"/>`:""}<rect width="${W}" height="${H}" fill="url(#${u}d)"/>
<g transform="translate(${W/2} ${H/2}) scale(${kx.toFixed(3)} ${k.toFixed(3)}) translate(${-cx} ${-cy})" stroke="${INK}" stroke-width="${(2.6/k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${tintStr(weaponUpright(base,it.magic||null,u),it.tint)}</g></svg>`;
}
/* Art style (v3.8.0). Crawlers you dress up (you, crewmates, the look editor) are cel-shaded: torchlight from the
   left on a blurred height map, posterised into hard bands, plus a warm rim on the lit edge. Rival crawlers are
   etched in ink on tarot cards like the bosses (eq.style "ink", accent eq.inkc). eq.style "flat" = the old look. */
/* ---------- Gear auras ----------
   Your best gear shows as a glowing sigil on the floor under your crawler, flattened into perspective and turning
   slowly, with a ring of runes counter-turning around it, and motes rising out of it in front of you.
   Epic gear: a simple violet ring and a few sparks. Legendary: the full gold sigil, runes and a soft column of light.
   Unique (magical) gear: the full sigil in its element's colours with that element's motes (embers, frost flakes,
   storm sparks, shadow smoke, venom bubbles, starlight). The weapon's element wins; otherwise the first magical item's.
   The runes are invented shapes. Only the crawler's own animated views move (Hero tab, close-up, look editor). */
const AURA_EL={fire:["#ff7a1f","#d4ad55","ember"],ember:["#ff5a1f","#ffb21f","ember"],frost:["#7fd8ff","#e6fbff","flake"],storm:["#8ab8ff","#fff36a","spark"],
  shadow:["#9b6bff","#3a1d6a","smoke"],arcane:["#c26bff","#ffb8ff","star"],radiant:["#ffe58a","#fff8d8","star"],stars:["#b8a0ff","#fff6c8","star"],venom:["#7dff6a","#d8ff8a","bubble"]};
function gearAura(eq){
  const its=["weapon","armor","head","cape","gloves","boots","ring","trinket","belt"].map(k=>itemOf(eq[k])).filter(Boolean);
  const mg=its.filter(i=>i.rar==="magical");
  if(mg.length){const m=(mg.find(i=>i.slot==="weapon")||mg.find(i=>i.magic)||mg[0]).magic;const e=AURA_EL[m]||AURA_EL.arcane;return {tier:3,c:e[0],c2:e[1],kind:e[2]};}
  if(its.some(i=>i.rar==="legendary"))return {tier:2,c:"#d4ad55",c2:"#fff3b0",kind:"star"};
  if(its.some(i=>i.rar==="epic"))return {tier:1,c:"#c27aff",c2:"#f0d8ff",kind:"star"};
  return null;
}
function auraFloor(A,u){
  const {c,c2,tier}=A,f=v=>v.toFixed(1);
  // invented rune shapes, each about 8 tall, drawn upright then placed around the ring
  const R=["M-3 -4 L0 4 L3 -4 M-2 0 L2 0","M-3 -4 L-3 4 M-3 0 L3 -4 M-3 0 L3 4","M0 -4 L0 4 M-3 -2 L3 2","M-3 4 L0 -4 L3 4 M0 -4 L0 1","M-3 -4 Q3 -2 -3 1 Q3 3 -3 4","M-3 -4 L3 -4 L-3 4 L3 4","M0 -4 L-3 0 L0 4 L3 0 Z","M-3 -4 L-3 4 L3 4 M0 -1 L3 -4"];
  const runes=n=>Array.from({length:n},(_,i)=>{const a=i/n*360;return `<path d="${R[i%R.length]}" transform="rotate(${a.toFixed(1)}) translate(0 -84)"/>`;}).join("");
  const ticks=n=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return `M${f(Math.cos(a)*64)} ${f(Math.sin(a)*64)} L${f(Math.cos(a)*72)} ${f(Math.sin(a)*72)}`;}).join(" ");
  const star=(k,r)=>{let d="";for(let i=0;i<=k*2;i+=2){const a=(i%(k*2))/k*Math.PI-Math.PI/2;d+=`${i?"L":"M"}${f(Math.cos(a)*r)} ${f(Math.sin(a)*r)} `;}return d;};
  const poly=(k,r,step)=>{let d="";for(let i=0;i<k;i++){const a=(i*step%k)/k*Math.PI*2-Math.PI/2;d+=`${i?"L":"M"}${f(Math.cos(a)*r)} ${f(Math.sin(a)*r)} `;}return d+"Z";};
  let s=`<defs><radialGradient id="${u}ag" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${c}" stop-opacity=".7"/><stop offset=".6" stop-color="${c}" stop-opacity=".25"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}ap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><g class="gaura" aria-hidden="true">`;
  if(tier>=2)s+=`<path class="gpillar" d="M66 384 L96 60 L204 60 L234 384 Z" fill="url(#${u}ap)"/>`;
  s+=`<ellipse class="gglow" cx="150" cy="382" rx="${tier>=2?140:118}" ry="${tier>=2?42:34}" fill="url(#${u}ag)"/>`;
  s+=`<g transform="translate(150 382) scale(1.3 .34)" fill="none" stroke-linecap="round" stroke-linejoin="round">`;
  // each line drawn twice: a wide faint stroke for the glow, then the bright core
  const glowLine=(d,w,col,cls)=>`<g${cls?` class="${cls}"`:""}><path d="${d}" stroke="${col}" stroke-width="${(w*6).toFixed(1)}" opacity=".35"/><path d="${d}" stroke="${col}" stroke-width="${(w*1.9).toFixed(1)}"/><path d="${d}" stroke="#fff" stroke-width="${(w*.6).toFixed(1)}" opacity=".7"/></g>`;
  const circ=r=>`M${-r} 0 A${r} ${r} 0 1 0 ${r} 0 A${r} ${r} 0 1 0 ${-r} 0`;
  if(tier===1){s+=glowLine(circ(80),2.4,c)+`<g class="gspin">${glowLine(ticks(12),2,c2)}</g>`+glowLine(circ(58),1.6,c);}
  else{
    s+=glowLine(circ(92),2.6,c)+glowLine(circ(76),1.4,c);
    s+=`<g class="gspin-r"><g stroke="${c2}" stroke-width="2.6">${runes(tier===3?26:22)}</g></g>`;
    s+=`<g class="gspin">${glowLine(circ(60),2,c)+glowLine(tier===3?poly(7,58,3):star(6,58),1.8,c2)+glowLine(ticks(tier===3?14:12),1.6,c)}</g>`;
    s+=glowLine(circ(26),2,c2)+`<circle r="7" fill="${c2}" stroke="none" opacity=".75"/>`;
  }
  return s+`</g></g>`;
}
function auraMotes(A){
  const {c,c2,kind,tier}=A,n=tier===1?5:tier===2?9:12;let s=`<g class="gmotes" aria-hidden="true">`;
  for(let i=0;i<n;i++){
    const x=(150+Math.sin(i*2.4)*(tier>=2?104:84)).toFixed(1),y=(384+Math.cos(i*1.7)*10).toFixed(1),d=(i*.43%3.6).toFixed(2),dur=(2.6+(i%4)*.45).toFixed(2);
    const st=`style="animation-delay:-${d}s;animation-duration:${dur}s"`;
    const sh=kind==="ember"?`<circle r="${2+(i%3)*.7}" fill="${c}"/><circle r="${.9+(i%3)*.3}" fill="${c2}"/>`
      :kind==="flake"?`<path d="M0 -3.4 L0 3.4 M-3 -1.7 L3 1.7 M-3 1.7 L3 -1.7" stroke="${c2}" stroke-width="1.2"/>`
      :kind==="spark"?`<path d="M-2 -5 L1 -1 L-1 0 L2 5" fill="none" stroke="${i%2?c2:c}" stroke-width="1.6" stroke-linecap="round"/>`
      :kind==="smoke"?`<circle r="${5+(i%3)*2}" fill="${c}" opacity=".35"/>`
      :kind==="bubble"?`<circle r="${2+(i%3)}" fill="none" stroke="${c}" stroke-width="1.2"/><circle cx="-.8" cy="-.8" r=".7" fill="#fff"/>`
      :`<path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="${i%2?c2:c}"/>`;
    s+=`<g transform="translate(${x} ${y}) scale(1.7)"><g class="gmote${kind==="spark"?" gblink":""}" ${st}>${sh}</g></g>`;
  }
  return s+`</g>`;
}
function avFx(u,eq){
  if(eq.style==="flat")return "";
  if(eq.style==="ink")return `<filter id="${u}fx" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
<feColorMatrix in="SourceGraphic" type="saturate" values="0" result="g0"/>
<feComponentTransfer in="g0" result="g"><feFuncR type="gamma" exponent=".62"/><feFuncG type="gamma" exponent=".62"/><feFuncB type="gamma" exponent=".62"/></feComponentTransfer>
<feComponentTransfer in="g" result="p"><feFuncR type="discrete" tableValues=".1 .33 .53 .75 .95"/><feFuncG type="discrete" tableValues=".1 .32 .52 .73 .93"/><feFuncB type="discrete" tableValues=".11 .31 .5 .7 .88"/></feComponentTransfer>
<feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feGaussianBlur in="d" stdDeviation="5" result="db"/>
<feFlood flood-color="${eq.inkc||"#e8283c"}" flood-opacity=".8"/><feComposite in2="db" operator="in" result="glow"/>
<feMerge><feMergeNode in="glow"/><feMergeNode in="p"/></feMerge></filter>`;
  // Cheap on purpose (no blur or lighting): offsets of the silhouette make a warm rim on the lit (right) edge and a
  // hard shadow band on the left (the side the line art already hatches), so redrawing it every animation frame stays light on phones.
  return `<filter id="${u}fx" x="-6%" y="-4%" width="112%" height="108%" color-interpolation-filters="sRGB">
<feFlood flood-color="#fff0dc" result="warm"/><feBlend in="SourceGraphic" in2="warm" mode="multiply" result="lit"/>
<feOffset in="SourceAlpha" dx="15" dy="-5" result="so"/><feComposite in="SourceAlpha" in2="so" operator="out" result="sb"/>
<feFlood flood-color="#24183f" flood-opacity=".5"/><feComposite in2="sb" operator="in" result="sh"/>
<feOffset in="SourceAlpha" dx="-5" dy="1" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="rim"/>
<feFlood flood-color="#ffb04a" flood-opacity=".9"/><feComposite in2="rim" operator="in" result="rimc"/>
<feComposite in="lit" in2="SourceAlpha" operator="in" result="litc"/>
<feMerge><feMergeNode in="litc"/><feMergeNode in="sh"/><feMergeNode in="rimc"/></feMerge></filter>`;}
/* A rival crawler as a tarot card from the same deck as the bosses: card stock, seeded smoke, an ink hill with
   splatter, the double frame and corner pieces, and (in close-ups) a name banner. No numeral, unlike the bosses.
   Etched figure with an amber aura (red for a psycho; a psycho's card also gets darker smoke and dripping ink). */
let inkUid=0;
function inkCard(eq,o){o=o||{};const k="ik"+(++inkUid),{INK,BONE,CARD}=TC,psy=!!o.psy;
  let h=0;for(const ch of String(o.name||"x"))h=(h*31+ch.charCodeAt(0))>>>0;const seed=1+h%89;let rs=h%233280;const rnd=()=>{rs=(rs*9301+49297)%233280;return rs/233280;};
  const fig=avatarSVG(Object.assign({},eq,{bare:true,style:"ink",inkc:psy?"#e8283c":"#ff8a1f"})).replace(/^<svg[^>]*>/,"<g>").replace(/<\/svg>$/,"</g>"); // a plain group, so page CSS aimed at "svg" can't move it
  const gy=o.plate?250:268,sc=o.plate?.6:.66,fx=(100-150*sc).toFixed(1),fy=(gy-384*sc).toFixed(1);
  let splat="";for(let i=0;i<26;i++)splat+=`<circle cx="${(100+(rnd()-.5)*160).toFixed(1)}" cy="${(gy-2+(rnd()-.5)*14).toFixed(1)}" r="${(.6+rnd()*2.4).toFixed(1)}" fill="${INK}"/>`;
  let drips="";if(psy)for(let i=0;i<7;i++){const x=20+rnd()*160,l=8+rnd()*26;drips+=`<path d="M${(x-1.6).toFixed(1)} 13 L${(x-1).toFixed(1)} ${(13+l).toFixed(1)} Q${x.toFixed(1)} ${(17+l).toFixed(1)} ${(x+1).toFixed(1)} ${(13+l).toFixed(1)} L${(x+1.6).toFixed(1)} 13 Z" fill="${INK}"/>`;}
  const corner=`<path d="M13 13 L46 13 L40 17 L24 17 Q19 17 19 22 L19 40 L13 46 Z" fill="${INK}"/><path d="M22 22 L36 22 L22 36 Z" fill="${INK}"/><path d="M46 13 L52 9 L50 15 Z M13 46 L9 52 L15 50 Z" fill="${INK}"/>`;
  const name=o.plate?titleCase(o.plate).replace(/&/g,"&amp;").replace(/</g,"&lt;"):"";
  return `<svg class="inkcard" viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>
<filter id="${k}cl" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".013 .022" numOctaves="5" seed="${seed}" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="g"/><feComponentTransfer in="g"><feFuncR type="linear" slope="1.9" intercept="${psy?-.55:-.32}"/><feFuncG type="linear" slope="1.9" intercept="${psy?-.55:-.32}"/><feFuncB type="linear" slope="1.9" intercept="${psy?-.55:-.32}"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer></filter>
<filter id="${k}gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 .62"/></filter>
<radialGradient id="${k}v" cx="100" cy="140" r="150" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
<clipPath id="${k}c"><rect x="13" y="13" width="174" height="274" rx="5"/></clipPath></defs>
<rect width="200" height="300" fill="${CARD}"/><rect width="200" height="300" filter="url(#${k}gr)" opacity=".5"/>
<g clip-path="url(#${k}c)"><rect width="200" height="300" fill="#9a9a96"/><rect width="200" height="300" filter="url(#${k}cl)" opacity=".85"/>
<path d="M13 ${gy} Q100 ${gy-12} 187 ${gy} L187 300 L13 300 Z" fill="${INK}"/>${splat}
<g transform="translate(${fx} ${fy}) scale(${sc})">${fig}</g>
<rect width="200" height="300" fill="url(#${k}v)"/>${drips}</g>
<rect x="13" y="13" width="174" height="274" rx="5" fill="none" stroke="${INK}" stroke-width="3"/><rect x="17" y="17" width="166" height="266" rx="3" fill="none" stroke="${INK}" stroke-width=".9"/>
${corner}<g transform="translate(200 0) scale(-1 1)">${corner}</g><g transform="translate(0 300) scale(1 -1)">${corner}</g><g transform="translate(200 300) scale(-1 -1)">${corner}</g>
${name?`<rect x="24" y="256" width="152" height="25" rx="3" fill="#e9e8e3" stroke="${INK}" stroke-width="2.2"/><text x="100" y="273.5" text-anchor="middle" font-family="'IM Fell English',Georgia,'Times New Roman',serif" font-weight="700" font-size="${name.length>22?10.5:name.length>17?12:13.5}"${name.length>22?' textLength="142" lengthAdjust="spacingAndGlyphs"':""} fill="${INK}">${name}</text>`:""}</svg>`;}
/* Avatar backdrops per floor theme: wall/brick/floor colours, flame colours [outer, mid, core], torch glow, bokeh,
   and an optional overlay drawn over the floor (water, fog, sand, moss, a spotlight, paw prints…). */
const AV_SCENE={
  _:       {wall:"#2b2440",brick:"#3b3156",brick2:"#463a63",floor:"#221c33",stone:"#30284a",fl:["#ff8a1f","#d4ad55","#fff6c8"],gl:["#ffb54a","#ff7a1f"],bk:"#ffc46a"},
  flooded: {wall:"#18303d",brick:"#22434f",brick2:"#2b5464",floor:"#10232c",stone:"#1b3844",fl:["#3fd0ff","#a8f0ff","#ffffff"],gl:["#7fe0ff","#2a9ad8"],bk:"#9fe8ff",
    ov:`<path d="M0 360 Q40 352 80 360 T160 360 T240 360 T300 358 L300 420 L0 420 Z" fill="#3fb4e0" opacity=".38"/><path d="M20 374 q14 -6 28 0 M120 382 q16 -6 32 0 M220 372 q14 -6 28 0 M70 398 q12 -5 24 0 M190 402 q14 -5 28 0" fill="none" stroke="#c8f4ff" stroke-width="2" opacity=".6"/>`},
  market:  {wall:"#3a1f17",brick:"#4c291c",brick2:"#5e3322",floor:"#2a160e",stone:"#3a2014",fl:["#ff6a1f","#ffb23f","#fff0b0"],gl:["#ffb23f","#e8443c"],bk:"#ffb070",
    ov:`<g stroke="#111" stroke-width="2"><path d="M0 40 Q75 64 150 40 Q225 64 300 40" fill="none"/>${[40,95,150,205,260].map((x,i)=>`<rect x="${x-7}" y="${46+(i%2)*6}" width="14" height="18" rx="5" fill="${["#e8283c","#ffb23f","#e8283c","#ffb23f","#e8283c"][i]}"/>`).join("")}</g>`},
  fog:     {wall:"#2c3036",brick:"#383d44",brick2:"#434952",floor:"#1e2126",stone:"#2b2f35",fl:["#e8eef6","#ffffff","#ffffff"],gl:["#c9d6e4","#7a8a9c"],bk:"#dfe8f2",
    ov:`<g fill="#c9d2dc" opacity=".22"><ellipse cx="60" cy="330" rx="90" ry="26"/><ellipse cx="240" cy="320" rx="100" ry="30"/><ellipse cx="150" cy="364" rx="150" ry="24"/></g>`},
  speed:   {wall:"#26282e",brick:"#33363e",brick2:"#3d4049",floor:"#1a1b20",stone:"#2a2c33",fl:["#ff3a2a","#ffb23f","#ffffff"],gl:["#ff7a4a","#ff3a2a"],bk:"#ff9a7a",
    ov:`<g transform="translate(150 44)"><circle r="22" fill="#e9e8e3" stroke="#111" stroke-width="3"/><path d="M0 0 L0 -14 M0 0 L10 6" stroke="#111" stroke-width="3" stroke-linecap="round"/></g>`},
  goblins: {wall:"#212d1c",brick:"#2c3c24",brick2:"#36492c",floor:"#18200f",stone:"#24301c",fl:["#ff8a1f","#d4ad55","#fff6c8"],gl:["#ffb54a","#ff7a1f"],bk:"#d8ff8a",
    ov:`<g fill="#5a8a2a" opacity=".55">${[[24,64],[210,30],[268,250],[84,212],[160,10]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="16" ry="6"/>`).join("")}</g><g fill="#d4ad55" stroke="#111" stroke-width="1.4">${[[30,404],[262,398],[276,410]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="6" ry="3"/>`).join("")}</g>`},
  haunted: {wall:"#1c1630",brick:"#271f40",brick2:"#30274f",floor:"#120e20",stone:"#1e1832",fl:["#7dff6a","#d8ffb0","#ffffff"],gl:["#9bff8a","#5ad04a"],bk:"#c8b0ff",
    ov:`<g fill="#e8e2ff" opacity=".12"><path d="M64 70 Q74 52 84 70 L84 92 L79 87 L74 93 L69 87 L64 92 Z"/><path d="M222 44 Q234 24 246 44 L246 70 L240 64 L234 71 L228 64 L222 70 Z"/></g>`},
  showcase:{wall:"#2a1d38",brick:"#38274b",brick2:"#44305c",floor:"#1a1224",stone:"#2a1e38",fl:["#ff5fa8","#d4ad55","#ffffff"],gl:["#ff8ac8","#ff3a8a"],bk:"#ffb0e0",
    ov:`<path d="M120 0 L180 0 L250 352 L50 352 Z" fill="#fff6dc" opacity=".09"/>`},
  arena:   {wall:"#4a3822",brick:"#5a462e",brick2:"#6a5338",floor:"#7a6240",stone:"#8a7048",fl:["#ff8a1f","#d4ad55","#fff6c8"],gl:["#ffb54a","#ff7a1f"],bk:"#ffd08a",
    ov:`<path d="M0 352 L300 352 L300 420 L0 420 Z" fill="#c9a46a" opacity=".55"/><g fill="#8a6a3a" opacity=".6">${[[40,380],[120,396],[210,384],[270,404],[80,410]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="10" ry="2.4"/>`).join("")}</g>`},
  library: {wall:"#2c1f15",brick:"#3a291c",brick2:"#463223",floor:"#1f150e",stone:"#2c1e14",fl:["#ffb23f","#ffe08a","#ffffff"],gl:["#ffd08a","#e8943c"],bk:"#ffe0a0",
    ov:`<g stroke="#111" stroke-width="2">${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${100+i*13}" y="${20+(i%3)*2}" width="11" height="${30-(i%3)*2}" fill="${["#7a2a2a","#2a4a7a","#3a6a3a","#8a6a2a"][i%4]}"/>`).join("")}<path d="M96 52 L206 52" stroke-width="4"/></g>`},
  petday:  {wall:"#33263a",brick:"#44324d",brick2:"#503c5a",floor:"#241a2a",stone:"#32263a",fl:["#ff8a1f","#d4ad55","#fff6c8"],gl:["#ffb54a","#ff7a1f"],bk:"#ffc0e0",
    ov:`<g fill="#d8cfc0" opacity=".5">${[[60,372],[78,388],[230,380],[246,396],[150,408]].map(([x,y])=>`<g transform="translate(${x} ${y})"><ellipse rx="5" ry="4"/><circle cx="-5" cy="-6" r="2"/><circle cx="0" cy="-8" r="2"/><circle cx="5" cy="-6" r="2"/></g>`).join("")}</g>`}};
function avScene(){try{const th=player&&player.boss&&themeOf(player);return th&&AV_SCENE[th.id]?th.id:"_";}catch(e){return "_";}}
/* ---------- Race and class looks (v3.21.0) ----------
   A race reshapes the crawler: its own skin range (your Skin choice picks a shade within it), ears, face features,
   things on top of the head and a tail or wind-up key behind. Hair, face style, outfit and gear stay yours.
   Humans (and anyone before Floor 3) look exactly as built. A class adds one sash with a medallion. */
const mixHex=(a,b,t)=>{const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16),c=sh=>Math.round(((A>>sh)&255)*(1-t)+((B>>sh)&255)*t);
  return "#"+[c(16),c(8),c(0)].map(v=>v.toString(16).padStart(2,"0")).join("");};
const RACE_LOOK={
  goblin:{sk:["#a6e07c","#3f7a2e"],eye:"#f2d63a"},
  ogre:  {sk:["#c9c99a","#6f7448"]},
  shroom:{sk:["#f6ecdd","#b9a283"],cap:true},
  elf:   {glow:"#9ff5ff",eye:"#3fe0d0"},
  rat:   {sk:["#cbbfb3","#5e524a"],beady:true},
  golem: {sk:["#e6b95a","#8a6230"],eye:"#ffcf4a",lit:true},
  imp:   {sk:["#f2705e","#8e2a28"],eye:"#d4ad55"},
  troll: {sk:["#9fcab2","#3f6a58"]},
  hollow:{sk:["#f6f0de","#c8bb98"],skull:true}};
const CAPC=["#d8483a","#b5653a","#e0a03a","#c23a2e","#8f7aa8","#e86aa8","#4aa0d8","#5aa86a"];
/* The skin tone for a race: your Skin choice (0 lightest to 5 deepest) picks a point in the race's range. */
function raceSkin(race,i){const R=RACE_LOOK[race];if(!R||!R.sk)return null;return mixHex(R.sk[0],R.sk[1],Math.max(0,Math.min(5,i|0))/5);}
const mirX=x=>`<g transform="translate(300 0) scale(-1 1)">${x}</g>`;
/* Ears (drawn before the head, so the head overlaps their roots). Returns null to keep the human ears. */
function raceEars(race,c){const {sh,ln,SK,SKD}=c,both=x=>x+mirX(x);
  if(race==="elf")return both(sh("M122 80 Q104 70 90 52 Q100 86 120 106 Z",SK)+ln("M118 86 Q106 76 98 64",1.8,SKD));
  if(race==="goblin")return both(sh("M122 84 Q96 72 70 66 Q84 90 96 100 Q108 106 122 106 Z",SK)+ln("M118 90 Q98 84 82 74 M112 100 Q102 96 96 92",1.8,SKD));
  if(race==="imp")return both(sh("M122 84 Q108 78 100 66 Q104 92 120 104 Z",SK));
  if(race==="troll")return both(sh("M120 84 Q96 88 90 120 Q106 116 120 104 Z",SK)+ln("M114 92 Q102 100 98 112",1.8,SKD));
  if(race==="rat")return "";
  if(race==="golem")return both(sh("M108 82 L120 82 L120 108 L108 108 Z","#8a8f9c")+`<circle cx="114" cy="88" r="2.4" fill="#d6dae2" stroke-width="1.4"/><circle cx="114" cy="102" r="2.4" fill="#d6dae2" stroke-width="1.4"/>`);
  if(race==="shroom"||race==="hollow")return "";
  return null;
}
/* Face features, drawn over the mouth and under scars and eyewear. */
function raceFace(race,c){const {sh,ov,ln,SK,SKD,FEM}=c,both=x=>x+mirX(x);
  if(race==="goblin")return sh("M146 96 Q164 104 174 116 Q160 116 147 111 Z",SK)+ln("M150 106 Q156 110 162 112",1.6,SKD);
  if(race==="ogre")return ln("M124 78 Q150 70 176 78",3,SKD)+both(sh("M137 125 L133 109 L142 122 Z",BONE,` stroke-width="2.2"`));
  if(race==="troll")return sh("M142 98 Q150 92 158 98 Q164 112 150 116 Q136 112 142 98 Z",SK)
    +both(sh("M135 127 L130 106 L142 123 Z",BONE,` stroke-width="2.4"`))
    +[[126,70,2.6],[172,112,2.2],[128,116,1.8],[168,66,2]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${SKD}" stroke-width="1.2"/>`).join("");
  if(race==="rat")return sh("M144 104 L156 104 L150 112 Z","#f08a9a",` stroke-width="2"`)
    +sh("M145 122 L155 122 L155 131 L145 131 Z",BONE,` stroke-width="2"`)+ln("M150 122 L150 131",1.4)
    +both(ln("M140 108 L114 102 M140 112 L112 114 M141 116 L116 124",1.6,"rgba(17,17,17,.75)"));
  if(race==="imp")return both(sh("M141 121 L144 129 L146 121 Z",BONE,` stroke-width="1.4"`));
  if(race==="golem")return ln("M150 42 L150 64 M122 116 Q150 132 178 116",1.8,SKD)
    +[[124,100],[176,100],[150,52],[130,72],[170,72]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4" fill="#d6dae2" stroke-width="1.4"/>`).join("");
  if(race==="hollow")return sh("M146 102 Q150 96 154 102 L150 110 Z",INK,` stroke-width="1"`)
    +ln("M137 121 L163 121",2.4)+ln("M141 118 L141 125 M146 118 L146 126 M150 118 L150 126 M154 118 L154 126 M159 118 L159 125",1.6)
    +both(ln("M122 104 Q128 112 138 112",1.6,SKD));
  if(race==="shroom")return both(`<circle cx="126" cy="108" r="4" fill="#f4a3b0" opacity=".7" stroke="none"/>`);
  return "";
}
/* On top of the head, after the hair and under any headgear. */
function raceTop(race,c){const {sh,ov,ln,SK,SKD,showHair,capC}=c,both=x=>x+mirX(x);
  if(race==="rat")return both(`<circle cx="117" cy="46" r="17" fill="${SK}"/><circle cx="117" cy="47" r="9.5" fill="#f0a4ae" stroke-width="2"/>`); // round ears sit on top of the hair
  if(race==="imp"){const H=darker(SK,.55);return both(sh("M130 52 Q118 32 110 16 Q128 26 140 48 Z",H)+ln("M124 40 L131 37 M118 30 L124 27",1.4,"rgba(255,255,255,.35)"));}
  if(race==="shroom"&&showHair){const C=capC,spots=[[130,34,6],[158,28,7],[178,48,5],[114,54,4.5],[146,52,4]];
    return sh("M98 78 Q96 24 150 18 Q204 24 202 78 Q178 64 150 66 Q122 64 98 78 Z",C)
      +ov("M98 78 Q96 24 150 18 Q122 30 118 70 Q108 72 98 78 Z","rgba(26,12,52,.2)")
      +spots.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6e6" stroke-width="1.6"/>`).join("")
      +ln("M112 72 Q150 62 188 72",1.6,darker(C,.6));}
  return "";
}
/* Behind the legs: a tail, or a wind-up key in the golem's back. */
function raceBack(race,c){const {tube,sh,SK}=c;
  if(race==="rat")return tube("M168 286 Q232 296 230 336 Q228 368 262 370",7,"#e8a0a8");
  if(race==="imp")return tube("M168 286 Q230 290 226 330 Q222 354 244 356",7,SK)+sh("M240 348 L262 352 L246 368 Z",darker(SK,.6));
  if(race==="golem")return sh("M190 192 L226 192 L226 202 L190 202 Z","#8a8f9c")+`<ellipse cx="236" cy="184" rx="12" ry="9" fill="#c9cdd6"/><ellipse cx="236" cy="210" rx="12" ry="9" fill="#c9cdd6"/>`;
  return "";
}
/* Class sash: one band from the right shoulder to the left hip (the other way from bandolier belts), with a medallion that names the class at a glance. */
const CLASS_LOOK={berserker:["#c4282e"],necro:["#5a2a7a"],monk:["#e07a1f"],rogue:["#2e2f3a"],paladin:["#e9e4d4"],warlock:["#7a3fd0"],
  druid:["#3f8a3a"],ranger:["#2f6a4a"],hunter:["#7a4a26"],bard:["#d23f9a"],cleric:["#4aa0d8"]};
function classIcon(cls){
  const I=INK,g=(d,f,w)=>`<path d="${d}" fill="${f||"none"}" stroke="${I}" stroke-width="${w||1.6}"/>`;
  return {berserker:g("M150 196 Q157 202 155 208 Q153 212 150 212 Q146 212 145 207 Q145 202 150 196 Z","#ff7a1f"),
    necro:`<circle cx="150" cy="202" r="5" fill="${BONE}" stroke="${I}" stroke-width="1.4"/><rect x="147" y="205" width="6" height="4" fill="${BONE}" stroke="${I}" stroke-width="1.2"/><circle cx="148" cy="202" r="1.3" fill="${I}"/><circle cx="152" cy="202" r="1.3" fill="${I}"/>`,
    monk:`<circle cx="150" cy="204" r="3.6" fill="#d4ad55" stroke="${I}" stroke-width="1.4"/>`+g("M150 195 L150 197.5 M150 210.5 L150 213 M141 204 L143.5 204 M156.5 204 L159 204 M144 198 L145.8 199.8 M154.2 208.2 L156 210 M156 198 L154.2 199.8 M145.8 208.2 L144 210",null,1.4),
    rogue:g("M150 195 L152 205 L148 205 Z","#d6dae2",1.2)+g("M145 205 L155 205 M150 205 L150 212",null,2),
    paladin:g("M144 197 L156 197 L156 203 Q156 209 150 212 Q144 209 144 203 Z","#3a6fd8")+g("M150 199 L150 209 M146 203 L154 203",null,1.4),
    warlock:`<circle cx="150" cy="204" r="6" fill="${BONE}" stroke="${I}" stroke-width="1.4"/>`+g("M150 204 L150 200 M150 204 L153 206",null,1.4),
    druid:g("M144 211 Q143 198 157 196 Q158 209 144 211 Z","#7dd66a")+g("M145 210 Q150 204 155 198",null,1.2),
    ranger:`<circle cx="150" cy="204" r="6" fill="${BONE}" stroke="${I}" stroke-width="1.4"/><circle cx="150" cy="204" r="3.2" fill="${RED}" stroke="${I}" stroke-width="1.2"/><circle cx="150" cy="204" r="1" fill="${I}"/>`,
    hunter:`<circle cx="150" cy="204" r="6" fill="#d4ad55" stroke="${I}" stroke-width="1.4"/><circle cx="150" cy="204" r="3.4" fill="none" stroke="#b8862a" stroke-width="1.4"/>`,
    bard:`<ellipse cx="147" cy="209" rx="3.2" ry="2.4" fill="${I}"/>`+g("M150 209 L150 197 Q154 199 156 202",null,1.8),
    cleric:g("M148 197 h4 v5 h5 v4 h-5 v5 h-4 v-5 h-5 v-4 h5 Z",BONE,1.2)}[cls]||"";
}
function classSash(cls,u,torso){const L=CLASS_LOOK[cls];if(!L)return "";const C=L[0],D=darker(C,.62);
  return `<defs><clipPath id="${u}sc"><path d="${torso}"/></clipPath></defs><g clip-path="url(#${u}sc)" class="sash">`
    +`<path d="M196 154 L176 146 L102 252 L122 262 Z" fill="${C}"/><path d="M190 156 L182 152 L112 254 L120 258 Z" fill="${D}" stroke="none" opacity=".35"/></g>`
    +`<g transform="translate(16 -22)"><circle cx="150" cy="204" r="11" fill="#d4ad55" stroke-width="3"/><circle cx="150" cy="204" r="8.4" fill="${D}" stroke="none"/>${classIcon(cls)}</g>`;
}
function avatarSVG(eq){
  /* Comic hero in a torchlit dungeon. Heroic proportions: big head and hands, broad shoulders,
     thick limbs drawn as outlined tubes. Starts in a ratty T-shirt, jeans and bare feet; gear layers on top. */
  const u="av"+(++avUid);
  const HA=`url(#${u}a)`,HB=`url(#${u}b)`,MAIL=`url(#${u}m)`;
  const sh=(d,f,extra)=>`<path d="${d}" fill="${f}"${extra||""}/>`;
  const ov=(d,f)=>`<path d="${d}" fill="${f}" stroke="none"/>`;
  const ln=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c||INK}" stroke-width="${w}"/>`;
  const SHADE="rgba(26,12,52,.26)",SHON=eq.style!=="flat";
  const tube=(d,w,c)=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w+8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`+(SHON&&w>=18?`<path d="${d}" transform="translate(${(-w*.16).toFixed(1)} ${(w*.16).toFixed(1)})" fill="none" stroke="${SHADE}" stroke-width="${(w*.42).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`:"")+``;
  const now=Date.now();
  const calm=eq.style==="ink"||typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches; // ink cards are printed: still
  // Magical items draw as their base item plus an effect; rings show on the right fist.
  const _wI=ITEMS.find(i=>i.id===eq.weapon),_aI=ITEMS.find(i=>i.id===eq.armor),_rI=ITEMS.find(i=>i.id===eq.ring);
  const MW=_wI&&_wI.magic||null,MA=_aI&&_aI.magic||null;
  const armor=_aI&&_aI.base||eq.armor||null,weapon=_wI&&_wI.base||eq.weapon||null,head=artOf(eq.head)||null,cape=CAPES[eq.cape]||null;
  const _hI=itemOf(eq.head),_cI=itemOf(eq.cape),_gI=itemOf(eq.gloves);
  const LK=Object.assign({},LOOK_DEFAULT,eq.look||{});
  const PZ=eq.pose||LK.pose||"ready",EX=EXPRS[eq.expr]||null;if(EX)Object.assign(LK,EX);const PR=eq.expr==="unhinged"?.45:1;
  const RACE=RACE_LOOK[eq.race]?eq.race:null,RL=RACE?RACE_LOOK[RACE]:null;if(RL&&RL.cap)LK.hair="_cap"; // the mushroom cap takes the hair's place
  const SKIN=raceSkin(RACE,LK.skin)||SKINS[LK.skin]||SKINS[1],HAIR=(HAIRC[LK.hc]||HAIRC[0])[0],FEM=LK.face==="f",CURVY=LK.body==="curvy";
  const RSKD=darker(SKIN,.7),RC={sh,ov,ln,tube,SK:SKIN,SKD:RSKD,FEM,capC:CAPC[(LK.hc|0)%CAPC.length]};
  const BWID=BODY_W[LK.body]||1,LEGT=LEG_W[LK.body]||30;
  const TEEC=pal(TEES,LK.tee),PANTS=pal(PANTSC,LK.pants),PSEAM=darker(PANTS,.62),SHOE=pal(SHOEC,LK.shoes);
  const narrow=BWID!==1?`<g transform="translate(150 0) scale(${BWID} 1) translate(-150 0)">`:`<g>`;
  // The dungeon behind the crawler matches the floor theme (walls, floor, torch flames, a little set dressing).
  const SCN=AV_SCENE[eq.scene!==undefined?eq.scene:avScene()]||AV_SCENE._;
  const WALL=SCN.wall,BRICK=SCN.brick,BRICK2=SCN.brick2,FLOOR=SCN.floor,STONE=SCN.stone,FXON=eq.style!=="flat";
  let s=`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" style="--ph:-${now%6000}ms;--ph2:-${now%14000}ms"><defs>
<pattern id="${u}a" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"></pattern>
<pattern id="${u}b" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"></pattern>
<pattern id="${u}d" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"></pattern>
<pattern id="${u}m" width="8" height="7" patternUnits="userSpaceOnUse"><rect width="8" height="7" fill="#c3c9d4"/><path d="M0 3.5 Q4 -1 8 3.5 M-4 7 Q0 2.5 4 7 M4 7 Q8 2.5 12 7" fill="none" stroke="${INK}" stroke-width="1.2"/></pattern>
<radialGradient id="${u}gl" cx="46" cy="150" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${SCN.gl[0]}" stop-opacity=".75"/><stop offset=".35" stop-color="${SCN.gl[1]}" stop-opacity=".32"/><stop offset="1" stop-color="#ff7a1f" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}gr" cx="254" cy="150" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${SCN.gl[0]}" stop-opacity=".75"/><stop offset=".35" stop-color="${SCN.gl[1]}" stop-opacity=".32"/><stop offset="1" stop-color="#ff7a1f" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}la" cx="150" cy="220" r="170" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d4ad55" stop-opacity=".32"/><stop offset="1" stop-color="#d4ad55" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}v" cx="150" cy="200" r="250" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<filter id="${u}bl" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="${u}bl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="${u}dof" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>${avFx(u,eq)}
</defs><!--bg0--><rect x="0" y="0" width="300" height="420" fill="#2b2440"/><g class="dungeon" filter="url(#${u}dof)">`;
  // Stone wall: staggered bricks, a few lighter ones near the torches
  s+=`<rect x="0" y="0" width="300" height="420" fill="${WALL}"/><g stroke="${INK}" stroke-width="3" stroke-linejoin="round">`;
  for(let row=0,y=-6;y<350;row++,y+=30){
    for(let x=(row%2?-36:-8),i=0;x<300;x+=56,i++){
      const near=Math.min(Math.hypot(x+26-46,y+14-150),Math.hypot(x+26-254,y+14-150))<95;
      const w=50+((row*7+i*3)%3)*2,h=24;
      s+=`<rect x="${x+3}" y="${y+3}" width="${w}" height="${h}" rx="3" fill="${near?BRICK2:BRICK}"/>`;
      if((row*5+i*11)%7===0)s+=ln(`M${x+12} ${y+10} l8 6 l6 -3`,1.6);
    }
  }
  s+=`</g>`;
  // Floor flagstones
  s+=`<path d="M0 352 L300 352 L300 420 L0 420 Z" fill="${FLOOR}" stroke="${INK}" stroke-width="3"/>`;
  s+=`<g stroke="${INK}" stroke-width="2.4" fill="${STONE}">`+["M0 358 L64 356 L58 384 L0 386 Z","M70 356 L150 355 L148 382 L64 384 Z","M156 355 L232 356 L238 384 L154 382 Z","M238 356 L300 358 L300 386 L244 384 Z",
    "M0 392 L54 390 L46 420 L0 420 Z","M60 390 L146 388 L144 420 L52 420 Z","M152 388 L240 390 L248 420 L150 420 Z","M246 390 L300 392 L300 420 L254 420 Z"].map(d=>`<path d="${d}"/>`).join("")+`</g>`;
  // Dot shading over the whole set, then torchlight on top
  s+=`<rect x="0" y="0" width="300" height="420" fill="url(#${u}d)"/>`;
  s+=`<g class="torchglow"><rect x="0" y="0" width="300" height="420" fill="url(#${u}gl)"/><rect x="0" y="0" width="300" height="420" fill="url(#${u}gr)"/></g>`;
  // Torches in iron sconces
  const torch=(x)=>`<g stroke="${INK}" stroke-width="3" stroke-linejoin="round">${sh(`M${x-4} 160 L${x+4} 160 L${x+3} 206 L${x-3} 206 Z`,"#7a4a26")}${sh(`M${x-12} 150 L${x+12} 150 L${x+8} 164 L${x-8} 164 Z`,"#5b5f6e")}${sh(`M${x-16} 196 L${x+16} 196 L${x+16} 202 L${x-16} 202 Z`,"#5b5f6e")}</g>
    <g class="flame" style="transform-origin:${x}px 150px">${sh(`M${x} 102 Q${x+18} 124 ${x+13} 140 Q${x+10} 152 ${x} 152 Q${x-10} 152 ${x-13} 140 Q${x-16} 122 ${x} 102 Z`,SCN.fl[0],` stroke="${INK}" stroke-width="3"`)}${ov(`M${x} 118 Q${x+9} 132 ${x+6} 142 Q${x} 150 ${x-6} 142 Q${x-8} 132 ${x} 118 Z`,SCN.fl[1])}${ov(`M${x} 132 Q${x+4} 140 ${x} 147 Q${x-4} 140 ${x} 132 Z`,SCN.fl[2])}</g>`;
  s+=torch(46)+torch(254);
  // Out-of-focus torchlight: soft bokeh discs drifting in the blurred background
  s+=[[30,118,10,.35],[62,176,7,.25],[268,112,11,.35],[236,182,6,.22],[46,226,5,.18],[256,238,8,.2],[150,60,6,.12],[96,86,4,.15],[206,80,5,.15]].map(([x,y,r,o],i)=>`<circle class="bokeh" style="animation-delay:-${(i*.7).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="${SCN.bk}" opacity="${o}"/>`).join("");
  s+=(SCN.ov||"")+`<ellipse cx="150" cy="384" rx="82" ry="12" fill="#000" opacity=".45"/></g><!--bg1-->`;

  const GA=eq.style!=="ink"&&!eq.bare?gearAura(eq):null;if(GA)s+=auraFloor(GA,u);
  if(MA==="radiant")s+=`<ellipse class="mf-aura" cx="150" cy="220" rx="96" ry="160" fill="#d4ad55" opacity=".5" filter="url(#${u}bl2)"/>`;
  const INKS=eq.style==="ink";if(INKS)s+=`<g filter="url(#${u}fx)">`; // ink cards are still, so the cape goes in the etching too
  // Cape behind the figure
  const CL="M110 130 Q90 260 74 376 L226 376 Q210 260 190 130 Z",CLS="M110 130 Q90 260 74 376 L110 376 Q112 260 124 136 Z";
  const wave=(a,b)=>calm?"":`<animate attributeName="d" dur="5s" begin="-${(now%5000)/1000}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" values="${a};${b};${a}"/>`;
  const CLA="M110 130 Q82 262 62 371 L218 381 Q213 262 190 130 Z",CLB="M110 130 Q96 258 84 381 L238 371 Q205 258 190 130 Z";
  const CLSA="M110 130 Q82 262 62 371 L102 377 Q110 262 124 136 Z",CLSB="M110 130 Q96 258 84 381 L118 375 Q114 258 124 136 Z";
  const cloth=(f)=>`<path d="${CL}" fill="${f}">${wave(CLA,CLB)}</path>`, shade=()=>`<path d="${CLS}" fill="${HA}" stroke="none">${wave(CLSA,CLSB)}</path>`;
  const capeAt=s.length;
  s+=`<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(150 22) scale(1.22 .76) translate(-150 41)"><g class="capebr"><g class="cape">`;
  if(CAPE_STYLE[eq.cape])s+=capeArt(CAPE_STYLE[eq.cape],cloth,shade,u);
  s+=`</g></g></g>`;
  if(_cI&&_cI.tint)s=s.slice(0,capeAt)+tintStr(s.slice(capeAt),_cI.tint);
  // The figure from here on is lit (cel) or etched (ink) by avFx. The swaying cape stays outside the filter (it has
  // its own shading), so its animation doesn't re-run the filter every frame.
  if(!INKS)s+=FXON?`<g filter="url(#${u}fx)">`:`<g>`;

  // Out of the battle pose, a weapon that isn't in hand goes behind the whole body (drawn before the legs, so nothing
  // passes in front of them): slung on the back with the hilt over the right shoulder. (A two-handed weapon in the
  // victory pose is in hand, resting on the right shoulder: it's drawn with the arms, in front, under the fist.)
  const shoulderW=()=>{let wb=weaponUpright(weapon,MW,u);if(_wI&&_wI.tint)wb=tintStr(wb,_wI.tint);return {wb,sc2:weapon==="l4"?.66:(WEAPON_SCALE[weapon]||.74)};};
  if(weapon&&PZ!=="ready"&&PZ!=="victory"){const {wb,sc2}=shoulderW();
    s+=`<g transform="translate(206 128) rotate(205) scale(${ONE_HANDED.has(weapon)?.9:sc2*1.05})">${wb}</g>`;}
  if(RACE)s+=raceBack(RACE,RC); // tail or wind-up key, behind the legs
  // Legs: jeans tubes, hips, belt, then bare feet or boots
  const STANCE=PZ==="ready"&&!!weapon&&!ONE_HANDED.has(weapon); // two-handed: feet apart, knees bent
  if(STANCE){
    s+=tube("M136 280 L114 326 L106 364",LEGT,PANTS)+tube("M164 280 L190 326 L196 364",LEGT,PANTS);
    s+=ov("M118 296 L128 300 L104 360 L96 356 Z",HB)+ln("M108 326 Q114 332 121 328 M184 328 Q190 332 197 326",2,PSEAM);
  }else{
    s+=tube("M134 280 L130 330 L128 364",LEGT,PANTS)+tube("M166 280 L170 330 L172 364",LEGT,PANTS);
    s+=ov("M116 300 L126 300 L122 362 L114 362 Z",HB)+ov("M186 300 L176 300 L178 362 L186 362 Z",HB);
    s+=ln("M128 332 Q132 336 136 332 M164 332 Q168 336 172 332",2,PSEAM);
  }
  {const hx=(BWID-1)*40;
  s+=sh(CURVY?"M114 248 L186 248 L196 296 L150 304 L104 296 Z":`M${112-hx} 248 L${188+hx} 248 L${192+hx} 296 L150 304 L${108-hx} 296 Z`,PANTS)+ov(`M${112-hx} 248 L128 248 L124 300 L${108-hx} 296 Z`,HB)+ln("M150 262 L150 300",2,PSEAM);}
  s+=avatarBelt(eq.belt,sh,ln,"under");
  const shoe=(x,dir)=>sh(`M${x-22*dir} 372 Q${x-24*dir} 356 ${x-8*dir} 354 L${x+10*dir} 356 Q${x+30*dir} 364 ${x+30*dir} 376 L${x-22*dir} 376 Z`,SHOE)+sh(`M${x-24*dir} 376 L${x+31*dir} 376 L${x+31*dir} 384 L${x-24*dir} 384 Z`,INK)+ln(`M${x-10*dir} 366 Q${x+6*dir} 360 ${x+20*dir} 368`,4,LK.shoes==="red"?BONE:RED);
  // Bare feet until the crawler finds boots: a short ankle under the jeans cuff, a foot and four little toes
  const SKD=darker(SKIN,.78),bare=(x,dir)=>{const lx=x-4*dir;return sh(`M${lx-10} 360 L${lx+10} 360 L${lx+11} 370 L${lx-11} 370 Z`,SKIN)
    +sh(`M${x-20*dir} 382 Q${x-24*dir} 368 ${x-10*dir} 366 L${x+8*dir} 368 Q${x+26*dir} 372 ${x+28*dir} 380 Q${x+28*dir} 384 ${x+24*dir} 384 L${x-16*dir} 384 Q${x-21*dir} 384 ${x-20*dir} 382 Z`,SKIN)
    +[0,1,2,3].map(i=>`<ellipse cx="${x+(26-i*5.5)*dir}" cy="${381-i*.6}" rx="${(3.4-i*.4).toFixed(1)}" ry="${(3-i*.3).toFixed(1)}" fill="${SKIN}" stroke="${INK}" stroke-width="1.6"/>`).join("")
    +ln(`M${x-14*dir} 378 Q${x-6*dir} 380 ${x+2*dir} 378`,1.6,SKD);};
  const _bI=itemOf(eq.boots);
  const _bare=_bI?"":STANCE?bare(102,-1)+bare(200,1):bare(124,-1)+bare(176,1);
  // stance shins run knee (114,326)→ankle (106,364) and (190,326)→(196,364): skew the boots to match
  s+=_bI?(STANCE?bootArt(102,-1,_bI,u,-11.9)+bootArt(200,1,_bI,u,9):bootArt(124,-1,_bI,u)+bootArt(176,1,_bI,u)):_bare;

  s+=`<g class="upper"${PZ==="hurt"?` transform="rotate(-5 150 262)"`:""}><g class="breathe">`+narrow;
  // Torso
  const TORSO="M100 150 Q150 136 200 150 L194 212 Q188 240 186 262 L114 262 Q112 240 106 212 Z";
  const TORSOS="M100 150 Q118 144 130 146 Q122 200 128 262 L114 262 Q112 240 106 212 Z";
  const AS=ARMOR_STYLE[armor]||null;
  const acol=c=>c==="TEE"?TEEC:c==="MAIL"?MAIL:c;
  const sleeve=AS&&AS.sleeve?acol(AS.sleeve):TEEC;
  const armBack=AS&&AS.arm?acol(AS.arm):SKIN;
  // Weapon pose (battle-ready, weapon held out in front, tip up and away from the body):
  //  one-handed (table leg, longsword): right hand low at the hip, left arm free;
  //  two-handed swords: both hands low on the grip near the pommel; axe: hands spread along the long haft.
  // a = anchor (lower hand), g = tilt from vertical, h = how far up the grip the upper hand sits, re/le = elbows.
  // Weapon pose: a high guard. Hands up beside the right side of the jaw, pommel up and to the right,
  // blade running across in front of the body and down to the left; feet apart, knees bent.
  // a = pommel-side (right) hand, g = rotation of the upright drawing, h = distance to the left hand along the grip
  // (0 = one-handed: the left fist comes up as a guard instead), re/le = elbows, lh = left fist when one-handed.
  const POSE=!weapon||PZ!=="ready"?null:ONE_HANDED.has(weapon)?{a:[190,242],g:-38,h:0,re:[212,206],one:true}
    // Two-handed weapons: point straight down between the feet, pommel at the belly, both hands stacked on the grip.
    :weapon==="l4"?{a:[150,214],g:180,h:44,sc:.66,re:[220,208],le:[82,212]}:{a:[150,218],g:180,h:30,sc:WEAPON_SCALE[weapon]||.74,re:[220,208],le:[82,212]};
  // One-handed: relaxed stance, weapon held low in the right hand and angled across the chest, left arm at the side.
  const ARMS=PZ==="ready"&&(!POSE||POSE.one);
  const RA=POSE&&POSE.one?"M194 162 L212 206":"M194 162 L214 212 L210 262";
  const LA="M108 162 L88 212 L90 262";
  // Arms (behind torso edge): skin tubes, then sleeves
  if(ARMS){
  s+=tube(LA,24,armBack)+tube(RA,24,armBack);
  s+=tube("M108 160 L96 192",28,sleeve)+tube("M194 160 L206 192",28,sleeve);
  }
  if(armor==="l5"&&ARMS){for(const [x,y] of [[98,186],[92,206],[90,226],[210,186],[214,206]])s+=`<circle cx="${x}" cy="${y}" r="2.6" fill="${BONE}" stroke="none"/>`;}
  // Shirt or armor
  if(!armor||(AS&&AS.tee)){
    const TEEL=darker(TEEC,.55),hem=LK.print==="ratty";
    s+=sh(hem?TORSO.replace("L186 262 L114 262","L186 262 L178 258 L170 266 L162 259 L150 267 L140 259 L130 266 L122 258 L114 262"):TORSO,TEEC)+ov(TORSOS,HB)+(SHON?ov(TORSOS,SHADE):"");
    s+=sh("M132 146 Q150 166 168 146",TEEC)+ln("M130 146 Q150 170 170 146",4);
    if(LK.body==="round")s+=sh("M110 202 Q94 236 114 263 L186 263 Q206 236 190 202 Q150 222 110 202 Z",TEEC)+ov("M110 202 Q94 236 114 263 L126 263 Q112 236 118 206 Z",HB)+ln("M148 246 Q150 250 152 246",1.8,TEEL);
    // Pecs and a hint of abs under the tee (stronger on a muscular build)
    if(LK.body==="muscular")s+=ln("M118 182 Q134 198 149 186 M151 186 Q166 198 182 182",3)+ln("M150 196 L150 244",1.8)+ln("M137 210 Q143 214 148 211 M152 211 Q157 214 163 210 M138 226 Q143 230 148 227 M152 227 Q157 230 162 226",1.6)+ln("M110 166 Q118 160 126 166 M174 166 Q182 160 190 166",2);
    else if(LK.body!=="round")s+=CURVY?ln("M118 172 Q130 198 148 188 M152 188 Q170 198 182 172",2.2)+ln("M128 228 Q150 236 172 228",1.4):ln("M124 186 Q138 194 148 186 M152 186 Q162 194 176 186",2)+ln("M150 200 L150 236",1.6);
    // Shirt print
    if(hem){s+=`<ellipse cx="170" cy="222" rx="10" ry="8" fill="${STAIN}" stroke="none" opacity=".85"/><ellipse cx="177" cy="212" rx="3.4" ry="2.8" fill="${STAIN}" stroke="none" opacity=".85"/>`;
      s+=sh("M128 214 l5 -6 l6 4 l4 -5 l4 7 l-5 6 l-7 -1 l-5 2 Z",INK);}
    const PK=LK.tee==="black"||LK.tee==="navy"?BONE:INK;
    if(LK.print==="skull")s+=`<g transform="translate(150 212)">`+sh("M-14 -2 Q-15 -20 0 -21 Q15 -20 14 -2 Q14 6 8 8 L8 14 L-8 14 L-8 8 Q-14 6 -14 -2 Z",PK===BONE?BONE:"#f5f0e0",` stroke="${INK}" stroke-width="2.4"`)+`<circle cx="-6" cy="-5" r="4.4" fill="${INK}" stroke="none"/><circle cx="6" cy="-5" r="4.4" fill="${INK}" stroke="none"/>`+ov("M0 2 L3 7 L-3 7 Z",INK)+ln("M-4 10 L-4 14 M0 10 L0 14 M4 10 L4 14",1.4)+`</g>`;
    if(LK.print==="bolt")s+=sh("M156 182 L136 214 L150 214 L142 242 L166 204 L152 204 L160 182 Z","#d4ad55",` stroke="${INK}" stroke-width="2.4"`);
    if(LK.print==="heart")s+=sh("M150 238 Q120 216 126 198 Q132 184 150 198 Q168 184 174 198 Q180 216 150 238 Z",LK.tee==="red"||LK.tee==="pink"?BONE:RED,` stroke="${INK}" stroke-width="2.4"`);
    if(LK.print==="stripes"){s+=`<defs><clipPath id="${u}tc"><path d="${TORSO}"/></clipPath></defs><g clip-path="url(#${u}tc)">`;for(let y=176;y<=254;y+=16)s+=`<rect x="96" y="${y}" width="108" height="7" fill="${LK.tee==="white"?"#2c3f7a":TEEL}" stroke="none"/>`;s+=`</g>`;}
  }
  if(AS)s+=armorBase(AS,u,TEEC)+armorDetail(AS,u,MA);
  s+=avatarBelt(eq.belt,sh,ln,"over");
  if(eq.cls)s+=classSash(eq.cls,u,TORSO);
  if(cape==="royal")s+=sh("M98 140 Q150 160 202 140 L206 154 Q150 176 94 154 Z",BONE)+ov("M114 150 l2 6 l-4 0 Z",INK)+ov("M138 158 l2 6 l-4 0 Z",INK)+ov("M162 158 l2 6 l-4 0 Z",INK)+ov("M186 150 l2 6 l-4 0 Z",INK);
  if(cape==="crimson"||cape==="midnight"||CAPE_STYLE[eq.cape])s+=`<circle cx="114" cy="150" r="6" fill="#d4ad55"/><circle cx="186" cy="150" r="6" fill="#d4ad55"/>`;

  s+=`</g>`;
  const showHair=!HIDES_HAIR.has(head);
  if(LK.hair==="long")s+=sh("M112 72 Q106 36 150 32 Q194 36 188 72 L198 166 Q176 152 160 156 L150 132 L140 156 Q124 152 102 166 Z",HAIR)+ln("M120 100 Q114 130 112 158 M180 100 Q186 130 188 158",1.6,"rgba(255,255,255,.3)");
  if(LK.hair==="ponytail"&&showHair)s+=sh("M174 50 Q210 58 204 112 Q200 136 188 146 Q196 112 182 74 Z",HAIR)+`<rect x="176" y="52" width="10" height="10" rx="2" fill="${RED}" transform="rotate(30 181 57)"/>`;
  if(RL&&RL.glow&&!INKS)s+=`<ellipse cx="150" cy="90" rx="62" ry="58" fill="${RL.glow}" opacity=".32" filter="url(#${u}bl2)"/>`; // the lantern elf's glow
  // Neck and head: a big comic head, square-jawed or soft-featured
  s+=sh("M134 120 L166 120 L170 150 L130 150 Z",SKIN)+ov("M134 120 L146 120 L144 150 L130 150 Z",HB);
  if(SHON)s+=`<ellipse cx="150" cy="140" rx="20" ry="8" fill="${SHADE}" stroke="none"/>`; // the chin's shadow on the neck
  if(head!=="h1"){
    const REARS=RACE?raceEars(RACE,RC):null;
    s+=REARS!=null?REARS:`<ellipse cx="114" cy="94" rx="8" ry="12" fill="${SKIN}"/><ellipse cx="186" cy="94" rx="8" ry="12" fill="${SKIN}"/>`;
    if(REARS==null||RACE==="elf"||RACE==="imp")if(LK.ears==="stud")s+=`<circle cx="113" cy="105" r="3.2" fill="#d4ad55" stroke="${INK}" stroke-width="1.6"/><circle cx="187" cy="105" r="3.2" fill="#d4ad55" stroke="${INK}" stroke-width="1.6"/>`;
    if((REARS==null||RACE==="elf"||RACE==="imp")&&LK.ears==="hoop")s+=`<circle cx="112" cy="111" r="6" fill="none" stroke="${INK}" stroke-width="4.4"/><circle cx="112" cy="111" r="6" fill="none" stroke="#d4ad55" stroke-width="2"/><circle cx="188" cy="111" r="6" fill="none" stroke="${INK}" stroke-width="4.4"/><circle cx="188" cy="111" r="6" fill="none" stroke="#d4ad55" stroke-width="2"/>`;
    const HEAD=FEM?"M118 86 Q116 44 150 40 Q184 44 182 86 Q180 110 166 126 Q156 136 150 136 Q144 136 134 126 Q120 110 118 86 Z":"M116 88 Q114 44 150 40 Q186 44 184 88 Q184 114 172 128 Q162 138 150 138 Q138 138 128 128 Q116 114 116 88 Z";
    s+=sh(HEAD,SKIN);
    s+=ov(FEM?"M118 86 Q116 44 150 40 Q128 52 128 92 Q132 118 150 136 Q144 136 134 126 Q120 110 118 86 Z":"M116 88 Q114 44 150 40 Q128 52 128 92 Q130 120 150 138 Q138 138 128 128 Q116 114 116 88 Z",HB);
    if(SHON)s+=ov(FEM?"M118 86 Q116 44 150 40 Q128 52 128 92 Q132 118 150 136 Q144 136 134 126 Q120 110 118 86 Z":"M116 88 Q114 44 150 40 Q128 52 128 92 Q130 120 150 138 Q138 138 128 128 Q116 114 116 88 Z",SHADE);
    if(LK.beard==="stubble")s+=ov("M126 112 Q150 142 174 112 Q172 126 162 134 Q150 140 138 134 Q128 126 126 112 Z","rgba(30,27,36,.28)");
    // Freckles and face paint sit on the skin, under the eyes
    if(LK.marks==="freckles")s+=[[126,106],[131,110],[124,111],[134,105],[166,105],[171,110],[176,106],[169,111]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4" fill="#9a5a3a" stroke="none"/>`).join("");
    if(LK.paint==="war")s+=ov("M122 104 L144 100 L144 106 L124 110 Z M156 100 L178 104 L176 110 L156 106 Z",RED)+ov("M124 112 L142 108 L142 112 L126 116 Z M158 108 L176 112 L174 116 L158 112 Z",INK);
    if(LK.paint==="eyeblack")s+=ov("M126 103 Q136 108 145 103 L143 109 Q135 113 128 109 Z M155 103 Q164 108 174 103 L172 109 Q165 113 157 109 Z",INK);
    if(LK.paint==="star")s+=sh("M164 80 L167 88 L176 89 L169 95 L171 104 L164 99 L157 104 L159 95 L152 89 L161 88 Z","#ff5fa8",` stroke="${INK}" stroke-width="1.6" opacity=".9"`);
    const IRIS=RL&&RL.eye||pal(EYEC,LK.eyes),dark=RL&&RL.beady||!(RL&&RL.eye)&&(LK.eyes==="dark"||!LK.eyes);
    const eye=(x,y,rx,ry,pr)=>RL&&RL.skull?`<ellipse cx="${x}" cy="${y+1}" rx="${rx+2.5}" ry="${ry+3}" fill="${INK}"/><circle cx="${x+1}" cy="${y+1.5}" r="${(pr*.7).toFixed(1)}" fill="#7fffd4" stroke="none"/>`
      :RL&&RL.lit?`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${IRIS}"/><circle cx="${x+1.4}" cy="${y+.8}" r="${(pr*.6).toFixed(1)}" fill="#fff6c8" stroke="none"/>`:`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${BONE}"/>`+(dark?`<circle cx="${x+1.6}" cy="${y+1}" r="${pr}" fill="${INK}" stroke="none"/>`
      :`<circle cx="${x+1.4}" cy="${y+.8}" r="${pr+1.4}" fill="${IRIS}" stroke="${INK}" stroke-width="1"/><circle cx="${x+1.6}" cy="${y+1}" r="${pr*.55}" fill="${INK}" stroke="none"/>`)+(PR<1?"":`<circle cx="${x+2.6}" cy="${y-.4}" r="1" fill="${BONE}" stroke="none"/>`);
    const BROW={thick:ln("M124 80 L144 82 M156 82 L176 80",6.5),thin:ln("M127 82 Q135 78 144 82 M156 82 Q165 78 173 82",2),
      angry:ln("M126 77 L145 86 M155 86 L174 77",5),raised:ln("M126 78 Q135 69 144 76 M156 76 Q165 69 174 78",3.6),worried:ln("M126 85 Q136 80 145 76 M155 76 Q164 80 174 85",4.2)}[LK.brow];
    if(FEM){
      s+=BROW||ln("M126 82 Q135 75 144 80 M156 80 Q165 75 174 82",3.2);
      s+=`<g class="eyes">`+eye(136,94,7.5,7,3.6*PR)+eye(164,94,7.5,7,3.6*PR)+`</g>`;
      s+=ln("M128 90 L124 86 M130 88 L127 83 M172 90 L176 86 M170 88 L173 83",2)+ln("M128 88 Q136 85 143 89 M157 89 Q164 85 172 88",2.4);
      s+=ln("M150 100 L147 109 L152 110",2.4);
    }else{
      s+=BROW||ln("M126 80 L144 84 M156 84 L174 78",5);
      s+=`<g class="eyes">`+eye(136,94,7,6,3*PR)+eye(164,94,7,6,3*PR)+`</g>`;
      s+=ln("M150 98 L145 110 L153 112",3);
    }
    if(LK.beard==="beard")s+=sh("M118 96 Q118 126 134 140 Q150 150 166 140 Q182 126 182 96 Q178 116 166 122 Q158 114 150 116 Q142 114 134 122 Q122 116 118 96 Z",HAIR)+sh("M140 124 Q150 120 160 124 Q150 130 140 124 Z",INK);
    if(LK.beard==="goatee")s+=sh("M141 128 Q150 125 159 128 Q160 142 150 147 Q140 142 141 128 Z",HAIR);
    // Mouth: the natural one, or a chosen expression drawn over any beard
    const MO=LK.mouth&&LK.mouth!=="auto"?LK.mouth:null,LIP=FEM?"#c0505a":"#8a3a3a";
    if(MO==="grin")s+=sh("M134 118 Q150 138 166 118 Q150 124 134 118 Z",BONE,` stroke-width="2.6"`)+ln("M137 120 Q150 126 163 120",1.6);
    else if(MO==="smirk")s+=ln("M140 123 Q154 125 165 114",3.4);
    else if(MO==="scowl")s+=ln("M137 126 Q150 117 163 126",3.4);
    else if(MO==="deadpan")s+=ln("M140 122 L160 122",3.4);
    else if(MO==="ouch")s+=sh("M139 124 Q144 117 150 120 Q156 117 161 124 Q156 130 150 127 Q144 130 139 124 Z",LIP,` stroke-width="2.4"`)+ov("M118 66 Q114 74 118 78 Q122 74 118 66 Z","#7fd6ff");
    else if(MO==="wild")s+=sh("M128 113 Q150 146 172 113 Q150 123 128 113 Z",BONE,` stroke-width="2.8"`)+ln("M136 118 L137 128 M143 120 L143 133 M150 121 L150 135 M157 120 L157 133 M164 118 L163 128",1.6);
    else if(MO==="shout")s+=sh("M140 116 Q150 112 160 116 Q162 132 150 136 Q138 132 140 116 Z",LIP,` stroke-width="2.6"`)+ov("M143 118 L157 118 L156 121 L144 121 Z",BONE);
    else if(FEM)s+=sh("M140 120 Q145 116 150 118 Q155 116 160 120 Q150 128 140 120 Z","#c0505a",` stroke-width="2"`);
    else if(LK.beard!=="beard")s+=ln("M138 122 Q152 128 164 118",3.4);
    if(LK.beard==="mustache"||LK.beard==="goatee")s+=sh("M133 116 Q142 108 150 113 Q158 108 167 116 Q160 121 150 117 Q140 121 133 116 Z",HAIR);
    if(RACE)s+=raceFace(RACE,RC);
    // Scars and plasters go on top
    if(LK.marks==="eyescar")s+=ln("M158 76 L172 112",4.4,"#b8444a")+ln("M161 84 L167 82 M164 93 L170 91 M167 102 L173 100",1.6);
    if(LK.marks==="cheekscar")s+=ln("M122 106 L136 118",4,"#b8444a")+ln("M125 113 L130 107 M130 117 L135 111",1.6);
    if(LK.marks==="bandage")s+=`<g transform="rotate(-28 150 100)">`+sh("M138 96 L162 96 L162 104 L138 104 Z","#f0d8b0",` stroke-width="2"`)+`<circle cx="146" cy="100" r=".9" fill="${INK}" stroke="none"/><circle cx="150" cy="100" r=".9" fill="${INK}" stroke="none"/><circle cx="154" cy="100" r=".9" fill="${INK}" stroke="none"/></g>`;
    // Eyewear (goggles go up on the forehead, after the hair)
    if(LK.eyewear==="glasses")s+=`<circle cx="136" cy="94" r="11" fill="#bfe6ff" fill-opacity=".25" stroke="${INK}" stroke-width="3"/><circle cx="164" cy="94" r="11" fill="#bfe6ff" fill-opacity=".25" stroke="${INK}" stroke-width="3"/>`+ln("M147 93 Q150 90 153 93 M125 92 L116 89 M175 92 L184 89",3);
    if(LK.eyewear==="shades")s+=sh("M122 86 L148 86 L146 100 Q136 106 126 100 Z M152 86 L178 86 L174 100 Q164 106 154 100 Z",INK,` stroke-width="2.4"`)+ln("M148 89 L152 89 M122 88 L114 86 M178 88 L186 86",3)+ov("M128 89 L134 89 L130 96 Z M158 89 L164 89 L160 96 Z","#6b6690");
    if(LK.eyewear==="eyepatch")s+=ln("M116 70 L184 110",3)+sh("M154 86 Q164 82 174 88 Q176 100 164 104 Q154 102 154 86 Z",INK,` stroke-width="2"`);
  }
  // Hair unless a helmet covers it
  const HL="rgba(255,255,255,.35)";
  if(showHair&&LK.hair==="buzz")s+=sh("M118 80 Q116 46 150 42 Q184 46 182 80 Q176 58 150 55 Q124 58 118 80 Z",HAIR)+ov("M118 80 Q116 46 150 42 Q184 46 182 80 Q176 58 150 55 Q124 58 118 80 Z",HB);
  if(showHair&&LK.hair==="long")s+=sh("M116 86 Q108 42 150 36 Q192 42 184 86 Q176 60 160 56 Q148 72 128 62 Q120 70 116 86 Z",HAIR)+ln("M140 44 Q132 52 130 62 M164 42 Q172 50 174 62",2,HL);
  if(showHair&&LK.hair==="ponytail")s+=sh("M116 84 Q112 42 150 37 Q188 42 184 84 Q178 58 150 53 Q122 58 116 84 Z",HAIR)+ln("M132 46 Q150 40 170 48",2,HL);
  if(showHair&&LK.hair==="mohawk")s+=sh("M138 60 L132 18 L144 32 L150 10 L156 32 L168 18 L162 60 Q150 54 138 60 Z",HAIR)+ln("M146 34 L148 52",1.6,HL)+ov("M118 80 Q116 50 138 46 L138 60 Q124 62 118 80 Z M182 80 Q184 50 162 46 L162 60 Q176 62 182 80 Z",HB);
  if(showHair&&LK.hair==="bald")s+=`<ellipse cx="164" cy="56" rx="9" ry="5" fill="#fff" opacity=".35" transform="rotate(-25 164 56)"/>`;
  if(showHair&&LK.hair==="curly")s+=sh("M112 88 Q98 72 108 56 Q102 36 122 32 Q130 16 150 20 Q170 16 178 32 Q198 36 192 56 Q202 72 188 88 Q184 66 168 62 Q160 70 150 64 Q140 70 132 62 Q116 66 112 88 Z",HAIR)+ln("M120 46 q4 -6 9 -2 M140 32 q5 -5 9 0 M160 30 q5 -4 9 1 M176 44 q5 -4 8 2 M112 64 q4 -5 9 -1 M182 64 q4 -5 8 1",2,HL);
  if(showHair&&LK.hair==="bun")s+=`<circle cx="150" cy="26" r="15" fill="${HAIR}"/>`+ln("M140 22 Q150 16 160 22",1.8,HL)+`<rect x="139" y="36" width="22" height="7" rx="3" fill="${RED}"/>`+sh("M116 84 Q112 42 150 38 Q188 42 184 84 Q178 58 150 53 Q122 58 116 84 Z",HAIR)+ln("M132 47 Q150 41 170 49",2,HL);
  if(showHair&&LK.hair==="bob")s+=sh("M110 92 Q104 38 150 34 Q196 38 190 92 L192 124 Q182 124 176 114 L178 84 Q170 62 150 60 Q128 64 122 84 L124 114 Q118 124 108 124 Z",HAIR)+ln("M126 44 Q150 36 176 46 M114 96 L116 118 M186 96 L184 118",2,HL);
  if(showHair&&LK.hair==="spiky")s+=sh("M116 84 L102 60 L122 62 L114 34 L136 48 L142 18 L156 44 L170 20 L172 50 L194 40 L182 64 L198 72 L184 86 Q176 62 150 58 Q124 62 116 84 Z",HAIR)+ln("M134 40 L140 52 M160 34 L160 50 M178 50 L172 58",1.8,HL);
  if(showHair&&LK.hair==="braids"){s+=sh("M116 84 Q112 42 150 37 Q188 42 184 84 Q178 58 150 53 Q122 58 116 84 Z",HAIR)+ln("M150 38 L150 54",2,darker(HAIR,.6));
    for(const sx of [-1,1])for(let k=0;k<6;k++){const x=150+sx*(36+k*1.4),y=96+k*13;s+=`<ellipse cx="${x}" cy="${y}" rx="7" ry="8" fill="${HAIR}"/>`;}
    s+=`<rect x="105" y="168" width="12" height="6" rx="2" fill="${RED}"/><rect x="183" y="168" width="12" height="6" rx="2" fill="${RED}"/>`;}
  if(showHair&&LK.hair==="messy")s+=sh("M114 84 Q108 52 124 40 Q128 26 146 30 Q160 20 174 32 Q192 36 188 60 Q194 72 186 86 Q182 66 170 60 Q160 70 146 62 Q136 72 126 64 Q118 72 114 84 Z",HAIR)+ln("M140 36 Q134 44 132 54 M162 32 Q170 40 172 52",2,"#6b6690");
  if(LK.eyewear==="goggles"&&!head)s+=ln("M114 66 Q150 52 186 66",7)+ln("M114 66 Q150 52 186 66",3.4,"#7a4a26")+`<circle cx="136" cy="60" r="11" fill="#7fd6ff" stroke="${INK}" stroke-width="3.4"/><circle cx="164" cy="60" r="11" fill="#7fd6ff" stroke="${INK}" stroke-width="3.4"/><circle cx="133" cy="57" r="3" fill="#fff" stroke="none"/><circle cx="161" cy="57" r="3" fill="#fff" stroke="none"/>`;
  if(RACE)s+=raceTop(RACE,Object.assign({},RC,{showHair}));
  // Headgear: the shop's drawings, scaled up to fit the bigger head
  const hg=d=>`<g transform="translate(150 86) scale(1.45) translate(-150 -84)">${d}</g>`;const headAt=s.length;
  if(SHON&&HEAD_CENTER[head]&&!HIDES_HAIR.has(head))s+=`<ellipse cx="150" cy="62" rx="33" ry="8" fill="${SHADE}" stroke="none"/>`; // brim shadow on the brow
  if(HEAD_CENTER[head])s+=headArt(head,u);
  if(_hI&&_hI.tint)s=s.slice(0,headAt)+tintStr(s.slice(headAt),_hI.tint);
  // Weapon, forearms and fists. Each weapon is drawn upright around its grip (origin, blade toward -y),
  // then rotated into the pose so the hands land on the grip.
  s+=narrow;
  const hand=AS&&AS.hand||SKIN;
  const armC=armBack;
  const fist=(x,y)=>_gI?gloveFist(x,y,_gI,u,SKIN):`<circle cx="${x}" cy="${y}" r="15" fill="${hand}"/>`+ln(`M${x-8} ${y-5} Q${x} ${y-9} ${x+8} ${y-5}`,2.2);
  let w=weaponUpright(weapon,MW,u);if(_wI&&_wI.tint)w=tintStr(w,_wI.tint);
  // The ring on the right fist: a band across the knuckles and its gem (or three studs), big enough to tell rings apart.
  const ringOn=(x,y)=>{if(!_rI)return "";const it=_rI,arc=`M${x-13} ${y+3} Q${x} ${y+12} ${x+13} ${y+3}`,b=it.band||"#d4ad55",bb=b==="#111111"?"#3a3a46":b;
    return (it.magic?`<circle class="mf-glow" cx="${x}" cy="${y+8}" r="13" fill="${it.gem}" filter="url(#${u}bl)"/>`:"")+ln(arc,8.6)+ln(arc,4.4,bb)
      +(it.gem?`<circle${it.magic?' class="mf-gem"':""} cx="${x}" cy="${y+8.5}" r="6" fill="${it.gem}" stroke="${INK}" stroke-width="2"/><circle cx="${x-2}" cy="${y+6.5}" r="1.8" fill="#fff" opacity=".85" stroke="none"/>`
        :[-6,0,6].map(d=>`<circle cx="${x+d}" cy="${y+8.5-Math.abs(d)*.25}" r="2.4" fill="${bb}" stroke="${INK}" stroke-width="1.4"/>`).join(""));};
  const f1=v=>v.toFixed(1),arm1=(sx,sy,[ex,ey],hx,hy)=>tube(`M${sx} ${sy} L${ex} ${ey} L${f1(hx)} ${f1(hy)}`,24,armC)+tube(`M${sx} ${sy} L${f1(sx+(ex-sx)*.42)} ${f1(sy+(ey-sy)*.42)}`,28,sleeve);
  if(PZ!=="ready"){
    // Arms in front of the torso for each pose; shoulder plates go over them.
    const A={hips:{l:[[72,214],106,250],r:[[228,214],194,250]},crossed:{l:[[94,228],178,206],r:[[206,228],122,206]},
      victory:weapon&&!ONE_HANDED.has(weapon)?{l:[[62,122],76,70],r:[[232,214],198,204]}:{l:[[72,214],106,250],r:[[238,122],226,70]},hurt:{l:[[92,220],136,226],r:[[216,216],210,272]}}[PZ]||{l:[[88,212],90,262],r:[[212,212],210,262]};
    if(PZ==="crossed"){s+=arm1(194,162,A.r[0],A.r[1],A.r[2])+fist(A.r[1],A.r[2])+ringOn(A.r[1],A.r[2])+arm1(108,162,A.l[0],A.l[1],A.l[2]);if(AS)s+=armorDetail(AS,u,MA,true);s+=fist(A.l[1],A.l[2]);}
    else{s+=arm1(108,162,A.l[0],A.l[1],A.l[2])+arm1(194,162,A.r[0],A.r[1],A.r[2]);if(AS)s+=armorDetail(AS,u,MA,true);
      if(PZ==="victory"&&weapon&&ONE_HANDED.has(weapon))s+=`<g transform="translate(${A.r[1]} ${A.r[2]}) rotate(14)">${w}</g>`;
      else if(PZ==="victory"&&weapon){const {wb,sc2}=shoulderW();s+=`<g transform="translate(198 204) rotate(24) scale(${sc2})">${wb}</g>`;} // in the right hand, over the shoulder
      s+=fist(A.l[1],A.l[2])+fist(A.r[1],A.r[2])+ringOn(A.r[1],A.r[2]);}
  }else if(POSE&&POSE.one){
    const [ax,ay]=POSE.a;
    s+=`<g transform="translate(${ax} ${ay}) rotate(${POSE.g})">${w}</g>`;
    s+=tube(`M${POSE.re[0]} ${POSE.re[1]} L${ax} ${ay}`,24,armC)+fist(ax,ay)+fist(90,266)+ringOn(ax,ay);
  }else if(POSE){
    const [ax,ay]=POSE.a,r=POSE.g*Math.PI/180,f=v=>v.toFixed(1),sc=POSE.sc||1;
    const lx=POSE.h?ax+POSE.h*sc*Math.sin(r):POSE.lh[0],ly=POSE.h?ay-POSE.h*sc*Math.cos(r):POSE.lh[1];
    // Whole arms in front of the torso: upper arm and forearm, a short sleeve over the shoulder.
    const arm=(sx,sy,[ex,ey],hx,hy)=>tube(`M${sx} ${sy} L${ex} ${ey} L${f(hx)} ${f(hy)}`,24,armC)+tube(`M${sx} ${sy} L${f(sx+(ex-sx)*.42)} ${f(sy+(ey-sy)*.42)}`,28,sleeve);
    s+=arm(108,162,POSE.le,lx,ly)+arm(194,162,POSE.re,ax,ay);
    if(AS)s+=armorDetail(AS,u,MA,true); // shoulder plates sit over the arms, so the arms come out from under them
    s+=`<g transform="translate(${ax} ${ay}) rotate(${POSE.g})${sc!==1?` scale(${sc})`:""}">${w}</g>`;
    s+=fist(ax,ay)+fist(lx,ly)+ringOn(ax,ay);
  }else{
    s+=fist(210,266)+fist(90,266)+ringOn(210,266);
  }
  s+=`</g></g></g></g></g>`;
  // Vignette, then the active pet at the hero's feet (in front of the shadows), then the panel border
  if(!eq.bare)s+=`<rect x="0" y="0" width="300" height="420" fill="url(#${u}v)"/>`;
  // Your best gear: motes rising out of the sigil under your feet (drawn above), in front of you and the vignette.
  if(GA)s+=auraMotes(GA);
  // Bare feet sit low enough for the vignette to darken them into sandal-brown; redraw them above it so they match the hands and face
  if(_bare)s+=`<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${_bare}</g>`;
  if(eq.pet&&PETS[eq.pet]){
    s+=petSVG(eq.pet,{trinket:eq.trinket,raw:1}).replace(/<rect (?:x="0" y="0" )?width="100" height="100"[^>]*\/>/g,"").replace(/<g class="petden">[\s\S]*?<\/g>/,"")
      .replace('<svg viewBox="0 0 100 100"',`<svg x="2" y="280" width="112" height="112" viewBox="0 0 100 100" class="petinframe${eq.petSulk?" pet-sulk":PZ==="victory"?" pet-cheer":PZ==="hurt"?" pet-cower":eq.threat?" pet-hiss":""}"`)
      .replace(/<\/svg>\s*$/,(PZ!=="victory"&&PZ!=="hurt"&&eq.threat&&!eq.petSulk?`<g class="hissmark" fill="none" stroke-linecap="round"><g stroke="#111" stroke-width="5.4"><path d="M74 12 Q78 16 74 20 M86 12 Q82 16 86 20 M76 10 Q80 14 84 10 M76 22 Q80 18 84 22"/></g><g stroke="#ff4a5a" stroke-width="2.8"><path d="M74 12 Q78 16 74 20 M86 12 Q82 16 86 20 M76 10 Q80 14 84 10 M76 22 Q80 18 84 22"/></g><g stroke="#f4f2f8" stroke-width="2" opacity=".85"><path d="M10 30 q-4 -2 -6 1 M12 22 q-3 -4 -7 -3 M16 16 q-1 -4 -5 -5"/></g></g>`:PZ==="victory"&&!eq.petSulk?`<g class="hissmark"><text x="80" y="22" text-anchor="middle" font-size="20" fill="#d4ad55" stroke="#111" stroke-width="1">♪</text></g>`:"")+"</svg>");
  }
  // bare: just the hero and a floor shadow, for standing in other scenes
  if(eq.bare)return toneArt(s.replace(/<!--bg0-->[\s\S]*?<!--bg1-->/,`<ellipse cx="150" cy="384" rx="70" ry="10" fill="#000" opacity=".35"/>`)+`</svg>`);
  s+=`<rect x="0" y="0" width="300" height="420" fill="none" stroke="${INK}" stroke-width="8"/></svg>`;
  return toneArt(s);
}
/* Tarot toning (v3.30.0): every colour in the character picture is pulled toward the table, about a third less
   saturated and a touch warmer, like an old hand-coloured print. Done on the SVG text, so it costs nothing while the
   picture animates. Ink and near-blacks are left alone; results are cached per colour. */
const TONE_C={};
function toneHex(h){let r=TONE_C[h];if(r)return r;
  const n=parseInt(h.slice(1),16),R=(n>>16)&255,G=(n>>8)&255,B=n&255,l=(R*.3+G*.59+B*.11);
  if(l<28){TONE_C[h]=h;return h;}
  const ds=.34,wr=[201,165,106],wm=.08,c=[R,G,B].map(v=>v+(l-v)*ds).map((v,i)=>v*(1-wm)+wr[i]*wm).map(v=>Math.max(0,Math.min(255,Math.round(v))));
  return TONE_C[h]="#"+c.map(v=>v.toString(16).padStart(2,"0")).join("");}
function toneArt(svg){return svg.replace(/#[0-9a-fA-F]{6}\b/g,toneHex);}
/* The starter outfit in words, for the Wearing list: "Ratty white T-shirt and blue jeans". */
function outfitDesc(p){const L=Object.assign({},LOOK_DEFAULT,p.look||{});
  const tee=(TEES.find(t=>t[0]===L.tee)||TEES[0])[2].toLowerCase(),pr=L.print==="ratty"?"Ratty ":L.print==="clean"?"":"",
    art={skull:" skull",bolt:" lightning-bolt",stripes:" striped",heart:" heart"}[L.print]||"",pants=(PANTSC.find(t=>t[0]===L.pants)||PANTSC[0])[2].toLowerCase();
  const t=`${pr}${tee}${art} T-shirt and ${pants==="blue jeans"?"blue jeans":pants+" pants"}`;return t.charAt(0).toUpperCase()+t.slice(1);}
function avatarDesc(p){
  const wr=wearing(p);const parts=SLOTS.map(([slot])=>wr[slot]).filter(Boolean).map(id=>ITEMS.find(i=>i.id===id).n);
  return `${p.name}, ${parts.length?"wearing "+parts.join(", "):"in a plain tunic"}`;
}
