/* ---------- Backup ---------- */
/* The save lives only in this artifact's store, so a downloadable copy protects it.
   Downloads go through the viewer's save prompt; restoring replaces the save after a confirmation. */
let dl=null;
function backupData(){return {app:"crawl",version:1,exportedAt:new Date().toISOString(),player:JSON.parse(JSON.stringify(player)),tasks:JSON.parse(JSON.stringify(tasks))};}
function markBackedUp(){player.lastBackup=Date.now();persist();render();}
async function downloadBackup(){
  const text=JSON.stringify(backupData(),null,2);
  if(dl){
    try{
      const r=await dl.save({filename:`crawl-backup-${today()}.json`,data:text});
      if(r&&r.status==="saved"){markBackedUp();toast("Backup saved. Keep the file somewhere safe, like iCloud Drive.");}
    }catch(e){
      const c=e&&e.code;
      if(c==="declined")return;
      if(c==="rate_limited"){toast("A save prompt is already open.");return;}
      dl=null;ui.backupText=text;render();toast("Downloads aren't available here, so your backup is shown as text instead.","bad");
    }
    return;
  }
  if(!window.claude){
    try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));a.download=`crawl-backup-${today()}.json`;
      document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);
      markBackedUp();toast("Backup downloaded. Keep the file somewhere safe, like iCloud Drive or Google Drive.");return;}catch(e){}
  }
  ui.backupText=text;render();
}
function copyBackup(){
  const text=ui.backupText||JSON.stringify(backupData(),null,2);
  try{
    navigator.clipboard.writeText(text).then(()=>{ui.backupText=null;markBackedUp();toast("Backup copied. Paste it into a note or a file named crawl-backup.json.");},
      ()=>{ui.backupText=text;render();const t=$("backupText");if(t){t.focus();t.select();}});
  }catch(e){ui.backupText=text;render();}
}
function readBackupFile(file){
  const fr=new FileReader();
  fr.onload=()=>{
    try{
      const b=JSON.parse(fr.result);
      if(!b||(b.app!=="crawl"&&b.app!=="questlog")||!b.player||typeof b.player!=="object"||!Array.isArray(b.tasks))throw new Error("not a backup");
      const okId=x=>typeof x==="string"&&/^[A-Za-z0-9_\-.~:@+]{1,120}$/.test(x)&&x!=="."&&x!=="..";
      const tk=b.tasks.filter(t=>t&&typeof t==="object"&&typeof t.title==="string").map(t=>Object.assign({},t,{id:okId(t.id)?t.id:newId()}));
      if(b.app==="questlog"){
        ui.restore=null;
        ui.importQL={tasks:tk.filter(t=>!t.done&&EFFORT[t.effort]).map(t=>Object.assign(t,{stat:fixStat(t.stat)})),samples:Array.isArray(b.player.samples)?b.player.samples:[],at:b.exportedAt||null};
        const bp=$("backup");if(bp&&bp.scrollIntoView)setTimeout(()=>bp.scrollIntoView({behavior:"smooth",block:"center"}),50);
      }else{ui.importQL=null;ui.restore={player:b.player,tasks:tk,at:b.exportedAt||null};}
    }catch(e){ui.restore=null;ui.importQL=null;toast("That file isn't a Crawl or Questlog backup. Choose a file named like crawl-backup-2026-10-05.json or questlog-backup-2026-10-05.json.","bad");}
    render();
  };
  fr.onerror=()=>toast("Couldn't read that file. Try choosing it again.","bad");
  fr.readAsText(file);
}
/* Copy open quests (and estimate history) from a Questlog backup. The crawler's own progress here is untouched,
   and quests get fresh step payouts and chains since anything they paid out belongs to Questlog. */
function applyImport(){
  const r=ui.importQL;if(!r)return;ui.importQL=null;
  const have=new Set(tasks.map(t=>t.id));let n=0;
  ui.quiet=true;
  for(const src of r.tasks){
    const t=JSON.parse(JSON.stringify(src));
    if(have.has(t.id))t.id=newId();
    t.done=false;t.created=Date.now();delete t.stepXp;delete t.stepGold;delete t.lastDone;delete t.doneAt;delete t.xpEarned;
    if(t.rec)t.chain=0;else delete t.chain;
    if(Array.isArray(t.steps))t.steps=t.steps.map(x=>({id:x.id||newId(),text:String(x.text||"").slice(0,120),done:false}));
    tasks=tasks.concat(t);store.saveTask(t).catch(writeFailed);have.add(t.id);n++;
  }
  ui.quiet=false;
  const seen=new Set(player.samples.map(x=>x.i));
  player.samples=player.samples.concat(r.samples.filter(x=>x&&x.e>0&&x.a>0&&!seen.has(x.i))).sort((a,b)=>(b.d||0)-(a.d||0)).slice(0,400);
  pushEvent(`Imported ${n} quest${n===1?"":"s"} from Questlog`);
  persist();
  render();toast(`<b>Imported ${n} quest${n===1?"":"s"} from Questlog.</b><br><span class="quip">${esc(fill("Fresh content for the show. {name} brought homework from another dungeon."))}</span>`,"quest");
}
/* ---------- Restore points ----------
   Once a day (the first time the save is open and confirmed), and right before any restore, a copy of the whole save
   (crawler and quests) is kept: the last 7 days plus 3 "before restore" copies on this device (IndexedDB), and the
   same in your account once firestore.rules has the backups rule (until then the account copy quietly does nothing).
   Settings → Backup lists them; picking one shows the usual "Replace my save" check first. */
const RP={uid:null,db:null,list:null,loading:false,cloud:true,keepDays:7,keepPre:3};
function rpIdb(){if(RP.db)return RP.db;RP.db=new Promise((res,rej)=>{try{const r=indexedDB.open("crawl-restore",1);
  r.onupgradeneeded=()=>{r.result.createObjectStore("pts",{keyPath:"id"});};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});return RP.db;}
function rpTx(mode,fn){return rpIdb().then(db=>new Promise((res,rej)=>{const tx=db.transaction("pts",mode),st=tx.objectStore("pts");const out=fn(st);
  tx.oncomplete=()=>res(out&&out.result!==undefined?out.result:undefined);tx.onerror=()=>rej(tx.error);}));}
function rpSummary(p,ts){return {lv:levelInfo(+p.xp||0).L,gold:Math.round(+p.gold||0),open:ts.filter(t=>!t.done).length,name:p.name||""};}
function rpPrune(list,del){const who=list.filter(x=>(x.uid||null)===(RP.uid||null));
  const days=who.filter(x=>!x.pre).sort((a,b)=>b.at-a.at),pre=who.filter(x=>x.pre).sort((a,b)=>b.at-a.at);
  days.slice(RP.keepDays).concat(pre.slice(RP.keepPre)).forEach(x=>del(x.id));}
async function rpSave(pre){
  if(!playerExists||!loadedP||!loadedT)return;
  const d=backupData(),at=Date.now(),id=(RP.uid||"local")+"|"+today()+(pre?"|pre-"+at:"");
  const rec=Object.assign({id,uid:RP.uid||null,at,day:today(),pre:!!pre,j:JSON.stringify(d)},rpSummary(d.player,d.tasks));
  try{await rpTx("readwrite",st=>st.put(rec));const all=await rpTx("readonly",st=>st.getAll());rpPrune(all||[],k=>rpTx("readwrite",st=>st.delete(k)).catch(()=>{}));}catch(e){console.warn("restore point (device)",e);}
  if(RP.cloud&&store&&store.backups&&rec.j.length<900000){
    const cid=today()+(pre?"-pre-"+at:"");
    store.backups.put(cid,{at,day:today(),pre:!!pre,lv:rec.lv,gold:rec.gold,open:rec.open,data:d}).then(()=>
      store.backups.list().then(l=>rpPrune(l.map(x=>Object.assign(x,{uid:RP.uid})),k=>store.backups.del(k).catch(()=>{})))).catch(e=>{
      if(e&&e.code==="permission-denied")RP.cloud=false;else console.warn("restore point (account)",e);});
  }
  RP.list=null;if(RP.loading)RP.again=true;else if($("gearWrap")&&!$("gearWrap").hidden)rpLoad();
}
// Called after every render: the day's first restore point, once this device holds the server's real copy.
function rpTick(){
  if(!playerExists||!loadedP||!loadedT||!store||(store.isFresh&&!store.isFresh()))return;
  if(player.spareFix&&!RP.fixing)spareRescue();
  const k="rp:"+(RP.uid||"local");if(prefs[k]===today())return;prefs[k]=today();savePrefs();
  setTimeout(()=>rpSave(false),3000);
}
/* v3.17.0 briefly kept the spare-step count in player.spare, which already holds your spare gear copies, so banking
   a step wiped them. normPlayer flags a wiped save (spareFix); this puts the copies back from the newest restore point
   (this device or the account) that still has them. */
async function spareRescue(){
  RP.fixing=true;const pts=[];
  try{(await rpTx("readonly",st=>st.getAll())||[]).filter(x=>(x.uid||null)===(RP.uid||null)).forEach(x=>{try{pts.push({at:x.at,p:JSON.parse(x.j).player});}catch(e){}});}catch(e){}
  if(store&&store.backups){try{(await store.backups.list()).forEach(x=>{if(x.data&&x.data.player)pts.push({at:typeof x.at==="number"?x.at:0,p:x.data.player});});}catch(e){}}
  const ok=pts.filter(x=>x.p&&x.p.spare&&typeof x.p.spare==="object"&&!Array.isArray(x.p.spare)).sort((a,b)=>b.at-a.at)[0];
  delete player.spareFix;
  if(ok){const sp={};for(const [k,v] of Object.entries(ok.p.spare))if(+v>0)sp[k]=Math.max(+v,spareN(k));player.spare=Object.assign({},player.spare,sp);
    const n=Object.values(sp).reduce((a,b)=>a+b,0);
    if(n)toast(`A bug in the last update wiped your spare gear copies. ${n} ${n===1?"copy is":"copies are"} back, from your restore point of ${new Date(ok.at).toLocaleDateString()}.`);}
  persist();render();RP.fixing=false;
}
async function rpLoad(){
  if(RP.loading)return;RP.loading=true;const out=[];
  try{(await rpTx("readonly",st=>st.getAll())||[]).filter(x=>(x.uid||null)===(RP.uid||null)).forEach(x=>out.push({src:"device",id:x.id,at:x.at,pre:x.pre,lv:x.lv,gold:x.gold,open:x.open}));}catch(e){}
  if(RP.cloud&&store&&store.backups){try{(await store.backups.list()).forEach(x=>{
    const at=typeof x.at==="number"?x.at:Date.now();if(out.some(o=>Math.abs(o.at-at)<60000))return; // the same copy this device already has
    out.push({src:"account",id:x.id,at,pre:x.pre,lv:x.lv,gold:x.gold,open:x.open,data:x.data});});}catch(e){if(e&&e.code==="permission-denied")RP.cloud=false;}}
  RP.list=out.sort((a,b)=>b.at-a.at);RP.loading=false;
  if(RP.again){RP.again=false;RP.list=null;return rpLoad();}
  renderBackup();
}
async function rpPick(id){
  const x=(RP.list||[]).find(y=>y.id===id);if(!x)return;let d=x.data;
  if(!d){try{const r=await rpTx("readonly",st=>st.get(id));d=r&&JSON.parse(r.j);}catch(e){}}
  if(!d||!d.player||!Array.isArray(d.tasks)){toast("That restore point couldn't be read.","bad");return;}
  ui.restore={player:d.player,tasks:d.tasks,at:x.at,point:true};render();
  const bp=$("backup");if(bp&&bp.scrollIntoView)setTimeout(()=>bp.scrollIntoView({behavior:"smooth",block:"center"}),50);
}
function applyRestore(){
  const r=ui.restore;if(!r)return;ui.restore=null;
  rpSave(true); // so this restore can itself be undone from the list
  const keep=new Set(r.tasks.map(t=>t.id));
  const gone=tasks.filter(t=>!keep.has(t.id));
  player=normPlayer(JSON.parse(JSON.stringify(r.player)));
  tasks=r.tasks;
  persist();
  gone.forEach(t=>store.deleteTask(t.id).catch(writeFailed));
  tasks.forEach(t=>store.saveTask(t).catch(writeFailed));
  render();toast(`Save restored from your backup${r.at?" of "+new Date(r.at).toLocaleDateString(undefined,{month:"short",day:"numeric"}):""}.`);
}
function renderBackup(){
  const el=$("backup");
  const last=player.lastBackup;const days=last?Math.floor((Date.now()-last)/864e5):null;
  const stale=playerExists&&(!last||days>=7);
  const when=last?new Date(last).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"}):"";
  let h=`<div class="backup"><div class="status${stale?" stale":""}">${last?`Last backup: ${when}${days>=1?` (${days} day${days===1?"":"s"} ago)`:" (today)"}.`:"No backup yet."}${stale?" Your save exists only inside this app, so download a copy now and then.":""}</div>
    <div class="acts"><button class="btn gold" type="button" id="bkDownload">${dl||!window.claude?"Download backup":"Show backup"}</button><button class="btn" type="button" id="bkRestore">Restore or import a backup</button></div>
    <div class="muted" style="font-size:14px">Restore takes a Crawl backup. A Questlog backup imports its open quests instead.</div>`;
  if(ui.backupText){
    h+=`<div class="restore"><label class="label" for="backupText">Your backup</label><textarea id="backupText" readonly>${esc(ui.backupText)}</textarea>
      <div class="acts"><button class="btn gold" type="button" id="bkCopy">Copy backup</button><button class="btn ghost" type="button" id="bkClose">Done</button></div>
      <div class="muted" style="font-size:14px">Paste it into a file named crawl-backup.json to keep it.</div></div>`;
  }
  if(ui.importQL){
    const r=ui.importQL,n=r.tasks.length,rep=r.tasks.filter(t=>t.rec).length;
    h+=`<div class="restore"><div>This is a <b>Questlog</b> backup${r.at?` from <b>${esc(new Date(r.at).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))}</b>`:""} with <b>${n}</b> open quest${n===1?"":"s"}${rep?` (${rep} repeating)`:""}.</div>
      <div class="muted" style="font-size:14px">Import copies those quests onto your board here, along with your estimate history. Your crawler's level, gold, gear and boxes here aren't affected, and Questlog keeps its own copy.</div>
      <div class="acts"><button class="btn gold" type="button" id="bkImport" ${n?"":"disabled"}>Import ${n} quest${n===1?"":"s"}</button><button class="btn ghost" type="button" id="bkImpCancel">Cancel</button></div></div>`;
  }
  if(ui.restore){
    const r=ui.restore,p=r.player,open=r.tasks.filter(t=>!t.done).length;
    const cur=levelInfo(player.xp).L,lv=levelInfo(+p.xp||0).L;
    h+=`<div class="restore"><div>This backup${r.at?` from <b>${esc(new Date(r.at).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))}</b>`:""} has a Level <b>${lv}</b> character with <b>${+p.xp||0}</b> XP, <b>${+p.gold||0}</b> gold and <b>${open}</b> open quest${open===1?"":"s"}.</div>
      <div class="muted" style="font-size:14px">Restoring replaces your current save: Level ${cur}, ${player.xp} XP, ${tasks.filter(t=>!t.done).length} open quests. ${r.point?"A restore point of your current save is kept first, so you can switch back from the list.":"Download a backup of your current save first if you might want it back."}</div>
      <div class="acts"><button class="btn danger" type="button" id="bkApply">Replace my save</button><button class="btn ghost" type="button" id="bkCancel">Cancel</button></div></div>`;
  }
  if(playerExists){
    if(!RP.list&&!RP.loading)setTimeout(rpLoad,0);
    const fmt=t=>new Date(t).toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
    h+=`<div class="rplist"><div class="label">Restore points</div>
      <div class="muted" style="font-size:14px">Kept automatically: one a day for the last week, plus a copy from right before any restore.${RP.cloud&&store&&store.backups?"":" On this device only."}</div>
      ${RP.list?RP.list.length?RP.list.map(x=>`<div class="rprow"><span><b>${esc(fmt(x.at))}</b>${x.pre?` <span class="chip">before a restore</span>`:""}<br><span class="muted">Level ${x.lv} · ${(+x.gold||0).toLocaleString()} gold · ${x.open} open quest${x.open===1?"":"s"} · ${x.src==="account"?"in your account":"this device"}</span></span><button class="btn sm" type="button" data-rp="${esc(x.id)}">Restore…</button></div>`).join(""):`<div class="muted" style="font-size:14px">The first one is made today.</div>`:`<div class="muted" style="font-size:14px">Loading…</div>`}</div>`;
  }
  el.innerHTML=h+`</div>`;
  el.querySelectorAll("[data-rp]").forEach(b=>b.onclick=()=>rpPick(b.dataset.rp));
  $("bkDownload").onclick=downloadBackup;
  $("bkRestore").onclick=()=>{const f=$("restoreFile");f.value="";f.click();};
  const on=(id,fn)=>{const b=$(id);if(b)b.onclick=fn;};
  on("bkCopy",copyBackup);on("bkClose",()=>{ui.backupText=null;render();});
  on("bkApply",applyRestore);on("bkCancel",()=>{ui.restore=null;render();});
  on("bkImport",applyImport);on("bkImpCancel",()=>{ui.importQL=null;render();});
}
function renderHeader(){
  const v=$("viewers");if(v)v.innerHTML=`${ic("tally")} ${fmtViewers(player.viewers)} watching`;
  const st=standings();
  const fl=$("floorNo");if(fl)fl.textContent=playerExists&&player.boss&&player.boss.tier!=null?`Floor ${floorOf()} · ${player.boss.defeated?"cleared":hunting(player.boss)?"exploring":TIERS[player.boss.tier].n}${st?` · Rank #${st.rank}`:""}`:"";
}
function wirePetZoom(el){el.querySelectorAll("[data-zpet]").forEach(b=>{b.onclick=()=>zoomPet(b.dataset.zpet);b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomPet(b.dataset.zpet);}};});}
function renderPet(){
  const el=$("pet");const keys=Object.keys(player.pets||{});
  if(!playerExists&&!keys.length){el.innerHTML=`<div class="muted" style="font-size:14px;margin-top:8px">Your pet arrives once the show starts. Add a quest to begin.</div>`;return;}
  if(!keys.length){
    el.innerHTML=`<div class="muted" style="font-size:14px;margin:8px 0">Choose a companion. Every quest you finish builds your bond, and higher bond means bigger bonuses. Three more pets hatch from rare eggs in Gold and Platinum boxes.</div>
      <div class="petlist">${Object.keys(PETS).filter(k=>PETS[k].starter).map(k=>`<div class="petrow"><div class="petpic sm zoomable" data-zpet="${k}" role="button" tabindex="0" aria-label="${esc(PETS[k].n)} up close">${petSVG(k)}</div>
        <div class="what"><b>${esc(PETS[k].n)}</b><span>${esc(PETS[k].line)}</span><span class="pfx">${esc(PETS[k].passive(1))} at bond 1 · <b>${esc(PETS[k].ab)}</b>: ${esc(PETS[k].abd)}</span></div>
        <button class="btn gold" type="button" data-choose="${k}">Choose</button></div>`).join("")}</div>`;
    el.querySelectorAll("[data-choose]").forEach(b=>b.onclick=()=>choosePet(b.dataset.choose));wirePetZoom(el);return;
  }
  const a=activePet(),k=a.key,L=bondLevel(a.bond),sulk=petSulking(),tf=trinketFx(player),EL=petLevel(player,a);
  const lo=40*(L-1)**2,hi=40*L*L,prog=L>=10?1:(a.bond-lo)/(hi-lo);
  const others=keys.filter(x=>x!==k);
  const petH=`<div class="petcard"><div class="petpic zoomable${sulk?" sulk":""}" data-zpet="${k}" role="button" tabindex="0" aria-label="${esc(a.name)} up close">${petSVG(k,{trinket:wearing(player).trinket})}</div>
    <div class="what">
      ${ui.renamingPet===k?`<input class="name" id="petName" maxlength="30" value="${esc(a.name)}" aria-label="Pet name">`:`<button class="petname" id="petNameBtn" title="Rename">${esc(a.name)}</button>`}
      <div class="muted" style="font-size:14px">${esc(PETS[k].n)} · <span class="chip ${sulk?"sulk":"happy"}">${sulk?"Sulking":"Happy"}</span></div>
      <div class="barrow" style="margin-top:6px"><div class="top"><span class="label">Bond level ${L}${L>=10?" · max":""}</span><span class="num">${L>=10?a.bond:`${a.bond-lo} / ${hi-lo}`}</span></div>
        <div class="bar bond" role="progressbar" aria-label="Bond" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog*100)}"><b style="width:${(prog*100).toFixed(1)}%"></b></div></div>
    </div></div>
    <div class="pfxbox"><div><span class="label">Passive</span> ${esc(PETS[k].passive(EL))}${tf.item&&tf.lv?` <span class="muted">(acts as bond ${EL} thanks to the ${esc(tf.item.n)})</span>`:""}</div>
      ${tf.item?`<div><span class="label">Trinket</span> <span class="rar-${tf.item.rar}">${esc(tf.item.n)}</span>: ${esc(tf.item.d)}</div>`:""}<div><span class="label">${esc(PETS[k].ab)}</span> ${esc(PETS[k].abd)}${k==="raccoon"?` (${10-(a.scav||0)} to go)`:""}${k==="tortoise"&&player.boss&&player.shellWeek===player.boss.week?" (used this floor)":""}</div>
      ${sulk?`<div class="err" style="font-weight:600">Sulking: no finished quests in 3 days. Bonuses are paused until you finish one.</div>`:""}</div>
    ${others.length?`<div class="label" style="margin-top:10px">Your other pets</div><div class="petlist">${others.map(x=>`<div class="petrow"><div class="petpic sm zoomable" data-zpet="${x}" role="button" tabindex="0" aria-label="${esc(player.pets[x].name)} up close">${petSVG(x)}</div><div class="what"><b>${esc(player.pets[x].name)}</b><span>${esc(PETS[x].n)} · bond ${bondLevel(player.pets[x].bond)}</span></div><button class="btn" type="button" data-setpet="${x}">Make active</button></div>`).join("")}</div>`:""}
    <div class="muted" style="font-size:14px;margin-top:8px">${keys.length} of ${Object.keys(PETS).length} pets found. Only your active pet's bonuses count, and only it gains bond.</div>`;
  if(sameHtml(el,petH))return;
  el.innerHTML=petH;
  el.querySelectorAll("[data-setpet]").forEach(b=>b.onclick=()=>setPet(b.dataset.setpet));wirePetZoom(el);
  const nb=$("petNameBtn");if(nb)nb.onclick=()=>{ui.renamingPet=k;render();const i=$("petName");if(i){i.focus();i.select();}};
  const ni=$("petName");if(ni){ni.onkeydown=e=>{if(e.key==="Enter")renamePet(k,ni.value);if(e.key==="Escape"){ui.renamingPet=null;render();}};ni.onblur=()=>renamePet(k,ni.value);}
}
/* ---------- Inventory: paper doll + item grid, with tooltips ---------- */
const RAR_ORDER=["magical","legendary","epic","rare","uncommon","common"];

