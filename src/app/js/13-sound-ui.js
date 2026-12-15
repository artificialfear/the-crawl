/* ---------- Sound effects ----------
   Every sound is synthesised with the Web Audio API: no files. Short and punchy for frequent actions,
   bigger for rare ones. Silent until the first tap (browsers require it), and mute/volume are saved
   per device. A boss kill gets a distorted power chord and a crowd roar. */
const SFX=(()=>{
  let ctx=null,master=null,noiseBuf=null,shaper=null;
  const on=()=>prefs.sound!==false,vol=()=>prefs.vol==null?.6:+prefs.vol;
  function ac(force){
    if(!on()&&!force)return null;
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    try{
      if(!ctx){ctx=new C();master=ctx.createGain();master.connect(ctx.destination);
        noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
        shaper=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;shaper[i]=Math.tanh(x*6);}}
      master.gain.value=vol()*.8;if(ctx.state==="suspended")ctx.resume();
    }catch(e){return null;}
    return ctx;
  }
  const env=(g,t,a,peak,d)=>{g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);};
  function tone(f,dur,type,peak,at,slide,dest){
    const t=ctx.currentTime+(at||0),o=ctx.createOscillator(),g=ctx.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);env(g,t,.005,peak,dur);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+dur+.05);}
  function noise(dur,peak,ftype,freq,at,sweepTo,q){
    const t=ctx.currentTime+(at||0),n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noiseBuf;
    f.type=ftype||"lowpass";f.frequency.setValueAtTime(freq||2000,t);if(sweepTo)f.frequency.exponentialRampToValueAtTime(sweepTo,t+dur);if(q)f.Q.value=q;
    env(g,t,.004,peak,dur);n.connect(f);f.connect(g);g.connect(master);n.start(t);n.stop(t+dur+.05);}
  function chord(freqs,dur,at,peak){
    const t=ctx.currentTime+(at||0),pre=ctx.createGain(),ws=ctx.createWaveShaper(),lp=ctx.createBiquadFilter(),g=ctx.createGain();ws.curve=shaper;pre.gain.value=2.2;lp.type="lowpass";lp.frequency.value=2600;
    pre.connect(ws);ws.connect(lp);lp.connect(g);g.connect(master);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.01);g.gain.setValueAtTime(peak,t+dur*.35);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    freqs.forEach((fr,i)=>{const o=ctx.createOscillator();o.type="sawtooth";o.frequency.value=fr;o.detune.value=(i%2?7:-7);o.connect(pre);o.start(t);o.stop(t+dur+.05);});}
  const NOTE=n=>440*Math.pow(2,(n-69)/12);
  const S={
    // tarot table set (v3.29.0): paper, wax and a bell, all synthesized
    tflip:()=>{noise(.16,.32,"bandpass",3200,0,900,.8);noise(.03,.25,"highpass",5000,.13);tone(180,.06,"sine",.12,.12);},
    tseal:()=>{noise(.05,.55,"highpass",2600);noise(.09,.35,"bandpass",1500,.03,600,2);tone(95,.18,"sine",.4,0,60);},
    tshuffle:()=>{for(let i=0;i<9;i++)noise(.035,.18+((i*7)%3)*.04,"bandpass",2400+((i*13)%5)*300,i*.055,1200,1.2);},
    tpage:()=>{noise(.35,.22,"bandpass",1800,0,4200,.7);noise(.08,.12,"highpass",6000,.28);},
    tbell:()=>{[1,2.76,5.4,8.93].forEach((m,i)=>tone(NOTE(45)*m,2.4/(i+1),"sine",.22/(i+1),0));tone(NOTE(45)*.5,1.6,"sine",.12,0);},
    slash:()=>{noise(.2,.5,"bandpass",6500,0,1400,1.4);tone(2400,.12,"sine",.06,.02);},
    chop:()=>{noise(.07,.5,"lowpass",2600);tone(130,.16,"sine",.6,0,55);noise(.05,.25,"highpass",3000,.01);},
    smash:()=>{tone(95,.24,"sine",.75,0,42);noise(.14,.4,"lowpass",700);},
    punch:()=>{tone(160,.13,"sine",.7,0,60);noise(.05,.35,"lowpass",1800);},
    big:()=>{tone(62,.42,"sine",.9,0,28);noise(.3,.35,"lowpass",400,0,120);chord([NOTE(40),NOTE(47)],.35,0,.18);},
    jab:()=>{tone(660,.07,"triangle",.22,0,990);},
    add:()=>{tone(420,.08,"sine",.35,0,950);tone(1400,.03,"square",.04,.05);},
    shake:()=>{for(let i=0;i<7;i++)noise(.05,.28,"bandpass",700+i*60,i*.09,null,3);},
    reveal:r=>{if(r==="magical"){[60,64,67,72,76,79,84,88,91].forEach((n,i)=>tone(NOTE(n),.4,"sine",.16,i*.06));[96,100,103].forEach((n,i)=>tone(NOTE(n),.25,"triangle",.06,.6+i*.09));setTimeout(()=>{if(ac())chord([NOTE(48),NOTE(55),NOTE(64),NOTE(71)],1.6,0,.15);},560);return;}
      const sets={none:[72,76],common:[72,76],uncommon:[72,76,79],rare:[72,76,79,84],epic:[72,76,79,84,88],legendary:[60,64,67,72,76,79,84]};
      const ns=sets[r]||sets.none;ns.forEach((n,i)=>tone(NOTE(n),.32,r==="legendary"?"square":"triangle",r==="legendary"?.09:.18,i*.07));
      if(r==="legendary"||r==="epic")setTimeout(()=>{if(ac())chord([NOTE(52),NOTE(59),NOTE(64)],1.1,0,.16);},ns.length*70);},
    kill:()=>{chord([NOTE(40),NOTE(47),NOTE(52)],1.4,0,.22);tone(55,.5,"sine",.8,0,30);noise(1.6,.16,"bandpass",900,.25,1300,.7);noise(1.2,.1,"bandpass",2200,.4,1600,.8);},
    level:()=>{[67,71,74,79,83].forEach((n,i)=>tone(NOTE(n),.16,"square",.07,i*.06));tone(NOTE(86),.5,"triangle",.16,.32);},
    ach:()=>{[76,79,83,88].forEach((n,i)=>tone(NOTE(n),.14,"square",.05,i*.065));tone(NOTE(91),.7,"sine",.2,.26);tone(NOTE(95),.6,"sine",.1,.32);tone(NOTE(103),.3,"sine",.04,.32);noise(.4,.04,"highpass",7000,.26);},
    coin:()=>{tone(988,.07,"square",.07,0);tone(1319,.18,"square",.07,.07);},
    // Party chat: three quick rising system blips, then a soft bell. Original, made for The Crawl.
    chat:()=>{tone(NOTE(84),.045,"square",.05,0);tone(NOTE(91),.045,"square",.05,.06);tone(NOTE(96),.05,"square",.045,.12);
      tone(NOTE(79),.42,"sine",.16,.17);tone(NOTE(91),.32,"sine",.06,.17);tone(NOTE(98),.18,"triangle",.025,.18);},
    hurt:()=>{chord([NOTE(33),NOTE(34)],.45,0,.18);tone(110,.35,"sawtooth",.08,0,60);},
    wail:()=>{tone(520,1.3,"sine",.11,0,360);tone(784,1.1,"triangle",.045,.12,540);noise(1.2,.03,"bandpass",900,0,400,4);},
    gong:()=>{tone(73,2.2,"sine",.6,0,68);tone(146,1.6,"sine",.18,0);noise(.6,.1,"lowpass",500);},
    tick:()=>{noise(.012,.06,"highpass",5000);},
    // UI: a soft click for buttons and tabs, a rounder pop for tapping gear, a metal clink for putting gear on
    click:g=>{g=g||1;noise(.018,.07*g,"bandpass",2400,0,null,2.5);tone(1800,.02,"sine",.025*g,0);},
    spell:id=>{const T=(n,d,ty,v,dl,g)=>tone(NOTE(n),d,ty,v,dl||0,g!=null?NOTE(g):undefined);
      switch(id){
        case "firebolt":noise(.45,.22,"bandpass",600,0,2600,2);tone(90,.5,"sine",.4,.62,40);noise(.35,.3,"lowpass",700,.62,null,1);break;
        case "chain":for(let i=0;i<6;i++)noise(.06,.22,"highpass",3200,.15+i*.07,null,1);tone(1800,.25,"sawtooth",.07,.15,300);tone(1400,.2,"sawtooth",.05,.45,250);break;
        case "charm":[76,79,83,88].forEach((n,i)=>T(n,.25,"sine",.14,i*.08));T(88,.4,"sine",.06,.5,95);break;
        case "hex":T(48,.9,"sawtooth",.08,0,41);T(49,.9,"sawtooth",.06,0,42);noise(.6,.08,"lowpass",400,.2,null,1);break;
        case "mend":chord([NOTE(60),NOTE(64),NOTE(67)],.9,0,.12);[84,88,91].forEach((n,i)=>T(n,.25,"triangle",.07,.3+i*.1));break;
        case "ward":T(72,1,"triangle",.16);T(79,1,"sine",.1,.05);T(84,.8,"sine",.08,.1);T(91,.5,"sine",.05,.6);break;
        case "regrowth":[60,62,64,67,69,72].forEach((n,i)=>T(n,.3,"triangle",.13,i*.09));break;
        case "clair":[79,83,86,91].forEach((n,i)=>T(n,.4,"sine",.1,i*.1,n+5));noise(.8,.03,"highpass",6000,.1,null,1);break;
        case "blink":tone(300,.25,"sine",.18,0,1800);tone(1800,.25,"sine",.14,.35,300);break;
        case "haste":for(let i=0;i<3;i++)noise(.18,.22,"bandpass",1200,i*.12,4000,3);T(84,.15,"square",.04,.4);break;
        case "warp":tone(800,.7,"sine",.1,0,200);for(let i=0;i<6;i++)tone(i%2?1600:2000,.03,"square",.05,.1+i*.13);break;
        case "chant":T(45,.6,"sawtooth",.12);T(52,.6,"sawtooth",.09);T(57,.7,"sawtooth",.12,.35);T(64,.7,"sawtooth",.08,.35);break;
        case "massmend":chord([NOTE(60),NOTE(64),NOTE(67),NOTE(72)],1.1,0,.11);[72,76,79,84].forEach((n,i)=>T(n,.3,"sine",.08,.25+i*.1));break;
        case "beacon":T(60,.9,"sine",.14,0,84);T(84,.8,"triangle",.1,.45);T(91,.6,"sine",.06,.55);break;
        default:[64,71,76,83].forEach((n,i)=>T(n,.22,"sine",.12,i*.05,n+12));}},
    cast:()=>{[64,71,76,83].forEach((n,i)=>tone(NOTE(n),.22,"sine",.12,i*.05,NOTE(n+12)));noise(.35,.05,"highpass",4500,.12,null,2);},
    pop:g=>{g=g||1;tone(520,.06,"sine",.18*g,0,880);noise(.02,.05*g,"bandpass",3000,0,null,3);},
    equip:()=>{tone(2093,.22,"triangle",.07,0);tone(3136,.16,"sine",.05,.012);tone(4699,.08,"sine",.025,.02);noise(.03,.12,"highpass",6000);tone(1568,.18,"triangle",.05,.07);tone(2637,.12,"sine",.03,.08);},
  };
  /* Background music: two short loops built from the same oscillators, scheduled a little ahead of time.
     "recap" is an upbeat chiptune for episode replays; "talk" is a late-night lounge groove for the talk show. */
  const SONGS={
    recap:{bpm:132,bars:[[57,64,69,72],[53,60,65,69],[48,55,60,64],[55,62,67,71]],
      step(i,t,sp){const bar=this.bars[Math.floor(i/16)%4],s16=i%16;
        if(s16%2===0)mt(NOTE(bar[0]-12),sp*1.7,"square",.038,t);
        mt(NOTE(bar[[0,1,2,3,2,1,0,1][Math.floor(s16/2)%8]]+12),sp*.8,"triangle",.028,t);
        if(s16%4===2)mn(.03,.05,"highpass",7000,t);
        if(s16===4||s16===12)mn(.09,.09,"bandpass",1800,t);
        if(s16===0||s16===8||s16===10)mt(70,.12,"sine",.17,t,40);}},
    talk:{bpm:92,bars:[[53,57,60,64],[52,55,59,62],[50,53,57,60],[55,59,62,65]],
      walk:[[41,45,48,47],[40,43,47,45],[38,41,45,43],[43,47,50,49]],
      step(i,t,sp){const b=Math.floor(i/16)%4,bar=this.bars[b],s16=i%16;
        if(s16===0||s16===10)bar.forEach((n,k)=>mt(NOTE(n),sp*(s16?5:9),"sine",.05,t+k*.012));
        if(s16%4===0)mt(NOTE(this.walk[b][s16/4]),sp*3.4,"triangle",.13,t);
        if(s16%4===2)mn(.07,.035,"bandpass",5200,t,null,.8);
        if(s16===12&&b%2)mt(NOTE(bar[3]+12),sp*2,"sine",.035,t);}}
  };
  let mus=null;
  function mt(f,dur,type,peak,t,slide){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(mus.bus);o.start(t);o.stop(t+dur+.05);}
  function mn(dur,peak,ftype,freq,t,_,q){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noiseBuf;f.type=ftype;f.frequency.value=freq;if(q)f.Q.value=q;
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.004);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);n.connect(f);f.connect(g);g.connect(mus.bus);n.start(t);n.stop(t+dur+.05);}
  /* Recorded loops (hosted site): decoded once, looped sample-accurately through the music bus. Synth version is the fallback. */
  const LOOPS={recap:{file:"sfx/recap-music.mp3",gain:.4}},loopBuf={};
  function loopLoad(name){const L=LOOPS[name];if(!L||!window.CRAWL_FB||typeof fetch!=="function")return null;
    if(!loopBuf[name])loopBuf[name]=fetch(L.file).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>new Promise((res,rej)=>ctx.decodeAudioData(a,res,rej))).catch(()=>null);
    return loopBuf[name];}
  function music(name){
    if(mus&&mus.name===name)return;
    if(mus){const m=mus;mus=null;clearInterval(m.timer);try{m.bus.gain.setTargetAtTime(0.0001,ctx.currentTime,.25);setTimeout(()=>{try{if(m.src)m.src.stop();m.bus.disconnect();}catch(e){}},1500);}catch(e){}}
    if(!name||!SONGS[name]||prefs.music===false||!ac())return;
    if(LOOPS[name]&&window.CRAWL_FB){
      const bus=ctx.createGain();bus.gain.setValueAtTime(0.0001,ctx.currentTime);bus.connect(master);
      const me={name,bus,timer:null,src:null};mus=me;
      loopLoad(name).then(buf=>{if(mus!==me)return;
        if(!buf){mus=null;try{bus.disconnect();}catch(e){}LOOPS[name]=null;music(name);return;} // couldn't load: synth version
        const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(bus);src.start();me.src=src;
        bus.gain.setTargetAtTime(LOOPS[name].gain,ctx.currentTime,.3);});
      return;}
    const song=SONGS[name],sp=60/song.bpm/4,bus=ctx.createGain();bus.gain.setValueAtTime(0.0001,ctx.currentTime);bus.gain.setTargetAtTime(1,ctx.currentTime,.4);bus.connect(master);
    mus={name,bus,i:0,next:ctx.currentTime+.08,timer:null};const me=mus;
    me.timer=setInterval(()=>{if(mus!==me)return;while(me.next<ctx.currentTime+.35){try{song.step(me.i,me.next,sp);}catch(e){}me.i++;me.next+=sp;}},90);
  }
  let last=0;
  return {
    play(n,arg){const c=ac();if(!c||!S[n])return;if(n!=="click"&&n!=="pop")last=Date.now();try{S[n](arg);}catch(e){}},
    music,
    get lastAt(){return last;},
    get song(){return mus&&mus.name||null;},
    unlock(){ac();},
    test(){const c=ac(true);if(c){try{S.kill();}catch(e){}}},
    get ready(){return !!ctx&&ctx.state==="running";}
  };
})();
document.addEventListener("pointerdown",()=>SFX.unlock(),{once:true});
document.addEventListener("keydown",()=>SFX.unlock(),{once:true});
// A quiet clock ticks on the last day of a floor, while the page is visible.
liveEvery(()=>{try{if(SFX.ready&&playerExists&&player.boss&&finalDay(player.boss))SFX.play("tick");}catch(e){}},1000);
const SHOW_MODES=[["quiet","One beat","The quest card turns over to show what it earned, with Undo right on it. Nothing else pops up: news goes on the card and trophies wait for tomorrow's recap. A boss kill still gets its victory card."],["big","Big moments only","The full show (glide up to the fight, crawler cam, quest report) when you level up, take down a boss or a rival, get a loot box or find a lair. Everything else gets a slim summary that tucks itself away."],
  ["full","Every quest","The full show after every quest."],["quick","Quick","Never the full show: just the slash and a slim summary, so you can tick off a list fast. Newcomers appear without an entrance."]];
