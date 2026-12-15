#!/usr/bin/env python3
"""Pre-deploy test run for The Crawl.

Run from the repo root before every push:   python3 tests/smoke.py
Builds index.html, serves a test copy on a free local port, and drives it in headless Chromium
(Playwright; PLAYWRIGHT_BROWSERS_PATH is preset in Claude's workspace). Exits 1 if anything fails.

Covers: the script parses; boot with a test player; the save path through the real fbDb wrapper over a
fake Firestore (cache vs server snapshots, compare-and-set revisions, held saves); finishing a quest from
low on the board (stage, report, glide back); combat numbers; every tab at phone and desktop width with no
errors and no sideways scrolling; the changelog's newest entry.
Add a check here whenever a bug gets through, so it can't come back.
"""
import os, re, sys, json, shutil, socket, subprocess, tempfile, time, threading, http.server, functools

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS, PASSES = [], []

def check(name, ok, detail=""):
    (PASSES if ok else FAILS).append(name)
    print(("  ok   " if ok else "  FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

# The test player: a mid-game crawler with gear, a pet, potions and eight quests (one overdue, one with no date).
SETUP = r"""()=>{const E=__ev;document.querySelectorAll('.signin').forEach(n=>n.remove());
 E("store={kind:'local',savePlayer:()=>Promise.resolve(),saveTask:()=>Promise.resolve(),deleteTask:()=>Promise.resolve()}");
 const td=E("today()"),add=E("addDays");
 window.__P={name:"Mat",xp:4000,gold:900,hp:70,potions:3,bag:{focus:2,scroll:1},owned:["w1","a1","bt3","h4","c11"],pets:{salamander:{name:"Cinder",bond:30,at:1}},pet:"salamander",look:{},quarters:{at:1,up:{bed:1,craft:1},guests:[]},doneCount:40};
 E("player=normPlayer(window.__P);playerExists=true;loadedP=true;loadedT=true;");
 const T=[["Write the quarterly report",3,45,"INT",-1],["Water the plants",1,5,"CON",0],["Call the dentist",1,10,"CHA",0],["Practice scales 30m",2,30,"DEX",1],["Clean the garage",4,120,"STR",2],["Grade 7th grade quizzes",3,60,"INT",1],["Email the band boosters",2,15,"CHA",3],["Fix the bike tire",2,30,"STR",null]];
 window.__T=T.map((t,i)=>({id:'t'+i,title:t[0],effort:t[1],est:t[2],stat:t[3],due:t[4]==null?null:add(td,t[4]),done:false,created:Date.now()-i*1000}));
 E("tasks=window.__T");E("initPanelFolds()");E("render()");E("HOLD.until=0;HOLD.q=[];holdPill()");}"""

FAKE_FS = r"""window.F={cbs:{},opts:{},writes:[]};window.firebase=window.firebase||{};firebase.firestore=firebase.firestore||{};
 firebase.firestore.FieldValue={serverTimestamp:()=>'TS'};
 window.fakeFs={doc:path=>({id:path.split('/').pop(),onSnapshot:(a,b,c)=>{if(typeof a==='function'){F.opts[path]=null;F.cbs[path]=a;}else{F.opts[path]=a;F.cbs[path]=b;}},
   set:d=>{F.writes.push(d);return Promise.resolve();},get:()=>Promise.resolve({exists:false,data:()=>undefined}),delete:()=>Promise.resolve()}),
   collection:path=>({onSnapshot:(a,b)=>{F.cbs[path]=typeof a==='function'?a:b;},doc:id=>fakeFs.doc(path+'/'+id),
     orderBy:()=>({limit:()=>({get:()=>Promise.resolve({docs:[]})})}),get:()=>Promise.resolve({docs:[]})})};
 window.fire=(path,d,fromCache)=>F.cbs[path]({id:'player',exists:!!d,data:()=>d?{_rev:d._rev,j:JSON.stringify(d)}:undefined,metadata:{fromCache,hasPendingWrites:false}});"""

def build():
    r = subprocess.run([sys.executable, "src/site-build/build.py", "."], cwd=ROOT, capture_output=True, text=True)
    check("build", r.returncode == 0, r.stderr[-300:])
    html = open(os.path.join(ROOT, "index.html")).read()
    js = max(re.findall(r"<script>(.*?)</script>", html, re.S), key=len)
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
        f.write(js)
    r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
    check("script parses", r.returncode == 0, r.stderr[-400:])
    os.unlink(f.name)
    return html

def serve(html):
    d = tempfile.mkdtemp(prefix="crawl-smoke-")
    open(os.path.join(d, "index.html"), "w").write(html.replace("boot().catch(", "window.__ev=s=>eval(s);boot().catch(", 1))
    for n in os.listdir(ROOT):
        if n not in ("index.html", ".git", "site", "tests") and not os.path.exists(os.path.join(d, n)):
            os.symlink(os.path.join(ROOT, n), os.path.join(d, n))
    s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=d)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, d, port

def main():
    from playwright.sync_api import sync_playwright
    html = build()
    if FAILS: return finish()
    # The push sender (tools/push/send.mjs) against a fake Firestore: summaries, read counts, retries, party pings.
    try:
        pr = subprocess.run(["node", os.path.join(ROOT, "tools/push/send.test.mjs")], capture_output=True, text=True, timeout=60)
        check("push sender tests", pr.returncode == 0, (pr.stdout + pr.stderr).strip()[-300:])
    except FileNotFoundError:
        print("  skip push sender tests (no node)")
    # Two @keyframes with one name: the later silently replaces the earlier (the floating cape, the frozen boss fog).
    kf = re.findall(r"@keyframes\s+([A-Za-z0-9_-]+)", html)
    dup = sorted({k for k in kf if kf.count(k) > 1})
    check("no two animations share a name", not dup, ", ".join(dup))
    # Two top-level functions with one name: the later silently replaces the earlier.
    fn = re.findall(r"^(?:async )?function ([A-Za-z0-9_$]+)\(", html, re.M)
    dupf = sorted({k for k in fn if fn.count(k) > 1})
    check("no two top-level functions share a name", not dupf, ", ".join(dupf))
    # One save field written as two different kinds of value (a map in one place, a number in another) is how
    # v3.17.0's spare steps wiped the spare gear. Rough static read of every player.X= assignment.
    def kind(v):
        if re.match(r"(Object\.assign\(\{\}|\{)", v): return "object"
        if re.match(r"\[|.*\.(concat|filter|slice|map)\(", v): return "array"
        if re.match(r"(true|false)\b|!", v): return "bool"
        if re.match(r"[\"`']", v): return "string"
        if re.match(r"(Math\.|\d|\+|-|Date\.now|n\b|.*\|\|0\)?\s*[-+])", v): return "number"
        return None
    kinds = {}
    for m in re.finditer(r"\b(?:player|p)\.([A-Za-z_]\w*)\s*=(?!=)\s*([^;]{0,40})", html):
        k = kind(m.group(2))
        if k: kinds.setdefault(m.group(1), set()).add(k)
    mixed = sorted(f"{f} ({'/'.join(sorted(k))})" for f, k in kinds.items() if len(k) > 1)
    check("save fields: each is written as one kind of value", not mixed, ", ".join(mixed))
    m = re.search(r'const CHANGELOG=\[\s*\{v:"([\d.]+)"', html)
    check("changelog has a newest entry", bool(m))
    srv, d, port = serve(html)
    url = f"http://127.0.0.1:{port}/index.html"
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(channel="chromium")  # the full browser in headless mode (the bare headless shell refuses notifications)
            def page(w=390, h=844, **kw):
                errs = []
                pg = b.new_page(viewport={"width": w, "height": h}, **kw)
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.goto(url); pg.wait_for_timeout(2000)
                return pg, errs
            E = lambda pg, js: pg.evaluate("s=>__ev(s)", js)

            # ---- saving, through the real fbDb wrapper over a fake Firestore ----
            pg, errs = page()
            E(pg, FAKE_FS)
            E(pg, "remoteStore(fbDb(fakeFs),'u1').then(s=>{store=s;const t=F.cbs['data/users/u1/player/tasks'];if(t)t({docs:[],size:0,empty:true,docChanges:()=>[]});})")
            pg.wait_for_timeout(300)
            check("player listener asks for metadata changes", E(pg, "!!(F.opts['data/users/u1/player']&&F.opts['data/users/u1/player'].includeMetadataChanges)"))
            E(pg, "fire('data/users/u1/player',{name:'Mat',_rev:41,gold:4321,xp:99999},true)"); pg.wait_for_timeout(150)
            E(pg, "player.gold+=1;store.savePlayer(player)"); pg.wait_for_timeout(150)
            check("no save while only the cached copy has loaded", E(pg, "F.writes.length") == 0)
            E(pg, "fire('data/users/u1/player',{name:'Mat',_rev:41,gold:4321,xp:99999},false)"); pg.wait_for_timeout(250)
            check("server copy loads", E(pg, "player.gold") in (4321, 4322) and E(pg, "playerExists"))
            E(pg, "player.gold=5000;store.savePlayer(player)"); pg.wait_for_timeout(250)
            w = E(pg, "JSON.stringify(F.writes.map(w=>({b:w.b,r:w._rev,g:JSON.parse(w.j).gold})))")
            ws = json.loads(w)
            chain = bool(ws) and ws[0]["b"] == 41 and all(ws[i]["b"] == ws[i-1]["r"] for i in range(1, len(ws)))
            check("each save names the revision it was built on", chain and any(x["g"] >= 5000 for x in ws), w)
            tk = E(pg, "JSON.stringify(F.writes.map(w=>({t:w._tok,bt:w.bt})))")
            tks = json.loads(tk)
            tchain = len(tks) >= 1 and all(x["t"] for x in tks) and all(tks[i]["bt"] == tks[i-1]["t"] for i in range(1, len(tks)))
            check("each save carries a fingerprint and names the one it was built on", tchain, tk)
            E(pg, "F.writes.length=0;fire('data/users/u1/player',{name:'Mat',_rev:90,_tok:'other-device',gold:1},false)"); pg.wait_for_timeout(200)
            E(pg, "player.gold=2;store.savePlayer(player)"); pg.wait_for_timeout(250)
            check("after another device's save, the next save builds on its fingerprint", E(pg, "F.writes.length&&F.writes[0].bt") == "other-device", E(pg, "JSON.stringify(F.writes[0]||{})")[:200])
            check("save loop: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- save status: a write the server hasn't acknowledged shows "Saving…" ----
            pg, errs = page()
            E(pg, FAKE_FS)
            E(pg, "fakeFs.doc=(orig=>path=>{const d=orig(path);d.set=x=>{F.writes.push(x);return new Promise(r=>{(window.__acks=window.__acks||[]).push(r);});};return d;})(fakeFs.doc)")
            E(pg, "remoteStore(fbDb(fakeFs),'u2').then(s=>{store=s;const t=F.cbs['data/users/u2/player/tasks'];if(t)t({docs:[],size:0,empty:true});})"); pg.wait_for_timeout(200)
            E(pg, "fire('data/users/u2/player',{name:'Mat',_rev:3,gold:10,xp:10},false)"); pg.wait_for_timeout(200)
            E(pg, "setSync('ok','Synced to your account');player.gold=11;store.savePlayer(player)"); pg.wait_for_timeout(1800)
            check("unacknowledged save shows Saving…", "saving" in E(pg, "$('sync').className"), E(pg, "$('sync').className"))
            E(pg, "__acks.forEach(r=>r())"); pg.wait_for_timeout(200)
            check("acknowledged save shows synced", "ok" in E(pg, "$('sync').className"))
            pg.close()

            # ---- restore points: made, listed, restored, and the restore itself undoable ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "player.gold=1234;player.name='Point Mat';rpSave(false)"); pg.wait_for_timeout(400)
            E(pg, "player.gold=5;player.name='Later Mat';RP.list=null;rpLoad()"); pg.wait_for_timeout(400)
            n = E(pg, "(RP.list||[]).length")
            check("restore point listed", n >= 1, str(n))
            E(pg, "rpPick(RP.list[0].id)"); pg.wait_for_timeout(300)
            check("restore point opens the replace check", E(pg, "!!(ui.restore&&ui.restore.point)") and E(pg, "!!document.getElementById('bkApply')"))
            E(pg, "applyRestore()"); pg.wait_for_timeout(500)
            check("restore point restores the save", E(pg, "player.name") == "Point Mat", E(pg, "player.name"))
            E(pg, "RP.list=null;rpLoad()"); pg.wait_for_timeout(400)
            check("restoring keeps a 'before restore' point", E(pg, "RP.list.some(x=>x.pre&&x.gold===5)"))
            check("restore points: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- service worker: sounds stored on the device and served as byte ranges ----
            pg, errs = page()
            E(pg, "navigator.serviceWorker.register('sw.js')"); pg.wait_for_timeout(1500)
            pg.reload(); pg.wait_for_timeout(1500)
            ctl = pg.evaluate("!!navigator.serviceWorker.controller")
            check("service worker controls the page", ctl)
            if ctl:
                r1 = pg.evaluate("fetch('sfx/gold.mp3',{headers:{Range:'bytes=0-99'}}).then(r=>r.arrayBuffer().then(b=>[r.status,b.byteLength]))")
                r2 = pg.evaluate("fetch('sfx/gold.mp3',{headers:{Range:'bytes=0-99'}}).then(r=>r.arrayBuffer().then(b=>[r.status,b.byteLength,r.headers.get('content-range')]))")
                check("sound served as a byte range from the device", r2[0] == 206 and r2[1] == 100, str((r1, r2)))
                n = len(json.load(open(os.path.join(ROOT, "version.json"))).get("sfx", []))
                pg.evaluate("fetch('version.json').then(r=>r.json()).then(j=>navigator.serviceWorker.controller.postMessage({precache:j.sfx.map(f=>'sfx/'+f)}))")
                pg.wait_for_timeout(4000)
                got = pg.evaluate("caches.open('crawl-media-v1').then(c=>c.keys()).then(k=>k.length)")
                check("every sound stored for offline", n > 0 and got >= n, f"{got} of {n}")
                pg.context.set_offline(True)
                off = pg.evaluate("fetch('sfx/boss-kill.mp3').then(r=>r.status).catch(e=>'failed')")
                check("sounds play offline", off == 200, str(off))
                pg.context.set_offline(False)
                # a push from the sender shows a notification (delivered through Chrome DevTools)
                pg.context.grant_permissions(["notifications"])
                cdp = pg.context.new_cdp_session(pg)
                regs = []
                cdp.on("ServiceWorker.workerRegistrationUpdated", lambda e: regs.extend(e["registrations"]))
                cdp.send("ServiceWorker.enable"); pg.wait_for_timeout(500)
                rid = next((r["registrationId"] for r in regs if not r.get("isDeleted")), None)
                if rid:
                    cdp.send("ServiceWorker.deliverPushMessage", {"origin": f"http://127.0.0.1:{port}", "registrationId": rid,
                        "data": json.dumps({"title": "The Crawl", "body": "Pip hits you overnight", "open": "quests", "tag": "crawl-evening"})})
                    pg.wait_for_timeout(800)
                    shown = pg.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(n=>n.map(x=>x.body).join('|'))")
                    check("push message shows a notification", "Pip hits you overnight" in shown, shown)
                else:
                    check("push message shows a notification", False, "no registration id")
            check("service worker: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- finishing a quest from low on the board ----
            pg, errs = page()
            pg.evaluate(SETUP)
            # Full show, so the glide doesn't depend on the quest happening to cause a big moment (it used to kill the
            # starter boss; from Oct 12, 2026 floors use lairs and an unengaged boss takes no hits)
            E(pg, "prefs.showMode='full';ensureBoss();player.mobs=[{id:'m1',n:'Rat Swarm',k:'rat',a:'A',pack:false,hp:40,max:40}];player.hp=80;setTab('quests');render()")
            E(pg, "document.querySelectorAll('#board .quest')[document.querySelectorAll('#board .quest').length-1].scrollIntoView({block:'center'})")
            pg.wait_for_timeout(300); y0 = E(pg, "scrollY")
            n0 = E(pg, "tasks.filter(t=>!t.done).length")
            pg.locator("#board .quest [data-done]").last.click()
            pg.wait_for_timeout(1300)
            check("quest: page glides up to the fight", E(pg, "scrollY") < y0 - 200, f"y {y0} -> {E(pg, 'scrollY')}")
            try:
                pg.wait_for_selector(".fxnum", timeout=3000); fx = True
            except Exception:
                fx = False
            check("quest: hit numbers show", fx)
            try:
                pg.wait_for_selector("#repWrap", timeout=4000); rep = True
            except Exception:
                rep = False
            check("quest: report opens", rep)
            check("quest: marked done", E(pg, "tasks.filter(t=>!t.done&&!t.rec).length") <= n0 - 1 or E(pg, "tasks.some(t=>t.done)"))
            check("quest: cards unfrozen", not E(pg, "staged()"))
            for _ in range(40):
                if not E(pg, "SHOWQ.busy"): break
                if E(pg, "!!document.querySelector('.victory')"): pg.keyboard.press("Escape")
                pg.wait_for_timeout(500)
            E(pg, "closeReport()"); pg.wait_for_timeout(800)
            for _ in range(20):  # entrances for anything new play before the glide back
                if not E(pg, "ENTR.going||ENTR.wait.size>0"): break
                pg.wait_for_timeout(500)
            pg.wait_for_timeout(1200)
            check("quest: glides back to the board", abs(E(pg, "scrollY") - y0) < 80, f"{E(pg, 'scrollY')} vs {y0}")
            check("quest: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- an ordinary quest in the default mode: no glide, slim card, folds popups in, tucks itself away ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "prefs.showMode='big';ensureBoss();player.boss.maxHp=99999;player.mobs=[];player.rival=null;player.hp=80;setTab('quests');render()")
            E(pg, "document.querySelectorAll('#board .quest')[document.querySelectorAll('#board .quest').length-1].scrollIntoView({block:'center'})")
            pg.wait_for_timeout(300); y0 = E(pg, "scrollY")
            pg.wait_for_timeout(500); E(pg, "document.querySelectorAll('#toasts .toast').forEach(n=>n.remove())")  # the floor note from loading
            pg.locator("#board .quest [data-done]").last.click()
            try:
                pg.wait_for_selector("#repWrap.mini", timeout=4000); ok = True
            except Exception:
                ok = False
            why = E(pg, "JSON.stringify(ui.lastShow)")
            big = E(pg, "!!(ui.lastShow.lv||ui.lastShow.loot||ui.lastShow.rv||ui.lastShow.box||ui.lastShow.lair)")  # the map can still roll a mob or a rival: that's a big moment
            if big:
                try: pg.wait_for_function("()=>__ev('!!REP.el&&!REP.mini')", timeout=8000)  # the glide up to the fight takes ~4 s first
                except Exception: pass
                check("quest with a random big moment: full show", E(pg, "!!REP.el&&!REP.mini"), why)
            else:
                check("ordinary quest: slim summary, no glide or cam", ok and not E(pg, "!!$('crawlCam')") and not E(pg, "STAGE.to!=null"), why)
            stray = E(pg, "[...document.querySelectorAll('#toasts .toast:not(.ach)')].map(t=>t.textContent.slice(0,60)).join(' / ')")
            check("ordinary quest: no stray popups over the board", not stray, stray)
            if not big:
                try: pg.wait_for_function("()=>!__ev('!!REP.el')", timeout=12000)  # it tucks away after ~6 s; slow runs need longer
                except Exception: pass
                check("ordinary quest: summary tucks itself away", not E(pg, "!!REP.el"))
            check("ordinary quest: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- combat numbers ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "ensureBoss();{const b=player.boss;if(lairMode(b)&&b.cur==null){const i=b.lairs.findIndex(l=>!l.dead&&l.t<5);b.lairs[i].found=true;engageLair(i);}}player.mobs=[{id:'m1',n:'Rat Swarm',k:'rat',a:'A',pack:false,hp:30,max:30}];player.rival=spawnRival({})||player.rival;player.hp=80;setTab('quests');render()")
            E(pg, "dealDamage(7);player.mobs[0].hp=12;player.rival.hp-=9;render()"); pg.wait_for_timeout(500)  # the boss number waits for the strike to land
            check("combat: the weapon strikes the boss picture", E(pg, "!!document.querySelector('.bstrike')") or E(pg, "!document.querySelector(FX_SEL.boss)||document.querySelector(FX_SEL.boss).getBoundingClientRect().top>innerHeight"))
            E(pg, "window.scrollTo(0,document.body.scrollHeight)"); pg.wait_for_timeout(300)
            check("combat: an off-screen boss takes the hit in the boss cam", E(pg, "(()=>{const r=bossStrike(5,1000);return !!(r&&r.at&&document.querySelector('#bossCam .bc-art'))})()"))
            kinds = E(pg, "[...document.querySelectorAll('.fxnum')].map(d=>d.className).join(' ')")
            check("combat: boss, mob and rival numbers", all(k in kinds for k in ("fx-boss", "fx-mob", "fx-rv")), kinds)
            pg.close()

            # ---- every tab, phone and desktop ----
            for w, h in ((390, 844), (1280, 800)):
                pg, errs = page(w, h)
                pg.evaluate(SETUP)
                for tab in ("quests", "hero", "loot", "show", "safe", "party"):
                    E(pg, f"setTab('{tab}')"); pg.wait_for_timeout(250)
                    over = E(pg, "document.documentElement.scrollWidth-innerWidth")
                    check(f"{w}px {tab}: no sideways scroll", over <= 1, f"{over}px too wide")
                check(f"{w}px tabs: no page errors", not errs, "; ".join(errs[:2]))
                pg.close()

            # ---- phone: the hotbar never sits over a quest's Complete or ⋯ button ----
            pg, errs = page(360, 740)
            pg.evaluate(SETUP)
            E(pg, "setTab('quests');render()")
            # since v3.30.0 the belt is a row of the bottom dock: the page leaves room so the last quest's buttons scroll clear of it
            E(pg, "scrollTo(0,document.documentElement.scrollHeight)"); pg.wait_for_timeout(300)
            under = pg.evaluate("""()=>{const hb=document.getElementById('hotbar');if(!hb||hb.hidden)return 'no hotbar';const h=hb.getBoundingClientRect(),q=[...document.querySelectorAll('#board .quest [data-done]')].pop();
              if(!q)return 'no quests';const r=q.getBoundingClientRect();return r.bottom<=h.top+1?'':`last Complete button bottom ${Math.round(r.bottom)} > dock top ${Math.round(h.top)}`}""")
            check("360px: the last quest scrolls clear of the bottom dock", not under, under)
            one = pg.evaluate("()=>__ev(\"(()=>{const ids=Object.keys(SPELLS).slice(0,3);player.spells=ids;player.prep=ids;player.mp=45;ui.hbHtml=null;renderHotbar();const hb=$('hotbar');return hb.offsetHeight<80&&!!hb.querySelector('.hb-scroll');})()\")")
            check("360px: hotbar is one swipeable row even with spells", one)
            pg.evaluate("()=>__ev(\"document.querySelector('[data-hbfold]').click()\")")
            check("hotbar folds to the belt and back", pg.evaluate("()=>__ev(\"(()=>{const f=$('hotbar').classList.contains('folded');document.querySelector('[data-hbedit]').click();return f&&!$('hotbar').classList.contains('folded')})()\")"))
            pg.close()

            # ---- field guide: a new crawler gets a card for a mob, once ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "prefs.guide={};prefs.guideInit=1;guideAt=0;player.doneCount=2;document.querySelectorAll('#toasts .toast').forEach(n=>n.remove());render()")
            pg.wait_for_timeout(2200)
            first = E(pg, "[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join('|')")
            check("field guide: first card shows", "Quests" in first or "Bosses" in first, first[:80])
            E(pg, "GUIDE.forEach(g=>prefs.guide[g.id]=1);delete prefs.guide.mob;guideAt=0;document.querySelectorAll('#toasts .toast').forEach(n=>n.remove());player.mobs=[{id:'m9',n:'Rat Swarm',k:'rat',a:'A',pack:false,hp:30,max:30}];render()")
            pg.wait_for_timeout(300); E(pg, "document.querySelectorAll('#toasts .toast').forEach(n=>n.remove())")
            pg.wait_for_timeout(8000)
            t = E(pg, "[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join('|')")
            check("field guide: mob card", "Mobs" in t, t[:80])
            E(pg, "openGear();ui.guideQ='poison';renderGuide()")
            check("field guide: search finds poison", E(pg, "document.querySelectorAll('#guideList .guide-it').length") >= 1 and "Poison" in E(pg, "$('guideList').textContent"))
            check("field guide: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- Settings → Notifications renders in each state ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "openGear()")
            t1 = E(pg, "$('pushCtl').textContent")
            E(pg, "fb={user:{uid:'u1'},fs:{doc:p=>({get:()=>Promise.resolve({exists:false}),set:()=>Promise.resolve(),delete:()=>Promise.resolve()})}};renderPushCtl()")
            t2 = E(pg, "$('pushCtl').textContent")
            E(pg, "prefs.push={evening:true,party:true,hour:20};renderPushCtl()")
            t3 = E(pg, "$('pushCtl').textContent")
            check("notifications panel: signed out / off / on", "Sign in" in t1 and "Turn on" in t2 and "8 pm" in t3, f"{t1[:40]} | {t2[:40]} | {t3[:60]}")
            E(pg, "fb=null;prefs.push=null")
            check("notifications panel: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- map walk: a step is replayed when the map comes on screen; spare steps bank and spend ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "$('toasts').style.display='none';player.mobs=[];player.rival=null;ensureMap();player.map.rooms.forEach((r,i)=>{if(i>=1&&i<=2){r.t='empty';r.guard=0;}});render()")
            E(pg, "mapStep({effort:1,stat:'DEX',title:''});mapStep({effort:1,stat:'DEX',title:''},true);render()")
            trail = E(pg, "MWALK.w&&MWALK.w.pts.join(',')")
            E(pg, "$('mapBox').scrollIntoView({block:'center'})"); pg.wait_for_timeout(900)
            started = E(pg, "!!(MWALK.w&&MWALK.w.at)&&document.getAnimations().some(a=>a.effect&&a.effect.target&&a.effect.target.id==='mapTok')")
            check("map walk: trail recorded and plays on screen", trail == "0,1,2" and started, f"{trail} {started}")
            pg.wait_for_timeout(2600)
            check("map walk: clears after playing", E(pg, "MWALK.w===null"))
            E(pg, "player.spare={a1:2};player.map.tgt=player.map.pos;player.spSteps=0;mapStep({effort:1});mapStep({effort:1});mapGo(0)")
            sp = E(pg, "player.spSteps")
            check("spare steps leave spare gear copies alone", E(pg, "JSON.stringify(player.spare)") == '{"a1":2}', E(pg, "JSON.stringify(player.spare)"))
            E(pg, "$('spareGo').click()")
            check("spare steps: bank 2, spend them walking back", sp == 2 and E(pg, "player.map.pos===0&&player.spSteps===0"), f"{sp} pos {E(pg,'player.map.pos')}")
            E(pg, "player.map.tgt=null;player.spSteps=0;player.map.pos=farOf(player.map);mapStep({effort:1,stat:'DEX',title:''})")
            check("spare steps: never spent exploring", E(pg, "spareNeed(player.map)===0"))
            # a save wiped by the v3.17.0 bug gets its spare gear back from a restore point
            E(pg, "rpTx('readwrite',st=>st.put({id:'x|old',uid:RP.uid||null,at:Date.now()-864e5,day:'old',pre:false,j:JSON.stringify({player:Object.assign({},player,{spare:{a1:3,w1:1}}),tasks:[]})}))")
            pg.wait_for_timeout(200)
            E(pg, "player=normPlayer(Object.assign({},player,{spare:'[object Object]1'}));RP.fixing=false;rpTick()")
            pg.wait_for_timeout(600)
            check("wiped spare gear restored from a restore point", E(pg, "JSON.stringify(player.spare)") == '{"a1":3,"w1":1}' and E(pg, "!player.spareFix"), E(pg, "JSON.stringify(player.spare)"))
            check("map walk / spare steps: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- undo window: never frozen by the slim report; the ✕ dismisses it ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "prefs.showMode='quick';setTab('quests');render();offerUndo('Test quest',()=>{});openReport('<b>Quest complete</b>',true)")
            held = E(pg, "!!document.querySelector('#undoBar.held')")
            E(pg, "REP.mini=false;undoHold();REP.mini=true")  # a stale hold with only the slim report up
            pg.wait_for_timeout(1300)
            check("undo window: a stale hold resumes, slim report doesn't hold it", not held and E(pg, "!document.querySelector('#undoBar.held')&&undoTimer!=null"))
            E(pg, "document.querySelector('#undoBar .ub-x').click()")
            check("undo window: ✕ dismisses it", E(pg, "!document.getElementById('undoBar')") and not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- raid rework (weeks from Oct 19): HP from last week's floor damage, a minimum, and a win that sticks ----
            pg, errs = page()
            pg.evaluate(SETUP)
            rs = E(pg, """(()=>{const C={a:{days:{'2026-10-19':2},wk:'2026-10-19',wkDmg:1000,rb:{'2026-10-19':7000}},b:{days:{'2026-10-20':1},wk:'2026-10-19',wkDmg:2000,rb:{'2026-10-19':5000}}};
               const pm=partyMembers,co=cardOf;partyMembers=()=>Object.keys(C);cardOf=u=>C[u];
               const r1=raidState('2026-10-19');C.a.rb={};C.b.rb={};const r2=raidState('2026-10-19');C.a.rwin=['2026-10-19'];const r3=raidState('2026-10-19');const old=raidState('2026-10-12');
               partyMembers=pm;cardOf=co;return [r1.hp,r2.hp,r3.dead,old.hp].join(',')})()""")
            check("raid rework: sized from last week, minimum, win sticks, old weeks unchanged", rs == "6600,6000,true,2400", rs)
            tn = E(pg, """(()=>{const N=weekOf(today()),W=addDays(N,-7); // relative to now: weeks over 5 back are ignored on purpose
               const C={a:{days:{[W]:2,[N]:1},wk:N,wkDmg:0,pwk:W,pwkDmg:4000,rb:{[W]:7000,[N]:8000}},b:{days:{[W]:1,[N]:1},wk:N,wkDmg:0,pwk:W,pwkDmg:3000,rb:{[W]:5000,[N]:6000}}};
               const pm=partyMembers,co=cardOf;partyMembers=()=>Object.keys(C);cardOf=u=>C[u];C.a.rmul={[W]:.55};
               C.a.rft={[W]:dayStartMs(W)+2*864e5};const early=raidMul(N);            // fell Wednesday: tougher, capped at +20%
               delete C.a.rft;C.a.pwkDmg=2000;C.b.pwkDmg=1000;const surv=raidMul(N);                                    // survived: easier, capped at -20%
               C.b.rft={[W]:dayStartMs(W)+5.5*864e5};const sat=raidMul(N);             // fell Saturday midday: unchanged
               C.b.rmul={[N]:.7};const pub=raidMul(N);                                  // a published value wins
               const hp=raidState(N).hp,note=raidTuneNote(N);
               const pre=raidMul('2026-10-26');delete C.b.rmul;delete C.b.rft;C.a.pwkDmg=4000;C.b.pwkDmg=3000;C.a.rwin=[W];const unk=raidMul(N);
               partyMembers=pm;cardOf=co;return [early,surv,sat,pub,hp,/Saturday/.test(note),pre,unk].join(',')})()""")
            check("raid auto-tune: early +20%, survived -20%, Saturday same, published wins, older weeks fixed, unknown kill time no change", tn == "0.66,0.44,0.55,0.7,9800,true,0.55,0.55", tn)
            pg.close()

            # ---- a slow click on a quest's ✓ right after adding a quest still counts (the add box folds after the click) ----
            pg, errs = page(1280, 844)
            pg.evaluate(SETUP)
            E(pg, "$('toasts').style.display='none';prefs.showMode='quick';setTab('quests');render()")
            pg.click("#q-title"); pg.keyboard.type("Brand new quest"); pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
            n0 = E(pg, "tasks.filter(t=>t.done).length")
            btn = pg.locator("#board .quest [data-done]").nth(3); btn.evaluate("e=>e.scrollIntoView({block:'center'})"); pg.wait_for_timeout(300)
            bx = btn.bounding_box(); pg.mouse.click(bx["x"]+bx["width"]/2, bx["y"]+bx["height"]/2, delay=150); pg.wait_for_timeout(600)
            check("add box: a slow click on ✓ after adding a quest counts the first time", E(pg, "tasks.filter(t=>t.done).length") > n0 and not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- voice: a spoken quest is parsed and added (Undo removes it); a question opens the board sheet ----
            pg = b.new_page(viewport={"width": 390, "height": 844}); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.add_init_script("""window.__said='';class FR{start(){setTimeout(()=>{const t=window.__said;const r=[{transcript:t}];r.isFinal=true;
              this.onresult&&this.onresult({results:[r]});this.onend&&this.onend();},30);}stop(){}};window.SpeechRecognition=FR;""")
            pg.goto(url); pg.wait_for_timeout(2000); pg.evaluate(SETUP)
            E(pg, "setTab('quests');render();window.__said='remind me to call mom tomorrow 15 minutes'"); pg.click("#micBtn"); pg.wait_for_timeout(300)
            va = E(pg, "(t=>[t.title,t.due===addDays(today(),1),t.est].join(','))(tasks.find(x=>x.id===ui.lastAdded))")
            check("voice: a spoken quest is added with its date and time", va == "Call mom,true,15", va)
            n0 = E(pg, "tasks.length"); E(pg, "[...document.querySelectorAll('#toasts .toast')].find(x=>x.querySelector('.ic-mic')).querySelector('button').click()")
            check("voice: Undo removes the spoken quest", E(pg, "tasks.length") == n0 - 1)
            E(pg, "window.__said=\"what's due today\""); pg.click("#micBtn"); pg.wait_for_timeout(300)
            vq = E(pg, "[!!$('voiceWrap'),tasks.length].join()")
            check("voice: a question opens the board sheet instead of adding a quest", vq == f"true,{n0 - 1}", f"{vq} vs {n0 - 1}")
            check("voice: questions vs quests", E(pg, "[voiceIsQuestion(\"what's next\"),voiceIsQuestion('anything overdue?'),voiceIsQuestion('read chapter 5'),voiceIsQuestion('what habits are left')].join()") == "true,true,false,true")
            check("voice: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- v3.25.0: the card's damage number is the real hit; voice finish; shortcuts and sharing ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "$('toasts').style.display='none';prefs.showMode='quick';player.owned.push('r8');player.equipped=Object.assign({},wearing(player),{ring:'r8'});setTab('quests');render()")
            E(pg, "window.__nums=[];new MutationObserver(m=>m.forEach(r=>r.addedNodes.forEach(n=>{if(n.classList&&n.classList.contains('dmgnum'))__nums.push(n.textContent)}))).observe(document.body,{childList:true})")
            btn = pg.locator("#board .quest [data-done]").first; btn.evaluate("e=>e.scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
            btn.click(); pg.wait_for_timeout(700)
            dn = E(pg, "[__nums[0],ui.lastHit&&ui.lastHit.dmg].join('|')")
            check("quest card: the flying number is the real hit (gear included)", dn.split("|")[0] == "−" + dn.split("|")[1], dn)
            vf = E(pg, """(()=>{closeReport&&closeReport();const t=tasks.find(x=>x.title==='Call the dentist');voiceHandle('I called the dentist');
              const a=tasks.find(x=>x.id===t.id);const q=voiceDoneTarget('finish the slides');
              const g=tasks.find(x=>x.title==='Clean the garage'),n0=tasks.filter(x=>x.done).length;
              tasks.push({id:'zz1',title:'Clean the garage door',effort:2,est:15,stat:'STR',done:false,created:Date.now()});
              voiceHandle('the garage is done');const asked=!!$('voiceWrap')&&document.querySelectorAll('#voiceWrap [data-vp]').length;
              return [!!(a&&a.done),q===null,asked,tasks.filter(x=>x.done).length===n0].join(',')})()""")
            check("voice finish: clear match finishes, 'finish X' stays a new quest, a close call asks which", vf == "true,true,2,true", vf)
            E(pg, "$('voiceWrap')&&$('voiceWrap').remove()")
            sh = E(pg, """(()=>{history.replaceState(null,'','?sx='+encodeURIComponent('Read this later https://example.com/story')+'&st=Story&join=ABCD');launchFromLink();return new Promise(r=>setTimeout(()=>r([$('q-title').value,location.search].join('|')),500));})()""")
            check("share into the app: text lands in the quest box, other link params kept", sh == "Read this later — https://example.com/story|?join=ABCD", sh)
            E(pg, "$('q-title').value='';history.replaceState(null,'','?go=due');launchFromLink()"); pg.wait_for_timeout(500)
            check("shortcut: What's due opens the board sheet", E(pg, "!!$('voiceWrap')&&location.search===''"))
            check("v3.25.0 checks: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- a tall victory card on a short phone scrolls, so its button can be reached (boss kill with map + box) ----
            pg, errs = page(412, 560)
            pg.evaluate(SETUP)
            vs = E(pg, """(()=>{const v=document.createElement('div');v.className='victory';v.innerHTML='<div class="vcard"><div style="height:900px">tall</div><button class="btn gold vgo" id="vGoT">Collect loot</button></div>';
              document.body.appendChild(v);const g=$('vGoT');const r0=g.getBoundingClientRect().bottom;v.scrollTop=v.scrollHeight;const r1=g.getBoundingClientRect().bottom;
              const ov=getComputedStyle(v).overflowY;v.remove();return [ov,r0>innerHeight,r1<=innerHeight].join(',')})()""")
            check("victory card taller than the screen scrolls to its button", vs == "auto,true,true", vs)
            pg.close()

            # ---- first-run tour: new crawlers only; it waits for a real quest and a real ✓; veterans don't get it or the new cards ----
            pg, errs = page(412, 860)
            pg.evaluate(SETUP.split('window.__P=')[0] + 'E("store.savePlayer=()=>{playerExists=true;return Promise.resolve()};prefs.tour=null;player=normPlayer({});playerExists=false;loadedP=true;loadedT=true;tasks=[];");E("initPanelFolds()");E("render()");E("HOLD.until=0;HOLD.q=[];holdPill()");}')
            pg.wait_for_timeout(400)
            t1 = E(pg, "[TOUR.on,(tourSteps()[TOUR.i]||{}).id].join()")
            pg.click('[data-tour="next"]'); pg.wait_for_timeout(300)
            pg.click('[data-tour="help"]'); pg.wait_for_timeout(800)
            t2 = E(pg, "[(tourSteps()[TOUR.i]||{}).id,tasks.length].join()")
            check("tour: starts for a new crawler and waits for a real quest", t1 == "true,hi" and t2 == "card,1", f"{t1} / {t2}")
            pg.click('[data-tour="next"]'); pg.wait_for_timeout(300)
            pg.locator('#board .quest [data-done]').first.click(); pg.wait_for_timeout(1200)
            away = E(pg, "TOUR.el.classList.contains('away')")
            for _ in range(30):   # like a player: Continue on the report, Got it on each achievement, until the tour is back
                if E(pg, "!!REP.el"): E(pg, "closeReport()")
                ach = pg.locator('#toasts .toast.ach button').last
                if ach.count():
                    try: ach.click(timeout=2000)
                    except Exception: pass
                if not E(pg, "TOUR.el.classList.contains('away')"): break
                pg.wait_for_timeout(500)
            t3 = E(pg, "(tourSteps()[TOUR.i]||{}).id")
            check("tour: steps aside for the quest report, then moves on after ✓", away and t3 == "boss", f"{away} {t3}")
            pg.click('[data-tour="skip"]'); pg.wait_for_timeout(200)
            t4 = E(pg, "(s=>[!TOUR.on,!!s.done,s.skipped,!!guideSeen().quest].join())(tourState())")
            check("tour: skipping ends it for good and marks what it taught", t4 == "true,true,1,true", t4)
            check("tour: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()
            pg, errs = page()
            pg.evaluate(SETUP)
            vt = E(pg, "prefs.tour=null;prefs.guide={};prefs.guideInit=0;prefs.guideV=0;guideAt=0;guideTick();[tourShouldStart(),GUIDE.filter(g=>g.v===2&&!guideSeen()[g.id]).length,GUIDE.every(g=>{try{g.when(player);return true}catch(e){return false}})].join()")
            check("tour/guide: a veteran gets no tour and none of the new cards; every card's trigger runs", vt == "false,0,true", vt)
            pg.close()

            # ---- shop: buying gear doesn't put it on; Wear it does ----
            pg, errs = page()
            pg.evaluate(SETUP)
            sb = E(pg, """(()=>{$('toasts').style.display='';const it=SHOP.find(i=>!player.owned.includes(i.id));player.gold=99999;const before=wearing(player)[it.slot]||null;
              buy(it.id);const r=[player.owned.includes(it.id),(wearing(player)[it.slot]||null)===before];
              const tb=[...document.querySelectorAll('#toasts .toast')].find(x=>x.textContent.includes('Bought'));if(tb)tb.querySelector('button').click();
              r.push(wearing(player)[it.slot]===it.id);return r.join(',')})()""")
            check("shop: bought gear goes to the bag, Wear it puts it on", sb == "true,true,true", sb)
            check("shop: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- v3.27.0: crewmates' cards are cleaned; party sync runs from any tab; timers sleep when hidden ----
            pg, errs = page()
            pg.evaluate(SETUP)
            cc = E(pg, """JSON.stringify(cleanCard({lvl:'<img src=x onerror=window.__pwn=1>',floor:'3',rpos:'<b>',name:{x:1},rvl:{hp:'9',n:'<i>Rex</i>'}}))""")
            ccj = json.loads(cc)
            check("crewmate cards: numbers forced to numbers, text to short strings", ccj["lvl"] == 0 and ccj["floor"] == 3 and ccj["rpos"] == 0 and ccj["name"] == "[object Object]" and ccj["rvl"]["hp"] == 9, cc)
            ps = E(pg, "(()=>{let n=0;const o=partySync;partySync=()=>{n++;};setTab('quests');render();partySync=o;return n;})()")
            check("party sync runs on the Quests tab too", ps >= 1, str(ps))
            lv = E(pg, """(()=>{let n=0;liveEvery(()=>n++,20);return new Promise(r=>setTimeout(()=>{const a=n;Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));
              setTimeout(()=>{const b=n;setTimeout(()=>{r([a>0,n===b].join());delete document.visibilityState;},120);},10);},120));})()""")
            check("background timers sleep while the app is hidden", lv == "true,true", lv)
            check("v3.27.0 checks: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- reminder summary: the app keeps a small summary on its push record for the push job ----
            pg, errs = page()
            pg.evaluate(SETUP)
            rsum = E(pg, """(()=>{const s=reminderSummary();return JSON.stringify({od:Object.keys(s.dues).length>0,v:s.v,hab:Array.isArray(s.hab),len:JSON.stringify(s).length})})()""")
            rj = json.loads(rsum)
            check("reminder summary: due dates, habits, small", rj["v"] == 1 and rj["od"] and rj["hab"] and rj["len"] < 3000, rsum)
            pg.close()

            # ---- speed: a render with nothing changed keeps panels as they are; Settings' changelog is built on open ----
            pg, errs = page(412, 860)
            pg.evaluate(SETUP)
            sp = E(pg, """(()=>{const ids=['sheet','shop','pet','hotbar','board'];const keep=()=>ids.map(i=>{const e=$(i);return e&&e.firstElementChild;});
              setTab('hero');render();render();const a=keep();render();const b=keep();
              setTab('loot');render();render();const s1=$('shop').firstElementChild;render();const shopKept=!!s1&&s1===$('shop').firstElementChild;setTab('hero');render();
              return ids.filter(i=>i!=='shop').map(i=>{const n=ids.indexOf(i);return i+':'+(a[n]&&a[n]===b[n]);}).join(',')+',shop:'+shopKept+'|clog:'+document.querySelectorAll('#changelog details').length})()""")
            check("speed: unchanged panels aren't rewritten (sheet, shop, pet, belt, board)", sp.split("|")[0].count(":true") == 5, sp)
            check("speed: changelog waits for Settings", sp.endswith("clog:0"), sp)
            E(pg, "openGear()"); pg.wait_for_timeout(200)
            check("speed: changelog built when Settings opens", E(pg, "document.querySelectorAll('#changelog details').length") > 10)
            check("speed checks: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- v3.30.0 streamlining: icons, dock, quest details, settings sections, card table ----
            pg, errs = page(390, 844)
            pg.evaluate(SETUP)
            E(pg, "setTab('quests');render()"); pg.wait_for_timeout(300)
            ic1 = E(pg, "(()=>{const h=document.getElementById('histBtn'),g=document.getElementById('gearBtn');return [!!h.querySelector('svg.ic-bell'),!/🔔/.test(h.textContent),!!g.querySelector('svg.ic-gear'),!!document.querySelector('.tabbar svg.ic-swords')].join(',')})()")
            check("icons: header and tabs use drawn icons, not emoji", ic1 == "true,true,true,true", ic1)
            ic2 = E(pg, "(()=>{const d=document.createElement('div');d.innerHTML='<span title=\"🏆 x\">🏆 3</span>';return [!!d.querySelector('svg.ic-trophy'),d.firstChild.getAttribute('title')==='🏆 x'].join(',')})()")
            check("icons: emoji become icons in text, never inside attributes", ic2 == "true,true", ic2)
            dk = E(pg, "(()=>{const s=getComputedStyle,tk=document.querySelector('.ticker').getBoundingClientRect(),snd=document.getElementById('sndBtn'),ach=document.getElementById('achInbox');return [tk.bottom<=1,s(snd).display!=='none'&&snd.getBoundingClientRect().width>0,s(ach).display==='none'].join(',')})()")
            check("phone dock: the ticker rests out of sight; the top bar has bell, sound and gear", dk == "true,true,true", dk)
            qm = E(pg, "(()=>{const c=document.querySelector('#board .quest:not(.receipt)');return [!!c.querySelector('.qmeta'),!c.querySelector('.chips')].join(',')})()")
            check("quest cards: one line of details instead of chips", qm == "true,true", qm)
            sn = E(pg, "(()=>{openGear();const nav=document.querySelector('#gearWrap .setnav');nav.querySelector('[data-sg=\"look\"]').click();const vis=[...document.querySelectorAll('#gearWrap .geardlg>section.panel')].filter(x=>!x.hidden).map(x=>x.getAttribute('aria-label'));const i=nav.querySelector('input');nav.querySelector('[data-sg=\"all\"]').click();i.value='backup';i.dispatchEvent(new Event('input'));const v2=[...document.querySelectorAll('#gearWrap .geardlg>section.panel')].filter(x=>!x.hidden).length;closeGear();return vis.join('|')+' / '+v2})()")
            check("settings: sections and search narrow the list", set(sn.split(" / ")[0].split("|")) == {"Look","Table effects","Sound","Install the app"} and 1 <= int(sn.split(" / ")[1]) <= 2, sn)
            fr = E(pg, "(()=>{lootIconSVG('k1');return ICON_BOX.k1!==undefined})()")
            check("art: icons are measured and framed the same way", fr)
            pg.set_viewport_size({"width": 1600, "height": 900}); E(pg, "ui.vw=1600;tableLayout()"); pg.wait_for_timeout(200)
            wd = E(pg, "(()=>{const d=document.getElementById('deckCol');return [!!d,d&&d.contains(document.getElementById('bossPanel')),d&&!!d.querySelector('.mappanel')].join(',')})()")
            pg.set_viewport_size({"width": 1000, "height": 900}); E(pg, "ui.vw=1000;tableLayout()"); pg.wait_for_timeout(200)
            nb = E(pg, "(()=>[!document.getElementById('deckCol'),document.querySelector('.col.main').contains(document.getElementById('bossPanel')),!!document.querySelector('.col.main .mappanel')].join(','))()")
            check("card table: wide screens put the boss and map on the right, and put them back", wd == "true,true,true" and nb == "true,true,true", f"{wd} | {nb}")
            check("streamlining: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- v3.29.0 art overhaul: card draw, workbench patterns, character card, weekly reading ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "document.querySelectorAll('#toasts .toast').forEach(n=>n.remove());giveBox('gold','test');setTab('safe');render()")
            E(pg, "openBox(player.boxes.find(b=>b.tier==='gold').id)")
            pg.wait_for_timeout(400)
            st0 = E(pg, "(()=>{const s=document.querySelector('.drawstage');return !!s&&!s.classList.contains('s3')&&!!s.querySelector('.tbox')&&!!s.querySelector('.db-back svg')})()")
            pg.wait_for_timeout(3000)
            st1 = E(pg, "(()=>{const s=document.querySelector('.drawstage');return !!s&&s.classList.contains('s3')&&document.querySelector('.boxdraw .reveal').classList.contains('show')})()")
            check("card draw: the box opens as a face-down card that turns over", st0 and st1, f"{st0},{st1}")
            nt = E(pg, "[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).filter(t=>!/^(Floor \\d|Sponsor offer)/.test(t)&&/Egg|Wedged|Starshard|Deed|Celestial|tome|Tome|box|Box/.test(t)).join(' / ')")
            check("card draw: nothing from the box pops up over it (extras are drawn on the card)", not nt, nt[:200])
            E(pg, "document.querySelectorAll('.victory').forEach(n=>n.remove())")
            pa = E(pg, """(()=>{const ok=[];for(let i=0;i<400;i++){for(const t of ['bronze','silver','gold','legendary']){const r=rollBox(t);if(r.kind==='item'&&itemOf(r.id).craft)ok.push(r.id);}}
              const ro=['common','uncommon','rare','epic','legendary','magical'].every(r=>ITEMS.some(i=>i.craft&&i.rar===r));
              const shop=SHOP.some(i=>i.craft);return [ok.length,ro,shop].join(',')})()""")
            check("patterns: workbench-only gear never drops or sells, and every rarity has some", pa == "0,true,false", pa)
            mk = E(pg, """(()=>{player.quarters=Object.assign({},player.quarters||{},{up:{craft:1}});player.mats={scrap:50,ess:0,star:0};const g0=player.gold;player.gold=g0+500;
              const had=player.owned.includes('k1');craftPattern('k1');const r=[!had&&player.owned.includes('k1'),(player.mats.scrap)<50,(player.cnt||{}).patterns===1];
              document.querySelectorAll('.victory,.zoomwrap').forEach(n=>n.remove());openBench();r.push(!!document.querySelector('#benchWrap [data-bpat]'));closeBench();
              craftPattern('k16');r.push(!player.owned.includes('k16'));return r.join(',')})()""")
            check("patterns: making one gives exactly that item and costs materials; Uniques wait for level 8", mk == "true,true,true,true,true", mk)
            E(pg, "document.querySelectorAll('.victory,#toasts .toast').forEach(n=>n.remove());player.race=null;player.cls=null;setTab('hero');render()")
            cc = E(pg, "(()=>{const l=document.querySelector('#sheet .avatar .lvl'),n=document.querySelector('#sheet .avatar .tc-name');return [l&&l.textContent===roman(levelInfo(player.xp).L),n&&/^The /.test(n.textContent),roman(14)==='XIV'].join(',')})()")
            check("character card: level as a numeral, named card", cc == "true,true,true", cc)
            ic = E(pg, "(()=>{const bad=[];for(const it of ITEMS){try{const s=lootIconSVG(it.id);if(!s||s.length<150)bad.push(it.id);}catch(e){bad.push(it.id+':'+e.message)}}return bad.join(' ')})()")
            check("art: every item draws an icon", not ic, ic[:200])
            av = E(pg, "(()=>{const bad=[];for(const it of ITEMS.filter(i=>i.id.match(/^(k\\d+|w2[5-9]|a(1[89]|2[01])|h1[678]|c1[345]|g1[3-6]|b1[3-6]|r2[123]|bt10)$/))){try{const eq=Object.assign({},wearing(player));eq[it.slot]=it.id;if(avatarSVG(eq).length<500)bad.push(it.id)}catch(e){bad.push(it.id+':'+e.message)}}return bad.join(' ')})()")
            check("art: every new piece of gear can be worn on the avatar", not av, av[:200])
            rd = E(pg, "(async()=>{const c=await drawReading();return c.width+'x'+c.height})()")
            check("weekly reading: draws a 1080x1350 picture", rd == "1080x1350", str(rd))
            check("art overhaul: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- one beat (the default since v3.28.0): the card turns over, nothing else pops up ----
            pg, errs = page()
            pg.evaluate(SETUP)
            check("one beat: the default after a quest", E(pg, "showMode()==='quiet'&&prefs.showV===1"))
            E(pg, "ensureBoss();player.mobs=[];player.rival=null;player.hp=80;setTab('quests');render();document.querySelectorAll('#toasts .toast').forEach(n=>n.remove())")
            E(pg, "document.querySelector('.quest[data-id=\"t6\"]').scrollIntoView({block:'center'})")
            pg.wait_for_timeout(300); y0 = E(pg, "Math.round(document.querySelector('.quest[data-id=\"t6\"]').getBoundingClientRect().top)"); pos0 = E(pg, "[...document.querySelectorAll('#board .quest')].findIndex(c=>c.dataset.id==='t6')")
            pg.click('.quest[data-id="t6"] [data-done]'); pg.wait_for_timeout(900)
            st = E(pg, """(()=>{const c=document.querySelector('#board .quest[data-id="t6"]');return JSON.stringify({rc:!!c&&c.classList.contains('receipt'),
              idx:[...document.querySelectorAll('#board .quest')].findIndex(x=>x.dataset.id==='t6'),undo:!!(c&&c.querySelector('[data-rcundo]')),
              strike:!!(c&&/Email the band boosters/.test(c.textContent)),xp:!!(c&&/XP/.test(c.textContent)),rep:!!document.getElementById('repWrap'),
              bar:!!document.querySelector('.undobar'),toasts:[...document.querySelectorAll('#toasts .toast:not(.ach)')].map(t=>t.textContent.slice(0,50)).filter(t=>!/^(Floor \\d|Sponsor offer)/.test(t)), // the opening notes (floor intro, sponsor) can land late
              vic:!!document.querySelector('.victory'),done:tasks.find(t=>t.id==='t6').done})})()""")
            j = json.loads(st)
            check("one beat: the quest's own card turns over in place, with Undo and what it earned", j["rc"] and j["idx"] == pos0 and j["undo"] and j["strike"] and j["xp"] and j["done"], st)
            check("one beat: no report, undo bar or popups", not j["rep"] and not j["bar"] and not j["toasts"], st)
            # where the card sits on screen, not scrollY: a mob card appearing above can grow the page, and scroll anchoring keeps the card put
            y1 = E(pg, "Math.round(document.querySelector('.quest[data-id=\"t6\"]').getBoundingClientRect().top)")
            check("one beat: the card stays where it was on screen", abs(y1 - y0) < 30, f"{y1} vs {y0}")
            pg.click('.quest[data-id="t6"] [data-rcundo]'); pg.wait_for_timeout(300)
            check("one beat: Undo on the card brings the quest back", E(pg, "!tasks.find(t=>t.id==='t6').done&&!document.querySelector('#board .quest.receipt')&&!!document.querySelector('.quest[data-id=\"t6\"] [data-done]')"))
            ra = E(pg, """(()=>{const a0=(player.achLater||[]).length;toast('x');document.querySelectorAll('#toasts .toast').forEach(n=>n.remove());
              achToast('<b>Quiet trophy</b>',['first'],false);return [document.querySelectorAll('#toasts .toast.ach').length,(player.recap.ach||[]).includes('first'),(player.achLater||[]).length-a0].join(',')})()""")
            check("one beat: trophies wait for the recap (and the 🏆 pile), no popup", ra == "0,true,1", ra)
            E(pg, "RCPT_MS=600"); pg.click('.quest[data-id="t2"] [data-done]'); pg.wait_for_timeout(1600)
            check("one beat: the receipt tucks itself away", E(pg, "!document.querySelector('#board .quest.receipt')&&!document.querySelector('.quest[data-id=\"t2\"]')"))
            rc = E(pg, """(()=>{player.recap.d=addDays(today(),-1);render();const c=document.querySelector('#board .recap:not(.review)');const r=[!!c,c&&/Previously on The Crawl/i.test(c.textContent),player.recap.d===today(),!!player.recapShow];
              c.querySelector('[data-recapok]').click();r.push(!document.querySelector('#board .recap:not(.review)'),!player.recapShow,!(player.achLater||[]).includes('first'));return r.join(',')})()""")
            check("recap: a new crawl day shows yesterday once at the top of the board; Got it clears it and its trophies", rc == "true,true,true,true,true,true,true", rc)
            E(pg, "prefs.showMode='big'")
            check("one beat: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- quiet start: popups on open and while typing a quest wait in one pill; ✕ files achievements for later ----
            pg, errs = page()
            pg.evaluate(SETUP)
            qs = E(pg, """(()=>{prefs.showMode='big';holdFor(9000);toast('Opening news','lvl',()=>setTab('hero'),'Go');achToast('<b>Held one</b>',['first'],false);
              const r=[document.querySelectorAll('#toasts .toast').length,HOLD.q.length,!!document.getElementById('holdPill')];
              openHoldSheet();r.push(document.querySelectorAll('#holdWrap .hist-item').length,!!document.querySelector('#holdWrap [data-hact]'),!document.getElementById('holdPill'));
              document.getElementById('holdWrap').remove();return r.join(',')})()""")
            check("quiet start: popups wait in the pill, the sheet shows them with their buttons", qs == "0,2,true,2,true,true", qs)
            E(pg, "HOLD.until=0;setTab('quests');render()"); pg.click('#q-title'); pg.keyboard.type('buy milk')
            ty = E(pg, "(()=>{const a0=(player.achLater||[]).length;toast('While typing');achToast('<b>Held two</b>',['streak3'],false);const r=[document.querySelectorAll('#toasts .toast').length,HOLD.q.length];holdDismiss();r.push((player.achLater||[]).length-a0,HOLD.q.length,!document.getElementById('holdPill'));return r.join(',')})()")
            tp = ty.split(",")
            check("quiet start: typing a quest holds popups; ✕ files achievements for later", tp[0] == "0" and int(tp[1]) >= 2 and tp[2:] == ["1", "0", "true"], ty)
            E(pg, "$('q-title').value='';$('q-title').blur();toast('Back to normal')")
            check("quiet start: popups show again once the hold is over", E(pg, "document.querySelectorAll('#toasts .toast').length") >= 1)
            check("quiet start: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- the day ends at 3 a.m.: a 1:30 a.m. quest counts for the day before; 3:30 a.m. is the next day ----
            pg = b.new_page(viewport={"width": 390, "height": 844}); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.add_init_script("""(()=>{const _D=Date;let off=0;window.__shift=h=>{off+=h*36e5;};
              class D extends _D{constructor(...a){if(a.length)super(...a);else super(_D.now()+off);}static now(){return _D.now()+off;}}window.Date=D;})()""")
            pg.goto(url); pg.wait_for_timeout(2000); pg.evaluate(SETUP)
            de = E(pg, """(()=>{const n=new Date();__shift(25.5-n.getHours()-n.getMinutes()/60);  // 1:30 a.m. tomorrow
              $('toasts').style.display='none';prefs.showMode='quick';
              const cal=iso(new Date()),td=today(),y=addDays(cal,-1);
              addQuest({title:'Late night dishes',effort:2,est:15,stat:'STR',due:y,rec:null});const t=tasks.find(x=>x.title==='Late night dishes');
              const late=isLate(t);player.lastDoneDate=addDays(y,-1);player.streak=4;completeQuest(t.id);
              const r=[td===y,late,player.lastDoneDate===y,player.streak];
              __shift(2);r.push(today()===cal);
              const b={week:weekStart(y)};r.push(new Date(stairwellEnd(b)).getHours());return r.join(',')})()""")
            check("day ends at 3 a.m.: 1:30 a.m. counts as the day before, not late, keeps the streak", de.startswith("true,false,true,5,true,"), de)
            check("day ends at 3 a.m.: the stairwell closes at 3 a.m.", de.endswith(",3"), de)
            check("day end: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- TARS marks a quest done: tarsDone on the quest → the app finishes it with completeQuest (XP counts) ----
            pg = b.new_page(viewport={"width": 390, "height": 844}); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(url); pg.wait_for_timeout(2000); pg.evaluate(SETUP)
            E(pg, "$('toasts').style.display='none';prefs.showMode='quick';addQuest({title:'Mow the lawn',effort:3,est:45,stat:'STR',due:null,rec:null});"
                  "const t=tasks.find(x=>x.title==='Mow the lawn');window.__xp0=player.xp;t.tarsDone=Date.now();tarsFinish();")
            pg.wait_for_timeout(1500)
            tf = E(pg, "(()=>{const t=tasks.find(x=>x.title==='Mow the lawn');return [!t||t.done,player.xp>window.__xp0,!!(t&&t.tarsDone)].join(',')})()")
            check("TARS finish: a flagged quest is completed by the app, XP counts, flag cleared", tf == "true,true,false", tf)
            check("TARS finish: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- habits: x2 XP the first week at Trash mob damage, one slip forgiven, two break it, milestone box, never late ----
            pg = b.new_page(viewport={"width": 390, "height": 844}); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.add_init_script("""(()=>{const _D=Date;let off=0;window.__shift=h=>{off+=h*36e5;};
              class D extends _D{constructor(...a){if(a.length)super(...a);else super(_D.now()+off);}static now(){return _D.now()+off;}}window.Date=D;})()""")
            pg.goto(url); pg.wait_for_timeout(2000); pg.evaluate(SETUP)
            E(pg, "$('toasts').style.display='none';prefs.showMode='quick';(()=>{const n=new Date();__shift(10-n.getHours()-n.getMinutes()/60);})();addQuest({title:'Brush teeth',effort:5,est:5,stat:'CON',due:null,rec:{type:'daily'},habit:true,habitAt:'21:00'})")
            h1 = E(pg, """(()=>{const t=tasks.find(x=>x.title==='Brush teeth');const xp0=player.xp;completeQuest(t.id);const n=tasks.find(x=>x.id===t.id);
                return [t.effort,player.xp-xp0===2*rewardFor(player,{effort:1,est:5},null).xp,n.chain,n.due>today(),isLate(n,addDays(today(),3))].join(',')})()""")
            check("habit: Trash mob size, x2 XP first week, chain 1, never late", h1 == "1,true,1,true,false", h1)
            pg.wait_for_timeout(1500)
            E(pg, "__shift(48);render()"); pg.wait_for_timeout(200)
            h2 = E(pg, "(()=>{const n=tasks.find(x=>x.title==='Brush teeth');return [n.chain,n.habit.slip,n.due===today()].join(',')})()")
            E(pg, "__shift(24);render()"); pg.wait_for_timeout(200)
            h3 = E(pg, "(()=>{const n=tasks.find(x=>x.title==='Brush teeth');return [n.chain,n.habit.slip].join(',')})()")
            check("habit: one miss forgiven, two in a row break the chain", h2 == "1,true,true" and h3 == "0,false", f"{h2} | {h3}")
            h4 = E(pg, "(()=>{const t=tasks.find(x=>x.title==='Brush teeth');t.chain=2;const hb=()=>(player.boxes||[]).filter(b=>/^Habit:/.test(b.from||'')).length,b0=hb();completeQuest(t.id);return [hb()-b0,tasks.find(x=>x.id===t.id).habit.paid,!!document.querySelector('.habit .habit-dots')].join(',')})()")
            check("habit: 3 in a row pays a box once, card shows the dots", h4 == "1,3,true", h4)
            sec = E(pg, "addQuest({title:'Take out trash',effort:2,est:10,stat:'STR',rec:{type:'daily'}});setTab('quests');render();[...document.querySelectorAll('#board summary .label')].map(x=>x.textContent.split(' ·')[0]).join('|')")
            check("board: separate Habits and Routines sections", "Habits" in sec and "Routines" in sec, sec)
            check("habits: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- habit add form: a habit defaults to 5 minutes unless the title names a time ----
            pg, errs = page(1280, 900)
            pg.evaluate(SETUP)
            est = E(pg, """(()=>{setTab('quests');render();const f=$('q-title');f.value='Zorp the thing';f.dispatchEvent(new Event('input',{bubbles:true}));
              $('q-rep').value='daily';$('q-rep').dispatchEvent(new Event('change',{bubbles:true}));$('q-habit').checked=true;$('q-habit').dispatchEvent(new Event('change',{bubbles:true}));return $('q-est').value})()""")
            check("habit form: defaults to 5 minutes", est == "5", est)
            pg.close()

            # ---- Floor 3 booth: human card with two +1 stats, every race and class draws, race/class reach the party card ----
            pg, errs = page(390, 844)
            pg.evaluate(SETUP)
            E(pg, "player.bossCount=3;if(player.boss)player.boss.floor=3;player.pick={races:rollPicks('race',0),classes:rollPicks('class',0),rr:false,rc:false};setTab('hero');render()")
            n = E(pg, "document.querySelectorAll('#booth .rccard').length")
            check("booth: 3 race offers plus Human, each with a preview", n == 4 and E(pg, "document.querySelectorAll('#booth .rcprev svg').length") == 4, n)
            pg.click('[data-pick="human"]'); pg.click('[data-hs="INT"]')
            one = E(pg, "$('pickYes').disabled")
            pg.click('[data-hs="CHA"]'); pg.click('#pickYes'); pg.wait_for_timeout(150)
            hm = E(pg, "[player.race,raceMod(player,'INT'),raceMod(player,'CHA'),raceMod(player,'STR')].join(',')")
            check("booth: Human needs two stats, then gets +1 each", one and hm == "human,1,1,0", f"{one} {hm}")
            bad = E(pg, """(()=>{const out=[];for(const r of [null,...RACE_ALL.map(x=>x.id)])for(const c of [null,...CLASSES.map(x=>x.id)])
              for(const st of ['cel','ink','flat']){try{const v=avatarSVG(Object.assign({},wearing(player),{look:player.look,race:r,cls:c,style:st}));if(!v.includes('</svg>'))out.push(r+'/'+c);}catch(e){out.push(r+'/'+c+':'+e.message);}}return out.join('; ')})()""")
            check("avatar: every race and class draws in every style", not bad, bad[:200])
            diff = E(pg, "(T=>avatarSVG({look:{},race:'goblin'}).includes(T(raceSkin('goblin',1)))&&!avatarSVG({look:{}}).includes(T(raceSkin('goblin',1)))&&avatarSVG({look:{},cls:'bard'}).includes(T(CLASS_LOOK.bard[0])))(toneHex)")  # colours are toned since v3.30.0
            check("avatar: race and class change the drawing", diff)
            E(pg, "player.cls='bard'")
            check("party card carries race and class", E(pg, "(()=>{const c=myCard();return c.race==='human'&&c.cls==='bard'})()"))
            rv = E(pg, """(()=>{const seen=new Set();let bad='';for(let i=0;i<300;i++){const n='R'+i,r=rvRace(n);if(r!==rvRace(n))bad='unstable';seen.add(r);
              if(seen.size>bad.length&&!rvAvatar({n,hp:1,max:2}).includes('</svg>'))bad='no art '+r;}return bad||seen.size})()""")
            check("rivals: seeded races, all 10 appear, every card draws", rv == 10, rv)
            check("booth: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- hidden tabs: their panels skip redraws, then catch up the moment you open them ----
            pg, errs = page()
            pg.evaluate(SETUP)
            E(pg, "setTab('quests');player.name='Zed Catchup';player.gold=4321;render()")
            stale = E(pg, "!$('sheet')||!$('sheet').textContent.includes('Zed Catchup')")
            E(pg, "setTab('hero')")
            fresh = E(pg, "$('sheet').textContent.includes('Zed Catchup')")
            check("hidden tab skipped while hidden, current when opened", stale and fresh, f"stale {stale} fresh {fresh}")
            pg.close()
            pg, errs = page(1280, 900)
            pg.evaluate(SETUP)
            E(pg, "setTab('hero');player.name='Wide Screen';render()")
            check("wide screen: the side tab beside the quests still redraws", E(pg, "$('sheet').textContent.includes('Wide Screen')") and not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- save shape: a simulated week of play never changes the type of anything in the save ----
            # (v3.17.0 stored a step count in player.spare, the spare-gear map, and wiped it. This catches that kind of clash.)
            pg = b.new_page(viewport={"width": 390, "height": 844}); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.add_init_script("""(()=>{const _D=Date;let off=0;window.__shift=d=>{off+=d*864e5;};
              class D extends _D{constructor(...a){if(a.length)super(...a);else super(_D.now()+off);}static now(){return _D.now()+off;}}
              window.Date=D;})()""")
            pg.goto(url); pg.wait_for_timeout(2000); pg.evaluate(SETUP)
            E(pg, "player.spare={a1:1};player.spSteps=0")  # fields the week touches that a fresh save doesn't have yet
            E(pg, """window.__shape=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
              window.__paths=()=>{const o={};for(const [k,v] of Object.entries(player)){o[k]=__shape(v);
                if(v&&typeof v==='object'&&!Array.isArray(v))for(const [k2,v2] of Object.entries(v))o[k+'.'+k2]=__shape(v2);}return o;};
              window.__seen={};window.__bad=[];
              window.__note=step=>{for(const [p,t] of Object.entries(__paths())){if(t==='null'||t==='undefined')continue;const was=__seen[p];
                if(was&&was.t!==t&&!was.told&&__bad.length<12){was.told=1;__bad.push(p+': '+was.t+' ('+was.at+') -> '+t+' ('+step+')');}if(!was)__seen[p]={t,at:step};}};
              for(const [k,v] of Object.entries(defaultPlayer()))if(v!=null)__seen[k]={t:__shape(v),at:'new save'};
              __note('setup');""")
            for day in range(7):
                if day: E(pg, f"__shift(1);try{{dailyTick()}}catch(e){{}};render();__note('day {day} start')")
                E(pg, f"""const td=today();for(let i=0;i<4;i++)tasks.push({{id:'w{day}_'+i,title:'Week task {day}.'+i,effort:1+((i+{day})%4),est:15,stat:['STR','INT','CON','DEX','CHA'][i%5],due:td,done:false,created:Date.now()}});render()""")
                for i in range(4):
                    E(pg, f"try{{completeQuest('w{day}_{i}')}}catch(e){{}};__note('day {day} quest {i}')")
                    pg.wait_for_timeout(60)
                E(pg, f"""try{{const m=ensureMap();if(m){{m.tgt=m.pos;mapStep({{effort:1}});mapGo(0);spareWalk();m.tgt=null;}}}}catch(e){{}}
                  try{{const bx=(player.boxes||[])[0];if(bx)openBox(bx.id);}}catch(e){{}}
                  if(typeof closeReport==='function')try{{closeReport()}}catch(e){{}};render();__note('day {day} end')""")
                pg.wait_for_timeout(150)
            bad = E(pg, "__bad.join(' | ')")
            check("save shape: a simulated week changes no saved field's type", not bad, bad[:600])
            check("save shape: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- phones: the page can't be zoomed or panned off the bottom dock ----
            pg, errs = page(390, 760)
            pg.evaluate(SETUP)
            r = E(pg, """const m=document.querySelector('meta[name=viewport]').content;const res=[];
              for(const t of ['quests','hero','loot','show','safe','party']){setTab(t);render();res.push(document.documentElement.scrollWidth<=innerWidth)}
              [/user-scalable=no/.test(m),/interactive-widget=resizes-content/.test(m),getComputedStyle(document.documentElement).overflowX,res.every(Boolean)].join()""")
            check("phones: no zoom drift, keyboard resizes the page, no sideways overflow on any tab", r == "true,true,clip,true", r)
            pg.close()

            # ---- v3.31.0: repeats, snooze, insights, review, crafting, parchment, calendar ----
            pg, errs = page()
            pg.evaluate(SETUP)
            r = E(pg, """[recMatch({type:'mnth',nth:2,dow:2},'2026-12-08'),recMatch({type:'mnth',nth:2,dow:2},'2026-12-15'),
              recMatch({type:'mnth',nth:-1,dow:4},'2026-12-31'),recMatch({type:'mnth',nth:-1,dow:4},'2026-12-24'),
              recMatch({type:'mday',day:31},'2027-02-28'),recMatch({type:'mday',day:15},'2026-12-15'),recMatch({type:'mday',day:15},'2026-12-16'),
              recMatch({type:'weeks',n:2,days:[1],anchor:'2026-12-14'},'2026-12-28'),recMatch({type:'weeks',n:2,days:[1],anchor:'2026-12-14'},'2026-12-21')].join()""")
            check("repeats: month weekday, month date and every-few-weeks match the right days", r == "true,false,true,false,true,true,false,true,false", r)
            r = E(pg, """const id=tasks.find(x=>!x.done&&!x.rec).id,T=()=>tasks.find(x=>x.id===id);snooze(id,addDays(today(),3));const a=isResting(T())&&opensOn(T())===addDays(today(),3);
              snooze(id,null);a&&!isResting(T())""")
            check("snooze: a snoozed quest rests until its day, then wakes", r is True, str(r))
            r = E(pg, "tasks.slice(0,4).forEach((t,i)=>{t.done=true;t.doneAt=Date.now()-i*36e5});setTab('show');render();tasks.slice(0,4).forEach(t=>{t.done=false;delete t.doneAt});const n=document.querySelector('#insights');!!n&&n.querySelectorAll('svg').length>0")
            check("insights: Your weeks draws its charts", r is True, str(r))
            r = E(pg, "ui.review=true;setTab('quests');render();!!document.querySelector('#board .review')||!!document.querySelector('#board [data-rvdone]')||/Weekly review/i.test(document.querySelector('#board').textContent)")
            check("weekly review: the card shows on the board when asked for", r is True, str(r))
            r = E(pg, "ui.review=false;const w=weeklyPattern();!!w&&!!w.craft&&!!w.weekly&&!PATTERNS().some(i=>i.weekly)")
            check("crafting: one weekly pattern this week, kept out of the regular patterns", r is True, str(r))
            r = E(pg, "JSON.stringify([matsParse('mats:scrap=5,ess=2,bogus=9'),makerPieces({owned:[],equipped:{}})])")
            check("crafting: material gifts parse and the Maker's set counts", r.startswith('[{"scrap":5,"ess":2}') , r)
            r = E(pg, """prefs.mode='light';modeApply();document.documentElement.dataset.theme='~';renderTheme();
              const bg=getComputedStyle(document.body).backgroundColor,ok=document.documentElement.dataset.mode==='light'&&!document.documentElement.style.getPropertyValue('--bg');
              prefs.mode=undefined;modeApply();document.documentElement.dataset.theme='~';renderTheme();ok+'|'+bg""")
            check("parchment: the light look turns on and floor palettes stand aside", r.startswith("true|rgb(236, 224, 196)"), r)
            r = E(pg, "(()=>{const a=petSVG('salamander'),b=petSVG('salamander',{raw:1});return a.includes('pet-eg')&&a.replace(/pt\\d+/g,'')!==b.replace(/pt\\d+/g,'')})()")
            check("pets: engraved and toned", r is True, str(r))
            # Calendar sync against a pretend Google: creates the calendar once, puts each dated quest, removes finished ones
            r = E(pg, """(async()=>{const log=[];const real=window.fetch;
              GCAL.tok='x';GCAL.exp=Date.now()+3600e3;prefs.gcalSent=null;player.gcal=null;
              window.fetch=async(u,o)=>{u=String(u);if(!u.includes('googleapis.com/calendar'))return real(u,o);const m=(o&&o.method)||'GET';log.push(m+' '+u.split('/v3/')[1].split('/').slice(0,3).join('/'));
                if(m==='POST'&&/calendars$/.test(u))return new Response(JSON.stringify({id:'cal1'}),{status:200});
                if(m==='PUT')return new Response('{}',{status:404});
                return new Response(m==='DELETE'?null:'{}',{status:m==='DELETE'?204:200});};
              const t=tasks.find(x=>!x.done&&!x.habit);t.due=today();
              await gcalSync(false);const put=log.filter(x=>x.startsWith('POST calendars/cal1')).length,cal=player.gcal&&player.gcal.cal;
              t.done=true;log.length=0;await gcalSync(false);const del=log.some(x=>x.startsWith('DELETE calendars/cal1/events'));
              log.length=0;await gcalSync(false);const quiet=log.filter(x=>!x.startsWith('GET')).length===0;
              window.fetch=real;t.done=false;prefs.gcalOn=false;GCAL.tok=null;return [cal,put>0,del,quiet,GCAL.err].join()})()""")
            check("calendar: makes its calendar, adds dated quests, removes finished ones, then stays quiet", r == "cal1,true,true,true,", r)
            check("v3.31 features: no page errors", not errs, "; ".join(errs[:2]))
            pg.close()

            # ---- reduced motion still completes a quest ----
            pg, errs = page(reduced_motion="reduce")
            pg.evaluate(SETUP)
            E(pg, "setTab('quests');render()")
            pg.locator("#board .quest [data-done]").last.click()
            try:
                pg.wait_for_selector("#board .quest.receipt", timeout=4000); rep = True
            except Exception:
                rep = False
            check("reduced motion: the finished quest shows its receipt", rep and not errs, "; ".join(errs[:2]))
            pg.close()
            b.close()
    finally:
        srv.shutdown(); shutil.rmtree(d, ignore_errors=True)
    finish()

def finish():
    print(f"\n{len(PASSES)} passed, {len(FAILS)} failed")
    if FAILS:
        print("FAILED: " + ", ".join(FAILS)); sys.exit(1)

if __name__ == "__main__":
    main()