const SLOT_NAME={head:"Head",armor:"Body",weapon:"Weapon",gloves:"Hands",boots:"Feet",cape:"Back",ring:"Ring",trinket:"Pet",belt:"Belt"};
const pct=v=>Math.round(v*100);
/* Inventory cell backgrounds: one colour per tier, consumables their own. */
const RAR_BG={common:"#e6dcc6",uncommon:"#bccde3",rare:"#ead79a",epic:"#d3c0e6",legendary:"#efc596",magical:"none",cons:"#bfd8cf"}; // tinted parchment; the tint and the cell edge give the rarity
const UNIQUE_BG="linear-gradient(135deg,#8a6a24 0%,#d4ad55 22%,#f6e8b8 38%,#c99c3e 52%,#8a6a24 68%,#ecd48a 86%,#a07c2c 100%)";
const tierIcon=(id,key)=>lootIconSVG(id).replace(/<rect width="100" height="100" fill="[^"]+"\/>/,`<rect width="100" height="100" fill="${RAR_BG[key]}"/>`);
const BRICK_TILE="url(\"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="112" height="60"><rect width="112" height="60" fill="#2b2440"/><g stroke="#111" stroke-width="3" fill="#3b3156"><rect x="3" y="3" width="50" height="24" rx="3"/><rect x="59" y="3" width="50" height="24" rx="3" fill="#41365d"/><rect x="-25" y="33" width="50" height="24" rx="3" fill="#41365d"/><rect x="31" y="33" width="50" height="24" rx="3"/><rect x="87" y="33" width="50" height="24" rx="3"/></g><path d="M15 12 l8 6 l6 -3 M70 44 l6 5 l5 -2" fill="none" stroke="#111" stroke-width="1.6"/></svg>')+"\")";
function invTorch(side){return `<svg class="invtorch ${side}" viewBox="0 0 40 110" aria-hidden="true"><g stroke="#111" stroke-width="3" stroke-linejoin="round"><path d="M16 58 L24 58 L23 104 L17 104 Z" fill="#7a4a26"/><path d="M8 48 L32 48 L28 62 L12 62 Z" fill="#5b5f6e"/></g><g class="flame"><path d="M20 4 Q38 26 33 40 Q30 52 20 52 Q10 52 7 40 Q4 22 20 4 Z" fill="#ff8a1f" stroke="#111" stroke-width="3"/><path d="M20 20 Q29 32 26 42 Q20 50 14 42 Q12 32 20 20 Z" fill="#d4ad55"/></g></svg>`;}
function fxLines(f){const L=[];if(!f)return L;
  if(f.xp)L.push(`+${pct(f.xp)}% XP`);if(f.gold)L.push(`+${pct(f.gold)}% gold`);if(f.dmg)L.push(`+${pct(f.dmg)}% boss damage`);
  if(f.hp)L.push(`+${f.hp} max HP`);if(f.lv)L.push(`Pet counts as +${f.lv} bond level${f.lv>1?"s":""}`);if(f.rate)L.push(`Bond grows ${f.rate>=1?"twice as fast":pct(f.rate)+"% faster"}`);if(f.armor)L.push(`Overdue damage −${pct(f.armor)}%`);if(f.win)L.push(`Accuracy window ${pct(f.win)}% wider each side`);return L;}
