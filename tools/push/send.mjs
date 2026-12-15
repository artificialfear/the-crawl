// The Crawl's push notifications, sent while the app is closed.
// Run every 15 minutes by .github/workflows/push.yml with one secret, FIREBASE_SA (a Firebase service-account key).
//
// Each device that turns notifications on stores data/users/<uid>/push/<deviceId>:
//   { sub: "<PushSubscription JSON>", tz, hour (evening reminder, local), evening: bool, party: bool, partyCode, active (ms), lastEvening ("YYYY-MM-DD"), lastParty (ms) }
// Two kinds of message:
//   - Evening reminder, once a day at the chosen hour: overdue quests, a rival who'll hit you overnight, a streak about to end.
//     Nothing is sent on a day with nothing to warn about.
//   - Party: new chat messages and feed posts aimed at you (help requests, gifts) since you last had the app open.
//   - Habit reminders: a habit quest with a reminder time (task.habit.at, "HH:MM") that's still open today, once a day
//     each, once that time has passed (device field lastHabit: {d: "YYYY-MM-DD", ids: [...]}; off when habits === false).
//
// Reads (v3.27.0): the app keeps a small reminder summary on each push record (field rs: {dues:{date:count},
// hab:[{id,t,at,due,ch}], streak, last, rival}), so normally this job reads only the push records plus party chat/feed
// newer than each device's last ping. A record without rs (an app that hasn't updated yet) falls back to reading the
// player's save and quests. A reminder only counts as sent once it was delivered; 403/404/410 drop the device.
// The VAPID key pair (which signs the pushes) is derived from the service-account key, so there's no second secret;
// its public half is published to config/push for the app to subscribe with.
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

const b64u = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function deriveVapid(secret) {
  const ecdh = crypto.createECDH("prime256v1");
  for (let i = 0; ; i++) {  // the rare hash that isn't a valid P-256 key just moves on to the next counter
    const priv = crypto.createHash("sha256").update(`crawl-vapid|${i}|${secret}`).digest();
    try { ecdh.setPrivateKey(priv); return { publicKey: b64u(ecdh.getPublicKey()), privateKey: b64u(priv) }; } catch (e) { }
  }
}

export function localNow(tz, now = new Date()) {
  let parts;
  try { parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz || "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now); }
  catch (e) { return localNow("UTC", now); }
  const g = t => parts.find(p => p.type === t).value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, hour: +g("hour") % 24, minute: +g("minute") || 0 };
}

// The crawl's day ends at 3 a.m., not midnight (must match DAY_END_H in src/app/js/03-core.js): "today" is the crawl day,
// and clock times are compared on the crawl day's clock, so 1 a.m. comes after 11 p.m.
export const DAY_END_H = 3;
export const crawlDate = (tz, now = new Date()) => localNow(tz, new Date(now.getTime() - DAY_END_H * 3600e3)).date;
const dayMin = m => (m - DAY_END_H * 60 + 1440) % 1440;

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// What tonight's reminder says, or null when there's nothing worth a buzz.
export function eveningMessage(player, tasks, today) {
  const open = (tasks || []).filter(t => t && !t.done && t.title && !t.habit); // habits never go overdue; they have their own reminder
  return eveningText({ rival: player && player.rival && player.rival.n, overdue: open.filter(t => t.due && t.due < today).length,
    dueToday: open.filter(t => t.due === today).length, streak: player && player.streak || 0, last: player && player.lastDoneDate }, today);
}
// The same, from the app's reminder summary (rs) instead of the whole save.
export function eveningFromSummary(rs, today) {
  const dues = (rs && rs.dues) || {};
  let overdue = 0; for (const [d, n] of Object.entries(dues)) if (d < today) overdue += +n || 0;
  return eveningText({ rival: rs && rs.rival, overdue, dueToday: +dues[today] || 0, streak: rs && rs.streak || 0, last: rs && rs.last }, today);
}
// The app's habit summary as the task shape habitMessages expects.
export const summaryHabits = rs => ((rs && rs.hab) || []).map(h => ({ id: h.id, title: h.t, habit: { at: h.at }, rec: 1, due: h.due, chain: h.ch || 0 }));
function eveningText({ rival, overdue, dueToday, streak, last }, today) {
  const bits = [];
  if (rival) bits.push(`${rival} hits you overnight`);
  if (overdue) bits.push(`${plural(overdue, "overdue quest")} will hit you in the morning`);
  if (dueToday) bits.push(`${plural(dueToday, "quest")} due today`);
  if (streak >= 2 && last && last < today) bits.push(`your ${streak}-day streak ends at ${DAY_END_H} in the morning`);
  if (!bits.length) return null;
  const first = bits[0][0].toUpperCase() + bits[0].slice(1);
  return { title: "The Crawl", body: [first].concat(bits.slice(1)).join(" · ") + ". One quest fights back.", open: "quests", tag: "crawl-evening" };
}

