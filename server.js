/* Battle of the Bands: server produksi satu file.
   - Website (/) & panel admin (/admin), file statis publik saja
   - Database SQLite (data/botb.db) memakai modul bawaan Node (node:sqlite), tanpa npm install
   - Login admin (cookie sesi), harga & kursi divalidasi di server
   - Xendit Invoice + webhook; simulasi pembayaran untuk mode test/demo
   Jalankan: node server.js   (Node.js 22.13+ / 24+) */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const net = require("net");
const tls = require("tls");
const QR = require("./shared/qr.js");
const { DatabaseSync } = require("node:sqlite");

const ROOT = __dirname;

/* ================= konfigurasi (.env) ================= */
(function loadEnv() {
  const f = path.join(ROOT, ".env");
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    if (line.trim().startsWith("#")) continue;
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
})();
const env = (k, d) => (process.env[k] === undefined || process.env[k] === "" ? d : process.env[k]);
const KEY = env("XENDIT_SECRET_KEY", "");
const CALLBACK_TOKEN = env("XENDIT_CALLBACK_TOKEN", "");
const PORT = +env("PORT", 8080);
const HOST = env("HOST", "127.0.0.1");
const PUBLIC_URL = env("PUBLIC_URL", "").replace(/\/+$/, "");
const MODE = KEY.startsWith("xnd_production_") ? "live" : "test";
const ALLOW_SIM = env("ALLOW_SIMULATION", MODE === "live" ? "false" : "true") === "true";
const DEMO_SEATS = env("DEMO_SEATS", "true") === "true";
const SEED_DEMO = env("SEED_DEMO_ORDERS", "true") === "true";
const HOLD_MIN = Math.max(5, +env("ORDER_HOLD_MINUTES", 60));
const ADMIN_USER = env("ADMIN_USERNAME", "admin");
const ADMIN_PASS = env("ADMIN_PASSWORD", "");
const DATA_DIR = path.join(ROOT, env("DATA_DIR", "data"));
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const XENDIT = "https://api.xendit.co";
const OUTBOX_DIR = path.join(DATA_DIR, "outbox");
const SMTP = { host: env("SMTP_HOST", ""), port: +env("SMTP_PORT", 465), user: env("SMTP_USER", ""), pass: env("SMTP_PASS", ""), from: env("MAIL_FROM", "") };
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(OUTBOX_DIR, { recursive: true });

/* ================= database ================= */
const db = new DatabaseSync(path.join(DATA_DIR, "botb.db"));
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, tier_key TEXT NOT NULL, tier_name TEXT NOT NULL,
  qty INTEGER NOT NULL, price INTEGER NOT NULL, seats TEXT NOT NULL DEFAULT '[]', attendees TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL, order_date TEXT NOT NULL, created_at INTEGER NOT NULL, pay TEXT NOT NULL DEFAULT '{}');
