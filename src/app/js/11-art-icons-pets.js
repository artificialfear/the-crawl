/* ---------- Boss portraits and loot icons ---------- */
/* Same woodcut vocabulary as the avatar: ink, bone, one blood red, hatching for shadow. */
function woodDefs(u){
  // Engraving (v3.29.0): a = cross-hatched heavy shade, b = single-hatch light shade, d = a faint paper grain behind it all.
  return `<defs><pattern id="${u}a" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V3.6M0 0H3.6" stroke="${INK}" stroke-width="1" opacity=".72"/></pattern>
<pattern id="${u}b" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V3.4" stroke="${INK}" stroke-width=".9" opacity=".55"/></pattern>
<pattern id="${u}d" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><path d="M0 0V6" stroke="#5a4020" stroke-width=".5" opacity=".14"/></pattern></defs>`;
}
/* Bosses are drawn as cursed tarot cards: grey storm clouds, an ornate black frame, a numeral and a
   lowercase name banner, and an original skeletal creature in heavy ink. Deliberately grim next to the
   comic hero: the show is silly, the dungeon isn't. crop:true trims to the creature for thumbnails. */
const TC={INK:"#0e0e0e",BONE:"#eeebe3",BONE2:"#cfcac0",CARD:"#dcdcd8"};
const BOSS_CARD={"Baron Backlog":["i",4],"The Inbox Hydra":["ii",9],"Lady Someday":["iii",14],"Gorvak the Procrastinator":["iv",21],
  "The Clutter Golem":["v",27],"Duke Deadline":["vi",33],"The Sloth Wyrm":["vii",41],"The Fog of Maybe":["viii",52],
  "Baron Backlog, Exhumed":["ix",57],"The Mother of Notifications":["x",61],"The Sloth Hydra":["xi",64],"Lady Someday, Reanimated":["xii",67],
  "The Hollow Manager":["xiii",73],"The Gorvak-Golem Abomination":["xiv",77],"The Rotting Inbox Hydra":["xv",81],"The Unread":["xvi",88],
  "Duke Someday, the Stitched Widow":["xvii",91],"The Clutter Golem, Unburied":["xviii",97]};
