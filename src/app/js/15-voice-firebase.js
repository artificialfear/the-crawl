/* ---------- Voice (v3.24.0) ----------
   🎤 next to Add: listens once (browser speech recognition; Chrome on Android sends the audio to Google to transcribe).
   A question ("what's due today?", "what's next?", "anything overdue?") gets read out by the announcer's voice and
   shown on a sheet. Anything else becomes a new quest, parsed exactly like typing it ("call mom tomorrow 15 minutes"),
   added straight away with an Undo. */
const VOICE={rec:null,on:false};
const SpeechRec=window.SpeechRecognition||window.webkitSpeechRecognition||null;
function voiceIsQuestion(t){
  t=t.toLowerCase().replace(/[?.!,]/g,"").trim();
  if(/^(what'?s|whats|what is|what are|what do i|what should i|what have i|what else|anything|is there anything|how many|do i have|have i got|which)\b/.test(t))return true;
  if(/^what\b/.test(t)&&/\b(due|left|next|overdue|late|habits?|today|tonight|quests?|list|board|to ?dos?|plan)\b/.test(t))return true;
  return /^(read|tell me|list|show me|give me)\s+(me\s+)?(my|what|the|today'?s)\s+(list|quests?|board|to ?dos?|due|overdue|next|day|plan)/.test(t)||/^(my|today'?s) (list|quests|plan)$/.test(t);
}
/* Strip the lead-in people naturally say before a quest. */
function voiceQuestTitle(t){
  t=String(t||"").trim().replace(/[.!]+$/,"");
  t=t.replace(/^(?:ok(?:ay)?\s+|hey\s+|so\s+)?(?:please\s+)?(?:add (?:a )?(?:new )?quest(?: to)?|add (?:a )?(?:task|reminder)(?: to)?|new quest|quest|add|remind me to|i need to|i have to|i've got to|i gotta|i should)\s*[:,]?\s+/i,"");
  return t.charAt(0).toUpperCase()+t.slice(1);
}
const vJoin=a=>a.length<2?(a[0]||""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
const vSay=(a,max)=>{const n=a.slice(0,max||4).map(t=>t.title);return vJoin(a.length>(max||4)?n.concat(`${a.length-(max||4)} more`):n);};
/* Your board for today: overdue (oldest first), due today, habits still to do, then everything else with no date. */
function voiceBoard(){
  const td=today(),open=tasks.filter(t=>!t.done&&!isResting(t));
  const od=open.filter(t=>isLate(t,td)).sort((a,b)=>(a.due||"").localeCompare(b.due||""));
  const dt=open.filter(t=>!t.habit&&t.due===td&&!isLate(t,td));
  const hb=open.filter(t=>t.habit&&t.due&&t.due<=td&&t.lastDone!==td);
  const later=open.filter(t=>!t.habit&&(!t.due||t.due>td)).sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999")||(a.created||0)-(b.created||0));
  return {od,dt,hb,later};
}
function voiceAnswer(q,quiet){
  const t=q.toLowerCase(),B=voiceBoard(),parts=[];let kind="today";
  if(/overdue|late|behind/.test(t))kind="overdue";else if(/\bnext\b|should i|first|start/.test(t))kind="next";else if(/habit/.test(t))kind="habits";
  if(kind==="next"){const nx=B.od[0]||B.dt[0]||B.hb[0]||B.later[0];
    if(!nx)parts.push("Nothing on the board. Add a quest, or enjoy the silence while it lasts.");
    else{parts.push(`Next up: ${nx.title}.`);const rest=B.od.length+B.dt.length+B.hb.length-1;if(B.od[0]===nx)parts.push(`It's overdue.`);if(rest>0)parts.push(`${rest} more for today after that.`);}}
  else if(kind==="overdue")parts.push(B.od.length?`${B.od.length} overdue: ${vSay(B.od)}.`:"Nothing overdue. The dungeon is almost disappointed.");
  else if(kind==="habits")parts.push(B.hb.length?`${B.hb.length} habit${B.hb.length===1?"":"s"} left today: ${vSay(B.hb)}.`:"Every habit's done today. Your creatures are fed.");
  else{if(B.od.length)parts.push(`${B.od.length} overdue: ${vSay(B.od)}.`);
    if(B.dt.length)parts.push(`${B.dt.length} due today: ${vSay(B.dt)}.`);
    if(B.hb.length)parts.push(`${B.hb.length} habit${B.hb.length===1?"":"s"} left: ${vSay(B.hb)}.`);
    if(!parts.length)parts.push(B.later.length?`Nothing due today. Next on the board: ${B.later[0].title}.`:"Your board is empty. Suspicious.");}
  const said=parts.join(" ");
  if(!quiet&&prefs.sound!==false)announce(said,true);
  const li=(a,h)=>a.length?`<div class="vsec"><span class="label">${h}</span><ul class="vlist">${a.map(x=>`<li>${esc(x.title)}${x.due&&x.due!==today()&&!x.habit?` <span class="muted">· ${esc(fmtDue(x.due))}</span>`:""}</li>`).join("")}</ul></div>`:"";
  const body=li(B.od,"Overdue")+li(B.dt,"Due today")+li(B.hb,"Habits left today")+(kind==="next"||!(B.od.length+B.dt.length+B.hb.length)?li(B.later.slice(0,5),"Coming up"):"");
  const ov=document.createElement("div");ov.className="hbwrap";ov.id="voiceWrap";
  ov.innerHTML=`<div class="hbdlg histdlg" role="dialog" aria-modal="true" aria-label="Your board"><div class="hbhead"><span class="hist-ic" aria-hidden="true">🎤</span><div><b>${quiet?esc(q):`“${esc(q)}”`}</b><span>${esc(said)}</span></div><button class="btn ghost sm" type="button" data-hx aria-label="Close">✕</button></div>
    ${body?`<div class="hist-list">${body}</div>`:""}<div class="rep-foot"><button class="btn gold" type="button" data-hx>Got it</button></div></div>`;
  const old=$("voiceWrap");if(old)old.remove();document.body.appendChild(ov);
  const close=()=>{ov.remove();document.removeEventListener("keydown",onKey);try{speechSynthesis.cancel();voStop();}catch(e){}};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{if(e.target===ov||e.target.closest("[data-hx]"))close();});
  return said;
}
function voiceAdd(text){
  const title=voiceQuestTitle(text);if(!title)return;
  const i=$("q-title");i.value=title;i.dispatchEvent(new Event("input",{bubbles:true}));
  const n0=tasks.length;ui.voiceAdding=true;try{$("addForm").requestSubmit();}finally{ui.voiceAdding=false;}i.blur();
  const id=tasks.length>n0?ui.lastAdded:null,t=id&&tasks.find(x=>x.id===id);
  if(!t){toast(`Couldn't add “${title}”. It's in the box: fix it and tap Add.`,"bad");i.value=title;i.focus();return;}
  toast(`🎤 Added “${t.title}”`,"",()=>{tasks=tasks.filter(x=>x.id!==id);store.deleteTask(id).catch(writeFailed);render();toast("Removed.");},"Undo");
}

/* Finishing by voice (v3.25.0): "done with the dishes", "finished laundry", "I called the dentist", "mark taxes done".
   ("finish X" and "complete X" are left alone: that's how people say a new quest.) voiceDoneTarget pulls out what was finished; voiceMatch scores open quests by shared words (light stemming, minus
   filler words). A clear winner is finished exactly like tapping its ✓ (same undo bar); otherwise a sheet asks which. */
const VSTOP=new Set("a an the my to of for and with on in at up out off this that it is was i just now all some do done".split(" "));
const vStem=w=>w.replace(/'s$/,"").replace(/(ies)$/,"y").replace(/(ing|ed|es|s)$/,"").replace(/(.)\1$/,"$1");
const vWords=s=>String(s||"").toLowerCase().replace(/[^a-z0-9' ]+/g," ").split(/\s+/).filter(w=>w&&!VSTOP.has(w)).map(vStem).filter(Boolean);
function voiceDoneTarget(t){
  t=String(t||"").toLowerCase().replace(/[.!?]+$/,"").trim();
  let m=t.match(/^(?:ok(?:ay)?\s+|so\s+)?(?:i(?:'m| am)?\s+)?(?:just\s+)?(?:done with|done|finished(?: with)?|completed|knocked out|crossed off|check(?:ed)? off|tick(?:ed)? off)\s+(.+)$/);
  if(m)return m[1];
  m=t.match(/^mark\s+(.+?)\s+(?:as\s+)?(?:done|complete|completed|finished)$/);if(m)return m[1];
  m=t.match(/^(.+?)\s+(?:is|are)\s+(?:done|finished|complete)$/);if(m)return m[1];
  m=t.match(/^i\s+(?:just\s+)?(called|emailed|texted|cleaned|washed|did|paid|took|fed|walked|watered|folded|vacuumed|mowed|bought|sent|finished|fixed|wrote|read|practiced|cooked|made)\s+(.+)$/);
  if(m)return (({called:"call",emailed:"email",texted:"text",cleaned:"clean",washed:"wash",did:"",paid:"pay",took:"take",fed:"feed",walked:"walk",watered:"water",folded:"fold",
    vacuumed:"vacuum",mowed:"mow",bought:"buy",sent:"send",finished:"",fixed:"fix",wrote:"write",read:"read",practiced:"practice",cooked:"cook",made:"make"})[m[1]]+" "+m[2]).trim();
  return null;
}
function voiceMatch(what){
  const q=vWords(what);if(!q.length)return [];
  return tasks.filter(t=>!t.done&&!isResting(t)).map(t=>{const w=vWords(t.title);if(!w.length)return null;
    const hit=q.filter(x=>w.some(y=>y===x||(x.length>3&&y.startsWith(x))||(y.length>3&&x.startsWith(y)))).length;
    return {t,sc:hit/Math.max(q.length,Math.min(w.length,q.length+1))};}).filter(x=>x&&x.sc>0).sort((a,b)=>b.sc-a.sc);
}
function voiceFinishQuest(t){
  setTab("quests");render();
  const b=document.querySelector(`.quest[data-id="${t.id}"] [data-done]`);
  if(b){b.scrollIntoView({block:"center"});b.click();}else completeQuest(t.id,t.est,false);
}
function voiceFinish(what,heard){
  const ms=voiceMatch(what);
  if(ms.length&&ms[0].sc>=.5&&(!ms[1]||ms[0].sc-ms[1].sc>=.2)){voiceFinishQuest(ms[0].t);return ms[0].t;}
  const opts=ms.filter(x=>x.sc>=.25).slice(0,4);
  if(!opts.length){toast(`🎤 Couldn't find “${what}” on your board.`,"",()=>{const i=$("q-title");i.value=voiceQuestTitle(what);i.dispatchEvent(new Event("input",{bubbles:true}));i.focus();},"Add it");return null;}
  const ov=document.createElement("div");ov.className="hbwrap";ov.id="voiceWrap";
  ov.innerHTML=`<div class="hbdlg histdlg" role="dialog" aria-modal="true" aria-label="Which quest?"><div class="hbhead"><span class="hist-ic" aria-hidden="true">🎤</span><div><b>“${esc(heard)}”</b><span>Which one did you finish?</span></div><button class="btn ghost sm" type="button" data-hx aria-label="Close">✕</button></div>
    <div class="hist-list">${opts.map((x,i)=>`<button type="button" class="hist-item vpick" data-vp="${i}">${esc(x.t.title)}</button>`).join("")}</div>
    <div class="rep-foot"><button class="btn ghost" type="button" data-hx>None of these</button></div></div>`;
  const old=$("voiceWrap");if(old)old.remove();document.body.appendChild(ov);
  const close=()=>{ov.remove();document.removeEventListener("keydown",onKey);};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{const p=e.target.closest("[data-vp]");if(p){const t=opts[+p.dataset.vp].t;close();voiceFinishQuest(t);return;}
    if(e.target===ov||e.target.closest("[data-hx]"))close();});
  return null;
}
function voiceHandle(text){text=String(text||"").trim();if(!text)return;if(voiceIsQuestion(text)){voiceAnswer(text);return;}
  const d=voiceDoneTarget(text);if(d){voiceFinish(d,text);return;}voiceAdd(text);}
function voiceStop(){VOICE.on=false;const b=$("micBtn");if(b){b.classList.remove("on");b.setAttribute("aria-pressed","false");}
  const i=$("q-title");if(i&&i.dataset.ph){i.placeholder=i.dataset.ph;delete i.dataset.ph;}}
function voiceStart(){
  if(!SpeechRec)return;
  if(VOICE.on){try{VOICE.rec.stop();}catch(e){}return;}
  try{speechSynthesis.cancel();voStop();}catch(e){}
  const r=new SpeechRec();VOICE.rec=r;r.lang=navigator.language||"en-US";r.interimResults=true;r.maxAlternatives=1;r.continuous=false;
  const i=$("q-title"),b=$("micBtn");let final="",got=false;
  i.dataset.ph=i.placeholder;i.placeholder="Listening… a quest, “done with …”, or “what's due?”";i.value="";
  VOICE.on=true;b.classList.add("on");b.setAttribute("aria-pressed","true");
  r.onresult=e=>{let interim="";final="";for(const res of e.results){if(res.isFinal)final+=res[0].transcript;else interim+=res[0].transcript;}
    i.value=(final||interim).trim();got=true;};
  r.onerror=e=>{const m={"not-allowed":"Microphone blocked. Allow it for this app in your browser's site settings, then tap 🎤 again.","service-not-allowed":"Microphone blocked. Allow it for this app in your browser's site settings, then tap 🎤 again.",
      "no-speech":"Didn't hear anything. Tap 🎤 and try again.","network":"Voice needs an internet connection.","audio-capture":"No microphone found."}[e.error];
    if(m&&e.error!=="aborted")toast(m,e.error==="no-speech"?"":"bad");got=false;final="";};
  r.onend=()=>{voiceStop();const t=(final||(got?i.value:"")).trim();i.value="";if(t)voiceHandle(t);};
  try{r.start();}catch(e){voiceStop();}
}
function initVoice(){const b=$("micBtn");if(!b||!SpeechRec)return;b.hidden=false;
  // Start on pointerdown and keep focus where it is: tapping 🎤 from the quest box would otherwise fold the add box
  // (focusout) and slide the button out from under the finger before the click lands. Keyboard Enter/Space still clicks.
  b.addEventListener("pointerdown",e=>{if(e.button)return;e.preventDefault();voiceStart();});
  b.addEventListener("click",e=>{if(e.detail===0)voiceStart();});}

/* ---------- Firebase backend (the GitHub Pages build) ----------
   The hosted build sets window.CRAWL_FB to the Firebase web config and loads the Firebase compat SDK.
   fbDb wraps Firestore in the same small doc/collection/onSnapshot shape remoteStore already uses, so the
   save logic (revision guards included) is shared. Each document stores the save as one JSON string ("j"):
   Firestore rejects nested arrays and some keys the game uses, and a string round-trips exactly.
   Writes resolve as soon as Firestore has them locally (it keeps them across reloads and sends them when
   online), so a phone with no signal never blocks later saves behind one that hasn't reached the server. */
let fb=null;
function fbDb(fs){
  const ser=d=>Object.assign({_rev:d._rev||0},typeof d._base==="number"?{b:d._base}:{},d._tok?{_tok:d._tok,bt:d._bt||null}:{},{j:JSON.stringify(d),at:firebase.firestore.FieldValue.serverTimestamp()});
  const de=s=>{const v=s.data();if(!v)return undefined;if(typeof v.j!=="string")return v;try{return JSON.parse(v.j);}catch(e){return undefined;}};
  const wrap=s=>({id:s.id,exists:s.exists,data:()=>de(s),metadata:s.metadata});
  const fire=(p,path)=>{syncTrack(p);p.catch(e=>writeFailed(e,path));return Promise.resolve();};
  const docRef=path=>{const r=fs.doc(path);return {path,id:r.id,
    trySet:d=>r.set(ser(d)), // no error popup: the caller handles failure (restore points)
    tryDelete:()=>r.delete(),
    // accepts Firestore's optional options object first: onSnapshot(opts, next, err) or onSnapshot(next, err)
    onSnapshot:(a,b,c)=>typeof a==="function"?r.onSnapshot(s=>a(wrap(s)),b):r.onSnapshot(a||{},s=>b(wrap(s)),c),
    set:d=>fire(r.set(ser(d)),path),
    delete:()=>fire(r.delete(),path),
    collection:c=>colRef(path+"/"+c)};};
  const colRef=path=>{const r=fs.collection(path);return {path,
    doc:id=>docRef(path+"/"+id),
    onSnapshot:(next,err)=>r.onSnapshot(s=>next({docs:s.docs.map(wrap),size:s.size,empty:s.empty}),err),
    list:()=>r.get().then(s=>s.docs.map(wrap))};};
  return {doc:docRef,collection:colRef};
}
function signInGate(auth){
  return new Promise(resolve=>{
    const g=document.createElement("div");g.className="signin";g.id="signinGate";
    g.innerHTML=`<div class="signcard"><h1>The <span>Crawl</span></h1>
      <p class="tag">Your to-do list is a dungeon. The whole galaxy is watching.</p>
      <button class="btn gold" type="button" id="signinBtn">Sign in with Google</button>
      <p class="muted" id="signinMsg">Your save follows your Google account, so you can switch between your computer and phone.</p></div>`;
    document.body.appendChild(g);
    const msg=t=>{$("signinMsg").textContent=t;};
    $("signinBtn").onclick=async()=>{
      const prov=new firebase.auth.GoogleAuthProvider();prov.setCustomParameters({prompt:"select_account"});
      try{await auth.signInWithPopup(prov);}
      catch(e){const c=e&&e.code||"";
        if(c==="auth/popup-blocked"||c==="auth/operation-not-supported-in-this-environment"){try{await auth.signInWithRedirect(prov);}catch(e2){msg("Couldn't open Google sign-in. Allow pop-ups for this site and try again.");}}
        else if(c==="auth/popup-closed-by-user"||c==="auth/cancelled-popup-request")msg("Sign-in was closed. Tap the button to try again.");
        else if(c==="auth/unauthorized-domain")msg("This web address isn't on the app's sign-in list yet. Ask Mat to add it in Firebase.");
        else msg("Sign-in didn't work ("+(c||"error")+"). Check your connection and try again.");}
    };
    const un=auth.onAuthStateChanged(u=>{if(u){un();g.remove();resolve(u);}});
  });
}
async function fbBoot(){
  const cfg=window.CRAWL_FB;if(!cfg||!window.firebase)return null;
  firebase.initializeApp(cfg);
  const auth=firebase.auth(),fs=firebase.firestore();
  if(window.CRAWL_EMU){auth.useEmulator(window.CRAWL_EMU.auth);fs.useEmulator(window.CRAWL_EMU.host,window.CRAWL_EMU.port);}
  try{await fs.enablePersistence({synchronizeTabs:true});}catch(e){} // private windows and old browsers: online-only
  try{await auth.getRedirectResult();}catch(e){}
  let u=await new Promise(res=>{const un=auth.onAuthStateChanged(x=>{un();res(x);});});
  if(!u)u=await signInGate(auth);
  fb={auth,fs,user:u};
  const net=()=>{if(navigator.onLine)setSync("ok","Synced to your account");else setSync("local","Offline. Saves will sync when you reconnect");};
  window.addEventListener("online",net);window.addEventListener("offline",net);
  return {db:fbDb(fs),uid:u.uid,net};
}
async function signOut(){
  if(!fb)return;
  // Don't wipe this device while saves are still on their way (v3.27.0): give them up to 8 s, then ask.
  if(SYNCQ.n>0||!navigator.onLine){
    toast("Finishing your last saves before signing out…");
    let ok=false;try{ok=await Promise.race([fb.fs.waitForPendingWrites().then(()=>true),new Promise(r=>setTimeout(()=>r(false),8000))]);}catch(e){}
    if(!ok&&!confirm("Some changes haven't reached your account yet (no connection?). Sign out anyway and lose them?"))return;
  }
  try{await fb.auth.signOut();}catch(e){}
  try{await fb.fs.terminate();await fb.fs.clearPersistence();}catch(e){} // leave nothing behind on a shared computer
  location.reload();
}
function renderAccount(){
  const el=$("account");if(!el)return;
  const sec=el.closest("section");
  if(!fb){if(sec)sec.hidden=true;return;}
  if(sec)sec.hidden=false;
  const u=fb.user;
  el.innerHTML=`<div class="muted" style="font-size:14px">Signed in as <b>${esc(u.displayName||"")}</b>${u.email?` (${esc(u.email)})`:""}. Your save follows this Google account on every device.</div>
    <div class="acts" style="margin-top:8px"><button class="btn" type="button" id="signOutBtn">Sign out</button></div>
    <div class="muted" style="font-size:14px">Signing out also clears the offline copy from this device, so it's safe on a shared computer.</div>`;
  $("signOutBtn").onclick=signOut;
}

/* ---------- Party mode (hosted build) ----------
   Up to six crawlers share a party. Firestore layout (rules in firestore.rules):
     parties/{code}            {name, owner, members:[uid], created}
     parties/{code}/cards/{uid} each member's public card: level, floor, streak, look, quests cleared per day, raid damage.
                               Written only by that member. Quest titles never leave the player's own save.
     parties/{code}/feed/{id}   party moments (level ups, big loot, floors, raids, nudges) with cheers.
   Party buff: if every active member cleared a quest yesterday, everyone gets +10% XP today.
   Weekly party boss: HP scales with party size; each member's damage is the XP they earned that week.
   Each member writes only their own damage total and the boss's HP is their sum, so no shared counter can race. */
const PARTY_MAX=6,PARTY_BUFF=.10,PARTY_HP_EACH=700,PARTY_MIA_DAYS=3;
/* Gathering Storm (raid weeks from Oct 12): raid damage only lands in the lair. Quests finished on the way there
   store half their damage as Charge, released in one hit when you arrive. Each crewmate in the lair with you adds
   10% (up to +50%). The raid boss has more HP, counted only for members who've been active this week. */
const STORM={from:"2026-10-12"},STORM_HP_EACH=1200,STORM_CHARGE=.5,STORM_CREW=.10,STORM_CREW_MAX=.5;
const stormOn=wk=>(wk||weekOf(today()))>=STORM.from;
/* Raid rework (weeks from Oct 19): no Charge at all, only lair hits count. The boss's HP is sized to the party's real
   output: RAID2.mul × the floor damage each active member dealt the week before (published on their card as rb[week],
   frozen when their week rolls over), never under RAID2.min per active member. Tuned so a party playing at last week's
   pace finishes it around Saturday. Once a member sees it fall the week is marked won (card rwin), so HP that grows
   when a late crewmate starts can't bring it back. */
const RAID2={from:"2026-10-19",mul:.55,min:3000};
const raid2=wk=>(wk||weekOf(today()))>=RAID2.from;
/* Raid auto-tune (v3.25.0). The multiplier isn't fixed any more: each week's is last week's, nudged by how last week's
   raid went. Fell early → tougher, fell late or survived → easier, aiming for a Saturday-midday kill (5.5 days in),
   never more than ±20% a week (RAID_TUNE). When it fell = the earliest time any member's device saw it dead
   (card rft[week], from player.raidSeen; the killer's device sees it at once). Every member publishes the multiplier
   they worked out (card rmul[week], from player.rmul) and everyone uses the one from the first member in the party
   list who has published one, so the whole party fights the same HP. */
const RAID_TUNE={from:"2026-11-02",target:5.5,step:.2,lo:.2,hi:1.6}; // weeks before `from` keep RAID2.mul (no mid-week change on deploy)
function raidKillAt(wk){let t=0;for(const uid of partyMembers()){const c=cardOf(uid),v=c&&c.rft&&+c.rft[wk];if(v>0&&(!t||v<t))t=v;}return t||0;}
/* How last week went, for the tune and the close-up: {kill (days into the week, or null), frac (damage / HP), factor}. */
function raidTuneFrom(prev,prevMul){
  let tot=0;for(const uid of partyMembers()){const c=cardOf(uid);if(!c)continue;tot+=c.wk===prev?(c.wkDmg||0):c.pwk===prev?(c.pwkDmg||0):0;}
  const hp=raidHpWith(prev,prevMul),kt=raidKillAt(prev),T=RAID_TUNE;
  const won=partyMembers().some(uid=>{const c=cardOf(uid);return c&&(c.rwin||[]).includes(prev);});
  const kill=kt?Math.max(.25,(kt-dayStartMs(prev))/864e5):null,frac=hp?tot/hp:0;
  if(kill==null&&(won||frac>=1))return {kill:null,frac,factor:1,unknown:true}; // it fell, but before kill times were kept: no change
  // Fell after `kill` days: scale HP so the same pace takes T.target days. Survived: what HP last week's pace would have
  // taken down by Saturday midday (that's always less, so this always eases off).
  const raw=kill!=null?T.target/kill:frac*T.target/7;
  return {kill,frac,factor:Math.max(1-T.step,Math.min(1+T.step,raw||1-T.step))};
}
/* One line for the raid close-up: how last week's result moved this week's HP. */
function raidTuneNote(wk){
  if(!raid2(wk)||wk<RAID_TUNE.from)return "From the week of Nov 2 it tunes itself each week, aiming for a Saturday kill.";
  const prev=addDays(wk,-7),f=raidTuneFrom(prev,raidMul(prev)),pct=Math.round((raidMul(wk)/raidMul(prev)-1)*100),dn=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  if(f.unknown)return "It tunes itself each week, aiming for a Saturday kill.";
  const how=f.kill!=null?`Last week's boss fell on ${dn[Math.min(6,Math.floor(f.kill))]}`:`Last week's boss survived with ${Math.max(0,Math.round((1-f.frac)*100))}% of its HP left`;
  return `${how}, so this week's is ${pct>0?pct+"% tougher":pct<0?(-pct)+"% easier":"the same"} (it tunes itself each week, aiming for a Saturday kill).`;
}
function raidMul(wk){
  if(!raid2(wk)||wk<RAID_TUNE.from)return RAID2.mul;
  const mem=partyMembers().slice();
  for(const uid of mem){const c=cardOf(uid),v=c&&c.rmul&&+c.rmul[wk];if(v>0)return v;}
  const prev=addDays(wk,-7);if(prev<addDays(weekOf(today()),-35))return RAID2.mul; // too far back to know: start fresh
  const pm=raidMul(prev),f=raidTuneFrom(prev,pm).factor;
  return Math.max(RAID_TUNE.lo,Math.min(RAID_TUNE.hi,Math.round(pm*f*1000)/1000));
}
const PARTY_BOSSES=[
  {n:"The Group Chat Hydra",art:"The Inbox Hydra",line:"Two hundred unread messages, and every head is asking if we're still on for Saturday."},
  {n:"Captain Rain Check",art:"Gorvak the Procrastinator",line:"He'll absolutely fight you. Just not this week. Maybe next week."},
  {n:"The Overcommitment Golem",art:"The Clutter Golem",line:"Built entirely out of things you said yes to."},
  {n:"Madame Maybe Later",art:"Lady Someday",line:"She clicked 'interested' on your entire life."},
  {n:"The Calendar Tyrant",art:"Duke Deadline",line:"Double-booked, triple-booked, and somehow still early."},
  {n:"The Couch Wyrm",art:"The Sloth Wyrm",line:"One more episode. One more episode. One more episode."},
  {n:"Lord Leftovers",art:"Baron Backlog",line:"Rules a kingdom of half-finished projects and mystery containers."},
  {n:"The Mist of Excuses",art:"The Fog of Maybe",line:"It has a reason. It always has a reason."}];
const HABIT_NUDGES=["Your habit's still waiting for today. Don't let the chain slip.","The habit egg is getting cold. Go check in.","One small thing left today: the habit. You've got this.","Chain check! Today's habit isn't done yet."];
const NUDGE_LINES=["The cameras are getting bored.","Your party is carrying you. Visibly.","One quest. Any quest. The audience is begging.",
  "The sponsors are asking where you went.","The party buff is on the line.","Even the loot goblins are worried about you."];
const PCODE="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let party=null;          // {code, doc, cards:{uid:card}, feed:[], unsub:[], ready}
let partyPubTimer=null,partyLastPub="";
const avCache=new Map();
const weekOf=d=>{const x=new Date(d+"T12:00:00");return addDays(d,-((x.getDay()+6)%7));};
function partyBossFor(wk){let h=7;for(const c of wk)h=(h*31+c.charCodeAt(0))>>>0;return PARTY_BOSSES[h%PARTY_BOSSES.length];}
/* ---------- Card close-ups ----------
   Tap any avatar or pet picture (your hero, crewmates, pets, a rival on your heels) to see it big, with its numbers.
   One dialog, filled by whoever opened it. */
function zoomCard(o){
  let w=$("zoomWrap");if(!w){w=document.createElement("div");w.id="zoomWrap";w.className="gearwrap";document.body.appendChild(w);w.addEventListener("click",e=>{if(e.target===w)closeZoom();});}
  w.innerHTML=`<div class="geardlg inspdlg zoomdlg${o.kind?" z-"+o.kind:""}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
    <div class="gearhead"><h2>${o.titleHTML||esc(o.title)}</h2><button class="btn ghost sm" type="button" id="zoomClose">Close</button></div>
    ${o.top&&o.top.length?`<div class="zoom-top">${o.top.map((a,i)=>`<button class="btn ${a.gold?"gold":"ghost"} sm" type="button" data-ztop="${i}">${esc(a.label)}</button>`).join("")}</div>`:""}
    <div class="zoom-art print">${o.art}</div>
    ${o.sub?`<p class="zoom-sub">${o.sub}</p>`:""}
    ${o.tiles&&o.tiles.length?`<div class="raid-stats">${o.tiles.map(([k,v])=>`<div><span class="label">${esc(k)}</span><b>${v}</b></div>`).join("")}</div>`:""}
    ${o.body||""}
    ${o.acts&&o.acts.length?`<div class="zoom-acts">${o.acts.map((a,i)=>`<button class="btn ${a.gold?"gold":"ghost"} sm" type="button" data-zact="${i}">${esc(a.label)}</button>`).join("")}</div>`:""}
  </div>`;
  $("zoomClose").onclick=closeZoom;
  w.querySelectorAll("[data-zact]").forEach(b=>b.onclick=()=>{const a=o.acts[+b.dataset.zact];closeZoom();a.fn();});
  w.querySelectorAll("[data-ztop]").forEach(b=>b.onclick=()=>{const a=o.top[+b.dataset.ztop];closeZoom();a.fn();});
  zoomSound();
}
function closeZoom(){const w=$("zoomWrap");if(w)w.remove();}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("zoomWrap"))closeZoom();});
const zbar=(f,cls)=>`<div class="bar ${cls||""}"><b style="width:${Math.max(0,Math.min(100,f*100)).toFixed(1)}%"></b></div>`;
/* You */
function zoomMe(){
  const p=player,li=levelInfo(p.xp||0),mx=maxHp(p),gx=gearFx(p),R=raceOf(p),K=classOf(p),a=activePet();
  const st=p.lastDoneDate===today()||p.lastDoneDate===addDays(today(),-1)?(p.streak||0):0;
  const stats=Object.keys(STATS).map(k=>`<div class="zstat"><span>${STATS[k].n}</span><b>Lv ${lvlOf(p,k)}</b>${zbar(statProg((p.stats||{})[k]||0))}</div>`).join("");
  const bon=[gx.xp?`+${Math.round(gx.xp*100)}% XP`:"",gx.dmg?`+${Math.round(gx.dmg*100)}% boss damage`:"",armorCut(p)?`overdue damage −${Math.round(armorCut(p)*100)}%`:"",gx.hp?`+${gx.hp} max HP`:"",gx.spd?`${Math.round(gx.spd*100)}% faster movement`:""].filter(Boolean);
  zoomCard({kind:"me",title:p.name,titleHTML:esc(p.name)+skullsOf(mySkulls()),art:avatarSVG(Object.assign({},wearing(p),p.look?{look:p.look}:{},rcLook(p),a?{pet:a.key,petSulk:petSulking()}:{},myMood())),
    sub:`${esc(titleFor(li.L))} · Level ${li.L}${R||K?` · ${[R,K].filter(Boolean).map(x=>esc(x.n)).join(" ")}`:""}`,
    tiles:[["HP",`${Math.round(p.hp)} / ${mx}`],["XP to next",`${li.need-li.into}`],["Gold",(p.gold||0).toLocaleString()],["Streak",st?`🔥 ${st} day${st===1?"":"s"}`:"–"],
      ["Floor",floorOf()],["Quests done",(p.doneCount||0).toLocaleString()],["Bosses slain",C(p,"bossKills")],["Crawler kills",`${C(p,"rivalKills")} ☠ · ${C(p,"rivalKOs")} 💫`]],
    body:`<div class="label">Level ${li.L} progress</div>${zbar(li.into/li.need)}
      <div class="label">Stats</div><div class="zstats">${stats}</div>
      ${bon.length?`<div class="label">Gear bonuses</div><div class="muted" style="font-size:14px">${bon.join(" · ")}</div>`:""}
      ${a?`<div class="label">Pet</div><div class="muted" style="font-size:14px">${esc(a.name)} the ${esc(PETS[a.key].n)} · bond ${bondLevel(a.bond)}${petSulking()?" · sulking":""}</div>`:""}`,
    top:[{label:"Change look",gold:true,fn:openLook}],
    acts:[{label:"Inventory",fn:()=>{setTab("loot");render();}}]});
}
/* A crewmate (their party card) */
function zoomCrew(uid){
  const c=cardOf(uid);if(!c)return;const me=uid===myUid(),td=today();
  const wk=Object.entries(c.days||{}).filter(([d])=>d>=addDays(td,-6)).reduce((a,[,n])=>a+n,0);
  const cls=CLASSES.find(x=>x.id===c.cls),pet=c.pet&&PETS[c.pet];
  zoomCard({kind:"crew",title:c.name||"Crawler",titleHTML:esc(c.name||"Crawler")+skullsOf(c.sk||0),art:miniAvatar(c),
    sub:`${esc(c.title||"")} · Level ${c.lvl||1}${cls?` · ${esc(cls.n)}`:""}`,
    tiles:[["Floor",c.floor||1],["Streak",c.streak>1?`🔥 ${c.streak}`:"–"],["Quests today",(c.days||{})[td]||0],["Last 7 days",wk],
      ["Habits",c.hb?`${c.hb.n} · best chain ${c.hb.best}${c.hb.left?` · ${c.hb.left} to do today`:" · all done today"}`:"–"],["Boss score",c.rk&&c.rk.s?c.rk.s.toLocaleString():"–"],["Raid damage",(c.wkDmg||0).toLocaleString()],["Crawler kills",`${c.sk||0} ☠`],["Pet",pet?esc(pet.n):"–"]],
    body:`${c.rvl?`<div class="rv-help">⚔ ${esc(c.rvl.n)} is hunting ${me?"you":"them"} (${c.rvl.hp}/${c.rvl.max} HP).</div>`:""}
      ${c.qt?`<div class="muted" style="font-size:14px">Owns Personal Quarters${(c.qt.up||[]).length?` with ${(c.qt.up||[]).length} upgrade${(c.qt.up||[]).length===1?"":"s"}`:""}${c.qt.cj?" · in the Communal Hall":""}.</div>`:""}`,
    acts:[{label:me?"My gear":"Gear",gold:true,fn:()=>openInspect(uid)}].concat(me?[]:[{label:"🎁 Trade",fn:()=>openTradeWith(uid)},{label:"Send materials",fn:()=>matsSendAsk(uid)}])});
}
/* A pet you own (or one you could choose) */
function zoomPet(k){
  const own=player.pets&&player.pets[k],P=PETS[k];if(!P)return;
  if(!own){zoomCard({kind:"pet",title:P.n,art:petSVG(k),sub:esc(P.line),
    body:`<div class="pfxbox"><div><span class="label">Passive</span> ${esc(P.passive(1))} at bond 1, growing with bond</div><div><span class="label">${esc(P.ab)}</span> ${esc(P.abd)}</div></div>`,
    acts:Object.keys(player.pets||{}).length?[]:[{label:"Choose",gold:true,fn:()=>choosePet(k)}]});return;}
  const active=player.pet===k,a=Object.assign({key:k},own),L=bondLevel(a.bond),lo=40*(L-1)**2,hi=40*L*L,prog=L>=10?1:(a.bond-lo)/(hi-lo);
  const EL=active?petLevel(player,a):L,tf=active?trinketFx(player):{},sulk=active&&petSulking();
  const days=own.at?Math.max(0,daysBetween(dayOf(own.at),today())):null;
  zoomCard({kind:"pet",title:own.name,art:petSVG(k,active?{trinket:wearing(player).trinket}:{}),sub:`${esc(P.n)} · ${active?(sulk?"Sulking":"Your active pet"):"Resting"}`,
    tiles:[["Bond level",`${L}${L>=10?" (max)":""}`],["Bond",L>=10?a.bond:`${a.bond-lo} / ${hi-lo}`],["Acts as",`bond ${EL}`],["Together",days==null?"–":`${days} day${days===1?"":"s"}`]],
    body:`${zbar(prog,"bond")}
      <div class="pfxbox"><div><span class="label">Passive</span> ${esc(P.passive(EL))}</div>
        ${tf.item?`<div><span class="label">Trinket</span> <span class="rar-${tf.item.rar}">${esc(tf.item.n)}</span>: ${esc(tf.item.d)}</div>`:""}
        <div><span class="label">${esc(P.ab)}</span> ${esc(P.abd)}</div></div>
      ${active?"":`<div class="muted" style="font-size:14px">Only your active pet's bonuses count, and only it gains bond.</div>`}`,
    acts:active?[]:[{label:"Make active",gold:true,fn:()=>setPet(k)}]});
}
/* One piece of gear, up close: from the workbench, so you can check what you're about to salvage */
function zoomItem(id,ctx){
  const it=itemOf(id);if(!it)return;
  if(!player.owned.includes(id)){ // a design you could craft but don't have
    zoomCard({kind:"item",title:it.n,titleHTML:`<span class="rar-${it.rar}">${esc(it.n)}</span>`,art:`<div class="zitem invcell r-${it.rar}"${it.rar!=="magical"?` style="background:${RAR_BG[it.rar]}"`:""}>${tierIcon(it.id,it.rar)}</div>`,
      sub:`${RARITY[it.rar].n} · ${SLOT_NAME[it.slot]} · not in your collection yet`,body:`<ul class="tstats">${itemLines(it,{mw:{}}).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>${it.mnote?`<div class="tline tmagic">${esc(it.mnote)}</div>`:""}<div class="muted" style="font-size:14px">Crafting this slot and rarity gives you a random design like this one, favouring ones you don't own.</div>`});return;}const st=itemStatus(it),w=wearing(player),worn=w[it.slot]===it.id,sp=spareN(it.id),s=mwOf(player,it.id);
  const best=bestOwned(player,it.slot),cur=w[it.slot]&&itemOf(w[it.slot]);
  const warn=best&&best.id===it.id?"This is the item giving your active bonus in its slot.":s?`It's masterworked ${"★".repeat(s)}. Salvaging your only copy loses the stars.`:it.rar==="legendary"?"Legendary gear is hard to replace.":"";
  zoomCard({kind:"item",title:it.n,titleHTML:`<span class="rar-${it.rar}">${esc(it.n)}</span>`,
    art:`<div class="zitem invcell r-${it.rar}"${it.rar!=="magical"?` style="background:${RAR_BG[it.rar]}"`:""}>${tierIcon(it.id,it.rar)}</div>`,
    sub:`${RARITY[it.rar].n} · ${SLOT_NAME[it.slot]}${worn?" · Equipped":""}${sp?` · ${sp} spare${sp===1?"":"s"}`:""}${s?` · <span class="mwst">${"★".repeat(s)}</span>`:""}`,
    body:`<ul class="tstats">${itemLines(it).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>
      ${it.mnote?`<div class="tline tmagic">${esc(it.mnote)}</div>`:""}
      <div class="tline ${st.on?"":"muted"}">${esc(st.t)}</div>
      ${cur&&cur.id!==it.id?`<div class="muted" style="font-size:14px">You're wearing ${esc(cur.n)} in this slot.</div>`:""}
      ${canSalvage(it.id)?`<div class="qt-row"><div><b>Salvage${sp?" one spare":""}</b><div class="muted">→ ${matTxt(SALVAGE[it.rar])}</div></div></div>${warn?`<div class="rv-psy" style="color:var(--gold)">⚠ ${esc(warn)}</div>`:""}`:""}`,
    acts:(()=>{const A=[];if(ctx==="view")return A;
      if(ctx==="mw"&&MW_SLOTS.includes(it.slot)&&s<MW_MAX&&craftAccess()){const {c:c0,g:g0}=mwCost(it,s+1),c=scaleCost(c0),g=goldCost(g0);if(canPay(c,g))A.push({label:`Masterwork ★ · ${matTxt(c)}${g?` + ${g}g`:""}`,gold:true,fn:()=>masterwork(it.id)});}
      if(ctx!=="mw"&&canSalvage(it.id))A.push({label:`Salvage${sp?" a spare":""}`,fn:()=>{salvage(it.id);}});
      if(!worn)A.push({label:"Equip",gold:!A.length,fn:()=>{equip(it.slot,it.id);toast(`Equipped ${it.n}.`);renderBench();}});
      return A;})()});
}
/* Your floor boss */
function zoomBoss(){
  const b=player.boss;if(!b||b.tier==null)return;const T=TIERS[b.tier],floor=b.floor,box=BOXES[T.box],fog=themeFx(player).fog&&!b.defeated;
  const daysLeft=6-daysBetween(b.week,today())+1,closes=b.defeated?"–":daysLeft===1?"Tonight":`${daysLeft} days`;
  const kills=(b.kills||[]).map(k=>`<li>✔ <b>${esc(k.name)}</b> <span class="muted">${esc(TIERS[k.tier].n)}</span></li>`).join("");
  const LM=lairMode(b);
  const ladder=LM?`<div class="label">Floor ${floor} bosses</div><ul class="zladder">${b.lairs.map((L,i)=>L.dead?`<li>✔ <b>${esc(L.n)}</b> <span class="muted">${esc(TIERS[L.t].n)}</span></li>`:i===b.cur?`<li class="now">⚔ <b>${esc(L.n)}</b> <span class="muted">${esc(TIERS[L.t].n)}, now</span></li>`:L.found?`<li><b>${esc(L.n)}</b> <span class="muted">${esc(TIERS[L.t].n)}, ${L.t===5?"at the stairwell":"lair marked"}</span></li>`:"").join("")}${b.lairs.some(l=>!l.found&&!l.dead)?`<li class="muted">· More may be hiding.</li>`:""}</ul>`
    :`<div class="label">Floor ${floor} ladder</div><ul class="zladder">${kills}${b.defeated?"":`<li class="now">⚔ ${hunting(b)?"???":`<b>${esc(b.name)}</b>`} <span class="muted">${esc(T.n)}, now</span></li>`}${TIERS.slice(b.defeated?6:b.tier+1).map(t=>`<li class="muted">· ${esc(t.n)}</li>`).join("")}</ul>`;
  if(LM&&hunting(b)){const chg=b.charge||0;
    zoomCard({kind:"boss",title:"Nothing in sight",art:`<div class="zboss">${bossSVG("",false,{tier:0,unknown:true})}</div>`,sub:`Floor ${floor} · bosses hide in lairs off the corridor`,
      tiles:[["Charge stored",`⚡ ${chg}`],["Slain",b.lairs.filter(l=>l.dead).length],["Found",b.lairs.filter(l=>l.found).length],["Stairwell",closes]],
      body:`<div class="muted" style="font-size:14px">Every quest moves you a room deeper and stores its damage as Charge. Find a lair and choose: fight now, or mark it and come back. Bosses are optional, but they hold the best loot.</div>${ladder}`});return;}
  if(hunting(b)){const chg=b.charge||0;
    zoomCard({kind:"boss",title:`The ${T.n}`,art:`<div class="zboss">${bossSVG("",false,{tier:b.tier,unknown:true})}</div>`,sub:`Floor ${floor} · ${b.tier+1} of 6 · hiding somewhere on your map`,
      tiles:[["Charge stored",`⚡ ${chg}`],["Its HP",fog?"???":b.maxHp],["Drops",esc(box.n)],["Stairwell",closes]],
      body:`<div class="muted" style="font-size:14px">Every quest moves you a room deeper. Walk into its lair and your stored Charge hits all at once${chg>=b.maxHp?", enough to drop it in one blow":""}.</div>${ladder}`});return;}
  const hp=bossHp(b),typical=Math.max(1,Math.round(rewardFor(player,{effort:3,est:30},null).xp*(1+statFx(player).dmg))),togo=Math.ceil(hp/typical);
  zoomCard({kind:"boss",title:b.name,titleHTML:`<span class="${b.defeated?"zdead":""}">${esc(b.name)}</span>`,
    art:`<div class="zboss${b.defeated?" slain":""} bossart">${bossSVG(b.name,b.defeated,{tier:b.tier})}${b.defeated?`<div class="vstamp still" aria-hidden="true">Slain</div>`:""}</div>`,
    sub:b.defeated?`Floor ${floor} cleared · all ${LM?b.lairs.length:"six"} bosses down`:`${esc(T.n)} · Floor ${floor}${LM?"":` · ${b.tier+1} of 6`}${BOSS_TAG[b.name]?` · ${esc(BOSS_TAG[b.name])}`:""}`,
    tiles:b.defeated?[["Floor damage",(b.total||0).toLocaleString()],["Bosses slain",LM?`${b.lairs.length} of ${b.lairs.length}`:"6 of 6"],["Next floor",fmtDue(addDays(b.week,7))],["Theme",esc(themeById(themeFor(floor+1)).n)]]
      :[["HP",fog?"??? / ???":`${hp} / ${b.maxHp}`],["You've dealt",b.dealt],["Elite quests to go",fog?"??":togo],["Healed by overdue",b.healed||0],["Floor total",b.total||0],["Drops",esc(box.n)],["Stairwell closes",closes],LM?["Bosses slain",b.lairs.filter(l=>l.dead).length]:["Next up",b.tier<5?esc(TIERS[b.tier+1].n):"Stairwell"]],
    body:`${!b.defeated?`<div class="hpwrap">${zbar(fog?1:hp/b.maxHp,"boss")}</div>`:""}${!b.defeated&&BOSS_TAUNT[b.name]?`<p class="zoom-sub">“${esc(BOSS_TAUNT[b.name])}”</p>`:""}${ladder}`});
}
/* The rival crawler hunting a crewmate (from their party card) */
function zoomCrewRival(uid){
  const c=party&&party.cards[uid];if(!c||!c.rvl)return;const rv=c.rvl,g=rvGear(rv.n),i=rvIdx(rv.n),cls=(RIVALS[i]||[])[1]||"Crawler";
  const helping=player.helping&&player.helping.to===uid&&player.helping.rid===rv.id,mine=player.assist&&player.assist.rid===rv.id?player.assist.dmg||0:0;
  const fl=c.floor||1;
  zoomCard({kind:"rival",title:rv.n,art:rvAvatar({n:rv.n,psy:rv.psy,hp:rv.hp,max:rv.max},true),sub:`${esc(rvRaceName(rv.n))} · the ${esc(cls)} · #${i+1} on the board${rv.psy?" · <b style='color:#ff5a6a'>psycho</b>":""} · hunting <b>${esc(c.name||"your crewmate")}</b>`,
    tiles:[["HP",`${rv.hp} / ${rv.max}`],["Your help",helping||mine?`${mine.toLocaleString()} dmg`:"–"],["Hits them for",`~${Math.round((6+3*fl)*(rv.psy?1.25:1))} / quest`],["Overnight",`~${Math.round((10+4*fl)*(rv.psy?1.25:1))} HP`]],
    body:`${zbar(rv.hp/rv.max,"rvbar")}
      <div class="label">Wearing</div><div class="zgear">${Object.values(g).map(id=>{const it=itemOf(id);return it?`<span class="rar-${it.rar}">${esc(it.n)}</span>`:"";}).join(" · ")||"Rags"}</div>
      <div class="muted" style="font-size:14px">${helping?"You're helping: each quest you finish hits it for half your damage. It can't fall to you; the last hit is theirs.":"Tap Help and each quest you finish also hits it for half your damage."} Hit numbers are before ${esc(c.name||"their")}'s armor.</div>`,
    acts:[{label:helping?"Stop helping":"Help",gold:!helping,fn:()=>rivalHelp(uid)}]});
}
/* The rival crawler on your heels */
function zoomRival(){
  const rv=player.rival;if(!rv)return;const g=rvGear(rv.n),it=rv.item&&itemOf(rv.item);
  zoomCard({kind:"rival",title:rv.n,art:rvAvatar(rv,true),sub:`${esc(rvRaceName(rv.n))} · the ${esc(rv.c)} · #${rvIdx(rv.n)+1} on the board${rv.psy?" · <b style='color:#ff5a6a'>psycho</b>":""}`,
    tiles:[["HP",`${rv.hp} / ${rv.max}`],["Hits you for",`${rvHit()} / quest`],["Overnight",`${rvNight()} HP`],["Purse",`${rv.purse}g`]],
    body:`${zbar(rv.hp/rv.max,"rvbar")}
      <div class="label">Wearing</div><div class="zgear">${Object.entries(g).map(([s,id])=>{const i=itemOf(id);return i?`<span class="rar-${i.rar}">${esc(i.n)}</span>`:"";}).join(" · ")||"Rags"}</div>
      ${it?`<div class="rv-psy" style="color:var(--gold)">Carrying your ${esc(it.n)}.</div>`:""}${(rv.boxes||[]).length?`<div class="rv-psy" style="color:var(--gold)">Carrying your unopened ${esc(BOXES[rv.boxes[0].tier].n)}.</div>`:""}
      <div class="muted" style="font-size:14px">Beat them for XP, gold and a 35% shot at something they're wearing${rv.psy?" (a psycho always drops one, plus a Gold Box)":""}.</div>`});
}
/* Tap the raid boss card: a big look at the monster and the week's numbers. */
function openRaidBoss(){
  if(!party||!party.doc)return;const me=myUid(),td=today(),wk=weekOf(td),r=raidState(wk),mem=partyMembers();
  const daysLeft=7-Math.round((new Date(td+"T12:00:00")-new Date(wk+"T12:00:00"))/864e5),left=Math.max(0,r.hp-r.tot),pct=Math.round(left/r.hp*100);
  const contrib=Object.entries(r.per).filter(([u,v])=>v>0).sort((a,b)=>b[1]-a[1]),maxC=contrib.length?contrib[0][1]:1,storm=stormOn(wk);
  let o=$("raidWrap");if(!o){o=document.createElement("div");o.id="raidWrap";o.className="gearwrap";document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o)o.remove();});}
  o.innerHTML=`<div class="geardlg inspdlg raiddlg" role="dialog" aria-modal="true" aria-label="${esc(r.boss.n)}">
    <div class="gearhead"><h2>${esc(r.boss.n)}</h2><button class="btn ghost sm" type="button" id="raidClose">Close</button></div>
    <div class="raid-big bossart${r.dead?" slain":""}">${bossSVG(r.boss.n,r.dead,{art:r.boss.art,num:"raid"})}${r.dead?`<div class="vstamp still" aria-hidden="true">Slain</div>`:""}</div>
    <p class="raid-line">“${esc(r.boss.line)}”</p>
    <div class="pt-hp" role="img" aria-label="${left} of ${r.hp} HP left"><i style="width:${pct}%"></i></div>
    <div class="raid-stats">
      <div><span class="label">HP</span><b>${r.dead?"0":left.toLocaleString()} / ${r.hp.toLocaleString()}</b></div>
      <div><span class="label">Damage dealt</span><b>${Math.min(r.tot,r.hp).toLocaleString()}</b></div>
      <div><span class="label">${r.dead?"Status":"Time left"}</span><b>${r.dead?"Defeated":`${daysLeft} day${daysLeft===1?"":"s"}`}</b></div>
      <div><span class="label">Crew</span><b>${mem.length} crawler${mem.length===1?"":"s"}</b></div></div>
    <div class="muted" style="font-size:14px">${raid2(r.wk)?`HP is sized to your party's floor damage last week (${Math.round(raidMul(r.wk)*100)}% of it this week, at least ${RAID2.min.toLocaleString()} per active crewmate). ${raidTuneNote(r.wk)} Damage only lands in the lair at the center of the raid floor; quests on the way don't count, so get there early. Each crewmate in the lair with you adds +${Math.round(STORM_CREW*100)}% (up to +${Math.round(STORM_CREW_MAX*100)}%).`:storm?`HP is ${STORM_HP_EACH.toLocaleString()} per crewmate active this week. Damage only lands in the lair at the center of the raid floor; quests on the way store half their damage as Charge. Each crewmate in the lair with you adds +${Math.round(STORM_CREW*100)}% (up to +${Math.round(STORM_CREW_MAX*100)}%).`:"Every quest anyone in the party finishes this week chips at its HP."} Everyone who lands a hit gets a Gold Box when it falls.</div>
    <div class="label">Damage by crawler</div>
    ${contrib.length?`<ul class="pt-dmg">${contrib.map(([uid,v])=>{const c=cardOf(uid);return `<li><span>${esc(uid===me?"You":c&&c.name||"Crawler")}</span><i style="width:${Math.max(4,Math.round(v/maxC*100))}%"></i><b>${v.toLocaleString()}</b></li>`;}).join("")}</ul>`:`<p class="muted" style="font-size:14px">No hits yet this week.</p>`}
  </div>`;
  $("raidClose").onclick=()=>o.remove();zoomSound();
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const o=$("raidWrap");if(o)o.remove();}});
function partyBuffOn(p){p=p||player;return !!(p&&p.party&&p.pbuff&&p.pbuff.d===today()&&p.pbuff.on);}
function myUid(){return fb&&fb.user?fb.user.uid:null;}
/* A crawler still using their intake number shows their Google first name alongside it, so friends know who's who. */
function partyName(){const n=String(player.name||"").trim();if(!isDefaultName(n))return n.slice(0,40);
  const g=String(fb&&fb.user&&fb.user.displayName||"").split(" ")[0];return (g?`${g} (${n})`:n).slice(0,40);}

/* This crawler's own tally: quests per day (last 10 days) and XP dealt this week and last. Kept even outside a party,
   so it's ready the moment you join. Lives on the player, so undoing a quest undoes it too. */
function ptNow(){
  const td=today(),wk=weekOf(td);const pt=Object.assign({days:{},wk,wkDmg:0},player.pt||{});
  return pt.wk===wk?pt:{days:pt.days||{},wk,wkDmg:0,chg:0,pwk:pt.wk,pwkDmg:pt.wkDmg||0};
}
function partyTrack(fx){
  const td=today();const pt=Object.assign({},ptNow());
  pt.days=Object.assign({},pt.days);pt.days[td]=(pt.days[td]||0)+1;
  for(const k of Object.keys(pt.days))if(k<addDays(td,-9))delete pt.days[k];
  fx=Math.max(0,fx||0);
  if(stormOn(pt.wk)){
    let r=null;try{r=rfState();}catch(e){}
    if(r&&r.pos===RF_LAIR){
      const n=rfLairCount(),mul=(1+Math.min(STORM_CREW_MAX,STORM_CREW*n))*(chantOn()?1.1:1),hit=Math.round(fx*mul),chg=pt.chg||0;
      pt.wkDmg=(pt.wkDmg||0)+hit+chg;pt.chg=0;
      if(chg){ui.stormMsg=`Your stored Charge breaks over the raid boss: <b>${chg}</b> damage, on top of this quest's ${hit}.`;bump("stormHits");}
    }else if(!raid2(pt.wk))pt.chg=(pt.chg||0)+Math.round(fx*STORM_CHARGE); // no Charge from the Oct 19 rework on
  }else{
    let lb=0;try{lb=rfLairCrew()?RF_LAIR_BONUS:0;}catch(e){}
    pt.wkDmg=(pt.wkDmg||0)+Math.round(fx*(1+lb)*(chantOn()?1.1:1));
  }
  player.pt=pt;
}
/* What the crew sees of your habits: how many, the longest chain, and how many are still to do today (no names). */
function habitSummary(){const hd=habitDay(),hs=tasks.filter(t=>t.habit&&t.rec&&!t.done);if(!hs.length)return null;
  return {n:hs.length,best:Math.max(0,...hs.map(t=>t.chain||0)),left:hs.filter(t=>t.due&&t.due<=hd).length};}
function myCard(){
  const pt=ptNow(),L=levelInfo(player.xp||0).L,a=activePet();
  const streak=player.lastDoneDate===today()||player.lastDoneDate===addDays(today(),-1)?(player.streak||0):0;
  const wear={};const w=wearing(player);for(const k of Object.keys(w))wear[k]=w[k]||null;
  return {name:partyName(),lvl:L,title:titleFor(L),floor:floorOf(),streak,
    look:player.look?JSON.parse(JSON.stringify(player.look)):null,wear,pet:a?a.key:null,days:Object.assign({},pt.days||{}),
    hb:habitSummary(),wk:pt.wk,wkDmg:pt.wkDmg||0,chg:pt.chg||0,rb:player.rbase||{},rwin:Object.keys(player.praid||{}).slice(-4),rft:player.raidSeen||{},rmul:player.rmul||{},rk:player.boss&&player.boss.week?{wk:player.boss.week,s:player.boss.total||0,f:player.boss.floor||1}:null,pwk:pt.pwk||null,pwkDmg:pt.pwkDmg||0,rvl:player.rival?{id:player.rival.id,n:player.rival.n,hp:player.rival.hp,max:player.rival.max,psy:!!player.rival.psy,sp:rvSpellRoom(player.rival),spc:rvCastsLeft(player.rival)}:null,asp:player.asSp||null,
    rvDone:player.rvDone||null,win:(()=>{myMood();return ui.winAt&&Date.now()-ui.winAt<10*6e4?ui.winAt+10*6e4:null;})(),as:player.assist||null,sk:mySkulls(),qt:qtCard(),joined:(player.party&&player.party.joined)||Date.now(),seen:today(),cls:player.cls||null,race:player.race||null,ch:player.chant===today()?today():null,mm:player.mm&&Date.now()-player.mm.at<3*864e5?player.mm:null,own:(player.owned||[]).filter(id=>ITEMS.some(i=>i.id===id)).slice(0,120),pot:player.potions||0,
    ...(()=>{let r=null;try{r=rfState();}catch(e){}return r?{rw:r.wk,rpos:r.pos,rtgt:r.tgt==null?null:r.tgt,rv:(r.rv||[]).slice(0,49),rally:r.rally&&r.rally.wk===r.wk?r.rally:null}:{};})()};
}
/* A crewmate's card is their own write, so treat it as untrusted (v3.27.0): numbers become numbers and plain text
   fields short strings, so nothing a card carries can turn into markup when it's drawn. */
const CARD_NUM=["lvl","floor","streak","wkDmg","chg","pwkDmg","sk","rpos","joined","win"],CARD_STR=["name","title","wk","pwk","seen","cls","race","ch","rw","pet"];
function cleanCard(c){
  if(!c||typeof c!=="object")return {};
  const o=Object.assign({},c);
  for(const k of CARD_NUM)if(k in o&&o[k]!=null){const n=Number(o[k]);o[k]=isFinite(n)?n:0;}
  if("rtgt" in o&&o.rtgt!=null){const n=Number(o.rtgt);o.rtgt=isFinite(n)?n:null;}
  for(const k of CARD_STR)if(k in o&&o[k]!=null)o[k]=String(o[k]).slice(0,80);
  if(o.rvl&&typeof o.rvl==="object"){o.rvl=Object.assign({},o.rvl);for(const k of ["hp","max","lv"])if(k in o.rvl)o.rvl[k]=Number(o.rvl[k])||0;if("n" in o.rvl)o.rvl.n=String(o.rvl.n||"").slice(0,60);}
  return o;
}
function cardOf(uid){if(!party)return null;return uid===myUid()?myCard():party.cards[uid]||null;}
function partyMembers(){return party&&party.doc&&Array.isArray(party.doc.members)?party.doc.members:[];}
function partyPublish(now){
  if(!party||!fb)return;
  if(partyPubTimer&&!now)return; // one write at most every 1.5s; the pending one sends the latest card when it fires
  clearTimeout(partyPubTimer);
  partyPubTimer=setTimeout(()=>{partyPubTimer=null;
    if(!party)return;
    // a device that just woke up may hold an old copy (say, no rival yet): wait for the server's copy before telling the crew
    if(store&&store.isFresh&&!store.isFresh()){partyPubTimer=setTimeout(()=>{partyPubTimer=null;partyPublish(true);},1500);return;}
    const c=myCard();const k=JSON.stringify(c);if(k===partyLastPub)return;partyLastPub=k;
    fb.fs.doc(`parties/${party.code}/cards/${myUid()}`).set(c).catch(e=>{partyLastPub="";console.warn("party card",e&&e.code);});
  },now?0:1500);
}

/* ---------- Listening ---------- */
function partyStop(){if(party)party.unsub.forEach(u=>{try{u();}catch(e){}});party=null;partyLastPub="";}
function partyListen(code){
  partyStop();
  const me=myUid();party={code,doc:null,cards:{},feed:[],unsub:[],ready:false};const mine=party;
  const base=fb.fs.doc(`parties/${code}`);
  mine.unsub.push(base.onSnapshot(s=>{if(party!==mine)return;
    const d=s.exists?s.data():null;
    if(!d||!(d.members||[]).includes(me)){
      if(s.metadata&&s.metadata.fromCache)return;
      partyStop();player.party=null;player.pbuff=null;persist();
      toast("You're no longer in that party.");render();return;}
    mine.doc=d;partyTick();render();},e=>partyErr(e)));
  mine.unsub.push(base.collection("cards").onSnapshot(s=>{if(party!==mine)return;
    const c={};s.docs.forEach(x=>{c[x.id]=cleanCard(x.data());});mine.cards=c;mine.ready=true;partyTick();render();},e=>partyErr(e)));
  mine.unsub.push(base.collection("feed").orderBy("at","desc").limit(40).onSnapshot(s=>{if(party!==mine)return;
    mine.feed=s.docs.map(x=>Object.assign({id:x.id},x.data()));partyNews();render();},e=>partyErr(e)));
  mine.unsub.push(base.collection("chat").orderBy("at","desc").limit(60).onSnapshot(s=>{if(party!==mine)return;
    mine.chat=s.docs.map(x=>Object.assign({id:x.id},x.data())).sort((a,b)=>a.at-b.at);
    {const me=myUid(),first=!mine.chatIds;mine.chatIds=mine.chatIds||new Set();
      const fresh=mine.chat.filter(m=>!mine.chatIds.has(m.id)&&m.uid!==me);mine.chat.forEach(m=>mine.chatIds.add(m.id));
      if(!first&&fresh.length)try{chatArrived(fresh);}catch(e){console.warn(e);}
      const rk=m=>Object.entries(m.reacts||{}).filter(([u])=>u!==me).map(([u,k])=>m.id+"|"+u+"|"+k);
      const now=new Set([].concat(...mine.chat.filter(m=>m.uid===me).map(rk)));
      if(mine.reactSeen&&!(ui.tab==="party"&&ui.ptView==="chat")){const nw=[...now].filter(x=>!mine.reactSeen.has(x));
        if(nw.length){const [id,u,k]=nw[nw.length-1].split("|"),r=REACTS.find(x=>x[0]===k),m=mine.chat.find(x=>x.id===id);
          if(r&&m)toast(`<b>${esc((cardOf(u)||{}).name||"A crewmate")}</b> reacted ${r[1]} to “${esc(String(m.text).slice(0,60))}”`,"quest",()=>openPartyView("chat"),"Open chat");}}
      mine.reactSeen=now;}
    if(prefs.chatSeen==null){prefs.chatSeen=Date.now();savePrefs();}
    if(ui.tab==="party"&&ui.ptView==="chat")markChatSeen();
    render();},e=>console.warn("chat",e&&e.code)));
  mine.unsub.push(base.collection("gifts").orderBy("at","desc").limit(40).onSnapshot(s=>{if(party!==mine)return;
    mine.gifts=s.docs.map(x=>Object.assign({id:x.id},x.data()));try{giftsTick();}catch(e){console.warn(e);}render();},e=>console.warn("gifts",e&&e.code)));
  partyPublish(true);
}
function partyErr(e){
  console.warn("party",e&&e.code,e);
  if(e&&e.code==="permission-denied"&&!ui.partyDenied){ui.partyDenied=true;toast("Couldn't open your party. If you just joined, reload the page.","bad");}
}

/* ---------- Gifts and trades between party members ----------
   parties/{code}/gifts/{id}: {from, fromName, to, item, want, kind:"gift"|"trade", status, at, done}
   The item leaves the sender's backpack the moment the offer is made (held in escrow).
   A gift is claimed by the receiver's game automatically. A trade waits for the receiver to accept (they hand
   over `want` and get `item`) or decline; then the sender's game settles it once (gets `want`, or the item back).
   Every step is a guarded status change, so a second device can never apply the same gift twice. */
const giftRef=id=>fb.fs.doc(`parties/${party.code}/gifts/${id}`);
const memberName=uid=>{const c=cardOf(uid);return c&&c.name||"A party member";};
function markGifted(id){player.gifted=Object.assign({},player.gifted||{},{[id]:Date.now()});
  const ks=Object.keys(player.gifted);if(ks.length>80)ks.sort((a,b)=>player.gifted[a]-player.gifted[b]).slice(0,ks.length-80).forEach(k=>delete player.gifted[k]);}
const giftBusy=id=>!!(ui.giftBusy&&ui.giftBusy[id]);
const setBusy=(id,on)=>{ui.giftBusy=Object.assign({},ui.giftBusy||{});if(on)ui.giftBusy[id]=1;else delete ui.giftBusy[id];};
const hasItem=id=>player.owned.includes(id)||spareN(id)>0;
function giftsTick(){
  if(!party||!party.gifts||!playerExists||!fb)return;const me=myUid(),done=player.gifted||{};
  ui.giftSeen=ui.giftSeen||new Set();
  for(const g of party.gifts){
    if(giftBusy(g.id)||done[g.id])continue;
    if(g.to===me&&g.kind==="gift"&&g.status==="open")giftAct(g,"claimed");
    else if(g.from===me&&!g.done&&["accepted","declined"].includes(g.status))giftSettle(g);
    else if(g.to===me&&g.kind==="trade"&&g.status==="open"&&!ui.giftSeen.has(g.id)){ui.giftSeen.add(g.id);
      const it=itemOf(g.item),w=itemOf(g.want);if(it&&w)setTimeout(()=>toast(`<span class="big">Trade offer</span> ${esc(g.fromName||memberName(g.from))} offers their ${esc(it.n)} for your ${esc(w.n)}.`,"quest",()=>{setTab("loot");},"See it"),400);}
  }
}
async function giftAct(g,status){clearUndo(); // the receiver: claim a gift, or accept / decline a trade
  if(giftBusy(g.id))return;setBusy(g.id,true);
  if(status==="accepted"&&!hasItem(g.want)){toast("You don't have that item any more, so the trade was declined.","bad");status="declined";}
  try{await giftRef(g.id).update({status});}catch(e){setBusy(g.id,false);console.warn("gift",e&&e.code);if(status!=="claimed")toast("That offer isn't open any more.","bad");render();return;}
  setBusy(g.id,false);markGifted(g.id);
  const it=itemOf(g.item),from=g.fromName||memberName(g.from);
  if(String(g.item).startsWith("mats:")){const o=matsParse(g.item);player.mats=player.mats||{};for(const k in o)player.mats[k]=(player.mats[k]||0)+o[k];
    toast(`<span class="big">${esc(from)} sent you materials</span> ${esc(matTxt(o))}.`,"lvl");persist();render();checkAch();return;}
  if(status==="claimed"||status==="accepted"){
    if(status==="accepted"){takeItem(g.want);bump("trades");}
    const r=receiveItem(g.item);bump("giftsIn");
    coreSnd.reveal(it?it.rar:"rare");
    toast(`<span class="big">${esc(from)} ${status==="claimed"?"sent you a gift":"traded with you"}</span> ${esc(it?it.n:"An item")}${status==="accepted"?` for your ${esc(itemOf(g.want).n)}`:""}${r!=="new"?". You already have one":""}.`,"lvl",r==="new"?()=>{setTab("loot");}:null,r==="new"?"See it":null);
  }else toast(`You declined ${from}'s trade.`);
  persist();render();checkAch();
}
async function giftSettle(g){ // the sender: the other side answered a trade
  if(giftBusy(g.id))return;setBusy(g.id,true);
  try{await giftRef(g.id).update({done:true});}catch(e){setBusy(g.id,false);console.warn("gift settle",e&&e.code);return;}
  setBusy(g.id,false);markGifted(g.id);
  const it=itemOf(g.item),w=itemOf(g.want),nm=memberName(g.to);
  if(g.status==="accepted"){const r=receiveItem(g.want);coreSnd.reveal(w?w.rar:"rare");bump("trades");
    toast(`<span class="big">Trade done</span> ${esc(nm)} took your ${esc(it.n)} for their ${esc(w.n)}${r!=="new"?". You already had one":""}.`,"lvl");}
  else{receiveItem(g.item,true);toast(`${nm} declined your trade. Your ${it.n} is back in your backpack.`);}
  persist();render();checkAch();
}
async function giftCancel(id){clearUndo();
  const g=(party&&party.gifts||[]).find(x=>x.id===id);if(!g||g.from!==myUid()||g.status!=="open"||giftBusy(id))return;setBusy(id,true);
  try{await giftRef(id).update({status:"cancelled",done:true});}catch(e){setBusy(id,false);toast("Couldn't cancel: they may have just answered it.","bad");render();return;}
  setBusy(id,false);markGifted(id);receiveItem(g.item,true);persist();render();toast(`Offer cancelled. Your ${itemOf(g.item).n} is back.`);
}
/* Materials between crewmates (v3.31.0): a gift whose item is "mats:scrap=5,ess=2". They leave your stock when sent
   and land in theirs when their game claims it, like any gift. */
const matsParse=s=>{const o={};String(s||"").replace(/^mats:/,"").split(",").forEach(p=>{const [k,v]=p.split("=");if(MATS[k]&&+v>0)o[k]=Math.min(999,Math.floor(+v));});return o;};
function matsSendAsk(uid){const m=player.mats||{};
  zoomCard({kind:"confirm",title:`Send materials to ${memberName(uid)}`,art:`<div class="mats-send">${Object.keys(MATS).map(k=>`<label><span>${MATS[k].ic} ${MATS[k].n} <small class="muted">(you have ${m[k]||0})</small></span><input type="number" min="0" max="${m[k]||0}" value="0" data-msend="${k}" inputmode="numeric"></label>`).join("")}</div>`,
    sub:"They arrive the next time their game is open.",acts:[{label:"Send",gold:true,fn:()=>{}},{label:"Cancel",fn:()=>{}}]});
  const w=$("zoomWrap"),b=w&&w.querySelector('[data-zact="0"]');
  if(b)b.onclick=()=>{const o={};w.querySelectorAll("[data-msend]").forEach(i=>{const k=i.dataset.msend,v=Math.min(m[k]||0,Math.max(0,Math.floor(+i.value||0)));if(v>0)o[k]=v;});closeZoom();
    if(!Object.keys(o).length)return;matsSend(uid,o);};}
async function matsSend(to,o){if(!party||!fb||!partyMembers().includes(to)||to===myUid())return;
  for(const k in o){if((player.mats[k]||0)<o[k]){toast("You don't have that many.","bad");return;}}
  for(const k in o)player.mats[k]-=o[k];persist();render();
  const gid="g"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),item="mats:"+Object.entries(o).map(([k,v])=>k+"="+v).join(",");
  try{await giftRef(gid).set({from:myUid(),fromName:String(player.name||"Crawler").slice(0,40),to,item,want:null,kind:"gift",status:"open",at:Date.now()});}
  catch(e){for(const k in o)player.mats[k]=(player.mats[k]||0)+o[k];persist();render();toast("Couldn't send those. They're back in your stock.","bad");return;}
  bump("matsOut");partyPost("gift",`sent ${memberName(to)} ${matTxt(o)}`);toast(`Sent ${matTxt(o)} to ${memberName(to)}.`);}