function itemLines(it,p){
  const L=[],b=bonusOf(it,p||player);
  if(it.slot==="belt"){L.push(`${it.belt} hotbar slots`);if(it.heal)L.push(`Healing potions heal ${pct(it.heal)}% more`);return L;}
  if(it.slot==="armor")L.push(`Overdue damage −${pct(b)}%`);
  else if(it.slot==="gloves")L.push(`+${pct(b)}% boss damage`);
  else if(it.slot==="boots")L.push(`${pct(b)}% faster movement speed (chance a quest moves you an extra room)`,`+${hpOf(it,p||player)} max HP`);
  else if(it.slot!=="ring"&&it.slot!=="trinket"&&it.bonus>0)L.push(`+${pct(b)}% XP`);
  {const s=mwOf(p||player,it.id);if(s)L.push(`Masterwork ${"★".repeat(s)}: +${s*20}% to its bonus`);}
  L.push(...fxLines(it.fx),...fxLines(it.mfx));
  return L.length?L:["Cosmetic"];
}
function itemStatus(it){
  const p=player,w=wearing(p);
  if(it.slot==="trinket"){const a=activePet(p);if(!a)return {on:false,t:"You need a pet before it can wear this"};
    return w.trinket===it.id?{on:true,t:`Worn by ${a.name}: active`}:{on:false,t:`Only counts while ${a.name} wears it`};}
  if(it.slot==="belt"){const bb=bestBelt(p);return bb&&bb.id===it.id?{on:true,t:"Active: your biggest belt sets your hotbar, even when not worn"}:{on:false,t:`Inactive: ${bb?bb.n:"another belt"} gives as many slots or more`};}
  if(it.slot==="ring")return w.ring===it.id?{on:true,t:"Worn: its perk is active"}:{on:false,t:"Perk only counts while you wear it"};
  if(!(it.bonus>0)&&!it.mfx)return {on:w[it.slot]===it.id,t:w[it.slot]===it.id?"Worn (looks only)":"Cosmetic: wear it for the look"};
  const b=bestOwned(p,it.slot);
  return b&&b.id===it.id?{on:true,t:"Active: your best "+SLOT_NAME[it.slot].toLowerCase()+" counts even when not worn"}:{on:false,t:`Inactive: ${b?b.n:"another item"} is better`};
}
function invCell(it,eq,tall){
  return `<button type="button" class="invcell r-${it.rar}${eq?" eq":""}"${it.rar!=="magical"?` style="background:${RAR_BG[it.rar]}"`:""} data-inv="${it.id}" aria-label="${esc(it.n)}${eq?" (equipped)":""}">${tall==="weapon"?tallWeaponSVG(it.id,RAR_BG[it.rar]):tall==="belt"?tierIcon(it.id,it.rar).replace('viewBox="0 0 100 100"','viewBox="0 29 100 38" preserveAspectRatio="xMidYMid slice"'):tall?tierIcon(it.id,it.rar).replace("<svg ",'<svg preserveAspectRatio="xMidYMid slice" '):tierIcon(it.id,it.rar)}${eq?`<span class="eqtag" aria-hidden="true">E</span>`:""}${mwOf(player,it.id)?`<span class="mwbadge" aria-hidden="true">${"★".repeat(mwOf(player,it.id))}</span>`:""}</button>`;
}
const INV_CATS=[["all","All"],["weapon","Weapons"],["armor","Body"],["head","Head"],["gloves","Hands"],["boots","Feet"],["cape","Back"],["ring","Rings"],["trinket","Pet"],["belt","Belts"],["cons","Bag"]];
const INV_PAGE=25;
function renderInv(){
  const el=$("inv");if(!el||!playerExists)return;
  const p=player,w=wearing(p);
  const slotCell=slot=>{const it=ITEMS.find(x=>x.id===w[slot]);
    return `<div class="dslot ds-${slot}"><span class="dlabel">${SLOT_NAME[slot]}</span>${it?invCell(it,true,slot==="weapon"?"weapon":slot==="armor"?"armor":slot==="belt"?"belt":false):`<button type="button" class="invcell invempty" data-invslot="${slot}" aria-label="Empty ${SLOT_NAME[slot]} slot"><span>${SLOT_NAME[slot]}</span></button>`}</div>`;};
  el.style.setProperty("--brick",BRICK_TILE);
  const doll=`<div class="doll">${invTorch("l")}${invTorch("r")}<svg class="sil" viewBox="0 0 100 160" aria-hidden="true"><circle cx="50" cy="22" r="15"/><path d="M28 42 Q50 34 72 42 L82 92 L72 94 L68 62 L68 100 L64 152 L53 152 L50 108 L47 152 L36 152 L32 100 L32 62 L28 94 L18 92 Z"/></svg>${["head","cape","weapon","armor"].map(slotCell).join("")}<div class="ds-side">${slotCell("ring")+slotCell("gloves")}</div>${slotCell("trinket")+slotCell("boots")+slotCell("belt")}</div>`;
  const gx=gearFx(p),xpB=XP_SLOTS.reduce((s,sl)=>{const b=bestOwned(p,sl);return s+bonusOf(b,p);},0)+gx.xp;
  const cut=armorCut(p),rcut=rawCut(p);
  const tot=[xpB?`+${pct(xpB)}% XP`:"",gx.gold?`+${pct(gx.gold)}% gold`:"",gx.dmg?`+${pct(gx.dmg)}% boss damage`:"",cut?`overdue damage −${pct(cut)}%${rcut>cut+.005?` (soft cap; ${pct(rcut)}% raw)`:""}`:"",gx.hp?`+${gx.hp} max HP`:"",gx.win?`accuracy +${pct(gx.win)}%`:""].filter(Boolean);
  const items=ITEMS.filter(i=>p.owned.includes(i.id)).sort((a,b)=>SLOTS.findIndex(x=>x[0]===a.slot)-SLOTS.findIndex(x=>x[0]===b.slot)||RAR_ORDER.indexOf(a.rar)-RAR_ORDER.indexOf(b.rar));
  const cons=[];
  if((p.potions||0)>0)cons.push({k:"potion",n:p.potions});
  for(const k of Object.keys(CONSUMABLES))if(bagN(k))cons.push({k,n:bagN(k)});
  /* Backpack pages: a tab per kind of gear, 25 slots a page, arrows when a tab overflows. */
  const cat=INV_CATS.some(c=>c[0]===ui.invCat)?ui.invCat:"all";
  const shown=cat==="cons"?[]:items.filter(it=>cat==="all"||it.slot===cat),showCons=cat==="all"||cat==="cons";
  const cellsAll=shown.map(it=>invCell(it,w[it.slot]===it.id).replace("</button>",spareN(it.id)?`<span class="qty" title="${spareN(it.id)} spare">×${1+spareN(it.id)}</span></button>`:"</button>"))
    .concat(showCons?cons.map(c=>`<button type="button" class="invcell r-cons${c.k==="focus"&&p.focused?" eq":""}" data-cons="${c.k}" aria-label="${c.n} ${esc(c.k==="potion"?"Healing potion":CONSUMABLES[c.k].n)}">${tierIcon(c.k,"cons")}<span class="qty">${c.n}</span></button>`):[]);
  const pages=Math.max(1,Math.ceil(cellsAll.length/INV_PAGE)),pg=Math.min(Math.max(0,ui.invPage||0),pages-1);ui.invPage=pg;
  const cells=cellsAll.slice(pg*INV_PAGE,(pg+1)*INV_PAGE);
  const total=Math.max(15,Math.ceil(cells.length/5)*5);
  for(let k=cells.length;k<total;k++)cells.push(`<span class="invcell blank" aria-hidden="true"></span>`);
  const cnt=k=>k==="all"?items.length+cons.length:k==="cons"?cons.length:items.filter(i=>i.slot===k).length;
  const spares=Object.values(p.spare||{}).reduce((a,b)=>a+b,0);
  const invH=`${doll}<div class="invtot">${tot.length?`Gear bonuses: ${tot.join(" · ")}`:"No gear bonuses yet. Loot boxes and the shop are where gear comes from."}</div>
    ${giftPanel()}
    <div class="backpack"><div class="label bp-head"><span>Backpack · ${items.length} item${items.length===1?"":"s"}${spares?` · ${spares} spare${spares===1?"":"s"}`:""}${cons.length?` · ${cons.reduce((s,c)=>s+c.n,0)} consumables`:""}</span>
      <label class="keepdupe" title="When on, duplicate gear goes in your backpack instead of being sold for gold"><input type="checkbox" id="keepDupes" ${p.keepDupes?"checked":""}> Keep duplicates</label></div>
    <div class="bp-tabs" role="tablist" aria-label="Backpack sections">${INV_CATS.filter(([k])=>k==="all"||cnt(k)).map(([k,n])=>`<button type="button" role="tab" class="bp-tab${k===cat?" on":""}" data-bpcat="${k}" aria-selected="${k===cat}">${n} <i>${cnt(k)}</i></button>`).join("")}</div>
    <div class="invgrid">${cells.join("")}</div>
    ${pages>1?`<div class="bp-pages"><button type="button" class="btn sm ghost" data-bppg="-1" ${pg?"":"disabled"} aria-label="Previous page">‹</button><span>Page ${pg+1} of ${pages}</span><button type="button" class="btn sm ghost" data-bppg="1" ${pg<pages-1?"":"disabled"} aria-label="Next page">›</button></div>`:""}
    <div class="tiers">${[["common","Common"],["uncommon","Magic"],["rare","Rare"],["legendary","Legendary"],["magical","Unique"],["cons","Consumable"]].map(([k,n])=>`<span><i style="background:${k==="magical"?UNIQUE_BG:RAR_BG[k]}"></i>${n}</span>`).join("")}</div><div class="invhint">${typeof matchMedia==="function"&&matchMedia("(hover:hover)").matches?"Hover an item for its stats; click to equip or use it.":"Tap an item for its stats and to equip or use it."}</div></div>
    <div class="invtip" id="invTip" role="dialog" aria-live="polite" hidden></div>`;
  if(sameHtml(el,invH))return;
  el.innerHTML=invH;
  wireInv(el);
  el.querySelectorAll("[data-bpcat]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invCat=b.dataset.bpcat;ui.invPage=0;ui.invPin=null;renderInv();});
  el.querySelectorAll("[data-bppg]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPage=(ui.invPage||0)+(+b.dataset.bppg);ui.invPin=null;renderInv();});
  const kd=$("keepDupes");if(kd)kd.onchange=()=>{player.keepDupes=kd.checked;persist();toast(kd.checked?"Duplicates now go in your backpack. Sell or trade them from there.":"Duplicates will be sold for gold again.");renderInv();};
  wireGifts(el);
  if(ui.invPin){const c=el.querySelector(`[data-inv="${ui.invPin}"],[data-cons="${ui.invPin}"],[data-invslot="${ui.invPin}"]`);if(c)showInvTip(c,true);else ui.invPin=null;}
}
function invTipHtml(cell,pinned){
  const p=player,w=wearing(p);
  if(cell.dataset.invslot){const sl=cell.dataset.invslot,n=ITEMS.filter(i=>i.slot===sl&&p.owned.includes(i.id)).length;
    return `<b>Empty ${SLOT_NAME[sl]} slot</b><div class="tline muted">${n?`You own ${n} item${n>1?"s":""} for this slot. Tap one in your backpack to wear it.`:"Nothing for this slot yet. Keep opening boxes."}</div>`;}
  if(cell.dataset.cons){const k=cell.dataset.cons,isP=k==="potion",c=isP?{n:"Healing potion",d:`Restores ${healAmt(p)} HP`}:CONSUMABLES[k],n=isP?p.potions:bagN(k);
    let act="";
    if(pinned&&isP)act=`<button class="btn gold sm" type="button" data-tipdrink ${p.hp>=maxHp(p)?"disabled":""}>${p.hp>=maxHp(p)?"Already at full HP":"Drink"}</button>`;
    else if(pinned&&k==="focus")act=`<button class="btn gold sm" type="button" data-tipfocus ${p.focused?"disabled":""}>${p.focused?"Already focused":"Drink"}</button>`;
    else if(pinned&&k==="mana"){const kn=(p.spells||[]).length,full=(p.mp||0)>=MP_MAX;act=`<button class="btn gold sm" type="button" data-tipmana ${!kn||full?"disabled":""}>${!kn?"No spells to fuel yet":full?"Mana already full":"Drink"}</button>`;}
    else if(pinned&&k==="antidote")act=`<button class="btn gold sm" type="button" data-tipanti ${p.poison?"":"disabled"}>${p.poison?"Drink":"You're not poisoned"}</button>`;
    else if(pinned)act=`<span class="muted tline">Use it from a quest's ⋯ menu or your belt.</span>`;
    if(pinned&&POTION_KINDS.has(k)&&sickLeft()>0)act=`<span class="tline psnwarn">🤢 Potion sickness for ${fmtLeft(sickLeft())}. Drinking this now will poison you.</span>`+act;
    if(pinned){const on=beltRow().indexOf(k);act+=on>=0?`<span class="muted tline">On your belt · slot ${on+1}</span>`:`<button class="btn sm" type="button" data-tipbelt="${k}">Put on belt</button>`;}
    return `<div class="thead"><span class="tico">${tierIcon(k,"cons")}</span><div><b>${esc(c.n)}</b><div class="tsub">Consumable · ${n} in your bag</div></div></div><div class="tline">${esc(c.d)}</div>${act?`<div class="tacts">${act}</div>`:""}`;}
  const it=ITEMS.find(x=>x.id===cell.dataset.inv);if(!it)return "";
  const st=itemStatus(it),worn=w[it.slot]===it.id,cur=ITEMS.find(x=>x.id===w[it.slot]);
  const hands=it.slot==="weapon"?(!ONE_HANDED.has(it.base||it.id)?" · Two-handed":" · One-handed"):"";
  const magicNote=it.mnote?`<div class="tline tmagic">${esc(it.mnote)}</div>`:it.magic?`<div class="tline tmagic">${{fire:"Wreathed in flame while you wield it.",frost:"Frost creeps along the blade while you wield it.",storm:"Lightning crackles around the head while you wield it.",radiant:"You glow. Everyone can tell. You're insufferable.",venom:"Drips. Constantly. Mind the carpet.",shadow:"Wisps of ignored notifications curl off it while you wear it.",arcane:"The gem watches. It already knows how long that task will take.",stars:"A little night sky twinkles behind you.",ember:it.slot==="trinket"?"Smoulders around your pet's neck. It's fine. It's warm.":"The gem pulses like a heartbeat."}[it.magic]||""}</div>`:"";
  const sp=spareN(it.id),canGive=party&&partyMembers().length>1;
  const acts=pinned?`<div class="tacts">${worn?`<button class="btn sm" type="button" data-tipunequip="${it.slot}">Unequip</button>`:`<button class="btn gold sm" type="button" data-tipequip="${it.id}">Equip${cur?` (replaces ${esc(cur.n)})`:""}</button>`}${sp?`<button class="btn sm" type="button" data-tipsell="${it.id}">Sell a spare · ${dupeValue(it)}g</button>`:""}${canSalvage(it.id)?`<button class="btn sm" type="button" data-tipsalv="${it.id}">Salvage${sp?" a spare":""} · ${matTxt(SALVAGE[it.rar])}</button>`:""}${canGive?`<button class="btn sm" type="button" data-tipgive="${it.id}">🎁 Give or trade</button>`:""}</div>`:`<div class="tline muted thint">Click to ${worn?"unequip":"equip"}</div>`;
  return `<div class="thead"><span class="tico${it.rar==="magical"?" uq":""}">${tierIcon(it.id,it.rar)}</span><div><b class="rar-${it.rar}">${esc(it.n)}</b><div class="tsub">${RARITY[it.rar].n} · ${SLOT_NAME[it.slot]}${hands}${worn?" · Equipped":""}${spareN(it.id)?` · ${spareN(it.id)} spare`:""}</div></div></div>
    <ul class="tstats">${itemLines(it).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>${magicNote}
    <div class="tline ${st.on?"ton":"toff"}">${esc(st.t)}</div>${acts}`;
}
function showInvTip(cell,pinned){
  const el=$("inv"),tip=$("invTip");if(!el||!tip)return;
  tip.innerHTML=invTipHtml(cell,pinned);tip.hidden=false;tip.classList.toggle("pinned",!!pinned);
  el.querySelectorAll(".invcell.sel").forEach(c=>c.classList.remove("sel"));if(pinned)cell.classList.add("sel");
  const r=cell.getBoundingClientRect(),R=el.getBoundingClientRect(),tw=tip.offsetWidth||260,th=tip.offsetHeight||140;
  let left=r.left-R.left+r.width/2-tw/2;left=Math.max(0,Math.min(left,R.width-tw));
  let top=r.bottom-R.top+6;if(r.bottom+th+8>(window.innerHeight||900)&&r.top-th-6>0)top=r.top-R.top-th-6;
  tip.style.left=left+"px";tip.style.top=top+"px";
  tip.querySelectorAll("[data-tipequip]").forEach(b=>b.onclick=e=>{e.stopPropagation();const it=ITEMS.find(x=>x.id===b.dataset.tipequip);ui.invPin=null;equip(it.slot,it.id);toast(`Equipped ${it.n}.`);});
  tip.querySelectorAll("[data-tipunequip]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPin=null;equip(b.dataset.tipunequip,null);});
  tip.querySelectorAll("[data-tipsell]").forEach(b=>b.onclick=e=>{e.stopPropagation();sellSpare(b.dataset.tipsell);});
  tip.querySelectorAll("[data-tipsalv]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPin=null;tip.hidden=true;confirmSalvage(b.dataset.tipsalv);});
  tip.querySelectorAll("[data-tipgive]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPin=null;tip.hidden=true;openGive(b.dataset.tipgive);});
  tip.querySelectorAll("[data-tipdrink]").forEach(b=>b.onclick=e=>{e.stopPropagation();drink();});
  tip.querySelectorAll("[data-tipbelt]").forEach(b=>b.onclick=e=>{e.stopPropagation();beltAdd(b.dataset.tipbelt);});
  tip.querySelectorAll("[data-tipfocus]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPin=null;drinkFocus();});
  tip.querySelectorAll("[data-tipmana]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPin=null;drinkMana();});
  tip.querySelectorAll("[data-tipanti]").forEach(b=>b.onclick=e=>{e.stopPropagation();ui.invPin=null;drinkAntidote();});
}
function hideInvTip(){const tip=$("invTip");if(tip&&!ui.invPin){tip.hidden=true;}}
function wireInv(el){
  const hover=typeof matchMedia==="function"&&matchMedia("(hover:hover)").matches;
  el.querySelectorAll(".invcell:not(.blank)").forEach(c=>{
    const key=c.dataset.inv||c.dataset.cons||c.dataset.invslot;
    if(hover){c.onmouseenter=()=>{if(!ui.invPin)showInvTip(c,false);};c.onmouseleave=()=>hideInvTip();}
    c.onfocus=()=>{if(!ui.invPin)showInvTip(c,false);};c.onblur=()=>setTimeout(hideInvTip,0);
    c.onclick=e=>{e.stopPropagation();if(ui.invPin===key){ui.invPin=null;const t=$("invTip");if(t)t.hidden=true;c.classList.remove("sel");return;}ui.invPin=key;if(c.dataset.inv)selectSound();showInvTip(c,true);};
  });
  if(!wireInv.done){wireInv.done=true;
    document.addEventListener("click",e=>{if(ui.invPin&&!e.target.closest(".invtip,.invcell")){ui.invPin=null;const t=$("invTip");if(t)t.hidden=true;document.querySelectorAll(".invcell.sel").forEach(x=>x.classList.remove("sel"));}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.invPin){ui.invPin=null;const t=$("invTip");if(t)t.hidden=true;}});}
}
/* Loot boxes open only somewhere safe: the Safe Room tab or your quarters. The Inventory keeps your collection and a pointer. */
function goBoxes(){setTab("safe");render();setTimeout(()=>{const p=$("boxPanel");if(p){p.scrollIntoView({behavior:"smooth",block:"start"});p.classList.remove("flash");void p.offsetWidth;p.classList.add("flash");}},80);}
function boxListHTML(){const bx=player.boxes||[];if(!bx.length)return "";
  return BOX_ORDER.filter(t=>bx.some(b=>b.tier===t)).map(t=>{const these=bx.filter(b=>b.tier===t).sort((a,b)=>a.at-b.at);
    return `<div class="boxrow"><div class="bico">${boxIconSVG(t)}</div><div class="what"><b>${these.length>1?these.length+"× ":""}${esc(BOXES[t].n)}</b><span>From ${esc(these[0].from||"the dungeon")}${these.length>1?` and ${these.length-1} more`:""}</span></div>
      <button class="btn gold" type="button" data-openbox="${these[0].id}">Open</button></div>`;}).join("");}
// Every item's icon, greyed out until owned. Hundreds of icons, so it's built only when the Collection is open and reused until what you own changes.
function collectGrid(){const k=ITEMS.length+"|"+player.owned.join(",");if(ui.collG&&ui.collG.k===k)return ui.collG.h;
  const h=ITEMS.map(i=>`<span class="mini-ico${player.owned.includes(i.id)?"":" no"}" title="${player.owned.includes(i.id)?esc(i.n):"Not found yet"}">${lootIconSVG(i.id)}</span>`).join("");ui.collG={k,h};return h;}
function renderBoxes(){
  {const n=$("boxNote");if(n){const k=(player.boxes||[]).length,e=(player.eggs||[]).length,owned=ITEMS.filter(i=>player.owned.includes(i.id)).length;
    n.innerHTML=`<div class="boxes">${k||e?`<div class="boxnote"><div><b>${k?`${k} loot box${k===1?"":"es"}`:""}${k&&e?" and ":""}${e?`${e} Mystery Egg${e===1?"":"s"}`:""} waiting.</b><span class="muted">Crawlers only open loot somewhere safe: the Safe Room${hasQt()?" or your quarters":""}. Carrying unopened boxes draws rival crawlers.</span></div><button class="btn gold sm" type="button" id="toBoxes">To the Safe Room</button></div>`
      :`<div class="muted" style="font-size:14px">No loot boxes waiting. When you earn one, open it in the Safe Room.</div>`}
      <details class="collect" id="collectBox"${prefs.collectOpen?" open":""}><summary>Collection: <b>${owned}</b> of ${ITEMS.length}</summary><div class="collect-grid">${prefs.collectOpen?collectGrid():""}</div></details></div>`;
    {const cb=$("collectBox");if(cb)cb.addEventListener("toggle",()=>{prefs.collectOpen=cb.open;savePrefs();const g=cb.querySelector(".collect-grid");if(g&&cb.open&&!g.firstChild)g.innerHTML=collectGrid();});}
    const tb=$("toBoxes");if(tb)tb.onclick=goBoxes;}}
  const el=$("boxes");if(!el)return;const bx=player.boxes||[];
  {const pn=$("boxPanel");if(pn)pn.hidden=!bx.length&&!(player.eggs||[]).length;}
  const owned=ITEMS.filter(i=>player.owned.includes(i.id)).length;
  const coll="";
  const eggs=(player.eggs||[]).map(e=>`<div class="boxrow"><div class="bico">${petSVG("egg")}</div><div class="what"><b>Mystery Egg</b><span>Something inside is already judging you</span></div><button class="btn gold" type="button" data-hatch="${e.id}">Hatch</button></div>`).join("");
  const wireEggs=()=>el.querySelectorAll("[data-hatch]").forEach(b=>b.onclick=()=>hatchEgg(b.dataset.hatch));
  const bag="";
  const wireBag=()=>{el.querySelectorAll("[data-usefocus]").forEach(b=>b.onclick=drinkFocus);el.querySelectorAll("[data-usemana]").forEach(b=>b.onclick=drinkMana);el.querySelectorAll("[data-useanti]").forEach(b=>b.onclick=drinkAntidote);el.querySelectorAll("[data-bagdrink]").forEach(b=>b.onclick=drink);};
  if(!bx.length&&eggs){el.innerHTML=`<div class="boxes">${bag}${eggs}${coll}</div>`;wireEggs();wireBag();return;}
  if(!bx.length){
    el.innerHTML=`<div class="boxes">${bag}<div class="muted" style="font-size:14px">No loot boxes. You earn them from achievements, level-ups and floor bosses, or buy one in the shop, you impatient gremlin. This is where you open them: the dungeon's rules, not ours.</div>${coll}</div>`;wireBag();return;
  }
  const rows=boxListHTML();
  el.innerHTML=`<div class="boxes">${bag}${eggs}${rows}${coll}</div>`;
  el.querySelectorAll("[data-openbox]").forEach(b=>b.onclick=()=>openBox(b.dataset.openbox));wireEggs();wireBag();
}
function renderAch(){
  const el=$("achs");const got=ACH.filter(a=>player.ach[a.id]).sort((a,b)=>player.ach[b.id]-player.ach[a.id]);
  const rew=a=>a.box?` · ${esc(BOXES[a.box].n)}`:a.gold?` · ${a.gold} gold`:"";
  const row=a=>`<div class="ach got"><div class="badge" aria-hidden="true">★</div><div><b>${esc(a.n)}</b><span>${esc(a.line)}${rew(a)}</span></div></div>`;
  const locked=ACH.filter(a=>!player.ach[a.id]);
  const chip=a=>a.sec?`<span class="achchip sec" title="Secret. Keep crawling.">???</span>`:`<span class="achchip" tabindex="0" title="${esc(a.how)}${a.box?" · "+esc(BOXES[a.box].n):a.gold?" · "+a.gold+" gold":""}">${esc(a.n)}<i>${esc(a.how)}</i></span>`;
  const pct=Math.round(got.length/ACH.length*100);
  const show=ui.achAll?locked:locked.slice(0,24);
  el.innerHTML=`<div class="achbar" role="progressbar" aria-label="Achievements earned" aria-valuemin="0" aria-valuemax="${ACH.length}" aria-valuenow="${got.length}"><div style="width:${pct}%"></div></div>
    <div class="muted" style="font-size:14px;margin-top:6px">${got.length} of ${ACH.length} unlocked · ${locked.filter(a=>a.sec).length} secret${locked.filter(a=>a.sec).length===1?"":"s"} left</div>
    <div class="achs">${got.length?got.slice(0,3).map(row).join(""):`<div class="muted" style="font-size:14px;padding:6px 0">Nothing yet. Even the first one is embarrassingly easy.</div>`}</div>
    <details${prefs.achOpen?" open":""} id="achMore"><summary class="label" style="margin-top:8px">All achievements</summary>
      ${got.length>3?`<div class="label sub">Unlocked</div><div class="achs">${got.slice(3).map(row).join("")}</div>`:""}
      <div class="label sub">Still locked <span class="muted">(tap one for how)</span></div>
      <div class="achchips">${show.map(chip).join("")}</div>
      ${locked.length>show.length?`<button class="linkbtn" type="button" id="achAllBtn">Show all ${locked.length} locked</button>`:""}
    </details>`;
  $("achMore").addEventListener("toggle",e=>{prefs.achOpen=e.target.open;savePrefs();});
  const ab=$("achAllBtn");if(ab)ab.onclick=()=>{ui.achAll=true;renderAch();};
  el.querySelectorAll(".achchip:not(.sec)").forEach(c=>c.onclick=()=>{const o=c.classList.contains("open");el.querySelectorAll(".achchip.open").forEach(x=>x.classList.remove("open"));if(!o)c.classList.add("open");});
}
function renderSheet(){
  const li=levelInfo(player.xp);const p=player;
  const w=bestOwned(p,"weapon"),a=bestOwned(p,"armor");const wear=wearing(p);
  const streakLive=p.lastDoneDate===today()||p.lastDoneDate===addDays(today(),-1)?p.streak:0;
  const sb=Math.min(Math.max(streakLive,1)-1,5)*5;
  const sheetEl=$("sheet");const sheetH=`
    <div class="who">
      <div class="avatar" id="avatarBox" role="button" tabindex="0" title="See your stats" aria-label="See your character up close"><span class="avedit" aria-hidden="true">⤢</span><div class="print" id="avatar" role="img" aria-label="${esc(avatarDesc(p))}${activePet(p)?`, with ${esc(activePet(p).name)} the ${esc(PETS[activePet(p).key].n)}${petSulking(p)?" sulking":""} at their feet`:""}">${avatarSVG(Object.assign({},wear,{look:p.look},rcLook(p),activePet(p)?{pet:activePet(p).key,petSulk:petSulking(p)}:{},myMood()))}</div><span class="lvl" aria-hidden="true">${roman(li.L)}</span><span class="tc-name" aria-hidden="true">${esc(cardName(p,li.L))}</span></div>
      <div style="min-width:0;flex:1">
        ${ui.editingName
          ?`<input class="name" id="nameInput" maxlength="40" value="${esc(p.name)}" aria-label="Character name">`
          :`<button class="name" id="nameBtn" title="Rename">${esc(p.name)}</button>${skullsOf(mySkulls())}`}
        <button class="linkbtn lookbtn" type="button" id="lookBtn">${p.look?"Change look":"Create your look"}</button>
        <div><span class="title">${esc(titleFor(li.L))}</span> <span class="muted">· Level ${li.L}</span></div>
        ${p.focused?`<div class="focusline">Focused: next quest earns double XP</div>`:""}
        ${raceOf(p)||classOf(p)?`<div class="rcline">${[raceOf(p),classOf(p)].filter(Boolean).map(x=>esc(x.n)).join(" · ")}</div>`:""}
      </div>
    </div>
    <div class="barrow">
      <div class="top"><span class="label">Experience</span><span class="num">${li.into} / ${li.need}</span></div>
      <div class="bar xp" role="progressbar" aria-label="Experience to next level" aria-valuemin="0" aria-valuemax="${li.need}" aria-valuenow="${li.into}"><b style="width:${(li.into/li.need*100).toFixed(1)}%"></b></div>
    </div>
    <div class="barrow">
      <div class="top"><span class="label">Health</span><span class="num">${p.hp} / ${maxHp(player)}</span></div>
      <div class="bar hp${p.poison?" psn":""}" role="progressbar" aria-label="Health" aria-valuemin="0" aria-valuemax="${maxHp(p)}" aria-valuenow="${p.hp}"><b style="width:${Math.max(0,p.hp/maxHp(p)*100).toFixed(1)}%"></b></div>
      ${p.poison?`<div class="stline psn">☠ <b>Poisoned ×${p.poison.n}</b> · −${POISON_DMG*p.poison.n} HP every 15 min until you drink a Poison Antidote</div>`:""}
      ${sickLeft()>0?`<div class="stline sick">🤢 <b>Potion sickness</b> · ${fmtLeft(sickLeft())} left · drinking another potion now will poison you</div>`:""}
    </div>
    ${(p.spells||[]).length?`<div class="barrow"><div class="top"><span class="label">Mana</span><span class="num">${p.mp||0} / ${MP_MAX}</span></div><div class="bar mp" role="progressbar" aria-label="Mana" aria-valuemin="0" aria-valuemax="${MP_MAX}" aria-valuenow="${p.mp||0}"><b style="width:${((p.mp||0)/MP_MAX*100).toFixed(1)}%"></b></div></div>`:""}
    <div class="tiles">
      <div class="tile" id="goldTile"><div class="label">Gold</div><div class="v num" style="color:var(--gold)">${p.gold}</div><div class="s">${p.xp} XP all-time</div></div>
      <div class="tile"><div class="label">Streak</div><div class="v num">${streakLive} day${streakLive===1?"":"s"}</div><div class="s">${streakLive?`+${sb}% XP today`:"Finish a quest to start"}</div></div>
    </div>
    <details class="gear statbox" id="statBox"${prefs.statsOpen!==false?" open":""}><summary class="label">Attributes</summary>
    <div class="stats">${Object.keys(STATS).map(k=>{const x=p.stats[k]||0;return `
      <div class="stat" title="${esc(STATS[k].hint)}"><div class="top"><span>${STATS[k].n} <span class="num muted">Lv ${lvlOf(p,k)}</span>${raceMod(p,k)?` <span class="rmod ${raceMod(p,k)>0?"up":"down"}">${raceMod(p,k)>0?"+":"−"}${Math.abs(raceMod(p,k))} race</span>`:""}</span><span class="fxv">${lvlOf(p,k)>1?esc(fxText(k,p)):"No bonus yet"}</span></div>
      <div class="bar"><b style="width:${(statProg(x)*100).toFixed(1)}%"></b></div></div>`;}).join("")}
    </div></details>
    <details class="gear" id="wearBox"${prefs.wearOpen?" open":""}>
      <summary class="label">Wearing &amp; gear bonuses</summary>
      <div class="wearlist">${SLOTS.map(([slot,label,none])=>{const it=ITEMS.find(x=>x.id===wear[slot]);
        return `<span><span class="muted">${label}:</span> ${it?`<b class="rar-${it.rar}">${esc(it.n)}</b>`:`<span class="muted">${slot==="armor"?esc(outfitDesc(p)):none}</span>`}</span>`;}).join("")}</div>
      <button class="btn sm" type="button" id="toInv" style="align-self:flex-start;margin-top:6px">Open inventory</button>
      ${(()=>{const act=["weapon","head","cape","armor"].map(s=>bestOwned(p,s)).filter(b=>b&&b.bonus);const rg=ITEMS.find(i=>i.id===wear.ring);if(rg)act.push(rg);
        return `<div class="bonus">${act.length?`Active bonuses: ${act.map(b=>`<span class="rar-${b.rar}">${esc(b.n)}</span> ${b.d.replace("Overdue","overdue")}`).join(" · ")}. Your best gear in each slot counts whatever you wear; a ring only counts while it's on.`:p.owned.length?"Your gear so far is cosmetic.":"Buy gear in the safe room shop or pull it from loot boxes."}</div>`;})()}
    </details>`;
  if(sameHtml(sheetEl,sheetH))return; // nothing changed: keep the panel (and its handlers) as it is
  sheetEl.innerHTML=sheetH;
  {const wb=$("wearBox");if(wb)wb.addEventListener("toggle",()=>{prefs.wearOpen=wb.open;savePrefs();});const sb=$("statBox");if(sb)sb.addEventListener("toggle",()=>{prefs.statsOpen=sb.open;savePrefs();});}
  const ti=$("toInv");if(ti)ti.onclick=()=>{setTab("loot");const ip=$("invPanel");if(ip&&ip.scrollIntoView)setTimeout(()=>ip.scrollIntoView({behavior:"smooth",block:"start"}),50);};
  const lb=$("lookBtn");if(lb)lb.onclick=openLook;
  const ab=$("avatarBox");if(ab){ab.onclick=zoomMe;ab.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomMe();}};}
  const nb=$("nameBtn");if(nb)nb.onclick=()=>{ui.editingName=true;render();const i=$("nameInput");i.focus();i.select();};
  const ni=$("nameInput");if(ni){ni.onkeydown=e=>{if(e.key==="Enter")rename(ni.value);if(e.key==="Escape"){ui.editingName=false;render();}};ni.onblur=()=>rename(ni.value);}
}

/* ---------- Your weeks (v3.31.0) ----------
   Insights from what's already saved: finished quests (doneAt, the crawl day they count for), habits' recent
   history, and quest attributes. One series per chart, in gold; every bar names its value on hover, and each
   chart has a table view. */
function insData(){
  const td=today(),from=addDays(td,-27),done=tasks.filter(t=>t.done&&t.doneAt);
  const days=[];for(let i=27;i>=0;i--)days.push(addDays(td,-i));
  const per={};days.forEach(d=>per[d]=0);const hrs=Array(24).fill(0),wd=Array(7).fill(0),wdN=Array(7).fill(0),st={};
  for(const t of done){const d=dayOf(t.doneAt);if(d<from||d>td)continue;per[d]++;hrs[new Date(t.doneAt).getHours()]++;wd[dow(d)]++;st[t.stat]=(st[t.stat]||0)+1;}
  days.forEach(d=>wdN[dow(d)]++);
  const wk=weekOf(td),thisW=days.filter(d=>d>=wk).reduce((s,d)=>s+per[d],0),lastW=days.filter(d=>d<wk&&d>=addDays(wk,-7)).reduce((s,d)=>s+per[d],0);
  const habits=tasks.filter(t=>t.habit&&t.rec&&!t.done).map(t=>{const h=Object.values(t.habit.hist||{});const dn=h.filter(x=>x==="d").length;return {n:t.title,chain:t.chain||0,rate:h.length?dn/h.length:null};});
  return {days,per,hrs,wd,wdN,st,thisW,lastW,habits,total:days.reduce((s,d)=>s+per[d],0)};
}
function barChart(vals,labels,opt){
  const W=opt.w||320,H=opt.h||110,pad=18,n=vals.length,max=Math.max(1,...vals),bw=(W-8)/n,gap=Math.max(1,Math.min(4,bw*.25));
  const bars=vals.map((v,i)=>{const h=Math.round((H-pad-6)*v/max),x=4+i*bw+gap/2,w=Math.max(2,bw-gap),y=H-pad-h,r=Math.min(4,w/2,h/2);
    const shape=h>0?`<path d="M${x.toFixed(1)} ${H-pad} V${(y+r).toFixed(1)} Q${x.toFixed(1)} ${y} ${(x+r).toFixed(1)} ${y} H${(x+w-r).toFixed(1)} Q${(x+w).toFixed(1)} ${y} ${(x+w).toFixed(1)} ${(y+r).toFixed(1)} V${H-pad} Z" fill="currentColor"${opt.hi===i?"":` opacity=".72"`}/>`:"";
    return `<g class="ins-bar"><title>${esc(opt.tip(i,v))}</title><rect x="${(4+i*bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H-pad}" fill="transparent"/>${shape}</g>`;}).join("");
  const ticks=labels.map((l,i)=>l?`<text x="${(4+i*bw+bw/2).toFixed(1)}" y="${H-4}" text-anchor="middle">${esc(l)}</text>`:"").join("");
  return `<svg class="ins-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria)}"><line x1="4" x2="${W-4}" y1="${H-pad+.5}" y2="${H-pad+.5}" class="ins-base"/>${bars}<g class="ins-ticks">${ticks}</g></svg>`;
}
const insTable=(head,rows)=>`<details class="ins-tbl"><summary>Show as a table</summary><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(String(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`;
function renderInsights(){
  const el=$("insights");if(!el||!playerExists)return;
  const D=insData();
  if(D.total<3){const h=`<p class="muted" style="margin:0">Finish a few quests and this fills in: how many you clear each day, when you get things done, which days are strongest and how your habits are holding.</p>`;if(!sameHtml(el,h))el.innerHTML=h;return;}
  const fmt=d=>new Date(d+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"});
  const delta=D.thisW-D.lastW;
  const c1=barChart(D.days.map(d=>D.per[d]),D.days.map((d,i)=>i%7===0?fmt(d):""),{hi:27,aria:`Quests finished each day for the last four weeks. ${D.total} in all.`,tip:(i,v)=>`${fmt(D.days[i])}: ${v} quest${v===1?"":"s"}`});
  const hl=["12a","","","3a","","","6a","","","9a","","","12p","","","3p","","","6p","","","9p","",""];
  const hr=i=>`${i%12===0?12:i%12} ${i<12?"a.m.":"p.m."}`;
  const pk=D.hrs.indexOf(Math.max(...D.hrs)),pkL=pk===0?"midnight":pk===12?"noon":hr(pk);
  const c2=barChart(D.hrs,hl,{aria:`Quests finished by hour of the day. Busiest around ${pkL}.`,tip:(i,v)=>`${hr(i)}: ${v}`});
  const wdOrder=[1,2,3,4,5,6,0],avg=wdOrder.map(i=>D.wdN[i]?+(D.wd[i]/D.wdN[i]).toFixed(1):0),best=wdOrder[avg.indexOf(Math.max(...avg))];
  const c3=barChart(avg,wdOrder.map(i=>DOW[i]),{w:220,aria:`Average quests per weekday. Best day: ${DOW[best]}.`,tip:(i,v)=>`${DOW[wdOrder[i]]}: ${v} a day on average`});
  const sts=Object.keys(STATS).map(k=>[k,D.st[k]||0]).sort((a,b)=>b[1]-a[1]),sm=Math.max(1,...sts.map(x=>x[1]));
  const statRows=sts.map(([k,v])=>`<div class="ins-row"><span>${esc(STATS[k].n)}</span><span class="ins-hbar"><b style="width:${(v/sm*100).toFixed(1)}%"></b></span><span class="num">${v}</span></div>`).join("");
  const hab=D.habits.length?D.habits.map(h=>`<div class="ins-row"><span>${esc(h.n)}</span><span class="ins-hbar"><b style="width:${h.rate==null?0:(h.rate*100).toFixed(0)}%"></b></span><span class="num">${h.rate==null?"new":Math.round(h.rate*100)+"%"}</span></div>`).join(""):`<p class="muted" style="margin:0">No habits yet. Make a repeating quest a Habit to see how it holds.</p>`;
  const h=`<div class="ins-hero"><div><b class="num">${D.thisW}</b><span>this week</span></div><div><b class="num">${D.lastW}</b><span>last week</span></div>
      <div class="ins-d ${delta>=0?"up":"down"}">${delta===0?"Even with last week":delta>0?`${delta} ahead of last week`:`${-delta} behind last week`}</div></div>
    <div class="ins-block"><div class="label">Each day, last 4 weeks</div>${c1}${insTable(["Day","Quests"],D.days.slice().reverse().map(d=>[fmt(d),D.per[d]]))}</div>
    <div class="ins-two"><div class="ins-block"><div class="label">Time of day</div>${c2}<div class="muted ins-note">Busiest around ${pkL}.</div>${insTable(["Hour","Quests"],D.hrs.map((v,i)=>[hr(i),v]))}</div>
      <div class="ins-block"><div class="label">By weekday</div>${c3}<div class="muted ins-note">${DOW[best]} is your strongest day.</div>${insTable(["Day","Average"],wdOrder.map((i,j)=>[DOW[i],avg[j]]))}</div></div>
    <div class="ins-block"><div class="label">What you trained (4 weeks)</div>${statRows}</div>
    <div class="ins-block"><div class="label">Habits holding (last 5 weeks)</div>${hab}</div>`;
  if(!sameHtml(el,h))el.innerHTML=h;
}
/* ---------- Estimate accuracy ---------- */
const MIN_N=5;
function allSamples(){
  const seen=new Set(player.samples.map(s=>s.i));
  const extra=tasks.filter(t=>t.done&&t.actual>0&&t.est>0&&!seen.has(t.id))
    .map(t=>({i:t.id,e:t.est,a:t.actual,f:t.effort,s:t.stat,d:t.doneAt||0,p:null}));
  return player.samples.concat(extra).sort((a,b)=>b.d-a.d);
}
function median(xs){if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b);const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;}
function summarize(ss){
  const ratios=ss.map(s=>s.a/s.e);
  return {n:ss.length,med:median(ratios),within:ss.length?ratios.filter(r=>r>=.8&&r<=1.25).length/ss.length:0,
    est:ss.reduce((x,s)=>x+s.e,0),act:ss.reduce((x,s)=>x+s.a,0),
    err:median(ratios.map(r=>Math.abs(Math.log2(r))))};
}
const sizeBucket=e=>e<=15?"Quick (15 min or less)":e<=45?"Short (30–45 min)":e<=90?"Medium (1–1½ h)":"Long (2 h or more)";
const SIZE_ORDER=["Quick (15 min or less)","Short (30–45 min)","Medium (1–1½ h)","Long (2 h or more)"];
function groupBy(ss,keyFn,order){
  const m=new Map();for(const s of ss){const k=keyFn(s);if(!m.has(k))m.set(k,[]);m.get(k).push(s);}
  return order.filter(k=>m.has(k)).map(k=>[k,summarize(m.get(k))]);
}
const fmtX=r=>r==null?"–":(r>=10?Math.round(r):r>=1.95||r<1?r.toFixed(2).replace(/0$/,""):r.toFixed(1))+"×";
const fmtH=m=>m<60?`${m} min`:`${(m/60).toFixed(m%60?1:0)} h`;
function verdict(r){if(r==null)return "";if(r>1.15)return "over";if(r<.87)return "under";return "ok";}
function meter(r){
  // Log scale from ¼× (left edge) to 4× (right edge); 1× sits in the middle.
  const pos=Math.max(-2,Math.min(2,Math.log2(r)));const pct=pos/4*100;
  const left=pct<0?50+pct:50,width=Math.max(Math.abs(pct),1);
  return `<div class="meter" role="img" aria-label="${fmtX(r)} of estimate"><span class="mid"></span><span class="fill ${verdict(r)}" style="left:${left}%;width:${width}%"></span></div>`;
}
function accRow(label,s){
  return `<div class="acc-row${s.n<MIN_N?" thin":""}"><div class="k" title="${esc(label)}">${esc(label)}<small>${s.n}</small></div>${meter(s.med)}<div class="v num"><b>${fmtX(s.med)}</b> · ${Math.round(s.within*100)}%</div></div>`;
}
/* Best available correction for a quest about to be created: same effort tier, else same attribute, else overall. */
function estimateAdvice(effort,stat){
  const ss=allSamples();if(ss.length<MIN_N)return null;
  const byE=ss.filter(s=>s.f===effort),byS=ss.filter(s=>fixStat(s.s)===stat);
  if(byE.length>=MIN_N)return {r:summarize(byE).med,why:`${EFFORT[effort].n} quests`};
  if(byS.length>=MIN_N)return {r:summarize(byS).med,why:`${STATS[stat].n} quests`};
  return {r:summarize(ss).med,why:"quests"};
}
function renderAccuracy(){
  const ss=allSamples();const el=$("acc");
  if(ss.length<MIN_N){
    el.innerHTML=`<div class="acc"><p class="muted" style="margin:0">Every time you complete a quest, the time you report is compared with your estimate. After ${MIN_N} completions this panel shows whether you tend to run long or short, and where. <b style="color:var(--fg)">${ss.length} of ${MIN_N}</b> so far.</p></div>`;
    return;
  }
  const all=summarize(ss);
  const v=verdict(all.med);
  const sentence=v==="over"?`Your quests usually take <b>${fmtX(all.med)}</b> as long as you estimate. Plan for that.`
    :v==="under"?`Your quests usually take <b>${fmtX(all.med)}</b> of your estimate. You're padding your estimates, which also costs you the accuracy bonus.`
    :`Your estimates are close: quests usually take <b>${fmtX(all.med)}</b> of what you planned.`;
  let trend="";
  if(ss.length>=20){
    const recent=summarize(ss.slice(0,10)).err,before=summarize(ss.slice(10,30)).err;
    trend=recent<before*.85?"Getting more accurate":recent>before*1.15?"Getting less accurate":"Holding steady";
  }
  const kept=ss.filter(s=>s.p===false).length;
  const groups=[
    ["By length",groupBy(ss,s=>sizeBucket(s.e),SIZE_ORDER)],
    ["By effort",groupBy(ss,s=>EFFORT[s.f]?EFFORT[s.f].n:"Other",EFFORT.slice(1).map(e=>e.n))],
    ["By attribute",groupBy(ss,s=>STATS[fixStat(s.s)].n,Object.values(STATS).map(s=>s.n))]];
  el.innerHTML=`<div class="acc">
    <div class="acc-head"><div class="acc-big num">${fmtX(all.med)}</div><p>${sentence}</p></div>
    <div class="acc-facts">
      <div class="tile"><div class="label">On target</div><div class="v num">${Math.round(all.within*100)}%</div><div class="s">within −20% / +25%</div></div>
      <div class="tile"><div class="label">Planned vs spent</div><div class="v num">${fmtH(all.est)} → ${fmtH(all.act)}</div><div class="s">${ss.length} timed quests</div></div>
      <div class="tile"><div class="label">Trend</div><div class="v" style="font-size:17px">${trend||"Too early"}</div><div class="s">${trend?"last 10 vs the 20 before":`needs 20 quests (${ss.length} now)`}</div></div>
    </div>
    <div class="scale" aria-hidden="true"><span></span><div><span>¼×</span><span>½×</span><span>1×</span><span>2×</span><span>4×</span></div><span style="text-align:right">typical · on target</span></div>
    ${groups.map(([title,rows])=>`<div class="acc-group"><div class="label">${title}</div>${rows.map(([k,s])=>accRow(k,s)).join("")}</div>`).join("")}
    <div class="acc-note">Gold means quests run long, blue means you finish early, green means you're on target. Faded rows have fewer than ${MIN_N} quests, so read them loosely.${kept?` You left the pre-filled time unchanged on ${kept} of ${ss.length} quests; if those weren't really spot-on, these numbers look better than reality.`:""}</div>
  </div>`;
}
/* Compact boss views can fold to a single row (portrait, name, HP); remembered per device. Fight buttons stay visible. */
function bossFold(el){
  const mini=!!prefs.bossMini;el.classList.toggle("mini",mini);
  const st=el.querySelector(".boss-strip");if(!st||st.querySelector(".bfold"))return;
  const f=document.createElement("button");f.type="button";f.className="bfold";f.setAttribute("aria-expanded",String(!mini));
  f.setAttribute("aria-label",mini?"Show boss details":"Fold the boss down");f.title=mini?"Show more":"Fold down";f.textContent=mini?"▾":"▴";
  f.onclick=e=>{e.stopPropagation();prefs.bossMini=!mini;savePrefs();renderBoss();const n=$("bossPanel").querySelector(".bfold");if(n)n.focus();};
  st.appendChild(f);}
function renderBoss(){
  const el=$("bossPanel");el.classList.remove("mini");
  if(!loadedP){el.innerHTML=`<div class="label">Floor boss</div>`;return;}
  if(!playerExists){
    el.innerHTML=`<div class="boss-main"><div class="label">Floor 1 · Neighborhood boss</div><div class="bname">A boss is coming</div>
      <div class="muted" style="font-size:14px">Add or complete your first quest and the Floor 1 ladder opens. Up to six bosses hide between you and the stairwell. Every XP you earn hits the one in front of you.</div></div>`;return;
  }
  if(!player.boss||player.boss.tier==null||player.boss.week!==weekStart(today())){if(ensureBoss())persist();}
  // On the Party tab (desktop shows the quest column alongside), the boss window shows your party's raid boss instead
  if(ui.tab==="party"&&party&&party.doc){try{renderRaidPanel(el);return;}catch(e){console.warn("raid panel",e);}}
  const b=player.boss;const td=today();
  const daysLeft=6-daysBetween(b.week,td)+1;
  const endsOn=fmtDue(addDays(b.week,6));
  const hp=bossHp(b),T=TIERS[b.tier],floor=b.floor,tag=BOSS_TAG[b.name]||"";
  const typical=Math.max(1,Math.round(rewardFor(player,{effort:3,est:30},null).xp*(1+statFx(player).dmg)));
  const togo=Math.ceil(hp/typical);
  const fog=themeFx(player).fog&&!b.defeated,hpTxt=fog?"??? / ???":`${hp} / ${b.maxHp}`,barW=fog?100:(hp/b.maxHp*100),togoTxt=fog?"??":togo;
  const fd=finalDay(b),ec=escapeCost(b),LM=lairMode(b);
  const tbar=LM?(fd?`<div class="finalday" role="status"><span class="fd-k">Final day</span> The stairwell closes in <b data-countdown="${stairwellEnd(b)}">${fmtLeft(stairwellEnd(b)-Date.now())}</b>. Any boss you haven't fought stays behind. No penalty, just loot you didn't get.</div>`:"")
    +(straggling()?`<div class="themebar"><span class="themechip strag">Straggler</span><span class="bane">▼ −10% XP through ${esc(fmtDue(player.straggler.until))}. You got caught on the stairs.</span></div>`:""):(fd?`<div class="finalday" role="status"><span class="fd-k">Final day</span> The stairwell closes in <b data-countdown="${stairwellEnd(b)}">${fmtLeft(stairwellEnd(b)-Date.now())}</b>. ${hunting(b)?`The ${esc(T.n)} is still hiding`:`${esc(b.name)} is still standing${fog?"":` with <b>${hp}</b> HP`}`}. ${5-b.tier} more boss${5-b.tier===1?"":"es"} after this one. Bosses left standing just stay behind. No penalty.</div>`:"")
    +(straggling()?`<div class="themebar"><span class="themechip strag">Straggler</span><span class="bane">▼ −10% XP through ${esc(fmtDue(player.straggler.until))}. You got caught on the stairs.</span></div>`:"");
  const closes=daysLeft===1?"tonight":`in ${daysLeft} days`;
  const slain=LM?b.lairs.filter(l=>l.dead).length:0,foundN=LM?b.lairs.filter(l=>l.found).length:0;
  const lairList=LM?`<div class="label">Floor ${floor} bosses</div><ul class="zladder">${b.lairs.map((L,i)=>L.dead?`<li>✔ <b>${esc(L.n)}</b> <span class="muted">${esc(TIERS[L.t].n)}</span></li>`
      :i===b.cur?`<li class="now">⚔ <b>${esc(L.n)}</b> <span class="muted">${esc(TIERS[L.t].n)}, fighting now</span></li>`
      :L.found?`<li><button class="linkbtn" type="button" data-lopen="${i}">${esc(L.n)}</button> <span class="muted">${esc(TIERS[L.t].n)}, ${L.t===5?"at the stairwell":"lair marked"}</span></li>`:"").join("")}${b.lairs.some(l=>!l.found&&!l.dead)?`<li class="muted">· More may be hiding. Nobody tells you how many.</li>`:""}</ul>`:"";
  const ladder=LM?lairList:`<ol class="ladder6" aria-label="Boss ladder, ${b.defeated?6:b.tier} of 6 defeated">${TIERS.map((t,i)=>`<li class="${b.defeated||i<b.tier?"done":i===b.tier?"now":""}" title="${t.n}${i<(b.kills||[]).length?": "+esc(b.kills[i].name):""}">${t.n.replace(" boss","")}</li>`).join("")}</ol>`;
  const pips=LM?`<span>⚔ ${slain} slain · ${foundN} found</span>`:`<span class="pips" aria-hidden="true">${TIERS.map((t,i)=>`<i class="${b.defeated||i<b.tier?"done":i===b.tier?"now":""}"></i>`).join("")}</span>`;
  const toggle=open=>`<button class="linkbtn" type="button" id="bossToggle" aria-expanded="${open}">${open?"Hide details":"Details"}</button>`;
  // A cleared floor collapses by default; opening it is remembered only for that floor.
  const open=b.defeated?prefs.defeatOpen===b.week:!!prefs.bossOpen;
  const wire=()=>{const t=$("bossToggle");if(t)t.onclick=()=>{
    if(b.defeated)prefs.defeatOpen=open?null:b.week;else prefs.bossOpen=!prefs.bossOpen;
    savePrefs();renderBoss();};};
  const box=BOXES[T.box];
  if(LM&&hunting(b)){
    const chg=b.charge||0,m=ensureMap(),marked=b.lairs.map((L,i)=>({L,i})).filter(({L,i})=>L.found&&!L.dead&&lairDoor(m,i)!==m.pos);
    el.innerHTML=`<div class="boss-compact hunt"><div class="bossart thumb unknown zoomable" data-zboss role="button" tabindex="0" aria-label="No boss in sight: tap for this floor's bosses">${bossSVG("",false,{crop:true,tier:0,unknown:true})}</div>
      <div class="boss-compact-main"><div class="boss-strip"><div class="bs-title"><span class="boss-tag">Floor ${floor} · exploring</span><div class="bname">Nothing in sight</div></div>
      <div class="hpwrap"><div class="bar charge" role="progressbar" aria-label="Charge stored for your next fight" aria-valuemin="0" aria-valuemax="${Math.max(chg,1)}" aria-valuenow="${chg}"><b style="width:${Math.min(100,chg/40).toFixed(1)}%"></b></div><span class="num">⚡ ${chg}</span></div></div>
      <div class="boss-sub">⚔ ${slain} slain · ${foundN} found. Bosses hide in lairs off the corridor, and the Floor boss waits at the stairwell. Quests store <b>Charge</b> until you walk into a fight. Stairwell closes ${closes}.</div>
      ${marked.length?`<div class="lairchips">${marked.map(({L,i})=>`<button class="btn ghost sm" type="button" data-lopen="${i}">⚔ ${esc(L.n)}</button>`).join("")}</div>`:""}
      ${lairFightHTML(m)}</div></div>${tbar}`;
    wireBossZoom(el);wireLairBtns(el);bossFold(el);return;
  }
  if(hunting(b)){
    const m=ensureMap(),li=m?m.rooms.findIndex(r=>r.boss===b.tier):-1;
    const seen=m&&li>=0&&(m.rev||[]).includes(li),ahead=seen?li-m.pos:0;
    const where=seen?`Your map shows its lair <b>${ahead} room${ahead===1?"":"s"}</b> ahead${b.tier===5?" at the stairwell":""}.`
      :b.tier===5?"Floor bosses always guard the stairwell. Keep going.":"Its lair isn't on your map. Every quest moves you one room deeper.";
    const chg=b.charge||0;
    el.innerHTML=`<div class="boss-compact hunt"><div class="bossart thumb unknown zoomable" data-zboss role="button" tabindex="0" aria-label="An unknown boss: tap for details">${bossSVG("",false,{crop:true,tier:b.tier,unknown:true})}</div>
      <div class="boss-compact-main"><div class="boss-strip"><div class="bs-title"><span class="boss-tag">${esc(T.n)} · Floor ${floor}</span><div class="bname">???</div></div>
      <div class="hpwrap"><div class="bar charge" role="progressbar" aria-label="Charge stored for the ambush" aria-valuemin="0" aria-valuemax="${b.maxHp}" aria-valuenow="${Math.min(chg,b.maxHp)}"><b style="width:${Math.min(100,chg/b.maxHp*100).toFixed(1)}%"></b></div><span class="num">⚡ ${chg}</span></div></div>
      <div class="boss-sub">${pips} ${b.tier+1} of 6 · hiding somewhere on Floor ${floor}. ${where} When you walk into its lair, your <b>Charge</b> hits all at once${chg>=b.maxHp?" (enough to drop it in one blow)":""}. Stairwell closes ${closes}.</div></div></div>${tbar}`;
    wireBossZoom(el);bossFold(el);return;
  }
  if(!open){
    const sub=b.defeated?`Floor ${floor} cleared · <b>grind time</b>: mobs and rival crawlers still roam, and mobs pay +50% XP · Floor ${floor+1} (${esc(themeById(themeFor(floor+1)).n)}) opens ${fmtDue(addDays(b.week,7))}`
      :`${pips} ${LM?"":`${b.tier+1} of 6 `}· drops a <b><span class="mini-ico">${boxIconSVG(T.box)}</span>${esc(box.n)}</b> · about <b class="num">${togoTxt}</b> Elite quest${!fog&&togo===1?"":"s"} to go · stairwell closes ${closes}${b.healed?` · healed <b class="num">${b.healed}</b> by overdue quests`:""}`;
    el.innerHTML=`<div class="boss-compact"><div class="bossart thumb zoomable${b.defeated?" slain":""}" data-zboss role="button" tabindex="0" aria-label="${esc(b.name)}: tap to see it up close">${bossSVG(b.name,b.defeated,{crop:true,tier:b.tier,crack:!fog&&!b.defeated&&hp<b.maxHp*.25})}</div>
      <div class="boss-compact-main"><div class="boss-strip"><div class="bs-title"><span class="boss-tag">${b.defeated?`Floor ${floor} cleared`:`${esc(T.n)} · Floor ${floor}`}</span><div class="bname${b.defeated?" dead":""}">${esc(b.name)}</div></div>
      <div class="hpwrap"><div class="bar boss${fog?" fog":""}" role="progressbar" aria-label="Boss health${fog?" hidden by fog":""}" aria-valuemin="0" aria-valuemax="${fog?100:b.maxHp}" aria-valuenow="${fog?100:hp}"><b style="width:${barW.toFixed(1)}%"></b></div><span class="num">${hpTxt}</span></div>
      ${toggle(false)}</div><div class="boss-sub">${sub}</div>${LM&&!b.defeated?lairFightHTML(ensureMap()):""}</div></div>${tbar}`;
    wire();wireBossZoom(el);wireLairBtns(el);bossFold(el);return;
  }
  let main;
  if(b.defeated){
    main=`<div class="label">Floor ${floor} · cleared</div><div class="bname dead">${esc(b.name)}</div>
      <div class="grindbar">⚔ <b>Grind time.</b> The bosses are gone, but the leftovers aren't: mobs jump you on about 40% of quests (packs too) and pay <b>+50% XP</b>, and rival crawlers come looking twice as often. Keep crawling until the stairwell opens.</div>
      <div class="boss-facts"><span>${LM?`All ${b.lairs.length} bosses down.`:"All six bosses down."} <b class="num">${b.total||0}</b> damage dealt on this floor.</span><span>Quests still count: your ranking and next floor's size go by your whole week.</span></div>
      ${ladder}
      <div class="muted" style="font-size:14px">Floor ${floor+1} opens ${fmtDue(addDays(b.week,7))}: <b>${esc(themeById(themeFor(floor+1)).n)}</b>. Your boxes are in your loot boxes.</div>`;
  }else{
    main=`<div class="label">Floor ${floor} · ${esc(T.n)}${LM?"":` (${b.tier+1} of 6)`} · stairwell closes ${closes} · ${endsOn}</div>
      <div class="bname">${esc(b.name)}</div>${tag?`<div class="btag">${esc(tag)}</div>`:""}
      <div class="barrow"><div class="top"><span class="label">Health</span><span class="num">${hpTxt}</span></div>
        <div class="bar boss${fog?" fog":""}" role="progressbar" aria-label="Boss health${fog?" hidden by fog":""}" aria-valuemin="0" aria-valuemax="${fog?100:b.maxHp}" aria-valuenow="${fog?100:hp}"><b style="width:${barW.toFixed(1)}%"></b></div></div>
      <div class="boss-facts">
        <span>You've dealt <b class="num">${b.dealt}</b></span>
        ${b.healed?`<span class="heal">Overdue quests healed it <b class="num">${b.healed}</b></span>`:""}
        <span>About <b class="num">${togoTxt}</b> Elite quest${!fog&&togo===1?"":"s"} to go</span>
        <span>Floor total <b class="num">${b.total||0}</b></span>
        ${b.hunt&&b.engaged?`<span class="block">${LM?"You're in its lair":"Blocking the corridor"}</span>`:""}
      </div>
      ${ladder}
      <div class="muted" style="font-size:14px">${b.firstWeek?"Your first floor is set to a starter level. Later floors scale to your recent weekly damage.":`Floor sized from your recent floors: ${player.weekHist.join(", ")} damage.`} ${LM?"Extra damage from a killing blow becomes Charge for your next fight.":"Extra damage from a killing blow carries to the next boss."}</div>`;
  }
  const dropRow=b.defeated?"":`<div class="droprow"><div class="loot-ico" role="img" aria-label="${esc(box.n)}">${boxIconSVG(T.box)}</div>
    <div><div class="label">Drops</div><b>${esc(box.n)}</b><span>${LM?"":b.tier<5?`Then the ${esc(TIERS[b.tier+1].n)} steps up`:"The last boss on this floor"}</span></div>${LM?`<button class="btn ghost sm" type="button" data-lretreat style="margin-left:auto">Retreat</button>`:""}</div>`;
  el.innerHTML=`<div class="boss-grid">
    <div class="boss-main">${main}${dropRow}</div>
    <figure class="bossfig">${b.defeated?"":`<div class="bubble">${esc(BOSS_TAUNT[b.name]||"You'll never finish!")}</div>`}<div class="bossart zoomable${b.defeated?" slain":""}" data-zboss role="button" tabindex="0" aria-label="Portrait of ${esc(b.name)}, the ${esc(T.n)} on Floor ${floor}: tap to see it up close">${bossSVG(b.name,b.defeated,{tier:b.tier,crack:!fog&&!b.defeated&&hp<b.maxHp*.25})}</div><figcaption class="boss-tag">${esc(T.n)}</figcaption></figure>
  </div>
  ${tbar}<div style="display:flex;justify-content:flex-end;margin-top:10px">${toggle(true)}</div>`;
  wire();wireBossZoom(el);wireLairBtns(el);
}
function renderRaidPanel(el){
  const td=today(),wk=weekOf(td),r=raidState(wk),me=myUid(),left=Math.max(0,r.hp-r.tot),pct=left/r.hp*100;
  const daysLeft=7-Math.round((new Date(td+"T12:00:00")-new Date(wk+"T12:00:00"))/864e5),mine=r.per[me]||0,storm=stormOn(wk);
  const top=Object.entries(r.per).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])[0];
  const sub=r.dead?`Defeated! Everyone who landed a hit gets a Gold Box. A new raid boss arrives ${fmtDue(addDays(wk,7))}.`
    :`${daysLeft} day${daysLeft===1?"":"s"} left · you've dealt <b class="num">${mine.toLocaleString()}</b>${top&&top[0]!==me?` · top hitter: ${esc(memberName(top[0]))} (${top[1].toLocaleString()})`:""}${storm?" · damage only lands in the lair":""}`;
  el.innerHTML=`<div class="boss-compact raidpanel"><div class="bossart thumb zoomable${r.dead?" slain":""}" id="rpArt" role="button" tabindex="0" aria-label="${esc(r.boss.n)}: tap to see it up close">${bossSVG(r.boss.n,r.dead,{art:r.boss.art,num:"raid",crop:true})}${r.dead?`<div class="vstamp still" aria-hidden="true">Slain</div>`:""}</div>
    <div class="boss-compact-main"><div class="boss-strip"><div class="bs-title"><span class="boss-tag">Party raid · ${esc(party.doc.name||"Your party")}</span><div class="bname${r.dead?" dead":""}">${esc(r.boss.n)}</div></div>
    <div class="hpwrap"><div class="bar boss" role="progressbar" aria-label="Raid boss health" aria-valuemin="0" aria-valuemax="${r.hp}" aria-valuenow="${left}"><b style="width:${pct.toFixed(1)}%"></b></div><span class="num">${left.toLocaleString()} / ${r.hp.toLocaleString()}</span></div></div>
    <div class="boss-sub">${sub}</div></div></div>`;
  const a=$("rpArt");if(a){a.onclick=openRaidBoss;a.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openRaidBoss();}};}
}
function wireBossZoom(el){el.querySelectorAll("[data-zboss]").forEach(b=>{b.onclick=zoomBoss;b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomBoss();}};});}
function renderRewards(){
  const p=player;
  const typical=rewardFor(p,{effort:3,est:30},null).gold;
  $("rwHint").textContent=`Spend gold on real things you actually want. A 30-minute Elite quest earns about ${typical} gold, so price prizes by how many quests they should cost.`;
  if(!p.rewards.length){
    $("rewards").innerHTML=`<div class="muted" style="font-size:14px">No prizes yet. Add a treat, an hour off, or something you've been wanting. The audience loves a reward ceremony.</div>`;
    return;
  }
  $("rewards").innerHTML=p.rewards.map(rw=>{
    const quests=Math.max(1,Math.round(rw.price/Math.max(1,typical)));
    return `<div class="item"><div class="what"><b>${esc(rw.name)}</b><span>About ${quests} Elite quest${quests===1?"":"s"}</span></div>
      <div style="display:flex;gap:4px;align-items:center"><button class="btn" data-claimrw="${rw.id}" ${p.gold<rw.price?"disabled":""} aria-label="Claim ${esc(rw.name)} for ${rw.price} gold"><span class="price">${rw.price}g</span></button>
      <button class="rw-x" data-rmrw="${rw.id}" aria-label="Remove ${esc(rw.name)}">×</button></div></div>`;
  }).join("");
  $("rewards").querySelectorAll("[data-claimrw]").forEach(b=>b.onclick=()=>claimReward(b.dataset.claimrw));
  $("rewards").querySelectorAll("[data-rmrw]").forEach(b=>b.onclick=()=>removeReward(b.dataset.rmrw));
}
const priceTag=n=>priceOf(n)!==n?`<s class="was">${n}</s><span class="price">${priceOf(n)}g</span>`:`<span class="price">${n}g</span>`;
function renderShop(){
  const p=player,off=chaOff(p);
  let h=(off?`<p class="muted haggle">🗣 Your Charisma talks the shopkeeper down: <b>${Math.round(off*100)}% off</b> everything here.</p>`:"")+`<div class="item"><div class="what"><b>Healing potion</b><span>Restores ${healAmt(p)} HP · you carry ${p.potions}</span></div>
    <div style="display:flex;gap:6px"><button class="btn ghost" id="drink" ${p.potions<1||p.hp>=maxHp(player)?"disabled":""}>Drink</button>
    <button class="btn" id="buyPot" ${p.gold<priceOf(POTION.price)?"disabled":""}>${priceTag(POTION.price)}</button></div></div>`;
  for(const t of ["bronze","silver"]){
    const B=BOXES[t];
    h+=`<div class="item"><div class="what" style="display:flex;gap:10px;align-items:center"><span class="mini-ico" style="width:30px">${boxIconSVG(t)}</span><span><b>${esc(B.n)}</b><span>Random loot. No refunds.</span></span></div>
      <button class="btn" data-buybox="${t}" ${p.gold<priceOf(B.price)?"disabled":""}>${priceTag(B.price)}</button></div>`;
  }
  for(const k of Object.keys(CONSUMABLES)){const c=CONSUMABLES[k];
    h+=`<div class="item"><div class="what" style="display:flex;gap:10px;align-items:center"><span class="mini-ico" style="width:30px">${lootIconSVG(k)}</span><span><b>${esc(c.n)}</b><span>${esc(c.d)} · you carry ${bagN(k)}</span></span></div>
      <button class="btn" data-buycons="${k}" ${p.gold<priceOf(c.price)?"disabled":""}>${priceTag(c.price)}</button></div>`;}
  for(const id of Object.keys(SPELLS).filter(k=>TOME_PRICE[SPELLS[k].rar])){const S=SPELLS[id],kn=knows(id);
    h+=`<div class="item"><div class="what" style="display:flex;gap:10px;align-items:center"><span class="mini-ico" style="width:30px;flex:none">${tomeIcon(id)}</span><span><b class="rar-${S.rar}">Tome of ${esc(S.n)}</b><span>${S.cost} mana · ${esc(S.d)}</span></span></div>
      ${kn?`<span class="muted" style="font-size:14px">Known</span>`:`<button class="btn" data-buytome="${id}" ${p.gold<priceOf(TOME_PRICE[S.rar])?"disabled":""}>${priceTag(TOME_PRICE[S.rar])}</button>`}</div>`;}
  for(const it of SHOP){
    const own=p.owned.includes(it.id);
    h+=`<div class="item"><div class="what"><b class="rar-${it.rar}">${esc(it.n)}</b><span>${RARITY[it.rar].n} · ${it.d}</span></div>
      ${own?`<span class="muted" style="font-size:14px">Owned</span>`:`<button class="btn" data-buy="${it.id}" ${p.gold<priceOf(it.price)?"disabled":""}>${priceTag(it.price)}</button>`}</div>`;
  }
  if(sameHtml($("shop"),h))return;
  $("shop").innerHTML=h;
  $("drink").onclick=drink;$("buyPot").onclick=buyPotion;
  $("shop").querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buy(b.dataset.buy));
  $("shop").querySelectorAll("[data-buybox]").forEach(b=>b.onclick=()=>buyBox(b.dataset.buybox));
  $("shop").querySelectorAll("[data-buycons]").forEach(b=>b.onclick=()=>buyCons(b.dataset.buycons));
  $("shop").querySelectorAll("[data-buytome]").forEach(b=>b.onclick=()=>buyTome(b.dataset.buytome));
}

