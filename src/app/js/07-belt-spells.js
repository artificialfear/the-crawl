/* ---------- Belt hotbar ----------
   Your best belt (most slots, whatever the avatar wears) sets how many consumables ride on the hotbar.
   player.belt holds the slot order (consumable keys or null); slots past your belt's size are kept, just hidden.
   Tap a slot or press 1-6 to use it at once. Scrolls and Smoke Bombs ask which quest. */
const BELT_KEYS=["potion","focus","scroll","smoke","mana","antidote"],BELT_BARE=1,BELT_MAX=6;
const BELT_PLURAL={potion:"healing potions",focus:"Potions of Focus",scroll:"Scrolls of Extension",smoke:"Smoke Bombs",mana:"Mana Potions",antidote:"Poison Antidotes"};
/* s strap, b buckle, p pouches; k picks a special shape */
const BELT_STYLE={bt1:{s:"#c9a46a",b:"#8a6a3a",p:"#a9844e",k:"rope"},bt2:{s:"#9aa3b2",b:"#c9cdd6",p:"#7d8698",k:"tape"},
  bt3:{s:"#3a3f4c",b:"#d4ad55",p:"#5b6b3a"},bt4:{s:"#2f78d0",b:"#d6455b",p:"#ff8fc2"},bt5:{s:"#7a4a26",b:"#d4ad55",p:"#5a3920"},
  bt6:{s:"#5b6b3a",b:"#c9cdd6",p:"#7d8b4e"},bt7:{s:"#2a2438",b:"#c9b8ff",p:"#41365d"},bt8:{s:"#1b1b1f",b:"#d4ad55",p:"#e8283c",k:"champ"},
  bt9:{s:"#5b1f7a",b:"#8fb8c8",p:"#7a3ff0",k:"sash"},bt10:{s:"#5a3920",b:"#c58b4e",p:"#8a5a2a"},
  k3:{s:"#7a4a26",b:"#c58b4e",p:"#5a3920"},k18:{s:"#3a3028",b:"#d4ad55",p:"#8a6a24",k:"sash"}};
function bestBelt(p){p=p||player;let b=null;if(!p||!p.owned)return null;
  for(const it of ITEMS)if(it.slot==="belt"&&p.owned.includes(it.id)&&(!b||it.belt>b.belt||(it.belt===b.belt&&(it.heal||0)>(b.heal||0))))b=it;return b;}
const beltSlots=p=>{const b=bestBelt(p);return b?b.belt:BELT_BARE;};
const consN=(k,p)=>{p=p||player;return k==="potion"?(p.potions||0):((p.bag||{})[k]||0);};
const consName=k=>k==="potion"?"Healing potion":CONSUMABLES[k].n;
const healAmt=p=>{const b=bestBelt(p);return Math.round(POTION.heal*(1+(b&&b.heal||0)));};
function beltRow(p){p=p||player;if(!Array.isArray(p.belt))p.belt=BELT_KEYS.slice();
  const n=beltSlots(p),out=[];for(let i=0;i<n;i++)out.push(BELT_KEYS.includes(p.belt[i])?p.belt[i]:null);return out;}
/* Put k in slot i. Picking something already on the belt swaps the two slots. */
function beltSet(i,k){const b=Array.isArray(player.belt)?player.belt.slice():BELT_KEYS.slice();while(b.length<BELT_MAX)b.push(null);
  const j=k?b.indexOf(k):-1;if(j>=0&&j!==i)b[j]=b[i]||null;b[i]=k||null;
  player.belt=b;persist();}
function beltAdd(k){const row=beltRow();if(row.includes(k)){toast(`${consName(k)} is already on your belt (slot ${row.indexOf(k)+1}).`);return;}
  const i=row.indexOf(null);if(i<0){toast("Your belt is full. Tap the belt on your hotbar to swap something out.","bad");return;}
  beltSet(i,k);SFX.play("pop");render();toast(`${consName(k)} is on your belt, slot ${i+1}.`);}
/* Belt drawings: the icon (100x100, inside lootIconSVG's inked group) and the strap on the avatar's waist. */
function beltArt(st,belt,id){st=st||{s:"#5a3920",b:"#c9cdd6",p:"#7a4a26"};
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,L=(d,w,c,x)=>`<path d="${d}" fill="none" stroke="${c||INK}" stroke-width="${w}" stroke-linecap="round"${x||""}/>`;
  const C=(x,y,r,f,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="${w==null?1.2:w}"/>`;
  const lt=shadeHex(st.s,.4),dk=shadeHex(st.s,-.4);
  const strap="M6 42 Q50 34 94 42 L94 58 Q50 50 6 58 Z";
  const pouch=(x,c)=>P(`M${x} 56 L${x+15} 56 L${x+15} 76 Q${x+7.5} 83 ${x} 76 Z`,c||st.p)+P(`M${x-1} 55 L${x+16} 55 L${x+16} 63 Q${x+7.5} 67 ${x-1} 63 Z`,shadeHex(c||st.p,-.2),` stroke-width="1.4"`)+C(x+7.5,62,1.6,"#c9cdd6",.9)+L(`M${x+2} 70 Q${x+7.5} 73 ${x+13} 70`,1,shadeHex(c||st.p,.35),` stroke-dasharray="2 1.6"`);
  const xs=(belt>=5?[10,66,82]:belt>=3?[14,70]:belt>=2?[18]:[]);
  let s=xs.map(x=>pouch(x)).join("");
  s+=P(strap,st.s)+L("M8 46 Q50 38.6 92 46",1.1,lt,` stroke-dasharray="3 2.4" opacity=".9"`)+L("M8 54.4 Q50 47 92 54.4",1.1,lt,` stroke-dasharray="3 2.4" opacity=".9"`)+L("M8 43.6 Q50 36 92 43.6",1.4,"#fff",` opacity=".3"`);
  if(id==="bt1"){ // a twisted rope tied in a knot, frayed ends hanging
    s+=L("M12 41 l5 16 M22 39.6 l5 16 M32 38.4 l5 16 M64 38.4 l5 16 M74 39.6 l5 16 M84 41 l5 16",1.4,dk);
    s+=P("M40 38 Q50 30 60 38 Q64 48 58 56 Q50 62 42 56 Q36 48 40 38 Z",st.s)+L("M42 40 Q50 50 58 40 M41 54 Q50 44 59 54",1.6,dk);
    s+=P("M44 58 L40 78 L46 76 L48 60 Z",st.s,` stroke-width="1.4"`)+P("M54 58 L60 80 L54 77 L52 60 Z",st.s,` stroke-width="1.4"`)+L("M40 78 l-2 4 M42 77 l0 5 M44 76.6 l2 4 M60 80 l2 4 M58 79 l0 5 M56 78 l-2 4",1,st.b);return s;}
  if(id==="bt2"){ // layered duct tape, a wrinkle or two, and a buckle that is mostly tape
    s+=L("M8 50 Q50 42 92 50",1.6,"#eef0f4")+L("M20 40 L22 57 M58 36.6 L60 53 M80 39 L81 56",1,shadeHex(st.s,-.25))+L("M30 44 Q34 46 38 43 M66 46 Q70 48 74 45",1,"#eef0f4");
    s+=P("M38 34 L62 34 L62 62 L38 62 Z",st.b)+P("M44 40 L56 40 L56 56 L44 56 Z",st.s)+P("M36 44 L64 40 L65 50 L37 54 Z","#9aa3b2",` stroke-width="1.4"`)+L("M40 47 L60 44",1,"#eef0f4")+P("M64 40 L68 38 L66 44 L69 46 L65 50 Z","#9aa3b2",` stroke-width="1"`);return s;}
  if(id==="bt4"){ // a fanny pack: a big zipped bag with a neon pull and a reflective stripe
    s+=P("M30 40 Q50 32 70 40 Q76 56 68 70 Q50 78 32 70 Q24 56 30 40 Z",st.p)+P("M30 40 Q50 32 70 40 Q72 46 70 50 Q50 44 30 50 Q28 46 30 40 Z",shadeHex(st.p,.25),` stroke-width="1.4"`);
    s+=L("M30 50 Q50 44 70 50",2.6)+L("M30 50 Q50 44 70 50",1.2,"#c9cdd6",` stroke-dasharray="1.4 1.4"`)+P("M60 46 L66 46 L65 56 L61 56 Z","#8fb8c8",` stroke-width="1"`)+L("M34 62 Q50 68 66 62",2.4,"#eef0f4")+`<circle cx="40" cy="44" r="2" fill="#fff" opacity=".6" stroke="none"/>`;return s;}
  if(id==="bt5"){ // a bandolier: loops along the strap, each holding a little potion vial
    for(const x of [14,24,74,84]){s+=P(`M${x-3.4} ${x<50?36:35} L${x+3.4} ${x<50?35:36} L${x+3.4} ${x<50?54:53} L${x-3.4} ${x<50?55:54} Z`,shadeHex(st.s,-.2),` stroke-width="1.1"`);
      s+=P(`M${x-2.4} ${x<50?30:29} L${x+2.4} ${x<50?30:29} L${x+2.4} ${x<50?34:33} Q${x+3.4} ${x<50?37:36} ${x} ${x<50?38:37} Q${x-3.4} ${x<50?37:36} ${x-2.4} ${x<50?34:33} Z`,x%20?"#e8283c":"#3fae5a",` stroke-width="1"`)+P(`M${x-2} ${x<50?27:26} L${x+2} ${x<50?27:26} L${x+2} ${x<50?30:29} L${x-2} ${x<50?30:29} Z`,"#c9a46a",` stroke-width=".8"`);}
    s+=P("M38 34 L62 34 L62 62 L38 62 Z",st.b)+P("M44 40 L56 40 L56 56 L44 56 Z",st.s)+L("M50 40 L50 56",3)+L("M40 36 L46 36",1.2,"#fff",` opacity=".7"`);return s;}
  if(id==="bt6"){ // pockets everywhere, every one empty except for a moth
    for(const x of [28,62])s+=P(`M${x} 40 L${x+10} 39 L${x+10} 52 L${x} 53 Z`,st.p,` stroke-width="1.2"`)+P(`M${x} 40 L${x+10} 39 L${x+10} 44 L${x} 45 Z`,shadeHex(st.p,-.2),` stroke-width="1"`);
    s+=P("M38 34 L62 34 L62 62 L38 62 Z",st.b)+P("M44 40 L56 40 L56 56 L44 56 Z",st.s)+L("M50 40 L50 56",3);
    s+=`<g transform="translate(78 26)"><path d="M0 0 Q-6 -6 -8 0 Q-6 4 0 1 Q6 4 8 0 Q6 -6 0 0 Z" fill="#c9bfa6" stroke="${INK}" stroke-width="1"/><path d="M0 -2 L0 3" stroke="${INK}" stroke-width="1"/></g>`+L("M72 34 Q74 30 76 30",.9,"#c9bfa6",` stroke-dasharray="1.4 1.6"`);return s;}
  if(id==="bt7"){ // a dark girdle with a ring of old keys and little bells that never stop jingling
    s+=[20,34,66,80].map((x,i)=>C(x,i<2?44-i:42+i-2,2.4,"#c9b8ff",1)).join("");
    s+=P("M38 34 L62 34 L62 62 L38 62 Z",st.b)+`<g transform="translate(50 48)"><path d="M-6 -8 Q-6 -14 0 -14 Q6 -14 6 -8 L6 0 Q6 8 0 10 Q-6 8 -6 0 Z" fill="#f2ead8" stroke="${INK}" stroke-width="1.4"/><circle cx="-2.4" cy="-4" r="2" fill="${INK}" stroke="none"/><circle cx="2.4" cy="-4" r="2" fill="${INK}" stroke="none"/><path d="M-2 4 L2 4 M0 2 L0 6" stroke="${INK}" stroke-width="1"/></g>`;
    s+=C(56,68,5,"none",2.4)+[[50,80,-20],[58,82,0],[64,78,25]].map(([x,y,r])=>`<g transform="rotate(${r} ${x} ${y})">${P(`M${x-1.2} ${y-10} L${x+1.2} ${y-10} L${x+1.2} ${y} L${x+3.4} ${y} L${x+3.4} ${y+2.4} L${x+1.2} ${y+2.4} L${x+1.2} ${y+4} L${x-1.2} ${y+4} Z`,"#c9a046",` stroke-width=".8"`)}${C(x,y-12,2.6,"#c9a046",.8)}</g>`).join("");
    s+=[[32,64],[70,64]].map(([x,y])=>`<path d="M${x} 56 L${x} ${y-4}" stroke="${INK}" stroke-width="1"/>`+P(`M${x-3.4} ${y+2} Q${x-3.4} ${y-4} ${x} ${y-4} Q${x+3.4} ${y-4} ${x+3.4} ${y+2} Z`,"#c9b8ff",` stroke-width="1"`)+C(x,y+3,1,INK,0)).join("");return s;}
  if(id==="bt8"){ // a championship belt: side plates, a huge gilded centre with a gem, laurels and stars
    for(const x of [16,84])s+=P(`M${x-7} 39 L${x+7} 38 L${x+7} 56 L${x-7} 57 Z`,st.b,` stroke-width="1.4"`)+C(x,47.5,2.6,"#2f78d0",1);
    s+=P("M28 30 Q50 22 72 30 L74 62 Q50 72 26 62 Z",st.b)+P("M33 34 Q50 28 67 34 L68 59 Q50 66 32 59 Z","none",` stroke="#c99a1a" stroke-width="1.4"`);
    s+=L("M36 52 Q34 42 40 36 M64 52 Q66 42 60 36",1.6,"#c99a1a")+[[36,46],[37,40],[64,46],[63,40]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.2" fill="#c99a1a" stroke="none" transform="rotate(${x<50?-50:50} ${x} ${y})"/>`).join("");
    s+=C(50,46,9,st.p,1.6)+`<path d="M50 39 L56 46 L50 53 L44 46 Z" fill="#ff6b7a" stroke="none" opacity=".7"/><circle cx="47" cy="43" r="2.4" fill="#fff" opacity=".8" stroke="none"/>`;
    s+=[[40,60],[50,62.6],[60,60]].map(([x,y])=>`<path d="M${x} ${y-2.6} l.8 1.8 2 .2 -1.5 1.3 .4 2 -1.7 -1 -1.7 1 .4 -2 -1.5 -1.3 2 -.2 Z" fill="#fff6c8" stroke="none"/>`).join("")+L("M36 30 Q50 25 64 30",1.4,"#fff",` opacity=".7"`);return s;}
  if(id==="bt9"){ // a knotted sash with glowing pocket seams, a cyan gem and stray stars
    s+=P("M48 56 L38 90 L49 87 Z",st.s)+P("M52 56 L64 87 L72 81 Z",st.s)+L("M44 66 L41 80 M58 66 L63 80",1,lt);
    s+=L("M14 50 Q18 44 22 48 M78 48 Q82 44 86 50",1.6,"#8fb8c8")+`<path class="mf-glow" d="M14 50 Q18 44 22 48 M78 48 Q82 44 86 50" fill="none" stroke="#8fb8c8" stroke-width="4" opacity=".5"/>`;
    s+=P("M40 36 Q50 28 60 36 L60 56 Q50 62 40 56 Z",st.b)+`<path d="M50 38 L56 46 L50 54 L44 46 Z" fill="#e6fbff" stroke="${INK}" stroke-width="1.2"/><path d="M47 42 L50 39 L50 44 Z" fill="#fff" stroke="none"/>`
      +[[24,30],[76,28],[30,72],[82,66]].map(([x,y])=>`<path d="M${x} ${y-3} L${x+.9} ${y-.9} L${x+3} ${y} L${x+.9} ${y+.9} L${x} ${y+3} L${x-.9} ${y+.9} L${x-3} ${y} L${x-.9} ${y-.9} Z" fill="#fff6c8" stroke="none"/>`).join("");return s;}
  // default buckle (utility belt: also a tool loop with a little flashlight)
  s+=P("M38 34 L62 34 L62 62 L38 62 Z",st.b)+P("M44 40 L56 40 L56 56 L44 56 Z",st.s)+L("M50 40 L50 56",3)+L("M40 36 L46 36",1.2,"#fff",` opacity=".7"`);
  if(id==="bt3")s+=P("M84 40 L90 40 L90 56 L84 56 Z",shadeHex(st.s,-.2),` stroke-width="1.1"`)+P("M85 36 L89 36 L89 64 L85 64 Z","#c9cdd6",` stroke-width="1.1"`)+P("M84 64 L90 64 L91 70 L83 70 Z","#d4ad55",` stroke-width="1"`)+L("M20 46 Q30 44 40 43",1,"#d4ad55",` opacity=".5"`);
  return s;}