// Habit reminders due now: open habits with a reminder time that has passed today, not yet reminded today.
// A habit is "open today" when its next turn is today or earlier (the app rolls missed turns forward when it's opened).
export function habitMessages(tasks, date, hour, minute, sent) {
  const done = sent && sent.d === date ? sent.ids || [] : [];
  const now = dayMin(hour * 60 + minute), out = [];
  for (const t of tasks || []) {
    if (!t || t.done || !t.habit || !t.rec || !t.habit.at || !t.due || t.due > date) continue;
    const [h, m] = String(t.habit.at).split(":").map(Number);
    if (isNaN(h) || dayMin(h * 60 + (m || 0)) > now || done.includes(t.id)) continue;
    const n = (t.chain || 0) + 1;
    out.push({ id: t.id, msg: { title: `Habit: ${String(t.title).slice(0, 60)}`, body: n > 1 ? `Make it ${n} in a row. Your habit creature is waiting.` : "Your habit egg is waiting for today's check-in.", open: "quests", tag: `crawl-habit-${t.id}` } });
  }
  return out;
}

// A crewmate newly hunted by a rival crawler (one ping per rival), so you can jump in and help.
export function huntedMessage(cards, uid, seen) {
  const fresh = Object.entries(cards || {}).filter(([id, c]) => id !== uid && c && c.rvl && c.rvl.id && !(seen || []).includes(c.rvl.id));
  if (!fresh.length) return null;
  const [, c] = fresh[0];
  return { msg: { title: `${c.name || "A crewmate"} needs backup`, body: `${c.rvl.n || "A rival crawler"} is hunting ${c.name || "them"}. Help from the Party tab before they're knocked out.`, open: "party", tag: "crawl-hunt" },
    ids: fresh.map(([, x]) => x.rvl.id) };
}

// New party chat and feed posts aimed at this crawler since `since`, as one notification.
export function partyMessage(chat, feed, uid, since, partyName) {
  const msgs = (chat || []).filter(m => m.uid !== uid && (m.at || 0) > since).sort((a, b) => a.at - b.at);
  const mine = (feed || []).filter(f => f.to === uid && f.uid !== uid && (f.at || 0) > since).sort((a, b) => a.at - b.at);
  if (mine.length) {
    const f = mine[mine.length - 1];
    return { title: `${f.name || "A crewmate"} · ${partyName || "Your party"}`, body: String(f.text || "").slice(0, 160) + (mine.length > 1 ? ` (+${mine.length - 1} more)` : ""), open: "party", tag: "crawl-party" };
  }
  if (msgs.length) {
    const m = msgs[msgs.length - 1];
    return { title: `${m.name || "Crawler"} · ${partyName || "Party chat"}`, body: String(m.text || "").slice(0, 160) + (msgs.length > 1 ? ` (+${msgs.length - 1} more)` : ""), open: "chat", tag: "crawl-chat" };
  }
  return null;
}

const parseJ = d => { if (!d) return null; if (typeof d.j === "string") { try { return JSON.parse(d.j); } catch (e) { return null; } } return d; };