function questCard(t){
  {const R=RCPT.m[t.id];if(R)return receiptCard(t,R);}
  const td=today();const boss=isLate(t,td);const resting=isResting(t);
  const r=rewardFor(player,t,null);
  let dueChip="";
  if(resting){
    dueChip=`<span class="chip">Next due ${fmtDue(t.due)}</span>`;
  }else if(t.due){
    const dd=daysBetween(td,t.due);
    if(dd<0)dueChip=`<span class="chip over">${-dd}d overdue · −${Math.round(odHit(t,-dd+1)*(1-armorCut(player))*themeFx(player).overdue)} HP<span class="ch-l"> tomorrow</span></span>`;
    else if(dd===0)dueChip=`<span class="chip soon">Due today</span>`;
    else if(dd===1)dueChip=`<span class="chip soon">Due tomorrow</span>`;
    else dueChip=`<span class="chip">Due ${fmtDue(t.due)}</span>`;
  }
  let foot="";
  if(ui.editing&&ui.editing.id===t.id){
    foot=editPanel(t);
  }else if(ui.claiming&&ui.claiming.id===t.id){
    const c=ui.claiming,act=c.actual;
    const timed=c.touched?act:null;
    const rr=rewardFor(player,t,timed);
    foot=`<div class="claim">
      <div class="row">
        <div class="field">${c.editTime
          ?`<label class="label" for="act-${t.id}">Minutes it took</label>
            <input type="number" id="act-${t.id}" min="1" max="1440" inputmode="numeric" value="${act??""}">`
          :`<span class="label">Minutes it took</span>
            <div class="timebox num">${act} min <span class="muted">(your estimate)</span></div>
            <button class="linkbtn timeedit" type="button" data-edittime>Edit time it took</button>`}</div>
        <div class="sum" id="sum-${t.id}">${claimSum(rr,t,timed)}</div>
      </div>
      <div class="qact"><button class="btn ghost" data-cancel>Cancel</button><button class="btn gold" data-claim ${act?"":"disabled"}>Claim reward</button></div>
    </div>`;
  }else if(ui.confirmDel===t.id){
    const back=t.stepXp?` The ${t.stepXp} XP and ${t.stepGold||0} gold from its checked steps go back.`:"";
    foot=`<div class="qact"><span class="rest-note">${t.rec?`Stop this ${t.habit?"habit":"routine"} for good? Past completions stay in the Chronicle.`:"Abandon this quest?"}${back}</span>
      <button class="btn ghost" data-keep>Keep it</button><button class="btn danger" data-del>${t.rec?"Stop repeating":"Abandon"}</button></div>`;
  }
  // Complete sits beside the title; the rarer actions live in the ⋯ menu.
  const menuOpen=ui.menu===t.id;
  const menu=menuOpen?`<div class="qmenu" role="menu">
      ${resting?"":`<button type="button" role="menuitem" data-timed>Complete with time taken (accuracy bonus)</button>`}
      <button type="button" role="menuitem" data-edit>Edit quest</button>
      ${resting?"":`<button type="button" role="menuitem" data-steps>Add steps</button>`}
      ${resting&&!t.snoozed?"":`<button type="button" role="menuitem" data-snooze>${t.snoozed&&t.snoozed>today()?"Change snooze":"Snooze until…"}</button>`}
      ${t.due&&bagN("scroll")?`<button type="button" role="menuitem" data-scroll>Read Scroll of Extension (+2 days) · ${bagN("scroll")} left</button>`:""}
      ${t.rec&&!resting&&bagN("smoke")?`<button type="button" role="menuitem" data-smoke>Throw Smoke Bomb (skip this one) · ${bagN("smoke")} left</button>`:""}
      <button type="button" role="menuitem" class="danger" data-ask-del>${t.rec?"Stop repeating":"Abandon quest"}</button>
    </div>`:"";
  const side=`${resting?`<span class="rest-note">Opens ${fmtDue(opensOn(t))}</span>`:`<button class="btn gold sm qdone" data-done aria-label="Complete ${esc(t.title)}" title="Complete"><span class="qd-ic" aria-hidden="true">✓</span><span class="qd-t">Complete</span></button>`}
    <button class="btn ghost sm menu-btn" type="button" data-menu aria-haspopup="menu" aria-expanded="${menuOpen}" aria-label="More actions for ${esc(t.title)}">⋯</button>${menu}`;
  const repChips=t.habit&&t.rec?`<span class="chip rep habitchip">Habit · ${recLabel(t.rec)}</span>`:t.rec?`<span class="chip rep">Routine · ${recLabel(t.rec)}</span>${(t.chain||0)>=2?`<span class="chip chain">Chain ${t.chain}</span>`:""}`:"";
  const steps=t.steps||[];const nDone=steps.filter(s=>s.done).length;
  const progChip=steps.length?`<span class="chip prog">${nDone}/${steps.length} steps</span>`:"";
  const left=Math.round(Math.max(0,r.xp-(t.stepXp||0))*(t.habit?habitMul(t,(t.chain||0)+1):1));
  const nextPay=stepPayout(t).xp;
  let stepsHtml="";
  if(!resting&&(steps.length||ui.addStep===t.id)){
    stepsHtml=`<div class="steps">${steps.map(s=>`
      <div class="step${s.done?" done":""}">
        <input type="checkbox" id="st-${s.id}" data-step="${s.id}" ${s.done?"checked":""}>
        <label for="st-${s.id}">${esc(s.text)}</label>
        <span class="pay num">${s.done?`+${s.xp||0}`:nextPay?`+${nextPay}`:""}</span>
        <button class="rw-x" data-rmstep="${s.id}" aria-label="Remove step">×</button>
      </div>`).join("")}
      ${ui.addStep===t.id?`<form class="stepadd" data-stepform autocomplete="off"><label class="sr" for="sa-${t.id}">New step</label>
        <input type="text" id="sa-${t.id}" maxlength="120" placeholder="Next step, then Enter"><button class="btn" type="submit">Add</button><button class="btn ghost" type="button" data-stepsdone>Done</button></form>`:""}
    </div>`;
  }
  return `<article class="quest${boss?" isboss":""}${resting?" resting":""}" data-id="${t.id}">
    <div class="qtop">
      <div class="qmain"><div class="qtitle">${esc(t.title)}</div>
        ${qMeta(t,resting,steps,nDone,dueChip)}</div>
      <div class="qxp num">+${left}<small>${t.stepXp?` of ${r.xp}`:""} XP</small></div>
      <div class="qside">${side}</div>
    </div>
    ${t.habit&&t.rec?habitHTML(t):""}${stepsHtml}${foot}</article>`;
}
/* Quest card details (v3.30.0): one quiet line ("Elite · 45 min · INT · weekly") instead of a row of chips. Only
   an overdue or due-today date stands out; overdue keeps its red chip with the HP it will cost. */