function beltIconSVG(b){if(b)return tierIcon(b.id,b.rar);
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect width="100" height="100" fill="${RAR_BG.common}"/><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${beltArt(null,1)}</g></svg>`;}
/* Two layers: "under" goes in with the jeans (the default belt, hidden by the shirt, or a worn belt's pouches
   hanging below the hem); "over" goes on after the shirt or armor, so a worn belt shows across the waist. */
function avatarBelt(id,sh,ln,layer){
  const it=id&&ITEMS.find(i=>i.id===id&&i.slot==="belt"),st=it&&BELT_STYLE[id];
  if(!st)return layer==="under"?sh("M111 246 L189 246 L190 258 L110 258 Z","#5a3920")+sh("M143 245 L157 245 L157 259 L143 259 Z","#c9cdd6"):"";
  const pouch=x=>sh(`M${x} 250 L${x+16} 250 L${x+16} 274 Q${x+8} 280 ${x} 274 Z`,st.p)+ln(`M${x} 262 L${x+16} 262`,2);
  if(layer==="under")return (it.belt>=3?pouch(116):"")+(it.belt>=5?pouch(168):"");
  let s=sh("M112 244 Q150 240 188 244 L189 256 Q150 252 111 256 Z",st.s);
  if(st.k==="rope")s+=ln("M120 244 l5 11 M130 243 l5 11 M164 243 l5 11 M174 244 l5 11",1.6);
  if(st.k==="tape")s+=ln("M114 250 Q150 246 186 250",1.4,"#eef0f4");
  if(st.k==="champ")s+=sh("M132 238 Q150 232 168 238 L170 260 Q150 266 130 260 Z",st.b)+`<circle cx="150" cy="249" r="6" fill="${st.p}" stroke="${INK}" stroke-width="2"/>`;
  else if(st.k==="sash")s+=sh("M148 254 L140 284 L149 282 Z",st.s)+sh("M152 254 L162 282 L168 277 Z",st.s)+sh("M141 242 Q150 236 159 242 L159 255 Q150 259 141 255 Z",st.b);
  else s+=sh("M143 241 L157 241 L157 256 L143 256 Z",st.b)+sh("M147 245 L153 245 L153 252 L147 252 Z",st.s);
  // Stitching along the strap, then each belt's signature piece
  s+=`<path d="M114 248.4 Q150 244.4 186 248.4" fill="none" stroke="${shadeHex(st.s,.4)}" stroke-width="1" stroke-dasharray="3 2.4"/>`;
  if(id==="bt1")s+=sh("M142 240 Q150 234 158 240 Q161 248 157 256 Q150 260 143 256 Q139 248 142 240 Z",st.s)+ln("M144 243 Q150 250 156 243",1.4)+sh("M146 258 L143 272 L148 271 L149 259 Z",st.s)+sh("M154 258 L158 273 L153 271 L151 259 Z",st.s);
  if(id==="bt4")s+=sh("M132 244 Q150 236 168 244 Q172 256 165 266 Q150 273 135 266 Q128 256 132 244 Z",st.p)+ln("M133 251 Q150 245 167 251",2)+sh("M160 248 L165 248 L164 256 L161 256 Z","#8fb8c8")+ln("M137 262 Q150 267 163 262",2,"#eef0f4");
  if(id==="bt5")for(const x of [120,130,170,180])s+=sh(`M${x-3} 236 L${x+3} 236 L${x+3} 244 L${x-3} 244 Z`,(x%20?"#e8283c":"#3fae5a"))+sh(`M${x-2} 232 L${x+2} 232 L${x+2} 236 L${x-2} 236 Z`,"#c9a46a");
  if(id==="bt6")for(const x of [122,170])s+=sh(`M${x} 245 L${x+9} 244.4 L${x+9} 254 L${x} 254.6 Z`,st.p)+ln(`M${x} 248 L${x+9} 247.4`,1.4);
  if(id==="bt7")s+=`<circle cx="160" cy="262" r="4" fill="none" stroke="${INK}" stroke-width="2.4"/>`+sh("M156 266 L158 266 L158 276 L161 276 L161 278 L156 278 Z","#c9a046")+sh("M163 265 L165 265 L166 274 L169 274 L169 276 L164 276 Z","#c9a046")+`<circle cx="128" cy="257" r="3" fill="#c9b8ff" stroke="${INK}" stroke-width="1.4"/><circle cx="174" cy="257" r="3" fill="#c9b8ff" stroke="${INK}" stroke-width="1.4"/>`;
  if(id==="bt8")s+=`<circle cx="120" cy="248" r="3" fill="#2f78d0" stroke="${INK}" stroke-width="1.4"/><circle cx="180" cy="248" r="3" fill="#2f78d0" stroke="${INK}" stroke-width="1.4"/><circle cx="148" cy="247" r="1.6" fill="#fff" opacity=".8" stroke="none"/>`;
  if(id==="bt9")s+=`<path d="M150 243 L153 248.6 L150 254 L147 248.6 Z" fill="#e6fbff" stroke="${INK}" stroke-width="1.2"/>`;
  return s;}
function hbUse(i){const k=beltRow()[i];if(!k){openBelt(i);return;}
  if(consN(k)<1){toast(`Out of ${BELT_PLURAL[k]}. The shop sells more.`,"bad");return;}
  const flash=()=>{const b=document.querySelector(`#hotbar [data-hb="${i}"]`);if(b){b.classList.remove("used");void b.offsetWidth;b.classList.add("used");}};
  if(k==="potion"){if(player.hp>=maxHp(player)){toast("You're already at full HP.");return;}
    const hp0=player.hp,n0=player.potions;drink(true);if(player.potions<n0){flash();toast(`Gulp. +${player.hp-hp0} HP.`);}return;}
  if(k==="focus"){if(player.focused){toast("You're already focused. Your next finished quest uses it up.");return;}drinkFocus(true);if(player.focused){SFX.play("pop");flash();}return;}
  if(k==="mana"){const n0=bagN("mana");drinkMana(true);if(bagN("mana")<n0)flash();return;}
  if(k==="antidote"){const n0=bagN("antidote");drinkAntidote();if(bagN("antidote")<n0)flash();return;}
  pickQuest(k);}
function closeHbDlg(){const o=$("hbDlg");if(o){o.remove();const h=$("hotbar");if(h&&ui.hbBack!=null){const b=h.querySelector(`[data-hb="${ui.hbBack}"]`)||h.querySelector("[data-hbedit]");if(b)b.focus();}ui.hbBack=null;}}
function hbDlg(label,inner,back){closeHbDlg();ui.hbBack=back;
  const ov=document.createElement("div");ov.className="hbwrap";ov.id="hbDlg";
  ov.innerHTML=`<div class="hbdlg" role="dialog" aria-modal="true" aria-label="${esc(label)}">${inner}</div>`;
  document.body.appendChild(ov);ov.addEventListener("click",e=>{if(e.target===ov||e.target.closest("[data-hbx]"))closeHbDlg();});return ov;}
/* Scrolls and Smoke Bombs need a target: a short list of the quests they can work on. */
function pickQuest(k){
  const td=today(),ok=k==="scroll"?t=>!t.done&&t.due:t=>!t.done&&t.rec&&!isResting(t);
  const list=tasks.filter(ok).sort((a,b)=>(a.due||"9").localeCompare(b.due||"9"));
  if(!list.length){toast(k==="scroll"?"No quests with a due date to push back.":"No routines or habits to skip right now.","bad");return;}
  const ov=hbDlg(consName(k),`<div class="hbhead"><span class="mini-ico">${tierIcon(k,"cons")}</span><div><b>${esc(consName(k))}</b><span>${k==="scroll"?"Push which quest back 2 days?":"Skip the next turn of which routine or habit?"}</span></div><button class="btn ghost sm" type="button" data-hbx aria-label="Close">✕</button></div>
    <div class="hbpick">${list.map(t=>`<button type="button" class="hbq${t.due&&t.due<td?" late":""}" data-hbq="${esc(t.id)}"><b>${esc(t.title)}</b><span>${t.due?(t.due<td?"Overdue · was due ":"Due ")+fmtDue(t.due):""}</span></button>`).join("")}</div>`,beltRow().indexOf(k));
  ov.addEventListener("click",e=>{const q=e.target.closest("[data-hbq]");if(!q)return;const id=q.dataset.hbq;closeHbDlg();SFX.play("pop");if(k==="scroll")useScroll(id);else useSmoke(id);});
  const f=ov.querySelector("[data-hbq]");if(f)f.focus();}
/* The belt editor: one row per slot, pick what rides in it. */
function openBelt(sel){
  const b=bestBelt(),ov=hbDlg("Your belt","",sel>=0?sel:null),dlg=ov.querySelector(".hbdlg");
  const keys=typeof matchMedia==="function"&&matchMedia("(hover:hover)").matches;
  const draw=()=>{const r=beltRow(),n=r.length;
    dlg.innerHTML=`<div class="hbhead"><span class="mini-ico">${beltIconSVG(b)}</span><div><b>${b?esc(b.n):"Old leather belt"}</b><span>${n} hotbar slot${n===1?"":"s"}${b&&b.heal?` · potions heal ${pct(b.heal)}% more`:""}</span></div><button class="btn ghost sm" type="button" data-hbx aria-label="Close">✕</button></div>
      <div class="hbrows">${r.map((k,i)=>`<div class="hbrow${i===sel?" sel":""}" role="group" aria-label="Slot ${i+1}"><span class="hbnum">${i+1}</span><div class="hbopts">${BELT_KEYS.map(c=>`<button type="button" class="hbopt${c===k?" on":""}" data-slot="${i}" data-k="${c}" aria-pressed="${c===k}" title="${esc(consName(c))}: ${consN(c)}" aria-label="${esc(consName(c))}, ${consN(c)} in your bag">${tierIcon(c,"cons")}<i>${consN(c)}</i></button>`).join("")}<button type="button" class="hbopt none${!k?" on":""}" data-slot="${i}" data-k="" aria-pressed="${!k}" title="Empty" aria-label="Empty">–</button></div></div>`).join("")}</div>
      <div class="muted hbfoot">${n<BELT_MAX?"Bigger belts mean more slots. They drop from boxes and bosses, you can craft them, and the shop sells two. ":"The biggest belt there is. "}${keys?`Press 1–${n} to use a slot.`:""}</div>`;};
  draw();
  dlg.addEventListener("click",e=>{const o=e.target.closest("[data-slot]");if(!o)return;const i=+o.dataset.slot,k=o.dataset.k||null;
    if(beltRow()[i]===k)return;beltSet(i,k);sel=i;SFX.play("tick");draw();render();
    const f=dlg.querySelector(`[data-slot="${i}"][data-k="${k||""}"]`);if(f)f.focus();});
  const f=dlg.querySelector(sel>=0?`.hbrow.sel .hbopt`:".hbopt.on")||dlg.querySelector(".hbopt");if(f)f.focus();}
function renderHotbar(){
  let el=$("hotbar");const show=!!(store&&loadedP&&playerExists&&player);
  if(!el){if(!show)return;el=document.createElement("div");el.id="hotbar";el.className="hotbar";el.setAttribute("role","toolbar");el.setAttribute("aria-label","Belt hotbar");document.body.appendChild(el);
    el.addEventListener("click",e=>{if(e.target.closest("[data-hbfold]")||(prefs.hbFold&&e.target.closest("[data-hbedit]"))){prefs.hbFold=!prefs.hbFold;savePrefs();ui.hbHtml=null;renderHotbar();return;}
      const sp=e.target.closest("[data-sp]");if(sp){castSpell(sp.dataset.sp);return;}const s=e.target.closest("[data-hb]");if(s){hbUse(+s.dataset.hb);return;}if(e.target.closest("[data-hbedit]")){equipSound("belt");openBelt(-1);}});
    addEventListener("resize",()=>{ui.vw=innerWidth;ui.hbHtml=null;ui.tbhW=null;renderHotbar();});}
  el.hidden=!show;document.body.classList.toggle("has-hb",show);if(!show)return;
  const tb=$("tabbar");if(tb&&ui.tbhW!==innerWidth){ui.tbhW=innerWidth;if(getComputedStyle(tb).position==="fixed")document.documentElement.style.setProperty("--tbh",tb.offsetHeight+"px");}
  const row=beltRow(),b=bestBelt(),keys=typeof matchMedia==="function"&&matchMedia("(hover:hover)").matches;
  const spl=prepRow(),mp=player.mp||0;
  const spRow=spl.length?`<div class="hb-row hb-sp">`
    +spl.map(id=>{const S=SPELLS[id],ok=mp>=S.cost;return `<button type="button" class="hb-slot sp${ok?"":" out"}" data-sp="${id}" aria-label="Cast ${esc(S.n)}, ${S.cost} mana" title="${esc(S.n)} · ${S.cost} mana · ${esc(S.d)}">${spellIcon(id)}<span class="hb-n hb-cost">${S.cost}</span></button>`;}).join("")+`</div>`:"";
  /* With spells prepared, the belt button doubles as the mana gauge: a ring that fills as mana charges. */
  const fold=!!prefs.hbFold;
  const html=`<button type="button" class="hb-belt${spl.length?" mp":""}" data-hbedit${spl.length?` style="--mp:${(mp/MP_MAX*100).toFixed(1)}%"`:""} aria-label="${esc(b?b.n:"Old leather belt")}: change what's on your belt${spl.length?`. Mana ${mp} of ${MP_MAX}`:""}" title="Change what's on your belt${spl.length?` · Mana ${mp} / ${MP_MAX}`:""}">${beltIconSVG(b)}${spl.length?`<span class="hb-mp" aria-hidden="true">${mp}</span>`:""}${player.poison?`<span class="hb-psn" title="Poisoned ×${player.poison.n}">☠${player.poison.n>1?player.poison.n:""}</span>`:""}</button>`
    +`<div class="hb-scroll">${spRow}<div class="hb-row hb-bt">`+row.map((k,i)=>{const key=keys?`<span class="hb-key" aria-hidden="true">${i+1}</span>`:"";
      if(!k)return `<button type="button" class="hb-slot empty" data-hb="${i}" aria-label="Empty belt slot ${i+1}" title="Empty slot: tap to fill">+${key}</button>`;
      const n=consN(k),on=k==="focus"&&player.focused,sk=POTION_KINDS.has(k)&&sickLeft()>0;
      return `<button type="button" class="hb-slot${n<1?" out":""}${on?" on":""}${sk?" sick":""}" data-hb="${i}" aria-label="${esc(consName(k))}, ${n} left, slot ${i+1}" title="${esc(consName(k))} · ${n} left${keys?` · key ${i+1}`:""}">${tierIcon(k,"cons")}<span class="hb-n">${n}</span>${key}${sk?`<span class="hb-sick" aria-hidden="true">${Math.ceil(sickLeft()/6e4)}m</span>`:""}</button>`;}).join("")+`</div></div><button type="button" class="hb-fold" data-hbfold aria-expanded="${!fold}" aria-label="${fold?"Show the hotbar":"Fold the hotbar away"}" title="${fold?"Show the hotbar":"Fold the hotbar"}">${fold?"▸":"◂"}</button>`;
  if(ui.hbHtml!==html.replace(HTML_IDS,"")){const fi=document.activeElement&&el.contains(document.activeElement)?document.activeElement.dataset.hb:undefined;
    const sx=el.querySelector(".hb-scroll"),keep=sx?sx.scrollLeft:0;
    el.innerHTML=html;ui.hbHtml=html.replace(HTML_IDS,"");ui.hbFitW=null;{const s2=el.querySelector(".hb-scroll");if(s2&&keep)s2.scrollLeft=keep;}if(fi!=null){const f=el.querySelector(`[data-hb="${fi}"]`);if(f)f.focus();}}
  el.classList.toggle("folded",fold);
  // ui.vw, not innerWidth: reading innerWidth here, right after other panels changed, forced a full-page layout on
  // every render (v3.27.0). It's refreshed on resize.
  const vw=ui.vw||(ui.vw=innerWidth);
  if(ui.hbFitW!==vw){ui.hbFitW=vw;hbFit(el,!!spl.length);}}
/* One row whenever spells and belt fit side by side; the spells stack on top only when they don't. */
/* Always one row now: the belt, then a strip (spells │ belt slots) you swipe sideways when it's wider than the space
   left of the quest buttons. Soft fades on the strip's edges show there's more to either side. ▸/◂ folds it to just the belt. */
function hbFit(el){document.body.classList.remove("has-sp");const sc=el.querySelector(".hb-scroll");if(!sc)return;
  const fade=()=>{const m=sc.scrollWidth-sc.clientWidth;sc.classList.toggle("fl",sc.scrollLeft>2);sc.classList.toggle("fr",m>2&&sc.scrollLeft<m-2);};
  if(!sc.dataset.w){sc.dataset.w="1";sc.addEventListener("scroll",fade,{passive:true});}fade();}
/* Number keys 1-6 use belt slots, unless you're typing or a dialog is open. */
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&$("hbDlg")){closeHbDlg();return;}
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||!/^[1-6]$/.test(e.key))return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  const hb=$("hotbar");if(!hb||hb.hidden)return;
  if(document.querySelector(".victory,#zoomWrap,#hbDlg,#raidWrap,#repWrap,#histWrap,.signin,#lookWrap:not([hidden]),#gearWrap:not([hidden])")||ui.qt||ui.bench||ui.inspect)return;
  const i=+e.key-1;if(i>=beltRow().length)return;e.preventDefault();hbUse(i);});
/* ---------- Spells ----------
   Finished quests charge mana (bigger quests give more; your INT bonus adds a share; INT quests +25%). Spells are
   learned from your class (at Floor 3), from tomes found as loot, or bought in the Safe room shop. A few are prepared
   on the hotbar's spell row; tap to cast. Damage spells can only take a quarter of any one boss's HP. */
const MP_MAX=100,MP_DUPE=25;
const SPELLS={
  firebolt:{n:"Firebolt",       school:"fire",  rar:"common",   cost:30,d:"Hits the boss, the mob on you or your rival crawler (you pick) for about one quest's worth of damage, more with INT"},
  chain:   {n:"Chain Lightning",school:"storm", rar:"epic",     cost:45,d:"Hits the boss, the mob on you or your rival crawler (you pick) for one and a half quests' worth of damage, more with INT"},
  charm:   {n:"Charm",          school:"mind",  rar:"common",   cost:25,d:"The mob on you (or the next one you meet) gives up without a fight. You still get its loot. Ghosts ignore it"},
  hex:     {n:"Hex",            school:"shadow",rar:"uncommon", cost:30,d:"Your rival crawler takes +50% damage from your next 3 quests"},
  mend:    {n:"Mend",           school:"life",  rar:"common",   cost:25,d:"Heal 30 HP"},
  ward:    {n:"Ward",           school:"holy",  rar:"uncommon", cost:35,d:"Blocks the next overnight damage hit, or banishes a ghost that's on you"},
  regrowth:{n:"Regrowth",       school:"life",  rar:"rare",     cost:40,d:"+5 HP for every quest you finish today"},
  clair:   {n:"Clairvoyance",   school:"mind",  rar:"common",   cost:20,d:"Reveals the next 3 rooms on your map"},
  blink:   {n:"Blink",          school:"arcane",rar:"rare",     cost:35,d:"Move one room ahead on your map right now (not through a sealed door)"},
  haste:   {n:"Haste",          school:"arcane",rar:"uncommon", cost:30,d:"Your next 3 quests each move you 2 rooms on the map"},
  warp:    {n:"Time Warp",      school:"arcane",rar:"uncommon", cost:30,d:"Push one quest's due date back a day"},
  chant:   {n:"War Chant",      school:"holy",  rar:"epic",     cost:50,party:true,d:"Your whole party deals +10% raid damage for the rest of the day"},
  massmend:{n:"Mass Mend",      school:"life",  rar:"legendary",cost:50,party:true,d:"Heals you 20 HP now, and every crewmate 20 HP the next time they open the app"},
  beacon:  {n:"Beacon",         school:"arcane",rar:"rare",     cost:30,party:true,d:"On the raid floor, jump to your nearest crewmate's room"}};