const FX_MODES=[["auto","Automatic","Candlelight and paper grain, switched to Lite by itself if this device struggles to keep up."],["full","Full","Always show the candlelight and grain."],["lite","Lite","No candlelight or grain. Smoother on older phones and easier on the battery."]];
const MODES=[["dark","Candlelit (dark)","The card table by candlelight. The default."],["light","Parchment (light)","Ink on old paper, for bright rooms and daytime."]];
function renderModeCtl(){const el=$("modeCtl");if(!el)return;const cur=prefs.mode||"dark";
  el.innerHTML=MODES.map(([k,n,d])=>`<label class="sndrow showrow"><input type="radio" name="uiMode" value="${k}"${k===cur?" checked":""}><span><b>${n}</b><span class="muted">${d}</span></span></label>`).join("");
  el.querySelectorAll("input").forEach(i=>i.onchange=()=>{prefs.mode=i.value==="light"?"light":undefined;savePrefs();modeApply();
    document.documentElement.dataset.theme="~";renderTheme();});}
function renderFxCtl(){const el=$("fxCtl");if(!el)return;const cur=prefs.fx||"auto";
  el.innerHTML=FX_MODES.map(([k,n,d])=>`<label class="sndrow showrow"><input type="radio" name="fxMode" value="${k}"${k===cur?" checked":""}><span><b>${n}</b><span class="muted">${d}${k==="auto"&&prefs.fxAuto?` (this device: ${prefs.fxAuto==="lite"?"Lite":"Full"})`:""}</span></span></label>`).join("");
  el.querySelectorAll("input").forEach(i=>i.onchange=()=>{prefs.fx=i.value;savePrefs();fxApply();});}
function renderShowCtl(){
  const el=$("showCtl");if(!el)return;const cur=showMode();
  el.innerHTML=SHOW_MODES.map(([k,n,d])=>`<label class="sndrow showrow"><input type="radio" name="showMode" value="${k}"${k===cur?" checked":""}><span><b>${n}</b><span class="muted">${d}</span></span></label>`).join("")
    +`<div class="muted" style="font-size:14px">Tap anywhere while the show is playing to skip to the report.</div>`;
  el.querySelectorAll("input").forEach(i=>i.onchange=()=>{prefs.showMode=i.value;savePrefs();});
}
function renderAiCtl(){
  const el=$("aiCtl");if(!el)return;
  if(!el.dataset.wired){el.dataset.wired="1";
    el.innerHTML=`<div class="muted" style="font-size:14px">Typing a quest fills in its stat, time, due date and repeat from what you write ("call mom tomorrow 15m"). The sorter learns from you: fix a quest's stat or time, or enter how long a quest really took, and it remembers those words. All of this is free and works offline.</div>
      <label class="sndrow"><input type="checkbox" id="aiOn"> Claude upgrade (optional)</label>
      <div class="muted" style="font-size:14px">With a Claude account, Claude double-checks quests the sorter isn't sure about and writes fresh quest ideas once a day from your history. It uses a small amount of your own Claude usage, so it's off by default.</div>`;
    $("aiOn").onchange=e=>{prefs.ai=e.target.checked;savePrefs();};
    el.insertAdjacentHTML("beforeend",`<label class="sndrow"><input type="checkbox" id="ideasOn"> Show quest ideas under the quest bar</label>
      <div class="muted" style="font-size:14px">Tap an idea to put it in the bar, then tap Add. Ideas come from a built-in bank of a couple hundred quests that leans toward your weakest stats, the time of day and the floor theme, plus things you finished a while ago. With the Claude upgrade on, Claude adds a fresh set based on your history once a day.</div>`);
    $("ideasOn").onchange=e=>{prefs.ideas=e.target.checked;savePrefs();renderIdeas();};}
  $("aiOn").checked=prefs.ai===true;$("ideasOn").checked=prefs.ideas!==false;
  if(!window.claude){const r=$("aiOn").closest("label");if(r){r.hidden=true;if(r.nextElementSibling)r.nextElementSibling.hidden=true;}}
}
/* Party chat sound: the built-in chime, or a sound file the player picks. A picked file is stored only in this
   browser (never uploaded or published), so each device that should use it needs it chosen once. */