function qMeta(t,resting,steps,nDone,dueChip){
  const td=today(),bits=[];
  if(t.effort&&EFFORT[t.effort])bits.push(t.effort>=4?`<b class="qm-e e${t.effort}">${EFFORT[t.effort].n}</b>`:EFFORT[t.effort].n);
  bits.push(fmtH(t.est));
  bits.push(`<abbr title="${STATS[t.stat].n}">${t.stat}</abbr>`);
  if(steps.length)bits.push(`${nDone}/${steps.length} steps`);
  if(t.rec)bits.push(`${t.habit?"habit":"routine"}, ${esc(recLabel(t.rec)).toLowerCase()}`);
  if(t.rec&&!t.habit&&(t.chain||0)>=2)bits.push(`chain ${t.chain}`);
  let due="";
  if(resting)bits.push(`next ${fmtDue(t.due)}`);
  else if(t.due){const dd=daysBetween(td,t.due);
    if(dd<0)due=dueChip;
    else if(dd===0)due=`<b class="qm-soon">due today</b>`;
    else if(dd===1)due=`<b class="qm-soon">due tomorrow</b>`;
    else bits.push(`due ${fmtDue(t.due)}`);}
  return `<div class="qmeta">${due?due+(due.startsWith("<span")?"":" · "):""}${bits.join(" · ")}</div>`;
}
function claimSum(r,t,actual){
  const parts=[];if(r.streakB)parts.push(`streak +${Math.round(r.streakB*100)}%`);if(r.weaponB)parts.push(`gear +${Math.round(r.weaponB*100)}%`);if(r.statB)parts.push(`Intelligence +${Math.round(r.statB*100)}%`);if(r.petB)parts.push(`pet +${Math.round(r.petB*100)}%`);
  if(!actual){
    const w=statFx(player).win+petFx(player).win+gearFx(player).win,lo=Math.ceil(t.est*(.8-w)-1e-9),hi=Math.floor(t.est*(1.25+w)+1e-9);
    parts.push(`edit the time it took to earn the accuracy bonus (${lo}–${hi} min)`);
  }else parts.push(r.onTarget?`on target +${Math.round(r.accB*100)}%`:`${fmtX(r.ratio)} your estimate, no accuracy bonus`);
  const sx=t&&t.stepXp||0,sg=t&&t.stepGold||0,hm=t&&t.habit?habitMul(t,(t.chain||0)+1):1;
  if(sx)parts.push(`${sx} already earned from steps`);
  if(hm>1)parts.unshift(`habit chain ×${hm}`);
  return `<b>+${Math.round(Math.max(0,r.xp-sx)*hm)} XP</b> · +${Math.round(Math.max(0,r.gold-sg)*hm)} gold${parts.length?`<br>${parts.join(" · ")}`:""}`;
}

