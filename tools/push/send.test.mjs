// Tests for send.mjs against a fake Firestore that counts reads. Run: node tools/push/send.test.mjs
// Prints "push tests: N passed, M failed" and exits 1 on any failure (tests/smoke.py runs it).
import { run, eveningFromSummary, summaryHabits, habitMessages } from "./send.mjs";

let passed = 0, failed = 0;
const check = (name, ok, extra = "") => { if (ok) passed++; else { failed++; console.log("  FAIL", name, extra); } };

function fakeDb(docs) {
  const reads = { n: 0 }, writes = [], deleted = [];
  const snap = (path, data) => ({ id: path.split("/").pop(), exists: data !== undefined, data: () => data, ref: ref(path) });
  function ref(path) {
    return {
      path, id: path.split("/").pop(),
      parent: { parent: { parent: { id: path.split("/")[2] } } },
      get: async () => { reads.n++; return snap(path, docs[path]); },
      set: async (v, o) => { writes.push([path, v]); docs[path] = Object.assign({}, o && o.merge ? docs[path] : {}, v); },
      delete: async () => { deleted.push(path); delete docs[path]; },
      collection: c => coll(`${path}/${c}`),
    };
  }
  function coll(path, filt = [], lim = 0) {
    const rows = () => Object.keys(docs).filter(k => k.startsWith(path + "/") && !k.slice(path.length + 1).includes("/"))
      .map(k => [k, docs[k]]).filter(([, v]) => filt.every(f => f(v)));
    return {
      where: (f, op, v) => coll(path, filt.concat(x => op === ">" ? (x[f] || 0) > v : true), lim),
      orderBy: () => coll(path, filt, lim), limit: n => coll(path, filt, n),
      get: async () => { const r = rows().slice(0, lim || undefined); reads.n += Math.max(1, r.length); return { docs: r.map(([k, v]) => snap(k, v)), size: r.length }; },
    };
  }
  return {
    reads, writes, deleted,
    doc: ref, collection: coll,
    collectionGroup: name => ({ get: async () => { const r = Object.keys(docs).filter(k => k.split("/").slice(-2, -1)[0] === name); reads.n += r.length; return { docs: r.map(k => snap(k, docs[k])), size: r.length }; } }),
  };
}
const sub = JSON.stringify({ endpoint: "https://push.example/x", keys: {} });
const NOW = new Date("2026-12-14T23:30:00Z"); // 6:30 p.m. in New York (UTC-5)

// 1. Evening reminder from the summary, without touching the save or the quest list.
{
  const docs = {
    "data/users/u1/player/push/d1": { sub, tz: "America/New_York", hour: 18, evening: true, habits: true, party: false,
      rs: { v: 1, dues: { "2026-12-12": 2, "2026-12-14": 1, "2026-12-20": 4 }, hab: [], streak: 5, last: "2026-12-13", rival: "Grub" } },
    "data/users/u1/player": { j: "{}" },
  };
  for (let i = 0; i < 300; i++) docs[`data/users/u1/player/tasks/t${i}`] = { j: JSON.stringify({ id: "t" + i, title: "Old " + i, done: true }) };
  const db = fakeDb(docs), out = [];
  const webpush = { sendNotification: async (s, body) => { out.push(JSON.parse(body)); } };
  await run({ db, webpush, now: NOW, log: () => {} });
  check("evening reminder sent from the summary", out.length === 1 && /2 overdue quests/.test(out[0].body) && /1 quest due today/.test(out[0].body) && /Grub/.test(out[0].body) && /5-day streak/.test(out[0].body), JSON.stringify(out));
  check("reads only the push record, not the 300-quest history", db.reads.n === 1, `reads=${db.reads.n}`);
  check("evening recorded as sent", docs["data/users/u1/player/push/d1"].lastEvening === "2026-12-14");
}

// 2. A failed send isn't recorded, so the next run tries again; 410 removes the device.
{
  const docs = { "data/users/u2/player/push/d2": { sub, tz: "America/New_York", hour: 18, party: false, habits: false, rs: { v: 1, dues: { "2026-12-01": 1 }, hab: [] } } };
  const db = fakeDb(docs);
  await run({ db, webpush: { sendNotification: async () => { const e = new Error("boom"); e.statusCode = 500; throw e; } }, now: NOW, log: () => {} });
  check("failed send leaves the evening reminder unrecorded", !docs["data/users/u2/player/push/d2"].lastEvening);
  await run({ db, webpush: { sendNotification: async () => { const e = new Error("gone"); e.statusCode = 403; throw e; } }, now: NOW, log: () => {} });
  check("403 removes the device", db.deleted.includes("data/users/u2/player/push/d2"));
}