const CHAT_SND_KEY="crawl.chatsnd";
const chatSnd=()=>{try{return localStorage.getItem(CHAT_SND_KEY);}catch(e){return null;}};
function playChatSound(){
  if(prefs.sound===false)return;const d=chatSnd();
  if(!d){if(!clip("chat-chime",.9))SFX.play("chat");return;} // the default chime; a sound you picked in Settings still wins
  try{const a=new Audio(d);a.volume=Math.max(0,Math.min(1,prefs.vol==null?.6:+prefs.vol));const p=a.play();if(p&&p.catch)p.catch(()=>SFX.play("chat"));}catch(e){SFX.play("chat");}
}
function pickChatSound(file){
  if(!file)return;
  if(!/^audio\//.test(file.type||"")&&!/\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name||"")){toast("That isn't an audio file. Pick an mp3, m4a, wav or ogg.","bad");return;}
  if(file.size>400*1024){toast("That sound file is too big. Keep it under 400 KB; a short clip is plenty.","bad");return;}
  const fr=new FileReader();
  fr.onload=()=>{try{localStorage.setItem(CHAT_SND_KEY,fr.result);prefs.chatSndName=String(file.name||"Custom sound").slice(0,60);savePrefs();renderChatSndCtl();playChatSound();
      toast("Chat sound set on this device.");}catch(e){toast("This browser couldn't store that sound. Try a shorter clip.","bad");}};
  fr.onerror=()=>toast("Couldn't read that file. Try choosing it again.","bad");
  fr.readAsDataURL(file);
}
function renderChatSndCtl(){
  const el=$("chatSndCtl");if(!el)return;const custom=!!chatSnd();
  el.innerHTML=`<div class="label" style="margin-top:6px">Party chat sound</div>
    <div class="sndrow" style="flex-wrap:wrap;gap:6px">${custom?`<span>🎵 <b>${esc(prefs.chatSndName||"Custom sound")}</b></span>`:`<span>Built-in chime</span>`}
      <button class="btn ghost sm" type="button" id="chatSndPlay">Play</button>
      <button class="btn ghost sm" type="button" id="chatSndPick">${custom?"Change":"Use my own sound…"}</button>
      ${custom?`<button class="btn ghost sm" type="button" id="chatSndReset">Back to the chime</button>`:""}</div>
    <input type="file" id="chatSndFile" accept="audio/*,.mp3,.m4a,.wav,.ogg" hidden>
    <div class="muted" style="font-size:14px">A sound you pick stays on this device only. It isn't uploaded or shared, so choose it again on each phone or computer you use.</div>`;
  $("chatSndPlay").onclick=()=>{const s0=prefs.sound;prefs.sound=true;playChatSound();prefs.sound=s0;};
  $("chatSndPick").onclick=()=>$("chatSndFile").click();
  $("chatSndFile").onchange=e=>{const f=e.target.files&&e.target.files[0];pickChatSound(f);e.target.value="";};
  const rs=$("chatSndReset");if(rs)rs.onclick=()=>{try{localStorage.removeItem(CHAT_SND_KEY);}catch(e){}delete prefs.chatSndName;savePrefs();renderChatSndCtl();};
}
function renderSound(){
  const b=$("sndBtn");if(b){const on=prefs.sound!==false;b.innerHTML=ic(on?"sound":"mute");b.setAttribute("aria-label",on?"Sound on. Turn off":"Sound off. Turn on");b.title=on?"Sound on":"Sound off";}
  const el=$("soundCtl");if(!el)return;
  if(!el.dataset.wired){
    el.dataset.wired="1";
    el.innerHTML=`<label class="sndrow"><input type="checkbox" id="sndOn"> Sound effects</label>
      <label class="sndrow">Volume <input type="range" id="sndVol" min="0" max="1" step="0.05"></label>
      <button class="btn ghost sm" type="button" id="sndTest">Play the boss-kill sound</button>
      <div class="muted" style="font-size:14px">Saved on this device. Sounds stay silent until you tap something, and a quiet clock ticks on a floor's last day.</div>
      <label class="sndrow"><input type="checkbox" id="musOn"> Music during episode replays and the talk show</label>
      ${tts.ok?`<label class="sndrow"><input type="checkbox" id="ttsOn"> Voices: read breaking news and talk show hosts aloud</label><div class="muted" style="font-size:14px">Uses your device's built-in voice, so it sounds different on each phone or computer. Also on the 🎙 button in the news ticker.</div>`:""}
      <div id="chatSndCtl"></div>`;
    renderChatSndCtl();
    $("sndOn").onchange=e=>{prefs.sound=e.target.checked;savePrefs();renderSound();if(prefs.sound)SFX.play("coin");};
    $("sndVol").oninput=e=>{prefs.vol=+e.target.value;savePrefs();};
    $("sndVol").onchange=()=>SFX.play("coin");
    $("sndTest").onclick=()=>{if(!clip("boss-kill",.8))SFX.test();};
    $("musOn").onchange=e=>{prefs.music=e.target.checked;savePrefs();};
    if($("ttsOn"))$("ttsOn").onchange=e=>{prefs.tts=e.target.checked;savePrefs();renderTtsBtn();if(prefs.tts)announce(VO_LIVE,true);};
  }
  $("musOn").checked=prefs.music!==false;if($("ttsOn"))$("ttsOn").checked=prefs.tts===true;renderTtsBtn();
  $("sndOn").checked=prefs.sound!==false;$("sndVol").value=prefs.vol==null?.6:prefs.vol;
}

/* ---------- Attack animations ----------
   Finishing a quest attacks its card with whatever weapon you're wearing: blades and axes cut the
   card in half, clubs and fists crumple it. A comic sound effect bursts at the point of impact and
   the damage number flies to the boss's health bar. Checking a step lands a smaller jab.
   Everything is decorative: the quest is already resolved underneath. Reduced motion skips it. */
const calmMotion=()=>typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function weaponStyle(){
  const id=wearing(player).weapon,it=id&&ITEMS.find(i=>i.id===id),n=it?it.n.toLowerCase():"";
  if(!it)return {kind:"punch",word:"POW!",id:null};
  if(/axe|halberd|cleaver/.test(n))return {kind:"chop",word:"CHOP!",id};
  if(/plunger|keyboard/.test(n))return {kind:"smash",word:/plunger/.test(n)?"SHLUCK!":"CLACK!",id};
  if(/leg|club|hammer|mace|spine|spatula|broom|stick|star|flail/.test(n))return {kind:"smash",word:/spine/.test(n)?"KRAK!":/spatula|broom/.test(n)?"WHAP!":"WHAM!",id};
  return {kind:"slash",word:"SLASH!",id};
}
const FIST_SVG=`<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#111" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M8 46 L36 40 L36 70 L8 66 Z" fill="#e8283c"/><rect x="34" y="30" width="50" height="44" rx="12" fill="#fff"/>
  <path d="M46 31 L46 50 M58 31 L58 50 M70 31 L70 50" fill="none"/><path d="M34 52 Q52 46 62 58 Q58 70 40 70" fill="#fff"/></g></svg>`;
function weaponArt(id){return id?lootIconSVG(id).replace(/<rect width="100" height="100"[^>]*\/>/g,""):FIST_SVG;}
function burstSVG(word,fill,size){
  const pts=[];for(let i=0;i<22;i++){const a=i/22*Math.PI*2,r=i%2?32:48;pts.push(`${(70+r*1.35*Math.cos(a)).toFixed(1)},${(50+r*Math.sin(a)).toFixed(1)}`);}
  return `<svg viewBox="0 -4 140 108" aria-hidden="true"><polygon points="${pts.join(" ")}" fill="${fill}" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
    <text x="70" y="${size||62}" text-anchor="middle" font-family="Bangers, Impact, 'Arial Black', sans-serif" font-size="${word.length>5?26:31}" fill="#111" letter-spacing="1">${word}</text></svg>`;
}
function ghostOf(card,cls,r){
  const g=card.cloneNode(true);g.classList.add("ghostcard",cls);
  [g,...g.querySelectorAll("*")].forEach(e=>{[...e.attributes].forEach(a=>{if(a.name==="id"||a.name.startsWith("data-"))e.removeAttribute(a.name);});});
  g.setAttribute("aria-hidden","true");g.style.width=r.width+"px";g.style.height=r.height+"px";return g;
}
function flyDamage(r,n,big){
  if(!(n>0))return;
  const d=document.createElement("div");d.className="dmgnum"+(big?" big":"");d.textContent="−"+n;
  const sx=r.left+r.width*.62,sy=r.top+r.height/2;d.style.left=sx+"px";d.style.top=sy+"px";
  document.body.appendChild(d);
  const bar=document.querySelector("#bossPanel .bar.boss"),vh=window.innerHeight||800;
  const br=bar&&bar.getBoundingClientRect();const onScreen=br&&br.bottom>0&&br.top<vh&&br.width>0;
  const dx=onScreen?br.left+br.width*.7-sx:0,dy=onScreen?br.top+br.height/2-sy:-90;
  if(d.animate){
    d.animate([{transform:"translate(-50%,-50%) scale(.5)",opacity:0},{transform:"translate(-50%,-50%) scale(1.3)",opacity:1,offset:.18},
      {transform:"translate(-50%,-50%) scale(1)",opacity:1,offset:.35},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.7)`,opacity:1,offset:.9},
      {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.5)`,opacity:0}],{duration:1150,easing:"cubic-bezier(.45,0,.25,1)",fill:"forwards"});
  }
  setTimeout(()=>d.remove(),1200);
}
/* Blades and axes slice the card: the recorded slice, timed so its whoosh rides the white streak (which starts at 170ms). */
function hitSound(kind,delay){if(kind==="slash"||kind==="chop"){setTimeout(()=>{if(!clip("quest-slice",.9))SFX.play(kind);},delay||0);}else SFX.play(kind);}
function attackFx(card,o){
  if(!card)return;
  if(calmMotion()){if(o.big)SFX.play("big");else hitSound(weaponStyle().kind);return;}
  const r=card.getBoundingClientRect(),vh=window.innerHeight||800;if(r.bottom<0||r.top>vh)return;
  const w=weaponStyle(),split=w.kind==="slash"||w.kind==="chop";
  if(typeof matchMedia==="function")ui.atkAt=Date.now();
  document.querySelectorAll(".atk-layer").forEach(n=>n.remove());
  const layer=document.createElement("div");layer.className="atk-layer "+w.kind+(o.big?" big":"");
  Object.assign(layer.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});
  if(split){layer.appendChild(ghostOf(card,"half1",r));layer.appendChild(ghostOf(card,"half2",r));}
  else layer.appendChild(ghostOf(card,"crumple",r));
  layer.insertAdjacentHTML("beforeend",`<div class="atk-weapon">${weaponArt(w.id)}</div>${split?`<div class="atk-streak"></div>`:`<div class="atk-ring"></div>`}
    <div class="atk-burst">${burstSVG(w.word,o.big?"#e8283c":"#ffd02e")}</div>`);
  document.body.appendChild(layer);
  if(o.big){SFX.play("big");hitSound(w.kind,split?120:40);}else hitSound(w.kind,split?120:0);
  if(o.big){const m=document.querySelector(".wrap>.col.main");if(m){m.classList.remove("quake");void m.offsetWidth;m.classList.add("quake");}}
  // o.dmg can be a function: completeQuest runs right after this, so by the time the number flies the real hit
  // (gear, class, theme, pet and all) is known.
  setTimeout(()=>{const d=typeof o.dmg==="function"?o.dmg():o.dmg;if(d>0)flyDamage(r,d,o.big);},180);
  setTimeout(()=>layer.remove(),1150);
}
function stepFx(el,n){
  SFX.play("jab");
  if(!el||calmMotion())return;
  const r=el.getBoundingClientRect();
  const b=document.createElement("div");b.className="jab";b.style.left=(r.left+r.width/2)+"px";b.style.top=(r.top+r.height/2)+"px";
  b.innerHTML=burstSVG(["HIT!","BAM!","WHACK!","JAB!"][Math.floor(Math.random()*4)],"#3cc5f5");
  document.body.appendChild(b);setTimeout(()=>b.remove(),700);
  flyDamage({left:r.left,top:r.top,width:r.width+120,height:r.height},n,false);
}

/* ---------- Tabs ----------
   Five sections. On phones one shows at a time with a bottom tab bar; on desktop the quest board
   stays on the right and the other four share the left column. Badges flag what needs attention. */
const TABS=[["quests","Quests","swords"],["hero","Hero","person"],["loot","Inventory","chest"],["show","Show","eye"],["safe","Safe room","door"]].concat(window.CRAWL_FB?[["party","Party","users"]]:[]);
if(!ui.tab)ui.tab="quests";
function applyTab(){
  const t=ui.tab||"quests",side=t==="quests"?(prefs.sideTab||"hero"):t;
  document.body.dataset.tab=t;
  document.querySelectorAll(".tabpane").forEach(p=>p.classList.toggle("on",p.dataset.pane===side));
  document.querySelectorAll("#tabbar [data-tab]").forEach(b=>{const on=b.dataset.tab===t||(t==="quests"&&b.dataset.tab===side&&b.dataset.tab!=="quests");
    b.classList.toggle("on",b.dataset.tab===t);b.classList.toggle("side-on",on);b.setAttribute("aria-selected",b.dataset.tab===t?"true":"false");});
  paneFlush();
}
function setTab(t,o){
  if(!TABS.some(x=>x[0]===t))return;
  if(ui.tab==="party"&&t!=="party")ui.feedPrev=null;
  ui.tab=t;if(t!=="quests"){prefs.sideTab=t;savePrefs();}
  if(t==="party")partySeen();
  if(t==="safe"){const x=safeToday();if(x&&!x.left){x.left=true;persist();}}
  applyTab();renderTabs();
  try{renderBoss();}catch(e){} // the boss window swaps between your floor boss and the party raid boss with the tab
  if(!(o&&o.keep)&&window.matchMedia&&matchMedia("(max-width:860px)").matches){try{window.scrollTo(0,0);}catch(e){}}
}
function tabBadges(){
  const B={quests:"",hero:"",loot:"",show:"",safe:"",party:""};
  if(!playerExists)return B;
  const td=today(),od=tasks.filter(t=>isLate(t,td)&&!isResting(t)).length;
  if(od)B.quests=String(od);
  if((rcUnlocked()&&!rcDone())||!Object.keys(player.pets||{}).length||petSulking()||!player.look)B.hero="!";
  const nb=(player.boxes||[]).length+(player.eggs||[]).length;
  const ne=(player.episodes||[]).filter(e=>!e.watched).length;if(ne)B.show=String(ne);else if(player.show&&player.show.invite)B.show="!";
  const x=safeToday(),no=(player.offers||[]).length;if(no+nb)B.safe=String(no+nb);else if(x&&!x.left)B.safe="•";
  try{const pu=partyUnseen();if(pu)B.party=String(pu);
    const f=feedUnseen(),c=chatUnseen();B.partyTip=[f?`${f} new crew update${f===1?"":"s"} (Crew)`:"",c?`${c} new chat message${c===1?"":"s"}`:""].filter(Boolean).join(", ");}catch(e){}
  try{if(huntedMates().some(([u,c])=>!(player.helping&&player.helping.to===u&&player.helping.rid===c.rvl.id)))B.party="!";}catch(e){}
  return B;
}
function renderTabs(){
  const el=$("tabbar");if(!el)return;
  const B=tabBadges();
  if(!el.children.length){
    el.innerHTML=TABS.map(([k,n,g])=>`<button type="button" role="tab" data-tab="${k}" class="tab-${k}"><span class="ti" aria-hidden="true">${ic(g)}</span><span class="tn">${n}</span><span class="tb" aria-hidden="true"></span></button>`).join("");
    el.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
  }
  el.querySelectorAll("[data-tab]").forEach(b=>{const v=B[b.dataset.tab]||"",tb=b.querySelector(".tb");
    tb.textContent=v;tb.className="tb"+(v?" show":"")+(b.dataset.tab==="quests"||b.dataset.tab==="party"&&v==="!"?" bad":"");
    const tip=b.dataset.tab==="party"?(v==="!"?"A crewmate is being hunted by a rival crawler"+(B.partyTip?"; "+B.partyTip:""):B.partyTip||""):"";
    if(tip)b.title=tip;else b.removeAttribute("title");
    b.setAttribute("aria-label",b.querySelector(".tn").textContent+(tip?` (${tip})`:v?` (${v==="•"||v==="!"?"needs attention":v})`:""));});
  applyTab();
}
/* ---------- Changelog ----------
   Every update to the live site gets a version: major.minor.patch. Big feature drops bump the major,
   new features bump the minor, fixes and balance tweaks bump the patch. Newest first. Add an entry
   with every deploy that players would notice. */
const CHANGELOG=[
  {v:"3.31.0",d:"2026-12-14",t:"The planner's table",items:["Smarter repeats: every few weeks on chosen days, a weekday of the month (\"2nd Tuesday\", \"last Friday\") or a date each month. Any quest can be snoozed from its ⋯ menu: tomorrow, Saturday, next Monday or a date you pick.",
    "A weekly review: on Sunday evening and Monday the board offers a short card with stale quests (overdue 3+ days, or undated for two weeks). Push each to next week, snooze it or drop it. Also on the Show tab any time.",
    "Your weeks: charts on the Show tab of the last four weeks: quests finished each day, the hours you get things done and your strongest days, each with a table view.",
    "Google Calendar: connect it in Settings → Account and dated quests show up in their own \"The Crawl\" calendar, kept up to date as you change them.",
    "Crafting: wear workbench pieces for the Maker's set (+5% XP at 3, +5% boss damage at 5). A rotating weekly pattern with 8 pieces you can only make in its week. Send crafting materials to a crewmate from their card.",
    "Parchment: a light look for daytime in Settings → Look. Candlelit dark stays the default.",
    "Pets are engraved and toned to match the hero and the bosses. The app is a smaller download and opens faster."]},
  {v:"3.30.0",d:"2026-12-14",t:"A cleaner table",items:["One set of drawn icons everywhere instead of emoji, so the app looks the same on every phone and stays in ink and gold.",
    "On phones, one dock at the bottom: your belt sits on top of the tabs. The news ticker only drops down from the top when there's a new headline. The top bar is just the bell, sound and the gear (trophies to read are inside the bell).",
    "Quest cards are simpler: the title, one line of details (\"Elite · 45 min · INT · due today\") and the XP in gold. Overdue quests keep their red tag.",
    "Easier reading: fewer text sizes, small print made bigger, and dim grey text brightened.",
    "The Hero tab folds your attributes away; Settings has sections (Quests, Look & sound, Alerts, Account, Help) and a search box.",
    "The show, at the table: an \"On air\" candle instead of a red LIVE badge, tally marks for your audience, and a gold ribbon on the ticker.",
    "On a wide screen the app is a card table: your character on the left, quests in the middle, the boss and the floor map on the right.",
    "Art: your character is toned like a hand-coloured print to match its card, every gear icon is framed at the same size, rarity shows as a card frame with corner pips, and a few recoloured items (like the Tinker's helm) finally show their colours.",
    "Settings → Table effects: candlelight and paper grain switch to Lite by themselves on phones that struggle, or pick Full or Lite yourself."]},
  {v:"3.29.0",d:"2026-12-14",t:"The art of the table",items:["Loot boxes are now a card draw. Each tier is its own vessel (a wax-sealed pack, a silver deck box, a gilded reliquary, a black lacquer case, a box of stars). The seal cracks, a card rises face down with its rarity glowing at the edge (Epic and up shimmer like foil), then turns over. Duplicates come out scorched, and extras like eggs or a hidden Celestial Box appear on the reveal instead of a popup.",
    "Engraved art: gear icons are ink on parchment with cross-hatched shading, tinted by rarity; mobs are hatched like etchings; potions, the pet den, empty gear slots and confetti moved to the table's palette.",
    "27 new pieces of gear to find, across every slot.",
    "Patterns: 18 workbench-only pieces, from Common to three Uniques, on a new first tab at the Workbench. They never drop from boxes, bosses or the shop, each is a notch better than drops of its rarity, and making one gives exactly that piece. Three new achievements go with them.",
    "Your character is a tarot card: your level as a Roman numeral and the card named for you (\"The Orc Bard\", or your title before Floor 3). The card turns when you level up. The Party tab lays your crew out as a spread.",
    "Your weekly reading: Show tab → Draw my reading makes a picture of your week as three cards (last week, this week, what's ahead) to save or send to your party.",
    "Small touches: a slow candlelight over the table, a faint paper grain, a compass on the floor map, and new sounds (a shuffle, a cracking seal, a card turning over, a page for the recap, a low bell under a boss kill)."]},
  {v:"3.28.0",d:"2026-12-14",t:"The tarot table",items:["A new look for the whole app: a candlelit card table in ink black, bone, gold leaf and blood red, with carved capitals for headings and a book typeface for reading. Each floor's theme now tints the table instead of replacing it.",
    "One beat after a quest (the new default): the quest's own card turns over where it sits and shows what it earned (damage, XP, gold, a level-up) with Undo right on it. No report, no undo bar, no pile of popups. Anything else the quest set off (map rooms, mobs, rivals, a lair found) is a line on that card; tap \"more\" to read them all. A boss kill still gets its victory card.",
    "Trophies no longer interrupt. They wait for \"Previously on The Crawl\", a card at the top of your quest board the first time you open the app on a new day, with yesterday's quests, damage, gold and the trophies you earned. You can still read them any time from 🏆.",
    "Liked the old show? Settings → After a quest still has Big moments only, Every quest and Quick."]},
  {v:"3.27.0",d:"2026-12-14",t:"Faster, steadier, safer",items:["Taps are quicker: panels that haven't changed aren't redrawn any more, so finishing a quest or switching tabs does a fraction of the work it used to.",
    "Easier on your battery: the little breathing and swaying animations rest when they're off-screen or after 45 seconds without a touch, and background timers sleep while the app is closed.",
    "The app opens from the copy on your phone straight away (even with no signal) and updates in the background; the update pop-up's Refresh fetches the new version.",
    "Your party card now updates from any tab, so your crew sees your progress without you opening the Party tab.",
    "Phone reminders use far less of the free database allowance, and a reminder that fails to send is tried again instead of being skipped.",
    "Saves are better protected when you use two devices, and signing out waits for your last changes to reach your account.",
    "Small buttons (✓, ⋯, the header buttons, folds) are easier to hit; Escape closes only the top pop-up; keyboard focus stays inside an open pop-up and comes back when it closes."]},
  {v:"3.26.1",d:"2026-12-13",t:"Shop stays in the bag",items:["Gear you buy in the shop goes into your Inventory instead of being put on straight away. Tap Wear it on the purchase popup if you do want it on. Bonuses still count from your best item in each slot whatever you wear; rings only work while worn."]},
  {v:"3.26.0",d:"2026-11-27",t:"Tutorial",items:["New crawlers get a short guided tour the first time they open the app: it waits while they add and finish a real quest, then points out the boss, the Floor map, their crawler, their pet, the Safe room, the show and their party. Friends arriving from an invite link are walked through joining the party first.",
    "Replay it any time: Settings → Field guide → ▶ Replay the tour. Existing crawlers don't get it automatically.",
    "The Field guide grows from 13 to 36 cards: overdue damage, accuracy, streaks, stats, gear, the belt, lairs, floor themes, rankings, episodes, routines, steps, achievements, race and class, quarters, crafting, knockouts, grind time, the 3 a.m. day and voice. New crawlers get each one the first time it matters; veterans can read them all in the Field guide.",
    "Help's raid rules now describe the self-tuning raid boss, and the empty Floor 1 card no longer promises exactly six bosses."]},
  {v:"3.25.0",d:"2026-11-01",t:"Faster in, faster done",items:["Long-press The Crawl's icon on your home screen for two shortcuts: New quest (opens straight to the quest box) and What's due (today's board). Reinstall the app if they don't show up.",
    "Share text or a link from any app to The Crawl: it opens with that text in the quest box, ready to tidy up and add.",
    "Finish quests by voice: tap 🎤 and say \"done with the dishes\", \"I called the dentist\" or \"mark taxes done\". A clear match finishes like tapping ✓ (same undo bar); if two quests could match, it asks which. \"Finish X\" still adds a new quest.",
    "The number that flies off a finished quest card is now the real hit, gear, class, theme and pet bonuses included, so it matches the boss.",
    "Big moments only (the default) is quieter: the full show plays for level-ups, boss and lair kills, beaten rivals, new loot boxes and finding a lair. Mobs, ambushes and entrances get the slim card.",
    "Raid bosses tune themselves from the week of Nov 2: fell early last week, this week's is tougher; fell late or survived, it's easier, aiming for a Saturday kill (at most 20% either way). The raid close-up says what changed and why."]},
  {v:"3.24.0",d:"2026-11-01",t:"Voice",items:["A 🎤 button next to Add. Tap it and say a quest the way you'd type it (\"call mom tomorrow 15 minutes\", \"water the plants every day\") and it's added straight away, with Undo if it misheard. Lead-ins like \"add\" or \"remind me to\" are dropped.",
    "Or ask about your board: \"what's due today?\", \"what's next?\", \"anything overdue?\", \"what habits are left?\" The announcer reads the answer out loud (unless sound is off) and shows the list on a sheet.",
    "Works in Chrome on Android (and other browsers with speech recognition). The first time, allow the microphone. The button doesn't appear where voice isn't supported."]},
  {v:"3.23.0",d:"2026-10-23",t:"Quiet start",items:["Opening the app no longer buries the screen in popups. For the first few seconds after you open it, or come back after 20+ minutes away, news, offers and achievements wait in one small 📬 pill at the top. The quest box stays clear so you can add something right away.",
    "Tap the pill to read everything on one sheet (buttons like Go and See offer still work there), or tap ✕ to put it all away. Everything stays in 🔔 history, and achievements you put away go to 🏆 to read later.",
    "Popups also wait while you're typing a new quest, so nothing covers the box mid-sentence."]},
  {v:"3.22.0",d:"2026-10-23",t:"The day ends at 3 a.m.",items:["Your day now ends at 3 a.m. instead of midnight. Anything you finish before 3 counts for the day before, so a 1 a.m. quest still makes today's due date, keeps your streak and checks off today's routines and habits.",
    "Everything else moves with it: overdue damage, sheltering, the kitchen buff, daily bounties and the stairwell all switch over at 3 a.m. (floors now change Monday at 3 a.m.).",
    "Habits used to roll over at 4 a.m. They now roll over at 3 with everything else.",
    "Phone reminders follow the same day: the evening reminder warns that your streak ends at 3, and habit reminders still count until then.",
    "Buzzer Beater is now the last 10 minutes of the day: 2:50 to 3 a.m."]},
  {v:"3.21.1",d:"2026-10-19",t:"Rivals of every race",items:["Rival crawlers now come in every race, from goblins to skeletons (about 1 in 5 is still human). Their race shows next to their name and on their tarot card. It's looks only: their stats haven't changed."]},
  {v:"3.21.0",d:"2026-10-19",t:"You become your race",items:["Your race now changes how you look, for good. Goblins go green with big ears and a long nose, Half-Ogres get tusks, Mushroom Folk grow a spotted cap instead of hair, Lantern Elves glow, Rat-Kin get round ears, whiskers and a tail, Clockwork Golems turn brass with rivets and a wind-up key, Imps go red with horns and a tail, Bog Trolls get tusks and warts, and Hollows are skeletons. Your hair, face, outfit and gear stay yours.",
    "Your Skin choice now picks a shade within your race's colours (Change look → Skin). Mushroom Folk pick a cap colour instead of a hair colour.",
    "Your class shows as a sash across your chest with a medallion for your class, so your crew can tell what you are at a glance.",
    "You can stay human: a fourth card in the selection booth, always on offer. No stat penalties, +1 to two stats you pick, and the Adaptable quirk: +10% XP on a quest whose stat you haven't finished a quest in for 7 days. Humans keep the look they built.",
    "The booth now shows a preview of you as each race and with each class's sash before you commit.",
    "New habits default to 5 minutes instead of 30, unless the title names a time."]},
  {v:"3.20.0",d:"2026-10-17",t:"Routines and habits",items:["Habits get their own section on the quest board, under Overdue, showing how many are still to do today and your best chain. Fold it like the others.",
    "Repeating quests are now called Routines: chores on a schedule that keep their threat level and go overdue if you skip them. Habits are the forgiving kind for things you're building.",
    "When you set a quest to repeat, pick 🔁 Routine or 🥚 Habit, with a line on what each one means, instead of a checkbox."]},
  {v:"3.19.0",d:"2026-10-16",t:"Creature of habit",items:["Habits: mark a repeating quest as a habit you're building (Add → More options, or edit a quest). Habits are Trash mob size, but their XP and gold grow with your chain: ×2 the whole first week, ×1.5 from 3 in a row, ×2 from 7, ×3 from 14 and ×4 from 30.",
    "Habits never go overdue and never hurt you. Miss one turn and it's forgiven (\"one slip, don't let it be two\"); miss two in a row and the chain breaks. The habit day ends at 4 am, so a late-night check-in counts for the night before.",
    "Each habit hatches a creature that grows with the chain (Egg, Hatchling, Youngling, Grown, Bonded, Tamed), with a Bronze Box at 3 in a row, Silver at 7 and 14, Gold at 30 and 66, plus new achievements. The card shows your last 14 days as dots.",
    "Set a reminder time on a habit and, with notifications on, you'll get a ping if it isn't done yet. Your party sees how many habits you have and your longest chain (not what they are), and can nudge you when one's still waiting."]},
  {v:"3.18.0",d:"2026-10-14",t:"A real raid",items:["Raid bosses (from Monday, Oct 19) are sized to your party: their HP is 55% of the floor damage your active crewmates dealt the week before, and never less than 3,000 per active crewmate. Play at last week's pace and it falls around Saturday; slack off and next week's boss is easier, push hard and it grows with you.",
    "No more Charge on raids: quests you finish on the way to the lair don't hurt the raid boss at all, so getting to the lair early (and together, for the +10% per crewmate) is what matters. Floor bosses still use Charge as before.",
    "This week's raid boss keeps the old rules, so anything you've already beaten stays beaten."]},
  {v:"3.17.0",d:"2026-10-10",t:"On the move",items:["Your crawler now walks the Floor map. When you look at the map after a quest, your token hops along the corridor (or through a shortcut) to the room you reached, instead of just appearing there.",
    "Each room reacts as you arrive: a chest pops and spits coins, a trap snaps its spikes, a shrine flares, a door swings open, a mob room bursts, the stairwell shines, and empty rooms kick up dust. Quick mode and reduced motion skip it.",
    "Spare steps: a quest that can't move you (holding in a room, stuck in a boss fight, or nowhere left to go) banks a spare step, up to 3. Spend them from the map to walk through rooms you've already explored without finishing a quest. New rooms still take a quest each."]},
  {v:"3.16.1",d:"2026-10-09",t:"Power circle",items:["Your best gear now shows as a glowing sigil on the floor under your crawler that slowly turns, with a ring of runes turning the other way, and motes rising out of it. Epic gear gets a violet ring, Legendary the full gold sigil and a column of light, and Unique gear (which had no aura before) the full sigil in its element: embers for fire, flakes for frost, sparks for storm, smoke for shadow, bubbles for venom, starlight for the rest."]},
  {v:"3.16.0",d:"2026-10-09",t:"Pet glow-up",items:["Every pet (and the Mystery Egg) is redrawn in the same cel-shaded style as the crawlers: lit from the right with a warm rim light and a shadow side, plus real detail, like the owl's breast feathers and facial disc, the tortoise's shell rings, the gargoyle's cracked stone and glowing eyes, the salamander's scales and burning spots, the slime's swallowed key and the raccoon clutching a stolen coin.",
    "Pets sit in a dusky den on their cards, and stand right in your crawler's scene at your feet. Same shapes as before, so collars, bandanas and other trinkets still fit."]},
  {v:"3.15.0",d:"2026-10-09",t:"Ping",items:["Notifications that arrive with The Crawl closed (Settings → Notifications, per device): an evening heads-up at the hour you pick, only on days when something's about to hit you (overdue quests, a rival who'll strike overnight, a streak about to end), plus party messages, nudges and a ping when a crewmate starts getting hunted by a rival so you can help.",
    "On iPhone, install The Crawl to your home screen first, then turn notifications on from the installed app. Party pings can take up to about 15 minutes to arrive."]},
  {v:"3.14.0",d:"2026-10-09",t:"Field guide",items:["New crawlers meet the game one piece at a time: the first time a mob jumps you, a rival hunts you, you learn a spell, get potion-sick and so on, a short Field guide card explains it, with More for the full entry. Cards never show during a quest's show, one at a time.",
    "Settings → Field guide lists every entry with a search box. Crawlers who've finished 25+ quests start with the cards already marked as seen; \"Show the cards again\" brings them back."]},
  {v:"3.13.1",d:"2026-10-09",t:"Out of the way",items:["On phones the potion and spell bar now sits at the bottom left, so it never covers the Complete and ⋯ buttons down the right side of your quests. If your bar gets too long to fit beside them, it wraps to two rows instead."]},
  {v:"3.13.0",d:"2026-10-09",t:"Home screen",items:["The Crawl can live on your home screen like an app: full screen, no browser bar, faster to open and it works with no signal. Settings → Install the app has an Install button (Android and computers) or the exact steps (iPhone), and phones get one reminder after a few quests.",
    "Every sound is now stored on your device the first time you open a new version, so sounds play instantly and work offline."]},
  {v:"3.12.0",d:"2026-10-09",t:"Safety net",items:["Restore points: once a day, and right before any restore, the game keeps a copy of your whole save (crawler and quests) for the last week. Settings → Backup lists them; pick one to see what it holds before replacing your save, and you can always switch back.",
    "The save light now means it: it turns gold and says Saving… until the server confirms your change, and Offline when it's waiting for a connection. On phones the word shows next to the light when it isn't green, and tapping the light tells you when you last saved."]},
  {v:"3.11.0",d:"2026-10-09",t:"Less waiting, more crawling",items:["New setting, After a quest (in Settings): Big moments only (the default), Every quest, or Quick. With Big moments only, the glide up, crawler cam and full quest report are saved for when a boss, rival or mob goes down, you level up or something new turns up. Ordinary quests get a slim summary just above the hotbar that tucks itself away after a few seconds (tap it to put it away sooner).",
    "Tap anywhere while the show is playing to skip straight to the report, and tap outside the report to fill in the rest or close it.",
    "News that turns up as you finish a quest (sponsor offers, floor notes) now goes into that quest's report instead of popping up over the fight."]},
  {v:"3.10.2",d:"2026-10-09",t:"Grand entrances",items:["A new boss, mob or rival that shows up during a quest no longer appears behind the popups. Its card stays hidden until you close the quest report (and any victory card), then the page glides up to it, the crawler cam shows you squaring up, and each newcomer slams in with a stamp and its own sound, one at a time.",
    "Achievement popups put their Later and Got it buttons on their own row, so the title and description no longer get squeezed into a narrow column on phones."]},
  {v:"3.10.1",d:"2026-10-09",t:"Front row seat",items:["Finishing a quest now glides the page up to the boss, mob and rival cards before the hits land, so you actually see the damage, the shakes and the mob deaths. Closing the quest report takes you back down to where you were.",
    "Crawler cam: on phones, a small picture of your crawler slides in at the bottom corner after a quest so you can see them hop, flinch, heal or celebrate without leaving the Quests tab."]},
  {v:"3.10.0",d:"2026-10-09",t:"It's alive",items:["Hits land: damage floats off the boss, mobs and rivals as numbers (\"Hit!\" where HP is hidden), boss cards shake when hit and crack below a quarter of their HP, and you get a red flash when you're hurt and a green number when you heal.",
    "Your crawler breathes and blinks, hops when you finish a quest and glows gold on a level-up. Legendary gear gives you a gold aura and twinkles, epic gear purple twinkles.",
    "The dungeon behind your crawler matches the floor: water on the Flooded Floor, green ghost-fire in the Haunted Halls, lanterns at the Night Market, sand in the Arena, and more.",
    "Your pet reacts: it hisses at mobs and rivals, cheers when you win and cowers when you're winded.",
    "Mobs die in style: scuttlers burst into gears, oozes splat, ghosts dissolve, mascots pop into confetti, imps and Loot Goblins spill coins.",
    "Your face marks your spot on the floor map, and the raid floor shows every crewmate's face.",
    "Shading on every arm, leg, torso and face, lit from the right to match the line art. Boss and rival cards now use their engraved lettering as intended."]},
  {v:"3.9.0",d:"2026-10-09",t:"Strike a pose",items:["Crawlers have poses now: Battle ready, Hands on hips, Arms crossed, Victory and Winded. Pick your default on the Body tab of Change look. Out of the battle stance, your weapon is slung on your back.",
    "Your crawler reacts to what's happening: a victory pose for 10 minutes after a boss kill, a rival knockout or a level-up, and winded below 30% HP. Your crew sees your victory pose too.",
    "New faces in the look editor: Worried brows, plus Ouch and Unhinged mouths.",
    "Rival crawlers have personalities: each has their own stance and face (smug, stern, cocky…), they get angry under half HP and winded near the end, and psychos wear an unhinged grin."]},
  {v:"3.8.0",d:"2026-10-09",t:"New look",items:["Crawlers now stand in the torchlight: a warm glow on the lit side and shadow on the far side, on your avatar, your crewmates and the look editor.",
    "Rival crawlers are drawn like the bosses now: etched in ink on a tarot card, with an amber aura (red for a psycho) and their name on the card in close-ups."]},
  {v:"3.7.1",d:"2026-10-09",t:"Pokes",items:["Poking a mob now does a little something: 1 damage per poke, up to 5 pokes per mob. Pokes never land the kill; a quest always finishes it. About 1 poke in 10 gets your finger nipped for 1 HP.",
    "Each family reacts its own way: your finger goes right through a ghost, Mist Stalkers can dodge into the fog, Shed Bunnies split in two, and a poked Loot Goblin bolts with its sack."]},
  {v:"3.7.0",d:"2026-10-08",t:"Brains and charm",items:["Mana now refills on its own, even while you're away: 1 an hour, plus 1 for each Intelligence level. Quests still charge it too.",
    "Charisma haggles: every gold price in the game drops 1% for each Charisma level above 1, up to 20% off. That covers the shop, boxes, potions, tomes and wandering merchants, but not your real-world prizes. It stacks with floor sales.",
    "Your Hero tab shows both: Intelligence lists your refill rate, and Charisma lists your discount."]},
  {v:"3.6.0",d:"2026-10-08",t:"Floor monsters",items:["Every floor theme now has its own mob family. On a themed floor, about 4 in 10 mobs you meet come from it; the rest are the usual rats, goblins and oozes.",
    "Haunted Halls: Ghosts. Quests pass right through them. Firebolt and Chain Lightning hit them (instead of the boss), Ward banishes one, Charm doesn't work. Left alone, a ghost haunts you until 6 a.m., then fades with no loot. Kills pay double XP.",
    "Flooded Floor: Bog Leeches heal a quarter of their HP after each quest they survive. Night Market: Pickpocket Imps steal gold instead of HP, and give it all back when they die. Fog of War: Mist Stalkers hide their HP, and 30% of your quests miss them.",
    "Speedrun Sector: Clockwork Scuttlers take double damage from quests of 30 minutes or less, half from 90 minutes or more, and run off after 3 quests. Loot Goblin Infestation: Loot Goblins never hit you and run after 1 quest, but a kill always drops a Bronze Box.",
    "Sponsor Showcase: Rogue Mascots take double damage from Charisma quests and pay 3× viewers. The Arena: Pit Fighters nip twice as hard, pay double XP and take double damage from Strength quests. Silent Library: Shushers take double damage from Intelligence quests and half from everything else. Pet Day: Shed Bunnies split in two (up to 4) after any quest they survive.",
    "The Bestiary has all 13 families, with 4 titles each. Families you haven't met yet tell you which floor theme they live on."]},
  {v:"3.5.0",d:"2026-10-08",t:"Potion sickness",items:["New: the Mana Potion (+40 mana, 100 gold) and the Poison Antidote (60 gold), both in the Safe room shop, in loot boxes and on your belt.",
    "Potion sickness: drinking a healing, mana or Focus potion starts a cooldown of 30 minutes, 3 minutes shorter for each Constitution level above 1 (never under 10). Your belt shows the countdown and won't pour another until it passes.",
    "Drink one anyway from your bag or another button, and you're Poisoned: 2 HP every 15 minutes per stack, until you drink a Poison Antidote. Healing won't cure it, and it never drops you below 1 HP."]},
  {v:"3.4.1",d:"2026-10-08",t:"Spell effects",items:["Every spell now has its own animation and sound when you cast it: a Firebolt slams into the boss, Chain Lightning forks across the room, a Ward of golden hexes snaps into place, Blink steps you through a portal, and so on. Tap to skip; the result appears right after."]},
  {v:"3.4.0",d:"2026-10-08",t:"Spells",items:["Spells are here. Every finished quest charges your mana (bigger quests more, Intelligence quests a bit extra, and your INT bonus helps). Tap a spell on the new spell row above your belt to cast it.",
    "Your class teaches you a spell: Firebolt, Charm, Hex, Mend, Ward, Regrowth, Clairvoyance, Blink, Haste, Time Warp or War Chant. Crawlers who already have a class know theirs now.",
    "More spells come from tomes: they drop from loot boxes, bosses, rivals and secret rooms, and the Safe room shop sells the common and uncommon ones. Read them in your new Spellbook on the Hero tab.",
    "Prepare 2 spells at a time (3 at level 10, 4 at level 20). Party spells (War Chant, Mass Mend, Beacon) help your whole crew. Damage spells can only take a quarter of any one boss's HP, so quests still do the heavy lifting."]},
  {v:"3.3.3",d:"2026-10-08",t:"Old maps",items:["The floor map and the raid map are now worn old parchment: torn, scorched edges, fold creases, a coffee ring and a few suspicious stains. Each map keeps its own wear.",
    "Rooms look hand-drawn, uncharted areas are inked over, and the room icons are redrawn with more detail (an iron-banded chest, a spike pit, a candlelit altar, a torch-lit entrance and more)."]},
  {v:"3.3.2",d:"2026-10-08",t:"Gear glow-up",items:["Every ring has its own design now: brass knuckles, a mood stone that frowns (or smiles), a gumball, an hourglass, an owl with gem eyes, a signet with a gold fedora and more. The ring on your crawler's fist is bigger and shows its gem colour.",
    "Gloves, boots, head gear, capes, pet trinkets and belts are all redrawn with far more detail, from bunny slippers and a price tag on the horned helm to a moth on the burial shroud and a ring of keys hanging off the Girdle.",
    "Loot icons for every piece of gear now match what you see on your crawler (and on your pet)."]},
  {v:"3.3.1",d:"2026-10-08",t:"Armor glow-up",items:["All 21 body armors are redrawn with far more detail: stitching, buckles, rivets, layered plates, trim and shading. The rarer the armor, the more ornate it gets, from a hoodie with drawstrings up to horned dragonscale with a set gem.",
    "Armor loot icons now match exactly what your crawler wears, including the five oldest pieces whose icons never quite fit."]},
  {v:"3.3.0",d:"2026-10-08",t:"Less scrolling",items:["Quest cards are about half as tall: title and XP on one line, the details and buttons on the next. On phones, Complete is a ✓ button and stats show as INT, CON and so on, so more quests fit on screen.",
    "The floor theme is now a one-line strip. Tap it for the details, or ✕ to hide it for the rest of the floor (tap the floor name at the top to bring it back). On phones it only shows on the Quests tab.",
    "The boss can fold down to a single row with its health bar: tap ▴ beside it.",
    "The new-quest box shows just the text field until you tap into it, then the threat levels, idea and options open up.",
    "Tap any panel's title to fold it away, on every tab. The app remembers what you folded on each device.",
    "On the Hero tab, stats sit in two columns and the gear list folds away. On the Inventory tab, the collection grid folds away. Phones get a slimmer header and tighter spacing everywhere."]},
  {v:"3.2.2",d:"2026-10-08",t:"Help that sticks",items:["Fixed having to press Help over and over for a crewmate's rival. When a crewmate opened The Crawl, their device could briefly tell the party they had no rival, which cancelled your help. Devices now wait for their real save before updating the party.","Your help now lasts until that fight is actually over: the rival is taken down, your crewmate is facing a different one, or there's been no sign of it for 3 days. Each new rival still needs its own Help."]},
  {v:"3.2.1",d:"2026-10-08",t:"Party badges explained",items:["The number on the Party tab now says what it's counting: hover it to see how many are crew updates and how many are chat messages.","Crew updates (level ups, boss kills, loot from your crewmates) get their own badge on the Crew button and a NEW tag in the Party feed, and the feed opens itself when there's news. They only count as read once you've actually seen them.","Fixed a chat badge that could stay stuck when a crewmate's device clock ran fast."]},
  {v:"3.2.0",d:"2026-10-08",t:"Quest report",items:["Finishing a quest now opens one report card that fills in line by line: XP and gold, level ups, boss kills, map events, mobs, rivals and anything else that happened. It stays open until you press Continue, so nothing flies past. In a hurry? Show all fills in the rest at once.",
    "Achievements wait until you close the report, then come one at a time. Got it or Later brings up the next.",
    "New 🔔 message history in the top bar: every popup and every quest report, newest first, so you can reread anything you missed.",
    "Other popups now stay up longer, and you can tap one to dismiss it. Undo stays available the whole time the report is open.",
    "Fixed messages that showed raw code symbols instead of bold text, including the one when you fight off a rival crawler and when one robs you."]},
  {v:"3.1.1",d:"2026-10-08",t:"Belt on the doll",items:["On the Inventory tab, your belt now sits across the waist of the figure as a slim strap, the way you'd actually wear it. The Body slot moved up to the chest and the Feet slot down to the feet to make room."]},
  {v:"3.1.0",d:"2026-10-08",t:"Belt hotbar",items:["A hotbar now sits at the bottom of the screen. Slot healing potions, Potions of Focus, Scrolls of Extension and Smoke Bombs, then use them with one tap (or keys 1 to 6) without digging through your inventory. Scrolls and Smoke Bombs ask which quest.",
    "Your belt decides how many slots you get: 1 with your old leather belt, up to 6 with the best. Nine new belts drop from boxes and bosses, can be crafted, and two are in the shop. Like all gear, your best one counts even when you're not wearing it.",
    "Tap the belt at the left of the hotbar to choose what goes in each slot, or use \"Put on belt\" on a consumable in your inventory.",
    "Belts now show on your avatar, over your shirt or armor. Bigger ones carry pouches. The Unique one makes healing potions heal 50% more."]},
  {v:"3.0.3",d:"2026-10-08",t:"No more overwritten saves",items:["Fixed a bug where a phone or laptop left open in the background could wake up with an old copy of your save and write it over newer progress from your other device. Lost quarters, gear and pets were the usual victims.",
    "Now the server checks every save. If a device is behind, its save is turned away, it loads your latest progress instead, and it tells you the last thing you did there didn't stick."]},
  {v:"3.0.2",d:"2026-10-08",t:"Platinum Box",items:["The Legendary Box is now the Platinum Box, with a new pearl-white and gunmetal crate and a matching white-steel frame when you open it. Everything inside is the same."]},
  {v:"3.0.1",d:"2026-10-08",t:"One thing at a time",items:["Finishing a quest no longer fires everything at once. The slice lands first, then each result gets its own moment, with its sound and popup together: rewards, level ups, boss kills, map events, mobs, rivals, then quieter notes, and achievements last.",
    "Map events from one quest now share a single popup, and the announcer picks the single most important line to say instead of talking over itself."]},
  {v:"3.0.0",d:"2026-10-07",t:"Boss lairs",items:["From the week of Oct 12, bosses don't line up anymore. Each floor hides 3 to 6 of them in lairs off the corridor, and nobody tells you how many. Small ones tend to lurk near the entrance, but anything can turn up anywhere.",
    "Find a lair and choose: fight now, or mark it on your map and come back later. Retreat from a fight any time. The boss keeps its wounds.",
    "While you explore, every quest's damage is stored as ⚡ Charge. Walk into a lair and it all hits at once. Spend it on the small fry, or save it for the Floor boss waiting at the stairwell.",
    "Some bosses don't keep a lair. They roam the floor, and they find you.",
    "Bosses are optional now: no more penalty when the stairwell closes on bosses you skipped. They just keep their loot."]},
  {v:"2.19.0",d:"2026-10-07",t:"New voices",items:["The System has a real voice now: every announcer line is recorded and piped through the dungeon's PA speakers. No more robot stumbling over commas.",
    "Talk show hosts each have their own voice: Chet Velvet, Marla and Dex (who actually trade lines now), and Coach Brick Halloran.",
    "The announcer never says your name or quest titles out loud. You're \"crawler\" on the air. The ticker still shows the details.",
    "Turn the announcer on with the 🎙 button."]},
  {v:"2.18.2",d:"2026-10-07",t:"Know your enemy",items:["Helping a crewmate fight off a crawler? Tap the crawler's picture on the Party tab to see it up close: its HP, gear, how hard it's hitting your crewmate, and how much damage you've done. You can start or stop helping right from there."]},
  {v:"2.18.1",d:"2026-10-07",t:"Twin workshops",items:["When 2 or more crawlers in your Communal Hall own a Crafting Studio, everyone in the hall pays 15% less in crafting materials."]},
  {v:"2.18.0",d:"2026-10-07",t:"Grind time",items:["Cleared all six bosses? The floor isn't safe yet. Until the stairwell opens, mobs jump you on about 40% of quests (packs too) and pay +50% XP.",
    "Rival crawlers also come looking twice as often on a cleared floor, up to 5 per floor. Keep crawling, keep earning."]},
  {v:"2.17.0",d:"2026-10-07",t:"Crafting",items:["The Crafting Studio is now a full workbench: Craft, Masterwork, Salvage and Fuse, opened from your Personal Quarters.",
    "Salvage gear you aren't wearing into ⚙ Scrap, ✨ Essence and 💠 Starshards. Mobs, chests, rival crawlers, bosses and boxes drop materials too, and duplicates can now be salvaged right from the sell-or-keep question.",
    "Craft the gear you want: pick a slot and a rarity from Magic up to top-tier Legendary ✦. Unique gear stays drop-only.",
    "Masterwork your favourite gear up to ★★★. Each star adds +20% to its bonus, and the stars show on its icon.",
    "Crafting levels unlock Rare, Legendary and Legendary ✦ recipes and cut gold costs. Clockwork Golems and Chore Druids learn crafting 50% faster.",
    "Fusion can use any gear you aren't wearing, not just spares. Your active gear in each slot is always kept safe."]},
  {v:"2.16.0",d:"2026-10-07",t:"Close-ups",items:["Tap any avatar or pet to see it up close with its stats: your hero, your crewmates on the Party tab, your pets, and any rival crawler on your heels.",
    "Your hero's close-up shows HP, XP, gold, streak, kills, every stat and your gear bonuses. Tapping your avatar now opens it; Change look is the first button inside."]},
  {v:"2.15.1",d:"2026-10-07",t:"Raid boss close-up",items:["Tap the raid boss card on the Party tab to see the monster up close, with its HP, damage dealt, time left and everyone's hits.",
    "Once your party takes it down, the raid boss is stamped Slain for the rest of the week."]},
  {v:"2.15.0",d:"2026-10-07",t:"Safe Room loot",items:["Dungeon rules: loot boxes and Mystery Eggs now only open somewhere safe. Open them at the top of the Safe Room tab, in your Personal Quarters, or in the Communal Hall.",
    "The Inventory and every \"new box\" pop-up point you straight to the Safe Room, and its tab badge counts your unopened boxes.",
    "Careful: carrying unopened boxes makes rival crawlers twice as likely to jump you, and if one knocks you out, it grabs one of your unopened boxes first. Win the rematch to take it back, plus a Silver Box."]},
  {v:"2.14.0",d:"2026-10-07",t:"Communal Hall",items:["Own quarters? Tap Conjoin in your room and share a Communal Hall with any crewmates who conjoin theirs. Enter it from the Safe Room to see the whole crew together.",
    "Every upgrade in the hall works for everyone: full strength if you own it, half strength if only a hallmate does. A shared kitchen feeds you +2.5% XP every day with no cooking, and a shared studio fuses 5 spares instead of 3.",
    "On any day two or more of you finish a quest, everyone in the hall gets +5% XP.",
    "The hall's Trophy Wall adds up everyone's kills, knockouts and bosses."]},
  {v:"2.13.0",d:"2026-10-07",t:"Personal Quarters",items:["Step through the new portal in the Safe Room: Mortimer Plinth, Dungeon Realtor, will sell you a private room of your own for 1,500 gold. Deed Coupons (rare drops from Gold and Celestial boxes, and the weekly #1 prize) get you one free.",
    "Seven upgrades, each drawn into your room: Bed (heal 10% max HP each morning), Kitchen (+5% XP for the day), Bath (pet never sulks, faster bond), Training Room (+10% XP on one stat), Crafting Studio (fuse 3 spares into something rarer), Quest Screen (more viewers, rematch warnings, episode replays) and Trophy Wall.",
    "Private by default. Add crewmates to your guest list and they can visit from their Safe Room, admire your trophies and cook in your kitchen."]},
  {v:"2.12.0",d:"2026-10-07",t:"Rival crawlers",items:["The crawlers on the rankings now come after you for your loot: now and then after a quest, or from a new ⚔ ambush room on your map. About two a floor.",
    "Each quest you finish hits them, and they hit back each quest and overnight (never a knockout on their first night). Knock them out for XP, gold and a shot at an item they're wearing. They'll show as KO'd on the rankings.",
    "Don't want the fight? Bribe them, run (boots help), or walk to a shrine on your map.",
    "If they knock you out, they steal one spare backpack item (never worn gear, never Unique) and come back a few days later. Win the rematch to get it back.",
    "Rarely, a psycho crawler won't take a bribe and only backs off for a day. That one has to be killed.",
    "Party: when a rival is hunting a crewmate, tap Help on the Party tab and your quests chip at it. The final blow is theirs, and you get a thank-you when it goes down.",
    "Every crawler you kill puts a ☠ next to your name, for your whole party to see."]},
  {v:"2.11.0",d:"2026-10-07",t:"Boots",items:["New Feet gear slot in your inventory (the Pet slot moved to the left, under your weapon).",
    "12 new boots from Common to Unique. Every pair gives +max HP and faster movement speed: a chance that finishing a quest carries you an extra room on the floor map and the raid floor.",
    "Your best pair counts automatically, and equipped boots show up on your avatar. Three pairs are in the shop now.",
    "Every crawler now starts barefoot. Go find some shoes."]},
  {v:"2.10.0",d:"2026-10-07",t:"New loot crates",items:["Opening a box now shows a chunky sci-fi crate in the box's colour (bronze, silver, gold, crimson Legendary, starry Celestial) that rattles, bursts its lid open and pours out light before your prize appears."]},
  {v:"2.9.0",d:"2026-10-07",t:"Tidier quest board",items:["Your quests are now split into two groups you can fold away: 🔁 Repeating and 📜 One-off. Each shows how many are due today and the XP waiting. Upcoming repeats live inside the Repeating group.",
    "Overdue quests stay at the top, always open, so nothing rotting gets hidden."]},
  {v:"2.8.1",d:"2026-10-07",t:"Undo",items:["After you complete a quest, an Undo button appears at the top of the screen for 10 seconds, even on top of boss-kill screens. Tap it to put the quest back as if it never happened."]},
  {v:"2.8.0",d:"2026-10-07",t:"One-tap complete",items:["Tapping Complete on a quest finishes it right away at your estimated time. No more confirm step.",
    "Want the accuracy bonus? Use the quest's ⋯ menu → Complete with time taken, and enter how long it really took."]},
  {v:"2.7.1",d:"2026-10-07",t:"Shortcuts",items:["Floors now have up to three shortcut passages (green dotted lines) between rooms that sit side by side. Once you've explored both ends, walking around the floor cuts through them automatically."]},
  {v:"2.7.0",d:"2026-10-07",t:"Backtracking",items:[
    "Tap any room you've explored on the floor map to walk back to it, one room per quest. Tap \"Head forward\" (or the next room) to push on again.",
    "Secret rooms can now be reached on foot: once one is marked, finish any quest in the room it hangs off to pry it open. Tap a marked secret to walk to its door.",
    "Walking into a room can reveal a cracked wall that marks a nearby secret.",
    "Revisited shrines heal you again (once a day), and cleared mob rooms sometimes have a new tenant worth some XP and gold."]},
  {v:"2.6.1",d:"2026-10-07",t:"Standings fix",items:["This week's standings now lists your whole crew, and says who still needs to open the latest version (or hasn't played yet this week) instead of hiding them."]},
  {v:"2.6.0",d:"2026-10-07",t:"Friendly competition",items:[
    "Your crewmates now appear on your Crawler rankings (Show tab) with a 👥 tag, scored by their real boss damage this week.",
    "Prizes for the top 10 and #1 still only count the rival crawlers, so a friend can't cost you a reward.",
    "New \"This week's standings\" on the Party tab ranks just your crew, with a 👑 for the leader."]},
  {v:"2.5.0",d:"2026-10-07",t:"Gathering Storm",items:[
    "Starting with the raid week of Oct 12, raid damage only lands once you reach the lair on the raid floor.",
    "Quests you finish on the way store half their damage as ⚡ Charge, released in one big hit when you walk into the lair.",
    "In the lair, every crewmate standing with you adds +10% raid damage (up to +50% with a full party of 6).",
    "Raid bosses are tougher: 1,200 HP for each party member who's active that week (inactive members no longer make the boss bigger)."]},
  {v:"2.4.0",d:"2026-10-07",t:"Update alerts",items:["When a new version of The Crawl goes live while you have it open, a pop-up asks you to refresh so you're never playing an old version. Later snoozes it for 30 minutes."]},
  {v:"2.3.0",d:"2026-10-07",t:"Trade from the Party tab",items:[
    "Each crewmate's card on the Party tab now has a 🎁 Trade button: pick what you want from them, pick what you'll give, and send the offer.",
    "Inspecting a crewmate's gear? Tap an item and hit \"Trade for this\" to start a trade for it."]},
  {v:"2.2.0",d:"2026-10-07",t:"Changelog",items:["This changelog. Each update now has a version number, and the ⚙ button shows a dot when there's something new to read."]},
  {v:"2.1.0",d:"2026-10-07",t:"Reactions and tidy-ups",items:[
    "Party chat reactions: tap ☺+ under a crewmate's message to react with 👍 ❤️ 😮 😂 or 😢. You'll get a pop-up when someone reacts to yours.",
    "The floor theme banner now shows your floor number, with the boon in green and the bane in red. The duplicate theme bar on the boss card is gone.",
    "Bigger Crew and Chat buttons on the Party tab, with more breathing room.",
    "Fixed a few gift and trade pop-ups that showed raw code."]},
  {v:"2.0.1",d:"2026-10-07",t:"Damage rebalance",items:[
    "Overdue damage is now moderate: each overdue quest hits for 2× its threat and grows 25% for each extra day late (up to 2.5×).",
    "Damage reduction counts in full up to 30%, then at half value, capped at 60%.",
    "The boss no longer lashes out every morning, and mobs don't bite overnight. Mobs still nip you when you finish quests.",
    "Gutter Gargoyle's Stone Watch now stops mobs nipping you at all."]},
  {v:"2.0.0",d:"2026-10-07",t:"The Big Update",items:[
    "New Hands slot: 12 gloves and gauntlets add boss damage.",
    "70 new items across every slot, for 140 in total.",
    "Backpack tabs and pages, a gold counter on the Inventory and shop, and a Keep duplicates switch so spares stop auto-selling.",
    "Give items to party members, or offer trades they can accept or decline.",
    "Four new starter pets: Pocket Slime, Tunnel Ferret, Gutter Gargoyle and Lost Wisp.",
    "Mobs come in three drawn families (rats, goblins, oozes) with a big encounter card you can't miss.",
    "Ten new horror bosses guard the Province, Country and Floor tiers: undead returns, stitched hybrids and three new nightmares.",
    "Every floor theme repaints the whole app with its own colours, moving background and banner.",
    "Job-based quest ideas: pick your line of work next to the quest suggestions (IT, teaching, office and more).",
    "New sounds for opening boxes, the reveal, receiving gold and achievements."]},
  {v:"1.4.0",d:"2026-10-07",t:"Gods and voices",items:[
    "Gods: from Floor 2, worship a patron for blessings, daily whims and the occasional smite.",
    "Sound effects, music loops for recaps and the talk show, and an announcer voice (🎙 in the header).",
    "Talk show hosts speak in their own voices, with a studio audience reacting.",
    "Achievement pop-ups stay until you dismiss them; Later files them in a 🏆 inbox.",
    "The announcer has a lot more to say when you add a quest."]},
  {v:"1.3.0",d:"2026-10-06",t:"Party chat",items:[
    "Party chat, with pop-ups and background notifications for new messages.",
    "Inspect a crewmate's gear from the Party tab.",
    "Choose your own chat sound in Settings (kept on your device only).",
    "Celestial Box rebalance: upping the ante pays a Gold Box, and floor bosses drop Celestials less often."]},
  {v:"1.2.0",d:"2026-10-06",t:"Mobs and the raid floor",items:[
    "Mobs: small fry in map rooms and wandering the halls, worth a little XP and gold.",
    "The party raid floor: a shared weekly maze, auto-walk, rally flags and class auras.",
    "A steeper boss ladder: late bosses have much more HP, and damage keeps counting after a clear."]},
  {v:"1.1.0",d:"2026-10-06",t:"Look the part",items:[
    "The avatar creator: builds, eyes, brows, expressions, facial hair, outfits and accessories.",
    "Hidden boss lairs on the floor map, with Charge ambushes (from the floor starting Oct 12).",
    "New crawlers start as Crawler #N. Episode recaps play a little slower."]},
  {v:"1.0.0",d:"2026-10-06",t:"The Crawl goes live",items:[
    "Sign in with Google and your save follows you to any device.",
    "Party mode: crew roster, the daily party buff, a weekly raid boss, and a feed with cheers and nudges."]}];
const APP_VERSION=CHANGELOG[0].v;
const verNum=v=>String(v||"0").split(".").reduce((a,x)=>a*1000+(+x||0),0);
function renderChangelog(full){
  const el=$("changelog"),vt=$("verTag");if(vt)vt.textContent="v"+APP_VERSION;if(!el)return;
  const seen=prefs.seenVer||null;
  // The full list (80-odd entries, ~700 nodes) is only built when Settings opens (v3.27.0); at startup just the badge.
  const fmt=new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric"}),fmtD=d=>fmt.format(new Date(d+"T12:00:00"));
  if(full&&!el.dataset.built){el.dataset.built="1";el.innerHTML=CHANGELOG.map((c,i)=>`<details class="clog"${i===0?" open":""}><summary><span class="cl-v">v${c.v}</span> <b>${esc(c.t)}</b> <span class="cl-d">${fmtD(c.d)}</span>${seen&&verNum(c.v)>verNum(seen)?` <span class="cl-new">New</span>`:""}</summary>
    <ul>${c.items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>`).join("");}
  const hasNew=!!seen&&verNum(APP_VERSION)>verNum(seen);
  const g=$("gearBtn");if(g)g.classList.toggle("hasnew",hasNew);
  // The whole list folds up so Settings isn't a long scroll; the choice is remembered, and it opens itself when there's news.
  const w=$("clogWrap"),lt=$("clogLatest");
  if(lt)lt.textContent=`v${CHANGELOG[0].v} · ${CHANGELOG[0].t}`;
  if(w){w.open=hasNew||!prefs.clogShut;
    if(!w.dataset.wired){w.dataset.wired="1";w.addEventListener("toggle",()=>{prefs.clogShut=!w.open;savePrefs();});}}
}
/* ---------- Update check ----------
   Every deploy writes version.json with a build id. While the app is open we check it now and then
   (and whenever you come back to the tab); if the site has moved on, a pop-up asks you to refresh. */
let updShown=false;
async function checkForUpdate(){
  if(!window.CRAWL_BUILD||updShown||typeof fetch!=="function")return;
  if(prefs.updSnooze&&Date.now()<prefs.updSnooze)return;
  try{const r=await fetch(`version.json?t=${Date.now()}`,{cache:"no-store"});if(!r.ok)return;const j=await r.json();
    if(j&&j.build&&j.build!==window.CRAWL_BUILD)showUpdate(j);else if(j&&Array.isArray(j.sfx))sfxPrecache(j);}catch(e){}
}
/* Once per version, hand the service worker the sound list so every sound is stored on this device: they play
   instantly from then on, and offline. Skipped when the phone asks to save data. */
function sfxPrecache(j){
  try{if(prefs.sfxPre===j.build||!navigator.serviceWorker||!navigator.serviceWorker.controller)return;
    if(navigator.connection&&navigator.connection.saveData)return;
    navigator.serviceWorker.controller.postMessage({precache:j.sfx.map(f=>"sfx/"+f)});prefs.sfxPre=j.build;savePrefs();}catch(e){}
}
setTimeout(checkForUpdate,15000);
function showUpdate(j){
  if(updShown)return;updShown=true;
  const newer=j.v&&verNum(j.v)>verNum(APP_VERSION);
  const el=document.createElement("div");el.className="updbar";el.setAttribute("role","alertdialog");el.setAttribute("aria-label","Update available");
  el.innerHTML=`<div class="upd-ic" aria-hidden="true">⬆</div><div class="upd-txt"><b>${newer?`Update ready: v${esc(j.v)}`:"An update is ready"}</b><span>${newer&&j.t?`${esc(j.t)}. `:""}Refresh The Crawl to get it. Your progress is saved.</span></div>
    <div class="upd-acts"><button type="button" class="btn gold sm" data-upd="go">Refresh</button><button type="button" class="btn ghost sm" data-upd="later">Later</button></div>`;
  document.body.appendChild(el);
  el.querySelector('[data-upd="go"]').onclick=()=>{el.querySelector('[data-upd="go"]').textContent="Refreshing…";
    const go=()=>location.replace(location.pathname+"?v="+encodeURIComponent(j.build)); // ?v= makes the service worker fetch fresh
    try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)navigator.serviceWorker.getRegistration().then(r=>{if(r)r.update().finally(go);else go();},go);else go();}catch(e){go();}};
  el.querySelector('[data-upd="later"]').onclick=()=>{prefs.updSnooze=Date.now()+30*6e4;savePrefs();el.remove();updShown=false;};
}
setInterval(()=>{if(document.visibilityState==="visible")checkForUpdate();},4*6e4);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkForUpdate();});
/* ---------- Field guide ----------
   The game has a lot of systems, and a new crawler meets them one at a time. The first time each one turns up, a
   short card explains it (one at a time, never during a quest's show), with More opening its full entry here.
   Settings → Field guide lists every entry with a search box. Crawlers with 25+ quests done start with the cards
   marked as seen (they've met it all); "Show the cards again" resets them. Seen cards are per device. */
const GUIDE=[
  {id:"quest",t:"Quests",when:p=>true,line:"Every quest you finish is an attack: it pays XP and gold and hits whatever you're fighting. Overdue quests rot and hit you back each morning.",
    more:"Tap ✓ to finish a quest at your estimate, or ⋯ → Complete with time taken to enter how long it really took (close guesses earn a +15% accuracy bonus). Quests hit the boss on your floor, mobs that are on you and any rival crawler hunting you. Overdue quests wound you each morning, more for bigger quests and the longer they rot."},
  {id:"boss",t:"Bosses and floors",when:p=>!!p.boss,line:"Each week is a floor with bosses hidden in lairs. Find them on the Floor map as you finish quests, beat them for loot boxes, and reach the stairwell before it closes.",
    more:"Bosses have HP; your quests' damage takes it down. Every finished quest also moves you a room on the Floor map, where you find lairs, chests, traps and ambushes. The stairwell closes at the end of the week, and any bosses left behind just stay there, with no penalty beyond the loot you missed."},
  {id:"spare",t:"Spare steps",when:p=>(+p.spSteps||0)>0,line:"A finished quest that couldn't move you on the Floor map banked a spare step. Spend spare steps from the map to walk through rooms you've already explored, no quest needed.",
    more:"You bank a spare step when a quest can't move you: you're holding in a room you picked, you're stuck in a boss fight, or there's nowhere left to go. You can hold up to 3. Tap a room you've explored, then Walk there now. Spare steps never explore: every new room still takes a finished quest, and a mob that jumps you on the way stops the walk."},
  {id:"habit",t:"Habits",when:p=>tasks.some(t=>t.habit),line:"You're building a habit. It's Trash mob size, never goes overdue or hurts you, and its XP grows with your chain: ×2 the first week, ×3 from 14 in a row, ×4 from 30.",
    more:"When you set a quest to repeat (Add → More options, or edit it), pick Habit instead of Routine. Habits get their own section on the board. Each one hatches a creature that grows as your chain does, with boxes at 3, 7, 14, 30 and 66 in a row (66 days is about how long a habit takes to stick). Miss one turn and it's forgiven; miss two in a row and the chain breaks. The habit day ends at 4 am, so late-night check-ins count for the night before. Set a reminder time and, with notifications on, you'll get a nudge if it isn't done. Your party sees how many habits you have and your longest chain (never their names), and can nudge you when one's still waiting."},
  {id:"mob",t:"Mobs",when:p=>(p.mobs||[]).length>0,line:"A mob is on you. Your next quests hit it first, and until it's gone it nips you for HP each quest. Tap its card to poke it for a little damage.",
    more:"Mobs come in families, and each family has a twist that its card explains: ghosts can only be hurt by spells and fade at dawn, some hide their HP, some steal, some split. You can poke a mob a few times a day for tiny damage. Mobs give XP when they go down, and a few drop loot."},
  {id:"rival",t:"Rival crawlers",when:p=>!!p.rival,line:"A rival crawler is hunting you. Every quest hits them and they hit back, but they can't knock you out overnight. Bribe them, run, or beat them for their loot.",
    more:"Rivals come from the rankings. Each quest you finish hits them; they hit back each quest and overnight. If they knock you out, they take something from your backpack (an unopened loot box first). Beat them and you get their loot. Attack spells can hit them too, twice a day each, up to a quarter of their HP per cast. Crewmates can help from the Party tab."},
  {id:"box",t:"Loot boxes",when:p=>(p.boxes||[]).length>0,line:"You have a loot box. Boxes only open somewhere safe (the Safe Room tab or your quarters), and carrying unopened ones makes rival crawlers more likely to jump you.",
    more:"Boxes come from bosses, achievements, level-ups and the shop. Open them in the Safe Room tab, your quarters or the Communal Hall. Contents are random: gold, potions or gear from Common to Legendary; duplicates turn into gold."},
  {id:"spell",t:"Spells and mana",when:p=>(p.spells||[]).length>0,line:"You know a spell. Finishing quests fills your mana (and it refills slowly on its own, faster with more Intelligence). Tap a spell on your bar, pick a target, check the damage, then Cast.",
    more:"Spells live on your hotbar; the ring around the belt button is your mana. Attack spells can hit the boss, a mob, your rival or a crewmate's rival; others heal, shield or move you. Every spell asks you to confirm before it goes off. Mana Potions (Shop) refill mana."},
  {id:"sick",t:"Potion sickness",when:p=>!!p.sickUntil&&p.sickUntil>Date.now(),line:"Potion sickness: drinking potions close together makes you sick for a while. Drink another while sick and it poisons you instead.",
    more:"Each potion (health, mana or focus) makes you potion-sick for a short time, shown on the hotbar. Drinking while sick poisons you: you lose a little HP every 15 minutes until you drink an Antidote (Shop). Poison never takes you below 1 HP, and each extra dose makes it hit harder."},
  {id:"poison",t:"Poison",when:p=>!!p.poison,line:"You're poisoned: you lose a little HP every 15 minutes. An Antidote from the Shop cures it.",more:"Poison comes from drinking a potion while you're potion-sick, and each extra dose makes it hit harder. It never takes you below 1 HP. Antidotes are in the Safe Room shop."},
  {id:"god",t:"Gods",when:p=>{try{return godsUnlocked();}catch(e){return false;}},line:"The gods have noticed you. Pick a patron on the Hero tab: keep them pleased and they bless you, anger them and they hit back.",
    more:"Each god likes some kinds of quests and hates others, and has a power for their chosen crawler. Their favor rises and falls with what you do. Switching or angering a god can bring a few days of wrath."},
  {id:"party",t:"Your party",when:p=>!!(party&&party.doc),line:"You're in a party. Help crewmates fight their rivals, chat, and walk the weekly raid maze together toward the raid boss.",
    more:"The Party tab shows your crew's cards, chat and the shared raid floor. Every quest walks you a room toward the raid boss's lair; damage only lands once you're in the lair, so head there early. The raid boss grows with how hard your party played the week before. You can help a crewmate with a rival who's hunting them."},
  {id:"pet",t:"Pets",when:p=>!!p.pet,line:"Your pet gives a bonus that grows as your bond does. Every quest builds bond; go a few days without finishing one and it sulks (no bonus) until you do.",
    more:"Pick one of seven starters; three more hatch from Mystery Eggs. Only your active pet's bonuses count, and only it gains bond (levels 1 to 10)."},
  /* v3.26.0: the rest of the rules, each shown the first time it matters. */
  {id:"xp",t:"Threat, time and XP",v:2,when:p=>(p.doneCount||0)>=1,line:"A quest's XP comes from its threat level (Trash mob 10 up to Raid boss 150) plus a third of its time estimate in minutes. Gold is a quarter of the XP.",
    more:"Pick the threat by how much you'd rather not do it, and the time by how long it really takes (up to 4 hours). Only two Raid boss quests can be open at once. Finishing a quest also trains the stat you gave it."},
  {id:"late",t:"Overdue quests hurt",v:2,when:p=>tasks.some(t=>!t.done&&!t.habit&&isLate(t)),line:"A quest is overdue. Every morning at 3 a.m., each overdue quest hits you for twice its threat, a bit more each extra day. Finish it, push the date, or drop it.",
    more:"Armor and other damage cuts count fully up to 30%, then at half value, capped at 60%. At 0 HP you're knocked out: you drop a fifth of your gold and lose your streak. A Scroll of Extension (⋯ menu) pushes a due date back 2 days, and sheltering in the Safe room blocks one morning's damage once per floor."},
  {id:"safe",t:"The Safe room",v:2,when:p=>(p.doneCount||0)>=1,line:"Stop by the Safe room once a day: rest for HP, take one bounty that must be finished today, and read your fan mail. The shop and box opening live there too.",
    more:"Once per floor you can shelter for a day: the next morning's overdue damage (and boss healing) is blocked, but your quests earn no viewers that day. Loot boxes only open somewhere safe: the Safe room, your quarters or the Communal Hall."},
  {id:"show",t:"Viewers and sponsors",v:2,when:p=>(p.doneCount||0)>=2,line:"Viewers rise when you get things done and fall when quests rot. Each viewer milestone brings a sponsor offer: a box now, plus a 3-day contract.",
    more:"Finish the contract for a gold bonus; miss it and it costs you gold. Charisma brings in more viewers."},
  {id:"acc",t:"Accurate estimates",v:2,when:p=>(p.doneCount||0)>=3,line:"Tapping ✓ claims a quest at its estimate. For a +15% bonus, use ⋯ → Complete with time taken and enter the real minutes: it pays when you land within 20% under or 25% over.",
    more:"Your accuracy history on the Show tab learns how long your quests really take, and Dexterity widens the bonus window."},
  {id:"streak",t:"Streaks",v:2,when:p=>(p.streak||0)>=2,line:"You're on a streak: +5% XP for each day in a row you finish a quest, up to +25%. Miss a day (it ends at 3 a.m.) and it resets.",
    more:"Getting knocked out also ends your streak. Habits keep their own chains, separate from this one."},
  {id:"stats",t:"Stats",v:2,when:p=>Object.keys(STATS).some(k=>lvlOf(p,k)>=2),line:"A stat levelled up. Each level above 1 adds a bonus: Strength boss damage, Intelligence XP, Constitution max HP, Dexterity a wider accuracy window, Charisma gold and viewers.",
    more:"Stats grow from the quests you assign them: chores and errands are Strength, work and study Intelligence, health Constitution, practice and crafts Dexterity, people Charisma. Bonuses cap at 30% damage, 15% XP, +75 HP, 20% window and 30% gold."},
  {id:"gear",t:"Gear",v:2,when:p=>(p.owned||[]).length>0,line:"You own gear. Your best item in each slot counts, whatever your crawler wears: weapons, helmets and capes raise XP, gloves add boss damage, boots add HP and speed, armor cuts overdue damage.",
    more:"Rings are different: only the one you wear counts, and each has its own perk. Pet trinkets boost your pet. Unique items are very rare, glow, and carry an extra effect. Gear comes from boxes, bosses, rivals, merchants and the shop."},
  {id:"belt",t:"Potions and the belt",v:2,when:p=>(p.potions||0)>0||Object.values(p.bag||{}).some(n=>n>0),line:"You're carrying consumables. The belt bar at the bottom holds them for one-tap use: Potions of Focus double your next quest's XP, Scrolls of Extension push a due date 2 days, Smoke Bombs skip one turn of a routine or habit.",
    more:"Your best belt sets how many slots you get (1 with no belt, up to 6). Tap the belt icon to choose what goes where. Drinking potions close together makes you potion-sick; drink while sick and you're poisoned."},
  {id:"lair",t:"Lairs",v:2,when:p=>!!(p.boss&&lairMode(p.boss)&&(p.boss.lairs||[]).some(l=>l.found)),line:"You found a lair. Fight now, or mark it and come back later. While you're not in a fight, each quest's damage is stored as Charge and lands when you walk in.",
    more:"Each floor hides 3 to 6 bosses, small ones usually near the entrance, and the Floor boss guards the stairwell. Nobody tells you how many there are. Each boss you beat drops a loot box."},
  {id:"theme",t:"Floor themes",v:2,when:p=>{const th=themeOf(p);return !!(th&&th.id!=="lobby");},line:"This floor has a theme with a boon and a bane (say, half-price shopping that pays less gold). It lasts the week, and themes never repeat back to back.",
    more:"The theme card above the boss lists exactly what it changes. The finale episode at the end of each floor teases the next one."},
  {id:"ranks",t:"Crawler rankings",v:2,when:p=>(p.doneCount||0)>=5,line:"The rankings on the Show tab score you against invented rival crawlers by boss damage this floor. Their pace scales with yours. Top 10 (from day 3) and #1 (from midweek) each pay out once per floor.",
    more:"Crawlers from the rankings are also where rival crawlers come from."},
  {id:"episode",t:"Recap episodes",v:2,when:p=>(p.episodes||[]).length>0,line:"An episode is ready. Every boss kill gets a short recap and every floor a full finale. Watch them in the banner above the boss or the Episode guide on the Show tab.",
    more:"The Episode guide keeps the last 10."},
  {id:"routine",t:"Routines",v:2,when:p=>tasks.some(t=>t.rec&&!t.habit),line:"You have a routine: a chore on a schedule. It pays full XP each time, then rests until its next turn. Skip it and it goes overdue like any quest.",
    more:"Smoke Bombs skip one turn without breaking anything. If you want something forgiving that never goes overdue, make it a Habit instead (edit → repeat → Habit)."},
  {id:"steps",t:"Steps",v:2,when:p=>tasks.some(t=>(t.steps||[]).length>0),line:"Your quest has steps. Checking them off pays up to 60% of the quest's base XP as you go; the rest comes when you finish it.",
    more:"Add steps from a quest's ⋯ menu. Five or more steps on one quest counts toward an achievement."},
  {id:"ach",t:"Achievements",v:2,when:p=>Object.keys(p.ach||{}).length>0,line:"You earned an achievement. Most pay gold or a loot box. They wait under 🏆 and in tomorrow's recap at the top of the board; the Show tab lists every one, with secret ones hidden until you earn them.",
    more:"Rewards are paid the moment you earn them, so putting the card away never costs you anything."},
  {id:"booth",t:"Race and class",v:2,when:p=>{try{return rcUnlocked()&&!rcDone();}catch(e){return false;}},line:"Floor 3 is open: choose a race and a class on the Hero tab. It's permanent, and your race changes how you look.",
    more:"You're offered 3 races and 3 classes, tilted toward how you play, with one reroll each. A race shifts your stat levels and adds a quirk; a class is a perk that rewards how you work, shown as a sash. You can also stay human: no penalties, +1 to two stats you pick, and +10% XP on quests in a stat you've neglected for a week."},
  {id:"quarters",t:"Personal quarters",v:2,when:p=>(p.gold||0)>=1500&&!(p.quarters&&p.quarters.at),line:"You can afford your own quarters: 1,500 gold through the portal in the Safe room. Upgrades add a bed that heals each morning, a kitchen buff, a crafting studio and more.",
    more:"A Deed Coupon from a Gold or Celestial box (or the weekly #1 prize) also gets you in. Loot boxes open there too, and crewmates can visit."},
  {id:"craft",t:"Crafting",v:2,when:p=>!!(p.quarters&&(p.quarters.up||{}).craft),line:"Your Crafting Studio is ready. Salvage gear you aren't wearing into Scrap, Essence and Starshards, craft gear for a chosen slot, and masterwork pieces up to ★★★.",
    more:"Crafting levels unlock Rare (level 2), Legendary (4) and Legendary ✦ (6) recipes and cut gold costs 5% a level. Mobs, chests, rivals, bosses and boxes drop materials too. A hallmate's studio works at half strength."},
  {id:"ko",t:"Knocked out",v:2,when:p=>C(p,"kos")>=1,line:"You were knocked out: you dropped a fifth of your gold and your streak reset. You're back on your feet; finish a quest to get going again.",
    more:"Rest in the Safe room, a Bed in your quarters, health potions and Constitution all help. If a rival crawler knocks you out, they also steal something from your backpack (an unopened box first)."},
  {id:"grind",t:"Grind time",v:2,when:p=>!!(p.boss&&lairMode(p.boss)&&lairsLeft(p.boss).length===0),line:"Every boss on this floor is down, but it stays dangerous until the stairwell opens: mobs jump you on about 40% of quests (paying +50% XP), and rivals turn up twice as often.",
    more:"A good week to clear out your list. The new floor arrives Monday at 3 a.m."},
  {id:"dayend",t:"The day ends at 3 a.m.",v:2,when:p=>new Date().getHours()<DAY_END_H&&(p.doneCount||0)>=1,line:"It's after midnight, but your day doesn't end until 3 a.m. Anything you finish now still counts for today: due dates, streaks, routines and habits.",
    more:"Overdue damage, the daily boards and a new floor all arrive after 3 a.m."},
  {id:"voice",t:"Voice and shortcuts",v:2,when:p=>(p.doneCount||0)>=8&&!!SpeechRec,line:"Tap 🎤 by Add to say a quest, say “done with …” to finish one, or ask “what's due today?”. Long-press the app icon for New quest and What's due shortcuts.",
    more:"Share text or a link from any app to The Crawl and it lands in the quest box. Voice listens once per tap, never in the background."},
];
function guideSeen(){try{return prefs.guide||(prefs.guide={});}catch(e){return {};}}
let guideAt=0;
function guideTick(){
  if(!playerExists||!loadedP||TOUR.on)return;
  {const st=tourState();if(st&&!st.done&&!TOUR.dismissed)return;} // a new crawler mid-tour: cards wait for it
  const seen=guideSeen(),p=player;
  if(!prefs.guideInit){prefs.guideInit=1;if((p.doneCount||0)>=25)GUIDE.forEach(g=>seen[g.id]=1);savePrefs();}
  if((prefs.guideV||1)<2){prefs.guideV=2;if((p.doneCount||0)>=25)GUIDE.filter(g=>g.v===2).forEach(g=>seen[g.id]=1);savePrefs();} // v3.26.0 cards: new crawlers only
  const g=GUIDE.find(x=>!seen[x.id]&&(()=>{try{return x.when(p);}catch(e){return false;}})());if(!g)return;
  // busy (a quest's show, a popup, Settings open): try again shortly rather than waiting for the next redraw
  const busy=Date.now()-guideAt<20000||REP.el||SHOWQ.busy||staged()||ENTR.going||ENTR.wait.size
    ||document.querySelector(".victory,#zoomWrap,.updbar,#toasts .toast")||($("gearWrap")&&!$("gearWrap").hidden);
  if(busy){if(!guideTick.t)guideTick.t=setTimeout(()=>{guideTick.t=null;try{guideTick();}catch(e){}},6000);return;}
  seen[g.id]=1;savePrefs();guideAt=Date.now();
  setTimeout(()=>toastH(`<b class="guide-t">📖 Field guide: ${esc(g.t)}</b>${esc(g.line)}`,"quest guide",()=>openGuide(g.id),"More"),1500);
}
function openGuide(id){openGear();renderGuide();setTimeout(()=>{const e=$("guide-"+id);if(e){e.open=true;e.scrollIntoView({behavior:"smooth",block:"center"});fxPulse(e,"guide-hi",1600);}},150);}
/* ---------- First-run tour (v3.26.0) ----------
   A spotlight walkthrough for brand-new crawlers (typically a friend arriving from a party invite): it waits for them
   to add and finish a real quest, then points at the boss, the map, their crawler, the safe room, the show and the
   party. Progress lives in prefs.tour until the save exists, then in player.tour too, so it survives a reload and
   another device knows it's done. Existing crawlers never get it automatically; Settings → Field guide → Replay the
   tour runs it any time (in replay, the "do it" steps just explain). While it runs, Field guide cards wait. */
const TOUR={on:false,i:0,replay:false,base:0,el:null,raf:0,hidden:false};
const TOUR_STEPS=[
  {id:"hi",t:"Welcome to The Crawl",b:"Your to-do list is now a dungeon, and you're the show. Every task is a quest, and finishing one is an attack: it pays XP and gold and hits whatever you're fighting. Two minutes, and you'll know the basics."},
  // From an invite link: join the crew first (the code is already filled in), or carry on and join later.
  {id:"join",tab:"party",sel:"#ptJoinForm",need:()=>!!(window.CRAWL_FB&&TOUR.invite),t:"Join your friend's party",
    b:"You came from a party invite, so the code is already filled in. Tap Join to team up: you'll share a weekly raid and can help each other out. Rather do it later? Tap Next, and it'll be waiting on the Party tab.",
    wait:()=>!!(party&&party.doc),skipOk:true},
  {id:"add",tab:"quests",sel:"#addForm",t:"Add your first quest",b:"Type something you actually need to do and tap Add. Write it like a note to yourself: “call mom tomorrow 15m” sets the due date and the time for you.",
    wait:()=>tasks.filter(t=>!t.done).length>TOUR.base,helper:["Add one for me",()=>{const i=$("q-title");i.value="Drink a glass of water 5m";i.dispatchEvent(new Event("input",{bubbles:true}));$("addForm").requestSubmit();}]},
  {id:"card",tab:"quests",sel:()=>document.querySelector(`#board .quest[data-id="${ui.lastAdded}"]`)||document.querySelector("#board .quest"),t:"Threat, time and due dates",
    b:"Each quest has a threat level (Trash mob up to Raid boss) and a time estimate. Together they set its XP. Give it a due date and it can hurt you: every overdue quest hits you each morning. The ⋯ menu edits it, adds steps or makes it repeat."},
  {id:"done",tab:"quests",sel:()=>{const q=document.querySelector(`#board .quest[data-id="${ui.lastAdded}"]`)||document.querySelector("#board .quest");return q&&(q.querySelector("[data-done]")||q);},
    t:"Finish it",b:"Done it? Tap ✓. That's your attack. The card turns over to show what it earned, with Undo on it if you tapped by mistake.",wait:()=>(player.doneCount||0)>TOUR.base},
  {id:"boss",tab:"quests",sel:"#bossPanel",t:"The boss",b:"Every quest you finish hits the boss in front of you. Each week is a new floor with up to six bosses hiding in lairs. Beat them for loot boxes, and reach the stairwell before the week ends. Bosses never hit you; overdue quests do."},
  {id:"map",tab:"quests",sel:".mappanel",t:"The Floor map",b:"Each finished quest walks you one room. Rooms hold lairs, chests, merchants, traps and the odd ambush. When you find a lair you choose: fight now, or mark it and come back."},
  {id:"hero",tab:"hero",sel:"#sheet",t:"Your crawler",b:"Your HP, level and stats. Each stat levels up from the quests you assign it and gives a small bonus. Tap your name to rename yourself, and Create your look to build your crawler. At 0 HP you're knocked out: you drop some gold and lose your streak."},
  {id:"pet",tab:"hero",sel:"#petPanel",t:"Pick a pet",b:"Choose one of seven starters. Your pet gives a bonus that grows as your bond does, and every quest builds bond. Go three days without finishing a quest and it sulks."},
  {id:"safe",tab:"safe",sel:"#safe",t:"The Safe room",b:"Stop here once a day: rest for HP, take a bounty (a quest that must be done today) and read your fan mail. The shop sells gear and potions, and loot boxes only open here."},
  {id:"show",tab:"show",sel:"#ranks",t:"The show",b:"Viewers rise when you get things done and fall when quests rot, and viewer milestones bring sponsor offers. The rankings pit you against invented rival crawlers. Sometimes one comes for your loot."},
  {id:"party",tab:"party",sel:"#party",need:()=>!!(window.CRAWL_FB&&party&&party.doc),t:"Your party",b:"Your crew. Everyone's quests walk them through a shared weekly maze toward the raid boss's lair, and damage lands once you're inside. The raid boss sizes itself to how hard the party played. Chat, cheer, and help a crewmate fight off a rival."},
  {id:"end",tab:"quests",t:"That's the basics",b:"Your day ends at 3 a.m., not midnight. New things (mobs, spells, race and class on Floor 3, raids) get a 📖 Field guide card the first time they show up. Replay this tour from Settings → Field guide."}];
function tourState(){return (playerExists&&player.tour)||prefs.tour||null;}
function tourSave(st){prefs.tour=st;savePrefs();if(playerExists){player.tour=st;persist();}}
/* Brand-new crawlers only: no quests finished, nothing on the board, no tour record. */
function tourShouldStart(){
  if(TOUR.on||!loadedP||!loadedT||$("signinGate")||document.querySelector(".signin"))return false;
  const st=tourState();if(st)return !st.done&&st.i!=null&&!TOUR.dismissed; // resume where they left off
  return !(player.doneCount>0)&&!tasks.length&&!(playerExists&&player.boss&&player.bossCount>0);
}
function tourTick(){
  try{
    if(TOUR.on){tourPlace();return;}
    if(tourShouldStart()){const st=tourState();tourStart(false,st&&st.i||0);}
    else{const st=tourState();if(st&&st.done&&playerExists&&!player.tour){player.tour=st;persist();}}
  }catch(e){console.warn("tour",e);}
}
function tourSteps(){return TOUR_STEPS.filter(s=>!s.need||s.need());}
function tourStart(replay,at){
  if(!replay&&!at&&ui.ptCode&&!(party&&party.doc))TOUR.invite=true; // arrived from ?join=: the code is waiting on the Party tab
  if(!replay&&(tourState()||{}).inv)TOUR.invite=true;                // resuming after a reload: keep the same step list
  TOUR.on=true;TOUR.replay=!!replay;TOUR.i=Math.max(0,Math.min(at||0,tourSteps().length-1));
  if(!TOUR.el){const w=document.createElement("div");w.id="tourWrap";w.className="tour";w.innerHTML=`<div class="tour-ring" aria-hidden="true"></div><div class="tour-card" role="dialog" aria-modal="false" aria-labelledby="tourT"></div>`;
    document.body.appendChild(w);TOUR.el=w;
    w.addEventListener("click",e=>{const b=e.target.closest("[data-tour]");if(!b)return;const a=b.dataset.tour;
      if(a==="next")tourGo(TOUR.i+1);else if(a==="back")tourGo(TOUR.i-1);else if(a==="skip")tourEnd(true);else if(a==="help"){const s=tourSteps()[TOUR.i];try{s.helper[1]();}catch(err){console.warn(err);}}});
    document.addEventListener("keydown",e=>{if(TOUR.on&&e.key==="Escape"&&!document.querySelector(".hbwrap,.victory")&&!REP.el)tourEnd(true);});
    window.addEventListener("resize",()=>{if(TOUR.on)tourPlace(true);});}
  TOUR.el.hidden=false;tourGo(TOUR.i,true);
}
function tourGo(i,first){
  const steps=tourSteps();if(i<0)i=0;if(i>=steps.length){tourEnd(false);return;}
  TOUR.i=i;const s=steps[i];
  if(s.tab&&ui.tab!==s.tab&&TABS.some(x=>x[0]===s.tab)){setTab(s.tab);render();}
  TOUR.base=s.id==="add"?tasks.filter(t=>!t.done).length:s.id==="done"?(player.doneCount||0):0;
  if(!TOUR.replay)tourSave({i,done:0,inv:TOUR.invite?1:0});
  const c=TOUR.el.querySelector(".tour-card"),waiting=!!(s.wait&&!TOUR.replay);
  c.innerHTML=`<div class="tour-n">${i+1} / ${steps.length}</div><h3 id="tourT">${esc(s.t)}</h3><p>${esc(s.b)}</p>
    <div class="tour-acts">${i>0?`<button class="btn ghost sm" type="button" data-tour="back">Back</button>`:""}
      ${waiting?`<span class="tour-wait" aria-live="polite">${s.id==="add"?"Waiting for your quest…":s.id==="join"?"Waiting for you to join…":"Waiting for ✓…"}</span>${s.helper?`<button class="btn ghost sm" type="button" data-tour="help">${esc(s.helper[0])}</button>`:""}${s.skipOk?`<button class="btn ghost sm" type="button" data-tour="next">Next</button>`:""}`
        :`<button class="btn gold sm" type="button" data-tour="next">${i===steps.length-1?"Let's go":i===0?"Show me":"Next"}</button>`}</div>
    ${i<steps.length-1?`<button class="tour-skip" type="button" data-tour="skip">${TOUR.replay?"End tour":"Skip the tour"}</button>`:""}`;
  const tgt=tourTarget(s);if(tgt)tgt.scrollIntoView({block:tgt.getBoundingClientRect().height>innerHeight*.6?"start":"center",behavior:first?"auto":"smooth"});
  cancelAnimationFrame(TOUR.raf);const loop=()=>{if(!TOUR.on)return;tourPlace();TOUR.raf=requestAnimationFrame(loop);};TOUR.raf=requestAnimationFrame(loop);
  if(!waiting){const n=c.querySelector('[data-tour="next"]');if(n)setTimeout(()=>{try{n.focus({preventScroll:true});}catch(e){}},50);}
}
function tourTarget(s){try{const e=typeof s.sel==="function"?s.sel():s.sel?document.querySelector(s.sel):null;return e&&e.offsetParent!==null?e:null;}catch(e){return null;}}
/* Keep the ring on its target and the card next to it; step aside for the quest report, a victory, or a sheet. */
function tourPlace(){
  if(!TOUR.on||!TOUR.el)return;const s=tourSteps()[TOUR.i];if(!s)return;
  const busy=!!(REP.el||document.querySelector(".victory,.hbwrap,#zoomWrap,#toasts .toast.ach")||(SHOWQ&&SHOWQ.busy)||(typeof staged==="function"&&staged()));
  TOUR.el.classList.toggle("away",busy);if(busy)return;
  if(s.wait&&!TOUR.replay&&s.wait()){tourGo(TOUR.i+1);return;}
  const ring=TOUR.el.querySelector(".tour-ring"),card=TOUR.el.querySelector(".tour-card"),t=tourTarget(s),vw=innerWidth,vh=innerHeight;
  const tb=$("tabbar"),bottomGap=tb&&getComputedStyle(tb).position==="fixed"?tb.getBoundingClientRect().height+8:12;
  if(!t){ring.hidden=true;TOUR.el.classList.add("center");card.style.top=card.style.left="";return;}
  TOUR.el.classList.remove("center");ring.hidden=false;
  const r=t.getBoundingClientRect(),pad=6;
  ring.style.cssText=`top:${r.top-pad}px;left:${r.left-pad}px;width:${r.width+pad*2}px;height:${r.height+pad*2}px`;
  const cw=Math.min(360,vw-24),ch=card.offsetHeight||180;card.style.width=cw+"px";
  // below the target, else above it, else (a target taller than the screen) pinned to the bottom of the screen
  let top=r.bottom+14;if(top+ch>vh-bottomGap)top=r.top-14-ch;if(top<10)top=vh-bottomGap-ch;
  card.style.top=Math.round(top)+"px";card.style.left=Math.round(Math.max(12,Math.min(vw-cw-12,r.left+r.width/2-cw/2)))+"px";
}
function tourEnd(skipped){
  TOUR.on=false;cancelAnimationFrame(TOUR.raf);if(TOUR.el)TOUR.el.hidden=true;
  if(!TOUR.replay){tourSave({i:null,done:Date.now(),skipped:skipped?1:0});
    const seen=guideSeen();["quest","boss","pet","safe","show","xp"].concat(tourSteps().some(s=>s.id==="party")?["party"]:[]).forEach(k=>seen[k]=1);savePrefs();}
  else TOUR.dismissed=true;
  if(skipped&&!TOUR.replay)toast("Tour skipped. Replay it any time from Settings → Field guide.");
  guideAt=Date.now();
}
function renderGuide(){
  const el=$("guideBox");if(!el)return;const q=(ui.guideQ||"").trim().toLowerCase();
  if(!el.dataset.wired){el.dataset.wired="1";
    el.innerHTML=`<div class="guide-btns" style="margin:0 0 10px"><button class="btn gold sm" type="button" id="guideTour">▶ Replay the tour</button><button class="btn ghost sm" type="button" id="guideReset">Show the cards again</button></div>
      <input class="guide-q" id="guideQ" type="text" inputmode="search" placeholder="Search: mana, rivals, poison…" aria-label="Search the field guide"><div class="guide-list" id="guideList"></div>`;
    $("guideTour").onclick=()=>{closeGear&&closeGear();setTimeout(()=>tourStart(true,0),200);};
    $("guideQ").oninput=e=>{ui.guideQ=e.target.value;renderGuide();};
    $("guideReset").onclick=()=>{prefs.guide={};prefs.guideInit=1;savePrefs();guideAt=0;toast("Field guide cards will show again as you meet each system.");};}
  const list=GUIDE.filter(g=>!q||(g.t+" "+g.line+" "+g.more).toLowerCase().includes(q));
  $("guideList").innerHTML=list.length?list.map(g=>`<details class="guide-it" id="guide-${g.id}"><summary><b>${esc(g.t)}</b></summary><p>${esc(g.line)}</p><p class="muted">${esc(g.more)}</p></details>`).join(""):`<div class="muted">Nothing matches. The rules list below covers the numbers.</div>`;
}
/* ---------- Push notifications ----------
   Notifications that arrive with The Crawl closed: an evening reminder (overdue quests, a rival who'll hit you
   overnight, a streak about to end; only on days with something to warn about) and party pings (chat, help
   requests). This device's subscription lives at data/users/<uid>/player/push/<deviceId>; tools/push/send.mjs,
   run every 15 minutes by a GitHub Action, reads those and sends. config/push holds the public key to subscribe
   with; until the Action has run once it doesn't exist, and this section says notifications aren't set up yet. */
const PUSH={key:null,checked:false,busy:false};
function devId(){if(!prefs.devId){prefs.devId=Math.random().toString(36).slice(2,12)+Date.now().toString(36);savePrefs();}return prefs.devId;}
const pushRef=()=>fb&&fb.user?fb.fs.doc(`data/users/${fb.user.uid}/player/push/${devId()}`):null;
const pushOk=()=>"serviceWorker" in navigator&&"PushManager" in window&&typeof Notification==="function";
async function pushKey(){if(PUSH.checked)return PUSH.key;PUSH.checked=true;
  try{const d=await fb.fs.doc("config/push").get();PUSH.key=d.exists&&d.data().vapid||null;}catch(e){PUSH.key=null;}return PUSH.key;}
const b64uBytes=s=>{const b=atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4));return Uint8Array.from(b,c=>c.charCodeAt(0));};
async function pushOn(){
  if(PUSH.busy)return;PUSH.busy=true;
  try{
    const key=await pushKey();if(!key){toast("Notifications aren't switched on for The Crawl yet. Ask Mat.","bad");return;}
    const perm=Notification.permission==="granted"?"granted":await Notification.requestPermission();
    if(perm!=="granted"){toast("Notifications are blocked for The Crawl. Allow them in your browser or phone settings, then try again.","bad");return;}
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uBytes(key)});
    prefs.push={evening:true,party:true,hour:(prefs.push&&prefs.push.hour)||19};savePrefs();
    await pushRef().set({sub:JSON.stringify(sub),tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",hour:prefs.push.hour,evening:true,party:true,
      partyCode:player.party&&player.party.code||null,active:Date.now(),at:Date.now()},{merge:true});
    toast("Notifications on for this device. You'll get an evening heads-up and party pings, even with The Crawl closed.");
  }catch(e){console.warn("push",e);toast("Couldn't turn notifications on here. "+(isIOS()&&!isInstalled()?"On iPhone, install The Crawl to your home screen first.":"Try again in a moment."),"bad");}
  finally{PUSH.busy=false;renderPushCtl();}
}
/* Self-heal, once per session (v3.27.0): the push job drops a device whose subscription stopped working (gone, or made
   with an old key). If notifications are on here but the record has no subscription, or ours was made with another
   key, quietly subscribe again. Needs the permission already granted; never prompts. */