function renderBoard(){
  const board=$("board");
  if(!loadedT){board.innerHTML=`<div class="empty"><h3>Opening the quest board…</h3></div>`;return;}
  const td=today();
  try{recapTick();}catch(e){console.warn("recap",e);}
  const open=tasks.filter(t=>!t.done||RCPT.m[t.id]); // a just-finished quest keeps its place while its card shows what it earned
  const isRest=t=>isResting(t)&&!RCPT.m[t.id];
  const bosses=open.filter(t=>isLate(t,td)).sort((a,b)=>a.due<b.due?-1:1);
  const resting=open.filter(t=>isRest(t)).sort((a,b)=>a.due<b.due?-1:1);
  const rest=open.filter(t=>!isLate(t,td)&&!isRest(t)).sort((a,b)=>{
    if(a.due&&b.due)return a.due<b.due?-1:a.due>b.due?1:b.effort-a.effort;
    if(a.due)return -1;if(b.due)return 1;return b.effort-a.effort;});
  let h=recapCard()+reviewCard();
  if(!open.length){
    h+=`<div class="empty"><h3>The quest board is empty</h3>
      <div>Welcome to the dungeon. Add a quest above, pick its threat level and roughly how long it'll take, and that sets the XP. Give it a due date and it'll hurt you if you let it rot.</div>
      <div>Bringing your list from Questlog? In Questlog, open <b>Backup</b> and click <b>Download backup</b>, then choose that file here.</div>
      <div class="acts"><button class="btn gold" id="importQL">Import from Questlog</button><button class="btn" id="examples">Load six example quests</button></div></div>`;
  }else{
    if(bosses.length)h+=`<div class="boss"><div class="sect"><span class="label">Overdue · ${bosses.length}</span><span class="muted" style="font-size:14px">Rotting. They wound you and heal the floor boss daily</span></div></div>`+bosses.map(questCard).join("");
    // Collapsible groups: habits (all of them, done today or not), routines (repeating chores, with their not-yet-due
    // turns tucked inside) and one-off quests.
    const habs=open.filter(t=>t.habit&&t.rec&&!isLate(t,td)).sort((a,b)=>(isResting(a)?1:0)-(isResting(b)?1:0)||(b.chain||0)-(a.chain||0));
    const reps=rest.filter(t=>t.rec&&!t.habit),ones=rest.filter(t=>!t.rec),restR=resting.filter(t=>!t.habit),xpOf=a=>a.reduce((s,t)=>s+Math.round(rewardFor(player,t,null).xp*(t.habit?habitMul(t,(t.chain||0)+1):1)),0);
    const dueT=a=>a.filter(t=>t.due===td).length;
    if(habs.length){const opn=prefs.habOpen!==false,hd=habitDay(),todo=habs.filter(t=>t.due<=hd&&!isResting(t)).length,doneT=habs.filter(t=>t.lastDone===td||(t.habit.hist||{})[hd]==="d").length;
      h+=`<details class="restbox qgroup habbox" id="habBox"${opn?" open":""}><summary class="sect"><span class="label">🥚 Habits · ${habs.length}</span><span class="muted num" style="font-size:14px">${todo?`${todo} still to do today`:doneT?"All done today ✔":"Nothing due today"} · best chain ${Math.max(0,...habs.map(t=>t.chain||0))}</span></summary>`
        +habs.map(questCard).join("")+`</details>`;}
    if(reps.length||restR.length){const opn=prefs.repOpen!==false;
      h+=`<details class="restbox qgroup" id="repBox"${opn?" open":""}><summary class="sect"><span class="label">🔁 Routines · ${reps.length}</span><span class="muted num" style="font-size:14px">${reps.length?`${dueT(reps)?`${dueT(reps)} due today · `:""}${xpOf(reps)} XP`:"Nothing due right now"}</span></summary>`
        +reps.map(questCard).join("")
        +(restR.length?`<details class="restbox" id="restMore"${prefs.restOpen?" open":""}><summary class="sect sub"><span class="label">Upcoming routines · ${restR.length}</span><span class="muted" style="font-size:14px">Next: ${esc(restR[0].title)} · ${fmtDue(restR[0].due)}</span></summary>`+restR.map(questCard).join("")+`</details>`:"")
        +`</details>`;}
    if(ones.length){const opn=prefs.oneOpen!==false;
      h+=`<details class="restbox qgroup" id="oneBox"${opn?" open":""}><summary class="sect"><span class="label">📜 One-off quests · ${ones.length}</span><span class="muted num" style="font-size:14px">${dueT(ones)?`${dueT(ones)} due today · `:""}${xpOf(ones)} XP</span></summary>`+ones.map(questCard).join("")+`</details>`;}
  }
  const boardSame=sameHtml(board,h);
  if(!boardSame){board.innerHTML=h;
  const rm=$("restMore");if(rm)rm.addEventListener("toggle",e=>{e.stopPropagation();prefs.restOpen=rm.open;savePrefs();});
  const rb=$("repBox");if(rb)rb.addEventListener("toggle",e=>{if(e.target!==rb)return;prefs.repOpen=rb.open;savePrefs();});
  const ob=$("oneBox");if(ob)ob.addEventListener("toggle",()=>{prefs.oneOpen=ob.open;savePrefs();});
  const hb=$("habBox");if(hb)hb.addEventListener("toggle",e=>{if(e.target!==hb)return;prefs.habOpen=hb.open;savePrefs();});
  const ex=$("examples");if(ex)ex.onclick=loadExamples;
  const iq=$("importQL");if(iq)iq.onclick=()=>{const f=$("restoreFile");f.value="";f.click();};}
  wireRecap(board);wireReview(board);
  board.querySelectorAll(".quest").forEach(card=>{
    if(card.classList.contains("receipt"))return wireReceipt(card);
    const id=card.dataset.id;const t=tasks.find(x=>x.id===id);
    const on=(sel,fn)=>{const b=card.querySelector(sel);if(b)b.onclick=fn;};
    // One tap completes at your estimate. "Complete with time taken" in the ⋯ menu enters real minutes for the accuracy bonus.
    on("[data-done]",()=>{if(card.dataset.doing)return;card.dataset.doing="1";ui.menu=null;ui.claiming=null;ui.confirmDel=null;ui.editing=null;
      try{const rr=rewardFor(player,t,null),xp=Math.max(0,rr.xp-(t.stepXp||0));
        const est=Math.round(xp*(1+statFx(player).dmg));ui.lastHit=null;
        if(!quietShow())attackFx(card,{dmg:()=>ui.lastHit&&Date.now()-ui.lastHit.at<2000?ui.lastHit.dmg:est,big:t.effort>=4||!!player.focused});}catch(e){console.warn("attackFx",e);}
      completeQuest(id,t.est,false);});
    on("[data-timed]",()=>{ui.menu=null;ui.claiming={id,actual:t.est,touched:true,editTime:true};ui.confirmDel=null;ui.editing=null;render();
      const i=$("act-"+id);if(i){i.focus();i.select();}});
    on("[data-edittime]",()=>{ui.claiming.editTime=true;ui.claiming.touched=true;render();const i=$("act-"+id);if(i){i.focus();i.select();}});
    on("[data-menu]",()=>{ui.menu=ui.menu===id?null:id;renderBoard();const m=card.isConnected?null:document.querySelector(`.quest[data-id="${id}"] .qmenu button`);if(m)m.focus();});
    on("[data-stepsdone]",()=>{ui.addStep=null;render();});
    on("[data-edit]",()=>{ui.menu=null;startEdit(t);});
    on("[data-scroll]",()=>useScroll(id));
    on("[data-snooze]",()=>snoozeAsk(id));
    on("[data-smoke]",()=>useSmoke(id));
    on("[data-steps]",()=>{ui.menu=null;ui.addStep=id;ui.claiming=null;ui.confirmDel=null;ui.editing=null;render();const i=$("sa-"+id);if(i)i.focus();});
    card.querySelectorAll("[data-step]").forEach(cb=>cb.onchange=()=>{if(cb.checked){try{stepFx(cb,stepPayout(t).xp);}catch(e){}}toggleStep(id,cb.dataset.step);});
    card.querySelectorAll("[data-rmstep]").forEach(b=>b.onclick=()=>removeStep(id,b.dataset.rmstep));
    const sf=card.querySelector("[data-stepform]");
    if(sf){sf.onsubmit=e=>{e.preventDefault();const i=$("sa-"+id);const v=i.value;i.value="";addStep(id,v);const ni=$("sa-"+id);if(ni)ni.focus();};
      sf.onkeydown=e=>{if(e.key==="Escape"){ui.addStep=null;render();}};}
    wireEdit(card,t);
    on("[data-cancel]",()=>{ui.claiming=null;render();});
    on("[data-claim]",()=>{
      const c=ui.claiming;if(!c)return;
      let actual=t.est,touched=false;
      if(c.editTime){const v=parseInt($("act-"+id).value,10);if(!(isFinite(v)&&v>0&&v<=1440)){$("act-"+id).focus();return;}actual=v;touched=true;}
      try{const rr=rewardFor(player,t,touched?actual:null),xp=Math.max(0,rr.xp-(t.stepXp||0));
        const est=Math.round(xp*(1+statFx(player).dmg));ui.lastHit=null;
        if(!quietShow())attackFx(card,{dmg:()=>ui.lastHit&&Date.now()-ui.lastHit.at<2000?ui.lastHit.dmg:est,big:t.effort>=4||!!player.focused});}catch(e){console.warn("attackFx",e);}
      completeQuest(id,actual,touched);});
    on("[data-ask-del]",()=>{ui.menu=null;ui.confirmDel=id;ui.claiming=null;ui.editing=null;render();});
    on("[data-keep]",()=>{ui.confirmDel=null;render();});
    on("[data-del]",()=>deleteQuest(id));
    const ai=$("act-"+id);
    if(ai){ai.oninput=()=>{const v=parseInt(ai.value,10);ui.claiming.actual=isFinite(v)&&v>0?v:null;ui.claiming.touched=true;$("sum-"+id).innerHTML=claimSum(rewardFor(player,t,ui.claiming.actual),t,ui.claiming.actual);card.querySelector("[data-claim]").disabled=!ui.claiming.actual;};
      ai.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();card.querySelector("[data-claim]").click();}};}
  });
}