CREATE INDEX IF NOT EXISTS orders_status ON orders(status);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, username TEXT NOT NULL, expires INTEGER NOT NULL);
`);
for (const col of ["supporter TEXT NOT NULL DEFAULT ''", "nik TEXT NOT NULL DEFAULT ''", "phone TEXT NOT NULL DEFAULT ''", "access_key TEXT NOT NULL DEFAULT ''", "redeemed TEXT NOT NULL DEFAULT '[]'", "mail TEXT NOT NULL DEFAULT '{}'"])
  try { db.exec("ALTER TABLE orders ADD COLUMN " + col); } catch { /* kolom sudah ada */ }
const CONFIG_KEYS = ["site", "event", "tiers", "events", "tnc", "layout", "venues"];
const getKV = k => { const r = db.prepare("SELECT value FROM kv WHERE key=?").get(k); return r ? JSON.parse(r.value) : null; };
const setKV = (k, v) => db.prepare("INSERT INTO kv(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(k, JSON.stringify(v));
const SEED = JSON.parse(fs.readFileSync(path.join(ROOT, "seed.json"), "utf8"));
/* denah bawaan: Balai Sarbini dari gambar arsitek (shared/venue-sarbini.json) */
if (!SEED.venues) {
  const vs = JSON.parse(fs.readFileSync(path.join(ROOT, "shared", "venue-sarbini.json"), "utf8"));
  SEED.venues = [{ id: "balai-sarbini", name: vs.name, city: "Jakarta", locked: true, ...vs, sectors: vs.sectors.map(x => ({ ...x, shape: "fixed" })) }];
}
SEED.event = { ...SEED.event, venueId: SEED.event.venueId || SEED.venues[0].id };
const jktDate = (ts = Date.now()) => new Date(ts + 7 * 3600e3).toISOString().slice(0, 10);

function seed(withOrders) {
  for (const k of CONFIG_KEYS) setKV(k, SEED[k]);
  db.exec("DELETE FROM orders");
  if (withOrders) for (const o of SEED.orders) {
    const ts = Date.now() - o.daysAgo * 864e5;
    insertOrder({ ...o, d: jktDate(ts), pay: { inv: "seed-" + o.id, status: { lunas: "PAID", batal: "CANCELLED" }[o.s] || "PENDING", created: ts, exp: o.s === "menunggu" ? Date.now() + 864e5 : ts + 864e5, ...(o.s === "lunas" ? { method: "Virtual Account", channel: "BCA", paidAt: ts } : {}) }, mail: { queued: ts, seed: true } }, ts);
  }
}
function insertOrder(o, ts) {
  if (!o.key) o.key = crypto.randomBytes(12).toString("hex");
  if (!o.mail) o.mail = {};
  db.prepare("INSERT INTO orders(id,name,email,tier_key,tier_name,qty,price,seats,attendees,status,order_date,created_at,pay,supporter,nik,phone,access_key,redeemed,mail) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(o.id, o.n, o.e, o.k, o.t, o.q, o.p, JSON.stringify(o.seats || []), JSON.stringify(o.att || []), o.s, o.d || jktDate(ts), ts || Date.now(), JSON.stringify(o.pay || {}), o.sp || "", o.nik || "", o.ph || "", o.key, JSON.stringify(o.rd || []), JSON.stringify(o.mail));
  afterSave(o);
}
if (!getKV("site")) { seed(SEED_DEMO); console.log("[db] database baru diisi data awal" + (SEED_DEMO ? " (dengan pesanan contoh)" : "")); }

const rowToOrder = r => r && ({ id: r.id, n: r.name, e: r.email, nik: r.nik, ph: r.phone, k: r.tier_key, t: r.tier_name, q: r.qty, p: r.price, d: r.order_date, s: r.status, sp: r.supporter || "", seats: JSON.parse(r.seats), att: JSON.parse(r.attendees), pay: JSON.parse(r.pay), key: r.access_key, rd: JSON.parse(r.redeemed), mail: JSON.parse(r.mail) });
const getOrder = id => rowToOrder(db.prepare("SELECT * FROM orders WHERE id=?").get(id));
const allOrders = () => db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all().map(rowToOrder);
function saveOrder(o) {
  db.prepare("UPDATE orders SET name=?,email=?,tier_key=?,tier_name=?,qty=?,price=?,seats=?,attendees=?,status=?,pay=?,redeemed=?,mail=? WHERE id=?")
    .run(o.n, o.e, o.k, o.t, o.q, o.p, JSON.stringify(o.seats || []), JSON.stringify(o.att || []), o.s, JSON.stringify(o.pay || {}), JSON.stringify(o.rd || []), JSON.stringify(o.mail || {}), o.id);
  afterSave(o);
}
/* pesanan baru lunas -> terbitkan e-ticket & kirim email (sekali) */
function afterSave(o) {
  if (o.s !== "lunas" || (o.mail && o.mail.queued)) return;
  o.mail = { ...(o.mail || {}), queued: Date.now() };
  db.prepare("UPDATE orders SET mail=? WHERE id=?").run(JSON.stringify(o.mail), o.id);
  setImmediate(() => deliverTickets(o.id).catch(e => console.error("[email]", e.message)));
}
/* pesanan menunggu yang lewat batas waktu otomatis batal (kursi & kuota dilepas) */
function sweep() {
  for (const r of db.prepare("SELECT * FROM orders WHERE status='menunggu'").all()) {
    const o = rowToOrder(r);
    if (o.pay && o.pay.exp && o.pay.exp < Date.now()) { o.s = "batal"; o.pay.status = "EXPIRED"; saveOrder(o); }
  }
}
setInterval(sweep, 60e3).unref();

/* ================= denah, kursi & kuota =================
   Denah disimpan di database (kv "venues", dibuat di Admin > Denah Venue). Konser memakai denah event.venueId.
   ID kursi "SEKTOR-BARIS-NOMOR" (mis. A-3-7). Tiap kategori tiket memiliki daftar sektor (tiers[].sectors).
   Satu kursi hanya bisa dimiliki satu pesanan aktif. */
if (!getKV("venues")) { setKV("venues", SEED.venues); console.log("[db] denah Balai Sarbini ditambahkan ke daftar denah"); }
if (!(getKV("event") || {}).venueId) setKV("event", { ...(getKV("event") || {}), venueId: getKV("venues")[0].id });
function activeVenue() {
  const ev = getKV("event") || {}, vs = getKV("venues") || [];
  return vs.find(v => v.id === ev.venueId) || vs[0] || { id: "", name: "", sectors: [] };
}
function seatIndex(v = activeVenue()) {
  const m = new Map();
  for (const sc of v.sectors || []) for (const [r, n] of sc.seats || []) m.set(`${sc.id}-${r}-${n}`, sc);
  return m;
}
const SECTOR_RE = /^[A-Z0-9]{1,4}$/;
function demoTaken(seat) { // kursi "terisi" dekoratif untuk demo (sama dengan tampilan di website)
  if (!DEMO_SEATS) return false;
  const s = "jkt" + seat; let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h = (h ^ (h >>> 15)) >>> 0;
  return h % 100 < 22;
}
function activeOrders() { sweep(); return db.prepare("SELECT * FROM orders WHERE status!='batal'").all().map(rowToOrder); }
function soldMap() { const m = {}; for (const o of activeOrders()) m[o.k] = (m[o.k] || 0) + o.q; return m; }
function bookedSet() { const b = new Set(); for (const o of activeOrders()) for (const s of o.seats || []) b.add(s); return b; }
/* database lama: kategori berbeda dari seed.json (mis. VVIP/VIP/Early Bird) -> ganti kategori & isi ulang pesanan demo */
(function migrateTiers() {
  const tiers = getKV("tiers") || [];
  if (tiers.map(t => t.key).join() === SEED.tiers.map(t => t.key).join()) return;
  setKV("tiers", SEED.tiers);
  db.exec("DELETE FROM orders");
  if (SEED_DEMO) for (const o of SEED.orders) { const ts = Date.now() - o.daysAgo * 864e5; insertOrder({ ...o, d: jktDate(ts), pay: { inv: "seed-" + o.id, status: { lunas: "PAID", batal: "CANCELLED" }[o.s] || "PENDING", created: ts, exp: o.s === "menunggu" ? Date.now() + 864e5 : ts + 864e5, ...(o.s === "lunas" ? { method: "Virtual Account", channel: "BCA", paidAt: ts } : {}) }, mail: { queued: ts, seed: true } }, ts); }
  console.log("[db] kategori diganti ke " + SEED.tiers.map(t => t.name).join(" / ") + "; pesanan demo diisi ulang");
})();
/* pilihan pendukung: nama tim dari konten situs + Umum */
const titleCase = s => String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const supporters = () => [...((getKV("site") || {}).teams || []).map(titleCase), "Umum"];

/* ================= util HTTP ================= */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
const PUBLIC = ["index.html", "checkout.html", "css/", "js/", "img/", "admin/", "shared/"];
const SECURE = PUBLIC_URL.startsWith("https://");
function send(res, code, body, headers) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };
function readBody(req, limit = 1e6) {
  return new Promise((ok, no) => {
    const ct = req.headers["content-type"] || "";
    if (!ct.includes("application/json")) return no(new HttpError(415, "Content-Type harus application/json"));
    let d = "";
    req.on("data", c => { d += c; if (d.length > limit) { no(new HttpError(413, "Data terlalu besar")); req.destroy(); } });
    req.on("end", () => { try { ok(d ? JSON.parse(d) : {}); } catch { no(new HttpError(400, "JSON tidak valid")); } });
  });
}
function serveFile(res, full, cache) {
  res.writeHead(200, { "Content-Type": TYPES[path.extname(full).toLowerCase()] || "application/octet-stream", "Cache-Control": cache || "no-cache", "X-Content-Type-Options": "nosniff" });
  fs.createReadStream(full).pipe(res);
}
function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath).replace(/^\/+/, "");
  if (rel === "admin") { res.writeHead(301, { Location: "/admin/" }); return res.end(); }
  if (rel.startsWith("uploads/")) {
    const full = path.normalize(path.join(UPLOAD_DIR, rel.slice(8)));
    if (full.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(full) && fs.statSync(full).isFile()) return serveFile(res, full, "public, max-age=31536000, immutable");
    return send(res, 404, "Tidak ditemukan", { "Content-Type": "text/plain; charset=utf-8" });
  }
  if (rel === "") rel = "index.html";
  if (rel.endsWith("/")) rel += "index.html";
  const full = path.normalize(path.join(ROOT, rel));
  const ok = full.startsWith(ROOT + path.sep) && PUBLIC.some(p => rel === p || (p.endsWith("/") && rel.startsWith(p)));
  if (!ok || !fs.existsSync(full) || !fs.statSync(full).isFile()) return send(res, 404, "Tidak ditemukan", { "Content-Type": "text/plain; charset=utf-8" });
  serveFile(res, full);
}
function cookies(req) { const o = {}; for (const p of (req.headers.cookie || "").split(";")) { const i = p.indexOf("="); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } return o; }
const baseUrl = req => PUBLIC_URL || ((req.headers["x-forwarded-proto"] || "http") + "://" + req.headers.host);
const normPhone = v => { let d = String(v || "").replace(/\D/g, ""); if (d.startsWith("62")) d = "0" + d.slice(2); return d; };
const validEmail = e => /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/.test(e || "");
const str = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const newId = () => { const px = (getKV("site") || {}).prefix || "PK"; let id; do id = px + "-" + crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase(); while (getOrder(id)); return id; };

/* ================= admin auth ================= */
const attempts = new Map();
function checkLogin(ip) {
  const a = attempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - a.t > 15 * 60e3) { a.n = 0; a.t = Date.now(); }
  attempts.set(ip, a);
  if (a.n >= 10) fail(429, "Terlalu banyak percobaan login. Coba lagi 15 menit lagi.");
  return a;
}
const sha = s => crypto.createHash("sha256").update(String(s)).digest();
function sessionUser(req) {
  const t = cookies(req).botb_sess;
  if (!t) return null;
  const r = db.prepare("SELECT username,expires FROM sessions WHERE token=?").get(sha(t).toString("hex"));
  if (!r || r.expires < Date.now()) return null;
  return r.username;
}
function requireAdmin(req) { const u = sessionUser(req); if (!u) fail(401, "Silakan login sebagai admin."); return u; }

/* ================= Xendit ================= */
async function xendit(method, p, body) {
  const r = await fetch(XENDIT + p, { method, headers: { Authorization: "Basic " + Buffer.from(KEY + ":").toString("base64"), "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) fail(r.status >= 500 ? 502 : 400, "Xendit: " + (j.message || r.status));
  return j;
}
const PM = { BANK_TRANSFER: "Virtual Account", EWALLET: "E-Wallet", QR_CODE: "QRIS", QRIS: "QRIS", CREDIT_CARD: "Kartu Kredit / Debit", RETAIL_OUTLET: "Gerai Retail", DIRECT_DEBIT: "Direct Debit", PAYLATER: "PayLater" };
function applyInvoice(o, inv) {
  o.pay = o.pay || {};
  if (inv.status === "PAID" || inv.status === "SETTLED") {
    if (o.s !== "lunas") { o.s = "lunas"; o.pay.status = "PAID"; o.pay.paidAt = inv.paid_at ? Date.parse(inv.paid_at) : Date.now(); }
    o.pay.method = PM[inv.payment_method] || inv.payment_method || o.pay.method || "Xendit";
    o.pay.channel = inv.payment_channel || inv.bank_code || o.pay.channel || "";
  } else if (inv.status === "EXPIRED" && o.s === "menunggu") { o.s = "batal"; o.pay.status = "EXPIRED"; }
  saveOrder(o);
  return o;
}

/* ================= e-ticket & email =================
   Tiap kursi = 1 e-ticket. Isi QR: "<ID>-<n>.<tanda tangan>" (HMAC), diperiksa saat penukaran gelang di venue. */
const TICKET_SECRET = getKV("ticketSecret") || (() => { const k = crypto.randomBytes(32).toString("hex"); setKV("ticketSecret", k); return k; })();
const ticketSig = code => crypto.createHmac("sha256", TICKET_SECRET).update(code).digest("base64url").replace(/[-_]/g, "").slice(0, 8).toUpperCase();
function seatLabel(id, v) {
  const p = String(id || "").split("-");
  if (p.length !== 3) return id || "";
  const sc = ((v || activeVenue()).sectors || []).find(x => x.id === p[0]);
  return (sc ? sc.name : "Sektor " + p[0]) + " · baris " + p[1] + " · no. " + p[2];
}
function tickets(o) {
  const red = new Map((o.rd || []).map(r => [r.n, r.at]));
  return Array.from({ length: o.q }, (_, i) => {
    const code = `${o.id}-${i + 1}`;
    return { n: i + 1, code, qr: code + "." + ticketSig(code), seat: (o.seats || [])[i] || "", seatLabel: seatLabel((o.seats || [])[i]), redeemedAt: red.get(i + 1) || null };
  });
}
const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rupiah = n => "Rp" + Math.round(+n || 0).toLocaleString("id-ID");
function ticketEmail(o, link) {
  const ev = getKV("event") || {}, T = tickets(o);
  const subject = `E-ticket ${ev.name || "konser"} · ${o.id}`;
  const card = t => `<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E4E7EC;border-radius:14px;margin:0 0 16px;border-collapse:separate"><tr>