export async function run({ db, webpush, now = new Date(), log = console.log }) {
  const sent = [], gone = [];
  const devs = await db.collectionGroup("push").get();
  const playerCache = new Map(), partyCache = new Map();
  // Only for devices without a reminder summary (an app that hasn't updated yet): the old, read-heavy path.
  const loadPlayer = async uid => {
    if (!playerCache.has(uid)) {
      const pRef = db.doc(`data/users/${uid}/player`);
      const [p, ts] = await Promise.all([pRef.get(), pRef.collection("tasks").get()]);
      playerCache.set(uid, { player: p.exists ? parseJ(p.data()) : null, tasks: ts.docs.map(d => parseJ(d.data())).filter(Boolean) });
    }
    return playerCache.get(uid);
  };
  // The party doc and cards once per party per run; chat and feed per device, only what's newer than its last ping.
  const loadParty = async code => {
    if (!partyCache.has(code)) {
      const base = db.doc(`parties/${code}`);
      const [doc, cards] = await Promise.all([base.get(), base.collection("cards").get()]);
      partyCache.set(code, { base, name: doc.exists && doc.data().name, members: doc.exists && doc.data().members || [], cards: Object.fromEntries(cards.docs.map(d => [d.id, d.data()])) });
    }
    return partyCache.get(code);
  };
  const newer = async (base, coll, since) => (await base.collection(coll).where("at", ">", since).orderBy("at", "desc").limit(15).get()).docs.map(d => d.data());
  for (const dev of devs.docs) {
    const d = dev.data(), uid = dev.ref.parent.parent.parent.id; // data/users/<uid>/player/push/<dev>
    let sub; try { sub = JSON.parse(d.sub); } catch (e) { continue; }
    const upd = {}, out = []; // out: [message, what to record once it's delivered]
    try {
      const { hour, minute } = localNow(d.tz, now), date = crawlDate(d.tz, now), rs = d.rs && d.rs.v ? d.rs : null;
      if (d.evening !== false && dayMin(hour * 60) >= dayMin((d.hour ?? 19) * 60) && d.lastEvening !== date) {
        let m;
        if (rs) m = eveningFromSummary(rs, date);
        else { const { player, tasks } = await loadPlayer(uid); m = player && eveningMessage(player, tasks, date); }
        if (m) out.push([m, () => { upd.lastEvening = date; }]);
        else upd.lastEvening = date; // nothing to warn about today
      }
      if (d.habits !== false) {
        const tasks = rs ? summaryHabits(rs) : (await loadPlayer(uid)).tasks;
        const ids = d.lastHabit && d.lastHabit.d === date ? (d.lastHabit.ids || []).slice() : [];
        for (const h of habitMessages(tasks, date, hour, minute, d.lastHabit))
          out.push([h.msg, () => { ids.push(h.id); upd.lastHabit = { d: date, ids }; }]);
      }
      // Party pings, skipped while the app was open in the last 15 minutes (they'd see it there).
      if (d.party !== false && d.partyCode && now.getTime() - (d.active || 0) > 15 * 6e4) {
        const pt = await loadParty(d.partyCode);
        if (pt.members.includes(uid)) {
          const since = Math.max(d.lastParty || 0, d.active || 0, now.getTime() - 6 * 3600e3); // nothing older than 6 hours
          const [chat, feed] = await Promise.all([newer(pt.base, "chat", since), newer(pt.base, "feed", since)]);
          const m = partyMessage(chat, feed, uid, since, pt.name);
          if (m) out.push([m, () => { upd.lastParty = now.getTime(); }]);
          const h = huntedMessage(pt.cards, uid, d.hunts);
          if (h) out.push([h.msg, () => { upd.hunts = (d.hunts || []).concat(h.ids).slice(-30); }]);
        }
      }
      for (const [m, record] of out) {
        try { await webpush.sendNotification(sub, JSON.stringify(m), { TTL: 6 * 3600 }); sent.push([uid, m.tag]); record(); }
        catch (e) {
          // 404/410: the subscription is gone; 403: it was made with another key (say, after a key change). Either way
          // this device can't be reached any more; the app makes a fresh one when notifications are turned on again.
          if ([403, 404, 410].includes(e.statusCode)) { gone.push(dev.ref.path); await dev.ref.delete(); break; }
          log("push failed", e.statusCode || e.message); // not recorded, so it's tried again next run
        }
      }
      if (Object.keys(upd).length && !gone.includes(dev.ref.path)) await dev.ref.set(upd, { merge: true });
    } catch (e) { log("device", dev.ref.path, e.message); }
  }
  log(`devices ${devs.size}, sent ${sent.length}, removed ${gone.length}`);
  return { sent, gone };
}

async function main() {
  const sa = JSON.parse(process.env.FIREBASE_SA || "null");
  if (!sa || !sa.private_key) { console.error("FIREBASE_SA isn't set (or isn't the service-account JSON), so nothing can be sent. See HANDOFF.md → Notifications."); process.exit(1); }
  const { initializeApp, cert } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const webpush = (await import("web-push")).default;
  initializeApp({ credential: cert(sa) });
  const db = getFirestore();
  const keys = deriveVapid(sa.private_key);
  webpush.setVapidDetails("https://artificialfear.github.io/the-crawl/", keys.publicKey, keys.privateKey);
  const cfg = await db.doc("config/push").get();
  if (!cfg.exists || cfg.data().vapid !== keys.publicKey) await db.doc("config/push").set({ vapid: keys.publicKey, at: Date.now() });
  await run({ db, webpush });
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch(e => { console.error(e); process.exit(1); });