function renderLog(){
  const done=tasks.filter(t=>t.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const entries=[...done.slice(0,10).map(t=>({at:t.doneAt||0,html:`<div class="ent"><span>${esc(t.title)}</span><span class="x num">+${t.xpEarned||0}</span></div>`})),
    ...player.events.map(e=>({at:e.at,html:`<div class="ent${e.bad?" bad":""}"><span>${esc(e.text)}</span><span></span></div>`}))].sort((a,b)=>b.at-a.at).slice(0,12);
  $("log").innerHTML=entries.length?entries.map(e=>e.html).join("")+(done.length?`<div class="ent"><span>${done.length} quest${done.length===1?"":"s"} completed in all</span><button class="btn ghost" id="clearLog" style="padding:3px 9px;font-size:14px">Clear completed</button></div>`:"")
    :`<div class="muted" style="font-size:14px">Your highlights will air here. So far it's a very short episode.</div>`;
  const cl=$("clearLog");if(cl)cl.onclick=()=>{cl.outerHTML=`<span style="display:flex;gap:6px"><button class="btn ghost" id="clNo" style="padding:3px 9px;font-size:14px">Keep</button><button class="btn danger" id="clYes" style="padding:3px 9px;font-size:14px">Clear them</button></span>`;$("clNo").onclick=renderLog;$("clYes").onclick=clearLog;};
}