const CLASS_SPELL={berserker:"firebolt",rogue:"charm",necro:"hex",cleric:"mend",paladin:"ward",druid:"regrowth",ranger:"clair",monk:"blink",hunter:"haste",warlock:"warp",bard:"chant"};
const TOME_PRICE={common:150,uncommon:300};
const SPELL_COL={fire:"#ff7a1f",storm:"#7fb4ff",mind:"#ff8ad0",shadow:"#9b6bff",life:"#5fd06a",holy:"#d4ad55",arcane:"#8fb8c8"};
const knows=id=>((player&&player.spells)||[]).includes(id);
const spellSlots=p=>{const L=levelInfo(((p||player)||{}).xp||0).L;return L>=20?4:L>=10?3:2;};
const prepRow=()=>((player.prep||[]).filter(knows)).slice(0,spellSlots());
/* Mana a finished quest gives (0 until you know a spell, so nobody banks mana before they can use it). */
function manaFor(t){const base=[0,5,8,12,16,20][t&&t.effort]||8;let m=base*(1+(statFx(player).xp||0));if(t&&t.stat==="INT")m*=1.25;return Math.max(1,Math.round(m));}
/* Mana also refills on its own: 1 per hour, plus 1 per INT level. Accrued from player.mpAt, so time away counts.
   It isn't banked while you're full, and nothing is saved per tick: mp and mpAt always move together. */
const manaRate=p=>1+lvlOf(p||player,"INT");
function manaTick(){if(!playerExists||!player)return 0;const now=Date.now();
  if(!(player.spells||[]).length||(player.mp||0)>=MP_MAX||!player.mpAt||player.mpAt>now){player.mpAt=now;return 0;}
  const per=36e5/manaRate(),n=Math.floor((now-player.mpAt)/per);if(n<1)return 0;
  const g=Math.min(n,MP_MAX-(player.mp||0));player.mp=(player.mp||0)+g;player.mpAt=player.mp>=MP_MAX?now:player.mpAt+n*per;return g;}
setInterval(()=>{try{if(manaTick())render();}catch(e){}},60000);
function gainMana(t){if(!(player.spells||[]).length)return 0;const before=player.mp||0;player.mp=Math.min(MP_MAX,before+manaFor(t));return player.mp-before;}
function learnSpell(id,src,quiet){
  const S=SPELLS[id];if(!S||knows(id))return false;
  player.spells=(player.spells||[]).concat(id);
  const pr=prepRow();if(pr.length<spellSlots())player.prep=pr.concat(id);
  player.mp=player.mp||0;bump("spellsLearned");pushEvent(`Learned ${S.n}${src?` (${src})`:""}`);
  if(!quiet)toast(`<span class="big">New spell</span> You learned <b>${S.n}</b>. ${esc(S.d)}.${prepRow().includes(id)?" It's on your spell row.":" Prepare it in your Spellbook."}`,"lvl");
  return true;}
/* A tome drop: a random spell weighted by rarity. One you already know (or already carry) turns into mana. */
function tomeDrop(src,w){
  w=w||{common:50,uncommon:30,rare:13,epic:6,legendary:1};
  let roll=Math.random()*Object.values(w).reduce((a,b)=>a+b,0),rar="common";for(const [k,v] of Object.entries(w)){if((roll-=v)<=0){rar=k;break;}}
  const pool=Object.keys(SPELLS).filter(k=>SPELLS[k].rar===rar),id=pool[Math.floor(Math.random()*pool.length)];if(!id)return "";
  const S=SPELLS[id];
  if(knows(id)||(player.tomes||[]).includes(id)){player.mp=Math.min(MP_MAX,(player.mp||0)+MP_DUPE);pushEvent(`Found a Tome of ${S.n} you already know: +${MP_DUPE} mana`);return `a Tome of ${S.n} you already know (+${MP_DUPE} mana)`;}
  player.tomes=(player.tomes||[]).concat(id);bump("tomes");pushEvent(`Found a Tome of ${S.n} (${src})`);return `a ${RARITY[S.rar].n} Tome of ${S.n}! Read it in your Spellbook`;}
function readTome(id){
  const i=(player.tomes||[]).indexOf(id);if(i<0)return;
  player.tomes=player.tomes.filter((_,j)=>j!==i);
  if(!learnSpell(id,"from a tome")){player.mp=Math.min(MP_MAX,(player.mp||0)+MP_DUPE);toast(`You already know ${SPELLS[id].n}. The tome crumbles into +${MP_DUPE} mana.`);}
  else SFX.play("reveal",SPELLS[id].rar);
  persist();render();checkAch();}
function buyTome(id){
  const S=SPELLS[id],price=S&&TOME_PRICE[S.rar];if(!price||knows(id)||player.gold<priceOf(price))return;
  player.gold-=priceOf(price);bump("tomeBought");learnSpell(id,"Safe room shop");SFX.play("coin");
  persist();render();checkAch();}
function prepToggle(id){
  if(!knows(id))return;const pr=prepRow();
  if(pr.includes(id))player.prep=pr.filter(x=>x!==id);
  else if(pr.length<spellSlots())player.prep=pr.concat(id);
  else{toast(`Your spell row is full (${spellSlots()} slots). Unprepare a spell first.`,"bad");return;}
  SFX.play("pop");persist();render();}
/* Your class spell, taught the moment you have a class (and once for crawlers who already picked one). */
function spellTick(){
  if(!player||!player.cls||player.spellStart)return;const id=CLASS_SPELL[player.cls];player.spellStart=true;
  if(id&&!knows(id)){learnSpell(id,"your class",true);const C=classOf();setTimeout(()=>toast(`<span class="big">Spells unlocked</span> As a ${esc(C?C.n:"crawler")}, you know <b>${SPELLS[id].n}</b>. Finished quests now charge mana; tap the spell on your hotbar to cast it.`,"lvl"),900);}
  persist();}
/* Damage spells hit the boss you're fighting, or store as Charge while you're hunting. Each boss only takes
   a quarter of its HP from spells (a hunt's Charge: about three quests' worth a day). */
function spellBossHit(mult,dry){
  ensureBoss();const b=player.boss;if(!b||b.defeated)return {err:"There's no boss left standing on this floor."};
  const base=Math.max(1,Math.round(mobScale().xp*mult*(1+(statFx(player).xp||0))));
  const hunt=hunting(b),key=hunt?"chg"+today():`${b.week}:${b.tier}:${b.cur==null?"":b.cur}`;
  const cap=hunt?Math.round(mobScale().xp*3):Math.max(1,Math.round((b.maxHp||bossHp(b))*.25));
  const used=player.spDmg&&player.spDmg.k===key?player.spDmg.n:0,room=cap-used;
  if(room<=0)return {err:hunt?"Your Charge has taken all the spell power it will today. Try again tomorrow, or find the boss.":`${b.name} has already taken all the spell damage it will (a quarter of its HP). Finish quests to bring it down.`};
  const dmg=Math.min(base,room);if(dry)return {dmg,hunt};player.spDmg={k:key,n:used+dmg};
  const loot=dealDamage(dmg);return {dmg,loot,hunt};}
function warpPick(){
  const td=today(),list=tasks.filter(t=>!t.done&&t.due).sort((a,b)=>a.due.localeCompare(b.due));
  if(!list.length){toast("No quests with a due date to push back.","bad");return false;}
  const ov=hbDlg("Time Warp",`<div class="hbhead"><span class="mini-ico">${spellIcon("warp")}</span><div><b>Time Warp</b><span>Push which quest back a day?</span></div><button class="hbx" type="button" aria-label="Close" data-hbclose>✕</button></div>
    <div class="hbpick">${list.map(t=>`<button type="button" class="hbq${t.due<td?" late":""}" data-hbq="${esc(t.id)}"><b>${esc(t.title)}</b><span>${(t.due<td?"Overdue · was due ":"Due ")+fmtDue(t.due)}</span></button>`).join("")}</div>`);
  ov.addEventListener("click",e=>{if(e.target.closest("[data-hbclose]")){closeHbDlg();return;}const q=e.target.closest("[data-hbq]");if(!q)return;closeHbDlg();
    const t=tasks.find(x=>x.id===q.dataset.hbq);if(!t||t.done||!t.due)return;if(!payMana("warp"))return;
    const nt=Object.assign({},t,{due:t.due<td?addDays(td,1):addDays(t.due,1)});tasks=tasks.map(x=>x.id===t.id?nt:x);store.saveTask(nt).catch(writeFailed);
    castDone("warp",`"${esc(t.title)}" is now due ${fmtDue(nt.due)}.`);});
  const f=ov.querySelector("[data-hbq]");if(f)f.focus();return true;}
function payMana(id){const S=SPELLS[id];if((player.mp||0)<S.cost){toast(`${S.n} needs ${S.cost} mana. You have ${player.mp||0}. Finish quests to charge up.`,"bad");return false;}player.mp-=S.cost;return true;}
function castDone(id,msg,loot){
  const S=SPELLS[id];bump("casts");bump("cast_"+id);pushEvent(`Cast ${S.n}`);
  castFx(S.school);
  persist();if(S.party)partyPublish(true);render();
  spellAnim(id,()=>{toastH(`<b>${esc(S.n)}</b> ${msg}`);if(loot)setTimeout(()=>lootToast(loot),300);});
  checkAch();}
/* Every cast asks first, so a stray tap never spends mana: attack spells always open the target picker (even with
   one target), Time Warp opens its quest picker, and the rest show a Cast / Cancel card. */
function spellConfirm(id){const S=SPELLS[id];
  zoomCard({kind:"item",title:`Cast ${S.n}?`,art:spellIcon(id),sub:`${S.cost} mana · you have ${player.mp||0}`,
    body:`<div class="muted" style="font-size:14px;text-align:center">${esc(S.d)}.</div>`,
    acts:[{label:`Cast ${S.n}`,gold:true,fn:()=>castSpell(id,true)},{label:"Cancel",fn:()=>{}}]});}
function castSpell(id,ok){
  const S=SPELLS[id];if(!S||!knows(id))return;
  if((player.mp||0)<S.cost){payMana(id);return;}
  if(!ok&&!["firebolt","chain","warp"].includes(id))return spellConfirm(id);
  const td=today(),H=maxHp(player);
  const no=m=>{toast(m,"bad");return;};
  switch(id){
    case "firebolt":case "chain":{
      const T=spellTargets(id),ok=T.filter(x=>!x.err);
      // nothing hittable: explain every target, the one you were likely aiming at (mob, rival) first and the boss last
      if(!ok.length)return no(T.length?T.map(x=>x.err).join(" "):"There's nothing to hit right now.");
      // always confirm: one target goes straight to its aim card, several open the picker first
      return ok.length===1?spellAim(id,ok[0],T):spellPick(id,T);}
    case "charm":{
      if((player.mobs||[]).length&&player.mobs.every(mb=>mobFam(mobKind(mb)).noPhys))return no("The dead don't care for Charm. Try Firebolt, Chain Lightning or Ward, or wait for dawn.");
      if((player.mobs||[]).length){const lead=player.mobs.find(mb=>!mobFam(mobKind(mb)).noPhys);payMana(id);const out=mobFight(0,null,{charm:true});castDone(id,`The ${esc(lead.n)} lays down its weapons. ${out.map(esc).join(" ")}`);return;}
      if(player.charm)return no("Your Charm is already waiting for the next mob.");
      payMana(id);player.charm=true;castDone(id,"The next mob you meet will lay down its weapons.");return;}
    case "hex":{const rv=player.rival;if(!rv)return no("No rival crawler is after you right now.");if((rv.hex||0)>=3)return no(`${rv.n} is already hexed.`);
      payMana(id);rv.hex=3;castDone(id,`${esc(rv.n)} is hexed: your next 3 quests hit them for +50% damage.`);return;}
    case "mend":{if(player.hp>=H)return no("You're already at full HP.");payMana(id);const h=Math.min(30,H-player.hp);player.hp+=h;castDone(id,`+${h} HP.`);return;}
    case "ward":{const gh=(player.mobs||[]).find(mb=>mobFam(mobKind(mb)).noPhys);
      if(gh){payMana(id);gh.hp=0;const out=mobFight(0,null,{spell:true,raw:0});castDone(id,`Holy light floods the hall and the ${esc(gh.n)} comes apart like smoke. ${out.map(esc).join(" ")}`);return;}
      if(player.ward)return no("You're already warded against the next overnight hit.");payMana(id);player.ward=true;castDone(id,"A ward settles over you. The next overnight damage won't land.");return;}
    case "regrowth":{if(player.regrow===td)return no("Regrowth is already working today.");payMana(id);player.regrow=td;castDone(id,"For the rest of today, every quest you finish heals 5 HP.");return;}
    case "clair":{const m=ensureMap();if(!m)return no("You don't have a map yet.");const far=farOf(m),add=[];
      for(let i=far+1;i<mapLen(m)&&add.length<3;i++)if(!(m.rev||[]).includes(i))add.push(i);
      if(!add.length)return no("Your map already shows everything ahead.");payMana(id);m.rev=(m.rev||[]).concat(add);m.fresh={at:Date.now(),rooms:add};
      mapLog(m,`Clairvoyance: you saw ${add.length} room${add.length===1?"":"s"} ahead.`);castDone(id,`Your map fills in ${add.length} more room${add.length===1?"":"s"} ahead.`);return;}
    case "blink":{const m=ensureMap(),hb=player.boss;if(!m)return no("You don't have a map yet.");
      if(hb&&hb.hunt&&hb.engaged&&!hb.defeated)return no("You can't blink out of a boss fight.");
      if(m.pos>=mapLen(m)-1)return no("There's nowhere further to go on this floor.");
      if(m.tgt!=null&&m.tgt===m.pos)return no("You're holding in this room. Tap a room on the map (or Head forward) first, then blink.");
      const nx=m.rooms[m.pos+1];if(m.tgt==null&&m.pos>=farOf(m)&&nx&&nx.t==="door"&&!nx.open)return no("A sealed door blocks the way. Blink can't pass it.");
      payMana(id);const out=mapStep({effort:1,stat:"DEX",title:""},true);castDone(id,`You blink to room ${m.pos+1}.${out.length?" "+out.map(esc).join(" "):""}`);return;}
    case "haste":{if((player.haste||0)>=3)return no("Haste is already on you.");payMana(id);player.haste=3;castDone(id,"Your next 3 quests each carry you 2 rooms on the map.");return;}
    case "warp":warpPick();return;
    case "chant":{if(!party)return no("War Chant needs a party. Start or join one on the Party tab.");if(player.chant===td)return no("Your party is already chanting today.");
      payMana(id);player.chant=td;partyPost("spell","cast War Chant: +10% raid damage for the whole party today");castDone(id,"Your whole party deals +10% raid damage for the rest of today.");return;}
    case "massmend":{if(!party)return no("Mass Mend needs a party. Start or join one on the Party tab.");if(player.mm&&Date.now()-player.mm.at<864e5)return no("You cast Mass Mend in the last day. Give it time.");
      payMana(id);player.mm={id:newId(),at:Date.now()};const h=Math.min(20,H-player.hp);player.hp+=h;partyPost("spell","cast Mass Mend: 20 HP for everyone in the party");
      castDone(id,`${h?`+${h} HP for you, and `:""}every crewmate heals 20 HP the next time they open the app.`);return;}
    case "beacon":{let r=null;try{r=rfState();}catch(e){}if(!r)return no("Beacon works on the raid floor. Join a party first.");
      const adj=rfMaze(r.code,r.wk).adj,near=rfCrew().map(c=>({c,d:(rfPath(adj,r.pos,c.pos)||[]).length-1})).filter(x=>x.d>0).sort((a,b)=>a.d-b.d)[0];
      if(!near)return no("None of your crew is anywhere else on the raid floor right now.");
      payMana(id);r.pos=near.c.pos;r.tgt=null;rfReveal(r,r.pos);castDone(id,`You flash across the raid floor to ${esc(near.c.name)}.`);return;}
  }}
/* Attack spells pick a target: the mob on you, your rival crawler, or the boss. With one option they just fire;
   with more, a small picker opens (mana is only spent once you choose). Spells can finish mobs and rivals, but a
   rival takes at most RV_SPELL_CASTS spell hits a day, each up to a quarter of its max HP (player.rvSp), and the boss keeps its own cap. */
const spellDmg=id=>Math.max(1,Math.round(mobScale().xp*(id==="chain"?1.5:1)*(1+(statFx(player).xp||0))));
/* A rival takes at most RV_SPELL_CASTS spell hits a day, each capped at RV_SPELL_CAP of its max HP.
   player.rvSp = {id, d, n: damage, c: hits} for the rival on you; crewmates' hits count toward the same total. */