// 3. Habit reminders from the summary; nothing to say means no write.
{
  const docs = { "data/users/u3/player/push/d3": { sub, tz: "America/New_York", hour: 21, party: false,
    rs: { v: 1, dues: {}, hab: [{ id: "h1", t: "Floss", at: "18:00", due: "2026-12-14", ch: 2 }, { id: "h2", t: "Read", at: "22:00", due: "2026-12-14", ch: 0 }] } } };
  const db = fakeDb(docs), out = [];
  await run({ db, webpush: { sendNotification: async (s, b) => { out.push(JSON.parse(b)); } }, now: NOW, log: () => {} });
  check("habit reminder for the one whose time has passed", out.length === 1 && /Floss/.test(out[0].title) && /3 in a row/.test(out[0].body), JSON.stringify(out));
  check("habit recorded", JSON.stringify(docs["data/users/u3/player/push/d3"].lastHabit) === JSON.stringify({ d: "2026-12-14", ids: ["h1"] }));
  const w0 = db.writes.length;
  await run({ db, webpush: { sendNotification: async (s, b) => { out.push(JSON.parse(b)); } }, now: NOW, log: () => {} });
  check("second run: no repeat and no write", out.length === 1 && db.writes.length === w0, `sent=${out.length} writes=${db.writes.length - w0}`);
}

// 4. Party pings read only newer chat, skip while the app is open, and don't rewrite lastParty when nothing was sent.
{
  const t = NOW.getTime();
  const docs = {
    "data/users/u4/player/push/d4": { sub, tz: "America/New_York", hour: 23, habits: false, partyCode: "ABCD", active: t - 3600e3, lastParty: t - 3600e3, rs: { v: 1, dues: {}, hab: [] } },
    "parties/ABCD": { name: "Crew", members: ["u4", "u5"] },
    "parties/ABCD/chat/c1": { uid: "u5", name: "Kev", text: "old", at: t - 2 * 3600e3 },
    "parties/ABCD/chat/c2": { uid: "u5", name: "Kev", text: "raid tonight?", at: t - 600e3 },
  };
  for (let i = 0; i < 40; i++) docs[`parties/ABCD/chat/o${i}`] = { uid: "u5", name: "Kev", text: "older", at: t - 5 * 3600e3 - i };
  const db = fakeDb(docs), out = [];
  const wp = { sendNotification: async (s, b) => { out.push(JSON.parse(b)); } };
  await run({ db, webpush: wp, now: NOW, log: () => {} });
  check("party ping for the newer message only", out.length === 1 && /raid tonight/.test(out[0].body), JSON.stringify(out));
  check("party reads stay small (no old chat)", db.reads.n <= 6, `reads=${db.reads.n}`);
  const w0 = db.writes.length;
  await run({ db, webpush: wp, now: new Date(t + 15 * 6e4), log: () => {} });
  check("nothing new: no ping and no write", out.length === 1 && db.writes.length === w0, `sent=${out.length} writes=${db.writes.length - w0}`);
  docs["data/users/u4/player/push/d4"].active = t + 25 * 6e4;
  docs["parties/ABCD/chat/c3"] = { uid: "u5", name: "Kev", text: "hello?", at: t + 26 * 6e4 };
  await run({ db, webpush: wp, now: new Date(t + 30 * 6e4), log: () => {} });
  check("app open in the last 15 minutes: no party ping", out.length === 1);
}

// 5. A device from an app that hasn't updated (no summary) still works the old way.
{
  const docs = { "data/users/u6/player/push/d6": { sub, tz: "America/New_York", hour: 18, party: false, habits: false },
    "data/users/u6/player": { j: JSON.stringify({ streak: 0 }) },
    "data/users/u6/player/tasks/a": { j: JSON.stringify({ id: "a", title: "Taxes", due: "2026-12-10" }) } };
  const db = fakeDb(docs), out = [];
  await run({ db, webpush: { sendNotification: async (s, b) => { out.push(JSON.parse(b)); } }, now: NOW, log: () => {} });
  check("no summary: falls back to the save", out.length === 1 && /1 overdue quest/.test(out[0].body), JSON.stringify(out));
}

// 6. Pure helpers.
check("summary helpers", eveningFromSummary({ dues: {}, streak: 0 }, "2026-12-14") === null && summaryHabits({ hab: [{ id: "x", t: "Y", at: "07:00", due: "2026-12-14" }] })[0].habit.at === "07:00"
  && habitMessages(summaryHabits({ hab: [{ id: "x", t: "Y", at: "07:00", due: "2026-12-14" }] }), "2026-12-14", 8, 0, null).length === 1);

console.log(`push tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