/* Title case for card captions: every word capitalized except small joining words (unless first). */
const SMALL_WORDS=new Set(["the","of","a","an","and","or","in","on","to","for","at","by"]);
function titleCase(n){return String(n).split(" ").map((w,i)=>i>0&&SMALL_WORDS.has(w.toLowerCase())?w.toLowerCase():w.charAt(0).toUpperCase()+w.slice(1)).join(" ");}
function bossSVG(name,slain,opts){
  opts=opts||{};const {INK,BONE,BONE2,CARD}=TC;const u="bc"+(++avUid);
  // The numeral shows the boss's place on the floor's ladder (I–VI) when known, else its deck number.
  const artKey=opts.unknown?"Gorvak the Procrastinator":opts.art||name;const capName=opts.unknown?"???":name;
  const [deckNum,seed]=BOSS_CARD[artKey]||["0",1];
  const num=opts.num?opts.num:opts.tier!=null&&opts.tier>=0?["i","ii","iii","iv","v","vi","vii","viii"][opts.tier]||deckNum:deckNum;
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`;
  const bone=(d,w)=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w+3.2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${BONE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const H=`url(#${u}h)`,X=`url(#${u}x)`;
  let rs=seed*97;const rnd=()=>{rs=(rs*9301+49297)%233280;return rs/233280;};
  const splat=(y,cx,spread,n)=>{let o="";for(let i=0;i<(n||26);i++){const x=cx+(rnd()-.5)*spread,yy=y+(rnd()-.5)*14,r=.6+rnd()*2.4;o+=`<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${r.toFixed(1)}" fill="${INK}"/>`;}return o;};
  const ground=y=>P(`M13 ${y} Q100 ${y-12} 187 ${y} L187 300 L13 300 Z`,INK)+splat(y-2,100,160);
  const drip=(x,y,l)=>`<path d="M${x-1.6} ${y} L${x-1} ${y+l} Q${x} ${y+l+4} ${x+1} ${y+l} L${x+1.6} ${y} Z" fill="${INK}"/>`;
  const paper=(x,y,a)=>`<g transform="rotate(${a} ${x} ${y})"><rect x="${x-6}" y="${y-4}" width="12" height="8" fill="${BONE}" stroke="${INK}" stroke-width="1"/><line x1="${x-4}" y1="${y-1}" x2="${x+4}" y2="${y-1}" stroke="${INK}" stroke-width=".6"/></g>`;
  const skull=(cx,cy,r,o)=>{o=o||{};const k=(a,b)=>`${(cx+a*r).toFixed(1)} ${(cy+b*r).toFixed(1)}`;
    let s=P(`M${k(-1,0)} Q${k(-1.02,-1.3)} ${k(0,-1.32)} Q${k(1.02,-1.3)} ${k(1,0)} Q${k(1,.5)} ${k(.64,.66)} L${k(.56,1.02)} L${k(-.56,1.02)} L${k(-.64,.66)} Q${k(-1,.5)} ${k(-1,0)} Z`,BONE,` stroke="${INK}" stroke-width="2"`);
    s+=P(`M${k(-1,0)} Q${k(-1.02,-1.3)} ${k(0,-1.32)} Q${k(-.6,-1.05)} ${k(-.7,-.1)} Q${k(-.66,.4)} ${k(-.4,.62)} L${k(-.56,1.02)} L${k(-.64,.66)} Q${k(-1,.5)} ${k(-1,0)} Z`,H,` stroke="none"`);
    if(o.sleep)s+=`<path d="M${k(-.7,.06)} Q${k(-.42,.2)} ${k(-.14,.06)} M${k(.14,.06)} Q${k(.42,.2)} ${k(.7,.06)}" fill="none" stroke="${INK}" stroke-width="${(.16*r).toFixed(1)}" stroke-linecap="round"/>`;
    else s+=`<ellipse cx="${cx-.42*r}" cy="${cy+.04*r}" rx="${.31*r}" ry="${.36*r}" fill="${INK}"/><ellipse cx="${cx+.42*r}" cy="${cy+.04*r}" rx="${.31*r}" ry="${.36*r}" fill="${INK}"/>`;
    if(o.glow)s+=`<circle cx="${cx-.4*r}" cy="${cy+.06*r}" r="${.08*r}" fill="${BONE}"/><circle cx="${cx+.44*r}" cy="${cy+.06*r}" r="${.08*r}" fill="${BONE}"/>`;
    s+=P(`M${k(0,.32)} L${k(.13,.58)} L${k(-.13,.58)} Z`,INK);
    const jaw=o.jaw||0;
    s+=`<rect x="${cx-.5*r}" y="${cy+.68*r+jaw}" width="${r}" height="${.3*r}" fill="${BONE}" stroke="${INK}" stroke-width="1.4"/>`;
    if(jaw)s+=`<rect x="${cx-.5*r}" y="${cy+.68*r}" width="${r}" height="${jaw}" fill="${INK}"/>`;
    for(let i=1;i<6;i++)s+=`<line x1="${cx-.5*r+i*r/6}" y1="${cy+.68*r+jaw}" x2="${cx-.5*r+i*r/6}" y2="${cy+.98*r+jaw}" stroke="${INK}" stroke-width="1"/>`;
    return s+`<path d="M${k(-.2,-1.25)} L${k(-.1,-.8)} L${k(-.24,-.55)}" fill="none" stroke="${INK}" stroke-width="1"/>`;};
  const spine=(x0,y0,cx,cy,x1,y1,n,w)=>{const pt=t=>[(1-t)*(1-t)*x0+2*(1-t)*t*cx+t*t*x1,(1-t)*(1-t)*y0+2*(1-t)*t*cy+t*t*y1];
    let s=`<path d="M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="${INK}" stroke-width="${w*2.4}" stroke-linecap="round"/>`;
    for(let i=0;i<=n;i++){const t=i/n,[x,y]=pt(t),[x2,y2]=pt(Math.min(1,t+.01)),a=Math.atan2(y2-y,x2-x)*180/Math.PI,sz=w*(1.05-.35*t);
      s+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><ellipse rx="${(sz*.7).toFixed(1)}" ry="${(sz*1.05).toFixed(1)}" fill="${BONE}" stroke="${INK}" stroke-width="1.2"/><path d="M0 ${-sz*1.05} L${-sz*.5} ${-sz*1.9} M0 ${sz*1.05} L${-sz*.5} ${sz*1.9}" stroke="${INK}" stroke-width="1.4"/></g>`;}
    return s;};
  const serpent=(x,y,a,sc,flip,horns)=>{const h=P("M0 -10 Q12 -17 28 -12 L44 -6 Q48 -3 43 0 L26 0 L8 3 Z",BONE,` stroke="${INK}" stroke-width="1.6"`)
     +P("M0 -10 Q12 -17 28 -12 L30 -10 Q14 -12 4 -2 Z",H,` stroke="none"`)+P("M6 3 L26 0 L43 0 L41 18 L28 8 Z",INK)
     +P("M6 5 L27 7 L40 18 Q38 22 33 19 L20 14 L4 12 Z",BONE,` stroke="${INK}" stroke-width="1.6"`)
     +P("M36 0 L38 9 L40 0 Z M30 0 L31.5 6 L33 0 Z M33 17 L33.5 10 L36 17 Z M26 13 L27 8 L29 13 Z",BONE,` stroke="${INK}" stroke-width=".7"`)
     +`<ellipse cx="16" cy="-6" rx="4.6" ry="3.4" fill="${INK}"/><circle cx="17" cy="-6.3" r="1" fill="${BONE}"/>`
     +(horns?P("M4 -12 Q-8 -30 -16 -26 Q-6 -24 -2 -9 Z M12 -14 Q6 -34 -2 -34 Q6 -28 8 -13 Z",BONE2,` stroke="${INK}" stroke-width="1.4"`):P("M6 -11 L2 -22 L11 -14 Z M14 -14 L13 -25 L20 -15 Z M22 -14 L24 -24 L28 -13 Z",INK))
     +`<path d="M40 18 Q41 26 39 32 M33 20 Q33 25 31 29" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
    return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${flip?-sc:sc} ${sc})">${h}</g>`;};
  const stack=(x,w,top,lean)=>{let o="";for(let y=250;y>top;y-=7){const off=Math.sin(y*.7)*2+lean*(250-y)/40;o+=`<rect x="${(x+off).toFixed(1)}" y="${y-7}" width="${w}" height="7" fill="${BONE2}" stroke="${INK}" stroke-width="1.3"/>`;}return o+`<rect x="${x}" y="${top}" width="${w}" height="${250-top}" fill="${H}" opacity=".5"/>`;};

  const drawKey=artKey=>{rs=((BOSS_CARD[artKey]||["0",1])[1])*97;let art="";
  switch(artKey){
    case "The Mother of Notifications":
      // a bloated sac of unblinking eyes on eight bone legs, an upside-down skull hanging beneath, threads to the ceiling
      art+=`<g stroke="${BONE2}" stroke-width=".8" opacity=".7"><line x1="58" y1="13" x2="86" y2="98"/><line x1="142" y1="13" x2="114" y2="98"/><line x1="100" y1="13" x2="100" y2="92"/></g>`+ground(250)+`<g class="beast">`;
      for(const sd of [-1,1])for(let i=0;i<4;i++){const kx=100+sd*(54+i*14),ky=92+i*20,fx=100+sd*(74+i*6),fy=250-i*2;
        art+=bone(`M${100+sd*20} ${136+i*10} L${kx} ${ky} L${fx} ${fy}`,3.2)+P(`M${fx-2.4} ${fy} L${fx+sd*3} ${fy+7} L${fx+2.4} ${fy} Z`,BONE,` stroke="${INK}" stroke-width="1"`);}
      art+=P("M100 90 Q152 94 154 148 Q152 206 100 212 Q48 206 46 148 Q48 94 100 90 Z","#1c1c1c",` stroke="${INK}" stroke-width="2"`)+P("M100 90 Q60 96 54 148 Q56 190 80 206 Q64 170 70 136 Q76 104 100 90 Z",H,` stroke="none"`);
      for(const [x,y,r] of [[100,118,8],[76,132,6],[124,130,6.4],[88,154,5],[114,156,7],[66,164,4.4],[136,166,4.6],[100,184,6],[80,186,4],[122,190,4.4],[94,104,3.4],[112,100,3],[58,144,3.2],[142,146,3.4],[100,140,3.6]])
        art+=`<ellipse cx="${x}" cy="${y}" rx="${(r*1.25).toFixed(1)}" ry="${r}" fill="${BONE}" stroke="${INK}" stroke-width="1.2"/><circle cx="${x+(rnd()-.5)*r*.5}" cy="${y+(rnd()-.3)*r*.4}" r="${(r*.55).toFixed(1)}" fill="${INK}"/><circle cx="${x-r*.25}" cy="${y-r*.3}" r="${(r*.16).toFixed(1)}" fill="${BONE}"/>`;
      for(const [x,y] of [[132,112],[70,116],[146,180],[56,182]])art+=`<circle cx="${x}" cy="${y}" r="5.4" fill="${INK}" stroke="${BONE}" stroke-width="1.4"/><path d="M${x} ${y-3} L${x} ${y+.6} M${x} ${y+2.2} L${x} ${y+2.8}" stroke="${BONE}" stroke-width="1.6"/>`;
      art+=`<g transform="rotate(180 100 228)">${skull(100,228,12,{jaw:6,glow:true})}</g>`+drip(96,242,8)+drip(105,241,12);
      art+=`</g>`;
      break;
    case "The Hollow Manager":
      // a broad, hunched middle manager with four arms and a hole where the head should be, ringed with teeth
      art+=ground(252);
      for(const x of [30,62,138,170])art+=P(`M${x-10} 250 L${x-10} 214 L${x+10} 214 L${x+10} 250 M${x-12} 214 L${x+12} 214 L${x+10} 206 L${x-10} 206 Z M${x-10} 206 L${x-10} 180 L${x+10} 180 L${x+10} 206`,"#2a2a2a",` stroke="${INK}" stroke-width="1.2" opacity=".75"`);
      art+=`<g class="beast">`+P("M80 250 L84 196 L98 196 L96 250 Z M120 250 L116 196 L102 196 L104 250 Z",INK)+P("M74 250 L96 250 L96 255 L72 255 Z M104 250 L126 250 L128 255 L104 255 Z",INK);
      art+=P("M56 112 Q100 92 144 112 L140 200 Q100 210 60 200 Z","#1a1a1a",` stroke="${INK}" stroke-width="2"`)+P("M88 104 L100 140 L112 104 L106 102 L100 118 L94 102 Z",BONE2,` stroke="${INK}" stroke-width="1"`)+P("M97 116 L103 116 L106 160 L100 168 L94 160 Z",INK);
      art+=`<rect x="114" y="136" width="14" height="10" rx="2" fill="${BONE2}" stroke="${INK}" stroke-width="1"/><line x1="116" y1="141" x2="126" y2="141" stroke="${INK}" stroke-width=".8"/>`;
      // four arms: two reaching, one with a mug, one with a clipboard bleeding ink
      art+=P("M60 116 Q36 128 28 160 L38 164 Q44 138 66 128 Z","#1a1a1a",` stroke="${INK}" stroke-width="1.4"`)+bone("M32 164 L18 196 M34 166 L26 202 M36 166 L34 204 M38 164 L42 198",1.5);
      art+=P("M62 150 Q42 166 40 196 L50 198 Q52 174 68 162 Z","#1a1a1a",` stroke="${INK}" stroke-width="1.4"`)+`<path d="M38 198 L56 198 L54 220 L40 220 Z" fill="${BONE2}" stroke="${INK}" stroke-width="1.4"/><path d="M56 202 Q64 206 56 214" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="M44 194 Q42 186 46 182 M50 194 Q52 186 48 180" fill="none" stroke="${BONE2}" stroke-width="1" opacity=".7"/>`;
      art+=P("M140 116 Q164 126 172 156 L162 160 Q156 136 134 128 Z","#1a1a1a",` stroke="${INK}" stroke-width="1.4"`)+bone("M168 160 L182 192 M166 162 L174 198 M164 162 L166 200 M162 160 L158 194",1.5);
      art+=P("M138 150 Q156 160 158 180 L148 184 Q146 168 132 162 Z","#1a1a1a",` stroke="${INK}" stroke-width="1.4"`);
      art+=`<rect x="140" y="180" width="30" height="40" rx="2" fill="${BONE2}" stroke="${INK}" stroke-width="1.6"/><rect x="149" y="176" width="12" height="7" fill="${INK}"/><g stroke="${INK}" stroke-width="1">${[190,196,202,208].map(y=>`<line x1="144" y1="${y}" x2="${162+(y%3)*2}" y2="${y}"/>`).join("")}</g>`;
      art+=drip(146,220,14)+drip(158,220,9)+drip(166,219,20)+`<ellipse cx="160" cy="250" rx="14" ry="3" fill="${INK}"/>`;
      // the hollow: a ring of collar and flesh around nothing, teeth all the way round
      art+=`<ellipse cx="100" cy="78" rx="30" ry="26" fill="${BONE2}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="100" cy="80" rx="20" ry="17" fill="#000" stroke="${INK}" stroke-width="1.6"/>`;
      for(let i=0;i<16;i++){const an=i/16*Math.PI*2,c=Math.cos(an),s2=Math.sin(an),f=v=>v.toFixed(1);
        art+=P(`M${f(100+c*20)} ${f(80+s2*17)} L${f(100+c*12-s2*1.5)} ${f(80+s2*10+c*1.5)} L${f(100+c*20+s2*4)} ${f(80+s2*17-c*4)} Z`,BONE,` stroke="${INK}" stroke-width=".6"`);}
      art+=`<circle cx="100" cy="80" r="2.4" fill="${BONE}"/>`+drip(92,96,8)+drip(108,95,12);
      art+=`</g>`;
      for(const [x,y,a] of [[30,90,-20],[170,70,24],[40,140,10]])art+=paper(x,y,a);
      break;
    case "The Unread":
      // a lamprey maw rising out of a drift of unopened mail, skeletal hands clawing up through the envelopes
      art+=ground(246)+`<g class="beast">`;
      art+=P("M58 236 Q42 150 100 94 Q158 150 142 236 Z","#141414",` stroke="${INK}" stroke-width="2"`)+P("M58 236 Q46 160 86 108 Q66 160 76 236 Z",H,` stroke="none"`);
      art+=`<ellipse cx="100" cy="164" rx="34" ry="40" fill="${INK}" stroke="${BONE2}" stroke-width="1.4"/><ellipse cx="100" cy="166" rx="20" ry="24" fill="#000" stroke="${BONE2}" stroke-width="1"/>`;
      for(let i=0;i<18;i++){const a=i/18*Math.PI*2,c=Math.cos(a),s2=Math.sin(a),f=v=>v.toFixed(1);
        art+=P(`M${f(100+c*33)} ${f(164+s2*39)} L${f(100+c*22+(-s2)*2)} ${f(164+s2*26+c*2)} L${f(100+c*33-(-s2)*5)} ${f(164+s2*39-c*5)} Z`,BONE,` stroke="${INK}" stroke-width=".7"`);
        if(i%2)art+=P(`M${f(100+c*19)} ${f(166+s2*23)} L${f(100+c*11)} ${f(166+s2*13)} L${f(100+c*19+s2*4)} ${f(166+s2*23-c*4)} Z`,BONE2,` stroke="${INK}" stroke-width=".6"`);}
      for(const [x0,y0,x1,y1,a] of [[40,240,24,170,-30],[66,236,50,150,-10],[134,236,152,152,12],[160,240,178,176,30],[86,240,72,198,-20],[116,240,132,200,18]]){
        art+=bone(`M${x0} ${y0} Q${(x0+x1)/2+(a>0?8:-8)} ${(y0+y1)/2} ${x1} ${y1}`,2.6);
        art+=`<g transform="translate(${x1} ${y1}) rotate(${a})">${bone("M0 0 L-7 -12 M0 0 L-2 -15 M0 0 L3 -14 M0 0 L8 -10 M0 0 L9 -2",1.3)}</g>`;}
      const env=(x,y,a,eye)=>`<g transform="rotate(${a} ${x} ${y})"><rect x="${x-11}" y="${y-7}" width="22" height="15" fill="${BONE2}" stroke="${INK}" stroke-width="1.3"/><path d="M${x-11} ${y-7} L${x} ${y+2} L${x+11} ${y-7}" fill="none" stroke="${INK}" stroke-width="1.1"/>${eye?`<ellipse cx="${x}" cy="${y-1}" rx="4" ry="2.6" fill="${BONE}" stroke="${INK}" stroke-width=".8"/><circle cx="${x}" cy="${y-1}" r="1.4" fill="${INK}"/>`:""}</g>`;
      for(let i=0;i<22;i++){const x=22+rnd()*156,y=222+rnd()*26;art+=env(x.toFixed(1),y.toFixed(1),((rnd()-.5)*60).toFixed(0),i%7===3);}
      for(const [x,y,a] of [[34,120,-20,1],[166,110,25],[150,60,-10],[52,64,15]])art+=env(x,y,a,true);
      art+=`</g>`;
      break;
    case "Baron Backlog":
      art+=stack(24,30,138,-1)+stack(150,28,120,1)+stack(52,20,186,0)+stack(132,18,196,0)+ground(248);
      art+=`<g class="beast">`+P("M72 124 Q60 180 50 246 L58 238 L62 248 L70 236 L76 247 L84 238 L90 248 L100 238 L110 248 L116 238 L124 247 L130 236 L138 248 L142 238 L150 246 Q140 180 128 124 Z",INK);
      art+=P("M88 126 L112 126 L114 196 L86 196 Z","#2a2a2a");
      for(let i=0;i<6;i++){const y=134+i*9;art+=bone(`M100 ${y} Q88 ${y+2} 87 ${y+7}`,1.8)+bone(`M100 ${y} Q112 ${y+2} 113 ${y+7}`,1.8);}
      art+=bone("M100 128 L100 194",2.2)+bone("M88 200 Q100 210 112 200",2.6);
      art+=P("M72 124 L88 126 L94 160 L82 142 Z",INK,` stroke="${BONE2}" stroke-width=".8"`)+P("M128 124 L112 126 L106 160 L118 142 Z",INK,` stroke="${BONE2}" stroke-width=".8"`);
      art+=P("M74 128 Q62 150 58 176 L66 178 Q70 154 82 134 Z",INK)+bone("M60 176 L54 206",2.4)+bone("M54 206 L48 216 M54 206 L52 218 M54 206 L57 217",1.4);
      art+=P("M44 212 L62 214 L64 248 Q54 252 44 246 Z",BONE,` stroke="${INK}" stroke-width="1.4"`)+`<g stroke="${INK}" stroke-width=".8">${[222,228,234,240].map(y=>`<line x1="48" y1="${y}" x2="${58+(y%3)}" y2="${y+1}"/>`).join("")}</g>`;
      art+=P("M126 128 Q144 118 152 96 L160 100 Q152 128 132 138 Z",INK)+bone("M156 98 L164 70",2.4)+bone("M164 70 L158 52 M164 70 L166 48 M164 70 L172 52 M164 70 L177 60",1.4);
      art+=skull(100,100,15,{glow:true});
      art+=P("M80 84 Q100 76 120 84 L122 88 Q100 82 78 88 Z",INK)+P("M86 84 L84 40 Q100 34 116 40 L114 84 Z",INK)+`<rect x="85" y="70" width="30" height="5" fill="${BONE2}" stroke="${INK}"/>`+P("M86 40 L80 34 L90 37 Z M114 40 L121 33 L111 37 Z",INK);
      art+=`<circle cx="106.3" cy="100.6" r="7.4" fill="none" stroke="${BONE}" stroke-width="2.2"/><circle cx="106.3" cy="100.6" r="7.4" fill="none" stroke="${INK}" stroke-width=".8"/><path d="M113 104 Q122 118 118 132" fill="none" stroke="${BONE2}" stroke-width="1" stroke-dasharray="2 1.5"/></g>`;
      for(const [x,y,a] of [[40,70,-20],[58,46,15],[146,150,30],[168,120,-12],[34,108,40],[140,62,-30]])art+=paper(x,y,a);
      break;
    case "The Inbox Hydra":
      art+=ground(250)+`<g class="beast">`;
      art+=spine(90,208,46,192,64,134,14,6)+spine(110,208,154,192,136,134,14,6)+spine(100,208,96,160,98,104,12,6.6);
      art+=`<g class="hh h1">${serpent(64,134,30,1.12,true)}</g><g class="hh h2">${serpent(136,134,-30,1.12,false)}</g><g class="hh h3">${serpent(98,104,-52,1.3,false)}</g>`;
      art+=P("M42 204 L158 204 L162 252 L38 252 Z",BONE2,` stroke="${INK}" stroke-width="2.2"`)+P("M42 204 L158 204 L162 252 L38 252 Z",X,` stroke="none" opacity=".5"`);
      art+=P("M38 252 L100 222 L162 252","none",` stroke="${INK}" stroke-width="2"`)+P("M42 204 L100 236 L158 204","none",` stroke="${INK}" stroke-width="2"`)+P("M42 204 L100 170 L158 204 Z",INK);
      art+=`<circle cx="100" cy="236" r="9" fill="${INK}"/><path d="M95 231 L105 241 M105 231 L95 241" stroke="${BONE}" stroke-width="2"/></g>`;
      for(const [x,y,a] of [[30,150,20],[170,160,-25],[152,60,10],[44,64,-15]])art+=paper(x,y,a);
      break;
    case "Lady Someday":
      // a stopped clock for a moon, a veiled skeletal widow clutching a jammed hourglass
      art+=`<circle cx="100" cy="86" r="46" fill="${BONE2}" stroke="${INK}" stroke-width="2.4"/><circle cx="100" cy="86" r="46" fill="${H}" opacity=".35"/><circle cx="100" cy="86" r="39" fill="none" stroke="${INK}" stroke-width="1"/>`;
      for(let i=0;i<12;i++){const a=i*Math.PI/6;art+=`<line x1="${(100+34*Math.cos(a)).toFixed(1)}" y1="${(86+34*Math.sin(a)).toFixed(1)}" x2="${(100+40*Math.cos(a)).toFixed(1)}" y2="${(86+40*Math.sin(a)).toFixed(1)}" stroke="${INK}" stroke-width="${i%3?1:2.4}"/>`;}
      art+=`<path d="M128 52 L118 70 L124 76 L112 92" fill="none" stroke="${INK}" stroke-width="1.4"/>`+ground(250);
      art+=`<g class="beast">`+P("M100 70 Q62 84 52 160 Q44 210 30 250 L170 250 Q156 210 148 160 Q138 84 100 70 Z","#1a1a1a",` opacity=".92"`);
      art+=`<g stroke="${BONE2}" stroke-width=".7" fill="none" opacity=".55"><path d="M80 96 Q66 170 52 246 M92 100 Q84 180 78 248 M108 100 Q116 180 122 248 M120 96 Q134 170 148 246"/></g>`;
      art+=P("M84 150 Q100 144 116 150 L128 248 L72 248 Z",INK)+P("M72 248 L78 238 L84 248 L92 236 L100 248 L108 236 L116 248 L122 238 L128 248 Z",INK);
      for(let i=0;i<3;i++)art+=bone(`M100 ${154+i*7} Q92 ${156+i*7} 90 ${160+i*7}`,1.4)+bone(`M100 ${154+i*7} Q108 ${156+i*7} 110 ${160+i*7}`,1.4);
      art+=skull(100,108,13,{glow:true})+P("M100 82 Q76 92 78 132 Q84 112 88 100 Q100 92 112 100 Q116 112 122 132 Q124 92 100 82 Z",INK);
      art+=bone("M84 140 Q74 160 86 176",2.2)+bone("M116 140 Q126 160 114 176",2.2);
      art+=P("M88 168 L112 168 L100 182 Z",BONE2,` stroke="${INK}" stroke-width="1.4"`)+P("M100 182 L88 196 L112 196 Z",BONE2,` stroke="${INK}" stroke-width="1.4"`)+P("M92 170 L108 170 L100 179 Z",INK)+`<line x1="100" y1="181" x2="100" y2="194" stroke="${INK}" stroke-width=".8" stroke-dasharray="1 2"/><path d="M86 166 L114 166 M86 198 L114 198" stroke="${INK}" stroke-width="3"/>`;
      art+=`<path d="M60 244 Q52 226 58 214 M64 246 Q66 228 74 220" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="58" cy="212" r="4" fill="${INK}"/><circle cx="75" cy="218" r="3.4" fill="${INK}"/></g>`;
      break;
    case "Gorvak the Procrastinator":
      // a hulking horned brute, slumped asleep over his spiked club
      art+=ground(246)+`<g class="beast">`;
      art+=P("M40 246 Q34 170 66 140 Q100 120 134 140 Q166 170 160 246 Z",INK);
      art+=P("M64 160 Q100 150 136 160 L132 214 Q100 224 68 214 Z","#262626");
      for(let i=0;i<4;i++)art+=bone(`M100 ${164+i*12} Q78 ${166+i*12} 72 ${176+i*12}`,2.4)+bone(`M100 ${164+i*12} Q122 ${166+i*12} 128 ${176+i*12}`,2.4);
      art+=bone("M100 160 L100 214",3);
      art+=bone("M58 160 Q40 200 64 230",5)+bone("M142 160 Q160 200 136 230",5);
      art+=P("M30 238 L170 222 L172 232 L32 248 Z",BONE2,` stroke="${INK}" stroke-width="2"`)+P("M30 238 L170 222 L172 232 L32 248 Z",X,` stroke="none" opacity=".6"`);
      art+=P("M132 214 L176 202 L184 236 L140 246 Z",BONE2,` stroke="${INK}" stroke-width="2.2"`);
      for(const [x,y] of [[146,208],[160,204],[174,202],[152,244],[168,240],[184,226]])art+=P(`M${x} ${y} l3 -9 l3 9 Z`,BONE,` stroke="${INK}" stroke-width="1"`);
      art+=`<circle cx="66" cy="230" r="9" fill="${BONE}" stroke="${INK}" stroke-width="2"/><circle cx="134" cy="230" r="9" fill="${BONE}" stroke="${INK}" stroke-width="2"/>`;
      art+=`<g stroke="${INK}" stroke-width="2" fill="none">${[0,1,2].map(i=>`<ellipse cx="${58+i*6}" cy="${222-i*2}" rx="4" ry="2.6"/>`).join("")}</g>`;
      art+=P("M74 116 Q50 96 40 60 Q58 84 80 98 Z",BONE2,` stroke="${INK}" stroke-width="2"`)+P("M126 116 Q150 96 160 60 Q142 84 120 98 Z",BONE2,` stroke="${INK}" stroke-width="2"`);
      art+=skull(100,118,22,{sleep:true,jaw:7})+P("M84 140 L86 152 L90 140 Z M110 140 L114 152 L116 140 Z",BONE,` stroke="${INK}" stroke-width="1.2"`)+drip(96,149,14);
      art+=`<text x="132" y="82" font-family="Georgia,serif" font-weight="700" font-size="16" fill="${INK}">z</text><text x="144" y="66" font-family="Georgia,serif" font-weight="700" font-size="21" fill="${INK}">z</text><text x="158" y="48" font-family="Georgia,serif" font-weight="700" font-size="27" fill="${INK}">z</text></g>`;
      break;
    case "The Clutter Golem":
      // a towering heap of hoarded junk, a skull jammed in a box for a head
      art+=ground(248)+`<g class="beast">`;
      const box=(x,y,w,h,a)=>`<g transform="rotate(${a||0} ${x+w/2} ${y+h/2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${BONE2}" stroke="${INK}" stroke-width="2"/><rect x="${x}" y="${y}" width="${w*.35}" height="${h}" fill="${H}" opacity=".6"/><path d="M${x+w/2} ${y} L${x+w/2} ${y+h}" stroke="${INK}" stroke-width="2.6"/></g>`;
      art+=box(66,206,30,42,-3)+box(106,204,30,44,4)+box(60,140,80,70,0);
      art+=`<path d="M64 150 L136 150 M70 196 L134 196" stroke="${INK}" stroke-width="1"/>`+P("M72 156 L128 156 L124 190 L76 190 Z",INK);
      for(let i=0;i<3;i++)art+=bone(`M100 ${162+i*9} Q86 ${164+i*9} 82 ${170+i*9}`,1.8)+bone(`M100 ${162+i*9} Q114 ${164+i*9} 118 ${170+i*9}`,1.8);
      art+=`<g transform="rotate(-8 50 110)"><rect x="42" y="120" width="10" height="60" fill="${BONE2}" stroke="${INK}" stroke-width="2"/><path d="M30 120 L64 120 L60 100 L34 100 Z" fill="${INK}"/></g>`;
      art+=bone("M60 150 Q40 160 32 196",4)+P("M22 196 L42 196 L44 214 L20 214 Z",INK)+`<g stroke="${INK}" stroke-width="1.4">${[24,28,32,36,40].map(x=>`<line x1="${x}" y1="214" x2="${x-1}" y2="228"/>`).join("")}</g>`;
      art+=bone("M140 150 Q164 132 168 102",4)+`<path d="M160 102 L176 102 L168 84 Z M168 84 Q168 74 172 72" fill="${BONE2}" stroke="${INK}" stroke-width="1.8"/>`;
      art+=box(70,88,60,52,-4)+skull(100,112,15,{glow:true})+P("M70 88 L52 76 L76 84 Z M130 88 L148 78 L126 84 Z",BONE2,` stroke="${INK}" stroke-width="1.6"`);
      art+=`<g transform="rotate(14 150 56)"><rect x="138" y="46" width="24" height="18" fill="${BONE2}" stroke="${INK}" stroke-width="1.6"/></g><g transform="rotate(-20 46 62)"><rect x="36" y="54" width="20" height="16" fill="${BONE2}" stroke="${INK}" stroke-width="1.6"/></g>`;
      art+=`<circle cx="152" cy="230" r="9" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M28 244 L46 230 L52 244" fill="none" stroke="${INK}" stroke-width="2.4"/></g>`;
      break;
    case "Duke Deadline":
      // a hooded reaper whose face is a cracked clock, scythe raised
      art+=ground(248)+`<g class="beast">`;
      art+=P("M156 40 L150 250","none",` stroke="${INK}" stroke-width="6"`)+P("M156 40 L150 250","none",` stroke="${BONE2}" stroke-width="2.4"`);
      art+=P("M158 44 Q112 26 54 58 Q104 46 152 64 Z",BONE,` stroke="${INK}" stroke-width="2.2"`)+P("M152 64 Q104 46 54 58 Q100 52 140 62 Z",H,` stroke="none"`);
      art+=P("M100 66 Q70 72 66 120 Q60 190 46 248 L58 240 L64 250 L74 240 L82 250 L92 238 L100 250 L108 238 L118 250 L126 240 L136 250 L142 240 L154 248 Q140 190 134 120 Q130 72 100 66 Z",INK);
      art+=P("M100 70 Q78 78 76 112 Q100 104 124 112 Q122 78 100 70 Z","#1e1e1e");
      art+=`<circle cx="100" cy="104" r="17" fill="${BONE}" stroke="${INK}" stroke-width="2"/>`;
      for(let i=0;i<12;i++){const a=i*Math.PI/6;art+=`<line x1="${(100+13*Math.cos(a)).toFixed(1)}" y1="${(104+13*Math.sin(a)).toFixed(1)}" x2="${(100+16*Math.cos(a)).toFixed(1)}" y2="${(104+16*Math.sin(a)).toFixed(1)}" stroke="${INK}" stroke-width="${i%3?.8:1.8}"/>`;}
      art+=`<path d="M100 104 L100 92 M100 104 L108 110" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><circle cx="100" cy="104" r="1.8" fill="${INK}"/><path d="M90 90 L96 100 L92 106 L98 118" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
      art+=`<rect x="90" y="121" width="20" height="7" fill="${BONE}" stroke="${INK}" stroke-width="1.4"/>`+[94,98,102,106].map(x=>`<line x1="${x}" y1="121" x2="${x}" y2="128" stroke="${INK}" stroke-width=".9"/>`).join("");
      art+=bone("M128 136 Q146 120 152 96",2.6)+bone("M150 98 L144 92 M150 98 L146 104 M152 96 L158 92",1.4)+bone("M74 136 Q64 160 76 182",2.6);
      art+=`<line x1="100" y1="150" x2="100" y2="196" stroke="${BONE2}" stroke-width="1.6"/><circle cx="100" cy="202" r="7" fill="${BONE2}" stroke="${INK}" stroke-width="1.6"/>`;
      art+=P("M74 182 L86 182 L80 192 Z M80 192 L74 202 L86 202 Z",BONE2,` stroke="${INK}" stroke-width="1.2"`)+`</g>`;
      break;
    case "The Sloth Wyrm":
      // a great skeletal wyrm coiled asleep, one eye half open
      art+=ground(250)+`<g class="beast">`;
      art+=spine(40,232,30,180,80,172,12,7)+spine(80,172,140,166,156,206,10,7.4)+spine(156,206,170,246,110,240,10,7.2)+spine(110,240,60,236,70,206,8,6);
      for(let i=0;i<6;i++){const x=88+i*11;art+=bone(`M${x} 170 Q${x+4} 150 ${x+12} 146`,2)}
      art+=P("M28 230 Q14 224 16 210","none",` stroke="${INK}" stroke-width="4"`)+P("M16 210 L10 202 L22 206 Z",BONE2,` stroke="${INK}" stroke-width="1.4"`);
      art+=`<g transform="translate(70 206) rotate(-8) scale(1.7)">`+P("M0 -10 Q16 -18 34 -12 L50 -6 Q54 -2 48 2 L30 4 L6 6 Q-4 0 0 -10 Z",BONE,` stroke="${INK}" stroke-width="1.4"`)+P("M0 -10 Q16 -18 34 -12 L32 -9 Q16 -12 4 -2 Z",H,` stroke="none"`)
        +`<ellipse cx="20" cy="-6" rx="5" ry="3.6" fill="${INK}"/><path d="M15 -8 Q20 -11 25 -8 L25 -6 Q20 -8 15 -6 Z" fill="${BONE2}" stroke="${INK}" stroke-width=".8"/><circle cx="21" cy="-4.4" r=".9" fill="${BONE}"/>`
        +P("M4 -12 Q-10 -30 -20 -26 Q-8 -24 -2 -8 Z M14 -15 Q8 -34 -2 -36 Q8 -28 10 -14 Z",BONE2,` stroke="${INK}" stroke-width="1.2"`)
        +P("M40 2 L42 7 L44 2 Z M34 3 L35.5 7 L37 3 Z",BONE,` stroke="${INK}" stroke-width=".6"`)+`</g>`;
      art+=`<g fill="none" stroke="${BONE2}" stroke-width="2" opacity=".75" stroke-linecap="round"><path d="M160 196 Q172 184 164 172 Q156 160 168 150"/><path d="M166 202 Q182 192 176 178"/></g>`;
      art+=`<text x="40" y="120" font-family="Georgia,serif" font-weight="700" font-size="15" fill="${INK}">z</text><text x="28" y="100" font-family="Georgia,serif" font-weight="700" font-size="20" fill="${INK}">z</text></g>`;
      break;
    default: // The Fog of Maybe: a wraith of grey fog, many eyes, question-mark claws
      art+=ground(250)+`<g class="beast">`;
      art+=`<filter id="${u}fz"><feGaussianBlur stdDeviation="2.2"/></filter>`;
      art+=P("M100 46 Q140 50 146 110 Q152 170 170 230 Q140 214 128 246 Q112 220 100 248 Q88 220 72 246 Q60 214 30 230 Q48 170 54 110 Q60 50 100 46 Z","#262626",` filter="url(#${u}fz)"`);
      art+=P("M100 52 Q134 56 138 112 Q144 168 160 222 Q136 210 126 238 Q112 214 100 240 Q88 214 74 238 Q64 210 40 222 Q56 168 62 112 Q66 56 100 52 Z","#161616");
      art+=`<g fill="none" stroke="${BONE2}" stroke-width=".8" opacity=".45"><path d="M76 120 Q70 180 58 220 M124 120 Q130 180 142 220 M100 140 L100 236"/></g>`;
      art+=P("M84 76 Q100 62 116 76 Q122 102 100 116 Q78 102 84 76 Z",BONE,` stroke="${INK}" stroke-width="2"`)+P("M84 76 Q100 62 106 66 Q90 76 92 110 Q78 102 84 76 Z",H,` stroke="none"`);
      art+=`<ellipse cx="92" cy="87" rx="5" ry="7" fill="${INK}" transform="rotate(12 92 87)"/><ellipse cx="108" cy="87" rx="5" ry="7" fill="${INK}" transform="rotate(-12 108 87)"/><ellipse cx="100" cy="106" rx="3.4" ry="7" fill="${INK}"/>`+drip(93,92,7)+drip(107,93,10)+drip(100,112,9);
      for(const [x,y,r] of [[70,140,3.4],[128,150,3],[84,176,2.6],[118,194,3.4],[64,198,2.4],[136,210,2.6],[100,160,2.2]])art+=`<ellipse cx="${x}" cy="${y}" rx="${r*1.4}" ry="${r}" fill="${BONE}" stroke="${INK}" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${r*.55}" fill="${INK}"/>`;
      art+=bone("M60 124 Q40 130 32 112 Q26 96 40 92 Q52 92 50 104",2)+bone("M140 124 Q160 130 168 112 Q174 96 160 92 Q148 92 150 104",2);
      art+=`<circle cx="32" cy="128" r="2.4" fill="${BONE}" stroke="${INK}"/><circle cx="168" cy="128" r="2.4" fill="${BONE}" stroke="${INK}"/>`;
      art+=`<g fill="none" stroke="${BONE2}" stroke-width="1.4" opacity=".7"><path d="M28 70 Q22 54 34 50 Q44 48 42 60 Q40 66 34 68 L34 74"/><path d="M166 64 Q160 48 172 44 Q182 42 180 54 Q178 60 172 62 L172 68"/></g></g>`;
  }
  return art;};
  /* Undead: sickly bone, rot, stitched gashes, extra eyes and flies. */
  const rotOver=a=>{let o=a.split(BONE).join("#cdd6a4").split(BONE2).join("#a8b07e");
    o+=`<ellipse cx="100" cy="168" rx="84" ry="92" fill="#4f6a14" opacity=".2"/>`;
    for(let i=0;i<8;i++){const x=56+rnd()*88,y=96+rnd()*130,rx=4+rnd()*8,ry=3+rnd()*5;o+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#26300c" stroke="${INK}" stroke-width=".8"/>`+drip(x,y+ry-1,6+rnd()*14);}
    for(let i=0;i<3;i++){const x=64+rnd()*72,y=110+rnd()*100,l=16+rnd()*14,a=(rnd()-.5)*70;let st="";for(let k=-l/2+3;k<l/2;k+=5)st+=`<path d="M${k} -4 L${k+2} 4" stroke="${INK}" stroke-width="1.6"/>`;
      o+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})"><path d="M${-l/2} 0 L${l/2} 0" stroke="${INK}" stroke-width="3"/>${st}</g>`;}
    for(let i=0;i<3;i++){const x=60+rnd()*80,y=120+rnd()*90;o+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.6" ry="3.2" fill="#e8e2c0" stroke="${INK}" stroke-width="1"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7" fill="${INK}"/>`;}
    let fl="";for(let i=0;i<16;i++){const x=30+rnd()*140,y=40+rnd()*110;fl+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><ellipse cx="-1.6" cy="-1.4" rx="1.8" ry="1" fill="${BONE2}" opacity=".8"/><ellipse cx="1.6" cy="-1.4" rx="1.8" ry="1" fill="${BONE2}" opacity=".8"/><circle r="1.2" fill="${INK}"/></g>`;}
    return o+`<g class="flies">${fl}</g>`;};
  /* Stitched: two bosses sewn together down the middle. */
  const mixOf=(a,b)=>{let seam="";for(let y=34;y<252;y+=9)seam+=`<path d="M94 ${y} L106 ${y+4}" stroke="${INK}" stroke-width="3.2"/><path d="M94 ${y} L106 ${y+4}" stroke="${BONE}" stroke-width="1.2"/>`;
    return `<defs><clipPath id="${u}L"><rect x="0" y="0" width="100" height="300"/></clipPath><clipPath id="${u}R"><rect x="100" y="0" width="100" height="300"/></clipPath></defs>
      <g clip-path="url(#${u}L)">${drawKey(a)}</g><g clip-path="url(#${u}R)">${drawKey(b)}</g>
      <path d="M100 30 Q96 90 102 150 Q98 210 100 252" fill="none" stroke="${INK}" stroke-width="4"/>${seam}${drip(99,120,14)+drip(101,186,10)+drip(100,232,8)}`;};
  const V=BOSS_VARIANTS[artKey];
  const art=V&&V.rot?rotOver(drawKey(V.rot)):V&&V.mix?mixOf(V.mix[0],V.mix[1]):drawKey(artKey);
  // Card: clouds, art, vignette, frame, numeral, banner
  let s=`<svg viewBox="${opts.crop?"26 36 148 150":"0 0 200 300"}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" style="--ph:-${Date.now()%7000}ms"><defs>
<filter id="${u}cl" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".013 .022" numOctaves="5" seed="${seed}" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="g"/><feComponentTransfer in="g"><feFuncR type="linear" slope="1.9" intercept="-.32"/><feFuncG type="linear" slope="1.9" intercept="-.32"/><feFuncB type="linear" slope="1.9" intercept="-.32"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer></filter>
<filter id="${u}gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 .62"/></filter>
<radialGradient id="${u}v" cx="100" cy="140" r="150" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
<pattern id="${u}h" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="2.6" stroke="${INK}" stroke-width=".8"/></pattern>
<pattern id="${u}x" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="3" stroke="${INK}" stroke-width="1.1"/></pattern>
<clipPath id="${u}c"><rect x="13" y="13" width="174" height="274" rx="5"/></clipPath></defs>`;
  if(!opts.crop)s+=`<rect width="200" height="300" fill="${CARD}"/><rect width="200" height="300" filter="url(#${u}gr)" opacity=".5"/>`;
  s+=`<g clip-path="url(#${u}c)"><rect x="0" y="0" width="200" height="300" fill="#9a9a96"/><rect x="0" y="0" width="200" height="300" filter="url(#${u}cl)" opacity=".85"/>${art}<rect x="0" y="0" width="200" height="300" fill="url(#${u}v)"/></g>`;
  if(!opts.crop){
    s+=`<rect x="13" y="13" width="174" height="274" rx="5" fill="none" stroke="${INK}" stroke-width="3"/><rect x="17" y="17" width="166" height="266" rx="3" fill="none" stroke="${INK}" stroke-width=".9"/>`;
    const corner=`<path d="M13 13 L46 13 L40 17 L24 17 Q19 17 19 22 L19 40 L13 46 Z" fill="${INK}"/><path d="M22 22 L36 22 L22 36 Z" fill="${INK}"/><path d="M46 13 L52 9 L50 15 Z M13 46 L9 52 L15 50 Z" fill="${INK}"/>`;
    s+=corner+`<g transform="translate(200 0) scale(-1 1)">${corner}</g><g transform="translate(0 300) scale(1 -1)">${corner}</g><g transform="translate(200 300) scale(-1 -1)">${corner}</g>`;
    s+=`<text x="100" y="32" text-anchor="middle" font-family="'IM Fell English',Georgia,'Times New Roman',serif" font-weight="700" font-size="17" letter-spacing="1" fill="${INK}">${num.toUpperCase()}</text>`;
    s+=`<rect x="24" y="256" width="152" height="25" rx="3" fill="#e9e8e3" stroke="${INK}" stroke-width="2.2"/><text x="100" y="273.5" text-anchor="middle" font-family="'IM Fell English',Georgia,'Times New Roman',serif" font-weight="700" font-size="${capName.length>22?10.5:capName.length>17?12:13.5}"${capName.length>22?' textLength="142" lengthAdjust="spacingAndGlyphs"':""} fill="${INK}">${titleCase(capName).replace(/&/g,"&amp;")}</text>`;
  }
  // Below a quarter of its HP the card cracks
  if(opts.crack&&!slain)s+=`<g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"><path d="M187 60 L166 82 L172 96 L150 118 L158 132 L136 156" stroke-width="2.4"/><path d="M166 82 L152 80 M150 118 L138 112 M158 132 L170 140" stroke-width="1.4"/><path d="M13 214 L34 206 L42 222 L60 216" stroke-width="2"/></g>`;
  if(slain){
    s+=`<g class="slash" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"><path pathLength="1" d="M74 14 L86 62 L76 98 L94 140 L84 190 L104 252"/><path pathLength="1" d="M86 62 L62 74 M94 140 L120 150 M84 190 L64 206"/></g>`;
    s+=`<rect x="13" y="13" width="174" height="274" rx="5" fill="#000" opacity=".38"/>`;
  }
  return s+`</svg>`;
}
/* A loot item on its own, small, on a parchment chip. */
function lootIconSVG(id,raw){
  const it0=ITEMS.find(i=>i.id===id);
  if(it0&&it0.magic&&!raw){
    // Magical: the base item's icon on a dark, glowing backdrop with twinkling sparkles.
    const col={fire:"#ff7a1f",frost:"#7fd8ff",storm:"#9fb4ff",radiant:"#d4ad55",ember:"#ff4d2e",venom:"#6dff6a",shadow:"#9b6bff",arcane:"#8fb8c8",stars:"#9fb4ff"}[it0.magic]||"#b388ff",g="mg"+(++avUid);
    let b=it0.base&&it0.slot!=="armor"?lootIconSVG(it0.base):lootIconSVG(id,true);
    const st=(x,y,r,d)=>`<path class="st" style="animation-delay:${d}s" d="M${x} ${y-r} L${x+r*.28} ${y-r*.28} L${x+r} ${y} L${x+r*.28} ${y+r*.28} L${x} ${y+r} L${x-r*.28} ${y+r*.28} L${x-r} ${y} L${x-r*.28} ${y-r*.28} Z"/>`;
    b=b.replace(`<rect width="100" height="100" fill="${PAPER}"/>`,`<rect width="100" height="100" fill="#21183a"/><defs><radialGradient id="${g}"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><circle class="mf-glow" cx="50" cy="50" r="46" fill="url(#${g})"/>`);
    return b.replace(/<\/g><rect x="0" y="0" width="100" height="100" fill="none"([^>]*)\/><\/svg>$/,`</g><g class="mf-frost" fill="#fff" stroke="none">${st(16,18,6,0)+st(84,24,5,.6)+st(82,84,6,1.1)+st(18,80,4,1.5)}</g><rect x="0" y="0" width="100" height="100" fill="none"$1/></svg>`);
  }
  const u="li"+(++avUid),HA=`url(#${u}a)`,HB=`url(#${u}b)`;
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,O=(d,f)=>`<path d="${d}" fill="${f}" stroke="none"/>`,L=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c||INK}" stroke-width="${w}"/>`;
  let s=`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${woodDefs(u)}<rect width="100" height="100" fill="${PAPER}"/><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">`;
  const OLD_ART=new Set(["w1","w2","w3","l8"]);
  // Recoloured variants draw their base item's colour art (old-style bases too), then swap the colours.
  const tinted=!!(it0&&it0.tint&&it0.base),aid=tinted?it0.base:id;
  const newArt=it0&&(tinted||(!OLD_ART.has(id)&&!it0.base));
  const t0=s.length;
  switch(it0&&it0.slot==="belt"?"__belt":it0&&it0.slot==="ring"?"__ring":it0&&it0.slot==="trinket"?"__trinket":it0&&it0.slot==="gloves"?"__glove":it0&&it0.slot==="boots"?"__boot":newArt&&it0.slot==="weapon"?"__wpn":it0&&it0.slot==="armor"?"__arm":newArt&&it0.slot==="head"?"__head":newArt&&it0.slot==="cape"?"__cape":id){
    case "__belt":{const g=beltArt(BELT_STYLE[aid],it0.belt,aid);s+=it0.magic?g.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):g;break;}
    case "__glove":{const g=gloveIcon(it0);s+=it0.magic?g.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):g;break;}
    case "__boot":{const g=bootIcon(it0);s+=it0.magic?g.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):g;break;}
    case "__wpn":{const [x0,x1,y0,y1]=WEAPON_BOX[aid],k=Math.min(98/(y1-y0),1.2),cx=(x0+x1)/2,cy=(y0+y1)/2;
      s+=`<g transform="translate(50 50) rotate(42) scale(${k.toFixed(3)}) translate(${-cx} ${-cy})" stroke-width="${(1.7/k).toFixed(2)}">${weaponUpright(aid,null,u).replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,v)=>`stroke-width="${(+v*.65).toFixed(2)}"`)}</g>`;break;}
    case "__arm":s+=armorIcon(ARMOR_STYLE[it0.base||aid],u,it0.magic);break;
    case "__head":{const [hx,hy,hk]=HEAD_CENTER[aid],g=`<g transform="translate(50 54) scale(${hk}) translate(${-hx} ${-hy})" stroke-width="${(2.2/hk).toFixed(2)}">${headArt(aid,u)}</g>`;s+=it0.magic?g.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):g;break;}
    case "__cape":{const g=capeIcon(CAPE_STYLE[id],u);s+=it0.magic?g.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):g;break;}
    case "__trinket":{ // pet-sized art blown up 2-3x, so thin the outlines back (magical icons get the comic pass twice)
      const g=`<g transform="translate(50 ${it0.look==="flowers"?46:HEAD_LOOKS.has(it0.look)?62:42}) scale(${{hat:1.9,tophat:2.2,flowers:2.6,crown:2.9,propeller:2.4,horns:2.8,halo:2.6,pearls:2.4,chain:2.2}[it0.look]||2.2}) translate(-50 -40)" stroke-width="1.6">${HEAD_LOOKS.has(it0.look)?trinketArt(it0.look,[0,0,0,0],[50,48,1]):trinketArt(it0.look,[50,40,30,0],null)}</g>`,k=it0.magic?2.4:1.5;s+=g.replace(/stroke-width="(\d*\.?\d+)"/g,(m,w)=>`stroke-width="${(+w/k).toFixed(2)}"`);break;}
    case "__ring":{const r=ringIcon(it0,u); // magical rings pass through the comic outline pass twice, so thin them back
      s+=it0.magic?r.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w/1.6).toFixed(2)}"`):r;break;}
    case "l4":s+=`<g transform="translate(-121,6) scale(.7)">`+L("M206 132 L238 8",8)+L("M206 132 L238 8",3,BONE)+P("M232 18 Q272 10 284 62 Q262 50 238 58 Z",BONE)+O("M238 58 Q256 50 272 52 Q266 38 246 34 Z",HA)+P("M234 32 L212 24 L230 46 Z",INK)+`</g>`;break;
    case "l8":s+=`<g transform="translate(-130,4) scale(.82)">`+P("M211 92 L223 96 L232 72 L239 74 L240 52 L247 52 L246 28 L251 8 L238 22 L234 44 L228 44 L224 66 L217 66 Z",BONE)+L("M218 88 L243 18",3,RED)+L("M197 84 L237 102",6)+P("M197 84 L189 76 L196 92 Z",INK)+P("M237 102 L247 98 L240 110 Z",INK)+L("M214 106 L208 120",4)+`</g>`;break;
    case "w1":s+=`<g transform="translate(-155,2) scale(.9)">`+P("M211 94 L222 97 L248 24 Q242 8 228 14 Z",BONE)+O("M211 94 L215 95 L233 15 L228 14 Z",HB)+`<circle cx="238" cy="30" r="3" fill="${INK}"/><circle cx="232" cy="50" r="2.6" fill="${INK}"/>`+`</g>`;break;
    case "w2":s+=`<g transform="translate(-109,2) scale(.72)">`+P("M212 92 L222 95 L242 10 L236 6 Z",BONE)+L("M226 60 L230 40",1.5)+L("M200 90 L234 101",5)+L("M214 106 L209 120",4)+`<circle cx="208" cy="124" r="5" fill="${INK}"/></g>`;break;
    case "w3":s+=`<g transform="translate(-106,3) scale(.7)">`+P("M208 92 L226 98 L250 6 L240 2 Z",BONE)+O("M208 92 L214 94 L242 3 L240 2 Z",HB)+L("M222 74 l3 -9 M227 54 l3 -9 M232 34 l3 -9",3,RED)+L("M194 86 L240 103",6)+L("M214 106 L208 122",4)+`<circle cx="207" cy="126" r="5.5" fill="${RED}"/></g>`;break;
    case "focus":s+=`<rect x="44" y="12" width="12" height="9" rx="2" fill="${BONE}"/>`+P("M45 21 L55 21 L55 30 Q80 38 80 62 Q80 88 50 88 Q20 88 20 62 Q20 38 45 30 Z",BONE)+P("M23 58 Q50 50 77 58 Q78 86 50 86 Q22 86 23 58 Z",RAYC)+P("M50 56 L54 66 L64 67 L56 73 L59 83 L50 77 L41 83 L44 73 L36 67 L46 66 Z",BONE)+`<ellipse cx="34" cy="48" rx="4" ry="7" fill="${BONE}" stroke="none" opacity=".7"/>`;break;
    case "scroll":s+=P("M24 26 L76 26 L76 74 L24 74 Z",BONE)+O("M24 26 L34 26 L34 74 L24 74 Z",HA)+`<ellipse cx="24" cy="50" rx="8" ry="26" fill="${BONE}"/><ellipse cx="76" cy="50" rx="8" ry="26" fill="${BONE}"/>`+L("M40 38 L68 38 M40 46 L66 46 M40 54 L62 54",2)+`<circle cx="58" cy="66" r="8" fill="${RED}"/>`+L("M54 66 L62 66 M58 62 L58 70",1.6,BONE);break;
    case "smoke":s+=`<circle cx="46" cy="60" r="26" fill="${INK}"/>`+O("M30 52 Q34 40 46 38",HB)+`<rect x="40" y="28" width="14" height="10" rx="2" fill="${BONE}"/>`+L("M52 30 Q62 18 72 22",2.4)+P("M72 14 L75 21 L82 22 L76 26 L78 33 L72 29 L66 33 L68 26 L62 22 L69 21 Z",RED)+`<ellipse cx="36" cy="54" rx="5" ry="8" fill="${BONE}" stroke="none" opacity=".5"/>`+P("M70 74 Q78 66 86 72 Q94 70 92 80 Q90 88 80 86 Q72 90 70 84 Q62 82 70 74 Z",BONE);break;
    case "mana":s+=`<rect x="42" y="12" width="16" height="10" rx="2" fill="#c98a3c"/>`+P("M44 22 L56 22 L56 36 Q78 44 78 64 Q78 88 50 88 Q22 88 22 64 Q22 44 44 36 Z",BONE)+P("M25 58 Q50 52 75 58 Q76 86 50 86 Q24 86 25 58 Z","#2f78d0")+P("M28 62 Q50 57 72 62 Q66 70 50 70 Q34 70 28 62 Z","#8fb8c8")+`<path d="M50 64 l2.4 5.6 6 .6 -4.6 4 1.4 6 -5.2 -3.2 -5.2 3.2 1.4 -6 -4.6 -4 6 -.6 Z" fill="#e6fbff" stroke="none"/><ellipse cx="34" cy="48" rx="4" ry="7" fill="${BONE}" stroke="none" opacity=".7"/>`;break;
    case "antidote":s+=`<rect x="44" y="10" width="12" height="12" rx="2" fill="#7a4a26"/>`+P("M44 22 L56 22 L56 34 L64 40 L64 84 Q64 90 58 90 L42 90 Q36 90 36 84 L36 40 L44 34 Z",BONE)+P("M38 56 L62 56 L62 84 Q62 88 58 88 L42 88 Q38 88 38 84 Z","#5fd06a")+P("M45 62 L55 62 L55 68 L61 68 L61 76 L55 76 L55 82 L45 82 L45 76 L39 76 L39 68 L45 68 Z",BONE)+`<path d="M34 30 Q24 26 22 16 Q32 18 36 28 Z" fill="#5fd06a"/>`;break;
    case "potion":s+=`<rect x="42" y="14" width="16" height="10" rx="2" fill="${BONE}"/>`+P("M44 24 L56 24 L56 38 Q76 46 76 64 Q76 88 50 88 Q24 88 24 64 Q24 46 44 38 Z",BONE)+P("M27 60 Q50 54 73 60 Q74 86 50 86 Q26 86 27 60 Z",RED)+`<ellipse cx="38" cy="66" rx="4" ry="7" fill="${BONE}" stroke="none" opacity=".7"/>`;break;
    default:{ // gold hoard
      const c=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="11" ry="5" fill="${BONE}"/>`+L(`M${x-11} ${y} L${x-11} ${y+4} Q${x} ${y+9} ${x+11} ${y+4} L${x+11} ${y}`,1.8);
      s+=c(30,80)+c(52,82)+c(74,80)+c(40,72)+c(63,72)+c(52,63)+c(40,55)+c(60,52)+c(50,43)+P("M50 18 L53 26 L61 27 L55 32 L57 40 L50 35 L43 40 L45 32 L39 27 L47 26 Z",RED);}
  }
  if(tinted)s=s.slice(0,t0)+tintStr(s.slice(t0),it0.tint);
  s+=`</g><rect x="0" y="0" width="100" height="100" fill="none" stroke="${INK}" stroke-width="5"/></svg>`;
  return iconFrame(s,id);
}
/* Consistent framing (v3.30.0): icons were drawn over the years at different sizes. The drawing (not its paper or
   frame) is measured once per item and scaled and centred inside the same 74-unit square, so a ring and a
   greatsword fill their tiles alike. Measured lazily in an off-screen SVG and cached; if measuring fails, the icon
   is left as drawn. */
const ICON_BOX={};let iconMeasureSvg=null;
function iconFrame(svg,id){
  if(!id||typeof document==="undefined"||!document.body)return svg;
  let b=ICON_BOX[id];
  if(b===undefined){b=ICON_BOX[id]=null;
    try{if(!iconMeasureSvg){iconMeasureSvg=document.createElementNS("http://www.w3.org/2000/svg","svg");iconMeasureSvg.setAttribute("width","100");iconMeasureSvg.setAttribute("height","100");
        iconMeasureSvg.setAttribute("aria-hidden","true");iconMeasureSvg.style.cssText="position:absolute;left:-9999px;top:0;visibility:hidden";document.body.appendChild(iconMeasureSvg);}
      const m=svg.match(/<rect width="100" height="100" fill="[^"]*"\/>([\s\S]*)<\/g><rect x="0" y="0" width="100" height="100" fill="none"/);
      if(m){iconMeasureSvg.innerHTML=`<defs>${(svg.match(/<defs>[\s\S]*?<\/defs>/)||[""])[0].slice(6,-7)}</defs><g>${m[1]}</g></g>`;const g=iconMeasureSvg.lastChild,bb=g.getBBox();iconMeasureSvg.innerHTML="";
        if(bb.width>4&&bb.height>4){const big=Math.max(bb.width,bb.height),k=Math.min(1.3,Math.max(.72,74/big));
          if(Math.abs(k-1)>.06||Math.abs(bb.x+bb.width/2-50)>6||Math.abs(bb.y+bb.height/2-50)>6)b=ICON_BOX[id]={k,cx:bb.x+bb.width/2,cy:bb.y+bb.height/2};}}}catch(e){}}
  if(!b)return svg;
  return svg.replace(/(<rect width="100" height="100" fill="[^"]*"\/>)/,`$1<g transform="translate(50 50) scale(${b.k.toFixed(3)}) translate(${(-b.cx).toFixed(1)} ${(-b.cy).toFixed(1)})">`)
    .replace(/<\/g><rect x="0" y="0" width="100" height="100" fill="none"([^>]*)\/><\/svg>$/,`</g></g><rect x="0" y="0" width="100" height="100" fill="none"$1/></svg>`);
}

/* ---------- Pets: portraits ---------- */
/* Where a trinket sits on each pet (100-unit portrait): neck [x,y,width,angle] and head [x,y,scale]. */
const HEAD_LOOKS=new Set(["hat","tophat","flowers","crown","propeller","horns","halo"]);
const TRINKET_AT={slime:{neck:[50,64,40,0],head:[52,30,.9]},ferret:{neck:[72,60,16,-20],head:[80,34,.6]},gargoyle:{neck:[50,60,26,0],head:[50,23,.85]},wisp:{neck:[50,64,28,0],head:[50,15,.85]},tortoise:{neck:[82,76,13,90],head:[90,67,.55]},owl:{neck:[50,65,34,0],head:[50,24,.9]},raccoon:{neck:[50,66,30,0],head:[50,27,.85]},
  mimic:{neck:[50,54,62,0],head:[50,22,1]},salamander:{neck:[80,50,16,-35],head:[90,31,.6]},bat:{neck:[50,65,22,0],head:[50,37,.75]}};
function trinketArt(look,neck,head){
  const [x,y,w,a]=neck,K="#111";let s=`<g transform="translate(${x} ${y}) rotate(${a})">`;
  const band=(c,h)=>`<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${h/2}" fill="${c}" stroke="${K}" stroke-width="1.8"/>`;
  const stitch=(c,h)=>`<path d="M${-w/2+3} 0 L${w/2-3} 0" stroke="${c}" stroke-width=".8" stroke-dasharray="1.6 1.4"/>`;
  const shine=(h)=>`<path d="M${-w/2+3} ${-h/2+1.4} L${w/2-3} ${-h/2+1.4}" stroke="#fff" stroke-width="1" opacity=".45" stroke-linecap="round"/>`;
  const buckle=(bx,c)=>`<rect x="${bx-2.6}" y="-3.6" width="5.2" height="7.2" rx="1" fill="none" stroke="${K}" stroke-width="2.4"/><rect x="${bx-2.6}" y="-3.6" width="5.2" height="7.2" rx="1" fill="none" stroke="${c||"#c9cdd6"}" stroke-width="1.1"/>`;
  const gl=(gx,gy,r)=>`<path d="M${gx} ${gy-r} L${gx+r*.3} ${gy-r*.3} L${gx+r} ${gy} L${gx+r*.3} ${gy+r*.3} L${gx} ${gy+r} L${gx-r*.3} ${gy+r*.3} L${gx-r} ${gy} L${gx-r*.3} ${gy-r*.3} Z" fill="#fff" stroke="none"/>`;
  if(look==="spikes"){s+=band("#3a2a20",6)+stitch("#8a6a4a")+shine(6)+buckle(-w/2+6);
    for(let i=0;i<5;i++){const sx=-w/2+w*(i+.5)/5;s+=`<path d="M${(sx-2.4).toFixed(1)} 3 L${sx.toFixed(1)} 9 L${(sx+2.4).toFixed(1)} 3 Z" fill="#d5d9e2" stroke="${K}" stroke-width="1.2"/><path d="M${(sx-.8).toFixed(1)} 3.6 L${sx.toFixed(1)} 7 L${sx.toFixed(1)} 3.6 Z" fill="#fff" stroke="none"/><circle cx="${sx.toFixed(1)}" cy="0" r=".9" fill="#c9cdd6" stroke="none"/>`;}}
  if(look==="bandana"){s+=`<path d="M${-w/2-2} -3 L${-w/2-7} -6 L${-w/2-5} 0 Z M${w/2+2} -3 L${w/2+7} -6 L${w/2+5} 0 Z" fill="#c01c30" stroke="${K}" stroke-width="1.2" stroke-linejoin="round"/>`
      +`<path d="M${-w/2-2} -3 L${w/2+2} -3 L0 ${(w*.5+4).toFixed(1)} Z" fill="#e8283c" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${-w/2+1} -1.6 L${w/2-1} -1.6" stroke="#9a1422" stroke-width="1"/>`
      +[[-4,3],[5,4],[0,10],[-8,0],[8,0]].map(([px,py],i)=>`<path d="M${px} ${py} q2 -2.4 2.6 .4 q-.4 2 -2.6 1.2" fill="none" stroke="#fff" stroke-width="1"/>`).join("")+`<circle cx="0" cy="${(w*.5-2).toFixed(1)}" r="1" fill="#fff"/>`;}
  if(look==="bell"){s+=band("#2f78d0",5)+stitch("#9fc8ff")+shine(5)+`<circle cx="0" cy="2.4" r="1.6" fill="none" stroke="${K}" stroke-width="1"/><path d="M-5 11 Q-5 3 0 3 Q5 3 5 11 Q5 12.6 0 12.6 Q-5 12.6 -5 11 Z" fill="#d4ad55" stroke="${K}" stroke-width="1.5"/><path d="M-4.6 9 L4.6 9" stroke="#c99a1a" stroke-width="1"/><path d="M-2.6 5.4 Q-2.8 7.4 -2 8" stroke="#fff" stroke-width="1" fill="none"/><circle cx="0" cy="12.8" r="1.2" fill="${K}"/>`;}
  if(look==="tag"){s+=band("#7a4a26",4.5)+stitch("#c9a46a")+buckle(-w/2+5,"#d4ad55")+`<circle cx="0" cy="2.6" r="1.6" fill="none" stroke="${K}" stroke-width="1"/><path d="M0 3 L9 10.5 L0 20 L-9 10.5 Z" fill="#d4ad55" stroke="${K}" stroke-width="1.1" stroke-linejoin="round"/><path d="M0 5.2 L6.4 10.5 L0 17.6 L-6.4 10.5 Z" fill="none" stroke="#c99a1a" stroke-width=".8"/>`
      +`<g fill="#a07a10" stroke="none"><ellipse cx="0" cy="12.2" rx="1.9" ry="1.5"/><circle cx="-2" cy="9.4" r=".8"/><circle cx="-.7" cy="8.6" r=".8"/><circle cx=".7" cy="8.6" r=".8"/><circle cx="2" cy="9.4" r=".8"/></g>`+gl(-4,8,1.6);}
  if(look==="ember"){s+=`<rect class="mf-glow" x="${-w/2-4}" y="-6" width="${w+8}" height="12" rx="6" fill="#ff7a1f" opacity=".7"/>`+band("#7a1a0e",6)+`<path d="M${-w/2+4} -1 L${-w/2+8} 1.4 L${-w/2+11} -1.4 M${w/2-4} 1 L${w/2-8} -1.4 L${w/2-11} 1.4" fill="none" stroke="#ffb21f" stroke-width="1"/>`;
    let f="";for(let i=0;i<4;i++){const fx=-w/2+w*(i+.5)/4;f+=`<path style="animation-delay:-${(i*.13).toFixed(2)}s" d="M${fx.toFixed(1)} -2 Q${(fx+3.5).toFixed(1)} -6 ${(fx+.8).toFixed(1)} -11 Q${(fx-3).toFixed(1)} -6 ${fx.toFixed(1)} -2 Z"/>`;}
    s+=`<g class="mf-fire" fill="#ffb21f" stroke="${K}" stroke-width="1">${f}</g><circle class="mf-gem" cx="0" cy="0" r="2.6" fill="#d4ad55" stroke="${K}" stroke-width="1"/><circle cx="-.8" cy="-.8" r=".8" fill="#fff" stroke="none"/>`;}
  if(look==="bowtie"){s+=`<path d="M0 0 L-12 -7 Q-14 0 -12 7 Z M0 0 L12 -7 Q14 0 12 7 Z" fill="#1d1a2e" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/>`
      +[[-8,-2],[-9,3],[-5,1],[8,-2],[9,3],[5,1]].map(([px,py])=>`<circle cx="${px}" cy="${py}" r="1" fill="#e8283c" stroke="none"/>`).join("")
      +`<path d="M-3 -2 L-9 -4.6 M-3 2 L-9 4.6 M3 -2 L9 -4.6 M3 2 L9 4.6" stroke="#3a3650" stroke-width=".8"/><rect x="-3" y="-3.4" width="6" height="6.8" rx="1.6" fill="#d4ad55" stroke="${K}" stroke-width="1.1"/><path d="M-1.6 -2 L-1.6 2" stroke="#fff" stroke-width=".8"/>`;}
  if(look==="medal"){s+=`<path d="M-8 -4 L-2 9 L2 9 L8 -4 L4 -4 L0 5 L-4 -4 Z" fill="#2f78d0" stroke="${K}" stroke-width="1"/><path d="M-5.6 -4 L-.6 7 M5.6 -4 L.6 7" stroke="#fff" stroke-width="1.2"/>`
      +`<circle cx="0" cy="14" r="8.4" fill="#c9cdd6" stroke="${K}" stroke-width="1"/><circle cx="0" cy="14" r="6.4" fill="#e3e6ee" stroke="#9aa0ad" stroke-width=".7"/><path d="M0 9.4 l1.4 2.9 3.1.4 -2.3 2 .7 3.1 -2.9 -1.6 -2.9 1.6 .7 -3.1 -2.3 -2 3.1 -.4 Z" fill="#9aa0ad" stroke="none"/>`+gl(-4,10.4,1.8);}
  if(look==="scarf"){s+=band("#3fae5a",7);for(let i=0;i*4<w-6;i++){const sx=-w/2+4+i*4;s+=`<path d="M${sx} -2 l1 2 1 -2" fill="none" stroke="#2f8a48" stroke-width=".7"/>`;}
    s+=`<path d="M${-w/2+3} -3 L${-w/2+3} 3 M${-w/2+9} -3 L${-w/2+9} 3 M${w/2-9} -3 L${w/2-9} 3" stroke="#fff" stroke-width="2"/><path d="M${w/2-12} 2 L${w/2-8} 19 L${w/2-15} 20 L${w/2-18} 3 Z" fill="#3fae5a" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${w/2-16} 9 L${w/2-10} 8 M${w/2-15} 14 L${w/2-9} 13" stroke="#fff" stroke-width="1.6"/><path d="M${w/2-15} 20 l-.5 4 M${w/2-11.5} 19.5 l0 4 M${w/2-8} 19 l.5 4" stroke="#3fae5a" stroke-width="1.6"/>`;}
  if(look==="jester"){s+=band("#2a2438",4.4)+[...Array(Math.max(2,Math.floor(w/6)))].map((_,i)=>{const sx=-w/2+3+i*6;return `<path d="M${sx} 0 l1.6 -1.6 1.6 1.6 -1.6 1.6 Z" fill="#ab8fd6" stroke="none"/>`;}).join("");
    for(let i=0;i<5;i++){const sx=-w/2+w*(i+.5)/5;s+=`<path d="M${(sx-4).toFixed(1)} 1 L${sx.toFixed(1)} 10 L${(sx+4).toFixed(1)} 1 Z" fill="${i%2?"#d4ad55":"#ab8fd6"}" stroke="${K}" stroke-width="1.2" stroke-linejoin="round"/><path d="M${(sx-1.4).toFixed(1)} 2 L${sx.toFixed(1)} 6" stroke="#fff" stroke-width=".7" opacity=".7"/><circle cx="${sx.toFixed(1)}" cy="11" r="1.8" fill="#d4ad55" stroke="${K}" stroke-width=".8"/>`;}}
  if(look==="pearls"){const n=Math.max(5,Math.round(w/4.5));for(let i=0;i<n;i++){const sx=-w/2+w*(i+.5)/n,sy=Math.sin((i+.5)/n*Math.PI)*4;s+=`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="2.6" fill="#f4f2f8" stroke="${K}" stroke-width="1"/><circle cx="${(sx-.8).toFixed(1)}" cy="${(sy-.8).toFixed(1)}" r=".8" fill="#fff" stroke="none"/><path d="M${(sx+.4).toFixed(1)} ${(sy+1.6).toFixed(1)} a1.8 1.8 0 0 0 1.4 -1.4" fill="none" stroke="#d6c8e8" stroke-width=".7"/>`;}
    s+=`<path d="M0 4.4 L0 7" stroke="#c99a1a" stroke-width="1"/><ellipse cx="0" cy="9.6" rx="2.4" ry="3" fill="#f4f2f8" stroke="${K}" stroke-width="1"/><circle cx="-.7" cy="8.6" r=".7" fill="#fff" stroke="none"/>`;}
  if(look==="chain"){const n=Math.max(4,Math.round(w/5));for(let i=0;i<n;i++){const sx=-w/2+w*(i+.5)/n,sy=Math.sin((i+.5)/n*Math.PI)*4;s+=`<ellipse cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="2.8" ry="1.9" fill="none" stroke="${K}" stroke-width="2.6" transform="rotate(${i%2?25:-25} ${sx.toFixed(1)} ${sy.toFixed(1)})"/><ellipse cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="2.8" ry="1.9" fill="none" stroke="#d4ad55" stroke-width="1.2" transform="rotate(${i%2?25:-25} ${sx.toFixed(1)} ${sy.toFixed(1)})"/>`;}
    s+=`<circle cx="0" cy="11" r="6.4" fill="#d4ad55" stroke="${K}" stroke-width="1.4"/><circle cx="0" cy="11" r="4.6" fill="none" stroke="#c99a1a" stroke-width=".8"/><path d="M0 7.6 L2.6 11 L0 14.4 L-2.6 11 Z" fill="#e8283c" stroke="${K}" stroke-width=".7"/>`+gl(-3,8.6,1.6)+gl(5,6,1.4);}
  if(look==="frost"){s+=`<rect class="mf-glow" x="${-w/2-4}" y="-6" width="${w+8}" height="12" rx="6" fill="#7fd8ff" opacity=".7"/>`+band("#bfe6ff",6)+shine(6);
    for(let i=0;i<4;i++){const fx=-w/2+w*(i+.5)/4;s+=`<path d="M${(fx-2.4).toFixed(1)} 2 L${fx.toFixed(1)} ${(10+i%2*3)} L${(fx+2.4).toFixed(1)} 2 Z" fill="#e6fbff" stroke="${K}" stroke-width="1"/>`;}
    s+=`<path d="M-3.6 0 L3.6 0 M0 -3.6 L0 3.6 M-2.6 -2.6 L2.6 2.6 M2.6 -2.6 L-2.6 2.6" stroke="#2f7fc0" stroke-width="1.1"/><g class="mf-frost" fill="#fff" stroke="none"><path class="st" d="M${-w/2-2} -9 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1 Z"/><path class="st" style="animation-delay:.6s" d="M${w/2+2} -7 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1 Z"/></g>`;}
  s+=`</g>`;
  if(head&&look==="propeller"){const [hx,hy,k]=head;s=`<g transform="translate(${hx} ${hy}) scale(${k})"><path d="M-11 0 Q-11 -12 0 -12 Q11 -12 11 0 Z" fill="#e8283c" stroke="${K}" stroke-width="1.6"/><path d="M0 -12 Q-11 -12 -11 0 L-4 0 Q-4 -10 0 -12 Z" fill="#2f78d0" stroke="none"/><path d="M0 -12 Q11 -12 11 0 L4 0 Q4 -10 0 -12 Z" fill="#d4ad55" stroke="none"/><path d="M-11 0 Q-11 -12 0 -12 Q11 -12 11 0 Z" fill="none" stroke="${K}" stroke-width="1.6"/>`
      +`<path d="M-8 -3 Q-7 -9 -3 -10" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6"/><path d="M-12 0 L12 0 L12 2 L-12 2 Z" fill="#2a2438" stroke="${K}" stroke-width="1"/><path d="M0 -12 L0 -16" stroke="${K}" stroke-width="1.6"/><path d="M0 -16 L-10 -19 L-10 -15 Z M0 -16 L10 -13 L10 -17 Z" fill="#3fae5a" stroke="${K}" stroke-width="1.1" stroke-linejoin="round"/><path d="M-9 -17.4 L-2 -16 M9 -14.6 L2 -16" stroke="#9fe0a0" stroke-width=".7"/><circle cx="0" cy="-16" r="1.6" fill="#d4ad55" stroke="${K}" stroke-width=".8"/></g>`;}
  if(head&&look==="horns"){const [hx,hy,k]=head;s=`<g transform="translate(${hx} ${hy}) scale(${k})"><path d="M-9 0 Q-13 -8 -9 -16 Q-6 -8 -3 -1 Z" fill="#e8283c" stroke="${K}" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 0 Q13 -8 9 -16 Q6 -8 3 -1 Z" fill="#e8283c" stroke="${K}" stroke-width="1.5" stroke-linejoin="round"/>`
      +`<path d="M-10.6 -4 L-5 -4.6 M-10.4 -8 L-6.4 -8.6 M10.6 -4 L5 -4.6 M10.4 -8 L6.4 -8.6" stroke="#9a1422" stroke-width=".9"/><path d="M-10 -6 Q-10.6 -11 -9.4 -14 M8 -6 Q8.4 -11 9 -13" fill="none" stroke="#ff8a96" stroke-width=".9"/></g>`;}
  if(head&&look==="halo"){const [hx,hy,k]=head;s=`<g transform="translate(${hx} ${hy-6}) scale(${k})"><ellipse class="mf-glow" cx="0" cy="-6" rx="14" ry="5" fill="none" stroke="#fff6c8" stroke-width="5" opacity=".6"/><ellipse cx="0" cy="-6" rx="12" ry="3.6" fill="none" stroke="${K}" stroke-width="4"/><ellipse cx="0" cy="-6" rx="12" ry="3.6" fill="none" stroke="#d4ad55" stroke-width="2"/><ellipse cx="0" cy="-6" rx="12" ry="3.6" fill="none" stroke="#fff" stroke-width=".6" opacity=".9"/>`+gl(-13,-11,2)+gl(12,-2,1.6)+`</g>`;}
  if(look==="hat"&&head){const [hx,hy,k]=head;s=`<g transform="translate(${hx} ${hy}) scale(${k})"><ellipse cx="0" cy="0" rx="13" ry="3.5" fill="#5b2a9e" stroke="${K}" stroke-width="1.8"/><path d="M-9 -1 Q-2 -12 4 -27 Q6 -12 9 -1 Z" fill="#7b3fd0" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/><path d="M-8.6 -2.6 Q0 -6 8.6 -2.6" fill="none" stroke="#d4ad55" stroke-width="1.6"/><path d="M-1.6 -5.4 L1.6 -5.4 L1.6 -2.4 L-1.6 -2.4 Z" fill="none" stroke="#d4ad55" stroke-width="1"/>`
      +`<path d="M-1 -13 l1.2 2.6 2.8.3 -2.1 1.8.6 2.8 -2.5 -1.4 -2.5 1.4.6 -2.8 -2.1 -1.8 2.8 -.3 Z" fill="#d4ad55" stroke="none"/><path d="M4 -18 a2.4 2.4 0 1 0 2 3 a1.8 1.8 0 1 1 -2 -3 Z" fill="#fff6c8" stroke="none"/><path d="M-5 -6 Q-2 -14 2 -22" fill="none" stroke="#fff" stroke-width=".9" opacity=".45"/>`+gl(-5,-9,1.2)+`<circle cx="4" cy="-27" r="2.2" fill="#d4ad55" stroke="${K}" stroke-width="1"/></g>`;}
  if(head&&look==="tophat"){const [hx,hy,k]=head;s=`<g transform="translate(${hx} ${hy}) scale(${k})"><ellipse cx="0" cy="0" rx="13" ry="3.5" fill="#1d1a2e" stroke="${K}" stroke-width="1.8"/><path d="M-8 -1 L-8 -20 L8 -20 L8 -1 Z" fill="#1d1a2e" stroke="${K}" stroke-width="1.8"/><rect x="-8" y="-6" width="16" height="4" fill="#e8283c"/>`
      +`<path d="M-5 -18 L-5 -8" stroke="#fff" stroke-width="1.2" opacity=".3"/><ellipse cx="0" cy="-20" rx="8" ry="1.6" fill="#2f2b40" stroke="${K}" stroke-width="1"/><g transform="rotate(14 5 -10)"><rect x="3" y="-14" width="5.4" height="7.4" rx=".8" fill="#f4f2f8" stroke="${K}" stroke-width=".8"/><path d="M5.7 -11.6 q-1.2 -1.4 0 -2 q1.2 .6 0 2 Z M5.7 -11.6 q1.2 -1.4 0 -2" fill="#e8283c" stroke="none"/></g></g>`;}
  if(head&&look==="flowers"){const [hx,hy,k]=head;let f="";const fl=(fx,fy,c,r)=>[0,72,144,216,288].map(an=>`<ellipse cx="${fx}" cy="${fy-r*.55}" rx="${r*.42}" ry="${r*.55}" fill="${c}" stroke="${K}" stroke-width=".6" transform="rotate(${an} ${fx} ${fy})"/>`).join("")+`<circle cx="${fx}" cy="${fy}" r="${r*.32}" fill="#d4ad55" stroke="${K}" stroke-width=".5"/>`;
    [[-12,2,"#ff6fb5"],[-6,-3,"#fff6c8"],[0,-5,"#ff6fb5"],[6,-3,"#7fd8ff"],[12,2,"#fff6c8"]].forEach(([fx,fy,c])=>f+=fl(fx,fy,c,5));
    s=`<g transform="translate(${hx} ${hy}) scale(${k})"><path d="M-14 4 Q0 -8 14 4" fill="none" stroke="#3fae5a" stroke-width="2.4"/>`+[[-9,1,-40],[-3,-4,-10],[3,-4,10],[9,1,40]].map(([lx,ly,an])=>`<ellipse cx="${lx}" cy="${ly}" rx="2.6" ry="1.4" fill="#3fae5a" stroke="${K}" stroke-width=".5" transform="rotate(${an} ${lx} ${ly})"/>`).join("")+`${f}</g>`;}
  if(head&&look==="crown"){const [hx,hy,k]=head;s=`<g transform="translate(${hx} ${hy}) scale(${k})"><path d="M-11 0 L-11 -13 L-5.5 -6.5 L0 -16 L5.5 -6.5 L11 -13 L11 0 Z" fill="#d4ad55" stroke="${K}" stroke-width=".9" stroke-linejoin="round"/><path d="M-11 -2.6 L11 -2.6" stroke="#c99a1a" stroke-width=".8"/><path d="M8 -11 L8 -1 L11 -1 L11 -13 Z" fill="#000" opacity=".12" stroke="none"/><path d="M-9.4 -10 L-9.4 -3.6" stroke="#fff6c8" stroke-width=".8"/>`
      +`<circle cx="-11" cy="-13.6" r="1.4" fill="#f4f2f8" stroke="${K}" stroke-width=".5"/><circle cx="0" cy="-16.6" r="1.4" fill="#f4f2f8" stroke="${K}" stroke-width=".5"/><circle cx="11" cy="-13.6" r="1.4" fill="#f4f2f8" stroke="${K}" stroke-width=".5"/><circle cx="-5.4" cy="-1.3" r="1.6" fill="#e8283c" stroke="none"/><path d="M0 -3.6 l1.6 2.3 -1.6 2.3 -1.6 -2.3 Z" fill="#3fae5a" stroke="none"/><circle cx="5.4" cy="-1.3" r="1.6" fill="#2f78d0" stroke="none"/></g>`;}
  return s;
}
/* Pets, cel-shaded to match the crawlers: the same silhouettes as before (so trinkets still sit right), lit from the
   right like the avatar (a warm rim light on the right edge, a shadow band down the left from the same cheap filter),
   plus per-part shading and detail: feathers, fur, scales, scutes, stone cracks, glossy eyes with catchlights.
   Glows (lantern, spots, slime sheen, wisp light) sit above the filtered body so they stay clean.
   The card backdrop is a dusky den; inside the avatar frame the den (backdrop and floor line) is stripped so the
   pet stands in the crawler's own scene. */