const RV_SPELL_CAP=.25,RV_SPELL_CASTS=2;
const rvHitCap=rv=>Math.max(1,Math.round(rv.max*RV_SPELL_CAP));
function rvSpUsed(rv){const td=today(),u=player.rvSp;return u&&u.id===rv.id&&u.d===td?{n:u.n||0,c:u.c!=null?u.c:(u.n>=rvHitCap(rv)?1:0)}:{n:0,c:0};}
const rvCastsLeft=rv=>Math.max(0,RV_SPELL_CASTS-rvSpUsed(rv).c);
function rvSpellRoom(rv){return rvCastsLeft(rv)>0?rvHitCap(rv):0;}
function rvSpNote(rv,d,casts){const u=rvSpUsed(rv);player.rvSp={id:rv.id,d:today(),n:u.n+d,c:u.c+(casts||1)};}
function spellTargets(id){const T=[],dmg=spellDmg(id),ms=player.mobs||[];
  if(ms.length){const lead=ms[0];T.push({k:"mob",label:`${lead.n}${ms.length>1?` (+${ms.length-1} more)`:""}`,note:`about ${dmg} damage, through the mobs in order`});}
  const rv=player.rival;
  if(rv){const room=rvSpellRoom(rv);T.push(room>0?{k:"rival",label:`${rv.n}, rival crawler`,note:`up to ${Math.min(dmg,room,rv.hp)} damage · spell hit ${RV_SPELL_CASTS-rvCastsLeft(rv)+1} of ${RV_SPELL_CASTS} today`}:{k:"rival",err:`You can't hit ${rv.n} with spells again today: that's ${RV_SPELL_CASTS} spell hits already. Quests still hit them, and spells work on them again tomorrow.`});}
  // rivals hunting your crewmates
  try{for(const [u,c] of huntedMates()){const R=c.rvl,who=c.name||"your crewmate",first=String(who).split(/[\s#]/)[0]||"Crewmate";
    const room=mateSpellRoom(R);
    T.push(R.hp<=1?{k:"mate:"+u,err:`${R.n} is hanging on by a thread. Only ${who} can finish them.`}
      :room<=0?{k:"mate:"+u,err:`You can't hit ${R.n} (hunting ${who}) with spells again today: they've taken ${RV_SPELL_CASTS} spell hits already. Spells work on them again tomorrow.`}
      :{k:"mate:"+u,label:`${R.n}, hunting ${who}`,btn:`${first}'s rival`,note:`up to ${Math.min(dmg,room)} damage (only ${who} can land the final blow)`});}}catch(e){}
  const b=spellBossHit(id==="chain"?1.5:1,true);
  T.push(b.err?{k:"boss",err:b.err}:{k:"boss",label:b.hunt?"The boss (into your Charge)":`${player.boss.name||"The boss"}`,note:`${b.dmg} damage`});
  return T;}
function spellPick(id,T){const S=SPELLS[id];
  const off=T.filter(x=>x.err);
  zoomCard({kind:"item",title:`Cast ${S.n} at…`,art:spellIcon(id),sub:`${S.cost} mana · pick a target`,
    body:`<div class="muted" style="font-size:14px">${T.filter(x=>!x.err).map(x=>`<b>${esc(x.label)}</b>: ${esc(x.note)}`).join("<br>")}${off.length?`<br>${off.map(x=>esc(x.err)).join("<br>")}`:""}</div>`,
    acts:T.filter(x=>!x.err).map((x,i)=>({label:x.btn||(x.k==="mob"?"The mob":x.k==="rival"?"Your rival":"The boss"),gold:i===0,fn:()=>spellAim(id,x,T)})).concat([{label:"Cancel",fn:()=>{}}])});}
/* Second step: the chosen target, what the spell will do to it, and a last Cast / Back / Cancel. */
function spellAim(id,x,T){const S=SPELLS[id],dmg=spellDmg(id),many=T.filter(t=>!t.err).length>1;let lines=[];
  const hpTo=(n,a,b,mx)=>`<b>${esc(n)}</b>: ${a} → <b>${b}</b>${mx?` / ${mx}`:""} HP`;
  if(x.k==="mob"){let pool=dmg;for(const mb of player.mobs||[]){if(pool<=0)break;const K=mobFam(mobKind(mb)),d=Math.min(pool,mb.hp);pool-=d;
      lines.push(K.hide?`<b>${esc(mb.n)}</b>: takes up to ${d} (its HP is hidden in the fog)`:mb.hp-d<=0?`<b>${esc(mb.n)}</b>: ${mb.hp} HP → <b>defeated</b>`:hpTo(mb.n,mb.hp,mb.hp-d,mb.max));}
    if(pool>0&&lines.length)lines.push(`<span class="muted">${pool} damage left over is wasted.</span>`);}
  else if(x.k==="rival"){const rv=player.rival,d=Math.min(dmg,rvSpellRoom(rv),rv.hp);
    lines.push(rv.hp-d<=0?`<b>${esc(rv.n)}</b>: ${rv.hp} HP → <b>knocked out</b>`:hpTo(rv.n,rv.hp,rv.hp-d,rv.max));
    if(d<dmg&&rv.hp-d>0)lines.push(`<span class="muted">Only ${d} of your ${dmg} lands: one spell can take at most a quarter of their HP.</span>`);
    lines.push(`<span class="muted">Spell hit ${RV_SPELL_CASTS-rvCastsLeft(rv)+1} of ${RV_SPELL_CASTS} on ${esc(rv.n)} today.</span>`);}
  else if(x.k.startsWith("mate:")){const c=party.cards[x.k.slice(5)],R=c.rvl,d=Math.min(dmg,mateSpellRoom(R));
    lines.push(hpTo(R.n,R.hp,R.hp-d,R.max));lines.push(`<span class="muted">${d<dmg?`Only ${d} of your ${dmg} lands (one spell takes at most a quarter of their HP, and the last HP is theirs). `:""}It reaches ${esc(c.name||"your crewmate")}'s game the next time it syncs.</span>`);}
  else{const b=player.boss,r0=spellBossHit(id==="chain"?1.5:1,true);if(r0.err){toast(r0.err,"bad");return;}
    if(r0.hunt)lines.push(`<b>Your Charge</b>: +${r0.dmg}, landing when you find the boss`);
    else if(themeFx(player).fog)lines.push(`<b>${esc(b.name||"The boss")}</b>: takes ${r0.dmg} (its HP is hidden in the fog)`);
    else{const h=bossHp(b);lines.push(h-r0.dmg<=0?`<b>${esc(b.name||"The boss")}</b>: ${h} HP → <b>defeated</b>`:hpTo(b.name||"The boss",h,h-r0.dmg,b.maxHp));}
    if(r0.dmg<dmg)lines.push(`<span class="muted">Only ${r0.dmg} of your ${dmg} lands: that's all the spell damage it will take.</span>`);}
  zoomCard({kind:"item",title:`${S.n} → ${x.btn||(x.k==="mob"?"the mob":x.k==="rival"?"your rival":"the boss")}`,art:spellIcon(id),sub:`${S.cost} mana · you have ${player.mp||0} · ${dmg} damage`,
    body:`<div class="aim">${lines.join("<br>")}</div>`,
    acts:[{label:`Cast ${S.n}`,gold:true,fn:()=>x.k==="boss"?castBoss(id):spellStrike(id,x.k)}].concat(many?[{label:"Back",fn:()=>spellPick(id,spellTargets(id))}]:[],[{label:"Cancel",fn:()=>{}}])});}
function castBoss(id){const r0=spellBossHit(id==="chain"?1.5:1);if(r0.err){toast(r0.err,"bad");return;}payMana(id);
  castDone(id,r0.hunt?`Your spell crackles into your stored Charge: +${r0.dmg}. It lands when you find the boss.`:`${id==="chain"?"Lightning arcs":"A bolt of fire slams"} into ${esc(player.boss.name||"the boss")} for <b>${r0.dmg}</b> damage.`,r0.loot&&r0.loot.kills&&r0.loot.kills.length?r0.loot:null);}
/* What's left of a crewmate's rival's daily spell cap from where you stand: their card's shared room (sp),
   less what you've already sent today, and never the last HP. */
function mateSpellRoom(R){const cap=rvHitCap(R),td=today(),mine=player.asSpDay&&player.asSpDay.rid===R.id&&player.asSpDay.d===td?(player.asSpDay.c!=null?player.asSpDay.c:1):0;
  const left=Math.min(R.spc!=null?R.spc:RV_SPELL_CASTS,RV_SPELL_CASTS-mine);return left>0?Math.max(0,Math.min(cap,R.hp-1)):0;}
function spellStrike(id,k){const S=SPELLS[id];if((player.mp||0)<S.cost){payMana(id);return;}const dmg=spellDmg(id),verb=id==="chain"?"Lightning arcs into":"A bolt of fire slams into";
  if(k==="mob"){if(!(player.mobs||[]).length){toast("Nothing's on you anymore.","bad");return;}
    payMana(id);const lead=player.mobs[0],out=mobFight(0,null,{spell:true,raw:dmg});
    castDone(id,`${verb} ${esc(lead.n)} for <b>${dmg}</b>. ${out.map(esc).join(" ")}`);return;}
  if(k.startsWith("mate:")){const u=k.slice(5),c=party&&party.cards&&party.cards[u],R=c&&c.rvl;if(!R){toast("That rival isn't hunting your crewmate anymore.","bad");return;}
    const room=mateSpellRoom(R);if(room<=0){toast(`You can't hit ${R.n} with spells again today. Spells work on them again tomorrow.`,"bad");return;}
    payMana(id);const d=Math.min(dmg,room),td=today(),who=c.name||"your crewmate";
    player.asSp=Object.assign({},player.asSp||{});const pv=player.asSp[R.id]||{};player.asSp[R.id]={to:u,n:(pv.n||0)+d,c:(pv.c||0)+1};
    {const ks=Object.keys(player.asSp);if(ks.length>6)ks.slice(0,ks.length-6).forEach(x=>delete player.asSp[x]);}
    {const o=player.asSpDay&&player.asSpDay.rid===R.id&&player.asSpDay.d===td?player.asSpDay:{n:0,c:0};player.asSpDay={rid:R.id,d:td,n:(o.n||0)+d,c:(o.c!=null?o.c:1)+1};}bump("spellAssist");
    castDone(id,`${verb} ${esc(R.n)} for <b>${d}</b>. It lands on ${esc(who)}'s game the next time it syncs; the final blow is theirs.`);partyPublish(true);return;}
  if(k==="rival"){const rv=player.rival;if(!rv){toast("Your rival is gone.","bad");return;}const room=rvSpellRoom(rv);if(room<=0){toast(`You can't hit ${rv.n} with spells again today. Quests still hit them, and spells work on them again tomorrow.`,"bad");return;}
    payMana(id);const d=Math.min(dmg,room,rv.hp),td=today();rv.hp-=d;
    rvSpNote(rv,d);bump("spellRival");
    if(rv.hp<=0){const out=[];rivalDown(out,null);ui.rivalWin=null;castDone(id,`${verb} ${esc(rv.n)} for <b>${d}</b>. ${out.map(esc).join(" ")}`);
      setTimeout(()=>{if(!clip("boss-kill",.8))SFX.play("kill");},calmMotion()?200:1700);return;}
    castDone(id,`${verb} ${esc(rv.n)} for <b>${d}</b> (${rv.hp}/${rv.max} HP left).${rvCastsLeft(rv)<=0?` That's your ${RV_SPELL_CASTS} spell hits on them for today.`:` ${rvCastsLeft(rv)} spell hit left on them today.`}`);return;}
}
/* Crewmates' party spells, applied on your own device (only you ever write your own save). */
function spellCrew(){
  if(!party||!party.cards||!playerExists)return;const me=myUid(),seen=player.mmSeen||[];let ch=false;
  for(const [uid,c] of Object.entries(party.cards)){if(uid===me||!c||!c.mm||!c.mm.id||seen.includes(c.mm.id)||Date.now()-c.mm.at>3*864e5)continue;
    player.mmSeen=seen.concat(c.mm.id).slice(-20);ch=true;const h=Math.min(20,maxHp(player)-player.hp);if(h>0)player.hp+=h;
    pushEvent(`${c.name||"A crewmate"}'s Mass Mend healed you ${h} HP`);toast(`<b>${esc(c.name||"A crewmate")}</b> cast Mass Mend.${h?` +${h} HP.`:" You were already at full HP."}`);}
  if(ch){persist();render();}}
const chantOn=()=>partyMembers().some(u=>{const c=cardOf(u);return c&&c.ch===today();});
/* Spell animations: a ~1.5s full-screen moment per spell (tap to skip), drawn in a 300x300 stage.
   Every animated piece uses class "sa" plus an inline animation, so timing lives next to the shape it moves. */
function saA(name,dur,delay,extra){return ` class="sa" style="animation:${name} ${dur}s ${delay||0}s both${extra?";"+extra:""}"`;}
const SA_K="#120c1e";
function saBoss(x,y,shakeAt){ // a horned silhouette with red eyes
  return `<g transform="translate(${x} ${y})"><g${saA("sfx-shake",.42,shakeAt)}><path d="M-34 40 Q-40 -6 -18 -24 L-30 -50 L-8 -30 Q0 -34 8 -30 L30 -50 L18 -24 Q40 -6 34 40 Z" fill="${SA_K}" stroke="#3a2a5a" stroke-width="3"/><circle cx="-10" cy="-8" r="4" fill="#ff3b3b"/><circle cx="10" cy="-8" r="4" fill="#ff3b3b"/><path d="M-12 12 L-6 18 L0 12 L6 18 L12 12" fill="none" stroke="#ff3b3b" stroke-width="2.4"/></g></g>`;}
function saFigure(x,y,c,anim){return `<g transform="translate(${x} ${y})"><g${anim||""}><circle cx="0" cy="-30" r="12" fill="${c||SA_K}" stroke="#5a4a8a" stroke-width="2.4"/><path d="M-18 22 Q-20 -12 0 -14 Q20 -12 18 22 Z" fill="${c||SA_K}" stroke="#5a4a8a" stroke-width="2.4"/></g></g>`;}
function saSpark(cx,cy,r,col,delay){return `<path d="M${cx} ${cy-r} L${cx+r*.28} ${cy-r*.28} L${cx+r} ${cy} L${cx+r*.28} ${cy+r*.28} L${cx} ${cy+r} L${cx-r*.28} ${cy+r*.28} L${cx-r} ${cy} L${cx-r*.28} ${cy-r*.28} Z" fill="${col||"#fff"}"${saA("sfx-twinkle",.7,delay)}/>`;}
function saRays(cx,cy,n,r0,r1,col,w,delay){let d="";for(let i=0;i<n;i++){const a=i*2*Math.PI/n;d+=`M${(r0*Math.cos(a)).toFixed(1)} ${(r0*Math.sin(a)).toFixed(1)} L${(r1*Math.cos(a)).toFixed(1)} ${(r1*Math.sin(a)).toFixed(1)} `;}
  return `<g transform="translate(${cx} ${cy})"><path d="${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${saA("sfx-burst",.6,delay)}/></g>`;}
function spellScene(id){
  const K=SA_K;let s="";
  switch(id){
    case "firebolt":
      s+=saBoss(222,130,.68);
      s+=`<g transform="translate(222 130)"><g${saA("sfx-fly",.55,.12,"--fx:-170px;--fy:120px")}><path d="M-46 22 Q-26 6 -6 -6 Q-22 18 -46 22 Z M-40 4 Q-24 -6 -8 -12" fill="#ff7a1f" stroke="#d4ad55" stroke-width="2" opacity=".85"/><circle r="16" fill="#ff7a1f"/><circle r="10" fill="#d4ad55"/><circle r="5" fill="#fff6c8"/></g></g>`;
      s+=`<circle cx="222" cy="130" r="42" fill="#ffb21f"${saA("sfx-burst",.6,.66)}/><circle cx="222" cy="130" r="26" fill="#fff3b0"${saA("sfx-burst",.5,.68)}/>`+saRays(222,130,10,30,62,"#ff7a1f",5,.7);
      for(let i=0;i<6;i++)s+=`<circle cx="${200+i*9}" cy="${150-i%3*14}" r="3" fill="#d4ad55"${saA("sfx-rise",.8,.75+i*.05)}/>`;
      break;
    case "chain":
      s+=saBoss(150,170,.4)+`<circle cx="70" cy="226" r="9" fill="${K}" stroke="#7fb4ff" stroke-width="2"/><circle cx="234" cy="232" r="9" fill="${K}" stroke="#7fb4ff" stroke-width="2"/>`;
      const bolt=(d,dl)=>`<path d="${d}" fill="none" stroke="#7fb4ff" stroke-width="10" stroke-linejoin="round" opacity=".6" pathLength="1" stroke-dasharray="1" ${saA("sfx-draw",.22,dl).slice(1)}/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width="4" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" ${saA("sfx-draw",.22,dl).slice(1)}/>`;
      s+=bolt("M160 -10 L140 40 L166 60 L138 104 L156 120 L150 150",.15)+bolt("M150 150 L120 180 L100 172 L70 226",.42)+bolt("M150 150 L186 186 L206 180 L234 232",.55);
      s+=`<rect width="300" height="300" fill="#e8f4ff"${saA("sfx-flash",.5,.3)}/>`+saRays(150,150,12,24,70,"#e8f4ff",3,.35)+saSpark(70,226,12,"#fff",.6)+saSpark(234,232,12,"#fff",.72);
      break;
    case "charm":
      s+=`<g transform="translate(150 178)"><path d="M-30 44 Q-34 0 -16 -14 L-34 -28 L-10 -22 Q0 -30 10 -22 L34 -28 L16 -14 Q34 0 30 44 Z" fill="#3a6a2a" stroke="#1a3a10" stroke-width="3"/><circle cx="-10" cy="-2" r="5" fill="#fff"/><circle cx="10" cy="-2" r="5" fill="#fff"/>`
        +`<g${saA("sfx-pop",.35,.55)}><path d="M-10 4 Q-17 -1 -15 -6 Q-12 -9 -10 -5 Q-8 -9 -5 -6 Q-3 -1 -10 4 Z M10 4 Q3 -1 5 -6 Q8 -9 10 -5 Q12 -9 15 -6 Q17 -1 10 4 Z" fill="#ff3b8a"/></g><path d="M-8 18 Q0 24 8 18" fill="none" stroke="#1a3a10" stroke-width="2.4"/></g>`;
      s+=`<g transform="translate(196 170)"><g${saA("sfx-fall",.7,.45)}><path d="M0 -40 L5 -34 L5 10 L-5 10 L-5 -34 Z" fill="#d5d9e2" stroke="${K}" stroke-width="2"/><path d="M-12 10 L12 10 L12 15 L-12 15 Z M-3 15 L3 15 L3 30 L-3 30 Z" fill="#7a4a26" stroke="${K}" stroke-width="2"/></g></g>`;
      for(const [x,dl,sc] of [[110,.1,1],[150,.25,1.4],[190,.4,1],[130,.55,.8],[176,.7,.9]])s+=`<g transform="translate(${x} 150) scale(${sc})"><path d="M0 12 Q-14 2 -12 -6 Q-9 -14 0 -6 Q9 -14 12 -6 Q14 2 0 12 Z" fill="#ff5fa8" stroke="${K}" stroke-width="1.6"${saA("sfx-rise",.9,dl)}/></g>`;
      break;
    case "hex":
      s+=saFigure(150,178,"#2a1a3a");
      s+=`<g transform="translate(150 160)"><g${saA("sfx-spin",1.4,0,"animation-timing-function:linear")}><circle r="84" fill="none" stroke="#9b6bff" stroke-width="3" stroke-dasharray="10 6"/><circle r="70" fill="none" stroke="#c9b8ff" stroke-width="1.6"/>`
        +[0,60,120,180,240,300].map(a=>`<path d="M0 -84 l5 -9 l5 9 z" fill="#c9b8ff" transform="rotate(${a})"/>`).join("")+`</g>`
        +`<path d="M0 -66 L39 54 L-63 -20 L63 -20 L-39 54 Z" fill="none" stroke="#b48cff" stroke-width="3" pathLength="1" stroke-dasharray="1" ${saA("sfx-draw",.6,.2).slice(1)}/>`
        +`<circle r="66" fill="#9b6bff"${saA("sfx-flash",.6,.75)}/></g>`;
      s+=`<g transform="translate(150 72)"><g${saA("sfx-pop",.35,.8)}><path d="M-16 6 Q-16 -16 0 -16 Q16 -16 16 6 Q16 12 9 13 L9 20 L-9 20 L-9 13 Q-16 12 -16 6 Z" fill="#e6d6ff" stroke="${K}" stroke-width="2.4"/><circle cx="-6" cy="0" r="4" fill="${K}"/><circle cx="6" cy="0" r="4" fill="${K}"/></g></g>`;
      break;
    case "mend":
      s+=`<g transform="translate(150 150)"><circle r="70" fill="#5fd06a" opacity=".25"${saA("sfx-ring",1,.2)}/><circle r="70" fill="none" stroke="#9fffa0" stroke-width="4"${saA("sfx-ring",1,.45)}/>`
        +`<g${saA("sfx-pop",.45,.05)}><path d="M-16 -50 L16 -50 L16 -16 L50 -16 L50 16 L16 16 L16 50 L-16 50 L-16 16 L-50 16 L-50 -16 L-16 -16 Z" fill="#f4fff4" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M-10 -44 L-10 -10 L-44 -10" fill="none" stroke="#5fd06a" stroke-width="5"/></g></g>`;
      for(let i=0;i<8;i++)s+=saSpark(96+i*16,200-(i%3)*18,6+(i%2)*3,"#c9ffb0",.3+i*.08);
      break;
    case "ward":
      s+=saFigure(150,190);
      s+=`<g transform="translate(150 160)"><path d="M0 -92 Q60 -86 88 -60 Q96 20 0 96 Q-96 20 -88 -60 Q-60 -86 0 -92 Z" fill="#d4ad55" opacity=".14" stroke="#d4ad55" stroke-width="4" pathLength="1" stroke-dasharray="1" ${saA("sfx-draw",.55,.05).slice(1)}/>`
        +[[-40,-40],[0,-60],[40,-40],[-50,0],[0,-16],[50,0],[-30,40],[30,40]].map(([x,y],i)=>`<path d="M${x} ${y-14} l12 7 0 14 -12 7 -12 -7 0 -14 z" fill="#fff6c8" opacity=".55" stroke="#d4ad55" stroke-width="1.6"${saA("sfx-pop",.3,.35+i*.05)}/>`).join("")
        +`<path d="M0 -92 Q60 -86 88 -60 Q96 20 0 96 Q-96 20 -88 -60 Q-60 -86 0 -92 Z" fill="none" stroke="#fff" stroke-width="6"${saA("sfx-ring",.6,.85)}/></g>`;
      break;
    case "regrowth":
      const vine=(d,dl)=>`<path d="${d}" fill="none" stroke="#2f7a3a" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" ${saA("sfx-draw",.7,dl).slice(1)}/><path d="${d}" fill="none" stroke="#7fd06a" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="1" ${saA("sfx-draw",.7,dl).slice(1)}/>`;
      s+=vine("M150 300 Q130 230 156 180 Q180 130 150 80",0)+vine("M90 300 Q70 240 100 200 Q120 170 96 130",.15)+vine("M210 300 Q236 240 200 196 Q180 166 206 130",.25);
      for(const [x,y,a,dl] of [[146,200,-40,.4],[160,150,30,.5],[96,230,-30,.5],[104,170,40,.6],[206,226,30,.6],[198,170,-40,.7]])s+=`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 Q14 -14 28 0 Q14 14 0 0 Z" fill="#7fd06a" stroke="#1f5a2a" stroke-width="2"${saA("sfx-pop",.3,dl)}/></g>`;
      s+=`<g transform="translate(150 78)"><g${saA("sfx-pop",.4,.8)}>${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-12" rx="8" ry="12" fill="#ff8ad0" stroke="${K}" stroke-width="2" transform="rotate(${a})"/>`).join("")}<circle r="7" fill="#d4ad55" stroke="${K}" stroke-width="2"/></g></g>`;
      break;
    case "clair":
      s+=`<g transform="translate(150 120)"><g${saA("sfx-open",.45,.05)}><path d="M-110 0 Q0 -84 110 0 Q0 84 -110 0 Z" fill="#fff" stroke="${K}" stroke-width="5"/>`
        +`<g${saA("sfx-pop",.4,.35)}><circle r="38" fill="#ff5fa8" stroke="${K}" stroke-width="4"/><circle r="16" fill="${K}"/><circle cx="-10" cy="-10" r="7" fill="#fff"/></g></g>`
        +saRays(0,0,14,90,120,"#ff8ad0",3,.6)+`</g>`;
      for(let i=0;i<3;i++)s+=`<rect x="${78+i*52}" y="222" width="40" height="40" rx="6" fill="#f2e4c2" stroke="#3a2814" stroke-width="3" transform="rotate(${[-3,2,-1][i]} ${98+i*52} 242)"${saA("sfx-reveal",.4,.7+i*.15)}/>`;
      s+=`<path d="M118 242 L130 242 M170 242 L182 242" stroke="#3a2814" stroke-width="6"${saA("sfx-fade",.6,.9)}/>`;
      break;
    case "blink":
      const portal=(x,dl)=>`<g transform="translate(${x} 170)"><g${saA("sfx-pop",.3,dl)}><g${saA("sfx-spin",1.2,dl,"animation-timing-function:linear")}><ellipse rx="34" ry="48" fill="#0a2a3a" stroke="#8fb8c8" stroke-width="5"/><path d="M0 -40 A30 40 0 0 1 26 10 M0 40 A30 40 0 0 1 -26 -10" fill="none" stroke="#e6fbff" stroke-width="3"/></g></g></g>`;
      s+=portal(70,0)+portal(230,.35);
      s+=saFigure(70,182,"#e6fbff",saA("sfx-blinkout",.6,.2))+saFigure(230,182,"#e6fbff",saA("sfx-blinkin",.9,.2));
      s+=`<path d="M100 150 Q150 110 200 150" fill="none" stroke="#8fb8c8" stroke-width="3" stroke-dasharray="4 8"${saA("sfx-fade",.8,.3)}/>`+saSpark(150,118,10,"#e6fbff",.45);
      break;
    case "haste":
      for(let i=0;i<7;i++)s+=`<g transform="translate(150 ${60+i*30})"><path d="M-70 0 L70 0" stroke="${i%2?"#8fb8c8":"#e6fbff"}" stroke-width="${3+i%3*2}" stroke-linecap="round"${saA("sfx-streak",.55,i*.08)}/></g>`;
      s+=`<g transform="translate(150 150)"><g${saA("sfx-zoom",.9,.2)}><path d="M-60 -50 L-10 0 L-60 50 L-36 50 L14 0 L-36 -50 Z M-6 -50 L44 0 L-6 50 L18 50 L68 0 L18 -50 Z" fill="#e6fbff" stroke="${K}" stroke-width="5" stroke-linejoin="round"/></g></g>`;
      break;
    case "warp":
      s+=`<g transform="translate(150 150)"><circle r="104" fill="none" stroke="#8fb8c8" stroke-width="3" opacity=".6"/>${[...Array(12)].map((_,i)=>`<path d="M0 -104 L0 -92" stroke="#e6fbff" stroke-width="4" transform="rotate(${i*30})"/>`).join("")}`
        +`<g${saA("sfx-spinr",1.3,0,"animation-timing-function:ease-in-out")}><path d="M0 0 L0 -80" stroke="#e6fbff" stroke-width="5" stroke-linecap="round"/></g><g${saA("sfx-spinr",1.3,0,"animation-timing-function:linear;animation-iteration-count:1")}><path d="M0 0 L54 0" stroke="#8fb8c8" stroke-width="7" stroke-linecap="round" transform="rotate(-60)"/></g>`
        +`<g${saA("sfx-flip",.9,.2)}><path d="M-34 -60 L34 -60 L34 -52 Q34 -16 8 0 Q34 16 34 52 L34 60 L-34 60 L-34 52 Q-34 16 -8 0 Q-34 -16 -34 -52 Z" fill="#e6fbff" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M-24 52 Q-24 30 0 22 Q24 30 24 52 Z M-22 -46 L22 -46 Q18 -26 0 -14 Q-18 -26 -22 -46 Z" fill="#d4ad55"/><path d="M-40 -60 L40 -60 M-40 60 L40 60" stroke="${K}" stroke-width="9" stroke-linecap="round"/></g></g>`;
      break;
    case "chant":
      s+=`<g transform="translate(92 176)"><g${saA("sfx-pop",.35,0)}><path d="M-34 24 L30 -34 L48 -18 L-8 38 Q-22 48 -32 40 Q-42 32 -34 24 Z" fill="#c98a3c" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M30 -34 L48 -18 L58 -30 L40 -46 Z" fill="#d4ad55" stroke="${K}" stroke-width="3.4"/></g></g>`;
      for(const dl of [.25,.45,.65])s+=`<g transform="translate(150 140)"><path d="M0 -40 A40 40 0 0 1 0 40" fill="none" stroke="#d4ad55" stroke-width="6" stroke-linecap="round"${saA("sfx-ring",.7,dl)}/></g>`;
      for(const [x,y,dl] of [[206,196,.55],[244,172,.7],[222,236,.85]])s+=saFigure(x,y,"#3a1a1a",saA("sfx-glow",.6,dl,"--gc:#ff5a3a"));
      break;
    case "massmend":
      s+=`<g transform="translate(150 150)"><circle r="40" fill="#5fd06a"${saA("sfx-ring",.9,.3)}/><circle r="40" fill="none" stroke="#9fffa0" stroke-width="5"${saA("sfx-ring",.9,.55)}/>`
        +`<g${saA("sfx-spin",1.4,0,"animation-timing-function:linear")}>${[0,90,180,270].map(a=>`<g transform="rotate(${a}) translate(0 -88) rotate(${-a})"><path d="M-7 -20 L7 -20 L7 -7 L20 -7 L20 7 L7 7 L7 20 L-7 20 L-7 7 L-20 7 L-20 -7 L-7 -7 Z" fill="#f4fff4" stroke="${K}" stroke-width="3"${saA("sfx-pop",.3,.1+a/900)}/></g>`).join("")}</g>`
        +`<g${saA("sfx-pop",.4,.15)}><path d="M-12 -38 L12 -38 L12 -12 L38 -12 L38 12 L12 12 L12 38 L-12 38 L-12 12 L-38 12 L-38 -12 L-12 -12 Z" fill="#f4fff4" stroke="${K}" stroke-width="4" stroke-linejoin="round"/></g></g>`;
      break;
    case "beacon":
      s+=`<g transform="translate(150 300)"><rect x="-26" y="-300" width="52" height="300" fill="#fff6c8" opacity=".8"${saA("sfx-beam",1.3,.05,"transform-origin:bottom")}/><rect x="-10" y="-300" width="20" height="300" fill="#fff"${saA("sfx-beam",1.3,.1,"transform-origin:bottom")}/></g>`;
      s+=`<g transform="translate(150 258)"><ellipse rx="70" ry="14" fill="none" stroke="#8fb8c8" stroke-width="4"${saA("sfx-ring",.8,.2)}/></g>`;
      s+=`<g transform="translate(150 70)"><g${saA("sfx-pop",.4,.45)}><path d="M0 -40 L11 -12 L40 -10 L17 8 L25 37 L0 20 L-25 37 L-17 8 L-40 -10 L-11 -12 Z" fill="#fff6c8" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/></g></g>`+saRays(150,70,12,44,70,"#fff6c8",3,.55);
      s+=saFigure(150,236,"#e6fbff",saA("sfx-blinkin",.8,.3));
      break;
  }
  return s;}
/* Plays the animation and its sound, then calls done() (also on tap, or straight away with reduced motion). */
function spellAnim(id,done){
  const S=SPELLS[id],col=SPELL_COL[S.school]||"#8fb8c8";
  if(!clip("spell-"+id,.85)&&!clip("spell-cast",.8))SFX.play("spell",id);
  const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(calm){done();return;}
  document.querySelectorAll(".spellfx").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="spellfx";ov.style.setProperty("--sc",col);ov.setAttribute("role","presentation");
  ov.innerHTML=`<div class="sfx-stage"><svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${spellScene(id)}</svg><div class="sfx-name">${esc(S.n)}</div></div>`;
  document.body.appendChild(ov);let fin=false;
  const end=()=>{if(fin)return;fin=true;ov.classList.add("out");setTimeout(()=>ov.remove(),220);done();};
  ov.addEventListener("click",end);setTimeout(end,1550);}
/* Avatar and hotbar flash in the spell's colour. */
function castFx(school){ui.castAt=Date.now();const c=SPELL_COL[school]||"#8fb8c8";for(const el of [$("sheet"),$("hotbar")]){if(!el)continue;el.style.setProperty("--castc",c);el.classList.remove("casting");void el.offsetWidth;el.classList.add("casting");setTimeout(()=>el.classList.remove("casting"),1300);}}
/* Spell art: a round badge in the school colour with the spell's glyph (100 units). */
function spellGlyph(id){
  const K=INK,W="#fff";
  switch(id){
    case "firebolt":return `<path d="M50 18 Q66 38 62 54 Q72 48 70 40 Q82 58 72 74 Q62 86 50 86 Q34 86 28 72 Q22 56 36 44 Q36 54 44 56 Q38 36 50 18 Z" fill="#ffb21f" stroke="${K}" stroke-width="3.4"/><path d="M50 50 Q58 60 56 70 Q52 78 46 76 Q40 72 44 62 Q46 58 50 50 Z" fill="#fff3b0" stroke="none"/>`;
    case "chain":return `<path d="M56 14 L30 52 L46 52 L36 86 L70 44 L54 44 L64 14 Z" fill="#e8f4ff" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/><path d="M22 34 L30 40 M78 60 L70 66 M24 70 L32 64" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`;
    case "charm":return `<path d="M50 80 Q20 60 22 40 Q24 26 38 26 Q46 26 50 36 Q54 26 62 26 Q76 26 78 40 Q80 60 50 80 Z" fill="#ff5fa8" stroke="${K}" stroke-width="3.4"/><path d="M34 36 Q36 32 40 32" stroke="${W}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="74" cy="22" r="4" fill="${W}"/><circle cx="24" cy="70" r="3" fill="${W}"/>`;
    case "hex":return `<path d="M50 18 Q78 18 78 46 Q78 60 68 64 L68 76 L32 76 L32 64 Q22 60 22 46 Q22 18 50 18 Z" fill="#e6d6ff" stroke="${K}" stroke-width="3.4"/><circle cx="38" cy="46" r="7" fill="#5a2a9e"/><circle cx="62" cy="46" r="7" fill="#5a2a9e"/><path d="M42 66 L42 76 M50 66 L50 76 M58 66 L58 76" stroke="${K}" stroke-width="2.6"/><path d="M20 22 L28 30 M80 22 L72 30" stroke="#c9b8ff" stroke-width="3" stroke-linecap="round"/>`;
    case "mend":return `<path d="M40 20 L60 20 L60 40 L80 40 L80 60 L60 60 L60 80 L40 80 L40 60 L20 60 L20 40 L40 40 Z" fill="#f4fff4" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/><path d="M44 26 L44 44 L26 44" stroke="#5fd06a" stroke-width="3" fill="none"/>`;
    case "ward":return `<path d="M50 14 L80 24 L78 52 Q74 74 50 86 Q26 74 22 52 L20 24 Z" fill="#fff6c8" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/><path d="M50 26 L50 74 M34 44 L66 44" stroke="#c99a1a" stroke-width="5" stroke-linecap="round"/>`;
    case "regrowth":return `<path d="M24 78 Q22 36 74 22 Q80 64 40 76 Z" fill="#9fe08a" stroke="${K}" stroke-width="3.4"/><path d="M28 74 Q44 50 66 32 M44 58 L40 44 M54 48 L58 38" stroke="#2f7a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case "clair":return `<path d="M12 50 Q50 14 88 50 Q50 86 12 50 Z" fill="#fff" stroke="${K}" stroke-width="3.4"/><circle cx="50" cy="50" r="16" fill="#ff5fa8" stroke="${K}" stroke-width="3"/><circle cx="50" cy="50" r="7" fill="${K}"/><circle cx="45" cy="45" r="3" fill="${W}"/>`;
    case "blink":return `<path d="M50 50 m0 -6 a6 6 0 1 1 -6 6 a12 12 0 1 1 12 12 a18 18 0 1 1 -18 -18 a24 24 0 1 1 24 24" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M50 50 m0 -6 a6 6 0 1 1 -6 6 a12 12 0 1 1 12 12 a18 18 0 1 1 -18 -18 a24 24 0 1 1 24 24" fill="none" stroke="#e6fbff" stroke-width="3.4" stroke-linecap="round"/>`;
    case "haste":return `<path d="M22 24 L48 50 L22 76 L34 76 L60 50 L34 24 Z M46 24 L72 50 L46 76 L58 76 L84 50 L58 24 Z" fill="#e6fbff" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`;
    case "warp":return `<path d="M30 16 L70 16 L70 22 Q70 42 54 50 Q70 58 70 78 L70 84 L30 84 L30 78 Q30 58 46 50 Q30 42 30 22 Z" fill="#e6fbff" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/><path d="M38 76 Q38 66 50 62 Q62 66 62 76 Z M40 28 L60 28 Q58 38 50 44 Q42 38 40 28 Z" fill="#d4ad55" stroke="none"/><path d="M26 16 L74 16 M26 84 L74 84" stroke="${K}" stroke-width="6" stroke-linecap="round"/>`;
    case "chant":return `<path d="M24 64 L60 22 L76 34 L44 74 Q34 82 26 76 Q20 70 24 64 Z" fill="#c98a3c" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/><path d="M60 22 L76 34 L82 26 L66 14 Z" fill="#d4ad55" stroke="${K}" stroke-width="3"/><path d="M70 50 Q80 54 82 64 M76 44 Q88 50 90 62" stroke="${W}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case "massmend":return `<circle cx="50" cy="50" r="30" fill="none" stroke="#f4fff4" stroke-width="4" stroke-dasharray="6 6"/><path d="M42 30 L58 30 L58 42 L70 42 L70 58 L58 58 L58 70 L42 70 L42 58 L30 58 L30 42 L42 42 Z" fill="#f4fff4" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/>`+[[50,14],[86,50],[50,86],[14,50]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#5fd06a" stroke="${K}" stroke-width="2"/>`).join("");
    case "beacon":return `<path d="M44 86 L46 46 L54 46 L56 86 Z" fill="#c9cdd6" stroke="${K}" stroke-width="3"/><path d="M50 12 L56 30 L74 32 L60 42 L64 60 L50 50 L36 60 L40 42 L26 32 L44 30 Z" fill="#fff6c8" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"/><path d="M20 20 L30 28 M80 20 L70 28" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`;
  }
  return "";}
function spellIcon(id){
  const S=SPELLS[id],c=SPELL_COL[S&&S.school]||"#8fb8c8",g="sp"+(++avUid);
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs><radialGradient id="${g}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${shadeHex(c,.45)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shadeHex(c,-.45)}"/></radialGradient></defs>`
    +`<circle cx="50" cy="50" r="46" fill="url(#${g})" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35"/>${spellGlyph(id)}</svg>`;}
/* Consumables, cel-shaded like the gear and pets: glass with a liquid line and a curved glint, corks and wax,
   parchment with a seal, a fused bomb, on a dark teal tile (the consumables' colour in the backpack) with a soft glow
   in the item's colour behind it. Drawn at final stroke weight, so they skip the comic outline pass. */
const CONS_ICON={potion:1,focus:1,mana:1,antidote:1,scroll:1,smoke:1};
const celDefs=(u,dx)=>`<filter id="${u}fx" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
<feFlood flood-color="#fff0dc" result="warm"/><feBlend in="SourceGraphic" in2="warm" mode="multiply" result="lit"/>
<feOffset in="SourceAlpha" dx="${dx||5}" dy="-1.6" result="so"/><feComposite in="SourceAlpha" in2="so" operator="out" result="sb"/>
<feFlood flood-color="#1a1030" flood-opacity=".4"/><feComposite in2="sb" operator="in" result="shd"/>
<feOffset in="SourceAlpha" dx="-1.7" dy=".4" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="rim"/>
<feFlood flood-color="#ffb04a" flood-opacity=".9"/><feComposite in2="rim" operator="in" result="rimc"/>
<feComposite in="lit" in2="SourceAlpha" operator="in" result="litc"/>
<feMerge><feMergeNode in="litc"/><feMergeNode in="shd"/><feMergeNode in="rimc"/></feMerge></filter>`;
function consIcon(k){
  const u="ci"+(++avUid),K=INK;
  const P=(d,c,x)=>`<path d="${d}" fill="${c}" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"${x||""}/>`,O=(d,c,x)=>`<path d="${d}" fill="${c}" stroke="none"${x||""}/>`;
  const L=(d,w,c,x)=>`<path d="${d}" fill="none" stroke="${c||K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x||""}/>`;
  const glowC={potion:"#ff3a4a",focus:"#ffb21f",mana:"#3f8aff",antidote:"#5fd06a",scroll:"#ffd78a",smoke:"#ff8a1f"}[k];
  let s=`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${celDefs(u)}
<radialGradient id="${u}bg" cx="50%" cy="42%" r="72%"><stop offset="0" stop-color="#efe4c8"/><stop offset="1" stop-color="#bfa678"/></radialGradient>
<radialGradient id="${u}g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${glowC}" stop-opacity=".55"/><stop offset="1" stop-color="${glowC}" stop-opacity="0"/></radialGradient></defs>
<rect width="100" height="100" fill="url(#${u}bg)"/><circle cx="50" cy="58" r="40" fill="url(#${u}g)"/><ellipse cx="50" cy="90" rx="26" ry="4" fill="#000" opacity=".4"/>`;
  let b="",top="";
  // a round flask: neck, cork, glass, liquid with a lighter surface, bubbles, and a curved glint
  const flask=(liq,liqL,liqD,cork)=>P("M44 26 L56 26 L56 38 Q78 46 78 64 Q78 88 50 88 Q22 88 22 64 Q22 46 44 38 Z","#e8f4f8")
    +P("M25 60 Q50 53 75 60 Q76 86 50 86 Q24 86 25 60 Z",liq,' stroke-width="2"')+O("M26 66 Q28 84 46 86 Q32 80 30 66 Z",liqD,' opacity=".85"')
    +O("M26 60 Q50 54 74 60 Q50 64 26 60 Z",liqL)+P(`M41 14 L59 14 L58 26 L42 26 Z`,cork||"#c98a3c",' stroke-width="2.6"')+L("M44 18 L56 18 M44 22 L56 22",1,"#8a5a24")
    +L("M41 26 L59 26",3.4);
  const glint=`<path d="M30 54 Q28 64 32 74" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/><circle cx="34" cy="48" r="2" fill="#fff" opacity=".8"/><path d="M56 30 L56 36" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
  const bubbles=(c)=>`<circle cx="58" cy="74" r="2.4" fill="none" stroke="${c}" stroke-width="1.4"/><circle cx="48" cy="80" r="1.6" fill="none" stroke="${c}" stroke-width="1.2"/><circle cx="64" cy="68" r="1.2" fill="${c}"/>`;
  switch(k){
    case "potion": b=flask("#e8283c","#ff6a6a","#a3172a")+P("M44 70 Q44 64 50 68 Q56 64 56 70 Q56 75 50 79 Q44 75 44 70 Z","#fff4f4",' stroke-width="1.8"');top=glint+bubbles("#ffb0b0");break;
    case "focus": b=flask("#ff9a1f","#d4ad55","#c46a10")+P("M50 62 L53.4 69 L61 69.6 L55.2 74.6 L57 82 L50 78 L43 82 L44.8 74.6 L39 69.6 L46.6 69 Z","#fff6c8",' stroke-width="1.8"');top=glint+bubbles("#fff0a0");break;
    case "mana": b=flask("#2f78d0","#7fb8ff","#1a4a8a","#7a5a9a")+L("M36 74 Q44 66 52 72 Q60 78 66 70",2,"#bfe0ff");top=glint+`<path d="M60 76 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1 Z" fill="#fff"/><path d="M40 70 l.7 1.8 1.8 .7 -1.8 .7 -.7 1.8 -.7 -1.8 -1.8 -.7 1.8 -.7 Z" fill="#fff"/>`;break;
    case "antidote":
      b=P("M43 24 L57 24 L57 34 L66 40 L66 84 Q66 90 60 90 L40 90 Q34 90 34 84 L34 40 L43 34 Z","#e8f4f8")+P("M36 54 L64 54 L64 84 Q64 88 59 88 L41 88 Q36 88 36 84 Z","#5fd06a",' stroke-width="2"')
        +O("M36 58 L44 58 L44 88 L41 88 Q36 88 36 84 Z","#3a9a46")+O("M36 54 L64 54 L64 58 L36 58 Z","#9af0a0")
        +P("M42 12 L58 12 L58 24 L42 24 Z","#7a4a26",' stroke-width="2.6"')+O("M42 20 Q46 26 50 21 Q54 26 58 20 L58 24 L42 24 Z","#c0392b")
        +P("M38 62 L62 62 L62 78 L38 78 Z","#f4ead0",' stroke-width="1.8"')+P("M50 64 Q57 68 50 76 Q43 68 50 64 Z","#3a9a46",' stroke-width="1.4"')+L("M50 66 L50 75",1,"#f4ead0");
      top=`<path d="M38 44 L38 52" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M40 82 L40 86" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`;break;
    case "scroll":
      b=P("M24 24 L76 24 L76 76 L24 76 Z","#f4ead0")+O("M24 24 L34 24 L34 76 L24 76 Z","#d8c8a2")
        +`<ellipse cx="24" cy="50" rx="8" ry="27" fill="#e8dcb8" stroke="${K}" stroke-width="3"/><ellipse cx="76" cy="50" rx="8" ry="27" fill="#e8dcb8" stroke="${K}" stroke-width="3"/><ellipse cx="76" cy="50" rx="3" ry="22" fill="#c9b88e"/>`
        +L("M38 34 L66 34 M38 41 L68 41 M38 48 L62 48 M38 55 L66 55 M38 62 L56 62",1.8,"#8a7a5a")
        +L("M50 76 L44 92 M54 76 L60 92",4,"#c0392b")+`<circle cx="52" cy="72" r="8" fill="#c0392b" stroke="${K}" stroke-width="2.4"/><path d="M48 70 L52 76 L56 70" fill="none" stroke="#7a1a12" stroke-width="1.6"/>`;
      top=`<path d="M70 30 L70 68" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><circle cx="54" cy="69" r="1.6" fill="#ff8a7a"/>`;break;
    case "smoke":
      b=`<circle cx="46" cy="62" r="26" fill="#2a2733" stroke="${K}" stroke-width="3.2"/>`+O("M24 66 Q26 84 44 88 Q30 80 30 64 Z","#15131c")
        +L("M30 70 Q46 76 62 70",1.4,"#4a4658")+P("M39 32 L55 32 L55 40 L39 40 Z","#9aa0ad",' stroke-width="2.4"')+L("M42 34 L42 38 M47 34 L47 38 M52 34 L52 38",1,"#5b5f6e")
        +L("M53 32 Q60 20 70 22",3.4)+L("M53 32 Q60 20 70 22",1.6,"#c9a46a");
      top=`<circle cx="73" cy="20" r="9" fill="#ff8a1f" opacity=".35"/><path d="M73 12 L75.4 17.6 L81 18.4 L76.6 22.2 L78 28 L73 25 L68 28 L69.4 22.2 L65 18.4 L70.6 17.6 Z" fill="#d4ad55" stroke="${K}" stroke-width="1.4"/>`
        +`<path d="M34 48 Q40 42 48 42" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/><circle cx="32" cy="56" r="1.8" fill="#fff" opacity=".6"/>`;break;
  }
  return s+`<g filter="url(#${u}fx)">${b}</g>${top}<rect x="0" y="0" width="100" height="100" fill="none" stroke="${K}" stroke-width="5"/></svg>`;
}
/* A spell tome: leather over boards in the school's colour, gilt corner caps, a clasp, page edges, and the school's
   glyph glowing on the cover. The tile behind it keeps the tome's rarity colour. */
function tomeIcon(id){
  const S=SPELLS[id],c=SPELL_COL[S&&S.school]||"#8fb8c8",cd=shadeHex(c,-.45),cdd=shadeHex(c,-.65),u="tm"+(++avUid),K=INK;
  const P=(d,f,x)=>`<path d="${d}" fill="${f}" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"${x||""}/>`;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${celDefs(u)}
<radialGradient id="${u}g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
<rect width="100" height="100" fill="${RAR_BG[S.rar]||PAPER}"/><rect width="100" height="100" fill="#000" opacity=".25"/><ellipse cx="52" cy="92" rx="30" ry="4" fill="#000" opacity=".4"/>
<g filter="url(#${u}fx)">`
    +P("M24 16 L76 16 Q82 16 82 22 L82 84 Q82 90 76 90 L24 90 Z","#f4ead0")+`<path d="M78 22 L78 86 M74 20 L74 88" stroke="#c9b88e" stroke-width="1.2"/>`
    +P("M18 13 L70 13 Q77 13 77 20 L77 81 Q77 88 70 88 L18 88 Z",cd)+`<path d="M18 13 L28 13 L28 88 L18 88 Z" fill="${cdd}" stroke="${K}" stroke-width="2.4"/>`
    +`<path d="M20 26 L26 26 M20 52 L26 52 M20 76 L26 76" stroke="${c}" stroke-width="2.4" opacity=".8"/>`
    +`<path d="M33 20 L71 20 L71 81 L33 81 Z" fill="none" stroke="#d4ad55" stroke-width="2" opacity=".9"/><path d="M36 23 L68 23 L68 78 L36 78 Z" fill="none" stroke="#d4ad55" stroke-width=".9" opacity=".6"/>`
    +[[71,13,-1,1],[71,88,-1,-1]].map(([x,y,dx,dy])=>`<path d="M${x} ${y} L${x+6} ${y} Q${x+6+0*dx} ${y} ${x+6} ${y+6*dy} L${x+6} ${y+10*dy} Z" fill="#d8b04a" stroke="${K}" stroke-width="2"/>`).join("")
    +`<path d="M74 44 L84 44 L84 56 L74 56 Z" fill="#d8b04a" stroke="${K}" stroke-width="2.2"/><circle cx="80" cy="50" r="1.8" fill="${K}"/>`
    +`</g><circle cx="52" cy="50" r="20" fill="url(#${u}g)" opacity=".7"/><g transform="translate(52 50) scale(.42) translate(-50 -50)">${spellGlyph(id)}</g>`
    +`<path d="M24 18 L66 18" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round"/><rect x="0" y="0" width="100" height="100" fill="none" stroke="${K}" stroke-width="5"/></svg>`;}
function renderSpellbook(){
  const sec=$("spellPanel"),el=$("spellbook");if(!sec||!el)return;
  const known=player.spells||[],tomes=player.tomes||[];sec.hidden=!known.length&&!tomes.length;if(sec.hidden)return;
  const pr=prepRow(),n=spellSlots(),mp=player.mp||0;
  let h=`<div class="barrow"><div class="top"><span class="label">Mana</span><span class="num">${mp} / ${MP_MAX}</span></div><div class="bar mp" role="progressbar" aria-label="Mana" aria-valuemin="0" aria-valuemax="${MP_MAX}" aria-valuenow="${mp}"><b style="width:${(mp/MP_MAX*100).toFixed(1)}%"></b></div></div>`;
  h+=`<p class="muted sb-hint">Finished quests charge mana (bigger quests more; INT helps), and it refills on its own at <b>${manaRate()} an hour</b> (faster with more INT). <b>${pr.length} of ${n}</b> spells prepared on your hotbar${n<4?` · ${n<3?"3 slots at level 10":"4 slots at level 20"}`:""}.</p>`;
  if(tomes.length)h+=`<div class="sb-list">${tomes.map((id,i)=>{const S=SPELLS[id];return `<div class="sb-row tome"><span class="sb-ico">${tomeIcon(id)}</span><div class="what"><b class="rar-${S.rar}">Tome of ${esc(S.n)}</b><span>${RARITY[S.rar].n} · unread</span></div><button class="btn gold sm" type="button" data-sbread="${id}">Read</button></div>`;}).join("")}</div>`;
  h+=`<div class="sb-list">${known.map(id=>{const S=SPELLS[id],on=pr.includes(id);return `<div class="sb-row${on?" on":""}"><span class="sb-ico">${spellIcon(id)}</span><div class="what"><div class="sb-name"><b class="rar-${S.rar}">${esc(S.n)}</b><span class="sb-cost${mp<S.cost?" low":""}">${S.cost} mana</span>${S.party?`<span class="sb-cost party">Party</span>`:""}</div><span class="sb-d">${esc(S.d)}.</span></div>
    <div class="sb-btns"><button class="btn sm" type="button" data-sbcast="${id}" ${mp<S.cost?"disabled":""}>Cast</button><button class="btn ghost sm" type="button" data-sbprep="${id}">${on?"Unprepare":"Prepare"}</button></div></div>`;}).join("")}</div>`;
  if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;
  el.querySelectorAll("[data-sbread]").forEach(b=>b.onclick=()=>readTome(b.dataset.sbread));
  el.querySelectorAll("[data-sbcast]").forEach(b=>b.onclick=()=>castSpell(b.dataset.sbcast));
  el.querySelectorAll("[data-sbprep]").forEach(b=>b.onclick=()=>prepToggle(b.dataset.sbprep));}
/* ---------- Potion sickness ----------
   Drinking a potion (healing, mana or Focus) starts a cooldown: 30 minutes, 3 fewer for each CON level above 1
   (10 at the least). The belt won't pour another during it. Drinking one anyway, from the bag or any other button,
   poisons you: 2 HP per stack every 15 minutes (never below 1 HP) until you drink a Poison Antidote.
   Healing restores HP but doesn't cure poison. The antidote itself never causes sickness. */
const SICK_BASE=30,SICK_PER=3,SICK_MIN=10,POISON_TICK=15*6e4,POISON_DMG=2,MANA_POT=40,POTION_KINDS=new Set(["potion","mana","focus"]);
const sickMins=p=>Math.max(SICK_MIN,SICK_BASE-SICK_PER*(lvlOf(p||player,"CON")-1));
const sickLeft=()=>Math.max(0,((player&&player.sickUntil)||0)-Date.now());
function quaff(hud){
  const left=sickLeft();
  if(left>0&&hud){toast(`Potion sickness: ${fmtLeft(left)} to go. Your belt won't pour another until it passes.`,"bad");return false;}
  if(left>0){poisonTick();const n=((player.poison&&player.poison.n)||0)+1;player.poison={n,at:(player.poison&&player.poison.at)||Date.now()};bump("poisoned");
    pushEvent(`Drank a potion during potion sickness: poisoned ×${n}`,true);
    setTimeout(()=>toastH(`<span class="big">Poisoned ×${n}</span> Your stomach turns itself inside out. You'll lose ${POISON_DMG*n} HP every 15 minutes until you drink a Poison Antidote. Healing won't cure it.`,"bad"),600);}
  player.sickUntil=Date.now()+sickMins()*6e4;return true;}
/* Poison bites in 15-minute ticks, counted from when it took hold (so time away counts too). */
function poisonTick(){const ps=player&&player.poison;if(!ps)return 0;const n=Math.floor((Date.now()-ps.at)/POISON_TICK);if(n<1)return 0;
  ps.at+=n*POISON_TICK;const d=Math.min(Math.max(0,player.hp-1),n*POISON_DMG*ps.n);player.hp-=d;if(d)pushEvent(`Poison: −${d} HP`,true);return d;}
function drinkMana(o){const hud=o===true;
  if(bagN("mana")<1)return;if(!(player.spells||[]).length){toast("You don't know any spells yet, so there's nothing for mana to fuel.");return;}
  if((player.mp||0)>=MP_MAX){toast("Your mana is already full.");return;}
  if(!quaff(hud))return;addBag("mana",-1);const g=Math.min(MANA_POT,MP_MAX-(player.mp||0));player.mp=(player.mp||0)+g;bump("manaPots");
  if(!clip("potion-drink",.9))SFX.play("pop");persist();render();toast(`Glug. +${g} mana.`);}
function drinkAntidote(){if(bagN("antidote")<1)return;if(!player.poison){toast("You're not poisoned.");return;}
  poisonTick();addBag("antidote",-1);player.poison=null;bump("antidotes");pushEvent("Drank a Poison Antidote");if(!clip("potion-drink",.9))SFX.play("pop");
  persist();render();toast("The antidote burns all the way down. Then the poison's gone.");}
setInterval(()=>{try{if(!playerExists||!player||!(sickLeft()>0||player.poison||player.sickUntil))return;
  const d=poisonTick();if(d){persist();render();}else{if(player.sickUntil&&sickLeft()<=0)player.sickUntil=0;ui.hbHtml=null;renderHotbar();try{renderSheet();}catch(e){}}}catch(e){}},30000);
/* ---------- Consumables ---------- */
function drinkFocus(o){
  if(bagN("focus")<1||player.focused)return;if(!quaff(o===true))return;
  addBag("focus",-1);player.focused=true;bump("focusDrunk");pushEvent("Drank a Potion of Focus");say("focus",{});
  persist();render();toast("Focused. Your next finished quest earns double XP.");
}
function useScroll(id){
  const t=tasks.find(x=>x.id===id);if(!t||t.done||!t.due||bagN("scroll")<1)return;
  const td=today(),prev=Object.assign({},t);
  const nt=Object.assign({},t,{due:t.due<td?addDays(td,2):addDays(t.due,2)});
  addBag("scroll",-1);ui.menu=null;bump("scrolls");
  tasks=tasks.map(x=>x.id===id?nt:x);
  pushEvent(`Scroll of Extension: "${t.title}" now due ${fmtDue(nt.due)}`);say("scroll",{});
  store.saveTask(nt).catch(writeFailed);persist();render();
  toast(`"${esc(t.title)}" is now due ${fmtDue(nt.due)}.`,"",()=>{addBag("scroll",1);tasks=tasks.map(x=>x.id===id?prev:x);store.saveTask(prev).catch(writeFailed);persist();render();});
}
function useSmoke(id){
  const t=tasks.find(x=>x.id===id);if(!t||t.done||!t.rec||isResting(t)||bagN("smoke")<1)return;
  const td=today(),prev=JSON.parse(JSON.stringify(t));
  const nt=Object.assign({},t,{due:recNextAfter(t.rec,t.due&&t.due>td?t.due:td),stepXp:0,stepGold:0,steps:(t.steps||[]).map(s=>({id:s.id,text:s.text,done:false}))});
  addBag("smoke",-1);ui.menu=null;bump("smokes");
  tasks=tasks.map(x=>x.id===id?nt:x);
  pushEvent(`Smoke Bomb: skipped "${t.title}"`);say("smoke",{});
  store.saveTask(nt).catch(writeFailed);persist();render();
  toast(`Skipped "${esc(t.title)}". Next one ${fmtDue(nt.due)}. Chain intact.`,"",()=>{addBag("smoke",1);tasks=tasks.map(x=>x.id===id?prev:x);store.saveTask(prev).catch(writeFailed);persist();render();});
}
function buyCons(k){
  const c=CONSUMABLES[k];if(!c||player.gold<priceOf(c.price))return;SFX.play("coin");
  player.gold-=priceOf(c.price);addBag(k,1);pushEvent(`Bought a ${c.n}`);
  persist();render();toast(`${c.n} added to your bag.`);
}

/* ---------- Final-day stairwell countdown ---------- */
function stairwellEnd(b){return dayStartMs(addDays(b.week,7));}
function fmtLeft(ms){ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?`${h}h ${m}m`:`${m}m`;}
function finalDay(b){b=b||player.boss;return !!(b&&b.tier!=null&&!b.defeated&&daysBetween(b.week,today())>=6);}
/* Fight a lair you've found: from its doorway (or wherever, for the Floor boss at the stairs you're standing at). */
function fightLair(i){
  const b=player.boss;if(!lairMode(b)||b.cur!=null)return;
  const res=engageLair(i);if(!res)return;
  persist();bossAppear();render();
  if(res.loot)setTimeout(()=>lootToast(res.loot),400);
  else toast(`<span class="big">Into the lair!</span> <b>${esc(b.name)}</b>, the ${esc(TIERS[b.tier].n)}.${res.charge?` Your stored Charge hits for <b>${res.charge}</b>.`:""} Every quest hits it now. You can retreat from the boss window.`,"lvl");
}
function retreatLair(){
  const b=player.boss;if(!lairMode(b)||b.cur==null)return;const n=b.name;
  lairSave(b);b.cur=null;b.engaged=false;pushEvent(`Retreated from ${n}`);
  persist();render();toastH(`You back out of the lair. <b>${esc(n)}</b> keeps its wounds. Quests store Charge again until your next fight.`);
}
/* Where a lair's doorway is on your map (the stairwell for the Floor boss), or -1 for a roamer. */
function lairDoor(m,i){const b=player.boss;if(!m||!b||!b.lairs[i])return -1;if(b.lairs[i].t===5)return mapLen(m)-1;const c=(m.lairs||[]).find(x=>x.li===i);return c?c.link:-1;}
/* The found-a-boss card: fight now, or mark it for later. */
function lairPrompt(i){
  if(document.querySelector(".victory")){setTimeout(()=>lairPrompt(i),800);return;}
  const b=player.boss;if(!lairMode(b)||b.defeated)return;const L=b.lairs[i];if(!L||L.dead)return;
  const m=ensureMap(),door=lairDoor(m,i),here=m&&m.pos===door,T=TIERS[L.t],chg=b.charge||0,left=Math.max(0,L.hp-(L.d||0)+(L.h||0)),fog=themeFx(player).fog;
  const busy=b.cur!=null&&b.cur!==i;
  const acts=busy?[]:here?[{label:"Fight now",gold:true,fn:()=>fightLair(i)},{label:"Later",fn:()=>{}}]
    :door>=0?[{label:"Walk to its door",gold:true,fn:()=>{mapGo(door);toast(`Heading back to ${esc(L.n)}'s lair: room ${door+1}.`);}}]:[];
  zoomCard({kind:"boss",title:L.n,art:`<div class="zboss bossart">${bossSVG(L.n,false,{tier:L.t})}</div>`,
    sub:`${esc(T.n)} · Floor ${b.floor}${L.t===5?" · guards the stairwell":door>=0?` · lair off room ${door+1}`:""}${BOSS_TAG[L.n]?` · ${esc(BOSS_TAG[L.n])}`:""}`,
    tiles:[["HP",fog?"???":`${left} / ${L.hp}`],["Your Charge",`⚡ ${chg}`],["Drops",esc(BOXES[T.box].n)],["Bosses slain",`${b.lairs.filter(l=>l.dead).length}`]],
    body:`${busy?`<div class="rv-help">You're already fighting ${esc(b.name)}. Finish it or retreat first.</div>`
      :here?`<div class="muted" style="font-size:14px">${chg?`Walk in now and your <b>${chg}</b> stored Charge hits all at once${!fog&&chg>=left?", enough to drop it in one blow":""}.`:"You've got no Charge stored, so it'll be a straight fight."} Or leave it marked on your map and come back with more. While you fight, you stay in the lair and every quest hits it.</div>`
      :`<div class="muted" style="font-size:14px">It's marked on your map. Walk back to its door to start the fight.</div>`}
      ${BOSS_TAUNT[L.n]?`<p class="zoom-sub">“${esc(BOSS_TAUNT[L.n])}”</p>`:""}`,acts});
}
function updateCountdowns(){document.querySelectorAll("[data-countdown]").forEach(el=>{el.textContent=fmtLeft(+el.dataset.countdown-Date.now());});}
liveEvery(updateCountdowns,30000);

/* ---------- Death screen ---------- */
function showDeath(d){
  SFX.play("gong");
  document.querySelectorAll(".victory").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory death";
  ov.innerHTML=`<div class="vcard" role="alertdialog" aria-label="Knocked out"><div class="label vkicker">Knocked out on Floor ${d.floor}</div>
    <svg class="tomb" viewBox="0 0 120 120" aria-hidden="true"><path d="M24 112 L24 48 Q24 14 60 14 Q96 14 96 48 L96 112 Z" fill="${BONE}" stroke="${INK}" stroke-width="3"/>
      <path d="M24 112 L24 48 Q24 14 60 14 Q40 24 38 48 L38 112 Z" fill="${RAYC}" opacity=".35"/><path d="M50 40 L70 40 M60 30 L60 62" stroke="${INK}" stroke-width="5"/>
      <path d="M10 112 L110 112" stroke="${INK}" stroke-width="4"/><path d="M14 112 Q20 100 26 112 M92 112 Q100 98 106 112" stroke="${RED}" stroke-width="3" fill="none"/></svg>
    <div class="rc-name">Here lies ${esc(d.name)}</div><div class="epitaph">${esc(d.epitaph)}</div><div class="quip">${esc(d.mock)}</div>
    <div class="muted" style="font-size:14px">−${d.dmg} HP · dropped ${d.lost} gold · streak lost · back on your feet at 50 HP</div>
    <div class="acts"><button class="btn gold" type="button" data-respawn>Respawn</button></div></div>`;
  document.body.appendChild(ov);
  const close=()=>{document.removeEventListener("keydown",onKey);ov.remove();};
  const onKey=e=>{if(e.key==="Escape")close();};
  document.addEventListener("keydown",onKey);
  ov.querySelector("[data-respawn]").onclick=close;ov.querySelector("[data-respawn]").focus();
}

/* ---------- Avatar creator ---------- */
function lookRow(label,key,opts){
  return `<div class="lk-row"><div class="label">${label}</div><div class="lk-opts">${opts.map(([v,txt,sw])=>{const on=String(ui.lookDraft[key])===String(v);
    return `<button type="button" class="lk-opt${sw?" swatch":""}${on?" on":""}" data-lk="${key}" data-v="${v}" aria-pressed="${on}" ${sw?`style="--sw:${sw}" aria-label="${esc(txt)}" title="${esc(txt)}"`:""}>${sw?"":esc(txt)}</button>`;}).join("")}</div></div>`;
}
const LOOK_TABS=[["body","Body"],["face","Face"],["hair","Hair"],["outfit","Outfit"],["extras","Extras"]];
function lookSection(t){
  const sw=arr=>arr.map(([k,c,n])=>[k,n,c]);
  if(t==="face")return lookRow("Face shape","face",[["m","Square jaw"],["f","Soft features"]])+lookRow("Eyes","eyes",sw(EYEC))+lookRow("Eyebrows","brow",BROWS)+lookRow("Expression","mouth",MOUTHS)+lookRow("Facial hair","beard",BEARDS)
    +(moodNote()?`<div class="lk-mood">${esc(moodNote())}</div>`:"");
  if(t==="hair")return player.race==="shroom"?lookRow("Cap colour","hc",HAIRC.slice(0,8).map(([c,n],i)=>[i,["Red","Brown","Gold","Crimson","Lilac","Pink","Blue","Green"][i%8],CAPC[i%CAPC.length]]))
      +`<div class="muted" style="font-size:14px">Mushroom Folk grow a cap instead of hair.</div>`
    :lookRow("Hair","hair",HAIRS)+lookRow("Hair colour","hc",HAIRC.map(([c,n],i)=>[i,n,c]));
  if(t==="outfit")return lookRow("Shirt","tee",sw(TEES))+lookRow("Shirt print","print",PRINTS)+lookRow("Pants","pants",sw(PANTSC))
    +`<div class="muted" style="font-size:14px">Your starter outfit shows whenever no armour is equipped.</div>`;
  if(t==="extras")return lookRow("Eyewear","eyewear",EYEWEAR)+lookRow("Earrings","ears",EARS)+lookRow("Scars & marks","marks",MARKS)+lookRow("Face paint","paint",PAINTS);
  return lookRow(RACE_LOOK[player.race]&&RACE_LOOK[player.race].sk?"Skin (shade of your race)":"Skin","skin",SKINS.map((c,i)=>[i,["Lightest","Light","Medium","Tan","Brown","Deep"][i],raceSkin(player.race,i)||c]))+lookRow("Build","body",BODIES)+lookRow("Pose","pose",POSES)
    +`<div class="muted" style="font-size:14px">Your crawler strikes a victory pose for 10 minutes after big wins and gets winded below 30% HP, then goes back to this pose. Mobs and rivals don't change your pose or face.</div>`
    +(moodNote()?`<div class="lk-mood">${esc(moodNote())}</div>`:"");
}
function openLook(){ui.lookDraft=Object.assign({},LOOK_DEFAULT,player.look||{});renderLook();$("lookWrap").hidden=false;}
function closeLook(){$("lookWrap").hidden=true;ui.lookDraft=null;}
function renderLook(){
  const el=$("lookDlg");if(!el||!ui.lookDraft)return;const d=ui.lookDraft,p=player;
  const ap=activePet(p);
  el.innerHTML=`<div class="gearhead"><h2>Create your crawler</h2><button class="btn ghost sm" type="button" id="lookClose">Cancel</button></div>
    <div class="lk-body"><div class="lk-prev print">${avatarSVG(Object.assign({},wearing(p),{look:d},rcLook(p),ap?{pet:ap.key}:{}))}</div>
    <div class="lk-ctl">
      <div class="lk-tabs" role="tablist">${LOOK_TABS.map(([k,n])=>`<button type="button" role="tab" class="lk-tab${(ui.lookTab||"body")===k?" on":""}" data-lktab="${k}" aria-selected="${(ui.lookTab||"body")===k}">${n}</button>`).join("")}</div>
      ${lookSection(ui.lookTab||"body")}
      <div class="lk-acts"><button class="btn ghost sm" type="button" id="lookRand">Randomize</button><button class="btn gold" type="button" id="lookSave">Save look</button></div>
      <div class="muted" style="font-size:14px">Gear, capes and helmets still go on top of whatever you choose.</div>
    </div></div>`;
  el.querySelectorAll("[data-lk]").forEach(b=>b.onclick=()=>{const k=b.dataset.lk,v=b.dataset.v;d[k]=(k==="skin"||k==="hc")?+v:v;renderLook();});
  el.querySelectorAll("[data-lktab]").forEach(b=>b.onclick=()=>{ui.lookTab=b.dataset.lktab;renderLook();});
  $("lookClose").onclick=closeLook;
  $("lookRand").onclick=()=>{const pk=a=>a[Math.floor(Math.random()*a.length)];const face=pk(["m","f"]);
    const rare=(arr,p)=>Math.random()<p?pk(arr.slice(1))[0]:arr[0][0];
    Object.assign(d,{skin:Math.floor(Math.random()*SKINS.length),face,body:pk(BODIES)[0],hair:pk(HAIRS)[0],hc:Math.floor(Math.random()*HAIRC.length),
      beard:face==="f"?"none":pk(BEARDS)[0],eyes:pk(EYEC)[0],brow:pk(BROWS)[0],mouth:pk(MOUTHS)[0],tee:pk(TEES)[0],print:pk(PRINTS)[0],pants:pk(PANTSC)[0],shoes:pk(SHOEC)[0],
      eyewear:rare(EYEWEAR,.35),ears:rare(EARS,.35),marks:rare(MARKS,.35),paint:rare(PAINTS,.2),pose:pk(POSES.filter(x=>x[0]!=="hurt"))[0]});renderLook();};
  $("lookSave").onclick=()=>{player.look=Object.assign({},d);bump("looks");setTimeout(()=>checkAch(),900);pushEvent("Changed their look for the cameras");persist();closeLook();render();toast("New look saved. The makeup department is taking the rest of the day off.");};
}

/* ---------- Auto-sorting new quests ----------
   Typing a quest fills in its stat, time, effort, due date and repeat on the spot, from keywords and
   plain phrases ("call mom tomorrow 15m", "practice guitar every weekday"). Anything you set by hand
   wins. When the keywords aren't sure, Claude takes a second look in the background (a quick model,
   using your past quests as examples) and quietly fixes the stat and time, with Undo. */
const STAT_WORDS={
  CHA:["call","phone","text","email","e-mail","reply","respond","message","dm","meet","meeting","coffee with","lunch with","dinner with","date night","party","birthday","mom","dad","mother","father","wife","husband","emily","friend","family","kids","parent","parents","students","student","dog","cat","pet","vet","thank","card","gift","network","interview","conference","visit","invite","rsvp","volunteer","church","community","team","colleague","principal","boss","club"],
  STR:["clean","wash","laundry","dishes","dishwasher","vacuum","mop","sweep","trash","garbage","recycling","mow","lawn","yard","garden","weed","rake","grocer","shopping","buy","pick up","drop off","errand","move","carry","haul","fix","repair","build","assemble","install","paint the","organize","organise","declutter","garage","car","oil change","tidy","cook","meal prep","bathroom","kitchen","closet","fridge","bed","sheets","furniture","shed","gutter","snow","pack","unpack","return"],
  INT:["work","report","study","read","research","plan","budget","tax","bill","pay","invoice","finance","bank","write","essay","code","program","debug","homework","grade","grading","lesson","spreadsheet","review","learn","course","class","presentation","slides","admin","paperwork","file","form","schedule","calendar","agenda","inbox","proposal","draft","edit doc","document","sheet","script","apps script","update","email list","newsletter","sub plans","curriculum","assessment","rubric","data"],
  CON:["gym","workout","work out","run","jog","walk","exercise","yoga","stretch","sleep","nap","bed early","doctor","dentist","therapy","therapist","meds","medicine","vitamin","water","meditate","shower","bath","haircut","appointment","checkup","physical","bike","swim","hike","lift","weights","cardio","steps","healthy","salad","skincare","floss","rest","journal"],
  DEX:["practice","guitar","drum","piano","bass","music","record","mix","master","video","edit","thumbnail","draw","sketch","painting","craft","sew","knit","woodwork","solder","photo","design","compose","arrange","rehearse","rehearsal","scales","play","tune","transcribe","riff","song","cover","upload","render","lego","model","3d print"]};
const MID_WORDS=["grocer","gym","workout","work out","practice","rehearse","run ","jog","walk","yoga","lesson plan","grade","meeting","dentist","doctor","appointment"];
for(const [k,ws] of Object.entries({"CHA": ["texts", "phone call", "facetime", "zoom call", "catch up", "hang out", "hangout", "visit grandma", "grandma", "grandpa", "grandparent", "sister", "brother", "sibling", "cousin", "aunt", "uncle", "neighbor", "neighbour", "roommate", "partner", "girlfriend", "boyfriend", "fiance", "spouse", "son", "daughter", "baby", "coworker", "co-worker", "client", "customer", "guest", "host", "welcome", "congratulate", "apolog", "condolence", "wedding", "shower gift", "anniversary", "valentine", "date", "group chat", "discord", "social", "post on", "comment", "follow up", "follow-up", "network", "linkedin", "reach out", "check in", "check on", "say hi", "thank-you", "thank you", "note to", "letter to", "write to", "pen pal", "booster", "boosters", "pta", "conference with", "parent email", "board meeting", "walk the dog", "feed the dog", "feed the cat", "litter", "groom", "puppy", "kitten", "horse", "fish tank", "aquarium", "bird"], "STR": ["dust", "polish", "scrub", "wipe", "clear", "unload", "load the", "put away", "fold", "iron", "hang", "sew on", "change the", "replace", "tighten", "screw", "drill", "hammer", "assemble", "mount", "shovel", "plow", "chop", "firewood", "haul", "lift", "carry", "move the", "rearrange", "donate", "garage sale", "yard sale", "drop", "post office", "mail the", "ship", "package", "pharmacy", "hardware", "costco", "walmart", "target", "store", "pickup", "pick-up", "gas", "fill up", "car wash", "tires", "oil", "mechanic", "plumb", "leak", "toilet", "sink", "drain", "filter", "hvac", "lightbulb", "bulb", "battery", "smoke detector", "pantry", "counter", "stove", "oven", "microwave", "floor", "carpet", "rug", "window", "blinds", "curtains", "porch", "deck", "patio", "pool", "hedge", "trim", "prune", "plant", "mulch", "compost", "leaves", "dinner", "breakfast", "lunch", "bake", "grill", "prep meals", "groceries", "supplies"], "INT": ["budget", "bills", "rent", "mortgage", "insurance", "bank", "venmo", "paypal", "receipt", "expense", "refund", "claim", "warranty", "passport", "license", "registration", "dmv", "renew", "appointment booking", "book flight", "itinerary", "trip plan", "research", "compare", "quote", "estimate", "contract", "sign", "signature", "notarize", "lawyer", "accountant", "taxes", "w-2", "1099", "report card", "grades", "grading", "lesson", "lessons", "unit plan", "sub plan", "syllabus", "quiz", "test", "exam", "worksheet", "practice test", "flashcards", "notes", "outline", "summary", "summarize", "agenda", "minutes", "memo", "slides", "deck", "pitch", "resume", "cover letter", "application", "apply", "job", "interview prep", "portfolio", "website", "blog", "article", "chapter", "book", "reading", "podcast", "course", "tutorial", "certification", "training", "webinar", "password", "backup", "back up", "update software", "install update", "computer", "laptop", "printer", "wifi", "router", "phone settings", "organize files", "spreadsheet", "google sheet", "docs", "calendar", "planner", "weekly review", "goals", "journal prompts"], "CON": ["workout", "exercise", "training", "run", "jog", "sprint", "walk", "steps", "hike", "climb", "bike", "cycle", "spin", "swim", "row", "lift", "squat", "push-up", "pushup", "pull-up", "plank", "abs", "core", "cardio", "hiit", "pilates", "yoga", "stretch", "foam roll", "mobility", "physio", "physical therapy", "pt appointment", "chiropractor", "massage", "sleep", "bedtime", "nap", "rest", "recover", "hydrate", "drink water", "water bottle", "vitamins", "supplement", "protein", "meal", "salad", "fruit", "veggie", "vegetable", "diet", "doctor", "dentist", "orthodont", "optometrist", "eye exam", "glasses", "contacts", "checkup", "check-up", "bloodwork", "blood work", "lab", "vaccine", "flu shot", "prescription", "pharmacy pickup", "therapy", "counselor", "mental health", "meditation", "mindful", "breathe", "breathing", "skincare", "sunscreen", "floss", "brush teeth", "haircut", "barber", "nails", "self care", "self-care", "day off", "relax", "bath", "sauna", "sunlight", "fresh air"], "DEX": ["guitar", "bass", "drums", "drum", "piano", "keys", "keyboard practice", "violin", "cello", "ukulele", "sax", "saxophone", "trumpet", "trombone", "flute", "clarinet", "oboe", "reed", "reeds", "horn", "tuba", "percussion", "snare", "metronome", "scales", "etude", "sight-read", "sight read", "chord", "solo", "riff", "lick", "song", "track", "demo", "record", "recording", "mix", "mixing", "master", "mastering", "daw", "reaper", "logic", "ableton", "pro tools", "midi", "synth", "pedal", "amp", "string", "restring", "setup", "intonation", "video", "vlog", "youtube", "edit", "editing", "thumbnail", "render", "upload", "stream", "twitch", "photo", "photography", "camera", "lightroom", "photoshop", "illustrator", "design", "logo", "draw", "drawing", "sketch", "doodle", "paint", "painting", "watercolor", "ink", "craft", "crafts", "knit", "crochet", "sew", "embroider", "quilt", "woodwork", "carve", "whittle", "solder", "electronics", "arduino", "raspberry", "3d print", "model kit", "miniature", "minis", "warhammer", "lego", "puzzle", "origami", "calligraphy", "juggle", "magic trick", "cook something new", "bake bread", "practice", "rehearse", "rehearsal", "choreograph", "dance"]}))for(const w of ws)if(!STAT_WORDS[k].includes(w))STAT_WORDS[k].push(w);
const TIME_WORDS=[["deep clean", 120], ["clean the garage", 120], ["garage", 90], ["taxes", 120], ["tax return", 120], ["move ", 180], ["record ", 90], ["mixing", 60], ["mix ", 60], ["master", 60], ["meal prep", 90], ["mow", 60], ["rake", 60], ["hike", 120], ["gym", 60], ["workout", 30], ["work out", 30], ["run ", 30], ["jog", 30], ["swim", 45], ["bike", 45], ["yoga", 20], ["stretch", 10], ["meditat", 10], ["walk the dog", 20], ["walk", 20], ["nap", 20], ["shower", 15], ["laundry", 45], ["fold", 20], ["iron", 20], ["dishes", 15], ["dishwasher", 10], ["vacuum", 25], ["mop", 25], ["dust", 15], ["groceries", 45], ["grocery", 45], ["errand", 30], ["cook", 45], ["bake", 60], ["dinner", 45], ["practice", 30], ["rehearse", 60], ["rehearsal", 90], ["lesson plan", 60], ["sub plan", 45], ["grading", 60], ["grade", 45], ["study", 45], ["homework", 45], ["read", 30], ["edit", 45], ["thumbnail", 30], ["upload", 15], ["resume", 60], ["budget", 30], ["meeting", 60], ["interview", 60], ["appointment", 60], ["dentist", 60], ["doctor", 60], ["haircut", 45], ["vet", 60], ["call", 10], ["facetime", 20], ["text", 5], ["email", 10], ["reply", 5], ["respond", 5], ["pay", 10], ["bill", 10], ["book", 10], ["schedule", 10], ["order", 10], ["rsvp", 5], ["sign", 5], ["submit", 10], ["renew", 15], ["print", 5], ["trash", 5], ["recycling", 5], ["water the", 5], ["vitamin", 2], ["floss", 3], ["take out", 5], ["pick up", 20], ["drop off", 20], ["return", 20]];
const QUICK_WORDS=["call","text","reply","email","pay","book","schedule","order","rsvp","send","sign","submit","confirm","cancel","renew","print","pick up","drop off","take out","floss","vitamin","meds","water"];
const BIG_WORDS=["deep clean","clean the garage","garage","tax","taxes","move","project","proposal","presentation","build","assemble","paint the","declutter","overhaul","renovate","record","mix","master","essay","report"];
const effFor=m=>m<=10?1:m<=20?2:m<=45?3:m<=120?4:5;
const WDAYS=["sun","mon","tue","wed","thu","fri","sat"];
function guessQuest(raw){
  let t=" "+String(raw||"").toLowerCase()+" ";const g={stat:null,statSure:false,est:null,estSure:false,effort:null,due:null,rec:null};
  const cut=re=>{const m=t.match(re);if(m)t=t.replace(m[0]," ");return m;};
  // time
  let m=cut(/\s(?:for\s)?(\d+(?:\.\d+)?)\s?(h|hr|hrs|hour|hours)\b/);if(m){g.est=Math.round(parseFloat(m[1])*60);g.estSure=true;}
  m=cut(/\s(?:for\s)?(\d+)\s?(m|min|mins|minute|minutes)\b/);if(m){g.est=(g.est||0)+parseInt(m[1],10);g.estSure=true;}
  if(!g.estSure&&cut(/\s(?:for\s)?(?:half an hour|half hour|30m)\b/)){g.est=30;g.estSure=true;}
  if(!g.estSure&&cut(/\s(?:for\s)?an hour\b/)){g.est=60;g.estSure=true;}
  // repeats
  const td=today(),tdw=dow(td);
  if(cut(/\s(every ?day|daily)\b/))g.rec={type:"daily"};
  else if(cut(/\s(every weekday|weekdays|on weekdays|mon-fri)\b/))g.rec={type:"days",days:[1,2,3,4,5]};
  else if((m=cut(/\severy (\d+) days\b/)))g.rec={type:"every",n:Math.min(60,Math.max(2,+m[1]))};
  else if((m=cut(/\severy (sun|mon|tue|wed|thu|fri|sat)[a-z]*(?:\s(?:and|&|,)\s?(sun|mon|tue|wed|thu|fri|sat)[a-z]*)?\b/)))g.rec={type:"days",days:[m[1],m[2]].filter(Boolean).map(x=>WDAYS.indexOf(x))};
  else if(cut(/\s(weekly|every week)\b/))g.rec={type:"days",days:[tdw]};
  // due date
  if(cut(/\s(today|tonight|this evening)\b/))g.due=td;
  else if(cut(/\s(tomorrow|tmrw|tmr)\b/))g.due=addDays(td,1);
  else if(cut(/\s(next week)\b/))g.due=addDays(td,7);
  else if((m=cut(/\sin (\d+) days?\b/)))g.due=addDays(td,Math.min(365,+m[1]));
  else if((m=cut(/\s(?:on |by |this |next )?(sun|mon|tue|wed|thu|fri|sat)(?:day|nesday|sday|urday|rsday)?\b/))){const w=WDAYS.indexOf(m[1]);let d=(w-tdw+7)%7||7;g.due=addDays(td,d);}
  // stat by keyword score
  const sc={};for(const k of Object.keys(STAT_WORDS))for(const w of STAT_WORDS[k]){const re=new RegExp("\\s"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+(w.length<=4?"(?:s|es)?\\b":""),"i");if(re.test(t))sc[k]=(sc[k]||0)+(w.includes(" ")?2:1);}
  const L=(typeof player!=="undefined"&&player&&player.learn)||{};let lt=0,ln=0;
  for(const w of qWords(raw)){const e=L[w];if(!e)continue;if(e.s)for(const k in e.s)if(STATS[k])sc[k]=(sc[k]||0)+3*Math.min(3,e.s[k]);if(e.t&&e.t[1]){lt+=e.t[0]*e.t[1];ln+=e.t[1];}}
  const best=Object.keys(sc).sort((a,b)=>sc[b]-sc[a])[0];if(best){g.stat=best;g.statSure=true;}
  if(!g.estSure&&ln){g.est=Math.round(lt/ln);g.estSure=true;g.learned=true;}
  // time by keyword when none given
  if(!g.estSure){const tw=TIME_WORDS.find(([w])=>t.includes(" "+w));if(tw){g.est=tw[1];g.estWord=true;}}
  if(!g.estSure&&!g.est){if(BIG_WORDS.some(w=>t.includes(" "+w)))g.est=120;else if(MID_WORDS.some(w=>t.includes(" "+w)))g.est=45;else if(QUICK_WORDS.some(w=>t.includes(" "+w)))g.est=10;else if(/\s(quick|small|tiny|short)\b/.test(t))g.est=10;else if(/\s(big|huge|massive|whole|entire|all)\b/.test(t))g.est=90;}
  if(g.est)g.effort=effFor(g.est);
  // cleaned title: original casing, recognised phrases removed
  let clean=String(raw||"");
  const strip=[/\s+(?:for\s)?\d+(?:\.\d+)?\s?(?:h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\b/gi,/\s+(?:for\s)?(?:half an hour|half hour|an hour)\b/gi,/\s+(?:every ?day|daily|every weekday|weekdays|on weekdays|mon-fri|weekly|every week|every \d+ days)\b/gi,
    /\s+every (?:sun|mon|tue|wed|thu|fri|sat)[a-z]*(?:\s(?:and|&|,)\s?(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*)?\b/gi,/\s+(?:today|tonight|this evening|tomorrow|tmrw|tmr|next week)\b/gi,/\s+in \d+ days?\b/gi,
    /\s+(?:on |by |this |next )?(?:sun|mon|tue|wed|thu|fri|sat)(?:day|nesday|sday|urday|rsday)?\b/gi];
  if(g.estSure||g.rec||g.due)for(const re of strip)clean=clean.replace(re,"");
  clean=clean.replace(/\s{2,}/g," ").replace(/[\s,;-]+$/,"").replace(/\s+(?:for|by|on|at|due|until)$/i,"").trim();
  g.title=clean?clean.charAt(0).toUpperCase()+clean.slice(1):String(raw||"").trim();
  return g;
}
/* Each player teaches the sorter: correcting a quest's stat or time, entering how long a quest really
   took, or accepting Claude's fix records the quest's words. Those words then outweigh the built-in
   dictionary for that player. Kept on the save (a few hundred words at most), so it follows you. */
const STOPW=new Set("the a an and or to for of on in at with my your our their this that it its be do get go up out off from by about some one two all more new old really just make take".split(" "));
function qWords(title){const out=[];for(let w of String(title||"").toLowerCase().replace(/[^a-z0-9' -]+/g," ").split(/[\s-]+/)){w=w.replace(/'s$/,"").replace(/'/g,"");if(w.length>3&&w.endsWith("s")&&!w.endsWith("ss"))w=w.slice(0,-1);if(w.length>=3&&!STOPW.has(w)&&!/^\d+$/.test(w)&&!out.includes(w))out.push(w);}return out.slice(0,8);}
function learnQuest(title,o){
  if(!playerExists)return;const L=player.learn=Object.assign({},player.learn||{});const now=Date.now();
  for(const w of qWords(title)){const e=Object.assign({},L[w]||{});
    if(o.stat&&STATS[o.stat]){e.s=Object.assign({},e.s||{});e.s[o.stat]=Math.min(9,(e.s[o.stat]||0)+1);}
    if(o.est>0){const [avg,n]=e.t||[0,0];const n2=Math.min(8,n+1);e.t=[Math.round((avg*n+o.est)/(n+1)),n2];}
    e.u=now;L[w]=e;}
  const keys=Object.keys(L);if(keys.length>400)keys.sort((a,b)=>(L[a].u||0)-(L[b].u||0)).slice(0,keys.length-400).forEach(k=>delete L[k]);
}
let samplePromise=null;
function getSample(){if(!samplePromise)samplePromise=(window.claude&&typeof window.claude.use==="function")?window.claude.use("sample").catch(()=>null):Promise.resolve(null);return samplePromise;}
async function aiSort(id,fields){
  if(prefs.ai!==true||!fields.length)return;
  const sample=await getSample();if(!sample)return;
  const t0=tasks.find(x=>x.id===id);if(!t0)return;
  ui.aiPending=Object.assign(ui.aiPending||{},{[id]:true});
  const ex=tasks.filter(x=>x.done&&x.title).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,14).map(x=>`- "${x.title.slice(0,70)}" → ${x.stat}, ${x.actual||x.est} min`).join("\n");
  const prompt=`Sort one to-do item for a gamified to-do list app.
Stats: STR = chores, errands, cleaning, cooking, physical jobs. INT = work, study, planning, admin, money, writing. CON = health, exercise, sleep, self-care, medical. DEX = practice, music, art, crafts, video editing, hands-on skill. CHA = people, calls, email, messages, social, family, pets.
Estimate realistic minutes for an adult. Effort: 1 trivial, 2 small, 3 normal, 4 big, 5 huge (several hours).
${ex?`How this person sorted past items (follow their habits):\n${ex}\n`:""}
Item: "${t0.title.slice(0,140)}"
Reply with only JSON like {"stat":"CHA","minutes":15,"effort":2}`;
  let r;
  try{r=await sample.json(prompt,{modelTier:"quick"});}
  catch(e){if(e&&(e.code==="not_granted"||e.code==="sampling_disabled"||e.code==="not_declared"))samplePromise=Promise.resolve(null);delete ui.aiPending[id];return;}
  if(!ui.aiPending||!ui.aiPending[id])return; // edited meanwhile
  delete ui.aiPending[id];
  const t=tasks.find(x=>x.id===id);if(!t||t.done||!r||typeof r!=="object")return;
  const ch={};
  if(fields.includes("stat")&&STATS[String(r.stat).toUpperCase()]&&String(r.stat).toUpperCase()!==t.stat)ch.stat=String(r.stat).toUpperCase();
  const mins=Math.round(+r.minutes);
  if(fields.includes("est")&&mins>=1&&mins<=600&&mins!==t.est)ch.est=mins;
  let eff=Math.round(+r.effort);if(!(eff>=1&&eff<=5))eff=effFor(ch.est||t.est);
  if(eff===5&&t.effort!==5&&tasks.filter(x=>!x.done&&x.effort===5).length>=EPIC_CAP)eff=4;
  if(fields.includes("effort")&&eff!==t.effort)ch.effort=eff;
  if(!Object.keys(ch).length)return;
  const prev={stat:t.stat,est:t.est,effort:t.effort};
  learnQuest(t.title,{stat:ch.stat||null});persist();
  const nt=Object.assign({},t,ch);tasks=tasks.map(x=>x.id===id?nt:x);store.saveTask(nt).catch(writeFailed);render();
  const bits=[STATS[nt.stat].n,fmtH(nt.est),EFFORT[nt.effort].n];
  toast(`✨ Claude sorted “${nt.title}”: ${bits.join(" · ")}.`,"",()=>{const cur=tasks.find(x=>x.id===id);if(!cur||cur.done)return;const back=Object.assign({},cur,prev);tasks=tasks.map(x=>x.id===id?back:x);store.saveTask(back).catch(writeFailed);render();});
}