let pushHealed=false;
async function pushHeal(){
  if(pushHealed||!prefs.push||!pushOk()||Notification.permission!=="granted"||!fb||!fb.user)return;pushHealed=true;
  try{
    const key=await pushKey();if(!key)return;const r=pushRef();const snap=await r.get();
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    const own=sub&&sub.options&&sub.options.applicationServerKey?btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""):null;
    const stale=sub&&own&&own!==key;
    if(snap.exists&&snap.data().sub&&sub&&!stale)return;
    if(stale){try{await sub.unsubscribe();}catch(e){}sub=null;}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uBytes(key)});
    const pp=prefs.push;
    await r.set({sub:JSON.stringify(sub),tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",hour:pp.hour||19,evening:pp.evening!==false,party:pp.party!==false,habits:pp.habits!==false,
      partyCode:player.party&&player.party.code||null,active:Date.now(),at:Date.now()},{merge:true});
    pushSumKey=""; // write the reminder summary to the fresh record too
  }catch(e){console.warn("pushHeal",e);}
}
async function pushOff(){
  try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();}catch(e){}
  try{const r=pushRef();if(r)await r.delete();}catch(e){}
  prefs.push=null;savePrefs();renderPushCtl();toast("Notifications off for this device.");
}
function pushSet(o){prefs.push=Object.assign({},prefs.push,o);savePrefs();const r=pushRef();if(r)r.set(o,{merge:true}).catch(()=>{});renderPushCtl();}
// Keeps the server's copy current: time zone, party, and when you last had the app open (so it doesn't ping you about
// messages you've already seen). At most every 2 minutes, only while the app is on screen.
let pushSeenAt=0;
/* Reminder summary (v3.27.0). The push job used to read every crawler's whole save and quest list every 15 minutes,
   which on Firebase's free plan could use up the day's reads. Now each device keeps a small summary on its own push
   record (field rs) and the job reads only that: overdue/due-today counts by date, open habits with reminder times,
   streak and rival. Written when it changes (a few seconds after the change settles) and when you leave the app. */