async function giftSend(id,to,want){clearUndo();
  if(!party||!fb)return;const it=itemOf(id);if(!it||!partyMembers().includes(to)||to===myUid())return;
  if(!takeItem(id)){toast("You don't have that item.","bad");return;}
  const gid="g"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  persist();render();
  const doc={from:myUid(),fromName:String(player.name||"Crawler").slice(0,40),to,item:id,want:want||null,kind:want?"trade":"gift",status:"open",at:Date.now()};
  try{await giftRef(gid).set(doc);}catch(e){receiveItem(id,true);persist();render();toast("Couldn't send that. It's back in your backpack.","bad");console.warn("gift send",e&&e.code);return;}
  const nm=memberName(to);
  if(!want){bump("giftsOut");partyPost("gift",`gave ${nm} a ${RARITY[it.rar].n} item: ${it.n}`);toast(`Sent your ${it.n} to ${nm}.`);}
  else toast(`Trade offer sent to ${nm}: your ${it.n} for their ${itemOf(want).n}.`);
  checkAch();
}
/* Open offers, shown above the backpack. */
function giftPanel(){
  if(!party||!party.gifts)return "";const me=myUid(),done=player.gifted||{};
  const inc=party.gifts.filter(g=>g.to===me&&g.kind==="trade"&&g.status==="open"&&!done[g.id]&&itemOf(g.item)&&itemOf(g.want));
  const out=party.gifts.filter(g=>g.from===me&&g.status==="open"&&itemOf(g.item));
  if(!inc.length&&!out.length)return "";
  const ic=id=>`<span class="gp-ic">${tierIcon(id,itemOf(id).rar)}</span>`;
  return `<div class="giftpanel"><div class="label">Trade offers</div>${inc.map(g=>`<div class="gp-row">${ic(g.item)}<div class="gp-what"><b>${esc(g.fromName||memberName(g.from))}</b> offers <span class="rar-${itemOf(g.item).rar}">${esc(itemOf(g.item).n)}</span> for your <span class="rar-${itemOf(g.want).rar}">${esc(itemOf(g.want).n)}</span>${hasItem(g.want)?"":` <span class="muted">(you no longer have it)</span>`}</div>${ic(g.want)}
      <div class="gp-acts"><button type="button" class="btn gold sm" data-gacc="${g.id}" ${hasItem(g.want)&&!giftBusy(g.id)?"":"disabled"}>Accept</button><button type="button" class="btn sm" data-gdec="${g.id}" ${giftBusy(g.id)?"disabled":""}>Decline</button></div></div>`).join("")}
    ${out.map(g=>`<div class="gp-row">${ic(g.item)}<div class="gp-what">${g.kind==="trade"?`Waiting on <b>${esc(memberName(g.to))}</b>: your ${esc(itemOf(g.item).n)} for their ${esc((itemOf(g.want)||{n:"item"}).n)}`:`Sending ${esc(itemOf(g.item).n)} to <b>${esc(memberName(g.to))}</b>…`}</div>
      ${g.kind==="trade"?`<div class="gp-acts"><button type="button" class="btn sm" data-gcan="${g.id}" ${giftBusy(g.id)?"disabled":""}>Cancel</button></div>`:""}</div>`).join("")}</div>`;
}
function wireGifts(el){
  const find=id=>(party&&party.gifts||[]).find(x=>x.id===id);
  el.querySelectorAll("[data-gacc]").forEach(b=>b.onclick=e=>{e.stopPropagation();const g=find(b.dataset.gacc);if(g)giftAct(g,"accepted");});
  el.querySelectorAll("[data-gdec]").forEach(b=>b.onclick=e=>{e.stopPropagation();const g=find(b.dataset.gdec);if(g)giftAct(g,"declined");});
  el.querySelectorAll("[data-gcan]").forEach(b=>b.onclick=e=>{e.stopPropagation();giftCancel(b.dataset.gcan);});
}
/* The give/trade picker: who, then gift or trade (and for what). */
/* Trade started from a crewmate: pick what you want from them (optional), then what you give. */
function openTradeWith(uid,want){
  if(!party||!partyMembers().includes(uid)||uid===myUid())return;
  const st={want:want||null,give:null};
  document.querySelectorAll(".givemodal").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory givemodal";document.body.appendChild(ov);
  const close=()=>{document.removeEventListener("keydown",onKey);ov.remove();};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  const sortIt=a=>a.map(itemOf).filter(Boolean).sort((x,y)=>SLOTS.findIndex(s=>s[0]===x.slot)-SLOTS.findIndex(s=>s[0]===y.slot)||RAR_ORDER.indexOf(x.rar)-RAR_ORDER.indexOf(y.rar));
  const pick=(it,key,on)=>`<button type="button" class="gv-pick${on?" on":""}" data-${key}="${it.id}" title="${esc(it.n)}" aria-label="${esc(it.n)}" aria-pressed="${on}">${tierIcon(it.id,it.rar)}${key==="tgive"&&spareN(it.id)?`<span class="qty">×${1+spareN(it.id)}</span>`:""}</button>`;
  const draw=()=>{
    const nm=memberName(uid),c=cardOf(uid),theirs=sortIt(c&&c.own||[]),mine=sortIt(player.owned||[]);
    const w=itemOf(st.want),g=itemOf(st.give);
    ov.innerHTML=`<div class="vcard givecard" role="dialog" aria-label="Trade with ${esc(nm)}"><div class="label vkicker">Trade with ${esc(nm)}</div>
      <div class="label" style="margin-top:6px">You get <span class="muted" style="text-transform:none;letter-spacing:0">(optional)</span></div>
      <div class="gv-grid">${theirs.length?theirs.map(it=>pick(it,"twant",st.want===it.id)).join(""):`<span class="muted" style="font-size:14px">${esc(nm)} hasn't shown any gear yet. They need to open the latest version of the app.</span>`}</div>
      <div class="label" style="margin-top:10px">You give</div>
      <div class="gv-grid">${mine.length?mine.map(it=>pick(it,"tgive",st.give===it.id)).join(""):`<span class="muted" style="font-size:14px">Your backpack is empty.</span>`}</div>
      <div class="gv-sum">${g?`<b class="rar-${g.rar}">${esc(g.n)}</b>`:`<span class="muted">Pick something to give</span>`} ⇄ ${w?`<b class="rar-${w.rar}">${esc(w.n)}</b>`:`<span class="muted">nothing (a gift)</span>`}</div>
      ${w&&player.owned.includes(w.id)?`<div class="muted" style="font-size:14px">You already own a ${esc(w.n)}.${player.keepDupes?" It'll go in your backpack as a spare.":" It'll sell for gold unless you turn on Keep duplicates."}</div>`:""}
      <div class="acts"><button type="button" class="btn gold" data-tsend ${g?"":"disabled"}>${w?"Offer trade":"Send gift"}</button><button type="button" class="btn" data-tclose>Cancel</button></div></div>`;
    ov.querySelectorAll("[data-twant]").forEach(b=>b.onclick=()=>{st.want=st.want===b.dataset.twant?null:b.dataset.twant;draw();});
    ov.querySelectorAll("[data-tgive]").forEach(b=>b.onclick=()=>{st.give=st.give===b.dataset.tgive?null:b.dataset.tgive;draw();});
    ov.querySelector("[data-tclose]").onclick=close;
    ov.querySelector("[data-tsend]").onclick=()=>{if(!st.give)return;close();giftSend(st.give,uid,st.want);};
  };
  ov.addEventListener("click",e=>{if(e.target===ov)close();});
  draw();
}
function openGive(id){
  const it=itemOf(id);if(!it||!party)return;const me=myUid();
  const others=partyMembers().filter(u=>u!==me);if(!others.length)return;
  const st={to:others.length===1?others[0]:null,want:null};
  document.querySelectorAll(".givemodal").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory givemodal";document.body.appendChild(ov);
  const close=()=>{document.removeEventListener("keydown",onKey);ov.remove();};
  const onKey=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",onKey);
  const draw=()=>{
    const c=st.to&&cardOf(st.to),theirs=c?(c.own||[]).filter(x=>itemOf(x)):[];
    ov.innerHTML=`<div class="vcard givecard" role="dialog" aria-label="Give or trade"><div class="label vkicker">Give or trade</div>
      <div class="gv-item"><span class="gp-ic big">${tierIcon(id,it.rar)}</span><div><b class="rar-${it.rar}">${esc(it.n)}</b><div class="muted" style="font-size:14px">${RARITY[it.rar].n} · ${esc(it.d)}${spareN(id)?` · you have ${1+spareN(id)}`:""}</div></div></div>
      <div class="label" style="margin-top:10px">To</div><div class="gv-who">${others.map(u=>`<button type="button" class="bp-tab${st.to===u?" on":""}" data-gto="${u}">${esc(memberName(u))}</button>`).join("")}</div>
      ${st.to?`<div class="label" style="margin-top:10px">In return (optional)</div>
        <div class="gv-grid">${theirs.length?theirs.map(x=>`<button type="button" class="gv-pick${st.want===x?" on":""}" data-gwant="${x}" title="${esc(itemOf(x).n)}" aria-label="Ask for ${esc(itemOf(x).n)}" aria-pressed="${st.want===x}">${tierIcon(x,itemOf(x).rar)}</button>`).join(""):`<span class="muted" style="font-size:14px">${esc(memberName(st.to))} hasn't shown any gear yet.</span>`}</div>
        <div class="muted" style="font-size:14px;margin-top:4px">${st.want?`Asking for: <b class="rar-${itemOf(st.want).rar}">${esc(itemOf(st.want).n)}</b>. They have to accept.`:"Pick one of their items to make it a trade, or just send it as a gift."}</div>`:""}
      <div class="acts"><button type="button" class="btn gold" data-gsend ${st.to?"":"disabled"}>${st.want?"Offer trade":"Send gift"}</button><button type="button" class="btn" data-gclose>Cancel</button></div></div>`;
    ov.querySelectorAll("[data-gto]").forEach(b=>b.onclick=()=>{st.to=b.dataset.gto;st.want=null;draw();});
    ov.querySelectorAll("[data-gwant]").forEach(b=>b.onclick=()=>{st.want=st.want===b.dataset.gwant?null:b.dataset.gwant;draw();});
    ov.querySelector("[data-gclose]").onclick=close;
    ov.querySelector("[data-gsend]").onclick=()=>{if(!st.to)return;close();giftSend(id,st.to,st.want);};
  };
  ov.addEventListener("click",e=>{if(e.target===ov)close();});
  draw();
}

/* Once a day, once the cards are in: was everyone active there yesterday? Then check the weekly boss. */
function partyBuffCalc(){
  const td=today(),y=addDays(td,-1),startToday=dayStartMs(td);
  let of=0,done=0;
  for(const uid of partyMembers()){
    const c=cardOf(uid);if(!c)continue;
    if((c.joined||0)>=startToday)continue;                 // joined today: counts from tomorrow
    const d=c.days||{};
    let active=false;for(let i=0;i<PARTY_MIA_DAYS;i++)if(d[addDays(y,-i)]){active=true;break;}
    if(!active)continue;                                    // missing in action: doesn't block the buff
    of++;if(d[y])done++;
  }
  return {on:of>=2&&done===of,done,of};
}
function partyTick(){
  if(!party||!party.ready||!party.doc||!playerExists)return;
  try{rivalCrew();}catch(e){console.warn("rival crew",e);}
  try{spellCrew();}catch(e){console.warn("spell crew",e);}
  if(ui.qt&&(ui.qt.hall||ui.qt.host))try{renderQt();}catch(e){}
  const td=today();
  if(!player.pbuff||player.pbuff.d!==td){
    const r=partyBuffCalc();player.pbuff={d:td,on:r.on,done:r.done,of:r.of};
    if(r.on){bump("pbuffs");setTimeout(()=>{toast(`<span class="big">Party buff</span> Everyone showed up yesterday. +${Math.round(PARTY_BUFF*100)}% XP on every quest today.`,"lvl");checkAch();},1500);}
    persist();
  }
  partyRaidCheck();
}
function raidState(wk){
  const mem=partyMembers();let tot=0;const per={};
  for(const uid of mem){const c=cardOf(uid);if(!c)continue;const d=c.wk===wk?(c.wkDmg||0):c.pwk===wk?(c.pwkDmg||0):0;per[uid]=d;tot+=d;}
  const active=mem.filter(uid=>{const c=cardOf(uid);if(!c)return false;
    return Object.keys(c.days||{}).some(d=>d>=wk&&d<addDays(wk,7))||(c.wk===wk&&((c.wkDmg||0)>0||(c.chg||0)>0));}).length;
  let hp=stormOn(wk)?STORM_HP_EACH*Math.max(2,active):PARTY_HP_EACH*Math.max(2,mem.length),won=false;
  if(raid2(wk)){for(const uid of mem){const c=cardOf(uid);if(c&&(c.rwin||[]).includes(wk))won=true;}hp=raidHpWith(wk,raidMul(wk));}
  return {wk,boss:partyBossFor(wk),hp,tot,per,dead:won||tot>=hp};
}
/* A raid week's HP at a given multiplier: mul × last week's floor damage of this week's active members, at least
   RAID2.min each. */
function raidHpWith(wk,mul){
  let base=0;const act=partyMembers().filter(uid=>{const c=cardOf(uid);if(!c)return false;
    return Object.keys(c.days||{}).some(d=>d>=wk&&d<addDays(wk,7))||(c.wk===wk&&(c.wkDmg||0)>0);});
  act.forEach(uid=>{const c=cardOf(uid);base+=+((c.rb||{})[wk])||0;});
  return Math.max(RAID2.min*Math.max(1,act.length),Math.round(base*mul/100)*100);
}
function partyRaidCheck(){
  const wk=weekOf(today()),lw=addDays(wk,-7),me=myUid();
  let ch=false;
  if(raid2(wk)&&!(player.rmul&&player.rmul[wk])){const m=raidMul(wk);
    player.rmul=Object.assign({},player.rmul||{},{[wk]:m});for(const k of Object.keys(player.rmul))if(k<addDays(wk,-42))delete player.rmul[k];ch=true;}
  for(const w of [lw,wk]){
    // (a raid this device already counted as won before kill times were kept gets no time: it would read as late)
    if(raid2(w)&&!(player.raidSeen&&player.raidSeen[w])&&!(player.praid&&player.praid[w])&&raidState(w).dead){
      player.raidSeen=Object.assign({},player.raidSeen||{},{[w]:Date.now()});for(const k of Object.keys(player.raidSeen))if(k<addDays(wk,-42))delete player.raidSeen[k];ch=true;}
  }
  if(ch)persist();
  for(const w of [lw,wk]){
    if(player.praid&&player.praid[w])continue;
    const r=raidState(w);if(!r.dead||!(r.per[me]>0))continue;   // you get the loot if you landed at least one hit
    player.praid=Object.assign({},player.praid||{},{[w]:1});
    for(const k of Object.keys(player.praid))if(k<addDays(wk,-28))delete player.praid[k];
    const box=giveBox("gold",`Party raid: ${r.boss.n}`);
    partyPost("raid",`The party defeated ${r.boss.n}!`,"raid-"+w);
    persist();
    setTimeout(()=>{SFX.play("reveal","legendary");toast(`<span class="big">${esc(r.boss.n)} defeated</span> Your party took down this week's raid boss. A Gold Box is waiting for you.`,"lvl",()=>goBoxes(),"To the Safe Room");checkAch(["partyraid"]);},900);
  }
}
function partyPost(kind,text,id,extra){
  if(!party||!fb)return;
  try{
    const col=fb.fs.collection(`parties/${party.code}/feed`);const ref=id?col.doc(id):col.doc();
    ref.set(Object.assign({uid:myUid(),name:partyName(),kind,text:String(text).slice(0,200),at:Date.now(),cheers:{},to:null},extra||{}))
      .catch(e=>{if(!id)console.warn("party feed",e&&e.code);}); // a fixed id that already exists means a crewmate posted it first
  }catch(e){console.warn(e);}
}
/* New moments from crewmates: a badge on the tab, and a toast when someone nudges you. */
function partyNews(){
  if(!party)return;const me=myUid();
  if(prefs.partySeen==null){prefs.partySeen=Date.now();savePrefs();}
  const since=prefs.nudgeSeen||prefs.partySeen;
  const n=party.feed.filter(f=>f.kind==="nudge"&&f.to===me&&f.at>since).sort((a,b)=>a.at-b.at);
  if(n.length){prefs.nudgeSeen=n[n.length-1].at;savePrefs();
    if(document.visibilityState!=="visible"){const f=n[n.length-1];bgNotify(`${f.name} nudged you`,f.text.replace(/^nudged [^:]*: /,""),"crawl-nudge");}
    n.slice(-2).forEach((f,i)=>setTimeout(()=>toast(`<b>${esc(f.name)} nudged you.</b> <span class="quip">${esc(f.text.replace(/^nudged [^:]*: /,""))}</span>`,"quest"),600+i*900));}
  if(ui.tab==="party")partySeen(true);
}
/* Party badges: crew activity (the feed) and chat are counted separately, so the Party tab can say which is which.
   "Seen" uses the later of now and the newest item, so a crewmate whose clock runs fast can't leave a badge stuck.
   Feed items only count as seen once the Crew view is showing; the ones that were new keep a "New" tag for this visit. */
const latestAt=a=>(a||[]).reduce((m,x)=>Math.max(m,+x.at||0),0);
function feedUnseen(){if(!party)return 0;const me=myUid(),s=prefs.partySeen||0;return party.feed.filter(f=>f.uid!==me&&f.at>s).length;}
function partyUnseen(){if(!party)return 0;return feedUnseen()+chatUnseen();}
function markChatSeen(){prefs.chatSeen=Math.max(Date.now(),latestAt(party&&party.chat));savePrefs();}
function markFeedSeen(){if(feedUnseen())ui.feedPrev=prefs.partySeen||0;prefs.partySeen=Math.max(Date.now(),latestAt(party&&party.feed));savePrefs();}
function partySeen(quiet){if(ui.ptView==="chat")markChatSeen();else markFeedSeen();if(!quiet)setTimeout(render,0);}

/* ---------- Actions ---------- */
function partyCode(){let c="";const a=new Uint32Array(8);crypto.getRandomValues(a);for(let i=0;i<8;i++){c+=PCODE[a[i]%PCODE.length];if(i===3)c+="-";}return c;}
function partyFail(e){
  const c=e&&e.code||e&&e.message||"error";
  ui.partyErr=c==="permission-denied"?"The server said no. Ask Mat to check the party rules in Firebase.":c==="unavailable"?"You're offline. Party changes need a connection.":"Something went wrong ("+c+"). Try again.";
}
async function partyEnter(code,created){
  player.party={code,joined:Date.now()};player.pbuff=null;prefs.partySeen=Date.now();savePrefs();
  persist();
  partyListen(code);
  partyPost("join",created?"started the party":"joined the party");
  ui.partyErr=null;ui.ptCode="";ui.ptName="";
  setTimeout(()=>checkAch(["partyjoin"]),600);
  toastH(created?`<b>Party started.</b> Copy the invite link and send it to your crew.`:`<b>You joined the party.</b> Your crew can see your level, floor and how many quests you clear, never what they are.`);
}
async function partyCreate(){
  if(!fb||ui.partyBusy)return;ui.partyBusy=true;ui.partyErr=null;render();
  const name=(ui.ptName||"").trim().slice(0,40)||`${partyName().slice(0,30)}'s Party`;
  try{
    let code=null;for(let i=0;i<4&&!code;i++){const c=partyCode();const s=await fb.fs.doc(`parties/${c}`).get();if(!s.exists)code=c;}
    if(!code)throw {code:"try-again"};
    await fb.fs.doc(`parties/${code}`).set({name,owner:myUid(),members:[myUid()],created:Date.now()});
    await partyEnter(code,true);
  }catch(e){partyFail(e);}
  ui.partyBusy=false;render();
}
async function partyJoin(){
  if(!fb||ui.partyBusy)return;
  const raw=String(ui.ptCode||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(raw.length!==8){ui.partyErr="Party codes look like ABCD-2345: eight letters and numbers.";render();return;}
  const code=raw.slice(0,4)+"-"+raw.slice(4);
  ui.partyBusy=true;ui.partyErr=null;render();
  try{
    const ref=fb.fs.doc(`parties/${code}`);const s=await ref.get();
    if(!s.exists){ui.partyErr="No party uses that code. Double-check it with whoever invited you.";}
    else{const d=s.data();const me=myUid();
      if(!(d.members||[]).includes(me)){
        if((d.members||[]).length>=PARTY_MAX){ui.partyErr=`That party is full (${PARTY_MAX} crawlers).`;}
        else{await ref.update({members:firebase.firestore.FieldValue.arrayUnion(me)});await partyEnter(code,false);}
      }else await partyEnter(code,false);}
  }catch(e){partyFail(e);}
  ui.partyBusy=false;render();
}
async function partyLeave(){
  if(!party||!fb)return;const code=party.code,me=myUid();
  ui.partyBusy=true;render();
  const was=player.party;
  try{
    partyPost("leave","left the party");
    player.party=null;player.pbuff=null;partyStop();
    await fb.fs.doc(`parties/${code}/cards/${me}`).delete();
    await fb.fs.doc(`parties/${code}`).update({members:firebase.firestore.FieldValue.arrayRemove(me)});
    persist();
    toast("You left the party. Your own progress is untouched.");
  }catch(e){partyFail(e);player.party=was;}
  ui.partyBusy=false;ui.partyLeaveAsk=false;render();
}
function partyRename(){
  if(!party||!fb)return;const name=(ui.ptRename||"").trim().slice(0,40);ui.partyRenaming=false;
  if(name&&name!==party.doc.name)fb.fs.doc(`parties/${party.code}`).update({name}).catch(e=>{partyFail(e);render();});
  render();
}
function partyCheer(id){
  if(!party)return;const it=party.feed.find(f=>f.id===id),me=myUid();if(!it||it.uid===me)return;
  const on=!(it.cheers||{})[me];
  it.cheers=Object.assign({},it.cheers||{});if(on)it.cheers[me]=true;else delete it.cheers[me];render();
  fb.fs.doc(`parties/${party.code}/feed/${id}`).update({["cheers."+me]:on?true:firebase.firestore.FieldValue.delete()}).catch(e=>console.warn("cheer",e&&e.code));
  if(on){bump("cheers");SFX.play("coin");checkAch();persist();}
}
function partyNudge(uid){
  if(!party)return;const td=today();
  const nd=player.nudged&&player.nudged.d===td?player.nudged:{d:td,u:[]};if(nd.u.includes(uid))return;
  player.nudged={d:td,u:nd.u.concat(uid)};const c=party.cards[uid];
  const habitOnly=c&&c.hb&&c.hb.left&&(c.days||{})[td]; // they've played today, but a habit's still waiting
  partyPost("nudge",`nudged ${c?c.name:"a crewmate"}: ${habitOnly?HABIT_NUDGES[Math.floor(Math.random()*HABIT_NUDGES.length)]:NUDGE_LINES[Math.floor(Math.random()*NUDGE_LINES.length)]}`,null,{to:uid});
  persist();toast(`Nudge sent to ${c?c.name:"your crewmate"}.`);render();
}
function partyInvite(){
  if(!party)return;const link=location.origin+location.pathname+"?join="+party.code;
  const done=()=>toast("Invite link copied. Send it to your crew: they sign in with Google and land straight in the party.");
  try{navigator.clipboard.writeText(link).then(done,()=>{ui.partyLink=link;render();});}catch(e){ui.partyLink=link;render();}
}
/* An invite link (?join=CODE) fills the code in and opens the Party tab. */

/* Google Calendar (v3.31.0): dated quests are written into a "The Crawl" calendar in your Google account.
   Sign-in is Google's own token pop-up (Google Identity Services), asking only for calendar.app.created: the app can
   make its own calendars and edit events on them, and can't see the rest of your calendar. Tokens last an hour and
   aren't stored; the first sync after that asks again (one tap). The calendar's id rides in the save (player.gcal) so
   every device writes to the same calendar. Event ids are derived from quest ids, so a sync is an idempotent upsert:
   open dated quests (not habits) become all-day events on their due date; done or deleted ones are removed.
   Setup: GCAL_CLIENT_ID is the OAuth web client id from the Google Cloud project (see HANDOFF.md). */
const GCAL_CLIENT_ID="804200374000-2qmsg291ubop41snvno9meklq7s6ur77.apps.googleusercontent.com";
const GCAL={tok:null,exp:0,busy:false,err:"",last:0,timer:null,lib:null};
const gcalClientId=()=>GCAL_CLIENT_ID||(prefs.gcalId||"").trim();
const gcalEvId=id=>"cr"+[...String(id)].map(c=>c.charCodeAt(0).toString(16).padStart(2,"0")).join("");
function gcalLib(){if(window.google&&google.accounts&&google.accounts.oauth2)return Promise.resolve();
  if(GCAL.lib)return GCAL.lib;
  return GCAL.lib=new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;
    s.onload=()=>ok();s.onerror=()=>{GCAL.lib=null;no(new Error("Couldn't reach Google. Check the connection."));};document.head.appendChild(s);});}
