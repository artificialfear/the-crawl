# The Crawl: notes for the next Claude session

Read this first. Everything needed to keep building lives in this repo.

## Latest session (2026-12-14, v3.27.0: audit fixes)
- **State:** v3.27.0 live, smoke 128/0 (now includes `node tools/push/send.test.mjs`). The two timing-flaky checks were fixed with proper waits.
- **What the audit changed** (details in "Audit fixes (v3.27.0)" at the bottom): party sync from any tab, cleaned crewmate cards, save fingerprints, safe sign-out, real Firestore error codes, sleeping timers, service worker rework, push job reads a reminder summary, panels skip unchanged rewrites, idle animation sleep, dead code removed, `persist()` helper, popup manners, bigger tap areas.
- **Mat must paste `firestore.rules` into the Firebase console** (project `the-crawl-4a1d6`) for the save-fingerprint check and the party-card checks to be enforced. Everything works before that; it's just not enforced.
- **Rules:** ask about the changelog before every change; nothing from Dungeon Crawler Carl; browser test + `python3 tests/smoke.py` (0 failed) before every push; after deploys tell Mat to tap Refresh or reopen the app; never ask for the FIREBASE_SA key; no reused player.* names, register side-tab renderers in PANE_FNS, unique animation names. Firebase is on the free (Spark) plan: watch reads.
- **Open items:**
  1. Not done from the audit (judged risky or low value): one render per animation frame (many call sites read the DOM right after render()); moving the script to an external file for the code cache; self-hosting fonts (the sandbox can't reach Google Fonts); merging the 37 duplicated CSS selectors; fold headers are still `<h2 role=button>`; #tabbar is a nav with role=tablist; splitting `completeQuest` (161 lines) before adding systems.
  2. Raid auto-tune (RAID_TUNE) has been live since Nov 2; check the raid close-up's note now and then.
  3. Suggested next (Mat's call): measure which systems Mat and Kevin use, then trim; seasons.
  4. Note: the selection booth lives on the Hero tab on phones.

## Layout
- `src/crawl.html`: the single source for the whole app (HTML, CSS, JS in one file). **Edit this, never `index.html`.**
- `src/site-build/build.py`: builds the site into the repo root (`index.html`, `version.json`, copies assets).
  `python3 src/site-build/build.py .` from the repo root. Firebase SDK files are already in `vendor/` (set `CRAWL_FBV` to an npm `firebase` dir to refresh them).
- `sfx/`: recorded sound effects, played with `clip(name, gain)`. New sounds go here (trim/normalise with ffmpeg first).
- `vo/`: recorded announcer and talk-show voice clips + `index.json`. Built by `tools/vo/` (see below).
- `firestore.rules`: Mat pastes these into the Firebase console by hand (project `the-crawl-4a1d6`).

## Deploy
Edit `src/crawl.html`, then from the repo root:
`python3 src/site-build/build.py . && git add -A && git commit -m "..." && git push origin HEAD:main`
GitHub Pages serves https://artificialfear.github.io/the-crawl/ . Open clients see an "update ready" bar via `version.json`.

## Voice clips (Kokoro TTS, free, offline)
- `pip install kokoro-onnx soundfile`; download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from
  github.com/thewh1teagle/kokoro-onnx/releases (tag model-files-v1.0) into `tools/vo/kokoro/` (not committed, 350 MB).
- Export the line list from the running app: `voScript()` (see `tools/vo/voexport.js`, a Playwright script) → `tools/vo/script.json`.
- `python3 tools/vo/gen_vo.py [voice ...]` regenerates only changed clips into `vo/`.
- Voices: System announcer = `am_fenrir` + heavy PA filter; Chet = `am_michael`, Marla = `af_bella`, Dex = `am_puck`, Coach Brick = `am_onyx` (TV filter).
- Lines with fill-ins ({name}, {boss}…) need a spoken version in `VO_ALT` in crawl.html. The announcer always says "crawler", never the player's name.

## Mat's standing rules
- **Ask before every change whether it goes in the changelog** (small cosmetic or sound tweaks usually don't). Changelog lives in `CHANGELOG` in crawl.html, versions major.minor.patch, newest first.
- IP: nothing from Dungeon Crawler Carl by name (no named characters, book text or cover art). Original names only.
- Prefers fuller explanations, bullets, honest critique, flagging issues; ask clarifying questions on ambiguous requests; confirm only before big tasks.
- Test changes in a real browser (Playwright, `window.__ev` eval hook injected in test builds) before deploying.

## Systems worth knowing (search crawl.html for these)
- Floors/bosses: `ensureBoss`, `TIERS`; from the week of Oct 12, 2026 floors use **lairs** (`makeLairs`, `engageLair`, `lairPrompt`, `retreatLair`): 3-6 bosses in side rooms, optional, Charge stored while exploring, roaming bosses.
- Quest completion presentation is a queue: `beat(fn,gap)` / `beatHold` / `SHOWQ`. New effects after a quest should be beats, not raw timers.
  Since v3.2.0 the first beat opens the quest report (`openReport`); while it's open, `toast()` calls become report lines (`repLine`), achievements wait in `REP.ach` and then show one at a time (`achToast`/`ACHQ`). Every toast/report/achievement also goes to the 🔔 history (`histAdd`, localStorage `crawl.hist.v1`). `toast()` escapes text for kinds other than lvl/ach/quest; use `toastH()` for markup.
- Saves: Firestore via `remoteStore`; `_rev` guards plus a stale-device guard (no saves until the server copy loads).
  Since v3.0.3 the player doc is compare-and-set: each save carries `b` (the `_rev` it was built on) and `firestore.rules`
  rejects it unless `b` equals the server's `_rev`. A rejected save calls `onStaleSave`, which adopts the server copy
  (`adopt`, waits for a clean snapshot if needed) and warns the player. Any hand-written REST repair of a player doc must
  set `b` to the current `_rev` and `_rev` to `b+1`, or it will be rejected.
- Belt hotbar (v3.1.0): belts are gear with `slot:"belt"` and `belt:N` slots; `bestBelt`/`beltSlots` (best owned counts, 1 with none), `player.belt` = slot order, `renderHotbar`, `hbUse`, `openBelt`, `pickQuest`. New consumables must be added to `BELT_KEYS`/`consN`. Avatar belt: `avatarBelt` (under/over layers).
- Compact layout (v3.3.0): any `main section.panel` whose first child is an `h2` folds via `initPanelFolds` (prefs.fold). Floor theme strip in `renderTheme` (prefs.bannerOpen / bannerHide per week); boss fold `bossFold` (prefs.bossMini); new-quest box gets `.tight` until used (`addCompact`); quest cards are a 2x2 grid (`.qtop`). Avoid class `.cl` (hit animation).
- Body armour (v3.3.1): every armour is a row in `ARMOR_STYLE` (`tee:true` = open garment over the tee; fill "MAIL"/"TEE"), drawn by `armorBase` + `armorDetail(st,u,magic)` on the avatar and by `armorIcon` for loot icons (same drawing, scaled). Magical icons pass through `comicize` twice, so `armorIcon` thins strokes when `magic` is set.
- Gear art (v3.3.2): rings `ringIcon` + `RING_LOOK` (one design per ring id); gloves `gloveIcon`/`gloveFist`; boots `bootIcon`/`bootArt`; head gear `headArt` (+ `headLegacy` for h1/l1/l3/l7, `headDetail` overlays, framing in `HEAD_CENTER`); capes `capeArt`/`capeIcon` (`CAPE_STYLE` covers every cape, `CAPE_MAIN` = cloth colour); trinkets `trinketArt` (pets and icons); belts `beltArt(st,belt,id)`/`avatarBelt`. Icons pass through `comicize` (x1.6 strokes, twice for magical items), so icon code thins strokes where noted.
- Spells (v3.4.0): `SPELLS` table (14), `CLASS_SPELL` (starter per class, granted by `spellTick`), mana `player.mp` (cap `MP_MAX`) from `gainMana(t)` in `completeQuest`; learned `player.spells`, prepared `player.prep` (`spellSlots`: 2/3/4 at levels 1/10/20), unread `player.tomes`. Cast with `castSpell(id)`; effects hook into `mobFight` (opts.charm, player.charm), `rivalStep` (rv.hex), `dailyTick` (player.ward), `completeQuest` (player.haste, player.regrow), `partyTrack` (`chantOn`), party cards (`ch`, `mm`; applied by `spellCrew`). Boss damage spells go through `spellBossHit` (25% of a boss's HP cap via `player.spDmg`). Tomes: `tomeDrop` (boxes, bosses, rivals, secret rooms), shop via `TOME_PRICE`. UI: hotbar spell row, `renderSpellbook` (Hero tab), `spellIcon`/`tomeIcon`, `castFx`. Cast sound: `sfx/spell-cast.mp3` if added, else synth `cast`.
- Close-ups: `zoomCard({...})`. Mobs: `MOB_KINDS`, `pokeMob`, bestiary (`renderBestiary`). Party: `renderParty`, `ptSec`. Crafting: `openBench`. Quarters/hall: `openQt`, `enterHall`.

## Potion sickness (v3.5.0)
- `quaff(hud)` gates every sickness-causing drink (`POTION_KINDS`: potion, mana, focus). `drink/drinkFocus/drinkMana` take `o===true` to mean "from the belt" (the shop/bag pass click events, so the check is strict).
- Belt during sickness: refuses with a countdown. Anything else: drinks and adds a poison stack (`player.poison={n,at}`).
- `sickMins()` = max(10, 30 − 3×(CON lvl − 1)); stored as `player.sickUntil`.
- `poisonTick()` takes 2 HP × stacks per 15 min since `poison.at` (floored at 1 HP); runs on load and in a 30 s interval. Only `drinkAntidote()` clears it.
- New consumables: `mana` (100g, +40 MP, needs a known spell) and `antidote` (60g). Both are in BELT_KEYS, the shop, box drops and the inventory tooltip.

## Theme mob families (v3.6.0)
- `MOB_KINDS` now has 13 families. The 3 base ones (`BASE_MOBS`) spawn anywhere; the other 10 each have `th` (a floor theme id) and spawn 40% of the time (`THEME_MOB`) on that theme's floors (`themeMobKind()`).
- Twist keys live on each family (see the comment above `BASE_MOBS`). `mobFight` reads them: `mobHitMul` (noPhys/stat/offMul/quick), miss, kill rewards (xpMul/viewMul/box/stolen), survivor hooks (flee/regen/split), `mobNip` (nipMul/noNip) and steal.
- Art: `MOB_ART[k](eye,K)`, called from `mobCreature`. Scene colors: `K.col = [glow, dark, eye glint, alert border]`.
- Ghosts: `mb.exp` = next 6 a.m.; `mobUpkeep()` drops expired ones (in mobFight and on load). Firebolt/Chain hit mobs through `spellTargets` (`hasGhost` was removed in v3.27.0). Ward banishes the first ghost. Charm skips ghosts.
- Arrival and poke sounds: `sfx/mob-<kind>.mp3` if present; ghosts fall back to the synth `SFX.wail`, the rest to `hurt`.

## Hotbar layout
- One row by default: spells (`.hb-sp`), a divider, then the belt row (`.hb-bt`). `hbFit()` measures the unclamped width after each render and resize; if it's wider than the screen minus 16px, it adds `.two` to the hotbar (spells stack on top) and `has-sp` to the body (extra bottom padding).
- With spells prepared, the belt button (`.hb-belt.mp`) is also the mana gauge: a conic ring via `--mp`, with the number in `.hb-mp`. The old `.hb-mana` circle and its CSS are gone.

## INT mana refill and CHA haggling (v3.7.0)
- `manaRate(p)` = 1 + INT level, per hour. `manaTick()` accrues from `player.mpAt` (time away counts, nothing banks while full or with no spells). It runs on load and every 60 s. No save per tick: mp and mpAt only change together, so whichever gets saved next is consistent.
- `chaOff(p)` = 1% per CHA level above 1, max 20%, folded into `priceOf()`, so every in-game price uses it and `priceTag` shows the struck-out price. Real-world prizes don't use `priceOf`.

## Save hold (stale-device guard) fix
- The player listener uses `{includeMetadataChanges:true}` (fbDb's `docRef.onSnapshot` accepts an options object first; test save changes through `fbDb(fakeFs)`, not a bare mock, or wrapper bugs slip through). Without it, a cached copy that matched the server never got a confirmed snapshot, so `fresh` stayed false: the red "Loading your latest save…" stuck, and any save in the first 20 s (e.g. tapping Help on the Party tab) was dropped.
- Held saves are now remembered (`held`, `heldRev`) and written once the server copy is confirmed or the 20 s wait ends, but only if no newer revision arrived meanwhile (otherwise the "Another device had newer progress" toast shows).
- Snapshots carrying the revision we already hold are our own echoes and no longer replace the live `player` object (protects unsaved in-memory changes like mana refill).

## Attack spell targeting
- Firebolt/Chain Lightning: `spellTargets(id)` lists the mob on you, your rival and the boss (each with `err` if it can't be hit now). `spellPick` always opens (even with one target) so a stray tap never fires; mana is spent only after the choice. Every other spell goes through `spellConfirm` (Cast / Cancel) first, except Time Warp, which has its own picker. `spellStrike(id,"mob"|"rival")`, `castBoss(id)`.
- Damage `spellDmg(id)` = mobScale().xp × 1 or 1.5 × (1 + INT XP bonus). Mobs: `mobFight(0,null,{spell:true,raw})`. Rivals: capped at `RV_SPELL_CAP` (25%) of max HP per rival per day via `player.rvSp`; a spell can finish them (`rivalDown`). Boss keeps the `spellBossHit` cap (dry-run with its 2nd arg).
- Crewmates' rivals: `spellTargets` also lists each rival in `huntedMates()` as `mate:<uid>`. The caster can't write the crewmate's save, so the hit goes out on their own party card as `asp: {rivalId: {to, n}}` (cumulative), and the hunted player's `rivalCrew()` applies the new part. It shares that rival's daily spell cap (`rvSpellRoom`, published as `rvl.sp`) and never takes the last HP. On the caster's side, `mateSpellRoom` also limits them by what they've already sent today (`player.asSpDay`), so a crewmate who's offline can't be flooded. Spell helpers count as helpers for the thank-you reward (`rv.asp`).

## Pokes (v3.7.1)
- `pokeHit(lead)` runs on every poke: 1 damage, at most `POKE_MAX` (5) per mob (`mb.pk`), never below 1 HP, and a `POKE_NIP` (10%) chance of −1 HP to you. Family reactions: noPhys (ghost) is untouchable, miss (stalker) can dodge, flee+box (loot goblin) bolts and is removed, split (bunny) splits. The result shows in the close-up as `.poke-res` (passed via `ui.pokeNote`); a goblin that bolts shows a toast instead.
- Aim step: picking a target (or the only target) opens `spellAim(id,target,T)`, a preview of exactly what lands (mobs in order with before → after HP, rival/boss caps, fog-hidden HP) with Cast / Back / Cancel. Mana is spent only on Cast.

- Rival spell limit (updated): `RV_SPELL_CASTS` (2) spell hits per rival per day, each up to `RV_SPELL_CAP` (25%) of max HP (`rvHitCap`, `rvCastsLeft`, `rvSpNote`; `player.rvSp` = {id,d,n,c}). Crewmates' hits count toward the same 2: their card `asp[rid]` carries {n,c}, the owner's card publishes `rvl.spc` (hits left), and `mateSpellRoom` also counts the caster's own sends today (`asSpDay.c`).

## Art style (v3.8.0)
- `avatarSVG(eq)` wraps the figure in a filter from `avFx(u,eq)`. The default is cel: a warm multiply tint, a hard shadow band (silhouette offset) and a warm rim on the lit edge. It deliberately avoids blur and lighting primitives, because any animation in the SVG re-runs the filter. The swaying cape sits outside the filter in cel mode. `eq.style:"flat"` = the old look.
- Rival crawlers: `rvAvatar(rv, plate)` → `inkCard(eq,{psy,name,plate})`, built on the boss card template (same smoke filter seeded by name, ink hill with splatter, frame, corners and name banner, but no numeral; a psycho gets darker smoke and dripping ink), with an etched greyscale figure (`eq.style:"ink"`, accent `eq.inkc`: amber, or red for a psycho) on a tarot card. Ink cards are still: the cape is inside the filter and the animations are off. The figure is inlined as a `<g>`, not a nested `<svg>`, so page CSS like `.rv-av svg` can't move it.

## Poses and expressions (v3.9.0)
- `avatarSVG(eq)` takes `eq.pose` (else `look.pose`, default "ready") from `POSES`: ready (the original weapon stances), hips, crossed, victory, hurt. Outside ready, the weapon is drawn before the legs, so it never crosses the body: slung on the back (hilt over the right shoulder). In victory, a one-handed weapon is raised in the right fist; a two-handed one rests on the right shoulder in the right hand while the left fist goes up. Hurt tilts the upper body. The arms for each pose are in the `A` table in the hands section (arm1 + fist + ringOn; shoulder plates via armorDetail).
- `eq.expr` is a key of `EXPRS`, a brow + mouth preset (happy, smug, angry, determined, hurt, unhinged, shout). Unhinged also shrinks the pupils (`PR`). New look options: brow "worried", mouths "ouch" and "wild".
- `myMood()`: victory for 10 min after bossKills/rivalKills/rivalKOs/level go up (in-memory `ui.winAt`, published on the party card as `win`, an expiry timestamp), hurt under 30% HP, no change for mobs or rivals (pose and face kept); `moodNote()` explains an override in the look editor. Used by the hero sheet, `zoomMe` and `myAvatarEq`.
- Rivals: `rvMood(rv)` picks a stance and face from a hash of the name, unhinged for psychos, angry under 50% HP, hurt under 20%.

## Feel pass, batch 1 (changelog entry comes with the last batch)
- `render()` snapshots card positions (`fxSnap`) before drawing, then `fxTick(pre)` compares with the last state (`ui.fxPrev`): boss HP drop → floating number on `#bossPanel .bossart` plus `.fx-shake`; mob HP drop (by mob id, including mobs that died) → number on the mob alert ("Hit!" for hidden HP); rival HP drop → number, and "KO!" after `rivalDown` (`ui.rvLastKO`); your HP down/up → red/green number on the avatar and `#sheet.av-hit`; finished quest → `.av-hop`; level-up → `.av-lvl`. Numbers are `.fxnum` divs on `body`, removed after 1.4 s.
- Idle life: avatarSVG wraps the upper body in `<g class="breathe">` (inside `.upper`, whose transform attribute the hurt pose uses) and the eyes in `<g class="eyes">`. The CSS breathes and blinks them on the Hero tab, `zoomMe` and the look editor only, and only without reduced motion.
- Boss cards crack below 25% HP (`bossSVG` opts.crack), except on fog floors.

## Feel pass, batch 2
- `AV_SCENE[theme]` gives each floor theme its own avatar backdrop (wall, brick, floor, flame colours, torch glow, bokeh, plus an overlay `ov`: water, lanterns, fog, a clock, moss and coins, ghosts, a spotlight, sand, books, paw prints). `avScene()` = the current floor's theme; `eq.scene` overrides it (party avatars pass it so the cache keys per floor). The page-wide theme palette (`THEME_LOOK`) already existed.
- Gear presence: any legendary piece adds a pulsing gold aura behind the figure (`.legaura`) and gold twinkles; epic adds purple twinkles (`.gearglow .twinkle`). Not on ink cards.
- Pets: `.pet-cheer` (victory), `.pet-cower` (hurt) and `.pet-hiss` with a red "!" when `myMood()` returns `threat` (a mob or rival on you), plus a ♪ when cheering.
- Mob deaths: `fxDeath(at, kind)`, with a style per family from `FX_DEATH` (dust, drops, wisps, gears, coins, confetti, pages, fluff), fired from `fxTick` when a mob id disappears (`ui.fxKinds` remembers the kinds).
- Map markers: `headToken(eq,cx,cy,r,ring,id)` = the bare flat avatar cropped to the head in a ring (cached in `headCache`), used for you on the floor map and for everyone on the raid floor.

## Feel pass, batch 3 (v3.10.0 entry covers batches 1–3)
- Per-part shading (cel only, `SHON`): `tube()` adds a `SHADE` band on the lower-left of every limb or sleeve 18 px or wider (offset (−.16w, +.16w), width .42w, so it stays inside the outline, caps included), plus shade over the torso's left side, the face's left side, a chin shadow on the neck and a brim shadow under hats. The cel filter now lights from the right (rim on the right, shadow band on the left), matching the line art's existing left-side hatching.
- Fonts: the Google Fonts link now also loads IM Fell English, the engraved face that bossSVG and inkCard ask for (before this they fell back to Georgia). Headings stay Bungee. Test browsers can't reach Google Fonts; for accurate screenshots, `npm pack @fontsource/<font>` and inject @font-face rules.

## Stage (v3.10.1): quest hits play where you can see them
- `completeQuest` calls `stageOn()`; while `staged()` (max 8 s) `render()` skips `STAGE_FROZEN` (renderBoss, renderMobAlert, renderRivalAlert) and skips `fxTick`, so those cards keep their pre-quest look and `ui.fxPrev` keeps the old numbers.
- Beats after the slice: `stageGo` (smooth-scrolls to the first visible of bossPanel/mobAlert/rivalAlert if any boss/mob/rival art is off screen, below the undo bar; shows `#crawlCam` PiP above the hotbar when `#avatarBox` won't be on screen after the scroll), then `stageEnd` (runs `fxTick(fxSnap())` on the frozen cards so a slain mob still bursts on its own card, `react()`, then unfreezes and renders 600 ms later), then `openReport` (which calls `camOut()`).
- `fxEl("me")` points at the cam while it's in; `meP` pulses both `#sheet` and `#crawlCam` (av-hit/av-hop/av-lvl). `fxTick` now returns whether anything visible fired.
- `closeReport` → `stageBack()` scrolls back to where you were unless you scrolled yourself (>60 px from where the stage left you).

## Entrances (v3.10.2)
- `entrWatch()` runs at the end of every `render()`: when a boss key / mob id / rival id is new while `showBusy()` (report open, staged, or a victory card), its kind goes in `ENTR.wait`; the matching panel (`ENTR_PANEL`) gets `.entr-wait` (opacity 0). Not toggled while staged (the frozen cards are still being hit).
- If a newcomer is waiting, `stageEnd` keeps the cards frozen until the report beat opens (otherwise there'd be a gap on screen).
- `entrRun()` polls every 400 ms until no report, victory, visible `.gearwrap/.hbwrap/#zoomWrap`, or busy beat queue; then `viewTo` glides up, `camIn(dy,{pose:"ready",expr:"determined",threat:true})`, and each card slams in (`.entr-in` + `.entrstamp`) with `entrSound(k)`, one per second; a card below the fold gets its own `viewTo(...,full)` glide first.
- The arrival sounds (mob cry, crawler-appear, bossAppear) are skipped in the report beats and the victory `after()` when that kind is in `ENTR.wait`; `ENTR.snd.mob` carries the mob kind.
- `closeReport` defers achievements + `stageBack()` to `ENTR.after` while entrances are waiting/running.
- Helpers shared with the stage: `viewBand()`, `viewTo(panels,arts,full)`, `camIn(dy,mood)`.
- Achievement toast: `.toast.ach` wraps; text and `.achacts` are each full width.

## Pre-deploy test run (tests/smoke.py)
- **Run `python3 tests/smoke.py` before every push**; it must end "0 failed". It builds, serves a test copy on a free port and drives headless Chromium: script parses, save path through the real `fbDb` over a fake Firestore (metadata listener, no save before the server copy, revision chain), finishing a quest from low on the board (glide up, numbers, report, unfreeze, glide back after entrances), combat numbers, all six tabs at 390px and 1280px (no errors, no sideways scroll), reduced motion.
- When a bug slips through, add a check for it there.

## After-quest modes (v3.11.0)
- `prefs.showMode`: "big" (default) | "full" | "quick"; Settings → After a quest (`renderShowCtl`, `SHOW_MODES`).
- In `completeQuest`, `bigMoment` = level-up, boss loot, rival win, mob death, arrivals (mobSnd0/rvNew/ENTR.wait), lair, ambush, storm. `slim` (no big moment in "big", or "quick") skips stageGo/cam: `stageEnd(hit,true)` unfreezes at once, and `openReport(head,true)` builds `.repwrap.mini` (no backdrop, compact lines, above the hotbar via `--mini-b`, tap to close, `repAuto()` closes 4.5 s after the last beat). Beat gaps cap at 450 ms while mini. A second quest joins whatever report is open.
- Quick mode never queues entrances.
- Skips: a document pointerdown (capture) while staged and before the report sets `SHOWQ.fast` and clears the hold; `beatHold` is a no-op while fast. Clicking the full report's backdrop = the Show all / Continue button.
- `REP.pend`: created by `stageOn`, toasts (not achievements) raised before the report opens are queued and replayed as report lines by `repPend()`; closeReport flushes any leftovers as normal toasts.

## Restore points and save status (v3.12.0)
- `RP` module (above `applyRestore`): `rpSave(pre)` writes `backupData()` to IndexedDB `crawl-restore`/`pts` (id `<uid|local>|<day>[|pre-<ts>]`, with lv/gold/open summary) and, when `store.backups` exists and `RP.cloud`, to `data/users/<uid>/player/backups/<day>[-pre-<ts>]` (needs the backups rule; a permission-denied turns cloud off for the session). Keeps 7 daily + 3 pre-restore per uid. `rpTick()` (end of render) makes the day's first point 3 s after the server copy is confirmed (`prefs["rp:<uid>"]`). `rpLoad()` merges device + account (dedup within 60 s); `rpPick(id)` fills `ui.restore` (with `point:true`) so the existing Replace check shows; `applyRestore` makes a pre-restore point first.
- fbDb: `docRef.trySet/tryDelete` (no error toast), `colRef.list()` (get). `remoteStore` api has `backups:{put,list,del}` and sets `RP.uid`.
- Save status: `fire()` calls `syncTrack(p)`; `SYNCQ.n` counts unacknowledged writes; after 1.5 s pending `syncShow` sets class `saving` (gold pulsing dot, "Saving…"/"Offline…"); only overrides the ok/saving states. `setSync` sets `data-short`, shown as `::after` on phones when not ok. Tapping #sync → `syncInfo()` toast with the last-saved time.
- **Rules:** `firestore.rules` gained `match /backups/{pointId}` under the player doc. Mat must paste the rules into the Firebase console for account copies; device copies work without it.

## Install + sounds on device (v3.13.0)
- `sw.js` (src/site-build): sfx/ and vo/ mp3s are cache-first in `crawl-media-v1`, re-checked in the background once per SW lifetime, and answered as 206 byte ranges (`ranged()`) from the stored whole file (Audio sends Range). Shell stays network-first (`crawl-shell-v1`, only 200s cached). A `{precache:[...]}` message stores missing sounds 4 at a time.
- build.py writes `sfx` (file list) into version.json; `checkForUpdate` (also 15 s after load) calls `sfxPrecache(j)` once per build when there's no update and no Save-Data.
- Install: `beforeinstallprompt` is captured into `installEvt`; Settings → Install the app (`renderInstallCtl`) shows the button, iPhone Share steps, or "installed"; `installNudge()` (45 s after load) toasts once per 14 days, max 3, phones in a browser with ≥3 quests done.

## Phone hotbar placement (v3.13.1)
- Phones: `.hotbar` is left-aligned (`left:max(8px,safe-area)`, no transform) so the right-hand quest buttons stay clear; `hbFit` wraps to `.two` when the one-row width exceeds `innerWidth-110` on phones (16 on desktop).
- tests/smoke.py now also checks that no quest's Complete/⋯ button center sits under the hotbar at any scroll position.

## Field guide (v3.14.0)
- `GUIDE` entries {id,t,when(p),line,more}; `guideTick()` at the end of render shows the first unseen entry whose `when` is true as a `.toast.guide` (More → `openGuide(id)`), one per 20 s, never while a report/show/entrance/victory/zoom/toast/Settings is up (retries in 6 s). Seen state is per device in `prefs.guide`; `prefs.guideInit` marks everything seen for crawlers with 25+ quests. Settings → Field guide (`renderGuide`, search `ui.guideQ`, reset button).
- When adding a system, add a GUIDE entry for it.

## Notifications (v3.15.0)
- Sender: `tools/push/send.mjs`, run by `.github/workflows/push.yml` (cron at :07/:22/:37/:52 + manual "Run workflow"). Needs repo secret **FIREBASE_SA** (service-account key JSON). VAPID keys are derived from the SA private key (`deriveVapid`), and the public half is written to `config/push` each run if it changed. Pure functions (`eveningMessage`, `partyMessage`, `huntedMessage`, `localNow`) are exported for testing; `run({db,webpush,now})` takes injected deps.
- Per device: `data/users/<uid>/player/push/<prefs.devId>` {sub, tz, hour, evening, party, partyCode, active, lastEvening, lastParty, hunts}. Evening: once per local date at/after `hour`, only if there's something to warn about. Party: chat/feed-to-you newer than max(lastParty, active, now−6h); hunted crewmates once per rival id. 404/410 from the push service deletes the device doc.
- App: Settings → Notifications (`renderPushCtl`, `pushOn/pushOff/pushSet`), `pushTouch()` at the end of render updates active/tz/partyCode every 2 min while visible. SW `push` event shows the notification; taps open quests/party/chat (`?open=` too).
- Rules: `push/{deviceId}` (owner) under the player doc, `config/{id}` (get if signed in).
- **Set up and confirmed working 2026-10-09** (rules pasted, FIREBASE_SA added, manual run green, a test push arrived). Setup steps, for reference: paste rules; Firebase console → Project settings → Service accounts → Generate new private key; GitHub repo → Settings → Secrets and variables → Actions → New repository secret `FIREBASE_SA` = the whole JSON file's contents; Actions tab → Push notifications → Run workflow (creates config/push). Until then the job fails (red ✗) saying FIREBASE_SA isn't set, and the app says notifications aren't switched on yet.
- tests/smoke.py now launches `channel="chromium"` (full browser, headless) because the bare headless shell refuses notification permission; it delivers a push over DevTools and checks the notification.

- Victory pose, two-handed weapon (fixed 2026-10-09): drawn with the arms (after the arm tubes and shoulder plates, before the fists) at `translate(198 204) rotate(24)`, so it's in the right hand in front of the body; `shoulderW()` builds it. Other off-battle poses still sling the weapon on the back, drawn before the legs.
- Boots in the battle stance (fixed 2026-10-09): `bootArt(x,dir,B,u,sk)` skews the whole boot about the ankle to follow the slanted shins (−11.9° left, 9° right) and caps tall shafts at y 324 (just under the bent knee). Other poses draw boots upright as before.
- Breathing/cape (fixed 2026-10-09): two `@keyframes breathe` used to exist (the old 6 px `.upper` bob and the v3.10 scale), and the later one won, so the torso bobbed ~12 px against still legs and cape. Now: `.breathe` uses `avbreathe` (gentle scale from the waist), `.upper` has no animation (so its hurt-pose rotate attribute works again), and the cape sits in `<g class="capebr">` animated by `capebr` (scaleY from the hem, same 4.2 s) so its top follows the shoulders. Keep keyframe names unique.

## Pets, cel-shaded (v3.16.0)
- `petSVG(k,opts)` keeps the old silhouettes (so `TRINKET_AT` anchors still fit) but draws per-part shade/detail and runs the body through `${u}fx`, the avatar's cheap cel filter scaled to the 100-unit viewBox (shadow dx 5, rim dx −1.7). Strokes are drawn at final weight (3.4 outline), so pets no longer go through `comicize`.
- Layers inside `.critter` (which bobs): `under` halos (slime, wisp, egg; `U()`), the filtered body, then `glow` over it (lantern, spots, gloss, gargoyle eyes; `G()`), so glows never pick up the shadow band.
- Card backdrop: radial "den" gradient rect (100×100, stripped by the avatar's rect regex) and `<g class="petden">` floor line (stripped by the avatar too); the contact shadow stays.
- Pet idle (2026-10-09): `.critter` gets `grounded` (all but wisp and bat), plus `jiggle` (slime) or `rock` (egg). Grounded pets use `petbreathe` (bottom-anchored squash), the slime `petjiggle`, the egg `petrock`; fliers keep `bob`. The crawler-frame states now use `.petinframe.pet-cheer/.pet-cower/.pet-hiss .critter` (higher specificity), because the generic `.petinframe .critter{bob}` rule was overriding them, so pets had never visibly celebrated, cowered or hissed.

## Mobs, cel-lit (2026-10-09)
- `MOB_DETAIL[k]` (detail strokes per family, same local frame as `MOB_ART`: ~64 wide, feet at y 0) + `mobFxDef` (small cel filter; cool moonlight for ghost/stalker). `mobArtImg(k)` renders `mobCreature(k)` + detail through the filter into a standalone SVG data URI, cached in `MOB_IMG`.
- `mobScene` places that picture as `<image>` inside each `.mc` (so the bob just moves a picture), adds a torch glow top right, a flagstone floor and per-creature contact shadows. Filtering live creatures cost ~16 fps on a throttled phone with a 5-pack; pictures cost ~3.
- `mobIcon` (map) still draws the plain `mobCreature` at icon size.

## Gear auras (v3.16.1)
- `gearAura(eq)` → {tier 1 epic / 2 legendary / 3 magical, colours, mote kind}; magical uses the weapon's `magic` element first (`AURA_EL`). `auraFloor(A,u)` draws before the figure: glow ellipse, (tier ≥2) light column, and the sigil in `translate(150 382) scale(1.3 .34)` with `.gspin` (inner star/heptagram + ticks) and `.gspin-r` (invented rune ring) rotating via CSS (fill-box centre). `auraMotes(A)` draws after the vignette so it isn't darkened. Animated only in the crawler's own views (.print, zoom close-up, look editor); elsewhere it's a still sigil.
- Tried `mix-blend-mode:screen` on the sigil: it cost ~8 fps on a throttled phone, so it's off; brightness comes from triple strokes (wide faint glow, colour core, white centre line).
- Rarity names (2026-10-09, Mat's call): epic now displays as "Epic" in violet (#c77dff text, #8a3ad8 tile, #b45cff glow). Ladder: Common, Magic, Rare, Epic, Legendary, Unique (Unique = internal `magical`, the top tier).

## Quarters / Communal Hall room and shop items, cel-shaded (2026-10-10)
- `quartersSVG` keeps the old layout and empty-slot boxes; static furniture (incl. the rug) is collected in `fx` and drawn inside one cel filter (`${u}fx`, dx 6 / rim −2 for the 400×250 room); animated bits (portal, swirl, screen, steam, bubbles, gem, sconce flame) go in `live`, outside the filter. Adds plaster panels, wainscot, nailed floorboards, a round window onto the pocket dimension, a candle sconce, warm light and a vignette.
- Consumables: `CONS_ICON` + `consIcon(k)` (potion, focus, mana, antidote, scroll, smoke) on a dark teal tile with a glow in the item colour; the `lootIconSVG` wrapper routes them there and skips `comicize`. `celDefs(u,dx)` is the shared 100-unit cel filter. `tomeIcon` redrawn (leather, gilt corners, clasp, glowing glyph) on its rarity tile.
- Pet threat mark (2026-10-10): the `.hissmark` red "!" badge read as a notification, so it's now a comic cross-vein anger mark (top right) plus hiss puffs (top left) on the pet in the crawler frame.
- Mob arrival lines (2026-10-10): `mobEntrance()` (a quest is staged and the mode isn't Quick) drops the "…jumps you!" report line for wanderers, new mob rooms and revisited rooms, since the entrance shows it. Chest-guard lines, fight results (damage, nips, kills) and the map's own log always keep theirs.

## Map walk, room reactions, spare steps (v3.17.0, 2026-10-10)
- Walk: every move on the Floor map calls `mapTrail(m,from,kind)` (forward steps at the end of `mapStep`, walk-backs in `mapWalkOne`), building `MWALK.w` = {key week|floor, pts, kinds, at}. Up to `MW_KEEP` (7) rooms. In memory only, and skipped in Quick mode and with reduced motion.
- `mwCheck` (400 ms interval, only while a walk is pending) starts it (`w.at`) once every room on the trail is on screen, no report, victory card, entrance, close-up or show beat is running, and no toast or the crawler cam covers those rooms. `mwLive` drops it if the map no longer ends where the trail does (undo, new floor).
- `mapSVG` wraps the head token in `<g id="mapTok">`, drawn last. `mwApply` (end of `renderMap`) parks the token at the trail start until it plays, then runs a WAAPI translate with a hop per corridor and resumes from `Date.now()-w.at` on any redraw. Timing: `MW_LEAD` 280 ms, `MW_STEP` 430 ms per room.
- Reactions: `mwReacts(m)` gives each room on a playing walk [kind, delay ms]. The icon gets `.mrx` + `MW_ICON[kind]` (hop, shake, swing, pulse) with that delay, and `mwFx(kind,x,y,d)` adds particles (`.mrp-fly` using --dx/--dy, `.mrp-ring`, `.mrp-puff`, `.mrp-snap`). Kinds: chest, merchant, trap, shrine, stairs, door, mob (mob, pack, ambush, lair, boss), empty, step (walk-backs). `revisit` sets `RK` (shrine/mob), and `secretDoor` sets it to chest and now returns whether it opened.
- Spare steps: `player.spSteps` (max `SPARE_MAX` 3). NOT `player.spare`, which holds spare gear copies ({itemId: count}; `spareN`/`addSpare`). v3.17.0 shipped using `player.spare` for the step count, so banking a step overwrote the gear copies with text. Fixed the same day: `normPlayer` flags any non-object `spare` (`spareFix`) and resets it to {}, and `rpTick` runs `spareRescue()`, which restores the copies from the newest restore point (device or account) that still has them, with a toast. `spareBank(out)` runs on a non-dash quest step that can't move you: holding with no secret to open, stuck in a hunt/lair fight, or at the end of the map. `spareWalk()` (the map's "Walk there now" button, `#spareGo`) calls `mapWalkOne` up to the spare count toward `spareDest` (the target, or the frontier). It never explores, stops if a mob jumps you, and offers the lair prompt if you end at a lair door. Blocked mid-fight. Field guide entry `spare`.
- Fixed a duplicate `@keyframes fogdrift`: the boss-bar fog is now `fogbar`, so the boss art's drifting fog moves again.
- Smoke covers: the trail records and plays on screen then clears, spare steps bank and spend, and they're never spent exploring.
- Extra rooms (2026-10-10): in `completeQuest`, the boots proc and Haste compare map position, lock progress and secrets found before and after their dash `mapStep`. If nothing changed (holding, in a fight, end of map), boots bank a spare step (`spareBank`) instead of claiming "an extra room", and Haste keeps its charge. Blink refuses while you're holding in a room instead of spending mana for nothing.
- Room reactions sized up (2026-10-10): `mwFx` particles are scaled 1.3× around the room centre (a transform on `.mrxp`). The icon moves are bigger (hop to 1.3×, pulse to 1.35×, a stronger shake) and everything runs about 1–1.4 s (particles: fly 1.4 s, ring 1.1 s, puff 1.2 s, snap 1.4 s). Reactions stay drawn for 1.9 s after arrival, and the walk clears 2 s after it ends.
- Default click halved (2026-10-10): the document click listener plays `clip("ui-click",.25)` (was .5). The synth fallbacks `click`/`pop` now take a gain argument and are played at .5. Other uses of `pop`/`click` keep full volume.

## Speed and save guards (2026-10-10)
- Hidden panes skip redraws: `PANE_FNS` (filled on the first `render`) maps side-tab renderers to their pane (hero: Gods, Booth, Rc, Sheet, Spellbook, Pet; party; safe; show: Rank, Talk, Ach, Episodes, Log, Accuracy; loot: Inv, Rewards, Shop; Boxes is loot+safe), plus Board and Map as "quests". `paneOn()` gives the panes on screen (phone: just the open tab; wide: quests plus the side tab). `render()` skips the others and adds them to `PANE_DIRTY`; `applyTab()` and a 860px media-query change run `paneFlush()`. Boss, mob and rival cards, header, tabs, hotbar and ticker always draw. A NEW side-tab renderer should be added to `PANE_FNS`. Code that reads a hidden tab's DOM should `setTab` first (which flushes).
- Collection grid (`collectGrid`, cached in `ui.collG` by owned ids) is built only while the Collection is open; it was ~140 ms of every redraw.
- Hotbar measures the tab bar (`ui.tbhW`) and runs `hbFit` (`ui.hbFitW`) only when the screen width or its own markup changes.
- `setHTML(el,h)` skips identical markup; used for the map only (its room taps are now `onclick=`). Don't use it where wiring uses addEventListener. `mwApply` cancels the token's previous animation (`tok.__an`).
- Measured on a 4×-throttled phone: a redraw on the Quests tab went from ~430 ms to ~110–145 ms; DOM from 11k to ~2–5k nodes.
- Smoke guards: duplicate `@keyframes` names; duplicate top-level function names; a static read of every `player.X=` assignment that fails if one field is written as two kinds of value (map vs number etc.); a simulated week (Date shifted 7 days, 28 quests, daily ticks, map holds/spare walks, box opens) that fails if any player field or field.subfield changes type (seeded with `spare`/`spSteps` since fresh saves lack them); hidden-tab catch-up on phone and wide side-tab redraw. Both save guards were checked against the v3.17.0 spare bug re-introduced, and both failed as they should.
- "You are here" frame follows the walk (2026-10-10): while a walk is pending or playing (`mwLive`), `mapSVG` draws the current room as a plain explored room and adds `<g id="mapHere">` (red frame, no fill) beside the token. `mwApply` parks it at the trail start, then moves it with step-end keyframes as the token lands in each room. When it finishes, it clears the walk 1.9 s later (after the last reaction) and redraws the map with the normal highlight.
- Phone layout fixes (2026-10-12): the episode banner (`.epbanner`, ≤600px) is a grid with the badge, then the title across the full width, then Watch/Later side by side. The folded boss bar (`.bosspanel.mini`, ≤560px) puts the name (`.bs-title` min-width 0, `.bname` max-width 100% with ellipsis) and the fold button on row 1 and the HP bar full width on row 2. Before, a wide display-font name pushed over the HP number.
- Smoke updated for lair floors (from Oct 12, 2026): the glide test sets `prefs.showMode='full'` (it used to rely on killing the starter boss for a big moment), and the combat-numbers test engages a lair first, since an unengaged lair boss takes no hits.
- Boss strike (2026-10-12): in `fxTick`, a boss HP drop calls `bossStrike(d, hpBefore)`. It overlays an `.atk-layer.bstrike.<kind>` on the boss picture (`FX_SEL.boss`; at least 150 px, kept on screen) with the weapon from `weaponStyle()` (same swing/chop/smash/punch keyframes as the quest-card attack), a `.bs-flash`, and a streak or ring. A hit of 15%+ of the HP the boss had left is heavy: bigger weapon, `.bs-wave` shockwave, a red burst word, `fx-shake-big` and the weapon's hit sound (light hits get `jab`). The damage number waits 260 ms for the strike. `crawlerAttack()` lunges the Hero card avatar (if on screen) and the crawler cam (`av-atk`, `avlunge`); the cam switches to the ready pose once (`dataset.atk`). Skipped for spells (`ui.castAt`, set in `castFx`, within 4 s), Quick mode, reduced motion, and an off-screen picture.
- Boss cam (2026-10-12): in Big mode, an ordinary quest doesn't scroll up, so the boss picture is off screen. `bossStrike` now returns null (no strike), {delay} (struck on screen) or {delay, at} (struck in the boss cam). `bossCamIn(art)` clones the boss picture into `#bossCam` (`.bosscam`, top left under the undo bar, slides in from the left like the crawler cam), `strikeOn` hits it after 380 ms, and `bossCamOut` follows at 2.3 s. The damage number pops at the cam. The strike itself is `strikeOn(el,heavy)`. Heavy boss hits (15%+ of the HP the boss had left, computed in `completeQuest` from `prevP`) now count as a big moment (`ui.lastShow.heavy`), so Big mode scrolls up for them.
- Undo window (2026-10-13): it used to pause whenever any quest report was open, including the slim one. The slim report stays up for as long as the show queue is busy (a lair prompt, victory card or close-up pauses the queue), so the bar sat frozen at the top. Now `undoHold()` runs only for a full report (`undoModal()`), and `undoGo(restart)` restarts the 10 s countdown when one closes. A 1 s watchdog (`undoWatch`) resumes a hold with no full report, starts a missing timer, and clears any window older than 90 s. There's a ✕ (`.ub-x`) to dismiss it, and `clearUndo` removes every `.undobar`. `beatNext` ignores a `.victory.out` that's fading away. Smoke covers stale-hold recovery and ✕.

## Raid rework (v3.18.0, weeks from 2026-10-19)
- `RAID2={from:"2026-10-19",mul:.55,min:3000}`, `raid2(wk)`. No raid Charge: `partyTrack` stores nothing off-lair on those weeks; only lair hits (with the crew bonus) add to `wkDmg`.
- HP: `ensureBoss` rollover saves last week's floor damage as `player.rbase[thisWeek]` (kept 2 weeks), and the party card publishes `rb` (that map) and `rwin` (weeks in `player.praid`). `raidState(wk)` for raid2 weeks: HP = max(3000 × active members, round100(0.55 × sum of active members' `rb[wk]`)), and `dead` = tot ≥ hp OR any member's `rwin` includes the week. That way HP growing when a late member starts can't revive a boss someone already saw fall.
- Calibration: raid hits are quest XP (no STR/pet/gear multipliers) and only land in the lair, while floor damage includes those multipliers. At last week's pace, Mon→Sat lair damage ≈ 0.55 × last week's floor damage. Tune `mul` if parties finish too early or late.
- Weeks before Oct 19 keep the old rules (Storm: 1,200 per active member plus Charge; earlier: 700 per member).
- Add-box fold vs taps (2026-10-14): the new-quest box (`.addpanel`) folds to `.tight` when it loses focus. After adding a quest the title field keeps focus, so tapping a ✓ further down folded the box between press and release. Everything below jumped up and the click landed elsewhere (the ✓ needed two taps). `addCompact` now defers the fold while a tap is in progress (`tapAt` from pointerdown, released by the capture-phase click or 450 ms), and `window.scrollBy(0, heightChange)` keeps the content below in place when the box is above mid-screen. Smoke has a slow-click test.
- Hotbar one row (2026-10-15): the layout is the belt button (also the mana gauge), then `.hb-scroll` (spells row │ belt slots, horizontal swipe with hidden scrollbar; `.fl`/`.fr` mask fades from `hbFit`'s scroll listener), then the `.hb-fold` ◂/▸ button. `prefs.hbFold` folds it to just the belt; tapping the belt while folded unfolds instead of opening the editor. The old two-row `.two`/`has-sp` wrap is gone. On phones `max-width: calc(100vw - 118px)` keeps the ✓/⋯ strip clear. Scroll position is kept across redraws. Smoke checks one row with spells and fold/unfold.

## Habits (v3.19.0, 2026-10-16)
- A repeating quest can carry `t.habit = {since, slip, paid, at, hist}`. Set it from Add → More options ("A habit I'm building", shown when Repeat isn't None; it locks effort to Trash mob) or from the edit box (`d.habit`, `d.at`). Habits are always effort 1.
- XP: in `completeQuest`, `hMul = habitMul(t, chain+1)` (×1.5 from 3, ×2 from 7, ×3 from 14, ×4 from 30; at least ×2 for the first 7 days after `since`). `fxX`/`fgX` (boosted) go to XP, gold, stats, bond and viewers; `fx` (Trash mob, unboosted) goes to boss damage, raid (`partyTrack`), mobs, rivals and gods.
- Never overdue: `isLate(t, td)` (replaces the old `t.due<td` checks for the board, badges, counts, dailyTick damage, wasBoss and the class/god/aura bonuses) is false for habits. `habitTick()` (runs from `systemsTick`) rolls missed turns forward using `habitDay()` (the day ends at 4 am). The first miss sets `slip` (hist "s"); a miss while `slip` is set breaks the chain (hist "m"). Completing clears `slip`, marks hist "d", and counts the next turn from the habit day.
- Milestones `HABIT_MS` (3 bronze, 7/14 silver, 30/66 gold) are paid once per habit (`paid`). 7+ posts "kept a habit going for N days in a row" to the party feed (no title). `player.habitBest` drives the achievements habit3/7/30/66 (gold). Creature: `habitCritter(stage, stat, size)` with `HABIT_STAGES` Egg / Hatchling / Youngling / Grown / Bonded / Tamed. Card block: `habitHTML(t)` (creature, chain, ×XP, slip warning, 14-day dots d/s/m/p/o/x, next milestone, reminder).
- Party: the card publishes `hb: habitSummary()` ({n, best, left}, no names). The roster shows 🥚 best and how many are left, and Nudge appears when a crewmate has habits left even if they've played today (`HABIT_NUDGES`). zoomCrew has a Habits tile.
- Reminders: `tools/push/send.mjs` `habitMessages()` sends once per habit per local day after `habit.at`, if its turn is today or earlier and the device has `habits !== false` (Settings → Notifications → Habit reminders). The device stores `lastHabit {d, ids}`. `eveningMessage` ignores habits. The push job reads tasks, so a reminder can be up to ~15 min late.
- Field guide entry `habit`. Smoke covers XP/size/never-late, slip vs break, the milestone box and the card dots.
- Routines and habits (v3.20.0, 2026-10-17): on the board, `renderBoard` now has a Habits group (`#habBox`, `prefs.habOpen`) under Overdue. It holds every open habit, including ones resting until their next turn (not-yet-due first, then by chain), and the summary shows still-to-do-today and best chain. "Repeating" became 🔁 Routines (`#repBox`, non-habit repeats, with "Upcoming routines" = resting non-habits). Chips read "Routine · …" / "Habit · …". The add and edit forms swap the habit checkbox for a Routine/Habit radio pair (`q-routine`/`q-habit`, `e-routine`/`e-habit`, `.kindseg`). User-facing "repeating quest" wording now says routine/habit (smoke bombs, class perks, achievements, goals, the stop prompt). The habit7 achievement was renamed "Habit Forming" (rep10 is already "Creature of Habit").

## Race and class looks (v3.21.0)
- Data: `RACES` (9, offered 3 at a time), `HUMAN` (always offered as a 4th card), `RACE_ALL`. Human stat bonuses are `player.hmods` ({stat:1,stat:1}); `raceMod`/`raceMods` read them. Adaptable quirk lives in `rcFx` (+10% XP when no quest in that stat was finished in 7 days).
- Booth: `renderBooth` (previews via `avatarSVG(..., {race|cls})` cropped to head and chest, weapon left out), human stat toggles in `ui.hStats`, `confirmPick` needs exactly 2.
- Drawing: `avatarSVG` reads `eq.race` and `eq.cls`. Every caller adds `rcLook(p)` (player) or `rcLook(card)`; party cards publish `race` and `cls` (`myCard`). Race pieces: `RACE_LOOK` (skin range `sk`, `eye`, `glow`, `cap`, `beady`, `lit`, `skull`), `raceSkin` (Skin choice 0-5 picks a point in the range), `raceEars` (before the head; null keeps human ears), `raceFace` (after the mouth), `raceTop` (after hair, under headgear: imp horns, rat ears, mushroom cap via `CAPC` and the hair colour index), `raceBack` (behind the legs: tails, golem key). Mushroom Folk set `LK.hair="_cap"` inside the render so no hair draws.
- Class: `CLASS_LOOK` (sash colour), `classIcon`, `classSash` (right shoulder to left hip, clipped to the torso, so it crosses bandoliers rather than hiding under them; medallion at 166,182). Weapons held across the chest still draw over it.
- Look editor: the Skin row shows the race's shades; Mushroom Folk get "Cap colour" instead of hair options.
- Habit default: the add form sets 5 min when Habit is picked, unless the title named a time (`estSure`) or a known task word (`TIME_WORDS`, `g.estWord`).
- Rivals (v3.21.1): `rvRace(name)` seeds a race (about 20% human), looks only, no stats; `rvRaceName` shows it before "the <class>" on the rival panel and close-ups; `rvAvatar` passes it to the ink card.

## The day ends at 3 a.m. (v3.22.0)
- `DAY_END_H=3` / `DAY_END_TXT` in crawl.html, and `DAY_END_H` in tools/push/send.mjs (keep them equal). `today()` = `dayOf(Date.now())`, so every `today()` caller (due dates, isLate, streaks, routines, dailyTick, bounties, shelter, kitchen, weekStart floors, raids, party days) follows it. `habitDay()` is now just `today()` (habits used to roll at 4 a.m.).
- For a stored timestamp use `dayOf(ms)`, never `iso(new Date(ms))`. For when a crawl day begins use `dayStartMs(d)` (stairwellEnd, weekFrac, recap timings, partyBuffCalc), never `d+"T00:00:00"`.
- Clock-hour features stay on the real clock on purpose (night achievement, Hollow/Monk/owl perks, ticker). Buzzer Beater is the last 10 minutes before DAY_END_H.
- Push: `crawlDate(tz)` is the crawl date; `dayMin` compares clock times on the crawl day's clock (1 a.m. comes after 11 p.m.) for the evening and habit reminders.
- It's one setting for everyone (Mat chose 3 a.m. for the whole party, so raid and floor weeks line up). A per-player setting would need a player field and party-week care.

## Quiet start (v3.23.0)
- `HOLD` (a `var`, since toast() can run before its line): `holdOn()` is true for HOLD_OPEN_MS after script load (+6 s), again after the daily tick in `afterLoad`, after coming back from 20+ minutes hidden (visibilitychange), and while #q-title has focus and text (`typingQuest`).
- While held, `toast()` (after the quest-report routing) and `achToast()` push into `HOLD.q` (still added to 🔔 history) and `holdPill()` draws the 📬 pill at the top. Tap → `openHoldSheet()` (one sheet; undo/action buttons still run). ✕ → `holdDismiss()` files held achievements into `player.achLater` (🏆).
- The smoke SETUP clears the hold (`HOLD.until=0`) so older tests see popups as before. Quiet-start checks set it up themselves.

## Voice (v3.24.0)
- 🎤 `#micBtn` in the add row, shown only when `SpeechRecognition`/`webkitSpeechRecognition` exists (Mat and Kevin use Android Chrome). One utterance per tap (`voiceStart`), interim text shows in #q-title. Starts on pointerdown with preventDefault: a click from the focused quest box was lost because focusout folds the add box and moves the button.
- `voiceIsQuestion` decides question vs quest ("read chapter 5" is a quest). Questions → `voiceAnswer`: `voiceBoard()` (overdue, due today, habits left, later), spoken with `announce(text,true)` unless sound is off, plus a sheet (#voiceWrap). Kinds: next / overdue / habits / today.
- Quests → `voiceAdd`: `voiceQuestTitle` strips lead-ins ("add", "remind me to", "I need to"), fills #q-title, fires input (so guessQuest parses dates/times/repeats) and `requestSubmit()`s the add form; `ui.voiceAdding` suppresses the off-screen "Added…" toast; the 🎤 toast's Undo removes the quest without the abandon penalty.
- Smoke tests fake `window.SpeechRecognition` with an init script.

## v3.25.0: faster in, faster done
- Card damage number: `dealDamage` records `ui.lastHit`; the ✓ handlers pass `attackFx` a function for `dmg`, read 180 ms later, after `completeQuest` has run.
- Raid auto-tune: `RAID_TUNE`, `raidMul(wk)` (first published card `rmul[wk]` in party order wins; else last week's multiplier × `raidTuneFrom(prev)` factor, clamped ±20%), `raidHpWith(wk,mul)`, `raidKillAt` (earliest card `rft[wk]`), `raidTuneNote` for the close-up. `partyRaidCheck` stores `player.rmul[wk]` and `player.raidSeen[w]` (first time this device saw it dead; skipped if `praid[w]` was already set before kill times existed). Weeks before 2026-11-02 keep 0.55; a kill with no recorded time means no change.
- Shortcuts/share: `src/site-build/manifest.webmanifest` has `shortcuts` (?go=add, ?go=due) and `share_target` (GET ?st&sx&su). `launchFromLink()` runs once from `afterLoad`, removes only its own params, `shareTitle` builds the box text (≤140). Quiet start stays on.
- Voice finish: `voiceDoneTarget` (done with / finished / completed / I <past verb> / mark X done / X is done; not "finish X"), `voiceMatch` (shared stemmed words), `voiceFinish` (clear winner ≥0.5 and 0.2 ahead → taps its ✓; else a "which one" sheet; none → toast offering to add it).
- Big moments: `bigMoment` = level-up, boss loot, rival win, new box (`newBox`), lair found. `ui.lastShow.box` added.

## Victory layer scrolls (fix after v3.25.0, no changelog)
- `.victory` is a scrolling flex column (`overflow-y:auto`, children `margin:auto`), not a centred grid: a boss kill with a map drop and a box was taller than a phone screen, and the centred grid clipped both ends with no scroll, hiding Collect loot. Covers every `.victory` screen (boss kills, box openings, race/class reveal, knock-outs). Smoke: "victory card taller than the screen scrolls to its button".

## Tutorial (v3.26.0)
- First-run tour: `TOUR`, `TOUR_STEPS` (id, tab, sel, t, b, optional wait/helper/need/skipOk), `tourTick` (called at the end of render), `tourStart(replay,at)`, `tourGo`, `tourPlace` (ring + card; steps aside while REP, .victory, .hbwrap, #zoomWrap, an achievement toast, SHOWQ.busy or staged() are up), `tourEnd`.
- Starts only for brand-new crawlers (no finished quests, empty board, no tour record). State: `prefs.tour` until the save exists, then also `player.tour` ({i, done, skipped, inv}). Arriving with ?join= (ui.ptCode) adds the "join" step first (waits for party.doc, Next defers). Replay from Settings → Field guide (`#guideTour`); in replay the wait steps just explain and nothing is saved.
- Field guide: 36 cards. The 23 new ones have `v:2`; `prefs.guideV` < 2 marks them seen for crawlers with 25+ quests, so veterans aren't flooded. While a new crawler's tour is unfinished, `guideTick` waits. Ending the tour marks quest, boss, pet, safe, show, xp (and party) as seen.
- Copy to keep in sync with the rules: the tour steps, the GUIDE cards and the Help "How the show works" list all describe the same systems.

## Shop doesn't auto-equip (v3.26.1)
- `buy()` adds the item to `player.owned` but leaves `player.equipped` alone; the purchase toast has a Wear it action (`equip(slot,id)`) and warns that rings only work while worn. Smoke: "shop: bought gear goes to the bag, Wear it puts it on".

## Audit fixes (v3.27.0)
- **Party:** `partySync()` (listen, publish) runs at the top of every `render()`, not inside `renderParty` (hidden tabs skip that on phones, so cards went stale). `cleanCard()` coerces crewmates' card fields as they arrive (`CARD_NUM`, `CARD_STR`, `rvl`). Rules: cards ≤80 keys, `lvl`/`floor`/`rpos` numeric, `name` ≤60.
- **Saves:** each player save carries `_tok` (random) and `bt` (the `_tok` it was built on); `remoteStore` keeps `localTok` (from adopt / newer snapshots / own saves). Rules: update needs `b == _rev` and, once the doc has `_tok`, `bt == _tok`. Revisions alone could collide across devices. `persist()` = `store.savePlayer(player).catch(writeFailed)`.
- **Sign-out** waits up to 8 s for `waitForPendingWrites()` and asks before throwing unsynced changes away. `writeFailed` knows Firestore's real codes (`resource-exhausted`, `invalid-argument`, `permission-denied`).
- **Timers:** `liveEvery(fn,ms,onHide)` = setInterval that stops while the app is hidden (boss tick, music check, countdowns, ideas, the animation observer).
- **Service worker** (`crawl-shell-v2`; activate deletes other caches, keeps `crawl-media-v1`): the app page is cache-first under one key (`./`) with a background refresh; `?v=<build>` (the update pop-up's Refresh) goes network-first; other files network-first with a 4 s fallback; `version.json` is never cached. Registration is https-only (build.py), so tests register it by hand.
- **Push job:** the app writes `rs` (reminder summary: `dues {date:count}`, `hab [{id,t,at,due,ch}]`, streak, last, rival) to its push record (`pushSummary`, 4 s after a change, and on hide). `send.mjs` uses it (`eveningFromSummary`, `summaryHabits`) and only falls back to the full save for records without `rs`. Chat/feed are read with `where("at",">",since)`; party pings skip devices active in the last 15 min; a reminder is recorded only once delivered; 403/404/410 delete the device; `pushHeal()` re-subscribes once per session when the record lost its subscription or key. Workflow uses `npm ci` with `tools/push/package-lock.json` and an npm cache. Tests: `tools/push/send.test.mjs` (fake Firestore with read counts).
- **Speed:** `sameHtml(el,html)` skips rewriting unchanged panels (sheet, shop, inventory, pet, board; the board still rebinds its card handlers); `HTML_IDS` strips SVG ids, `url(#…)`, `href="#…"`, `--ph` phases and SMIL `begin` from the comparison. The hotbar compares the same way and uses `ui.vw` instead of reading `innerWidth` (that read forced a full layout every render). Changelog list is built only when Settings opens (`renderChangelog(true)`). `fitPlaceholder` caches by text+width (`PH_FIT`). Idle: the body hatch no longer drifts; `.finalday` pulses by opacity; `body.anim-idle` (45 s without input) and `.anim-off` (panel off-screen, IntersectionObserver) pause ambient animations.
- **Popups:** `popupManners()`: with 2+ `[aria-modal=true]` open, Escape presses only the top one's close button; Tab is trapped in the top dialog; focus returns on close. It watches body children and the built-in dialogs' `hidden` only (no layout reads).
- **Accessibility:** tap areas via `::before` on `.qdone`, `.menu-btn`, `.gearbtn`, `.fb-x`, `.bfold`, `.hb-fold`, `.bp-tab` (last block of the stylesheet); `.boss-tag` background `#c8174f` (5.7:1); `.achbar` has a label.
- **Removed:** `themeBar`, `recPrevBefore`, `applyEscape`, `hasGhost`, `mobStrip`, `bagHtml`, `arrivalSounds`, `celestialBoxSVG`, `MOBS`, `MOB_PACKS`, and the `.hb-mana`, `.lootcard`, `.lad-name`, `.petcam`, `.pt-roster`/`.pt-card`/`.pt-av` CSS.
- Measured at 4x CPU (412x860): unchanged re-render Quests 45→22 ms, Hero 51→14, Loot 66→18; quest tap long task ~580→~160 ms; idle main thread with animations asleep Quests 390→250 ms/s, Hero 620→180 ms/s; offline open from cache ~0.3 s.