let pushSumKey="",pushSumTimer=null;
function reminderSummary(){
  const dues={};for(const t of tasks)if(!t.done&&!t.habit&&t.due)dues[t.due]=(dues[t.due]||0)+1;
  const hab=tasks.filter(t=>!t.done&&t.habit&&t.rec&&t.habit.at&&t.due).slice(0,20)
    .map(t=>({id:t.id,t:String(t.title||"").slice(0,60),at:t.habit.at,due:t.due,ch:t.chain||0}));
  return {v:1,dues,hab,streak:player.streak||0,last:player.lastDoneDate||null,rival:player.rival&&player.rival.n?String(player.rival.n).slice(0,40):null};
}
function pushSummary(now){
  if(!prefs.push||!fb||!fb.user||!loadedP||!loadedT||!playerExists)return;
  let sum;try{sum=reminderSummary();}catch(e){return;}
  const k=JSON.stringify(sum);if(k===pushSumKey)return;
  clearTimeout(pushSumTimer);
  const write=()=>{pushSumTimer=null;const r=pushRef();if(!r)return;pushSumKey=k;r.set({rs:Object.assign(sum,{at:Date.now()})},{merge:true}).catch(()=>{pushSumKey="";});};
  if(now)write();else pushSumTimer=setTimeout(write,4000);
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")try{pushSummary(true);}catch(e){}});
function pushTouch(){
  if(!prefs.push||!fb||!fb.user||document.visibilityState!=="visible"||Date.now()-pushSeenAt<12e4)return;pushSeenAt=Date.now();
  if(!pushHealed&&loadedP)pushHeal();
  const r=pushRef();if(r)r.set({active:Date.now(),tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",partyCode:player.party&&player.party.code||null},{merge:true}).catch(()=>{});
}
function renderPushCtl(){
  const el=$("pushCtl");if(!el)return;const on=!!prefs.push;
  if(!pushOk()){el.innerHTML=`<div class="muted" style="font-size:14px">${isIOS()&&!isInstalled()?"On iPhone, notifications work once The Crawl is installed to your home screen (see Install the app below), then turn them on here from the installed app.":"This browser can't receive notifications."}</div>`;return;}
  if(!fb||!fb.user){el.innerHTML=`<div class="muted" style="font-size:14px">Sign in to turn on notifications.</div>`;return;}
  const h=(prefs.push&&prefs.push.hour)||19,hrs=[16,17,18,19,20,21,22];
  el.innerHTML=on?`<div style="font-size:14px">🔔 On for this device, even with The Crawl closed.</div>
      <label class="sndrow"><input type="checkbox" id="pushEve"${prefs.push.evening!==false?" checked":""}> Evening heads-up at <select id="pushHour" style="width:auto">${hrs.map(x=>`<option value="${x}"${x===h?" selected":""}>${x>12?x-12:x} pm</option>`).join("")}</select></label>
      <div class="muted" style="font-size:14px">Only on days with something to warn you about: overdue quests, a rival who'll hit you overnight, a streak about to end.</div>
      <label class="sndrow"><input type="checkbox" id="pushHab"${prefs.push.habits!==false?" checked":""}> Habit reminders</label>
      <div class="muted" style="font-size:14px">At the time you set on each habit, if it isn't done yet.</div>
      <label class="sndrow"><input type="checkbox" id="pushParty"${prefs.push.party!==false?" checked":""}> Party messages and help requests</label>
      <div class="muted" style="font-size:14px">Can take up to about 15 minutes to arrive.</div>
      <button class="btn ghost sm" type="button" id="pushOffBtn">Turn off on this device</button>`
    :`<div class="muted" style="font-size:14px">Get an evening heads-up when something's about to hit you, and party pings, even with The Crawl closed.${isIOS()&&!isInstalled()?" On iPhone, install The Crawl to your home screen first.":""}</div>
      <button class="btn gold" type="button" id="pushOnBtn">🔔 Turn on notifications</button>`;
  const b=$("pushOnBtn");if(b)b.onclick=pushOn;const o=$("pushOffBtn");if(o)o.onclick=pushOff;
  const e=$("pushEve");if(e)e.onchange=()=>pushSet({evening:e.checked});
  const pp=$("pushParty");if(pp)pp.onchange=()=>pushSet({party:pp.checked});
  const ph=$("pushHab");if(ph)ph.onchange=()=>pushSet({habits:ph.checked});
  const hh=$("pushHour");if(hh)hh.onchange=()=>pushSet({hour:+hh.value});
}
/* ---------- Install ----------
   The Crawl can already be added to a home screen (it opens full screen and works offline); this tells players so.
   Android and desktop Chrome get a real Install button; iPhone gets the Share → Add to Home Screen steps.
   Phones in a browser get one gentle nudge (after a few quests, at most three times, two weeks apart). */
let installEvt=null;
const isInstalled=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;}catch(e){return false;}};
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;renderInstallCtl();});
addEventListener("appinstalled",()=>{installEvt=null;prefs.installed=Date.now();savePrefs();renderInstallCtl();toast("The Crawl is on your home screen. Open it from there for the full-screen version.");});
function doInstall(){
  if(installEvt){const e=installEvt;installEvt=null;e.prompt();e.userChoice.then(()=>renderInstallCtl()).catch(()=>{});return;}
  openGear();setTimeout(()=>{const c=$("installCtl");if(c&&c.scrollIntoView)c.scrollIntoView({behavior:"smooth",block:"center"});},150);
}
function installSteps(){return isIOS()?`In Safari, tap the <b>Share</b> button (the square with an arrow), then <b>Add to Home Screen</b>, then <b>Add</b>. (In Chrome on iPhone: the Share button at the top right, then Add to Home Screen.)`
  :`Open your browser's menu (⋮ or ⋯) and choose <b>Install app</b> or <b>Add to Home screen</b>.`;}