function gcalToken(interactive){
  if(GCAL.tok&&Date.now()<GCAL.exp-60000)return Promise.resolve(GCAL.tok);
  if(!interactive)return Promise.reject(new Error("expired"));
  const cid=gcalClientId();if(!cid)return Promise.reject(new Error("No Google client id yet (see the setup steps)."));
  return gcalLib().then(()=>new Promise((ok,no)=>{
    const c=google.accounts.oauth2.initTokenClient({client_id:cid,scope:"https://www.googleapis.com/auth/calendar.app.created",
      callback:r=>{if(r&&r.access_token){GCAL.tok=r.access_token;GCAL.exp=Date.now()+(+r.expires_in||3600)*1000;ok(GCAL.tok);}else no(new Error((r&&r.error)||"Google sign-in was cancelled."));},
      error_callback:e=>no(new Error(e&&e.type==="popup_closed"?"Google sign-in was closed.":e&&e.type==="popup_failed_to_open"?"The pop-up was blocked. Allow pop-ups for this site and try again.":"Google sign-in failed."))});
    c.requestAccessToken({prompt:prefs.gcalOn?"":"consent",login_hint:(typeof fb!=="undefined"&&fb&&fb.user&&fb.user.email)||undefined});}));}
async function gcalApi(method,path,body){const t=await gcalToken(false).catch(()=>null);if(!t)throw new Error("expired");
  const r=await fetch("https://www.googleapis.com/calendar/v3/"+path,{method,headers:Object.assign({Authorization:"Bearer "+t},body?{"Content-Type":"application/json"}:{}),body:body?JSON.stringify(body):undefined});
  if(r.status===401){GCAL.tok=null;throw new Error("expired");}
  if(r.status===204)return null;const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error((j.error&&j.error.message)||("Calendar error "+r.status));e.status=r.status;throw e;}return j;}