<td style="padding:18px 20px;vertical-align:top;font-family:Arial,sans-serif;color:#17143F">
<div style="font-size:12px;color:#667085;letter-spacing:.5px">E-TICKET ${t.n} DARI ${o.q}</div>
<div style="font-size:18px;font-weight:bold;margin:4px 0 10px">${escH(ev.name)}</div>
<div style="font-size:14px;line-height:1.7"><b>Kategori:</b> ${escH(o.t)}<br>${t.seat ? `<b>Kursi:</b> ${escH(t.seatLabel)}<br>` : ""}<b>Nama:</b> ${escH(o.n)}<br><b>Pendukung:</b> ${escH(o.sp || "Umum")}<br><b>Kode:</b> <span style="font-family:monospace">${escH(t.code)}</span></div></td>
<td style="padding:14px;width:150px;text-align:center;vertical-align:middle">${QR.table(t.qr, 4)}<div style="font:11px monospace;color:#667085;margin-top:4px">${escH(t.code)}</div></td></tr></table>`;
  const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escH(subject)}</title></head>
<body style="margin:0;background:#F2F4F7;padding:24px 12px"><table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;font-family:Arial,sans-serif;color:#17143F">
<tr><td style="background:linear-gradient(100deg,#1C37E8,#D01A2C 55%,#0E9F96);background-color:#1C37E8;border-radius:16px 16px 0 0;padding:26px 24px;color:#fff">
<div style="font-size:13px;opacity:.85">${escH(ev.genre)}</div><div style="font-size:24px;font-weight:bold;margin-top:4px">${escH(ev.name)}</div>
<div style="font-size:14px;margin-top:10px">${escH(ev.date)} · ${escH(ev.time)}<br>${escH(ev.venue)}, ${escH(ev.city)}</div></td></tr>
<tr><td style="padding:24px">
<p style="font-size:15px;margin:0 0 6px">Halo ${escH(o.n)},</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 18px">Pembayaran pesanan <b>${escH(o.id)}</b> sebesar <b>${rupiah(o.p * o.q)}</b> sudah kami terima. Berikut e-ticket kamu.</p>
<div style="background:#FFF8E1;border:1px solid #F5D90A;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.6;margin:0 0 18px"><b>Penukaran gelang:</b> tunjukkan QR e-ticket ini di loket penukaran ${escH(ev.venue)} pada hari acara, bersama <b>KTP asli</b> atas nama pemesan (${escH(mask(o.nik, 4, 2))}). Setiap QR ditukar dengan 1 gelang dan hanya berlaku satu kali.</div>
${T.map(card).join("")}
${link ? `<p style="text-align:center;margin:20px 0 6px"><a href="${escH(link)}" style="display:inline-block;background:#D01A2C;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">Lihat e-ticket online</a></p>` : ""}
<p style="font-size:12px;color:#667085;line-height:1.6;margin:18px 0 0">Jangan bagikan QR ini ke orang lain. Email ini dikirim otomatis, mohon tidak dibalas.</p>
</td></tr></table></body></html>`;
  const text = `Halo ${o.n},\n\nPembayaran pesanan ${o.id} (${rupiah(o.p * o.q)}) sudah diterima.\n${ev.name} · ${ev.date} ${ev.time} · ${ev.venue}\n\n` +
    T.map(t => `E-ticket ${t.n}: ${t.code} · ${o.t}${t.seat ? " · " + t.seatLabel : ""}`).join("\n") +
    `\n\nTukarkan e-ticket dengan gelang di venue dengan menunjukkan QR + KTP asli.${link ? "\nLihat e-ticket: " + link : ""}\n`;
  return { subject, html, text };
}
/* kirim e-ticket: selalu disimpan di data/outbox/<ID>.html; dikirim lewat SMTP bila dikonfigurasi */
async function deliverTickets(id) {
  const o = getOrder(id);
  if (!o || o.s !== "lunas") return;
  const link = PUBLIC_URL ? `${PUBLIC_URL}/checkout.html?order=${encodeURIComponent(o.id)}&key=${o.key}` : "";
  const m = ticketEmail(o, link);
  fs.writeFileSync(path.join(OUTBOX_DIR, o.id.replace(/[^A-Za-z0-9-]/g, "") + ".html"), m.html);
  const mail = { ...o.mail, outbox: Date.now(), to: o.e };
  if (SMTP.host && SMTP.from) {
    try { await smtpSend({ to: o.e, ...m }); mail.sentAt = Date.now(); delete mail.error; console.log("[email] e-ticket terkirim", o.id, "->", o.e); }
    catch (e) { mail.error = e.message; console.error("[email] gagal", o.id, e.message); }
  } else console.log("[email] SMTP belum diatur; e-ticket", o.id, "disimpan di data/outbox");
  db.prepare("UPDATE orders SET mail=? WHERE id=?").run(JSON.stringify(mail), o.id);
  return mail;
}
/* klien SMTP minimal (port 465 = TLS langsung, 587/25 = STARTTLS), AUTH LOGIN */
function smtpSend({ to, subject, html, text }) {
  const fromAddr = (SMTP.from.match(/<([^>]+)>/) || [, SMTP.from])[1].trim();
  const b64 = s => Buffer.from(s, "utf8").toString("base64");
  const wrap = s => b64(s).replace(/.{1,76}/g, "$&\r\n");
  const bnd = "botb-" + crypto.randomBytes(8).toString("hex");
  const msg = [
    `From: ${SMTP.from}`, `To: <${to}>`, `Subject: =?UTF-8?B?${b64(subject)}?=`, `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomBytes(10).toString("hex")}@${fromAddr.split("@")[1] || "localhost"}>`, "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${bnd}"`, "", `--${bnd}`, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", wrap(text),
    `--${bnd}`, "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: base64", "", wrap(html), `--${bnd}--`, ""
  ].join("\r\n");
  return new Promise((resolve, reject) => {
    let sock, buf = "", waiting = null, done = false;
    const finish = e => { if (done) return; done = true; try { sock.end(); } catch {} e ? reject(e) : resolve(); };
    const onData = d => {
      buf += d.toString("utf8");
      const m = buf.match(/(?:^|\r\n)(\d{3}) [^\r\n]*\r\n$/);
      if (m && waiting) { const w = waiting, code = +m[1], txt = buf; buf = ""; waiting = null; w(code, txt); }
    };
    const attach = s => { s.setTimeout(20000, () => finish(new Error("SMTP timeout"))); s.on("data", onData); s.on("error", finish); };
    const cmd = (line, expect) => new Promise((ok, no) => {
      waiting = (code, txt) => (expect.includes(code) ? ok(txt) : no(new Error("SMTP " + code + ": " + txt.trim().split("\r\n").pop())));
      if (line != null) sock.write(line + "\r\n");
    });
    (async () => {
      sock = SMTP.port === 465 ? tls.connect(SMTP.port, SMTP.host, { servername: SMTP.host }) : net.connect(SMTP.port, SMTP.host);
      attach(sock);
      await cmd(null, [220]);
      const host = (PUBLIC_URL.replace(/^https?:\/\//, "").split("/")[0]) || "localhost";
      let ehlo = await cmd("EHLO " + host, [250]);
      if (SMTP.port !== 465 && /STARTTLS/i.test(ehlo)) {
        await cmd("STARTTLS", [220]);
        sock.removeListener("data", onData);
        sock = tls.connect({ socket: sock, servername: SMTP.host }); attach(sock);
        await new Promise((ok, no) => { sock.once("secureConnect", ok); sock.once("error", no); });
        await cmd("EHLO " + host, [250]);
      }
      if (SMTP.user) { await cmd("AUTH LOGIN", [334]); await cmd(b64(SMTP.user), [334]); await cmd(b64(SMTP.pass), [235]); }
      await cmd(`MAIL FROM:<${fromAddr}>`, [250]);
      await cmd(`RCPT TO:<${to}>`, [250, 251]);
      await cmd("DATA", [354]);
      await cmd(msg.replace(/\r\n\./g, "\r\n..") + "\r\n.", [250]);
      sock.write("QUIT\r\n");
      finish();
    })().catch(finish);
  });
}

/* ================= denah venue (dari Admin > Denah Venue) ================= */
function cleanVenues(v) {
  if (!Array.isArray(v) || !v.length) fail(400, "Minimal harus ada 1 denah.");
  if (v.length > 30) fail(400, "Maksimal 30 denah.");
  const ids = new Set(), num = (x, d = 0) => (Number.isFinite(+x) ? Math.round(+x * 10) / 10 : d);
  let total = 0;
  return v.map(x => {
    const id = str(x.id, 40), name = str(x.name, 60) || "Denah";
    if (!/^[a-z0-9-]{2,40}$/.test(id) || ids.has(id)) fail(400, `ID denah "${id}" tidak valid atau dobel.`);
    ids.add(id);
    const sids = new Set();
    const sectors = (Array.isArray(x.sectors) ? x.sectors : []).slice(0, 80).map(sc => {
      const sid = str(sc.id, 4).toUpperCase();
      if (!SECTOR_RE.test(sid) || sids.has(sid)) fail(400, `Kode sektor "${sid}" di denah ${name} harus 1-4 huruf/angka dan tidak boleh dobel.`);
      sids.add(sid);
      const seen = new Set();
      const seats = (Array.isArray(sc.seats) ? sc.seats : []).filter(q => Array.isArray(q) && q.length >= 4)
        .map(q => [Math.floor(+q[0]), Math.floor(+q[1]), num(q[2]), num(q[3])])
        .filter(q => q[0] >= 1 && q[0] <= 99 && q[1] >= 1 && q[1] <= 999 && !seen.has(q[0] + "-" + q[1]) && seen.add(q[0] + "-" + q[1]));
      total += seats.length;
      const o = { id: sid, name: str(sc.name, 40) || "Sektor " + sid, shape: ["grid", "arc", "fixed"].includes(sc.shape) ? sc.shape : "fixed", seats };
      if (Array.isArray(sc.label)) o.label = [num(sc.label[0]), num(sc.label[1])];
      if (sc.p && typeof sc.p === "object") o.p = Object.fromEntries(Object.entries(sc.p).slice(0, 20).map(([k, val]) => [str(k, 12), num(val)]));
      if (Array.isArray(sc.skip)) o.skip = sc.skip.slice(0, 5000).map(q => str(q, 8));
      if (sc.balcony) o.balcony = true;
      return o;
    });
    if (total > 30000) fail(400, "Total kursi semua denah terlalu banyak (maks. 30.000).");
    const o = { id, name, city: str(x.city, 40), sectors };
    for (const k of ["seatR", "floorR", "buildingR", "balconyWallR"]) if (x[k] != null) o[k] = num(x[k]);
    if (Array.isArray(x.viewBox) && x.viewBox.length === 4) o.viewBox = x.viewBox.map(n => num(n));
    if (x.stage && typeof x.stage === "object") {
      o.stage = {};
      if (x.stage.r != null) o.stage.r = num(x.stage.r);
      if (x.stage.edge != null) o.stage.edge = num(x.stage.edge);
      if (Array.isArray(x.stage.rect)) o.stage.rect = x.stage.rect.slice(0, 4).map(n => num(n));
    }
    if (Array.isArray(x.stairs)) o.stairs = x.stairs.slice(0, 40).map(q => [num(q[0]), num(q[1])]);
    if (x.source) o.source = str(x.source, 120);
    if (x.locked) o.locked = true;
    return o;
  });
}

/* ================= validasi pesanan ================= */
function buildOrder(b, { admin } = {}) {
  sweep();
  const tiers = getKV("tiers") || [];
  const t = tiers.find(x => x.key === b.k || x.key === b.tier_key);
  if (!t) fail(400, "Kategori tiket tidak ditemukan.");
  const q = Math.floor(+(b.q || b.qty));
  if (!(q >= 1 && q <= 6)) fail(400, "Jumlah tiket 1 sampai 6.");
  const name = str(b.n || b.name, 100), email = str(b.e || b.email, 254);
  if (name.length < 3) fail(400, "Nama pembeli minimal 3 huruf.");
  if (!validEmail(email)) fail(400, "Email tidak valid.");
  const nik = String(b.nik || "").replace(/\D/g, ""), ph = normPhone(b.ph || b.phone);
  if ((!admin || nik) && !/^\d{16}$/.test(nik)) fail(400, "No. KTP (NIK) harus 16 digit angka.");
  if ((!admin || ph) && !/^08\d{8,11}$/.test(ph)) fail(400, "No. HP tidak valid. Contoh: 081234567890.");
  if (!admin && t.status === "Habis") fail(409, `Tiket ${t.name} sudah habis.`);
  const sp = str(b.sp || b.supporter, 40), sps = supporters();
  if (!admin && !sps.includes(sp)) fail(400, "Pilih tim yang kamu dukung: " + sps.join(", ") + ".");
  const sold = soldMap()[t.key] || 0;
  if (sold + q > (+t.quota || 0)) fail(409, `Kuota ${t.name} tidak cukup. Sisa ${Math.max(0, (+t.quota || 0) - sold)} tiket.`);
  let seats = [];
  if (!admin || (Array.isArray(b.seats) && b.seats.length)) {
    seats = [...new Set((Array.isArray(b.seats) ? b.seats : []).map(s => str(s, 12).toUpperCase()))];
    if (seats.length !== q) fail(400, "Jumlah kursi harus sama dengan jumlah tiket.");
    const allowed = new Set(t.sectors || []), taken = bookedSet(), SEATS = seatIndex();
    for (const s of seats) {
      if (!SEATS.has(s) || !allowed.has(SEATS.get(s).id)) fail(400, `Kursi ${s} tidak termasuk kategori ${t.name}.`);
      if (taken.has(s) || demoTaken(s)) fail(409, `Kursi ${s} sudah dipesan orang lain. Pilih kursi lain.`);
    }
  }
  const att = (Array.isArray(b.att || b.attendees) ? (b.att || b.attendees) : []).slice(0, q).map(a => str(a, 100)).filter(a => a.length >= 3);
  const now = Date.now();
  return { id: newId(), n: name, e: email, nik, ph, k: t.key, t: t.name, q, p: Math.round(+t.p), sp: sps.includes(sp) ? sp : "Umum", seats, att, s: "menunggu", d: jktDate(now),
    pay: { inv: "ord-" + now.toString(36), status: "PENDING", created: now, exp: now + HOLD_MIN * 60e3 } };
}
/* data pesanan untuk pembeli: tanpa kunci akses, NIK & HP disamarkan, e-ticket hanya jika lunas */
const mask = (v, a, b) => { v = String(v || ""); return v.length > a + b ? v.slice(0, a) + "*".repeat(v.length - a - b) + v.slice(-b) : v; };
function publicOrder(o) {
  if (!o) return o;
  const { key, mail, rd, ...rest } = o;
  const v = activeVenue();
  return { ...rest, seatLabels: (o.seats || []).map(x => seatLabel(x, v)), nik: mask(o.nik, 4, 2), ph: mask(o.ph, 4, 3), pay: { ...o.pay }, mailSent: !!(mail && (mail.sentAt || mail.outbox)), tickets: o.s === "lunas" ? tickets(o) : [] };
}
function orderKeyOk(o, url) {
  const k = Buffer.from(String(url.searchParams.get("key") || "")), want = Buffer.from(o.key || "");
  return want.length > 0 && k.length === want.length && crypto.timingSafeEqual(k, want);
}

/* ================= API ================= */
async function api(req, res, url) {
  const p = url.pathname, M = req.method;
  let m;

  /* ---- publik ---- */
  if (p === "/api/config" && M === "GET") return send(res, 200, { xendit: !!KEY, mode: MODE, simulation: ALLOW_SIM, holdMinutes: HOLD_MIN });
  if (p === "/api/public" && M === "GET") {
    const d = {}; for (const k of CONFIG_KEYS) if (k !== "venues") d[k] = getKV(k);
    d.venue = activeVenue(); d.sold = soldMap(); d.booked = [...bookedSet()]; d.demoSeats = DEMO_SEATS;
    return send(res, 200, d);
  }
  if (p === "/api/orders" && M === "POST") {
    const o = buildOrder(await readBody(req));
    insertOrder(o, o.pay.created);
    console.log("[order] baru", o.id, o.t, "x" + o.q, o.seats.join(" "), o.sp);
    return send(res, 201, { ...publicOrder(o), key: o.key });
  }
  if ((m = p.match(/^\/api\/orders\/([A-Za-z0-9-]{3,40})(\/[a-z]+)?$/))) {
    sweep();
    const o = getOrder(m[1]);
    if (!o || !orderKeyOk(o, url)) fail(404, "Pesanan tidak ditemukan atau tautan tidak valid.");
    const action = m[2] || "";
    if (action === "" && M === "GET") return send(res, 200, publicOrder(o));
    if (action === "/pay" && M === "POST") {
      if (!KEY) fail(503, "Xendit belum dikonfigurasi.");
      if (o.s !== "menunggu") fail(409, "Pesanan ini tidak menunggu pembayaran.");
      if (o.pay.xid && o.pay.url && Date.parse(o.pay.xexp) > Date.now()) return send(res, 200, { order: publicOrder(o), invoice_url: o.pay.url });
      const back = baseUrl(req) + "/checkout.html?order=" + encodeURIComponent(o.id) + "&key=" + o.key;
      const ev = getKV("event") || {};
      const secs = Math.max(300, Math.floor((o.pay.exp - Date.now()) / 1000));
      const inv = await xendit("POST", "/v2/invoices", {
        external_id: o.id, amount: o.p * o.q, currency: "IDR", payer_email: o.e, invoice_duration: secs,
        description: `${ev.name || "Tiket"} · ${o.t} × ${o.q}${o.seats.length ? " (kursi " + o.seats.join(", ") + ")" : ""}`.slice(0, 250),
        customer: { given_names: o.n, email: o.e },
        items: [{ name: `${ev.name || "Tiket"} - ${o.t}`.slice(0, 100), quantity: o.q, price: o.p }],
        success_redirect_url: back + "&status=success", failure_redirect_url: back + "&status=failed"
      });
      Object.assign(o.pay, { xid: inv.id, url: inv.invoice_url, xexp: inv.expiry_date, inv: inv.id, gateway: "xendit-" + MODE });
      saveOrder(o);
      console.log("[xendit] invoice", inv.id, o.id);
      return send(res, 200, { order: publicOrder(o), invoice_url: inv.invoice_url });
    }
    if (action === "/check" && M === "POST") {
      if (KEY && o.pay.xid && o.s === "menunggu") applyInvoice(o, await xendit("GET", "/v2/invoices/" + o.pay.xid));
      return send(res, 200, publicOrder(getOrder(o.id)));
    }
    if (action === "/cancel" && M === "POST") {
      if (o.s === "menunggu") {
        o.s = "batal"; o.pay.status = "CANCELLED"; saveOrder(o);
        if (KEY && o.pay.xid) xendit("POST", `/invoices/${o.pay.xid}/expire!`).catch(() => {});
      }
      return send(res, 200, publicOrder(o));
    }
    if (action === "/simulate" && M === "POST") {
      const b = await readBody(req);
      if (o.s !== "menunggu") return send(res, 200, publicOrder(o));
      const r = b.result;
      if (r === "EXPIRED" && o.pay.exp <= Date.now() + 5e3) { o.s = "batal"; o.pay.status = "EXPIRED"; saveOrder(o); return send(res, 200, publicOrder(o)); }
      if (!ALLOW_SIM) fail(403, "Simulasi pembayaran dinonaktifkan di server ini.");
      if (r === "PAID") { o.s = "lunas"; Object.assign(o.pay, { status: "PAID", paidAt: Date.now(), method: str(b.method, 40) || "Simulasi", channel: str(b.channel, 40), va: str(b.va, 30) || undefined, gateway: "simulasi" }); }
      else if (r === "EXPIRED") { o.s = "batal"; o.pay.status = "EXPIRED"; }
      else fail(400, "Hasil simulasi tidak dikenal.");
      saveOrder(o);
      console.log("[simulasi]", o.id, r);
      return send(res, 200, publicOrder(o));
    }
    fail(405, "Aksi tidak didukung.");
  }
  if (p === "/api/xendit/webhook" && M === "POST") {
    if (!CALLBACK_TOKEN) fail(503, "XENDIT_CALLBACK_TOKEN belum diisi.");
    const tok = Buffer.from(String(req.headers["x-callback-token"] || ""));
    const want = Buffer.from(CALLBACK_TOKEN);
    if (tok.length !== want.length || !crypto.timingSafeEqual(tok, want)) fail(401, "Token webhook tidak valid.");
    const b = await readBody(req);
    const o = b.external_id && getOrder(b.external_id);
    if (o && (!o.pay.xid || o.pay.xid === b.id)) { applyInvoice(o, b); console.log("[webhook]", o.id, b.status); }
    return send(res, 200, { received: true });
  }

  /* ---- admin ---- */
  if (p === "/api/admin/login" && M === "POST") {
    const ip = req.socket.remoteAddress, a = checkLogin(ip);
    const b = await readBody(req);
    if (!ADMIN_PASS) fail(503, "ADMIN_PASSWORD belum diisi di .env.");
    const ok = crypto.timingSafeEqual(sha(b.username), sha(ADMIN_USER)) & crypto.timingSafeEqual(sha(b.password), sha(ADMIN_PASS));
    if (!ok) { a.n++; fail(401, "Username atau password salah."); }
    attempts.delete(ip);
    const t = crypto.randomBytes(32).toString("hex"), days = 7;
    db.prepare("DELETE FROM sessions WHERE expires<?").run(Date.now());
    db.prepare("INSERT INTO sessions(token,username,expires) VALUES(?,?,?)").run(sha(t).toString("hex"), ADMIN_USER, Date.now() + days * 864e5);
    return send(res, 200, { username: ADMIN_USER }, { "Set-Cookie": `botb_sess=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86400}${SECURE ? "; Secure" : ""}` });
  }
  if (p === "/api/admin/logout" && M === "POST") {
    const t = cookies(req).botb_sess; if (t) db.prepare("DELETE FROM sessions WHERE token=?").run(sha(t).toString("hex"));
    return send(res, 200, { ok: true }, { "Set-Cookie": "botb_sess=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" });
  }
  if (p === "/api/admin/me" && M === "GET") { const u = requireAdmin(req); return send(res, 200, { username: u }); }

  if (p.startsWith("/api/admin/")) {
    requireAdmin(req);
    if (p === "/api/admin/data" && M === "GET") {
      sweep();
      const d = {}; for (const k of CONFIG_KEYS) d[k] = getKV(k);
      d.orders = allOrders();
      return send(res, 200, d);
    }
    if ((m = p.match(/^\/api\/admin\/config\/([a-z]+)$/)) && M === "PUT") {
      const k = m[1]; if (!CONFIG_KEYS.includes(k)) fail(404, "Konfigurasi tidak dikenal.");
      let v = (await readBody(req, 12e6)).value;
      if (["tiers", "events"].includes(k) && !Array.isArray(v)) fail(400, k + " harus berupa daftar.");
      if (["site", "event", "tnc", "layout"].includes(k) && (typeof v !== "object" || !v || Array.isArray(v))) fail(400, k + " harus berupa objek.");
      if (k === "tiers") {
        const old = getKV("tiers") || [];
        v = old.map(o => { const n = v.find(x => x.key === o.key) || o; return { key: o.key, name: str(n.name, 40) || o.name, desc: str(n.desc, 200), p: Math.max(0, Math.round(+n.p || 0)), col: /^#[0-9a-f]{6}$/i.test(n.col) ? n.col : o.col, status: ["Tersedia", "Tersisa sedikit", "Habis"].includes(n.status) ? n.status : o.status, quota: Math.max(0, Math.floor(+n.quota || 0)), sectors: Array.isArray(n.sectors) ? [...new Set(n.sectors.map(x => String(x)).filter(x => SECTOR_RE.test(x)))] : (o.sectors || []) }; });
        for (const t of v) db.prepare("UPDATE orders SET tier_name=? WHERE tier_key=?").run(t.name, t.key);
      }
      if (k === "venues") { v = cleanVenues(v); const ev = getKV("event") || {}; if (ev.venueId && !v.some(x => x.id === ev.venueId)) fail(400, "Denah yang sedang dipakai konser tidak boleh dihapus."); }
      if (k === "event" && v.venueId && !(getKV("venues") || []).some(x => x.id === v.venueId)) fail(400, "Denah yang dipilih tidak ditemukan.");
      if (k === "layout" && v.hero && typeof v.hero.img === "string" && v.hero.img.startsWith("data:image/")) {
        const mm = v.hero.img.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/);
        if (!mm) fail(400, "Format gambar tidak didukung (pakai JPG, PNG, atau WEBP).");
        const buf = Buffer.from(mm[2], "base64"), ext = mm[1] === "jpeg" ? "jpg" : mm[1];
        const name = "hero-" + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 12) + "." + ext;
        fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
        v.hero.img = "/uploads/" + name;
      }
      setKV(k, v);
      return send(res, 200, { ok: true, value: v });
    }
    if (p === "/api/admin/orders" && M === "POST") {
      const b = await readBody(req);
      const o = buildOrder(b, { admin: true });
      if (b.id && /^[A-Z0-9]{1,6}-[A-Z0-9]{4,10}$/.test(b.id) && !getOrder(b.id)) o.id = b.id;
      if (b.s === "lunas") { o.s = "lunas"; Object.assign(o.pay, { status: "PAID", paidAt: Date.now(), method: "Manual", channel: "Dikonfirmasi admin" }); }
      o.pay.exp = Date.now() + 864e5;
      insertOrder(o, Date.now());
      return send(res, 201, o);
    }
    if (p === "/api/admin/orders" && M === "DELETE") { db.exec("DELETE FROM orders"); return send(res, 200, { ok: true }); }
    if ((m = p.match(/^\/api\/admin\/orders\/([A-Za-z0-9-]{3,40})$/))) {
      const o = getOrder(m[1]); if (!o) fail(404, "Pesanan tidak ditemukan.");
      if (M === "DELETE") { db.prepare("DELETE FROM orders WHERE id=?").run(o.id); return send(res, 200, { ok: true }); }
      if (M === "PATCH") {
        const b = await readBody(req);
        if (!["lunas", "menunggu", "batal"].includes(b.s)) fail(400, "Status tidak valid.");
        if (b.s !== o.s) {
          if (o.s === "batal" && b.s !== "batal") { // aktifkan lagi: pastikan kursi & kuota masih tersedia
            const t = (getKV("tiers") || []).find(x => x.key === o.k), sold = soldMap()[o.k] || 0, taken = bookedSet();
            if (t && sold + o.q > (+t.quota || 0)) fail(409, "Kuota kategori ini sudah penuh.");
            if ((o.seats || []).some(s => taken.has(s))) fail(409, "Sebagian kursi pesanan ini sudah dipakai pesanan lain.");
          }
          o.s = b.s;
          o.pay.status = { lunas: "PAID", batal: "CANCELLED", menunggu: "PENDING" }[b.s];
          if (b.s === "lunas" && !o.pay.paidAt) Object.assign(o.pay, { paidAt: Date.now(), method: o.pay.method || "Manual", channel: o.pay.channel || "Dikonfirmasi admin" });
          if (b.s === "menunggu" && o.pay.exp < Date.now()) o.pay.exp = Date.now() + 864e5;
          saveOrder(o);
        }
        return send(res, 200, o);
      }
    }
    if ((m = p.match(/^\/api\/admin\/orders\/([A-Za-z0-9-]{3,40})\/email$/)) && M === "POST") {
      const o = getOrder(m[1]); if (!o) fail(404, "Pesanan tidak ditemukan.");
      if (o.s !== "lunas") fail(409, "E-ticket hanya untuk pesanan lunas.");
      return send(res, 200, { mail: await deliverTickets(o.id) });
    }
    if ((m = p.match(/^\/api\/admin\/outbox\/([A-Za-z0-9-]{3,40})$/)) && M === "GET") {
      const f = path.join(OUTBOX_DIR, m[1] + ".html");
      if (!fs.existsSync(f)) fail(404, "Email untuk pesanan ini belum dibuat.");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:" });
      return res.end(fs.readFileSync(f));
    }
    /* penukaran gelang: pindai/ketik kode e-ticket */
    if (p === "/api/admin/redeem" && M === "POST") {
      const b = await readBody(req);
      const raw = str(b.code, 80).toUpperCase().replace(/\s+/g, "");
      const mm = raw.match(/^([A-Z0-9]{1,6}-[A-Z0-9]{3,10})-(\d{1,2})(?:\.([A-Z0-9]{8}))?$/);
      if (!mm) fail(400, "Format kode tidak dikenali. Contoh: PK-1A2B3C-1");
      const o = getOrder(mm[1]); if (!o) fail(404, "Pesanan " + mm[1] + " tidak ditemukan.");
      const n = +mm[2], tk = tickets(o).find(t => t.n === n);
      if (!tk) fail(404, "Tiket nomor " + n + " tidak ada di pesanan " + o.id + ".");
      if (mm[3] && mm[3] !== ticketSig(tk.code)) fail(400, "QR tidak valid (tanda tangan tidak cocok). Kemungkinan tiket palsu.");
      if (o.s !== "lunas") fail(409, "Pesanan " + o.id + " belum lunas / dibatalkan. Gelang tidak boleh diberikan.");
      let status = tk.redeemedAt ? "sudah" : "siap";
      if (b.confirm && !tk.redeemedAt) {
        o.rd = [...(o.rd || []), { n, at: Date.now() }]; saveOrder(o); status = "ditukar";
        console.log("[gelang]", tk.code, "ditukar");
      }
      const now = tickets(o).find(t => t.n === n);
      return send(res, 200, { status, verified: !!mm[3], ticket: now, order: { id: o.id, n: o.n, nik: mask(o.nik, 4, 4), t: o.t, q: o.q, sp: o.sp, redeemed: (o.rd || []).length } });
    }
    if (p === "/api/admin/reset" && M === "POST") { const b = await readBody(req); seed(b.withOrders !== false && SEED_DEMO); return send(res, 200, { ok: true }); }
    if (p === "/api/admin/import" && M === "POST") {
      const d = (await readBody(req, 20e6)).data;
      if (!d || !Array.isArray(d.orders) || !Array.isArray(d.tiers) || !d.tnc) fail(400, "File cadangan tidak valid.");
      db.exec("BEGIN");
      try {
        for (const k of CONFIG_KEYS) if (d[k] != null) setKV(k, k === "venues" ? cleanVenues(d[k]) : d[k]);
        db.exec("DELETE FROM orders");
        for (const o of d.orders) insertOrder({ ...o, n: str(o.n, 100), e: str(o.e, 254), t: str(o.t, 40), q: +o.q | 0, p: +o.p | 0, s: ["lunas", "menunggu", "batal"].includes(o.s) ? o.s : "batal", sp: str(o.sp, 40), nik: str(o.nik, 16), ph: str(o.ph, 15), rd: Array.isArray(o.rd) ? o.rd : [], mail: o.mail || { queued: Date.now(), imported: true }, pay: o.pay || {} }, (o.pay && o.pay.created) || Date.now());
        db.exec("COMMIT");
      } catch (e) { db.exec("ROLLBACK"); fail(400, "Gagal memulihkan: " + e.message); }
      return send(res, 200, { ok: true });
    }
    fail(404, "Endpoint admin tidak ditemukan.");
  }
  fail(404, "Endpoint tidak ditemukan.");
}

/* ================= server ================= */
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed", { "Content-Type": "text/plain" });
    serveStatic(req, res, url.pathname);
  } catch (e) {
    if (!(e instanceof HttpError)) console.error("[error]", e);
    if (!res.headersSent) send(res, e.status || 500, { message: e instanceof HttpError ? e.message : "Terjadi kesalahan di server." });
  }
}).listen(PORT, HOST, () => {
  console.log(`Battle of the Bands berjalan di http://${HOST === "0.0.0.0" ? "127.0.0.1" : HOST}:${PORT}  (admin: /admin)`);
  console.log(`Database: ${path.join(DATA_DIR, "botb.db")}`);
  console.log(KEY ? `Xendit: aktif (mode ${MODE})` : "Xendit: tidak aktif (isi XENDIT_SECRET_KEY di .env)");
  console.log(`Simulasi pembayaran: ${ALLOW_SIM ? "diizinkan" : "dinonaktifkan"}`);
  if (!ADMIN_PASS) console.warn("PERINGATAN: ADMIN_PASSWORD belum diisi di .env - login admin tidak bisa dipakai.");
});