function renderInstallCtl(){
  const el=$("installCtl");if(!el)return;
  if(isInstalled()){el.innerHTML=`<div class="muted" style="font-size:14px">✔ You're using the installed app.</div>`;return;}
  el.innerHTML=`<div class="muted" style="font-size:14px">Put The Crawl on your home screen: it opens full screen with no browser bar, starts faster and works with no signal. Your save is the same either way.</div>
    ${installEvt?`<button class="btn gold" type="button" id="installBtn">Install The Crawl</button>`:`<div style="font-size:14px">${installSteps()}</div>`}`;
  const b=$("installBtn");if(b)b.onclick=doInstall;
}
function installNudge(){
  if(isInstalled()||innerWidth>860||!playerExists||(player.doneCount||0)<3)return;
  const n=prefs.installAsks||0;if(n>=3||(prefs.installAsk&&Date.now()-prefs.installAsk<14*864e5))return;
  if(REP.el||SHOWQ.busy||document.querySelector(".victory,.toast"))return;
  prefs.installAsks=n+1;prefs.installAsk=Date.now();savePrefs();
  toastH(`<b>Play it like an app</b> Add The Crawl to your home screen: full screen, faster, works with no signal.`,"",doInstall,installEvt?"Install":"Show me");
}
setTimeout(()=>{try{installNudge();}catch(e){}},45000);
/* Returning players hear about a new version once; first-timers just start on the current one. */
function changelogCheck(){
  if(!prefs.seenVer){prefs.seenVer=APP_VERSION;savePrefs();return;}
  if(verNum(APP_VERSION)>verNum(prefs.seenVer)&&!ui.verToasted){ui.verToasted=true;const c=CHANGELOG[0];
    setTimeout(()=>toast(`<b>Updated to v${c.v}: ${esc(c.t)}.</b> See what changed in Settings.`,"quest",()=>openGear(),"What's new"),1800);}
}
/* Settings sections (v3.30.0): a row of section buttons and a search box over the same panels. */
const SET_GROUPS=[["all","All"],["quests","Quests"],["look","Look & sound"],["alerts","Alerts"],["account","Account"],["help","Help"]];
const SET_OF={"Quest auto-sort":"quests","After a quest":"quests","Look":"look","Table effects":"look","Sound":"look","Install the app":"look","Notifications":"alerts",
  "Account":"account","Backup":"account","Google Calendar":"account","What's new":"help","Field guide":"help","How the show works":"help"};