async function gcalCalendar(){
  const g=player.gcal||{};
  if(g.cal){try{await gcalApi("GET","calendars/"+encodeURIComponent(g.cal));return g.cal;}catch(e){if(e.status!==404&&e.status!==403)throw e;}}
  const c=await gcalApi("POST","calendars",{summary:"The Crawl",description:"Dated quests from The Crawl. Edits here are overwritten; change quests in the app.",
    timeZone:(Intl.DateTimeFormat().resolvedOptions().timeZone)||"UTC"});
  player.gcal=Object.assign({},g,{cal:c.id});persist();return c.id;}
function gcalWanted(){const m={};
  for(const t of tasks){if(t.done||!t.due||t.habit)continue;
    const end=addDays(t.due,1),desc=[EFFORT[t.effort]&&EFFORT[t.effort].n,t.est?t.est+" min":"",t.rec?recLabel(t.rec):""].filter(Boolean).join(" · ");
    m[gcalEvId(t.id)]={summary:t.title,description:(desc?desc+"\n":"")+"From The Crawl",start:{date:t.due},end:{date:end},status:"confirmed",
      transparency:"transparent",reminders:{useDefault:false},extendedProperties:{private:{crawl:t.id}}};}
  return m;}
async function gcalSync(interactive){
  if(GCAL.busy)return;GCAL.busy=true;GCAL.err="";renderGcalCtl();
  try{
    await gcalToken(interactive);const cal=encodeURIComponent(await gcalCalendar());
    prefs.gcalOn=true;const sent=prefs.gcalSent&&prefs.gcalSent.cal===player.gcal.cal?prefs.gcalSent:{cal:player.gcal.cal,ev:{}};
    const want=gcalWanted();let n=0,del=0;
    for(const [id,ev] of Object.entries(want)){const sig=JSON.stringify([ev.summary,ev.description,ev.start.date]);if(sent.ev[id]===sig)continue;
      try{await gcalApi("PUT",`calendars/${cal}/events/${id}`,ev);}
      catch(e){if(e.status===404)await gcalApi("POST",`calendars/${cal}/events`,Object.assign({id},ev));else throw e;}
      sent.ev[id]=sig;n++;}
    for(const id of Object.keys(sent.ev)){if(want[id])continue;
      try{await gcalApi("DELETE",`calendars/${cal}/events/${id}`);}catch(e){if(e.status!==404&&e.status!==410)throw e;}
      delete sent.ev[id];del++;}
    prefs.gcalSent=sent;GCAL.last=Date.now();savePrefs();
    if(interactive)toast(`<b>Calendar synced.</b> ${Object.keys(want).length} dated quest${Object.keys(want).length===1?"":"s"} in “The Crawl”${n||del?` (${n} updated, ${del} removed)`:""}.`,"info");
  }catch(e){GCAL.err=e.message==="expired"?"":e.message;if(interactive&&GCAL.err)toast("<b>Calendar:</b> "+esc(GCAL.err),"bad");}
  finally{GCAL.busy=false;savePrefs();renderGcalCtl();}}