function petSVG(k,opts){
  opts=opts||{};const u="pt"+(++avUid);
  const P=(d,f,x)=>`<path d="${d}" fill="${f}"${x||""}/>`,O=(d,f,x)=>`<path d="${d}" fill="${f}" stroke="none"${x||""}/>`,L=(d,w,c,x)=>`<path d="${d}" fill="none" stroke="${c||INK}" stroke-width="${w}"${x||""}/>`;
  const C=(x,y,r,f,x2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${x2||""}/>`,E=(x,y,rx,ry,f,x2)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${x2||""}/>`;
  const GOLD="#d4ad55",NS=' stroke="none"',op=v=>` opacity="${v}"`,HI="#fff";
  let s=`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>
<radialGradient id="${u}bg" cx="58%" cy="40%" r="75%"><stop offset="0" stop-color="#6b4a2c"/><stop offset=".55" stop-color="#2c2016"/><stop offset="1" stop-color="#120e0a"/></radialGradient>
<radialGradient id="${u}sh" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<filter id="${u}fx" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
<feFlood flood-color="#fff0dc" result="warm"/><feBlend in="SourceGraphic" in2="warm" mode="multiply" result="lit"/>
<feOffset in="SourceAlpha" dx="5" dy="-1.6" result="so"/><feComposite in="SourceAlpha" in2="so" operator="out" result="sb"/>
<feFlood flood-color="#24183f" flood-opacity=".42"/><feComposite in2="sb" operator="in" result="shd"/>
<feOffset in="SourceAlpha" dx="-1.7" dy=".4" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="rim"/>
<feFlood flood-color="#ffb04a" flood-opacity=".9"/><feComposite in2="rim" operator="in" result="rimc"/>
<feComposite in="lit" in2="SourceAlpha" operator="in" result="litc"/>
<feMerge><feMergeNode in="litc"/><feMergeNode in="shd"/><feMergeNode in="rimc"/></feMerge></filter></defs>
<rect width="100" height="100" fill="url(#${u}bg)"/><g class="petden"><path d="M0 86.5 L100 86.5" stroke="#3d2a5c" stroke-width="1.2" fill="none" opacity=".8"/></g>`;
  s+=E(50,88,32,5.5,`url(#${u}sh)`);
  // G: glows over the body (lantern, spots, gloss); U: halos behind it (slime, wisp, egg)
  let glow="",under="";const G=x=>{glow+=x;},U=x=>{under+=x;};
  // fliers (wisp, bat) float; everything else stands on the floor and breathes, the slime jiggles, the egg rocks
  const idle=k==="wisp"||k==="bat"?"":k==="slime"?" grounded jiggle":k==="egg"||!PETS[k]?" grounded rock":" grounded";
  s+=`<g class="critter${idle}">@@UNDER@@<g filter="url(#${u}fx)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">`;
  const bodyAt=s.length;
  // a glossy eye: white (or an iris colour), pupil, big catchlight top right and a small one bottom left
  const eye=(x,y,r,iris,ring)=>C(x,y,r,iris?iris:BONE)+(iris?C(x,y,r*.82,ring||"#ffd75a",NS)+O(`M${x-r*.82} ${y} A${r*.82} ${r*.82} 0 0 1 ${x+r*.82} ${y} Z`,"#ffef9e",op(.8)):"")
    +C(x+.4,y+.6,r*(iris?.48:.46),INK,NS)+C(x+r*.3,y-r*.32,r*.18,HI,NS)+C(x-r*.25,y+r*.3,r*.08,HI,NS+op(.8));
  const scallops=(rows,c,w)=>rows.map(([y,xs])=>xs.map(x=>L(`M${x-2.6} ${y} Q${x} ${y+3} ${x+2.6} ${y}`,w||1.4,c)).join("")).join("");
  switch(k){
    case "tortoise":{
      const SK="#86cf6e",SKD="#5ea34c",SH="#3f9a58",SHD="#2c7442",SC="#7cc48a",SCD="#5fae70",RIMC="#e0a43a";
      // feet with toenails
      s+=P("M20 80 L16 88 L26 88 L28 80 Z",SK)+P("M66 80 L64 88 L74 88 L74 80 Z",SK)+L("M18 88 l0 -2 M21.5 88 l0 -2 M66 88 l0 -2 M69.5 88 l0 -2",1.2,"#f4f0dc");
      // head: domed, with a wrinkled neck, a beaky mouth and a sleepy, satisfied eye
      s+=P("M70 66 Q86 60 90 70 Q92 80 82 82 Q74 82 70 76 Z",SK)+O("M70 72 Q74 81 82 82 Q76 78 73 70 Z",SKD,op(.8));
      s+=L("M72 68 Q74 72 72 76 M75 67 Q77 71 75 76",1.1,SKD)+C(84,70,2.8,INK,NS)+C(84.9,69.1,.9,HI,NS)+L("M81 66.5 Q84 65 87 67",1.4)+L("M80 77 Q84 79.5 88 76.5",1.6);
      s+=E(86.5,74.5,1.6,1,"#ff8ab0",NS+op(.6));
      // shell: dome, shade side, scutes with growth rings, and a gold rim plate
      s+=P("M12 80 Q12 42 46 40 Q78 42 78 80 Z",SH)+O("M12 80 Q12 44 40 41 Q26 52 26 80 Z",SHD,op(.75));
      s+=P("M24 62 L34 52 L50 52 L60 62 L50 72 L34 72 Z",SC)+O("M24 62 L34 52 L36 54 L28 62 L36 70 L34 72 Z",SCD);
      s+=L("M24 62 L34 52 L50 52 L60 62 L50 72 L34 72 Z M34 52 L30 44 M50 52 L54 44 M60 62 L74 62 M24 62 L14 62 M34 72 L32 80 M50 72 L52 80",2.2);
      s+=L("M30 62 L36 56 L48 56 L54 62 L48 68 L36 68 Z",1,SCD)+L("M18 54 Q24 50 30 47 M64 47 Q70 51 74 56 M18 72 L24 74 M66 74 L72 72",1,SHD);
      s+=L("M56 46 Q66 50 72 58",1.8,HI,op(.35));
      s+=P("M10 80 L80 80 L80 84 L10 84 Z",RIMC)+L("M20 80 L20 84 M32 80 L32 84 M44 80 L44 84 M56 80 L56 84 M68 80 L68 84",1,"#a8741e");
      break;}
    case "owl":{
      const OW="#b07a45",OWD="#7e5230",OWL2="#d29a5e",BEL="#f0d7a6",BELD="#d8b47c";
      s+=P("M28 32 L22 13 L33 21 L40 26 Z",OW)+P("M72 32 L78 13 L67 21 L60 26 Z",OW)+L("M27 24 L31 27 M73 24 L69 27",1.2,OWD);
      s+=P("M50 22 Q80 24 80 56 Q80 86 50 86 Q20 86 20 56 Q20 24 50 22 Z",OW);
      s+=O("M30 30 Q21 42 21 58 Q21 82 40 86 Q28 70 28 54 Q28 40 34 32 Z",OWD,op(.55));
      s+=P("M22 50 Q18 70 30 84 L34 82 Q26 70 28 52 Z",OWD)+P("M78 50 Q82 70 70 84 L66 82 Q74 70 72 52 Z",OW);
      s+=L("M24 60 Q24 70 30 78 M26 56 Q26 68 32 80 M76 60 Q76 70 70 78 M74 56 Q74 68 68 80",1.1,OWD);
      s+=P("M50 54 Q68 56 68 70 Q68 84 50 84 Q32 84 32 70 Q32 56 50 54 Z",BEL,NS)+O("M34 64 Q33 76 42 83 Q36 74 38 62 Z",BELD,op(.8));
      s+=scallops([[62,[42,48,54,60]],[68,[39,45,51,57,63]],[74,[42,48,54,60]],[80,[45,51,57]]],"#b98a52");
      s+=P("M50 30 Q36 28 28 36 Q24 46 30 54 Q40 60 50 54 Q60 60 70 54 Q76 46 72 36 Q64 28 50 30 Z",OWL2,NS);
      s+=L("M30 54 Q24 46 28 36 Q36 28 50 30 Q64 28 72 36 Q76 46 70 54",1.4,OWD);
      s+=L("M33 35 L35 38 M30 41 L33 42 M31 48 L34 47 M67 35 L65 38 M70 41 L67 42 M69 48 L66 47",1,"#8a5a32");
      s+=eye(38,44,10.5,"#f2b13a")+eye(62,44,10.5,"#f2b13a")+L("M28 33 Q37 30 45 36 M72 33 Q63 30 55 36",2.2);
      s+=P("M45.5 51 L54.5 51 L50 61 Z",GOLD)+O("M50 51 L54.5 51 L50 61 Z","#e0a420")+L("M47.5 52.5 L49.5 52.5",1,HI);
      s+=L("M37 86 l-3 5 M41 86 l-1 6 M45 86 l1 5 M55 86 l-1 5 M59 86 l1 6 M63 86 l3 5",2.2,"#e0a420");
      s+=L("M62 26 Q73 30 77 42",1.8,HI,op(.35));
      G(C(50,11,10,"#ffe58a",NS+op(.3))+C(50,11,4.6,GOLD,' stroke="#111" stroke-width="2.4"')+C(51.4,9.6,1.4,HI,NS));
      break;}
    case "raccoon":{
      const RC="#8e95a5",RCD="#646b7c",RCL="#b9bfcb",RCLD="#959cab";
      // tail: ringed, bushy, with fur tips
      s+=P("M70 78 Q94 70 90 46 Q88 36 80 40 Q86 56 66 66 Z",RCL)+O("M70 78 Q82 72 84 60 Q80 70 68 72 Z",RCLD,op(.8));
      s+=L("M86 44 L80 50 M90 54 L80 58 M88 64 L76 66",4.2)+L("M90 46 l2 -2 M91 52 l2 0 M89 60 l2 1",1.2);
      // body with chest fur and little hands holding a stolen coin
      s+=P("M26 84 Q22 58 50 56 Q76 58 72 84 Z",RC)+O("M26 84 Q22 60 44 57 Q34 66 36 84 Z",RCD,op(.8));
      s+=P("M40 84 Q38 68 50 66 Q62 68 60 84 Z",RCL,NS)+L("M44 72 l2 3 l2 -3 M50 76 l2 3 l2 -3 M47 80 l2 3 l2 -3",1.1,RCLD);
      // little paws clutching a stolen coin to its chest
      G(C(50,73.4,4,GOLD,' stroke="#111" stroke-width="1.6"')+L("M48.4 71.8 L50.6 71.8",1,HI)+`<path d="M43.4 72 Q41 76 44.6 78 Q47.4 78 47.6 74.6 Q47 72 45 71.6 Z M56.6 72 Q59 76 55.4 78 Q52.6 78 52.4 74.6 Q53 72 55 71.6 Z" fill="${RCD}" stroke="#111" stroke-width="1.6"/>`
        +`<path d="M44.4 75 l1.4 .4 M44.6 76.6 l1.4 .2 M55.6 75 l-1.4 .4 M55.4 76.6 l-1.4 .2" stroke="#111" stroke-width=".8"/>`);
      // ears with pink insides
      s+=P("M26 32 L22 14 L38 24 Z",RC)+P("M74 32 L78 14 L62 24 Z",RC)+O("M27 28 L25 19 L33 25 Z","#d8a0b4")+O("M73 28 L75 19 L67 25 Z","#d8a0b4");
      // head, mask, cheek fluff
      s+=P("M50 20 Q78 22 80 44 Q76 62 50 64 Q24 62 20 44 Q22 22 50 20 Z",RCL)+O("M22 40 Q22 24 46 21 Q30 28 28 46 Q28 56 36 62 Q24 58 22 40 Z",RCLD,op(.7));
      s+=L("M21 48 l-3 2 M22 52 l-3 3 M79 48 l3 2 M78 52 l3 3",1.4,RCLD);
      s+=P("M20 40 Q34 32 46 40 Q50 42 54 40 Q66 32 80 40 Q78 50 64 50 Q54 50 50 46 Q46 50 36 50 Q22 50 20 40 Z","#22252f");
      s+=L("M40 30 Q46 27 50 30 Q54 27 60 30",1.4,RCD);
      s+=eye(36,43,4.4)+eye(64,43,4.4);
      // muzzle, nose with a shine, a smug grin
      s+=P("M40 52 Q50 46 60 52 Q60 62 50 63 Q40 62 40 52 Z",BONE)+O("M41 54 Q42 61 50 63 Q44 60 43 53 Z","#ddd6c8");
      s+=P("M46 54 Q50 50 54 54 Q50 58 46 54 Z",INK)+C(51.4,53,.9,HI,NS)+L("M44 59.5 Q50 63.5 56 59.5",1.6)+L("M50 57 L50 59.5",1.2);
      s+=L("M60 26 Q70 28 76 36",1.8,HI,op(.35));
      break;}
    case "slime":{
      const SL="#5fd0a0",SLD="#3da57c",SLL="#9cf0c8";
      U(`<ellipse class="mf-glow" cx="50" cy="62" rx="40" ry="29" fill="#7fe8b8" opacity=".35" stroke="none"/>`);
      s+=P("M16 84 Q12 56 30 44 Q38 22 58 26 Q82 32 84 60 Q88 80 82 84 Z",SL)+O("M18 84 Q15 60 30 48 Q26 64 30 84 Z",SLD,op(.85));
      s+=P("M80 84 Q84 90 82 94 Q78 90 80 84 Z",SL)+O("M24 84 Q22 72 30 67 Q28 76 34 84 Z",SLD,op(.7));
      // things it ate, floating inside: a key, a coin, a bubble or two
      s+=`<g opacity=".75" stroke-width="1.6"><circle cx="64" cy="71" r="4.6" fill="${GOLD}"/><path d="M62.6 69.6 L64.6 69.6" stroke="#fff" stroke-width="1"/>`
        +`<g transform="rotate(-20 39 72)"><rect x="30" y="70" width="12" height="4" rx="1" fill="#c9cdd6"/><circle cx="29" cy="72" r="3.4" fill="none" stroke="#c9cdd6" stroke-width="2"/><path d="M38 74 l0 2.4 M40.5 74 l0 1.6" stroke="#c9cdd6" stroke-width="1.6"/></g></g>`;
      s+=C(70,52,2,"none",' stroke="#bff7dc" stroke-width="1"')+C(30,64,1.6,"none",' stroke="#bff7dc" stroke-width="1"');
      s+=eye(44,50,6.4)+eye(62,50,6.4)+L("M44 62 Q53 69 62 62",2.2)+O("M48 64.4 Q53 67.8 58 64.4 Q53 66 48 64.4 Z","#2b6e52");
      s+=E(38,58,3,1.8,"#ff8ab0",NS+op(.5))+E(68,58,3,1.8,"#ff8ab0",NS+op(.5));
      // wet highlights: a big gloss on the lit shoulder and a rim of shine
      G(`<ellipse cx="66" cy="38" rx="5.4" ry="8.4" fill="#fff" opacity=".55" transform="rotate(30 66 38)"/><ellipse cx="72" cy="48" rx="1.8" ry="2.6" fill="#fff" opacity=".5"/>`
        +`<path d="M58 28 Q76 32 82 52" fill="none" stroke="${SLL}" stroke-width="1.6" opacity=".7"/>`);
      break;}
    case "ferret":{
      const FR="#e8cc9a",FRD="#c9a874",MK="#6b4a2a",TL="#7a5232";
      // tail and feet in the dark points colour
      s+=P("M8 72 Q2 60 12 52 Q16 62 26 66 Z",TL)+L("M7 60 l-2 -1 M9 56 l-2 -2",1.1,"#4e3420");
      s+=P("M18 80 Q14 62 34 60 Q54 56 70 58 Q82 60 80 74 Q78 84 62 84 L30 84 Q18 84 18 80 Z",FR)+O("M18 80 Q16 66 30 62 Q28 74 32 84 L28 84 Q18 84 18 80 Z",FRD,op(.85));
      s+=O("M30 82 Q46 76 64 82 L62 84 L30 84 Z","#f6e6c4",op(.8))+L("M36 64 Q44 62 52 63 M40 70 Q50 68 58 70",1.1,FRD);
      s+=P("M28 82 L26 90 L34 90 L34 82 Z M62 82 L62 90 L70 90 L70 82 Z",TL)+L("M27.6 90 l0 -1.6 M30.4 90 l0 -1.6 M63.6 90 l0 -1.6 M66.4 90 l0 -1.6",1,"#f4f0dc");
      // head with round ears, the bandit mask, whiskers and a pink nose
      s+=P("M62 52 Q64 32 80 32 Q96 34 94 50 Q92 62 78 62 Q64 62 62 52 Z",FR)+O("M63 52 Q63 36 74 33 Q68 42 70 60 Q64 58 63 52 Z",FRD,op(.8));
      s+=C(68,35,5,FR)+C(90,35,5,FR)+C(68,35.5,2.4,"#d8a0b4",NS)+C(90,35.5,2.4,"#d8a0b4",NS);
      s+=P("M66 46 Q78 38 92 46 Q92 53 86 53 Q79 48 72 53 Q66 53 66 46 Z",MK);
      s+=eye(73,48,2.9)+eye(86,48,2.9);
      s+=O("M78 54 Q86 54 92 56 Q90 61 82 61 Q78 60 78 54 Z","#f6e6c4");
      s+=C(94,52,2.7,"#ff8ab0")+C(94.8,51.2,.8,HI,NS)+L("M84 58 Q88 60.5 92 57.5",1.4);
      s+=L("M90 55 L99 53 M90 57 L99 58 M88 56 L80 55",.8,"#4e3420",op(.8));
      s+=L("M78 34 Q88 34 92 42",1.6,HI,op(.4));
      break;}
    case "gargoyle":{
      const ST="#9aa0ad",STD="#757b89",STL="#c3c8d2",WG="#6b6f7c",WGD="#4f5360";
      // wings: membrane panels between bony fingers
      s+=P("M34 54 Q14 34 4 46 Q12 50 10 58 Q18 56 22 64 Q28 60 34 66 Z",WGD)+P("M66 54 Q86 34 96 46 Q88 50 90 58 Q82 56 78 64 Q72 60 66 66 Z",WG);
      s+=L("M34 56 L8 47 M33 60 L14 56 M34 63 L22 62 M66 56 L92 47 M67 60 L86 56 M66 63 L78 62",1.2,"#3a3d48");
      // body: carved stone with chips and cracks, crouched on its plinth
      s+=P("M28 86 Q24 60 50 56 Q76 60 72 86 Z",ST)+O("M28 86 Q24 62 44 57 Q36 66 36 86 Z",STD,op(.85));
      s+=L("M42 66 L46 72 L44 78 M58 64 L62 70",1.1,"#5a5f6c")+L("M50 62 L50 84",1,STD);
      s+=P("M30 86 L30 80 L40 80 L40 86 Z M60 86 L60 80 L70 80 L70 86 Z","#7d8597")+L("M31 80 l-1.6 -2 M34 80 l0 -2.4 M37 80 l1.6 -2 M61 80 l-1.6 -2 M64 80 l0 -2.4 M67 80 l1.6 -2",1.2);
      // horns, ridged
      s+=P("M36 28 L30 12 L42 22 Z",WG)+P("M64 28 L70 12 L58 22 Z",WG)+L("M33 20 L37 21 M35 24 L39 25 M67 20 L63 21 M65 24 L61 25",1,"#3a3d48");
      // head: heavy brow, chipped cheek, glowing eyes, fanged scowl
      s+=P("M50 20 Q72 22 72 42 Q70 60 50 60 Q30 60 28 42 Q28 22 50 20 Z",ST)+O("M30 42 Q29 26 44 21 Q34 30 35 44 Q36 54 42 59 Q31 56 30 42 Z",STD,op(.8));
      s+=L("M58 26 L54 34 L58 38 M34 50 L40 54",1.4,"#5a5f6c")+P("M32 34 Q40 30 47 35 L46 37 Q40 34 33 37 Z M68 34 Q60 30 53 35 L54 37 Q60 34 67 37 Z",STD,' stroke-width="1.6"');
      s+=P("M36 38 L46 42 L36 46 Z","#ff8a1f")+P("M64 38 L54 42 L64 46 Z","#ff8a1f");
      G(`<path d="M36 38 L46 42 L36 46 Z M64 38 L54 42 L64 46 Z" fill="#d4ad55" opacity=".55"/><circle cx="41" cy="42" r="6" fill="#ff8a1f" opacity=".18"/><circle cx="59" cy="42" r="6" fill="#ff8a1f" opacity=".18"/>`);
      s+=P("M40 52 Q50 58 60 52 L58 56 Q50 60 42 56 Z",INK)+P("M43 53 L45 57 L47 54 Z M57 53 L55 57 L53 54 Z",BONE,NS);
      s+=L("M58 22 Q68 26 70 36",1.6,HI,op(.4))+C(66,30,.8,"#5a5f6c",NS)+C(44,28,.7,"#5a5f6c",NS)+C(62,50,.7,"#5a5f6c",NS);
      break;}
    case "wisp":{
      U(`<circle class="mf-glow" cx="50" cy="52" r="42" fill="#9ad8ff" opacity=".4" stroke="none"/>`);
      s+=P("M50 12 Q76 28 74 54 Q72 76 60 84 Q56 74 50 86 Q44 74 40 84 Q28 76 26 54 Q24 28 50 12 Z","#bfe9ff");
      s+=O("M50 14 Q30 30 28 54 Q28 72 38 82 Q34 64 36 48 Q38 30 50 14 Z","#8fc8ec",op(.8));
      s+=O("M50 22 Q66 34 64 54 Q62 70 50 76 Q38 70 36 54 Q34 34 50 22 Z","#eaf8ff");
      // wavy inner currents, like a candle flame seen up close
      s+=L("M44 30 Q40 40 44 50 M56 32 Q60 42 56 52",1.1,"#9fd6f5",op(.8));
      s+=`<ellipse cx="42" cy="50" rx="4.4" ry="6.4" fill="${INK}"/><ellipse cx="58" cy="50" rx="4.4" ry="6.4" fill="${INK}"/>`
        +C(43.4,47.6,1.6,HI,NS)+C(59.4,47.6,1.6,HI,NS)+C(41,52.6,.6,HI,NS+op(.8))+C(57,52.6,.6,HI,NS+op(.8))+L("M45 62 Q50 66.5 55 62",1.9);
      s+=E(37,58,2.6,1.6,"#ffb0d0",NS+op(.55))+E(63,58,2.6,1.6,"#ffb0d0",NS+op(.55));
      G(`<path d="M50 24 Q60 32 62 44" fill="none" stroke="#fff" stroke-width="2.4" opacity=".7" stroke-linecap="round"/>`
        +`<g class="mf-frost" fill="#fff6c8" stroke="none"><path class="st" d="M16 30 l1.4 4 4 1.4 -4 1.4 -1.4 4 -1.4 -4 -4 -1.4 4 -1.4 Z"/><path class="st" style="animation-delay:.7s" d="M84 70 l1.2 3.4 3.4 1.2 -3.4 1.2 -1.2 3.4 -1.2 -3.4 -3.4 -1.2 3.4 -1.2 Z"/><path class="st" style="animation-delay:1.3s" d="M82 22 l.9 2.6 2.6 .9 -2.6 .9 -.9 2.6 -.9 -2.6 -2.6 -.9 2.6 -.9 Z"/></g>`);
      break;}
    case "mimic":{
      const WD="#a0602c",WDD="#784418",WDL="#c27e44",GD="#e0a420";
      // lower chest: planks with grain, gold bands and a lock plate
      s+=P("M18 54 L82 54 L82 86 L18 86 Z",WD)+O("M18 54 L30 54 L30 86 L18 86 Z",WDD,op(.85));
      s+=L("M18 74 L82 74 M40 66 L40 86 M62 66 L62 86",1.2,WDD)+L("M24 78 Q30 76 34 79 M46 80 Q52 78 56 81 M68 78 Q74 76 78 79",.9,"#6a3c14");
      s+=P("M18 60 L82 60 L82 66 L18 66 Z",GOLD)+O("M18 60 L28 60 L28 66 L18 66 Z",GD)+[24,40,60,76].map(x=>C(x,63,1,"#a8741e",NS)).join("");
      s+=P("M44 66 L56 66 L56 77 L44 77 Z",GOLD)+O("M44 66 L48 66 L48 77 L44 77 Z",GD)+P("M50 70 m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M49.2 71 L49.2 74 L50.8 74 L50.8 71 Z",INK,NS);
      // the mouth: lower teeth, a long tongue lolling out
      s+=P("M22 56 L28 64 L34 56 L40 64 L46 56 L52 64 L58 56 L64 64 L70 56 L76 64 L80 56 Z",BONE)+O("M22 56 L28 64 L30 61 L26 56 Z","#ddd6c8");
      s+=P("M34 56 Q50 72 66 56",RED)+P("M44 60 Q46 74 52 76 Q58 74 56 62 Z","#ff6a8a")+L("M50 62 L50 72",1,"#c23a5a");
      // lid: curved planks, gold trim and corner caps
      s+=P("M16 50 L22 18 L78 18 L84 50 Z",WD)+O("M16 50 L22 18 L32 18 L28 50 Z",WDD,op(.85))+L("M19 34 L81 34",1.2,WDD)+L("M30 26 Q38 24 44 27 M56 26 Q64 24 70 27",.9,"#6a3c14");
      s+=P("M18 42 L82 42 L83 50 L17 50 Z",GOLD)+O("M18 42 L28 42 L27 50 L17 50 Z",GD);
      s+=P("M22 18 L30 18 L28 26 L20 28 Z M78 18 L70 18 L72 26 L80 28 Z",GOLD,' stroke-width="2"');
      s+=P("M22 50 L28 42 L34 50 L40 42 L46 50 L52 42 L58 50 L64 42 L70 50 L76 42 L80 50",BONE);
      s+=eye(38,30,6.4)+eye(62,30,6.4)+L("M30 22 Q38 20 44 25 M70 22 Q62 20 56 25",2);
      s+=L("M60 21 Q74 22 80 32",1.6,HI,op(.4))+L("M66 62 Q76 62 80 68",1.2,HI,op(.3));
      break;}
    case "salamander":{
      const R="#e8283c",RD="#a3172a",RL="#ff6a5a";
      const spine="M20 70 Q10 62 18 54 Q30 46 46 56 Q62 66 76 58 Q88 50 86 40";
      const leg=(x,y,dx,c)=>L(`M${x} ${y} Q${x+dx*.4-1} ${y+6} ${x+dx} ${y+11}`,8.4)+L(`M${x} ${y} Q${x+dx*.4-1} ${y+6} ${x+dx} ${y+11}`,4.8,c||RD)
        +P(`M${x+dx-5} ${y+14} Q${x+dx-4} ${y+10} ${x+dx} ${y+10} Q${x+dx+4} ${y+10} ${x+dx+5} ${y+14} Z`,c||RD,' stroke-width="1.8"')+L(`M${x+dx-2} ${y+14} l-.6 -2 M${x+dx+2} ${y+14} l.6 -2`,1);
      s+=leg(36,64,-4)+leg(60,68,-2);
      s+=L(spine,17)+L(spine,11.6,R)+L("M20 72 Q12 64 18 57 Q30 50 46 60 Q62 70 76 62 Q86 55 85 44",4,RD,op(.9));
      s+=L("M22 66 Q16 60 22 55 Q32 49 46 54 Q62 63 74 56 Q84 50 84 42",2.4,RL,op(.9));
      s+=[[24,62],[38,57],[56,64],[70,60],[82,47]].map(([x,y])=>L(`M${x-2} ${y} q2 2 4 0 M${x+3} ${y+2} q2 2 4 0`,.9,RD)).join("");
      for(const [x,y,r] of [[30,55,2.8],[48,59,2.8],[64,61,2.8],[78,51,2.4]])G(C(x,y,r+2.4,GOLD,NS+op(.28))+C(x,y,r,GOLD,' stroke="#111" stroke-width="1.4"')+C(x+.6,y-.6,r*.4,"#fff8d0",NS));
      s+=P("M86 40 Q78 26 88 16 Q88 24 93 22 Q91 28 97 27 Q95 37 86 40 Z","#ff8a1f")+P("M87 37 Q82 28 88 21 Q89 27 92 26 Q92 33 87 37 Z",GOLD,NS)+O("M88 34 Q86 29 89 25 Q91 30 88 34 Z","#fff6c8");
      s+=leg(44,66,0,R)+leg(70,64,3,R);
      s+=P("M8 72 Q5 59 20 59 Q35 61 31 74 Q25 83 8 72 Z",R)+O("M9 72 Q12 80 24 79 Q30 77 31 73 Q22 77 9 72 Z",RD,op(.85));
      s+=O("M20 61 Q30 62 30 70 Q26 64 20 62 Z",RL,op(.9))+C(13,72,1.1,INK,NS)+C(27,71,2.2,"#ff8ab0",NS+op(.7));
      s+=eye(21,65,4.6)+L("M10 73 Q17 77 25 73",1.5)+L("M17 60 Q21 58 26 61",1.6);
      break;}
    case "bat":{
      const BW="#5b3a8c",BWD="#3e2566",BH="#8a6bbf",BHD="#6a4c9c";
      // wings: membrane between finger bones, a darker underside on the shade side
      s+=P("M50 50 Q30 26 6 34 Q14 40 12 48 Q20 46 24 54 Q30 50 36 58 Q42 54 50 60 Z",BWD)+P("M50 50 Q70 26 94 34 Q86 40 88 48 Q80 46 76 54 Q70 50 64 58 Q58 54 50 60 Z",BW);
      s+=L("M48 50 L12 36 M48 52 L14 47 M48 54 L25 53 M52 50 L88 36 M52 52 L86 47 M52 54 L75 53",1.1,"#2a1848");
      s+=L("M60 38 Q74 32 88 35",1.4,"#b9a0e0",op(.5))+C(12,36,1,"#d8c8f0",NS)+C(88,36,1,"#d8c8f0",NS);
      // ears with pink insides
      s+=P("M38 34 L36 18 L46 28 Z",BH)+P("M62 34 L64 18 L54 28 Z",BH)+O("M39 30 L38 22 L43 28 Z","#d8a0c8")+O("M61 30 L62 22 L57 28 Z","#d8a0c8");
      // fuzzy body: fur tufts on the chest, little feet
      s+=P("M50 28 Q64 30 64 48 Q64 66 50 68 Q36 66 36 48 Q36 30 50 28 Z",BH)+O("M50 28 Q38 32 38 48 Q38 62 46 68 Q42 54 44 44 Q46 32 50 28 Z",BHD,op(.85));
      s+=L("M46 60 l2 2 l2 -2 l2 2 l2 -2 M44 64 l2 2 l2 -2 l2 2 l2 -2 l2 2",1.1,BHD)+L("M45 68 l-1.6 3 M55 68 l1.6 3",1.6);
      // big red eyes (a gleam each), a squashed nose, two fangs
      s+=eye(44,44,3.9,"#e8283c","#ff5a6a")+eye(56,44,3.9,"#e8283c","#ff5a6a");
      s+=P("M48 50 L52 50 L50 52.4 Z",INK,NS)+P("M45 56 L47 61 L49 56 Z M51 56 L53 61 L55 56 Z",BONE,' stroke-width="1.6"')+L("M44 55 Q50 58 56 55",1.6);
      s+=L("M56 31 Q63 35 63 44",1.4,HI,op(.35));
      break;}
    case "egg": default:{
      const EG="#f6ecd2",EGD="#d8c8a2";
      U(`<ellipse class="mf-glow" cx="50" cy="52" rx="38" ry="44" fill="#9cc27a" opacity=".22" stroke="none"/>`);
      s+=P("M50 12 Q78 14 80 54 Q80 86 50 88 Q20 86 20 54 Q22 14 50 12 Z",EG)+O("M50 12 Q26 18 24 54 Q24 82 42 88 Q32 70 34 50 Q36 24 50 12 Z",EGD,op(.85));
      // speckles, the jagged crack where something's getting out, and a peek of green light inside
      const sw=' stroke-width="1.6"';
      s+=C(40,36,5,RED,sw)+C(62,52,7,RED,sw)+C(44,68,4,RED,sw)+C(60,26,3,RED,sw)+C(30,52,2,"#c23a2a",NS)+C(70,70,2.4,"#c23a2a",NS)+C(54,78,1.6,"#c23a2a",NS);
      s+=C(60.8,49.6,2,"#ff8a7a",NS)+C(41.2,34.4,1.4,"#ff8a7a",NS);
      s+=L("M24 54 L34 48 L40 56 L50 46 L58 56 L66 48 L78 54",2.4);
      G(`<path d="M34 48 L40 56 L50 46 L58 56 L66 48" fill="none" stroke="#9dff9a" stroke-width="1.4" opacity=".8"/>`);
      s+=L("M60 18 Q74 26 77 42",2,HI,op(.5));
      break;}
  }
  if(opts.trinket&&TRINKET_AT[k]){const ti=ITEMS.find(i=>i.id===opts.trinket);if(ti)s+=trinketArt(ti.look,TRINKET_AT[k].neck,TRINKET_AT[k].head);}
  // Engraving (v3.31.0): the same hatching the mobs wear, laid over the pet's own shading so it reads as an etching
  // beside the boss cards. Ids are made unique per picture, since several pets can sit on one screen.
  const body=s.slice(bodyAt),eg=t=>t.replace(/\beg(H|X|Inv|Deep|M2|M)\b/g,u+"e$1");
  s+=`</g><g class="pet-eg" stroke="none">${eg(ENGRAVE_DEFS)}${eg(engraveOver(body,"0 0 100 100"))}</g>${glow}</g><rect x="0" y="0" width="100" height="100" fill="none" stroke="${INK}" stroke-width="5"/></svg>`;
  s=s.replace("@@UNDER@@",under);
  // Toned like the hero (a third less saturated, a touch warmer); the hero tones its whole picture, pet included, itself
  return opts.raw?s:toneArt(s);
}

/* A loot box: a cube in the tier's colour, tied with a ribbon. */
/* Still icon of a loot box: the same sci-fi crate as the opening scene, cropped square on a dark tile with a glow in its colour. */
/* Comic treatment, applied on top of every drawing: heavier outlines, a panel colour per kind,
   and a Ben-Day dot texture over the backdrop. */
const COMIC_BG={avatar:["#3cc5f5","#1a8fc4"],boss:[PAPER,RAYC],pet:["#ff8fc2","#e8508f"],loot:[PAPER,RAYC],box:["#3cc5f5","#1a8fc4"]};
function comicize(svg,kind){
  let out=svg.replace(/stroke-width="(\d+(?:\.\d+)?)"/g,(m,w)=>`stroke-width="${(+w*1.25).toFixed(1)}"`); // engraved line weight (was a heavy 1.6x comic outline)
  const bg=COMIC_BG[kind];
  if(bg&&bg[0]!==PAPER)out=out.split(`fill="${PAPER}"`).join(`fill="${bg[0]}"`);
  if(bg&&bg[1]!==RAYC)out=out.split(`stroke="${RAYC}"`).join(`stroke="${bg[1]}"`);
  const m=out.match(/<pattern id="([^"]+?)d"/);
  if(m)out=out.replace(/(<rect width="(\d{3})" height="(\d{3})" fill="[^"]+"\/>)/,(x,r,w,h)=>`${r}<rect width="${w}" height="${h}" fill="url(#${m[1]}d)" stroke="none"/>`);
  return out;
}
{
  const A=avatarSVG,B=bossSVG,Lt=lootIconSVG,Pt=petSVG,X=boxIconSVG;
  avatarSVG=(...a)=>A(...a); // drawn comic-native: torchlit dungeon, no recolour needed
  bossSVG=(...a)=>B(...a); // tarot cards are drawn in their own ink style
  lootIconSVG=(id,raw)=>CONS_ICON[id]&&!raw?consIcon(id):comicize(Lt(id,raw),"loot"); // consumables have their own cel-shaded art
  petSVG=(...a)=>Pt(...a); // pets are drawn cel-shaded in their own den, like the crawlers
  boxIconSVG=(...a)=>X(...a); // the crate art matches the opening scene, so no comic recolour
}
/* Speech bubbles: every boss trash-talks. All lines original. */
const BOSS_TAUNT={"Baron Backlog":"Every task you skip makes me STRONGER!","The Inbox Hydra":"Reply to one and two more appear!",
  "Lady Someday":"Why today? There's always tomorrow, darling.","Gorvak the Procrastinator":"Gorvak start fight... after nap.",
  "The Clutter Golem":"I am made of things you might need someday!","Duke Deadline":"Tick. Tock. I never miss.",
  "The Sloth Wyrm":"Lie down with me. Forever.","The Fog of Maybe":"Are you sure that's the right task? Are you sure?",
  "Baron Backlog, Exhumed":"You buried me under a pile. I AM the pile.","The Mother of Notifications":"I see every one you swiped away.",
  "The Sloth Hydra":"Shhh. All three of us are resting our eyes. On you.","Lady Someday, Reanimated":"Tomorrow, darling. Tomorrow forever.",
  "The Hollow Manager":"Let's circle back. Let's circle back. Let's circle back.","The Gorvak-Golem Abomination":"GORVAK... KEEP... EVERYTHING.",
  "The Rotting Inbox Hydra":"Per my last email. Per my last email.","The Unread":"Open me. Open me. OPEN ME.",
  "Duke Someday, the Stitched Widow":"It's due now. And also never.","The Clutter Golem, Unburied":"You threw me out. I came back with friends."};
const SLAIN_LINES=["Curse you, crawler!","This isn't over! (It's over.)","I'll be back next floor! (Different boss.)","Tell my minions... to finish my tasks..."];