function settingsNav(){const dlg=document.querySelector("#gearWrap .geardlg");if(!dlg||dlg.querySelector(".setnav"))return;
  const nav=document.createElement("div");nav.className="setnav";
  nav.innerHTML=`<label class="sr" for="setFind">Search settings</label><input type="search" id="setFind" placeholder="Search settings and help" autocomplete="off">
    <div class="pt-seg" role="tablist" aria-label="Settings sections">${SET_GROUPS.map(([k,n])=>`<button type="button" role="tab" data-sg="${k}" aria-selected="${k==="all"}" class="${k==="all"?"on":""}">${n}</button>`).join("")}</div>`;
  dlg.querySelector(".gearhead").after(nav);
  const secs=()=>[...dlg.querySelectorAll(":scope > section.panel, :scope > details.panel")];
  secs().forEach(x=>x.dataset.sg=SET_OF[x.getAttribute("aria-label")]||"help");
  let grp="all";
  const apply=()=>{const q=nav.querySelector("input").value.trim().toLowerCase();
    secs().forEach(x=>{x.hidden=!((grp==="all"||x.dataset.sg===grp)&&(!q||x.textContent.toLowerCase().includes(q)));});};
  nav.querySelector("input").oninput=apply;
  nav.querySelectorAll("[data-sg]").forEach(b=>b.onclick=()=>{grp=b.dataset.sg;nav.querySelectorAll("[data-sg]").forEach(x=>{x.classList.toggle("on",x===b);x.setAttribute("aria-selected",x===b);});apply();});
}
function openGear(){const g=$("gearWrap");if(!g)return;try{settingsNav();}catch(e){console.error(e);}renderChangelog(true);for(const f of [renderGcalCtl,renderShowCtl,renderModeCtl,renderFxCtl,renderInstallCtl,renderGuide,renderPushCtl])try{f();}catch(e){console.error("settings",f.name,e);}try{if(playerExists){if(!RP.list&&!RP.loading)rpLoad();else renderBackup();}}catch(e){}g.hidden=false;const c=$("gearClose");if(c)c.focus();
  if(prefs.seenVer!==APP_VERSION){setTimeout(()=>{prefs.seenVer=APP_VERSION;savePrefs();const b=$("gearBtn");if(b)b.classList.remove("hasnew");},400);}}
function closeGear(){const g=$("gearWrap");if(g)g.hidden=true;const b=$("gearBtn");if(b)b.focus();}