/* After any change, a quiet sync a few seconds later while this hour's token is still good. */
function gcalSoon(){if(!prefs.gcalOn||!GCAL.tok||Date.now()>GCAL.exp-60000)return;clearTimeout(GCAL.timer);GCAL.timer=setTimeout(()=>gcalSync(false),4000);}
function renderGcalCtl(){const el=$("gcalCtl");if(!el)return;
  const cid=gcalClientId(),on=prefs.gcalOn,live=GCAL.tok&&Date.now()<GCAL.exp-60000;
  const st=GCAL.busy?"Syncing…":GCAL.err?`<span class="bad">${esc(GCAL.err)}</span>`:on?(live?`Connected. Changes sync by themselves${GCAL.last?`; last sync ${new Date(GCAL.last).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}`:""}.`:"Connected. Tap Sync now to bring the calendar up to date (Google asks again once an hour)."):"Put quests with a due date on your Google Calendar, in their own “The Crawl” calendar.";
  el.innerHTML=`<p class="muted" style="margin:0 0 8px">${st}</p>
    ${!GCAL_CLIENT_ID?`<label class="gcal-id"><span class="muted">Google client id</span><input type="text" id="gcalId" value="${esc(prefs.gcalId||"")}" placeholder="…apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>`:""}
    <div class="gcal-btns"><button class="btn gold" type="button" id="gcalGo"${!cid||GCAL.busy?" disabled":""}>${on?"Sync now":"Connect Google Calendar"}</button>
    ${on?`<button class="btn" type="button" id="gcalOff">Disconnect</button>`:""}</div>`;
  const i=$("gcalId");if(i)i.onchange=()=>{prefs.gcalId=i.value.trim();savePrefs();renderGcalCtl();};
  $("gcalGo").onclick=()=>gcalSync(true);
  const off=$("gcalOff");if(off)off.onclick=()=>{
    if(GCAL.tok&&window.google&&google.accounts)try{google.accounts.oauth2.revoke(GCAL.tok,()=>{});}catch(e){}
    GCAL.tok=null;prefs.gcalOn=false;prefs.gcalSent=null;savePrefs();renderGcalCtl();
    toast("Calendar disconnected. The “The Crawl” calendar stays in Google until you delete it there.","info");};}
