// صلوات — كل البيانات تُحفظ على الجهاز فقط (localStorage)
"use strict";

const $ = id => document.getElementById(id);
const KEY = "salawat-preview"; // بيانات منفصلة عن التطبيق الأصلي
const AR = n => Number(n).toLocaleString("en-US");
const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const DAYS = ["أحد","إثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
const C = 339.3; // محيط حلقة العداد

// ---------- التخزين ----------
const fresh = () => ({
  days: {},            // "YYYY-MM-DD" -> عدد الصلوات
  rewarded: {},        // "YYYY-MM-DD" -> آخر مئة أُعطيت مكافأتها في ذلك اليوم
  treasures: 0,        // عدد الكنوز المفتوحة (بالترتيب)
  adhkar: {},          // "YYYY-MM-DD" -> { id: عدد }
  log: {},             // "YYYY-MM-DD" -> [{ n, t, src }] قيود الإضافة
  badges: [],
  set: { goal: 300, thr: 100, formula: "short", vib: true, snd: false, theme: "1", lVoice: "notif", lRep: 33, lGap: 1, lCount: true },
  goals: {},         // "YYYY-MM-DD" -> هدف اليوم الذي وضعه التطبيق
  emerg: {},         // أيام الحالة الطارئة
  read: {},          // القصص المقروءة
  act: {},           // "YYYY-MM-DD" -> { story, niyya } لتحديات اليوم
  chests: {},        // صناديق التحديات المفتوحة
  qdone: {},         // التحديات التي أُعلن إنجازها
  light: 0,          // ✦ نور من الصناديق
  months: {},        // تحديات الشهر المكتملة
  niyya: { mode: "daily", sel: ["amr", "hubb", "ashr", "dream"], ihda: "" } // daily: نية واحدة تتجدد كل يوم، multi: نوايا يختارها
});
const NATIVE = window.AndroidBridge || null;
let S;
try {
  let raw = localStorage.getItem(KEY);
  // في أندرويد: إن مُسحت ذاكرة الصفحة تُستعاد البيانات من النسخة المحفوظة في التطبيق
  if (!raw && NATIVE) { try { raw = NATIVE.getState() || null; } catch {} }
  S = Object.assign(fresh(), JSON.parse(raw || "{}")); S.set = Object.assign(fresh().set, S.set); S.niyya = Object.assign(fresh().niyya, S.niyya);
} catch { S = fresh(); }
// داخل تطبيق أندرويد: نسخة كاملة تُحفظ في التطبيق أيضًا، ويأخذ منها الويدجت والتذكير
function save() {
  if (typeof checkQuests === "function" && S.qdone) try { checkQuests(); } catch {}
  const full = JSON.stringify(S);
  localStorage.setItem(KEY, full);
  if (NATIVE) try { NATIVE.sync(JSON.stringify({ sn: typeof snNative === "function" ? snNative() : null, days: S.days, thr: S.set.thr, goal: dispGoal(), theme: S.set.theme, season: (seasonOf() || {}).short || "", emerg: Object.keys(S.emerg), full, niyya: todayNiyyat().map(x => x.ihda && S.niyya.ihda ? "إهداء إلى " + S.niyya.ihda : x.t), niyyaAll: NIYYAT.map(x => x.t), niyyaMode: S.niyya.mode })); } catch {}
}


// ---------- الأيقونات: كل رمز تعبيري في الواجهة يُستبدل بأيقونة مرسومة ----------
const EMO = {"🔥": "flame", "🤍": "heart", "🌹": "flower-2", "📜": "scroll-text", "🎁": "gift", "📱": "smartphone", "🩹": "bandage", "🎧": "headphones", "🎯": "target", "🏅": "medal", "🕯": "flame-kindling", "✨": "sparkles", "💎": "gem", "🏆": "trophy", "⭐": "star", "🌟": "star", "★": "star", "🌙": "moon", "☾": "moon", "🔔": "bell", "🔕": "bell-off", "🕌": "mosque", "🕋": "box", "📝": "notebook-pen", "💡": "lightbulb", "👑": "crown", "🗒": "list", "🤲": "hands-folded", "✅": "circle-check", "🔒": "lock", "🎙": "mic", "📖": "book-open", "📚": "library", "🌿": "leaf", "🌱": "sprout", "🕊": "bird", "🛡": "shield", "👣": "footprints", "🌴": "tree-palm", "💰": "coins", "🩺": "stethoscope", "🧾": "receipt", "🌤": "cloud-sun", "💍": "gem", "👶": "baby", "🏡": "house", "👨": "user", "👩": "user-round", "👦": "smile", "🎓": "graduation-cap", "💼": "briefcase", "✈": "plane", "🗝": "key-round", "🫶": "heart-handshake", "⏳": "hourglass", "🧭": "compass", "🕰": "clock", "🌅": "sunrise", "🌌": "orbit", "⬇": "download", "⬆": "upload", "🏠": "house", "📿": "beads", "🖼": "image", "🎬": "clapperboard", "📺": "tv", "🔊": "volume-2", "🔇": "volume-x", "🗺": "map"};
const EMO_RE = new RegExp("(" + Object.keys(EMO).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\uFE0F?", "gu");
function iconize(root) {
  const todo = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|TITLE)$/.test(p.nodeName) || (p.closest && p.closest("svg"))) return 2;
    EMO_RE.lastIndex = 0; return EMO_RE.test(n.data) ? 1 : 2; } });
  while (w.nextNode()) todo.push(w.currentNode);
  todo.forEach(n => {
    const f = document.createDocumentFragment(); let last = 0; EMO_RE.lastIndex = 0; let m;
    while ((m = EMO_RE.exec(n.data))) {
      if (m.index > last) f.appendChild(document.createTextNode(n.data.slice(last, m.index)));
      const id = EMO[m[1]], sv = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      sv.setAttribute("class", "ico i-" + id); sv.setAttribute("aria-hidden", "true");
      const u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + id); sv.appendChild(u);
      f.appendChild(sv); last = m.index + m[0].length;
    }
    if (last < n.data.length) f.appendChild(document.createTextNode(n.data.slice(last)));
    n.parentNode.replaceChild(f, n);
  });
}
new MutationObserver(ms => ms.forEach(m => {
  if (m.type === "characterData") { if (m.target.parentNode) iconize(m.target.parentNode); }
  else m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (!n.closest || !n.closest("svg")) iconize(n); } else if (n.nodeType === 3 && n.parentNode) iconize(n.parentNode); });
})).observe(document.body, { childList: true, subtree: true, characterData: true });
iconize(document.body);

// ---------- التاريخ ----------
const pad = n => String(n).padStart(2, "0");
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const countOf = k => S.days[k] || 0;

// ---------- الهدف اليومي يضعه التطبيق ----------
// متوسط آخر 7 أيام (دون أيام الطوارئ) + 10%، مقرَّبًا لأقرب 50، بين 100 و3000، ولا يقفز أكثر من 100 عن هدف الأمس
const EMERG = 33, EMERG_PER_MONTH = 3;
function goalFor(k = todayKey()) {
  if (S.emerg[k]) return EMERG;
  if (S.goals[k]) return S.goals[k];
  const d = parseKey(k), hist = [];
  for (let i = 1; i <= 7; i++) { const kk = keyOf(addDays(d, -i)), c = S.days[kk] || 0; if (c > 0 && !S.emerg[kk]) hist.push(c); }
  let g = 100;
  if (hist.length) {
    const avg = hist.reduce((a, b) => a + b, 0) / hist.length;
    g = Math.ceil((avg * 1.1) / 50) * 50;
    const prev = S.goals[keyOf(addDays(d, -1))];
    if (prev) g = Math.min(g, prev + 100);
  }
  g = Math.max(100, S.set.thr, Math.min(3000, g));
  if (k === todayKey()) S.goals[k] = g; // يثبت طوال اليوم
  return g;
}
const thrFor = k => S.emerg[k] ? Math.min(S.set.thr, EMERG) : S.set.thr;
// ---------- المواسم: الجمعة ورمضان والعشر ----------
const HIJ = (() => { try { return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" }); } catch { return null; } })();
function hijri(d) {
  if (!HIJ) return null;
  try { const p = HIJ.formatToParts(d), g = t => +(p.find(x => x.type === t) || {}).value; return { d: g("day"), m: g("month") }; } catch { return null; }
}
// الموسم الأعلى أولًا: العشر الأواخر، ثم رمضان، ثم عشر ذي الحجة، ثم الجمعة
function seasonOf(k = todayKey()) {
  const d = parseKey(k), h = hijri(d), fri = d.getDay() === 5;
  if (h && h.m === 9 && h.d >= 21) return { id: "last10", short: "العشر الأواخر", mult: 3, icon: "🌙", text: `<b>العشر الأواخر من رمضان</b> — «كان رسول الله ﷺ يجتهد في العشر الأواخر ما لا يجتهد في غيره» (مسلم 1175). هدفك اليوم مضاعف ثلاث مرات 🤍` };
  if (h && h.m === 9) return { id: "ramadan", short: "رمضان", mult: 2, icon: "🌙", text: `<b>شهر رمضان</b> — «كان رسول الله ﷺ أجودَ الناس، وكان أجودَ ما يكون في رمضان» (البخاري 6). هدفك اليوم مضاعف 🤍` };
  if (h && h.m === 12 && h.d <= 10) return { id: "dhul", short: "عشر ذي الحجة", mult: 2, icon: "🕋", text: `<b>${h.d === 9 ? "يوم عرفة" : "عشر ذي الحجة"}</b> — «ما من أيامٍ العملُ الصالح فيهن أحبُّ إلى الله من هذه الأيام» (البخاري 969). هدفك اليوم مضاعف 🤍` };
  if (fri) return { id: "friday", short: "الجمعة", mult: 2, icon: "🕌", text: `<b>يوم الجمعة</b> — «إنّ من أفضل أيامكم يوم الجمعة… فأكثِروا عليّ من الصلاة فيه، فإن صلاتكم معروضةٌ عليّ» (أبو داود 1047). هدفك اليوم مضاعف 🤍` };
  return null;
}
// هدف اليوم المعروض: هدف التطبيق مضروبًا في الموسم (والحالة الطارئة تلغي المضاعفة)
const dispGoal = (k = todayKey()) => S.emerg[k] ? EMERG : goalFor(k) * ((seasonOf(k) || {}).mult || 1);

// ---------- الألوان ----------
const themeOf = id => THEMES.find(t => t.id === id) || THEMES[0];
// حجم الخط ونوعه، على التطبيق كله
function applyFont() {
  const d = document.documentElement; d.style.setProperty("--fz", S.set.fz || 1); d.dataset.font = S.set.font || "tajawal";
}
// تُفتح الكنوز لكل مئة في أي يوم، ومنها الأيام المستعادة من نسخة احتياطية
function syncTreasures() {
  let add = 0; for (const [d, n] of Object.entries(S.days || {})) { const h = Math.floor(n / 100), g = S.rewarded[d] || 0; if (h > g) { add += h - g; S.rewarded[d] = h; } }
  if (add) { S.treasures += add; save(); } return add;
}
function applyTheme() {
  applyFont();
  const t = themeOf(S.set.theme), r = document.documentElement.style;
  ["bg", "bg2", "card", "card2", "line", "ink", "ink2", "mute", "gold", "gold2", "emerald", "emerald2", "track", "glow", "n1", "n2", "nl", "ongold", "ember"].forEach(k => r.setProperty("--" + k, t[k]));
  r.setProperty("--pattern", `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Cg fill='none' stroke='%23${t.pat}' stroke-opacity='${t.light ? ".12" : ".07"}' stroke-width='1'%3E%3Cpath d='M40 10 L48 32 L70 40 L48 48 L40 70 L32 48 L10 40 L32 32 Z'/%3E%3Crect x='25' y='25' width='30' height='30' transform='rotate(45 40 40)'/%3E%3C/g%3E%3C/svg%3E")`);
  document.documentElement.classList.toggle("light", !!t.light);
  document.querySelector('meta[name="theme-color"]').content = t.bg;
  if (NATIVE) try { NATIVE.setBars && NATIVE.setBars(t.bg, !!t.light); } catch {}
}
applyTheme();
const emergLeft = () => { const ym = todayKey().slice(0, 7); return EMERG_PER_MONTH - Object.keys(S.emerg).filter(k => k.startsWith(ym)).length; };

// ---------- الحسابات ----------
function streakInfo() {
  const t = new Date(), ok = k => countOf(k) >= thrFor(k) || !!(S.wd || {})[k];
  const todayOk = ok(keyOf(t));
  let cur = 0, d = todayOk ? t : addDays(t, -1);
  while (ok(keyOf(d))) { cur++; d = addDays(d, -1); }
  // أطول سلسلة عبر كل الأيام المسجّلة
  const keys = [...new Set([...Object.keys(S.days).filter(k => S.days[k] >= thrFor(k)), ...Object.keys(S.wd || {})])].sort();
  let longest = 0, run = 0, prev = null;
  for (const k of keys) {
    const dt = parseKey(k);
    run = prev && keyOf(addDays(prev, 1)) === k ? run + 1 : 1;
    longest = Math.max(longest, run); prev = dt;
  }
  return { cur, longest: Math.max(longest, cur), todayOk };
}
const total = () => Object.values(S.days).reduce((a, b) => a + b, 0);
const best = () => Math.max(0, ...Object.values(S.days));

// ---------- الصوت والاهتزاز ----------
let actx;
function tick(big) {
  if (S.set.vib) { if (NATIVE) try { NATIVE.vibrate(!!big); } catch {} else if (navigator.vibrate) navigator.vibrate(big ? [40, 60, 80] : 12); }
  if (!S.set.snd && !big) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [880];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.11;
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(big ? 0.18 : 0.08, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (big ? 0.6 : 0.08));
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.7);
    });
  } catch {}
}

// ---------- واجهة ----------
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2200); }
const open = id => $(id).classList.add("on");
const close = el => el.classList.remove("on");
// كل نافذة: زر ✕ في أعلاها، وتُغلق بالسحب إلى الأسفل أو بزر الرجوع في الهاتف
document.querySelectorAll(".sheet").forEach(sh => {
  sh.addEventListener("click", e => { if (e.target === sh || e.target.closest("[data-close]")) close(sh); });
  const box = sh.querySelector(".box"); if (!box) return;
  const x = document.createElement("button"); x.className = "shx"; x.setAttribute("data-close", ""); x.setAttribute("aria-label", "إغلاق"); x.textContent = "✕"; box.prepend(x);
  let y0 = null;
  box.addEventListener("touchstart", e => { y0 = box.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  box.addEventListener("touchmove", e => { if (y0 == null) return; const d = e.touches[0].clientY - y0; box.style.transform = d > 0 ? `translateY(${d}px)` : ""; }, { passive: true });
  box.addEventListener("touchend", e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; box.style.transform = ""; y0 = null; if (d > 110) close(sh); });
});

function ripple(btn, e) {
  const r = btn.getBoundingClientRect(), s = r.width * 0.7, el = document.createElement("span");
  const x = (e && e.clientX ? e.clientX : r.left + r.width / 2) - r.left - s / 2;
  const y = (e && e.clientY ? e.clientY : r.top + r.height / 2) - r.top - s / 2;
  el.className = "tap-ripple"; Object.assign(el.style, { width: s + "px", height: s + "px", left: x + "px", top: y + "px" });
  btn.appendChild(el); setTimeout(() => el.remove(), 520);
}
function sparks(id = "counter") {
  const r = $(id).getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 18; i++) {
    const s = document.createElement("span"), a = (i / 18) * Math.PI * 2, d = 120 + Math.random() * 80;
    s.className = "spark"; s.textContent = ["✦", "✧", "★", "۞"][i % 4];
    s.style.cssText = `left:${cx}px;top:${cy}px;color:${i % 2 ? "#f0d58e" : "#4fc597"};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 1200);
  }
}

// ---------- الرئيسية ----------
// الشمسة: الحلقة الخارجية زخرفة، والقوس تقدّم هدف اليوم، والحبّات الـ33 دورة المسبحة
const ARC = 2 * Math.PI * 124;
(function buildOrn() {
  const NS = "http://www.w3.org/2000/svg", o = $("orn"); let h = "";
  for (let i = 0; i < 16; i++) h += `<path class="tri" d="M150 2 l7 13 h-14z" transform="rotate(${i * 22.5} 150 150)"/>`;
  h += `<circle class="rg" cx="150" cy="150" r="140"/><circle class="rg dt" cx="150" cy="150" r="133"/>`;
  h += `<circle class="trk" cx="150" cy="150" r="124"/><circle class="arc" id="arc" cx="150" cy="150" r="124" stroke-dasharray="${ARC}" stroke-dashoffset="${ARC}" transform="rotate(-90 150 150)"/>`;
  for (let i = 0; i < 33; i++) { const a = (i / 33) * 2 * Math.PI - Math.PI / 2; h += `<circle class="bd" cx="${(150 + 104 * Math.cos(a)).toFixed(1)}" cy="${(150 + 104 * Math.sin(a)).toFixed(1)}" r="6.2"/>`; }
  o.innerHTML = h; $("dOrn").innerHTML = h.replace('id="arc"', 'id="dArc"');
})();
function renderHome() {
  try { renderSiraHome(); } catch {}
  const k = todayKey(), n = countOf(k), goal = dispGoal(k), st = streakInfo(), sea = seasonOf(k);
  const shown = countOf(dayFor());
  $("today").textContent = AR(shown);
  $("dayLbl").textContent = pickDay ? "صلاة الأمس" : "صلاة اليوم";
  $("goalLine").textContent = n >= goal ? `أتممت الهدف ${AR(goal)} ✓` : `من ${AR(goal)}`;
  $("arc").style.strokeDashoffset = ARC - ARC * Math.min(1, n / goal);
  $("medal").classList.toggle("done", n >= goal);
  const r33 = shown % 33, lit = shown && !r33 ? 33 : r33;
  document.querySelectorAll("#orn .bd").forEach((b, i) => b.classList.toggle("on", i < lit));
  $("roundTxt").textContent = `الدورة ${AR(Math.floor(shown / 33) + (r33 ? 1 : 0) || 1)} · ${AR(lit)}/33`;
  $("toNext").textContent = `${AR(100 - (shown % 100))} للكنز التالي`;
  $("tapUndo").hidden = !(session && session.src === "tap" && session.n > 0);
  $("tCount").textContent = AR(Math.min(S.treasures, TREASURES.length));
  $("wDays").textContent = AR(st.cur);
  $("streakChip").classList.toggle("ok", st.todayOk);

  const fr = $("friday"); fr.hidden = !sea; if (sea) fr.innerHTML = sea.text;
  const f = FORMULAS.find(x => x.id === S.set.formula) || FORMULAS[0];
  $("formula").innerHTML = `${f.text}<small>اضغط لتغيير الصيغة</small>`;
  $("formula").classList.toggle("long", f.text.length > 60);
  const now = new Date();
  $("dateLine").textContent = `${DAYS[now.getDay()]} ${AR(now.getDate())} ${MONTHS[now.getMonth()]}${st.cur ? "" : ""}`;
  $("shT").textContent = shamOfDay().h;

  renderNiyyaCard();
  renderQuestChip();
  renderStoryDay();
  renderFeed();
  renderEmerg();
  renderLog();
  if ("setAppBadge" in navigator) { (st.cur ? navigator.setAppBadge(st.cur) : navigator.clearAppBadge()).catch(() => {}); }
}
// الشمائل: صفة كل يوم
const shamOfDay = () => SHAMAIL[dayIndex() % SHAMAIL.length];
const shamItems = () => SHAMAIL.map(x => ({ c: "🌹 من شمائله ﷺ", h: x.h, t: x.t, s: x.s }));
$("shamDay").onclick = () => openReader(shamItems(), SHAMAIL.indexOf(shamOfDay()));
$("streakChip").onclick = () => go("streak");

// كل إضافة تُسجَّل كقيد مستقل (العدد، الوقت، المصدر) حتى يمكن حذف قيد خاطئ
const SRC = { tap: "الضغط على الشمسة", manual: "تسجيل", tasbeeh: "المسبحة الإلكترونية", widget: "الويدجت", listen: "الاستماع" };
let session = null; // قيد جلسة المسبحة المفتوحة الآن

function add(amount, e, src = "manual", dayKey = todayKey()) {
  const k = dayKey, isToday = k === todayKey(), before = countOf(k), after = before + amount;
  S.days[k] = after;
  const log = (S.log[k] = S.log[k] || []);
  const tapLike = src === "tasbeeh" || src === "tap";
  if (tapLike && session && session.src === src && log.includes(session) && Date.now() - (session.lt || session.t) < 180000) { session.n += amount; session.lt = Date.now(); }
  else { const en = { n: amount, t: Date.now(), src }; log.push(en); if (tapLike) session = en; }
  // مكافأة لكل مئة جديدة في ذلك اليوم، أيًّا كانت طريقة العدّ
  const hundreds = Math.floor(after / 100), given = S.rewarded[k] || 0;
  let newOnes = 0;
  if (hundreds > given) { newOnes = hundreds - given; S.rewarded[k] = hundreds; S.treasures += newOnes; }
  save();
  if (src === "tasbeeh") {
    const c = $("counter");
    if (e) { ripple(c, e); c.classList.add("hit"); setTimeout(() => c.classList.remove("hit"), 90); }
    const b = $("tSession"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    tick(newOnes > 0);
  } else if (src === "tap") {
    const c = $("core");
    if (e) ripple(c, e); c.classList.add("hit"); setTimeout(() => c.classList.remove("hit"), 90);
    tick(newOnes > 0);
  } else if (newOnes && S.set.vib) tick(true);
  const b = $("today"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  renderHome();
  if (newOnes) {
    sparks(src === "tasbeeh" ? "counter" : src === "tap" ? "core" : "today");
    // عند إضافة عدد كبير دفعة واحدة تظهر مكافأة واحدة تجمع الكنوز الجديدة
    setTimeout(() => showReward(hundreds * 100, S.treasures - 1, newOnes, isToday), 350);
  } else if (isToday && before < dispGoal() && after >= dispGoal()) toast("🤍 أتممت هدف اليوم، تقبّل الله منك");
  if (src === "tap") { const lit = after % 33 || 33, b = document.querySelectorAll("#orn .bd")[lit - 1]; if (b) { b.classList.remove("pop"); void b.getBBox(); b.classList.add("pop"); } }
  checkBadges();
}

function removeEntry(k, i) {
  const log = S.log[k] || [], en = log[i]; if (!en) return;
  S.days[k] = Math.max(0, countOf(k) - en.n);
  log.splice(i, 1); if (en === session) session = null;
  // الكنوز التي فتحها القيد المحذوف تُرَدّ، وتعود إن أُعيد التسجيل
  const h = Math.floor(S.days[k] / 100), g = S.rewarded[k] || 0;
  if (g > h) { S.treasures = Math.max(0, S.treasures - (g - h)); S.rewarded[k] = h; }
  save(); renderHome(); toast(`حُذف القيد (${AR(en.n)})`);
}

function showReward(milestone, idx, count = 1, isToday = true) {
  const r = TREASURES[idx % TREASURES.length], firstRound = idx < TREASURES.length;
  $("rSh").onclick = () => shareTreasure(r);
  $("rMedal").textContent = milestone >= 1000 ? "👑" : milestone % 500 === 0 ? "🌟" : "📜";
  $("rTitle").textContent = `ما شاء الله! ${AR(milestone)} صلاة ${isToday ? "اليوم" : "أمس"}`;
  $("rSub").textContent = !firstRound ? "جمعتَ كل الكنوز — وهذا تذكير من كنوزك"
    : count > 1 ? `فتحتَ ${AR(count)} كنوز جديدة، وهذا آخرها (رقم ${AR(idx + 1)} من ${AR(TREASURES.length)})`
    : `فتحتَ الكنز رقم ${AR(idx + 1)} من ${AR(TREASURES.length)}`;
  $("rTx").textContent = r.t; $("rSrc").textContent = r.s; $("rNt").textContent = r.n || "";
  open("reward");
}

// أزرار الإضافة السريعة
let pickDay = 0; // 0 اليوم، 1 أمس
const dayFor = () => keyOf(addDays(new Date(), -pickDay));
[10, 33, 100, 1000].forEach(n => {
  const b = document.createElement("button");
  b.innerHTML = `<span dir="ltr">+${AR(n)}</span>`; if (n === 100) b.className = "g";
  b.onclick = () => addManual(n);
  $("quick").appendChild(b);
});
{ const m = document.createElement("button"); m.textContent = "عدد آخر…"; m.onclick = () => { $("moreBox").hidden = !$("moreBox").hidden; if (!$("moreBox").hidden) $("customN").focus(); }; $("quick").appendChild(m); }
// الضغط على الشمسة: كل ضغطة صلاة، كالمسبحة
$("core").addEventListener("pointerdown", e => { e.preventDefault(); if (pickDay) { pickDay = 0; $("dayPick").querySelectorAll("button").forEach((x, i) => x.classList.toggle("on", !i)); } add(1, e, "tap"); });
$("core").addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); add(1, null, "tap"); } });
$("core").addEventListener("click", e => e.preventDefault());
$("tapUndo").onclick = () => {
  const k = todayKey(); if (!session || session.src !== "tap" || session.n <= 0) return;
  session.n--; S.days[k] = Math.max(0, countOf(k) - 1);
  if (!session.n) { const l = S.log[k] || []; l.splice(l.indexOf(session), 1); session = null; }
  save(); renderHome();
};
function addManual(n) {
  n = Math.floor(n); if (!(n > 0) || n > 100000) { toast("أدخل عددًا صحيحًا"); return; }
  add(n, null, "manual", dayFor());
  if (!$("reward").classList.contains("on")) toast(`✓ أُضيفت ${AR(n)} صلاة ${pickDay ? "لأمس" : ""}`);
}
$("customForm").onsubmit = e => { e.preventDefault(); addManual(+$("customN").value); $("customN").value = ""; $("customN").blur(); };
$("dayPick").querySelectorAll("button").forEach(b => b.onclick = () => {
  pickDay = +b.dataset.d;
  $("dayPick").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  renderHome();
});

function renderLog() {
  const k = dayFor(), log = S.log[k] || [], el = $("log");
  const legacy = countOf(k) - log.reduce((a, e) => a + e.n, 0); // ما سُجّل قبل ميزة السجل
  el.innerHTML = "";
  const box = $("logBox"), cnt = log.length + (legacy > 0 ? 1 : 0);
  box.hidden = !cnt;
  if (!cnt) { box.open = false; return; }
  $("logSum").textContent = `🗒 سجلّ ${pickDay ? "الأمس" : "اليوم"} (${AR(cnt)}) · اضغط للعرض والتعديل`;
  for (let i = log.length - 1; i >= 0; i--) {
    const en = log[i], d = new Date(en.t), row = document.createElement("div");
    row.className = "entry";
    row.innerHTML = `<b dir="ltr">+${AR(en.n)}</b><span>${SRC[en.src] || ""} · ${pad(d.getHours())}:${pad(d.getMinutes())}</span><button>حذف</button>`;
    row.querySelector("button").onclick = () => { if (confirm(`حذف هذا القيد (${AR(en.n)})؟`)) removeEntry(k, i); };
    el.appendChild(row);
  }
  if (legacy > 0) { const r = document.createElement("div"); r.className = "entry"; r.innerHTML = `<b dir="ltr">+${AR(legacy)}</b><span>مسجّل سابقًا</span>`; el.appendChild(r); }
}

// المسبحة الإلكترونية (اختيارية)
function renderTasbeeh() {
  const f = FORMULAS.find(x => x.id === S.set.formula) || FORMULAS[0], n = session ? session.n : 0, t = countOf(todayKey());
  $("tFormula").textContent = f.text;
  $("tFormula").style.fontSize = f.text.length > 60 ? "16px" : "";
  $("tSession").textContent = AR(n);
  $("tToday").textContent = `اليوم: ${AR(t)} · ${AR(100 - (t % 100))} للكنز`;
  const r = t % 100; $("tRing").style.strokeDashoffset = C - C * ((t && !r) ? 1 : r / 100);
}
$("openTasbeeh").onclick = () => { session = null; renderTasbeeh(); open("tSheet"); };
$("counter").addEventListener("pointerdown", e => { e.preventDefault(); add(1, e, "tasbeeh"); renderTasbeeh(); });
$("counter").addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); add(1, null, "tasbeeh"); renderTasbeeh(); } });
$("counter").addEventListener("click", e => e.preventDefault());
$("undo").onclick = () => {
  const k = todayKey(); if (!session || session.n <= 0) return;
  session.n--; S.days[k] = Math.max(0, countOf(k) - 1);
  if (!session.n) { const l = S.log[k] || []; l.splice(l.indexOf(session), 1); session = null; }
  save(); renderHome(); renderTasbeeh();
};
$("formula").onclick = () => { open("settings"); renderSettings(); };
$("goTreasures").onclick = () => go("treasures");
// ---------- النوايا ----------
const dayIndex = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const niyyaOfDay = () => NIYYAT[dayIndex() % NIYYAT.length];
function todayNiyyat() {
  const ih = NIYYAT.find(x => x.ihda);
  if (S.niyya.mode === "daily") return S.niyya.ihda && niyyaOfDay() !== ih ? [niyyaOfDay(), ih] : [niyyaOfDay()];
  const l = NIYYAT.concat(S.niyya.custom || []).filter(x => S.niyya.sel.includes(x.id));
  return l.length ? l : [niyyaOfDay()];
}
function renderNiyyaCard() {
  const l = todayNiyyat(), ih = l.find(x => x.ihda) && S.niyya.ihda;
  $("nIcon").textContent = l[0].icon;
  $("nTitle").textContent = ih ? `إهداء إلى ${S.niyya.ihda}` : l.length > 1 ? `${l[0].t} (+${AR(l.length - 1)})` : l[0].t;
}
function renderNiyyat() {
  seg($("nMode"), ["daily", "multi"], S.niyya.mode, v => v === "daily" ? "نية واحدة تتجدد كل يوم" : "نوايا متعددة كل يوم", v => S.niyya.mode = v);
  const daily = S.niyya.mode === "daily", today = niyyaOfDay(), L = $("nList");
  $("nHint").textContent = daily ? "يعرض التطبيق كل يوم نية جديدة. لتختار نواياك بنفسك اختر «نوايا متعددة»."
    : `اختر ما تستحضره من النوايا (${AR(S.niyya.sel.length)} مختارة)، وتبقى معك كل يوم.`;
  L.innerHTML = "";
  const head = t => L.insertAdjacentHTML("beforeend", `<div class="sec-title" style="margin-top:16px">${t}</div>`);
  head("🕌 نوايا الآخرة");
  NIYYAT.concat(daily ? [] : (S.niyya.custom || [])).forEach(n => {
    if (n.id === "rizq") head("🤲 حوائج الدنيا — بالصلاة عليه ﷺ تُكفى همّك");
    if (n.custom && n === S.niyya.custom[0]) head("📝 نواياك الخاصة");
    const on = daily ? n.id === today.id : S.niyya.sel.includes(n.id);
    const b = document.createElement("div"); b.className = "ni" + (on ? " on" : ""); b.setAttribute("role", "button");
    b.innerHTML = `<span class="ck">${on ? "✓" : ""}</span><span class="nb"><b></b><p></p><small></small></span>`;
    b.querySelector("b").textContent = n.icon + " " + n.t;
    if (daily && on) b.querySelector("b").insertAdjacentHTML("beforeend", '<span class="tag">اليوم</span>');
    b.querySelector("p").textContent = n.d; b.querySelector("small").textContent = n.s;
    if (n.sec) {
      const m = document.createElement("span"); m.className = "more"; m.textContent = "صفته ﷺ وما يُرجى به هذا الفضل ›";
      m.onclick = e => { e.stopPropagation(); close($("nSheet")); openSection(n.sec); };
      b.querySelector(".nb").appendChild(m);
    }
    if (n.ihda) {
      const w = document.createElement("span"); w.className = "ihda";
      w.innerHTML = `<input maxlength="60" placeholder="لمن تهديها؟ مثلًا: أمي وأبي، جدّي رحمه الله">`;
      const inp = w.querySelector("input"); inp.value = S.niyya.ihda || "";
      inp.onclick = e => e.stopPropagation();
      inp.onchange = () => { S.niyya.ihda = inp.value.trim(); if (S.niyya.ihda && !daily && !S.niyya.sel.includes("ihda")) S.niyya.sel.push("ihda"); save(); renderNiyyaCard(); toast(S.niyya.ihda ? "🎁 تقبّل الله، وجعلها في ميزانهم" : "حُذف الإهداء"); };
      b.querySelector(".nb").appendChild(w);
    }
    if (n.custom) {
      const x = document.createElement("span"); x.className = "more"; x.textContent = "حذف"; x.style.color = "var(--ember)";
      x.onclick = e => { e.stopPropagation(); if (!confirm("حذف هذه النية؟")) return;
        S.niyya.custom = S.niyya.custom.filter(c => c !== n); S.niyya.sel = S.niyya.sel.filter(i => i !== n.id);
        save(); renderNiyyat(); renderNiyyaCard(); };
      b.querySelector(".nb").appendChild(x);
    }
    if (!daily) b.onclick = () => {
      const i = S.niyya.sel.indexOf(n.id);
      if (i >= 0) S.niyya.sel.splice(i, 1); else S.niyya.sel.push(n.id);
      save(); renderNiyyat(); renderNiyyaCard();
    };
    L.appendChild(b);
  });
  if (daily) return;
  const f = document.createElement("div"); f.className = "ni-add";
  f.innerHTML = `<input maxlength="60" placeholder="اكتب نيتك الخاصة… (مثلًا: شفاء أمي، النجاح في المقابلة)"><button class="pill gold">＋ أضف</button>`;
  const inp = f.querySelector("input");
  const go = () => { const t = inp.value.trim(); if (!t) return inp.focus();
    const id = "c" + Date.now(); (S.niyya.custom = S.niyya.custom || []).push({ id, icon: "📝", t, d: "نيتك الخاصة — اذكرها في دعائك بعد الصلاة عليه ﷺ", s: "", custom: 1 });
    S.niyya.sel.push(id); save(); renderNiyyat(); renderNiyyaCard(); };
  f.querySelector("button").onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
  L.appendChild(f);
}
// ---------- القصص ----------
let libCat = "all", rdList = STORIES, rdIdx = 0;
const catOf = id => STORY_CATS.find(c => c.id === id) || STORY_CATS[0];
const storyOfDay = () => STORIES[(dayIndex() * 7) % STORIES.length];
function renderStoryDay() {
  const st = storyOfDay();
  $("sdIc").textContent = catOf(st.cat).icon; $("sdT").textContent = st.h;

}
function renderLib() {
  const n = STORIES.filter(x => S.read[x.id]).length;
  $("libBar").style.width = (n / STORIES.length) * 100 + "%";
  $("libTxt").textContent = `قرأت ${AR(n)} من ${AR(STORIES.length)} قصة`;
  $("libSub").textContent = `${AR(STORIES.length)} حكاية · قرأت منها ${AR(n)}`;
  const cs = $("libCats"); cs.innerHTML = "";
  [{ id: "all", icon: "✦", t: "الكل" }].concat(STORY_CATS).forEach(c => {
    const b = document.createElement("button"); b.textContent = `${c.icon} ${c.t}`; b.classList.toggle("on", c.id === libCat);
    b.onclick = () => { libCat = c.id; renderLib(); }; cs.appendChild(b);
  });
  rdList = libCat === "all" ? STORIES : STORIES.filter(x => x.cat === libCat);
  const L = $("libList"); L.innerHTML = "";
  rdList.forEach((x, i) => {
    const e = document.createElement("button"); e.className = "scard c-" + x.cat;
    e.innerHTML = `<span class="sic">${catOf(x.cat).icon}</span><span class="sb"><b></b><p></p></span>${S.read[x.id] ? '<span class="rd">✓ قُرئت</span>' : ""}`;
    e.querySelector("b").textContent = x.h; e.querySelector("p").textContent = x.t;
    e.onclick = () => openStory(i); L.appendChild(e);
  });
}
// القارئ عامّ: قصة أو فضيلة أو نية أو كنز
const storyItem = x => ({ c: catOf(x.cat).icon + " " + catOf(x.cat).t, h: x.h, t: x.t, s: x.s, l: x.l, sid: x.id });
let rdItems = [];
function openReader(items, i) {
  rdItems = items; rdIdx = (i + items.length) % items.length; const x = items[rdIdx];
  $("rdCat").textContent = x.c; $("rdNo").textContent = `${AR(rdIdx + 1)} / ${AR(items.length)}`;
  $("rdT").textContent = x.h; $("rdB").textContent = x.t; $("rdS").textContent = x.s ? "المصدر: " + x.s : "";
  $("rdL").innerHTML = x.l ? "<b>💡 العبرة: </b>" : ""; if (x.l) $("rdL").append(x.l); $("rdL").hidden = !x.l;
  if (x.sid) { S.read[x.sid] = 1; mark("story"); save(); }
  open("rdSheet"); $("rdSheet").querySelector(".box").scrollTop = 0;
  if ($("libSheet").classList.contains("on")) renderLib();
  renderStoryDay();
}
const openStory = (i, list = rdList) => { rdList = list; openReader(list.map(storyItem), i); };
$("rdPrev").onclick = () => openReader(rdItems, rdIdx - 1);
$("rdNext").onclick = () => openReader(rdItems, rdIdx + 1);
$("rdShare").onclick = () => { const x = rdItems[rdIdx]; shareText(`${x.h}\n\n${x.t}\n\n${x.l ? "💡 " + x.l + "\n" : ""}${x.s ? "المصدر: " + x.s + "\n" : ""}\nاللهم صلِّ وسلّم على نبينا محمد ﷺ`); };
$("storyDay").onclick = () => openStory(STORIES.indexOf(storyOfDay()), STORIES);
$("openLib").onclick = () => { renderLib(); open("libSheet"); };

// ---------- النفحات: كل ما في التطبيق من فضائل ونوايا وقصص وكنوز، في الرئيسية وفي الإشعارات ----------
const FEED = [];
VIRTUES.forEach(v => (v.items || []).concat(...(v.groups || []).map(g => g.items)).forEach(it => FEED.push({ g: 0, c: v.icon + " " + v.title, h: it.h, t: it.t, s: it.s })));
NIYYAT.slice(0, NIYYAT.findIndex(n => n.id === "rizq")).forEach(n => FEED.push({ g: 3, c: "🤍 من نوايا الصلاة عليه", h: n.icon + " " + n.t, t: n.d, s: n.s }));
STORIES.forEach(x => FEED.push(Object.assign({ g: x.cat === "dreams" ? 1 : 2 }, storyItem(x))));
MORE_TREASURES.forEach(x => FEED.push({ g: 0, c: "💎 من الكنوز", h: x.n, t: x.t, s: x.s }));
function feedOfDay() {
  // ستّ بطاقات منوّعة تتجدّد كل يوم: فضيلة، نية، قصة، رؤيا، كنز...
  const di = dayIndex(), byG = [0, 1, 2, 3].map(g => FEED.map((x, i) => i).filter(i => FEED[i].g === g));
  const order = [0, 2, 3, 1, 0, 2], out = [];
  order.forEach((g, n) => { const l = byG[g]; out.push(l[(di * 5 + n * 3) % l.length]); });
  return [...new Set(out)];
}
function renderFeed() {
  const R = $("feedRow"); R.innerHTML = ""; const ids = feedOfDay(), items = ids.map(i => FEED[i]);
  items.forEach((x, n) => {
    const e = document.createElement("button"); e.className = "fcard g" + x.g;
    e.innerHTML = "<em></em><b></b><p></p><small></small>";
    e.querySelector("em").textContent = x.c; e.querySelector("b").textContent = x.h;
    e.querySelector("p").textContent = x.t; e.querySelector("small").textContent = x.s || "";
    e.onclick = () => openReader(items, n); R.appendChild(e);
  });
}
// من إشعار «نفحة»: يفتح البطاقة نفسها
window.openFeedItem = i => { if (FEED[i]) openReader(FEED, i); };

// ---------- الحالة الطارئة ----------
function renderEmerg() {
  const on = !!S.emerg[todayKey()], left = emergLeft();
  $("emergBtn").classList.toggle("on", on);
  $("emergBtn").textContent = on ? "🩹 الحالة الطارئة مفعّلة اليوم — هدفك 33" : "🩹 يوم ضعف؟ الحالة الطارئة";
  $("eTitle").textContent = on ? "الحالة الطارئة مفعّلة اليوم" : "يوم ضعف؟ لا بأس";
  $("eLeft").textContent = on ? "شفاك الله ويسّر أمرك. يمكنك إلغاؤها إن تحسّن يومك." : `متبقٍّ لك ${AR(Math.max(0, left))} من ${AR(EMERG_PER_MONTH)} هذا الشهر، حتى تبقى للحاجة الحقيقية.`;
  $("eGo").textContent = on ? "ألغِ الحالة الطارئة" : "فعّل الحالة الطارئة لليوم";
  $("eGo").disabled = !on && left <= 0;
}
$("emergBtn").onclick = () => { renderEmerg(); open("eSheet"); };
$("eGo").onclick = () => {
  const k = todayKey();
  if (S.emerg[k]) { delete S.emerg[k]; toast("أُلغيت الحالة الطارئة، عاد هدفك المعتاد"); }
  else { if (emergLeft() <= 0) return; S.emerg[k] = 1; toast("🩹 هدف اليوم 33 صلاة، وسلسلتك محفوظة بإذن الله"); }
  save(); close($("eSheet")); renderAll();
};

$("niyyaCard").onclick = () => { mark("niyya"); renderNiyyat(); open("nSheet"); };

// ---------- التحديات ----------
function mark(what) { const k = todayKey(), a = (S.act[k] = S.act[k] || {}); if (!a[what]) { a[what] = 1; save(); } }
const entriesOf = k => (S.log[k] || []).filter(e => keyOf(new Date(e.t)) === k);
function questsFor(k) {
  const d = parseKey(k), di = dayIndex(d), sea = S.emerg[k] ? null : seasonOf(k), goal = S.emerg[k] ? EMERG : (S.goals[k] || goalFor(k)) * (sea ? sea.mult : 1);
  const main = { id: "goal", icon: sea ? sea.icon : "🎯", t: sea ? `${sea.short}: هدفك مضاعف — ${AR(goal)} صلاة` : `صلِّ ${AR(goal)} صلاة اليوم`, goal };
  const sira = { id: "sira", icon: "📖", t: "وِرد السيرة: استمع ربع ساعة أو اقرأ حلقة", goal: 15 };
  return [main, QUESTS[di % QUESTS.length], sira].map(q => {
    let v = 0;
    switch (q.id) {
      case "goal": v = countOf(k); break;
      case "times3": v = (S.log[k] || []).length; break;
      case "morning": v = entriesOf(k).filter(e => new Date(e.t).getHours() < 12).reduce((a, e) => a + e.n, 0); break;
      case "evening": v = entriesOf(k).filter(e => new Date(e.t).getHours() >= 18).reduce((a, e) => a + e.n, 0); break;
      case "dhikr": v = ADHKAR.filter(x => ((S.adhkar[k] || {})[x.id] || 0) >= x.goal).length; break;
      case "story": case "niyya": v = (S.act[k] || {})[q.id] || 0; break;
      case "chests": v = Math.floor(countOf(k) / 100); break;
      case "sira": v = typeof wirdMin === "function" ? wirdMin(k) : 0; break;
    }
    return Object.assign({}, q, { v: Math.min(v, q.goal), done: v >= q.goal });
  });
}
function monthInfo(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), target = 30; let done = 0;
  for (let i = 1; i <= now.getDate(); i++) done += questsFor(keyOf(new Date(y, m, i))).filter(q => q.done).length;
  return { ym: `${y}-${pad(m + 1)}`, done: Math.min(done, target), target, name: MONTHS[m], left: new Date(y, m + 1, 0).getDate() - now.getDate() };
}
// يُعلن إنجاز كل تحدٍّ مرة واحدة، وتحدي الشهر عند اكتماله
function checkQuests() {
  const k = todayKey(), qs = questsFor(k), had = S.qdone[k] || [];
  const fresh = qs.filter(q => q.done && !had.includes(q.id));
  if (fresh.length) {
    S.qdone = { [k]: had.concat(fresh.map(q => q.id)) };
    toast(qs.every(q => q.done) ? "🎁 أتممت وِرد اليوم كله! افتح هديتك" : `✓ أتممت: ${fresh[0].t}`);
  }
  const mi = monthInfo();
  if (mi.done >= mi.target && !S.months[mi.ym]) { S.months[mi.ym] = 1; setTimeout(() => toast(`🏆 أتممت تحدي ${mi.name}! بارك الله فيك`), 2400); }
}
function renderQuestChip() {
  const qs = questsFor(todayKey()), n = qs.filter(q => q.done).length, got = S.chests[todayKey()];
  $("qcS").textContent = got ? "✓ فتحت هدية اليوم — أحسنت" : n === 3 ? "🎁 هديتك جاهزة، افتحها الآن" : qs.find(q => !q.done).t;
  $("qcT").textContent = `وِرد اليوم ${AR(n)}/3`;
  $("qcBar").style.width = (n / 3) * 100 + "%";
}
$("qChip").onclick = () => go("streak");
function renderChallenges() {
  const st = streakInfo(), k = todayKey(), qs = questsFor(k);
  $("hDays").textContent = AR(st.cur);
  $("hTitle").textContent = st.cur ? `${AR(st.cur)} ${st.cur === 1 ? "يوم" : st.cur <= 10 ? "أيام" : "يومًا"} على التوالي، ثبّتك الله` : "ابدأ منازلك اليوم";
  $("hSub").textContent = st.todayOk ? "✓ حافظت على وِردك اليوم، تقبّل الله منك" : `صلِّ ${AR(Math.max(0, thrFor(k) - countOf(k)))} صلاة اليوم ليُحسب يومك`;
  $("hLight").textContent = AR(S.light);
  $("gTr").textContent = AR(Math.min(S.treasures, TREASURES.length));
  $("gCh").textContent = AR(Object.keys(S.chests).length);
  const inH = countOf(k) % 100;
  $("xpBar").style.width = inH + "%";
  $("xpTxt").textContent = `${AR(100 - inH)} صلاة ويُفتح لك الكنز التالي (حديث شريف)`;
  const sea = seasonOf(k), sb = $("seasonBox"); sb.hidden = !sea; if (sea) sb.innerHTML = sea.text;
  // منازل الأيام: الأيام الأربعة الماضية، واليوم، ثم الغد، ثم المنزلة القادمة في السلسلة
  const P = $("path"); P.innerHTML = "";
  const X = [0, -54, -74, -40, 18, 62, 40];
  const MIL = [3, 7, 14, 30, 40, 60, 100, 200, 365].find(m => m > st.cur) || st.cur + 100;
  const nodes = [];
  for (let i = 4; i >= 1; i--) { const d = addDays(new Date(), -i), kk = keyOf(d), c = countOf(kk); nodes.push({ cls: c >= thrFor(kk) ? "ok" : c > 0 ? "part" : "miss", ic: c >= thrFor(kk) ? "✓" : c > 0 ? "◐" : "", lb: DAYS[d.getDay()] }); }
  nodes.push({ cls: "today" + (countOf(k) >= dispGoal() ? " full" : ""), ic: "🤍", lb: "", bub: `اليوم: ${AR(countOf(k))} / ${AR(dispGoal())}${countOf(k) >= dispGoal() ? " ✓" : ""}` });
  nodes.push({ cls: "lock", ic: "🌙", lb: "غدًا" });
  nodes.push({ cls: "mile", ic: "✦", lb: `منزلة ${AR(MIL)} ${MIL <= 10 ? "أيام" : "يومًا"}` });
  nodes.forEach((n, i) => {
    const e = document.createElement("div"); e.className = "node " + n.cls; e.style.transform = `translateX(${X[i]}px)`;
    e.innerHTML = `<span>${n.ic}</span>${n.lb ? `<small class="lb">${n.lb}</small>` : ""}${n.bub ? `<b class="bub" style="${X[i] > 0 ? "right" : "left"}:calc(100% + 12px)">${n.bub}</b>` : ""}`;
    P.appendChild(e);
  });
  const done = qs.filter(q => q.done).length;
  $("qLeft").textContent = `${AR(done)} من 3`;
  const L = $("qList"); L.innerHTML = "";
  qs.forEach(q => {
    const e = document.createElement("div"); e.className = "quest" + (q.done ? " done" : "");
    e.innerHTML = `<span class="qi">${q.icon}</span><div class="qb"><b></b><div class="qbar"><i style="width:${(q.v / q.goal) * 100}%"></i><span dir="ltr">${AR(q.v)} / ${AR(q.goal)}</span></div></div><span class="qr">${q.done ? "✅" : "🎁"}</span>`;
    e.querySelector("b").textContent = q.t;
    if (q.id === "sira") { e.classList.add("link"); e.onclick = () => go("sira"); }
    L.appendChild(e);
  });
  const got = S.chests[k], ready = done === 3 && !got, cb = $("chestBtn");
  cb.className = "chest" + (ready ? " ready" : got ? " got" : "");
  $("chestIc").textContent = got ? "✨" : "🎁";
  $("chestT").textContent = got ? "فتحت هدية اليوم ✓" : ready ? "افتح هدية اليوم!" : "هدية اليوم";
  $("chestS").textContent = got ? "عُد غدًا لتحديات جديدة" : ready ? "اضغط لتأخذ جائزتك" : `أكمل التحديات الثلاثة ليُفتح (${AR(done)}/3)`;

  const mi = monthInfo();
  $("mTitle").textContent = `همّة ${mi.name}: أتمّ وِردك ${AR(mi.target)} يومًا`;
  $("mSub").textContent = mi.done >= mi.target ? "🏆 أتممته! لك وسام الشهر" : `باقٍ ${AR(mi.left)} ${mi.left === 1 ? "يوم" : "أيام"} على نهاية الشهر`;
  $("mBar").style.width = (mi.done / mi.target) * 100 + "%";
  $("mTxt").textContent = `${AR(mi.done)}/${AR(mi.target)}`; $("mTxt").dir = "ltr";
  $("mBadge").classList.toggle("won", mi.done >= mi.target);
}
$("goPray").onclick = () => go("home");
$("chestBtn").onclick = () => {
  const k = todayKey();
  if (S.chests[k] || !questsFor(k).every(q => q.done)) return;
  S.chests[k] = 1; addLight(30);
  const r = TREASURES[Math.floor(Math.random() * TREASURES.length)];
  $("cText").textContent = r.t; $("cSrc").textContent = r.s;
  tick(true); sparks("chestBtn"); open("cSheet"); renderChallenges(); renderQuestChip();
};

// ---------- السلسلة ----------
let calMonth = new Date(); calMonth.setDate(1);
function level(c, k) {
  const g = S.goals[k] || goalFor(); if (!c) return ""; if (c >= g) return "l4";
  const p = c / g; return p >= 0.66 ? "l3" : p >= 0.33 ? "l2" : "l1";
}
function renderStreak() {
  renderChallenges();
  if (typeof snCards === "function") snCards();
  const st = streakInfo();
  $("sCur").textContent = AR(st.cur); $("sLong").textContent = AR(st.longest);
  $("sTotal").textContent = AR(total()); $("sBest").textContent = AR(best());
  $("streakRule").textContent = `يُحسب اليوم في السلسلة إذا بلغت فيه ${AR(S.set.thr)} صلاة أو أكثر. ويُحسب كذلك إذا أتممت فيه مشاهدة حلقة من السيرة أو قصة مصوّرة. السلسلة لا تنقطع حتى ينتهي اليوم، فلا تقلق إن لم تُكمل بعد. (يمكنك تغيير الشرط من الإعدادات)`;

  const ch = $("chart"); ch.innerHTML = "";
  const vals = []; for (let i = 29; i >= 0; i--) vals.push(countOf(keyOf(addDays(new Date(), -i))));
  const mx = Math.max(goalFor(), ...vals);
  vals.forEach((v, i) => {
    const d = document.createElement("div");
    d.style.height = Math.max(2, (v / mx) * 100) + "%"; d.title = AR(v);
    if (!v) d.classList.add("z"); if (i === 29) d.classList.add("t");
    ch.appendChild(d);
  });
  const d0 = addDays(new Date(), -29); $("cx0").textContent = `${AR(d0.getDate())} ${MONTHS[d0.getMonth()]}`;

  // التقويم
  $("calTitle").textContent = `${MONTHS[calMonth.getMonth()]} ${AR(calMonth.getFullYear())}`;
  const cal = $("cal"); cal.innerHTML = "";
  ["ح", "ن", "ث", "ر", "خ", "ج", "س"].forEach(x => { const e = document.createElement("div"); e.className = "dn"; e.textContent = x; cal.appendChild(e); });
  for (let i = 0; i < calMonth.getDay(); i++) cal.appendChild(document.createElement("div"));
  const days = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate(), tk = todayKey(), now = new Date();
  for (let i = 1; i <= days; i++) {
    const dt = new Date(calMonth.getFullYear(), calMonth.getMonth(), i), k = keyOf(dt), c = countOf(k), e = document.createElement("div");
    e.className = "d " + level(c, k) + (S.emerg[k] ? " em" : "") + (k === tk ? " today" : "") + (dt > now ? " fut" : "");
    e.textContent = AR(i); e.title = `${AR(c)} صلاة`;
    e.onclick = () => toast(`${AR(i)} ${MONTHS[dt.getMonth()]}: ${AR(c)} صلاة`);
    cal.appendChild(e);
  }

  const bd = $("badges"); bd.innerHTML = "";
  [...BADGES.filter(b => S.badges.includes(b.id)), ...BADGES.filter(b => !S.badges.includes(b.id))].forEach(b => {
    const on = S.badges.includes(b.id), e = document.createElement("div");
    e.className = "badge" + (on ? "" : " lock");
    e.innerHTML = `<span class="e">${b.icon}</span><b>${b.name}</b><small>${b.desc}</small>`;
    bd.appendChild(e);
  });
}
$("sirTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; siraView = b.dataset.v; $("sirTabs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); renderSira(); };
// صفحة الوِرد في ثلاثة أبواب
$("stabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; document.querySelectorAll("#stabs button,.stab").forEach(x => x.classList.toggle("on", x.dataset.t === b.dataset.t)); };
$("chartTg").onclick = () => { const h = $("chartBox").hidden = !$("chartBox").hidden; $("chartTg").textContent = h ? "📊 عرض آخر 30 يومًا" : "إخفاء الرسم"; };
$("calPrev").onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); renderStreak(); };
$("calNext").onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); renderStreak(); };

// النور: يُجمع من هدية اليوم (30) وكل سنة جديدة (5) وإتمام منزلة (10)، وكل 100 تكشف جوهرة من أنوار الشمائل
const anwarCount = () => Math.min(Math.floor((S.light || 0) / 100), SHAMAIL.length);
function addLight(n) {
  const b = anwarCount(); S.light = (S.light || 0) + n; save();
  if (anwarCount() > b) { const x = SHAMAIL[anwarCount() - 1]; noteAdd("✨ نور جديد من الشمائل", x.h); setTimeout(() => toast("✨ انكشفت لك صفة من صفاته ﷺ: " + x.h), 1800); }
  $("hLight").textContent = AR(S.light); checkBadges();
}
function openAnwar() {
  const n = anwarCount(), L = $("anList"); L.innerHTML = "";
  $("anSub").textContent = n < SHAMAIL.length ? `جمعتَ ${AR(n)} من ${AR(SHAMAIL.length)} · بقي ${AR(100 - (S.light % 100))} نور للجوهرة التالية` : "جمعتَ أنوار الشمائل كلها، صلّى الله عليه وسلم";
  const items = SHAMAIL.slice(0, n).map(x => ({ c: "✨ من أنوار الشمائل", h: x.h, t: x.t, s: x.s }));
  for (let i = n - 1; i >= 0; i--) { const b = document.createElement("button"); b.className = "gem"; b.innerHTML = "<span>💎</span><b></b>"; b.querySelector("b").textContent = SHAMAIL[i].h; b.onclick = () => { close($("anSheet")); openReader(items, i); }; L.appendChild(b); }
  if (n < SHAMAIL.length) { const b = document.createElement("div"); b.className = "gem lock"; b.innerHTML = "<span>🔒</span><b></b>"; b.querySelector("b").textContent = `${AR(100 - (S.light % 100))} نور`; L.appendChild(b); }
  open("anSheet");
}
$("gNur").onclick = openAnwar;
$("gKnz").onclick = () => go("treasures");
$("gSer").onclick = () => { document.querySelector('#stabs button[data-t="stats"]').click(); $("stabs").scrollIntoView({ behavior: "smooth", block: "start" }); };
$("gGft").onclick = () => {
  document.querySelector('#stabs button[data-t="today"]').click();
  $("chestBtn").scrollIntoView({ behavior: "smooth", block: "center" });
  toast(S.chests[todayKey()] ? "فتحتَ هدية اليوم، وغدًا هدية جديدة" : "أكمل تحديات وِرد اليوم الثلاثة لتفتح هديتك");
};
function checkBadges() {
  const st = streakInfo(), keys = Object.keys(S.days);
  const s = { total: total(), best: best(), longest: st.longest, sh: Object.assign({ t: 0, i: 0, v: 0 }, S.shares), wd: Object.keys(S.wd || {}).length,
    fridays: keys.filter(k => parseKey(k).getDay() === 5 && !S.emerg[k] && S.days[k] >= (S.goals[k] || 100) * 2).length,
    seasons: keys.filter(k => { const se = seasonOf(k); return se && se.id !== "friday" && !S.emerg[k] && S.days[k] >= (S.goals[k] || 100) * se.mult; }).length };
  const done_ = typeof SN === "undefined" ? [] : SN.filter(x => ((S.sn || {})[x[0]] || {}).n);
  s.sn = done_.length; s.rare = done_.filter(x => SN_RARE.has(x[0])).length;
  s.bab = typeof SN === "undefined" ? 0 : SN_CH.filter((_, c) => { const it = SN.filter(x => x[1] === c); return it.length && it.every(x => ((S.sn || {})[x[0]] || {}).n); }).length;
  s.st = (S.snw || {}).done || 0; s.tr = S.treasures; s.light = S.light;
  BADGES.forEach(b => {
    if (!S.badges.includes(b.id) && b.test(s)) {
      S.badges.push(b.id); noteAdd(`${b.icon} وسام جديد: ${b.name}`, b.desc); save();
      setTimeout(() => toast(`${b.icon} وسام جديد: ${b.name}`), $("reward").classList.contains("on") ? 2500 : 600);
    }
  });
}

// ---------- الكنوز ----------
function shareTreasure(r) { shareText(`${r.t}\n${r.s}\n\nاللهم صلِّ وسلّم على نبينا محمد ﷺ\n— من تطبيق صلوات`); }
function renderTreasures() {
  const opened = Math.min(S.treasures, TREASURES.length);
  $("tOpen").textContent = AR(opened); $("tAll").textContent = AR(TREASURES.length);
  const L = $("tList"); L.innerHTML = "";
  for (let i = opened - 1; i >= 0; i--) {
    const r = TREASURES[i], e = document.createElement("div");
    e.className = "card treasure";
    e.innerHTML = `<span class="no">#${AR(i + 1)}</span><div class="tx"></div><div class="src"></div>${r.n ? '<div class="nt"></div>' : ""}<button class="share">مشاركة ↗</button>`;
    e.querySelector(".tx").textContent = r.t; e.querySelector(".src").textContent = r.s;
    if (r.n) e.querySelector(".nt").textContent = r.n;
    e.querySelector(".share").onclick = () => shareTreasure(r);
    L.appendChild(e);
  }
  if (opened < TREASURES.length) {
    const need = 100 - (countOf(todayKey()) % 100), e = document.createElement("div");
    e.className = "card treasure locked";
    e.innerHTML = `<span class="lk">🔒</span><div>الكنز التالي يُفتح بعد <b style="color:var(--gold2)">${AR(need)}</b> صلاة<br><small>باقٍ ${AR(TREASURES.length - opened)} كنزًا لم تُفتح بعد</small></div>`;
    L.prepend(e);
  }
}
// الإشعارات: تُجمع بهدوء في باب خاص، وتنبّه نقطةٌ صغيرة على الجرس دون إزعاج
function noteAdd(t, d) { S.notes = S.notes || []; S.notes.unshift({ t, d: d || "", at: Date.now() }); S.notes = S.notes.slice(0, 60); nDot(); try { if (window.AndroidBridge && AndroidBridge.notify) AndroidBridge.notify(t, d || "من تطبيق صلوات ﷺ"); } catch {} }
function nDot() { const e = $("nDot"); if (e) e.hidden = !(S.notes || []).some(n => n.at > (S.notesSeen || 0)); }
$("nBell").onclick = () => {
  const L = $("nList"), seen = S.notesSeen || 0; L.innerHTML = "";
  if (!(S.notes || []).length) L.innerHTML = `<div class="n">لا إشعارات بعد. ستجد هنا أوسمتك ومحطاتك.</div>`;
  (S.notes || []).forEach(n => { const e = document.createElement("div"); e.className = "n" + (n.at > seen ? " new" : ""); e.innerHTML = "<b></b><small></small>"; e.querySelector("b").textContent = n.t; e.querySelector("small").textContent = (n.d ? n.d + " · " : "") + new Date(n.at).toLocaleDateString("ar"); L.appendChild(e); });
  S.notesSeen = Date.now(); save(); nDot(); open("nSheet");
};
setTimeout(nDot, 500);
// عدّاد المشاركات للأوسمة: نص، صورة، مقطع
function shareCount(k) { S.shares = Object.assign({ t: 0, i: 0, v: 0 }, S.shares); S.shares[k]++; save(); checkBadges(); }
// يوم مشاهدة: يُحسب في السلسلة
function watchDay() { S.wd = S.wd || {}; const k = todayKey(); if (!S.wd[k]) { S.wd[k] = 1; save(); noteAdd("🔥 حُسب اليوم في سلسلتك", "أتممت مشاهدة من السيرة"); checkBadges(); try { renderHome(); } catch {} } }
async function shareText(t) { shareCount("t");
  if (NATIVE) { NATIVE.share(t); return; }
  try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast("نُسخ النص"); } } catch {}
}

// ---------- الأذكار ----------
let curD = null;
const dCount = id => ((S.adhkar[todayKey()] || {})[id]) || 0;
function setD(id, v) { const k = todayKey(); (S.adhkar[k] = S.adhkar[k] || {})[id] = Math.max(0, v); save(); }
function renderAdhkar() {
  const L = $("dList"); L.innerHTML = "";
  ADHKAR.forEach(d => {
    const n = dCount(d.id), p = Math.min(1, n / d.goal), e = document.createElement("div");
    e.className = "card dhikr";
    e.innerHTML = `<div class="tx"></div><div class="mini${n >= d.goal ? " done" : ""}"><svg viewBox="0 0 60 60"><circle class="bgc" cx="30" cy="30" r="25"/><circle class="fg" cx="30" cy="30" r="25" stroke-dasharray="157" stroke-dashoffset="${157 - 157 * p}"/></svg><b>${n >= d.goal ? "✓" : AR(n)}</b></div>`;
    e.querySelector(".tx").textContent = d.text;
    e.onclick = () => openDhikr(d);
    L.appendChild(e);
  });
}
function openDhikr(d) {
  curD = d; $("dTx").textContent = d.text;
  $("dFd").innerHTML = ""; $("dFd").append(d.fadl); const s = document.createElement("small"); s.textContent = d.src; $("dFd").append(s);
  renderD(); open("dSheet");
}
function renderD() {
  const n = dCount(curD.id), g = curD.goal;
  $("dCount").textContent = AR(n); $("dGoal").textContent = n >= g ? `أتممت ${AR(g)} ✓` : `من ${AR(g)}`;
  const r = n % g; $("dArc").style.strokeDashoffset = ARC - ARC * ((n && !r) ? 1 : r / g);
  const lit = n ? (n % 33 || 33) : 0; document.querySelectorAll("#dOrn .bd").forEach((b, i) => b.classList.toggle("on", i < lit));
  $("dOrn").closest(".medal").classList.toggle("done", n >= g);
}
$("dCounter").addEventListener("pointerdown", e => {
  e.preventDefault(); const n = dCount(curD.id) + 1; setD(curD.id, n);
  ripple($("dCounter"), e); tick(n === curD.goal); $("dCounter").classList.add("hit"); setTimeout(() => $("dCounter").classList.remove("hit"), 120);
  { const b = document.querySelectorAll("#dOrn .bd")[(n % 33 || 33) - 1]; if (b) { b.classList.remove("pop"); void b.getBBox(); b.classList.add("pop"); } }
  if (n === curD.goal) toast("✓ أتممت الذكر، تقبّل الله"); renderD(); renderAdhkar();
});
$("dUndo").onclick = () => { setD(curD.id, dCount(curD.id) - 1); renderD(); renderAdhkar(); };
$("dReset").onclick = () => { setD(curD.id, 0); renderD(); renderAdhkar(); };

// ---------- الفضل ----------
function renderVirtues() {
  renderLib();
  const L = $("vList"); if (L.childElementCount) return;
  const item = it => {
    const d = document.createElement("div"); d.className = "vi";
    d.innerHTML = `<h4></h4><p></p>${it.s ? "<small></small>" : ""}`;
    d.querySelector("h4").textContent = it.h; d.querySelector("p").textContent = it.t;
    if (it.s) d.querySelector("small").textContent = it.s;
    return d;
  };
  VIRTUES.forEach((v, i) => {
    const e = document.createElement("div");
    e.id = "sec-" + v.id;
    e.className = "card vsec" + (i === 0 ? " open" : "") + (v.featured ? " featured" : "");
    e.innerHTML = `<button><span class="ic">${v.icon}</span><span></span><span class="ch">⌄</span></button><div class="vbody"></div>`;
    e.querySelector("button span:nth-child(2)").textContent = v.title;
    const body = e.querySelector(".vbody");
    if (v.intro) { const p = document.createElement("p"); p.className = "intro"; p.textContent = v.intro; body.appendChild(p); }
    (v.items || []).forEach(it => body.appendChild(item(it)));
    (v.groups || []).forEach(g => {
      const h = document.createElement("div"); h.className = "vgroup"; h.textContent = g.h; body.appendChild(h);
      g.items.forEach(it => body.appendChild(item(it)));
    });
    if (v.note) { const n = document.createElement("div"); n.className = "note"; n.textContent = v.note; body.appendChild(n); }
    e.querySelector("button").onclick = () => { e.classList.toggle("open"); if (v.story && e.classList.contains("open")) mark("story"); };
    L.appendChild(e);
  });
}
function openSection(id) {
  go("virtues");
  const el = $("sec-" + id); if (!el) return;
  el.classList.add("open"); if ((VIRTUES.find(v => v.id === id) || {}).story) mark("story"); setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
}

// ---------- الإعدادات ----------
function seg(el, values, cur, fmt, onPick) {
  el.innerHTML = "";
  values.forEach(v => {
    const b = document.createElement("button"); b.textContent = fmt(v); b.classList.toggle("on", v === cur);
    b.onclick = () => { onPick(v); save(); if ($("nSheet").classList.contains("on")) renderNiyyat(); else renderSettings(); renderAll(); };
    el.appendChild(b);
  });
}
function renderSettings() {
  $("goalInfo").textContent = `هدف اليوم: ${AR(dispGoal())} صلاة${seasonOf() ? ` (مضاعف لـ${seasonOf().short})` : ""}. يضعه التطبيق كل يوم من متوسط آخر 7 أيام مع زيادة 10%، ويتدرّج بك شيئًا فشيئًا.`;
  const tl = $("themeList"); tl.innerHTML = "";
  THEMES.forEach(t => {
    const b = document.createElement("button"); b.className = "th" + (t.id === S.set.theme ? " on" : "");
    b.style.cssText = `background:linear-gradient(150deg,${t.card2},${t.bg});color:${t.ink};border-color:${t.id === S.set.theme ? t.gold2 : t.line}`;
    b.innerHTML = `<i style="background:linear-gradient(135deg,${t.gold},${t.gold2})"></i><i style="background:${t.emerald}"></i><span>${t.name}</span>`;
    b.onclick = () => { S.set.theme = t.id; save(); applyTheme(); renderSettings(); renderAll(); if (NATIVE && NATIVE.setIcon) { try { NATIVE.setIcon(String(t.id)); toast("تتغيّر أيقونة التطبيق حين تخرج منه"); } catch {} } };
    tl.appendChild(b);
  });
  seg($("thrSeg"), [1, 10, 33, 100, 300], S.set.thr, v => v === 1 ? "أي عدد" : AR(v), v => S.set.thr = v);
  seg($("fzSeg"), [0.9, 1, 1.1, 1.2, 1.35], S.set.fz || 1, v => ({ 0.9: "أصغر", 1: "عادي", 1.1: "كبير", 1.2: "أكبر", 1.35: "كبير جدًّا" })[v], v => { S.set.fz = v; applyFont(); });
  seg($("fontSeg"), ["tajawal", "amiri", "diwani", "system"], S.set.font || "tajawal", v => ({ tajawal: "تجوّل", amiri: "أميري", diwani: "ديواني", system: "خط الجهاز" })[v], v => { S.set.font = v; applyFont(); });
  const fl = $("fList"); fl.innerHTML = "";
  FORMULAS.forEach(f => {
    const b = document.createElement("button"); b.textContent = f.text; b.classList.toggle("on", f.id === S.set.formula);
    b.onclick = () => { S.set.formula = f.id; save(); renderSettings(); renderHome(); };
    fl.appendChild(b);
  });
  $("swVib").classList.toggle("on", S.set.vib); $("swSnd").classList.toggle("on", S.set.snd);
  $("remBox").hidden = !NATIVE;
  $("apkBtn").hidden = IN_APP || !/Android/i.test(navigator.userAgent);
  if (NATIVE) {
    let r = { on: true, h: 20, m: 0 }; try { r = JSON.parse(NATIVE.getReminder()); } catch {}
    $("swRem").classList.toggle("on", r.on);
    $("remTime").value = `${pad(r.h)}:${pad(r.m)}`;
    let snd = { available: [], current: "" }; try { snd = JSON.parse(NATIVE.getSounds()); } catch {}
    const names = { voice: "🎙️ «اللهم صلِّ وسلِّم على نبينا محمد»", chime: "🔔 نغمة هادئة", default: "📱 صوت الجهاز", silent: "🔕 بلا صوت" };
    const sg = $("soundSeg"); sg.innerHTML = "";
    snd.available.forEach(id => {
      const b = document.createElement("button"); b.textContent = names[id] || id; b.classList.toggle("on", id === snd.current);
      b.onclick = () => { try { NATIVE.setSound(id); } catch {} renderSettings(); };
      sg.appendChild(b);
    });
    let nu = { on: true, every: 30, fh: 8, fm: 0, th: 23, tm: 0 }; try { nu = Object.assign(nu, JSON.parse(NATIVE.getNudge())); } catch {}
    $("swNudge").classList.toggle("on", nu.on); $("nudgeOpts").hidden = !nu.on;
    $("nudgeFrom").value = `${pad(nu.fh)}:${pad(nu.fm)}`; $("nudgeTo").value = `${pad(nu.th)}:${pad(nu.tm)}`;
    const ns = $("nudgeSeg"); ns.innerHTML = "";
    [15, 30, 60, 120].forEach(v => {
      const b = document.createElement("button"); b.textContent = v === 60 ? "ساعة" : v === 120 ? "ساعتين" : `${v} دقيقة`;
      b.classList.toggle("on", v === nu.every); b.onclick = () => setNudge(nu.on, v); ns.appendChild(b);
    });
    ns.dataset.every = nu.every;
    let fd = { on: true, per: 3 }; try { fd = Object.assign(fd, JSON.parse(NATIVE.getFeed())); } catch {}
    $("swFeed").classList.toggle("on", fd.on); $("feedOpts").hidden = !fd.on;
    const fs = $("feedSeg"); fs.innerHTML = "";
    [1, 2, 3, 5].forEach(v => { const b = document.createElement("button"); b.textContent = AR(v); b.classList.toggle("on", v === fd.per); b.onclick = () => { try { NATIVE.setFeed(true, v); } catch {} renderSettings(); }; fs.appendChild(b); });
    $("swFeed").onclick = () => { try { NATIVE.setFeed(!fd.on, fd.per); } catch {} renderSettings(); toast(fd.on ? "أُوقفت النفحات" : "✨ ستصلك النفحات خلال اليوم"); };
    let ex = { quick: false, friday: true }; try { ex = Object.assign(ex, JSON.parse(NATIVE.getExtras())); } catch {}
    $("swQuick").classList.toggle("on", ex.quick); $("swFri").classList.toggle("on", ex.friday);
    $("swQuick").onclick = () => { try { NATIVE.setQuick(!ex.quick); } catch {} renderSettings(); toast(ex.quick ? "أُخفي الإشعار الثابت" : "✓ الإشعار الثابت في شريط الإشعارات الآن"); };
    $("swFri").onclick = () => { try { NATIVE.setFriday(!ex.friday); } catch {} renderSettings(); toast(ex.friday ? "أُوقف تذكير الجمعة" : "🕌 سيصلك تذكير ليلة الجمعة ويومها"); };
    try { $("verTxt").textContent = `الإصدار ${NATIVE.appVersion()} · يتحقق تلقائيًا عند فتح التطبيق`; } catch {}
  }
}
function setNudge(on, every = +$("nudgeSeg").dataset.every || 30) {
  const [fh, fm] = ($("nudgeFrom").value || "08:00").split(":").map(Number);
  const [th, tm] = ($("nudgeTo").value || "23:00").split(":").map(Number);
  try { NATIVE.setNudge(on, every, fh, fm, th, tm); } catch {}
  renderSettings();
  toast(on ? `🔔 تذكير كل ${every === 60 ? "ساعة" : every === 120 ? "ساعتين" : every + " دقيقة"} من ${pad(fh)}:${pad(fm)} إلى ${pad(th)}:${pad(tm)}` : "أُوقف التذكير المتكرر");
}
$("swNudge").onclick = () => setNudge(!$("swNudge").classList.contains("on"));
$("nudgeFrom").onchange = $("nudgeTo").onchange = () => setNudge(true);
$("updBtn").onclick = () => { try { NATIVE.checkUpdate(); toast("جارٍ التحقق من التحديثات…"); } catch {} };
window.onUpdateStatus = msg => toast(msg);
function setReminder(on) {
  const [h, m] = ($("remTime").value || "20:00").split(":").map(Number);
  try { NATIVE.setReminder(on, h, m); } catch {}
  renderSettings(); toast(on ? `🔔 التذكير كل يوم الساعة ${pad(h)}:${pad(m)}` : "أُوقف التذكير");
}
$("testSound").onclick = () => { try { NATIVE.testSound(); } catch {} };
$("swRem").onclick = () => setReminder(!$("swRem").classList.contains("on"));
$("remTime").onchange = () => setReminder(true);
$("openSettings").onclick = () => { renderSettings(); open("settings"); };
$("swVib").onclick = () => { S.set.vib = !S.set.vib; save(); renderSettings(); };
$("swSnd").onclick = () => { S.set.snd = !S.set.snd; save(); renderSettings(); if (S.set.snd) tick(false); };
$("exportBtn").onclick = () => {
  if (NATIVE) { NATIVE.saveFile(`salawat-${todayKey()}.json`, JSON.stringify(S)); return; }
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `salawat-${todayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("importBtn").onclick = () => $("importFile").click();
// قراءة النسخة الاحتياطية بتسامح: تُزال العلامات الزائدة، ويُقصّ ما بعد آخر قوس إن بقيت بقايا من ملف قديم
function parseBackup(t) {
  t = String(t || "").replace(/^\uFEFF/, "").trim();
  if (!t) throw "empty";
  const tryP = x => { try { let d = JSON.parse(x); if (typeof d === "string") d = JSON.parse(d); if (d && d.full && !d.days) d = JSON.parse(d.full); return d && typeof d === "object" && d.days ? d : null; } catch { return null; } };
  let d = tryP(t); if (d) return d;
  const st = t.indexOf("{");
  for (let j = t.lastIndexOf("}"); j > st && st >= 0; j = t.lastIndexOf("}", j - 1)) { d = tryP(t.slice(st, j + 1)); if (d) return d; }
  throw "bad";
}
$("importFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = parseBackup(await f.text());
    S = Object.assign(fresh(), d); S.set = Object.assign(fresh().set, d.set); S.niyya = Object.assign(fresh().niyya, d.niyya);
    syncTreasures(); save(); applyTheme(); renderAll(); renderSettings();
    toast(`تمت الاستعادة ✓ ${AR(total())} صلاة`);
  } catch (err) { toast(err === "empty" ? "الملف فارغ — يبدو أن الحفظ لم يكتمل" : "هذا الملف ليس نسخة احتياطية من صلوات"); }
  e.target.value = "";
};
$("resetBtn").onclick = () => {
  if (!confirm("سيُمسح كل ما سجّلته (السلسلة والكنوز والأذكار). هل أنت متأكد؟")) return;
  S = fresh(); save(); renderAll(); renderSettings(); toast("مُسحت البيانات");
};

// ---------- صلوات الويدجت ----------
// ما ضغطه المستخدم على الويدجت وهو خارج التطبيق يُضاف هنا، فتظهر مكافأة المئة كالمعتاد
function pullPending() {
  if (!NATIVE) return;
  if (typeof snPull === "function") snPull();
  let p = {}; try { p = JSON.parse(NATIVE.takePending() || "{}"); } catch {}
  const tk = todayKey(); let any = false;
  for (const [d, n] of Object.entries(p)) {
    if (!(n > 0)) continue; any = true;
    if (d === tk) { add(n, null, "widget"); continue; }
    S.days[d] = (S.days[d] || 0) + n;
    (S.log[d] = S.log[d] || []).push({ n, t: Date.now(), src: "widget" });
    const h = Math.floor(S.days[d] / 100), g = S.rewarded[d] || 0;
    if (h > g) { S.treasures += h - g; S.rewarded[d] = h; }
  }
  if (any) { save(); renderAll(); checkBadges(); }
}

// ---------- التنقل ----------
try { syncTreasures(); } catch {}
const RENDER = { home: renderHome, sira: () => renderSira(), streak: renderStreak, treasures: renderTreasures, adhkar: renderAdhkar, virtues: renderVirtues };
let curView = "home";
function go(v) {
  curView = v;
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  RENDER[v](); scrollTo({ top: 0 });
  if (location.hash.slice(1) !== v) history.replaceState(null, "", v === "home" ? location.pathname + location.search : location.pathname + "#" + v);
}
document.querySelectorAll("nav button").forEach(b => b.onclick = () => go(b.dataset.v));
window.onBackupSaved = ok => toast(ok ? "✓ حُفظت النسخة الاحتياطية" : "لم تُحفظ النسخة");
// زر الرجوع في أندرويد: يغلق النافذة المفتوحة، أو يعود للرئيسية
window.onNativeBack = () => {
  const sh = [...document.querySelectorAll(".sheet.on")].pop(); // الأعلى أولًا
  if (sh) { close(sh); return true; }
  if (curView !== "home") { go("home"); return true; }
  return false;
};
// فتح قسم من خارج الصفحة (من الويدجت)
window.openPart = w => { if (w === "sunan") { siraView = "sunan"; snView = "path"; snCh = null; $("sirTabs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.v === "sunan")); go("sira"); } else if (w === "niyya") { go("home"); renderNiyyat(); open("nSheet"); } else if (RENDER[w]) go(w); };
function renderAll() { renderHome(); if (curView !== "home") RENDER[curView](); }

// يتجدد العرض عند الرجوع للتطبيق أو بعد منتصف الليل
let lastKey = todayKey();
document.addEventListener("visibilitychange", () => { if (!document.hidden) { lastKey = todayKey(); pullPending(); renderAll(); } });
setInterval(() => { if (todayKey() !== lastKey) { lastKey = todayKey(); renderAll(); } }, 30000);

// ---------- التثبيت ----------
let deferred;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; $("install").classList.add("on"); });
$("installBtn").onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $("install").classList.remove("on"); };
// بطاقة تحميل التطبيق: لا تظهر داخل التطبيق، ولا بعد إخفائها أو تثبيت الموقع على الشاشة
const IN_APP = !!NATIVE || /SalawatApp/.test(navigator.userAgent);
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
$("apkBanner").hidden = IN_APP || standalone || !/Android/i.test(navigator.userAgent) || localStorage.getItem("apk-hide") === "1";
$("apkX").onclick = () => { localStorage.setItem("apk-hide", "1"); $("apkBanner").hidden = true; };
if (!NATIVE && "serviceWorker" in navigator) addEventListener("load", () => Promise.resolve());

renderHome();
if (NATIVE) { save(); pullPending(); try { NATIVE.setFeedItems(JSON.stringify(FEED.map(x => ({ c: x.c, h: x.h, t: x.t, s: x.s || "" })))); } catch {} }
// نبدأ بالرئيسية، ثم ننتقل إلى القسم المطلوب بعد تحميل كل شيء
{ const h0 = location.hash.slice(1); go("home"); if (h0 && h0 !== "home" && RENDER[h0]) setTimeout(() => go(h0), 0); }
checkBadges();

// ---------- استمع وردّد ----------
const VOICES = [
  { id: "notif", name: "اللهم صلِّ وسلِّم على نبينا محمد ﷺ — صوت الإشعار", f: "audio/salli.mp3", t: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ" },
  { id: "v2", name: "اللهم صلِّ وسلِّم وبارك على سيدنا محمد وعلى آله وصحبه", f: "audio/salli2.mp3", t: "اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ" },
  { id: "fahad", name: "اللهم صلِّ وسلِّم على نبينا محمد ﷺ — بصوت آخر", f: "audio/fahad.mp3", t: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ" },
  { id: "ahmad", name: "صلى الله عليه وسلم… اللهم صلِّ على سيدنا محمد", f: "audio/ahmad.mp3", t: "صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ… اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ" },
  { id: "mohamed", name: "اللهم صلِّ وسلِّم وبارك على نبينا محمد", f: "audio/mohamed.mp3", t: "اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ" },
  { id: "faisal", name: "الصلاة الإبراهيمية: اللهم صلِّ على محمد وعلى آل محمد…", f: "audio/faisal.mp3", t: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ" }
];
const LP = { audio: new Audio(), on: false, n: 0, timer: 0, lock: null };
LP.audio.preload = "auto";
const lTarget = () => S.set.lRep; // 0 = متواصل
function renderListen() {
  const v = VOICES.find(x => x.id === S.set.lVoice) || VOICES[0], T = lTarget();
  $("lText").textContent = v.t;
  $("lCount").textContent = AR(LP.n);
  $("lOf").textContent = T ? `من ${AR(T)}` : "تكرار متواصل حتى تُوقفه";
  $("lBar").style.width = T ? Math.min(100, LP.n / T * 100) + "%" : "0";
  $("lPlay").textContent = LP.on ? "■ إيقاف" : (LP.n && T && LP.n >= T ? "↻ أعِد" : "▶ ابدأ");
  $("lPlay").classList.toggle("playing", LP.on);
  const pick = (el, vals, cur, fmt, set) => { el.innerHTML = ""; vals.forEach(x => { const b = document.createElement("button"); b.textContent = fmt(x); b.classList.toggle("on", x === cur);
    b.onclick = () => { set(x); save(); renderListen(); }; el.appendChild(b); }); };
  pick($("lVoice"), VOICES.map(x => x.id), v.id, id => VOICES.find(x => x.id === id).name, x => { S.set.lVoice = x; LP.audio.src = ""; if (!LP.on) lPlayOnce(); });
  const reps = [1, 10, 33, 100, 0];
  pick($("lRep"), reps, reps.includes(T) ? T : -1, x => x ? AR(x) : "∞ متواصل", x => { S.set.lRep = x; $("lCustom").value = ""; });
  if (!reps.includes(T)) $("lCustom").value = T;
  pick($("lGap"), [0, 1, 3, 5], S.set.lGap, x => x ? `${AR(x)} ث` : "بلا فاصل", x => S.set.lGap = x);
  $("lCountIt").checked = !!S.set.lCount;
}
function lPlayOnce() {
  const v = VOICES.find(x => x.id === S.set.lVoice) || VOICES[0];
  if (!LP.audio.src.endsWith(v.f)) LP.audio.src = v.f;
  LP.audio.currentTime = 0;
  LP.audio.play().catch(() => lStop());
}
function lStart() {
  if (lTarget() && LP.n >= lTarget()) LP.n = 0;
  LP.on = true; lPlayOnce(); renderListen();
  try { navigator.wakeLock && navigator.wakeLock.request("screen").then(l => LP.lock = l).catch(() => {}); } catch {}
}
function lStop() {
  LP.on = false; clearTimeout(LP.timer); LP.audio.pause();
  try { LP.lock && LP.lock.release(); } catch {} LP.lock = null;
  renderListen();
}
LP.audio.addEventListener("ended", () => {
  if (!LP.on) return;
  LP.n++;
  if (S.set.lCount) add(1, null, "listen");
  const T = lTarget();
  if (T && LP.n >= T) { lStop(); toast(`تقبّل الله ✓ ${AR(LP.n)} صلاة`); if (S.set.vib) try { NATIVE ? NATIVE.vibrate(true) : navigator.vibrate && navigator.vibrate([40, 60, 80]); } catch {} return; }
  renderListen();
  LP.timer = setTimeout(() => LP.on && lPlayOnce(), S.set.lGap * 1000);
});
$("lPlay").onclick = () => LP.on ? lStop() : lStart();
$("lCustom").oninput = e => { const n = Math.max(0, Math.min(10000, parseInt(e.target.value) || 0)); if (n) { S.set.lRep = n; save(); renderListen(); } };
$("lCountIt").onchange = e => { S.set.lCount = e.target.checked; save(); };
// ---------- السيرة النبوية ----------
function siraSt() {
  const s = S.sira = S.sira || {};
  ["read", "pos", "sec", "maj", "rd"].forEach(k => s[k] = s[k] || {});
  return s;
}
const fmtT = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
const eraOf = id => (SIRA_ERAS.find(e => e.id === id) || {}).t || "";
const ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
const majName = m => "المجلس " + (m <= 10 ? ORD[m - 1] : AR(m));
const curMaj = () => Math.min(MJN, Math.floor((siraSt().pos.tahdhib || 0) / MJ) + 1);
// دقائق الوِرد اليوم: الاستماع، أو قراءة حلقة تُتمّه
function wirdMin(k = todayKey()) { const s = siraSt(); return s.rd[k] ? WIRD : Math.min(WIRD, Math.floor((s.sec[k] || 0) / 60)); }
function wirdStreak() { let n = 0, d = new Date(); if (wirdMin(keyOf(d)) < WIRD) d.setDate(d.getDate() - 1); while (wirdMin(keyOf(d)) >= WIRD) { n++; d.setDate(d.getDate() - 1); } return n; }
function shamsa(g, n, r1, r2, c) {
  let h = ""; for (let i = 0; i < n; i++) { const a = i * 360 / n; h += `<path d="M${c} ${c - r2} L${c + 7} ${c - r1} L${c} ${c - r1 + 10} L${c - 7} ${c - r1}Z" transform="rotate(${a} ${c} ${c})"/>`; }
  g.innerHTML = `<g fill="color-mix(in srgb,var(--gold) 70%,transparent)">${h}</g><circle cx="${c}" cy="${c}" r="${r1 - 4}" fill="none" stroke="var(--gold)" stroke-opacity=".5"/><circle cx="${c}" cy="${c}" r="${r1 - 12}" fill="none" stroke="var(--gold)" stroke-opacity=".25" stroke-dasharray="2 4"/>`;
}
function setArc(el, v) { el.style.strokeDasharray = `${Math.max(0, Math.min(100, v))} 100`; el.style.opacity = v > 0 ? 1 : 0; }

function renderSiraHome() {
  if (!$("openSira")) return;
  const m = wirdMin(), done = m >= WIRD, nx = nextEp();
  setArc($("shArc"), m / WIRD * 100);
  $("shMaj").textContent = done ? "أتممت وِرد اليوم ✓" : `الحلقة ${AR(nx.id)}: ${nx.h}`;
  $("siraSub").textContent = done ? "بارك الله فيك، تابع إن شئت" : m ? `استمعت ${AR(m)} من ${AR(WIRD)} دقيقة` : "اقرأها أو شاهدها أو استمع ربع ساعة";
  $("openSira").classList.toggle("done", done);
}
let siraView = "path";
function renderSira() {
  const st = siraSt(), m = wirdMin(), ws = wirdStreak(), nx = nextEp(), nd = SIRA.filter(x => epDone(x, st)).length;
  shamsa($("shamsaG"), 16, 50, 58, 60);
  setArc($("wArc"), m / WIRD * 100); $("wMin").textContent = AR(m);
  $("wEra").textContent = (SIRA_ERAS.find(e => e.id === nx.era) || {}).t || ""; $("wEp").textContent = `الحلقة ${AR(nx.id)}: ${nx.h}`;
  $("wGo").textContent = m >= WIRD ? "✓ أتممت وِرد اليوم — تابع" : (st.watch || {})[nx.id] ? "▶ تابع الحلقة" : "▶ ابدأ الحلقة";
  $("wStreak").textContent = ws ? `🔥 ${AR(ws)} ${ws === 1 ? "يوم" : "أيام"} متتالية` : "";
  document.querySelector(".wird").classList.toggle("done", m >= WIRD);
  $("wBook").style.width = (nd / SIRA.length * 100) + "%"; $("wBookT").textContent = `ختمت ${AR(nd)} من ${AR(SIRA.length)} حلقة`;
  fBox($("siraFaida"), fIdx != null ? SIRA_FAWAID[fIdx] : fOfDay(), true);
  // المسار: الحلقات محطات على طريق بمراحله الأربع، ومع كل مرحلة خرائطها
  const L = $("siraList"); L.innerHTML = "";
  $("v-sira").classList.toggle("snmode", siraView === "sunan");
  if (siraView === "sunan") { renderSunan(L); return; }
  let k = 0;
  SIRA_ERAS.forEach(er => {
    const eps = SIRA.filter(x => x.era === er.id); if (!eps.length) return;
    const h = document.createElement("div"); h.className = "erahd"; h.innerHTML = "<b></b><small></small>";
    h.querySelector("b").textContent = er.t; h.querySelector("small").textContent = `ختمت ${AR(eps.filter(x => epDone(x, st)).length)} من ${AR(eps.length)}`; L.appendChild(h);
    const em = eraMaps(er.id); if (em) L.appendChild(em);
    const path = document.createElement("div"); path.className = "spath";
    eps.forEach(x => {
      const e = document.createElement("button"), dn = epDone(x, st);
      e.className = "pst " + (k++ % 2 ? "l" : "r") + (dn ? " done" : "") + (x.id === nx.id ? " cur" : "");
      e.innerHTML = `<span class="pc">${dn ? "✓" : AR(x.id)}</span><span class="pt"><b></b><small></small></span>`;
      e.querySelector("b").textContent = x.h; e.querySelector("small").textContent = epMarks(x, st) || (x.id === nx.id ? "محطتك التالية" : "");
      e.onclick = () => openEp(x.id); path.appendChild(e);
    });
    L.appendChild(path);
  });
  renderSiraHome();
}
// الحلقة مختومة: بزر «ختمت الحلقة»، أو بمشاهدتها كاملة، أو بسماع كل ما يقابلها
function epDone(x, st = siraSt()) { return !!((st.done || {})[x.id] || (st.seen || {})[x.id] || epHeard(x, "dhilal") || epHeard(x, "shaj")); }
function nextEp() { const st = siraSt(); return SIRA.find(x => !epDone(x, st)) || SIRA[SIRA.length - 1]; }
// صوت الحلقة: «في ظلال السيرة» حيث وُجد، ثم دروس الشيخ محمد سيد حاج
function epAudio(x, pref) { if (pref === "read") return null; const m = pref === "shaj" || !x.dh ? (x.sh ? "shaj" : null) : "dhilal"; if (!m) return null; const [a, b] = m === "dhilal" ? x.dh : x.sh; return { m, a, b }; }
const headOf = p => { const h = p.split(/[،.:؛]/)[0].trim(); return h.length > 46 ? h.slice(0, 44).replace(/\s\S*$/, "") + "…" : h; };
// فهرس الحلقة: محطاتها بالترتيب مع موضع كل محطة في الصوت
function epStations(x, pref) {
  const au = epAudio(x, pref); if (!au) return x.t.map((p, k) => ({ t: headOf(p), p: k }));
  const S = SERIES[au.m], eps = S.eps.slice(au.a - 1, au.b), out = []; let off = 0;
  if (eps.length >= 2) eps.forEach((e, k) => { out.push({ t: e[1].replace(/^[\d\s\-–_.]+/, ""), i: au.a - 1 + k, at: 0, off }); off += e[2]; });
  else { // درس واحد طويل: محطاته من فقرات الحلقة، موزّعة على مدته تقريبًا
    const e = eps[0], L = x.t.reduce((t, p) => t + p.length, 0); let c = 0;
    x.t.forEach(p => { const at = Math.floor(c / L * e[2]); out.push({ t: headOf(p), i: au.a - 1, at, off: at }); c += p.length; });
  }
  return out;
}
// علامات الختم: قراءة، مشاهدة، سماع كل ما يقابل الحلقة
function epHeard(x, m) { const r = m === "dhilal" ? x.dh : x.sh; if (!r) return false; const hd = (siraSt().heard || {})[m] || {}; for (let i = r[0]; i <= r[1]; i++) if (!hd[i]) return false; return true; }
function epMarks(x, st) {
  const a = []; if (st.read[x.id]) a.push("✓ قُرئت"); if ((st.seen || {})[x.id]) a.push("✓ شوهدت");
  if (epHeard(x, "dhilal")) a.push("✓ سُمعت (الظلال)"); if (epHeard(x, "shaj")) a.push("✓ سُمع الشرح");
  return a.join(" · ");
}
let epCur = 1;
function openEp(id) {
  const x = SIRA.find(e => e.id === id); if (!x) return; epCur = id;
  const st = siraSt();
  $("spEra").textContent = eraOf(x.era); { const mk = epMarks(x, st); $("spNo").textContent = `الحلقة ${AR(x.id)} من ${AR(SIRA.length)}${mk ? " · " + mk : ""}`; } $("spT").textContent = x.h;
  $("spText").innerHTML = ""; x.t.forEach(p => { const e = document.createElement("p"); e.textContent = p; $("spText").appendChild(e); });
  $("spSrc").textContent = "المصدر: " + x.s;
  const wp = (st.watch || {})[x.id], au = epAudio(x);
  $("spWatch").querySelector("b").textContent = wp ? "تابع المشاهدة" : "شاهد";
  $("spWatch2").hidden = !SIRA_CLIPS[id]; $("spWatch2").textContent = "أو شاهدها قراءةً مصوّرة بنص الحلقة المكتوب";
  // استمع: الرواية القصصية أو الشرح والدروس
  const lst = [];
  if (x.dh) lst.push(["dhilal", x.dh, "🎙 الرواية القصصية", "«في ظلال السيرة»"]);
  if (x.sh) lst.push(["shaj", x.sh, "📚 الشرح والدروس", "الشيخ محمد سيد حاج"]);
  $("spListen").innerHTML = ""; $("spListen").hidden = true; $("spListenBtn").classList.remove("on");
  lst.forEach(([m, [a, b], name, by]) => {
    const S2 = SERIES[m], eps = S2.eps.slice(a - 1, b), mins = Math.round(eps.reduce((t, e) => t + e[2], 0) / 60);
    const e = document.createElement("button"); e.className = "splisten";
    e.innerHTML = `<b></b><small></small>`; e.querySelector("b").textContent = name;
    e.querySelector("small").textContent = `${by} · ${a === b ? eps[0][1] : `${AR(b - a + 1)} ${m === "shaj" ? "دروس" : "حلقات"}`} · ${mins >= 60 ? Math.round(mins / 6) / 10 + " ساعة" : AR(mins) + " دقيقة"}`;
    e.onclick = () => playSeries(m, a, b); $("spListen").appendChild(e);
  });
  // فهرس الحلقة
  const sts = epStations(x), O = $("spOutline"); O.innerHTML = "";
  $("spOutN").textContent = au ? `${AR(sts.length)} محطات · اضغط محطة لتشاهد منها` : "";
  sts.forEach((t, k) => { const li = document.createElement("li"); li.textContent = t.t; li.onclick = () => au ? watchEp(id, null, k) : $("spText").children[t.p]?.scrollIntoView({ behavior: "smooth", block: "center" }); O.appendChild(li); });
  // فهرس المقطع الصوتي المختار: محطاته من كلامه المفرَّغ
  if (SIRA_CLIPS[id]) clipLoad(id).then(c => { if (!c || epCur !== id) return; O.innerHTML = ""; $("spOutN").textContent = `${AR(c.ch.length)} محطات · ${c.h} · اضغط محطة لتشاهد منها`;
    c.ch.forEach(([, t], k) => { const li = document.createElement("li"); li.textContent = t; li.onclick = () => watchEp(id, null, k); O.appendChild(li); }); });
  // خريطة الحلقة
  const mk = EP_MAP[id] || "hijaz"; $("spMapT").textContent = MAPS[mk].t;
  $("spMap").innerHTML = mapFor(mk, x.h + " " + x.t.join(" ")); $("spMap").onclick = () => openMap(mk, x.h + " " + x.t.join(" "));
  const fe = SIRA_FAWAID.filter(f => f.e === id); $("spFaida").hidden = !fe.length;
  if (fe.length) fBox($("spFaida"), fe[0], false);
  const dn = !!(st.done || {})[id]; $("spDone").classList.toggle("on", epDone(x, st)); $("spDone").textContent = epDone(x, st) ? (dn ? "✓ مختومة — اضغط للإلغاء" : "✓ مختومة") : "✓ ختمت الحلقة";
  $("spPrev").disabled = id <= 1; $("spNext").disabled = id >= SIRA.length;
  open("spSheet"); $("spSheet").querySelector(".box").scrollTop = 0;
  // نص القراءة مطويّ خلف زر، ويُحتسب مقروءًا بعد لحظات من فتحه
  clearTimeout(openEp.t); rdShow(id, !!S.set.rdOpen);
}
function rdShow(id, on) {
  $("spText").hidden = !on; $("spSrc").hidden = !on; $("spReadT").textContent = on ? "📖 إخفاء نص الحلقة" : "📖 اقرأ نص الحلقة";
  clearTimeout(openEp.t); if (!on) return;
  openEp.t = setTimeout(() => {
    const st = siraSt(), k = todayKey(), was = wirdMin() >= WIRD;
    st.read[id] = 1; st.rd[k] = 1; save(); renderSira(); checkQuests();
    if (!was) toast("🤍 أتممت وِرد السيرة اليوم");
  }, 8000);
}
$("spRead").onclick = () => $("spReadT").scrollIntoView({ behavior: "smooth", block: "start" });
$("spListenBtn").onclick = () => { const h = !$("spListen").hidden; $("spListen").hidden = h; $("spListenBtn").classList.toggle("on", !h); };
$("spDone").onclick = () => {
  const st = siraSt(); st.done = st.done || {};
  if (st.done[epCur]) delete st.done[epCur]; else if (!epDone(SIRA.find(e => e.id === epCur), st)) { st.done[epCur] = 1; toast("✓ ختمت الحلقة، تقبّل الله منك"); }
  save(); renderSira(); openEp(epCur);
};
$("wGo").onclick = () => openEp(nextEp().id);
$("openSira").onclick = () => go("sira");
if ($("goTreasures2")) $("goTreasures2").onclick = () => go("treasures");
$("wPlay").onclick = () => openAudio(false, "book");
$("wDhilal").onclick = () => openAudio(false, "dhilal");
$("wShaj").onclick = () => openAudio(false, "shaj");
$("spPrev").onclick = () => openEp(epCur - 1);
$("spNext").onclick = () => openEp(epCur + 1);
$("spShare").onclick = () => { const x = SIRA.find(e => e.id === epCur); shareText(`${x.h}\n\n${x.t.join("\n\n")}\n\n— من تطبيق صلوات ﷺ`); };
$("spWatch").onclick = () => watchEp(epCur);
$("spReadT").onclick = () => { const on = $("spText").hidden; S.set.rdOpen = on; save(); rdShow(epCur, on); if (on) $("spText").scrollIntoView({ behavior: "smooth", block: "start" }); };
$("spWatch2").onclick = () => watchEp(epCur, "read");

// ----- الاستماع: «تهذيب سيرة ابن هشام» مجالسَ، و«في ظلال السيرة» و«السيرة كاملة» حلقاتٍ، مع التنزيل للاستماع دون إنترنت -----
const SERIES = { dhilal: Object.assign(DHILAL, { bps: 4030 }), shaj: Object.assign(SHAJ, { bps: 8000 }) };
const AU = new Audio(); AU.preload = "none";
let auRate = 1, auLast = null, auSaved = 0, auMode = "book", serI = 0, serStop = null, auObj = null;
const SER = () => SERIES[auMode], serEp = i => SER().eps[i];
const serUrl = (m, i) => SERIES[m].base + encodeURIComponent(SERIES[m].eps[i][0]) + ".mp3";
const serPart = (m, i) => { let p = SERIES[m].parts[0]; SERIES[m].parts.forEach(x => { if (i + 1 >= x[0]) p = x; }); return p[1]; };
function serSt(m) { const st = siraSt(); st.ser = st.ser || {}; st.heard = st.heard || {};
  if (st.dh && !st.ser.dhilal) { st.ser.dhilal = st.dh; st.heard.dhilal = st.dhd || {}; delete st.dh; delete st.dhd; }
  st.ser[m] = st.ser[m] || { i: 0, t: 0 }; st.heard[m] = st.heard[m] || {}; return st; }

// ----- التنزيل: يُحفظ الصوت على الجهاز في ذاكرة التطبيق -----
const DLC = "sira-audio-v1", dlHave = new Set(), dlQ = [];
let dlBusy = false, dlCur = null, dlAbort = null, dlPaused = false, dlStop = null;
const fmtMB = b => b >= 1e9 ? (b / 1e9).toFixed(1) + " غ.ب" : Math.max(1, Math.round(b / 1e6)) + " م.ب";
const estSize = (m, i) => m === "book" ? 276.6e6 : SERIES[m].eps[i][2] * (ALT[serUrl(m, i)] ? 4100 : SERIES[m].bps);
// روابط بديلة لنفس التسجيل، تُجرَّب بالترتيب إن تعذّر الأول
const ALT = {};
Object.keys(SERIES).forEach(m => { const A = SERIES[m].alts; if (A) SERIES[m].eps.forEach((_, i) => { ALT[serUrl(m, i)] = A.map(f => f(i)).filter(Boolean); }); });
// النسخة البديلة أولًا (تعمل حيث تتعذّر الأولى)، والأصلية احتياطًا
const urlsOf = u => [...(ALT[u] || []), u];
const itemUrl = (m, i) => m === "book" ? BK.url : serUrl(m, i);
// على أندرويد: التنزيل أصليّ داخل التطبيق (أثبت من المتصفح) ويُخدم من ذاكرة الجهاز
const NDL = !!(window.AndroidBridge && AndroidBridge.dlStart), NDL_PRE = "https://appassets.androidplatform.net/sira/", dlKeyOf = {};
let dlNativeRes = null;
function dlAllUrls() { const a = [BK.url]; Object.keys(SERIES).forEach(m => SERIES[m].eps.forEach((_, i) => a.push(serUrl(m, i)))); return a; }
window.dlNativeEv = (u, st, got, total) => {
  if (!dlCur || dlCur.u !== u) return;
  if (total > 0) dlCur.total = total; dlCur.got = got;
  if (st === "progress") { dlCur.retry = 0; dlUI(dlCur.total ? got / dlCur.total : 0); return; }
  if (st === "retry") { dlCur.retry = (dlCur.retry || 0) + 1; dlUI(); return; }
  const r = dlNativeRes; dlNativeRes = null; r && r(st);
};
async function dlInit() {
  if (NDL) {
    try { const have = new Set(JSON.parse(AndroidBridge.dlList())); dlAllUrls().forEach(u => { const k = AndroidBridge.dlKey(u); dlKeyOf[u] = k; if (have.has(k)) dlHave.add(u); }); } catch {}
    if ($("auSheet").classList.contains("on")) { renderAuList(); auUI(); }
    return;
  }
  if (!("caches" in window)) return;
  try { const c = await caches.open(DLC); (await c.keys()).forEach(r => dlHave.add(r.url)); } catch {}
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
  if ($("auSheet").classList.contains("on")) { renderAuList(); auUI(); }
}
function dlAdd(items, quiet) {
  if (!NDL && !("caches" in window)) { toast("التنزيل غير مدعوم هنا"); return; }
  let n = 0; items.forEach(([m, i]) => { const u = itemUrl(m, i); if (!dlHave.has(u) && !dlQ.some(q => q.u === u) && (!dlCur || dlCur.u !== u)) { dlQ.push({ m, i, u }); n++; } });
  if (!n) { if (!quiet) toast("✓ محفوظة على جهازك"); return; }
  if (!quiet) toast(`⬇ ${dlPaused ? "أُضيف إلى قائمة التنزيل (موقوف مؤقتًا)" : `بدأ تنزيل ${AR(n)} ${n === 1 ? "تسجيل" : "تسجيلات"}`}`); dlUI(); dlRun();
}
async function dlRun() {
  if (dlBusy || dlPaused) return; dlBusy = true;
  while (dlQ.length && !dlPaused) {
    dlCur = dlQ.shift(); const c = dlCur; c.parts = c.parts || []; c.got = c.got || 0; dlUI(c.total ? c.got / c.total : 0);
    if (NDL) {
      const st = await new Promise(res => { dlNativeRes = res; try { if (AndroidBridge.dlStart2) AndroidBridge.dlStart2(c.u, urlsOf(c.u).join("\n")); else AndroidBridge.dlStart(c.u); } catch { res("error"); } });
      if (st === "done") { dlHave.add(c.u); if (!dlKeyOf[c.u]) dlKeyOf[c.u] = AndroidBridge.dlKey(c.u); }
      else if (dlStop === "cancel") { dlQ.length = 0; break; }
      else if (dlStop === "pause" || st === "paused") { dlQ.unshift(c); break; }
      else { dlQ.unshift(c); dlPaused = true; c.err = String(st).replace(/^error:?/, "").trim(); toast(navigator.onLine === false ? "انقطع الاتصال، التنزيل موقوف: اضغط «استئناف» حين يعود" : "تعذّر التنزيل بعد عدة محاولات، اضغط «استئناف» ليكمل من حيث توقف"); break; }
      if ($("auSheet").classList.contains("on")) renderAuList();
      continue;
    }
    try {
      dlAbort = new AbortController();
      const us = urlsOf(c.u); c.ui = c.ui || 0; let r;
      for (;;) {
        try { r = await fetch(us[c.ui], { mode: "cors", signal: dlAbort.signal, headers: c.got ? { Range: `bytes=${c.got}-` } : {} }); if (r.ok) break; } catch (e) { if (e && e.name === "AbortError") throw e; }
        if (c.ui + 1 >= us.length) throw new Error("all failed"); c.ui++; c.parts = []; c.got = 0;
      }
      if (!r.ok) throw new Error(r.status);
      if (c.got && r.status !== 206) { c.parts = []; c.got = 0; }   // الخادم لم يقبل الاستئناف: يبدأ من جديد
      if (!c.total) c.total = (+r.headers.get("content-length") || 0) + c.got || estSize(c.m, c.i);
      const rd = r.body.getReader(); let last = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; c.parts.push(value); c.got += value.length; if (Date.now() - last > 400) { last = Date.now(); dlUI(c.got / c.total); } }
      const blob = new Blob(c.parts, { type: "audio/mpeg" });
      await (await caches.open(DLC)).put(c.u, new Response(blob, { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(blob.size) } }));
      dlHave.add(c.u); c.parts = null;
    } catch (e) {
      if (dlStop === "pause") { dlQ.unshift(c); break; }          // إيقاف مؤقت: يبقى ما نُزّل ويُستأنف من حيث توقف
      if (dlStop === "cancel") { dlQ.length = 0; break; }         // إلغاء نهائي
      dlQ.unshift(c); dlPaused = true;
      toast(navigator.onLine === false ? "انقطع الاتصال، التنزيل موقوف: اضغط «استئناف» حين يعود" : "تعذّر التنزيل، اضغط «استئناف» للمحاولة من جديد"); break;
    }
    if ($("auSheet").classList.contains("on")) renderAuList();
  }
  dlStop = null; dlBusy = false; dlAbort = null; if (!dlPaused) dlCur = null; dlUI(dlCur && dlCur.total ? dlCur.got / dlCur.total : 0);
  if ($("auSheet").classList.contains("on")) { renderAuList(); auUI(); }
}
function dlPause() { if (dlPaused) return; dlPaused = true; if (dlBusy && NDL) { dlStop = "pause"; AndroidBridge.dlStop(); } else if (dlBusy && dlAbort) { dlStop = "pause"; dlAbort.abort(); } dlUI(); toast("⏸ أُوقف التنزيل مؤقتًا"); }
function dlResume() { if (!dlPaused) return; dlPaused = false; toast("▶ يُستأنف التنزيل من حيث توقف"); dlRun(); dlUI(); }
function dlCancel() {
  if (!confirm("إلغاء التنزيل نهائيًا؟ ما اكتمل تنزيله يبقى محفوظًا.")) return;
  dlQ.length = 0; dlPaused = false;
  if (NDL && dlCur) { if (dlBusy) dlStop = "cancel"; AndroidBridge.dlCancel(dlCur.u); }
  else if (dlBusy && dlAbort) { dlStop = "cancel"; dlAbort.abort(); }
  dlCur = null; dlUI(); toast("✕ أُلغي التنزيل"); if ($("auSheet").classList.contains("on")) { renderAuList(); auUI(); }
}
function dlUI(p) {
  const b = $("dlBar"); if (!b) return;
  if (!dlCur && !dlQ.length) { b.hidden = true; return; }
  b.hidden = false; const left = dlQ.length;
  const pct = dlCur && dlCur.total > 0 ? ` · ${AR(Math.floor(dlCur.got / dlCur.total * 100))}٪` : "";
  b.querySelector("b").textContent = `${dlPaused ? "⏸ التنزيل موقوف مؤقتًا" : dlCur && dlCur.retry ? `↻ انقطع الاتصال، يُعاد المحاولة (${AR(dlCur.retry)})…` : "⬇ يُنزَّل للاستماع دون إنترنت"}${pct}${left ? ` · بقي ${AR(left)}` : ""}${dlPaused && dlCur && dlCur.err ? ` — السبب: ${dlCur.err}` : ""}`;
  if (p != null) b.querySelector("i").style.width = Math.round(p * 100) + "%";
  else if (dlCur && dlCur.total) b.querySelector("i").style.width = Math.round(dlCur.got / dlCur.total * 100) + "%";
  b.querySelector(".dlpr").textContent = dlPaused ? "▶ استئناف" : "⏸ إيقاف مؤقت";
  b.classList.toggle("paused", dlPaused);
}
async function dlDeleteAll() {
  if (!confirm("حذف كل التسجيلات المنزّلة من جهازك؟")) return;
  dlQ.length = 0; dlPaused = false; if (dlAbort) { dlStop = "cancel"; dlAbort.abort(); } dlCur = null; dlUI(); if (NDL) { if (dlBusy) dlStop = "cancel"; try { AndroidBridge.dlDeleteAll(); } catch {} } try { await caches.delete(DLC); } catch {} dlHave.clear(); toast("حُذفت التنزيلات"); renderAuList(); auUI();
}
async function srcFor(url) {
  if (!dlHave.has(url)) return urlsOf(url)[0];
  if (NDL && dlHave.has(url)) return NDL_PRE + (dlKeyOf[url] || AndroidBridge.dlKey(url)) + ".mp3";
  if (dlHave.has(url)) { try { const r = await (await caches.open(DLC)).match(url); if (r) { if (auObj) URL.revokeObjectURL(auObj); auObj = URL.createObjectURL(await r.blob()); return auObj; } } catch {} }
  return url;
}

let auUrl = "";
async function auSetSrc(url, pos) {
  AU.playbackRate = auRate;
  if (auUrl !== url || !AU.src || (dlHave.has(url) && !AU.src.startsWith("blob:") && !AU.src.startsWith(NDL_PRE))) {
    auUrl = url; AU.src = await srcFor(url); AU.load(); auAltTry = 0;
    // إن لم يستجب الخادم خلال 15 ثانية، جرّب النسخة البديلة
    const first = urlsOf(url)[0]; clearTimeout(auSetSrc.t); if (ALT[url] && AU.src === first) auSetSrc.t = setTimeout(() => { if (AU.src === first && AU.readyState === 0) AU.dispatchEvent(new Event("error")); }, 15000);
  }
  const go = () => { try { AU.currentTime = pos || 0; } catch {} };
  if (AU.readyState >= 1) go(); else AU.addEventListener("loadedmetadata", go, { once: true });
}
function auLoad(pos) { auMode = "book"; return auSetSrc(BK.url, pos); }
function serLoad(m, i, pos) { auMode = m; const st = serSt(m); serI = Math.max(0, Math.min(SERIES[m].eps.length - 1, i)); st.ser[m] = { i: serI, t: pos || 0 }; save(); return auSetSrc(serUrl(m, serI), pos || 0); }
function openAudio(play, mode) {
  shamsa($("auOrn"), 24, 102, 110, 110);
  mode = mode || auMode;
  if (mode === "book") { if (auMode !== "book" || !AU.src) auLoad(siraSt().pos.tahdhib || 0); }
  else if (auMode !== mode || !AU.src) { const st = serSt(mode); serLoad(mode, st.ser[mode].i, st.ser[mode].t); }
  serStop = null; renderAuList(); auUI(); dlUI(); open("auSheet");
  if (play && AU.paused) auToggle();
}
// يُشغّل حلقات سلسلةٍ مقابلةً لحلقةٍ من حلقات التطبيق
async function playSeries(m, a, b) { AU.pause(); await serLoad(m, a - 1, 0); serStop = b - 1; renderAuList(); auUI(); dlUI(); open("auSheet"); auToggle(); }
function auToggle() {
  if (AU.paused) { auToggle.want = 1; $("auPlay").textContent = "…"; AU.play().catch(() => { toast(navigator.onLine === false ? "لا يوجد اتصال — نزّل التسجيل ليُسمع دون إنترنت" : "تعذّر التشغيل، تأكّد من الاتصال بالإنترنت"); auUI(); }); }
  else AU.pause();
}
function renderAuList() {
  const L = $("auList"); L.innerHTML = "";
  $("auTabs").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.m === auMode));
  const st = siraSt();
  if (auMode === "book") {
    L.className = "majgrid"; $("auListT").textContent = "المجالس"; const cm = curMaj();
    for (let m = 1; m <= MJN; m++) {
      const e = document.createElement("button"); e.textContent = AR(m); e.className = (m === cm ? "on" : st.maj[m] ? "ok" : "");
      e.onclick = () => { st.pos.tahdhib = (m - 1) * MJ; save(); auLoad((m - 1) * MJ); renderAuList(); auUI(); if (AU.paused) auToggle(); };
      L.appendChild(e);
    }
    $("auSrc").href = BK.page; $("auBy2").textContent = "تهذيب: عبد السلام هارون";
    const have = dlHave.has(BK.url);
    $("auDl").innerHTML = have ? `<span class="ok">✓ الكتاب محفوظ على جهازك ويُسمع دون إنترنت</span>` : `<button class="pill" id="dlBook">⬇ نزّل الكتاب كاملًا للاستماع دون إنترنت (${fmtMB(estSize("book"))})</button>`;
    if (!have) $("dlBook").onclick = () => dlAdd([["book", 0]]);
  } else {
    const S2 = SER(), m = auMode, hd = serSt(m).heard[m];
    L.className = "dhlist"; $("auListT").textContent = `حلقات ${S2.t} (${AR(S2.eps.length)})`;
    S2.parts.forEach(([from, name], pi) => {
      const to = (S2.parts[pi + 1] || [S2.eps.length + 1])[0] - 1, ids = []; for (let i = from - 1; i < to; i++) ids.push(i);
      const det = document.createElement("details"); det.open = serI + 1 >= from && serI + 1 <= to;
      const heard = ids.filter(i => hd[i + 1]).length, saved = ids.filter(i => dlHave.has(serUrl(m, i))).length;
      const size = ids.filter(i => !dlHave.has(serUrl(m, i))).reduce((a, i) => a + estSize(m, i), 0);
      det.innerHTML = `<summary><b></b><small>${AR(from)}–${AR(to)} · سمعت ${AR(heard)}${saved ? ` · محفوظ ${AR(saved)}` : ""}</small></summary>
        <div class="dlrow">${saved === ids.length ? `<span class="ok">✓ المرحلة محفوظة دون إنترنت</span>` : `<button class="pill">⬇ نزّل المرحلة (${fmtMB(size)})</button>`}</div>`;
      det.querySelector("b").textContent = name;
      const db = det.querySelector(".dlrow button"); if (db) db.onclick = () => dlAdd(ids.filter(i => !dlHave.has(serUrl(m, i))).map(i => [m, i]));
      ids.forEach(i => {
        const [, t, len] = S2.eps[i], e = document.createElement("div"), sv = dlHave.has(serUrl(m, i));
        e.className = "les" + (i === serI ? " on" : "") + (hd[i + 1] ? " done" : "");
        e.innerHTML = `<button class="lp"><i>${AR(i + 1)}</i> </button><small>${Math.round(len / 60)} د</small><button class="ldl" aria-label="تنزيل">${sv ? "✓" : "⬇"}</button>`;
        e.querySelector(".lp").append(t);
        e.querySelector(".lp").onclick = () => { serStop = null; serLoad(m, i, 0).then(() => { renderAuList(); auUI(); if (AU.paused) auToggle(); }); };
        e.querySelector(".ldl").onclick = () => sv ? toast("✓ محفوظة على جهازك") : dlAdd([[m, i]]);
        det.appendChild(e);
      });
      L.appendChild(det);
    });
    $("auSrc").href = S2.page; $("auBy2").textContent = S2.by;
    const allLeft = S2.eps.map((_, i) => i).filter(i => !dlHave.has(serUrl(m, i)));
    $("auDl").innerHTML = allLeft.length ? `<button class="pill" id="dlAll">⬇ نزّل السلسلة كلها (${fmtMB(allLeft.reduce((a, i) => a + estSize(m, i), 0))})</button>` : `<span class="ok">✓ السلسلة كلها محفوظة دون إنترنت</span>`;
    if (allLeft.length) $("dlAll").onclick = () => dlAdd(allLeft.map(i => [m, i]));
    setTimeout(() => { const on = L.querySelector(".les.on"); on && on.scrollIntoView({ block: "center" }); }, 60);
  }
  $("auDl").insertAdjacentHTML("beforeend", dlHave.size ? `<button class="dldel" id="dlDel">حذف التنزيلات (${AR(dlHave.size)})</button>` : "");
  if (dlHave.size) $("dlDel").onclick = dlDeleteAll;
}
function auUI() {
  const st = siraSt();
  $("auPlay").textContent = AU.paused ? "▶" : "❚❚"; $("auRate").textContent = "×" + auRate;
  setArc($("auArc"), wirdMin() / WIRD * 100);
  const wl = `وِرد اليوم ${AR(wirdMin())}/${AR(WIRD)} دقيقة`;
  let saved;
  if (auMode === "book") {
    const t = AU.src && AU.readyState >= 1 ? AU.currentTime : (st.pos.tahdhib || 0);
    const m = Math.min(MJN, Math.floor(t / MJ) + 1), a = (m - 1) * MJ, b = Math.min(BK.len, m * MJ);
    $("auT").textContent = BK.t; $("auMaj").textContent = `${majName(m)} من ${AR(MJN)} · ${wl}`;
    $("auCur").textContent = fmtT(t - a); $("auDur").textContent = fmtT(b - a);
    if (!auUI.drag) $("auSeek").value = Math.round((t - a) / (b - a) * 1000);
    saved = dlHave.has(BK.url);
  } else {
    const [, title, len] = serEp(serI), d = AU.duration || len, t = AU.readyState >= 1 ? AU.currentTime : (serSt(auMode).ser[auMode].t || 0);
    $("auT").textContent = title; $("auMaj").textContent = `${SER().t} · ${auMode === "shaj" ? "الدرس" : "الحلقة"} ${AR(serI + 1)} · ${serPart(auMode, serI)} · ${wl}`;
    $("auCur").textContent = fmtT(t); $("auDur").textContent = fmtT(d);
    if (!auUI.drag) $("auSeek").value = Math.round(t / d * 1000);
    saved = dlHave.has(serUrl(auMode, serI));
  }
  $("auNote").textContent = saved ? "✓ محفوظ على جهازك — يُسمع دون إنترنت" : navigator.onLine === false ? "لا يوجد اتصال — نزّل التسجيلات لتُسمع دون إنترنت" : AU.paused ? "يُحفظ موضع توقّفك تلقائيًا" : "يُبثّ من أرشيف الإنترنت";
}
AU.addEventListener("timeupdate", () => {
  const st = siraSt(), t = AU.currentTime, k = todayKey();
  if (!AU.paused && auLast != null) {
    const d = t - auLast;
    if (d > 0 && d < 3) {
      const was = wirdMin(k) >= WIRD;
      st.sec[k] = (st.sec[k] || 0) + d / auRate;
      if (!was && wirdMin(k) >= WIRD) { save(); toast("🤍 أتممت وِرد السيرة اليوم، بارك الله فيك"); checkQuests(); renderSiraHome(); }
    }
  }
  auLast = t;
  if (auMode === "book") {
    const pm = Math.floor((st.pos.tahdhib || 0) / MJ) + 1, nm = Math.floor(t / MJ) + 1;
    if (nm - pm === 1) { st.maj[pm] = 1; renderAuList(); }
    st.pos.tahdhib = Math.floor(t);
    if (Math.abs(t - auSaved) > 10 || nm !== pm) { auSaved = t; save(); }
  } else {
    serSt(auMode).ser[auMode] = { i: serI, t: Math.floor(t) };
    if (Math.abs(t - auSaved) > 10) { auSaved = t; save(); }
  }
  auUI();
});
function auNative(on) {
  if (!on && window.auNoNative) { window.auNoNative = 0; return; }
  try { if (!window.AndroidBridge || !AndroidBridge.audioState) return;
    const t = auMode === "book" ? `${BK.t} — ${majName(curMaj())}` : serEp(serI)[1], sub = auMode === "book" ? "سيرة النبي ﷺ" : SER().t;
    AndroidBridge.audioState(t, sub, on, true); } catch {}
}
AU.addEventListener("play", () => auNative(true)); AU.addEventListener("pause", () => auNative(false));
AU.addEventListener("play", () => { auToggle.want = 0; auLast = AU.currentTime; auUI(); });
AU.addEventListener("pause", () => { auLast = null; save(); auUI(); renderSiraHome(); });
AU.addEventListener("seeking", () => { auLast = null; });
AU.addEventListener("waiting", () => $("auPlay").textContent = "…");
let auAltTry = 0;
AU.addEventListener("loadedmetadata", () => { auAltTry = 0; });
AU.addEventListener("error", () => {
  // جرّب الرابط البديل لنفس التسجيل قبل إظهار الخطأ
  const us = urlsOf(auUrl), cur = us.indexOf(AU.src);
  if (AU.src && !AU.src.startsWith("blob:") && !AU.src.startsWith(NDL_PRE) && cur >= 0 && cur + 1 < us.length && auAltTry < us.length) {
    auAltTry++; const want = auToggle.want || !AU.paused, pos = AU.currentTime || 0; AU.src = us[cur + 1]; AU.load();
    AU.addEventListener("loadedmetadata", () => { try { AU.currentTime = pos; } catch {} if (want) AU.play().catch(() => {}); }, { once: true });
    return;
  }
 if (AU.src && auToggle.want) toast(navigator.onLine === false ? "لا يوجد اتصال — نزّل التسجيل ليُسمع دون إنترنت" : "تعذّر تشغيل التسجيل، تأكّد من الاتصال بالإنترنت"); auToggle.want = 0; auUI(); });
AU.addEventListener("ended", () => {
  const st = siraSt();
  if (auMode === "book") { st.maj[MJN] = 1; st.pos.tahdhib = 0; save(); toast("🤍 أتممت الاستماع إلى السيرة كاملة، تقبّل الله منك"); renderAuList(); return; }
  serSt(auMode).heard[auMode][serI + 1] = 1;
  if (serStop != null && serI >= serStop) { serStop = null; save(); toast("✓ انتهى ما يقابل هذه الحلقة"); renderAuList(); auUI(); return; }
  if (serI < SER().eps.length - 1) serLoad(auMode, serI + 1, 0).then(() => AU.play().catch(() => {})); else save();
  renderAuList();
});
$("auPlay").onclick = auToggle;
$("auTabs").onclick = e => { const b = e.target.closest("button"); if (!b || b.dataset.m === auMode) return; AU.pause(); auUrl = ""; AU.removeAttribute("src"); openAudio(false, b.dataset.m); };
const auWin = () => { if (auMode !== "book") return [0, AU.duration || serEp(serI)[2]]; const m = curMaj(); return [(m - 1) * MJ, Math.min(BK.len, m * MJ)]; };
$("auSeek").oninput = () => { auUI.drag = 1; const [a, b] = auWin(); $("auCur").textContent = fmtT($("auSeek").value / 1000 * (b - a)); };
$("auSeek").onchange = () => { auUI.drag = 0; const [a, b] = auWin(), p = a + $("auSeek").value / 1000 * (b - a); if (auMode === "book") auLoad(p); else AU.currentTime = p; };
const auJump = s => { const cur = AU.currentTime || 0; if (auMode === "book") auLoad(Math.max(0, Math.min(BK.len - 1, (cur || siraSt().pos.tahdhib || 0) + s))); else AU.currentTime = Math.max(0, Math.min((AU.duration || 1e4) - 1, cur + s)); };
$("auF").onclick = () => auJump(30); $("auB").onclick = () => auJump(-30);
$("auRate").onclick = () => { const r = [1, 1.25, 1.5, 0.75]; auRate = r[(r.indexOf(auRate) + 1) % r.length]; AU.playbackRate = auRate; auUI(); };
if ("mediaSession" in navigator) {
  AU.addEventListener("play", () => { try { navigator.mediaSession.metadata = new MediaMetadata({ title: auMode === "book" ? `${BK.t} — ${majName(curMaj())}` : serEp(serI)[1], artist: auMode === "book" ? "صلوات ﷺ" : SER().t, album: "السيرة النبوية" }); } catch {} });
  try { navigator.mediaSession.setActionHandler("seekforward", () => auJump(30)); navigator.mediaSession.setActionHandler("seekbackward", () => auJump(-30)); } catch {}
}
dlInit();

// ----- فوائد السيرة: تُعرض وتُشارك نصًّا أو صورةً جميلة -----
let fIdx = null;
const fOfDay = () => SIRA_FAWAID[dayIndex(new Date()) % SIRA_FAWAID.length];
const fText = f => `${f.t}\n\n— ${f.s}\n\n— من فوائد السيرة النبوية · تطبيق صلوات ﷺ`;
function fBox(host, f, withNext) {
  host.innerHTML = `<div class="fhead"><span>✦ من فوائد السيرة</span>${withNext ? '<button class="fnext">فائدة أخرى ↻</button>' : ""}</div><p class="ft"></p><small class="fs"></small>
  <div class="fbtn"><button class="pill gold fimg">🖼 شارك صورة</button><button class="pill ftxt">مشاركة نص ↗</button></div>`;
  host.querySelector(".ft").textContent = f.t; host.querySelector(".fs").textContent = f.s;
  host.querySelector(".fimg").onclick = () => shareFaida(f);
  host.querySelector(".ftxt").onclick = () => shareText(fText(f));
  const nx = host.querySelector(".fnext"); if (nx) nx.onclick = () => { fIdx = ((fIdx ?? SIRA_FAWAID.indexOf(f)) + 1) % SIRA_FAWAID.length; fBox(host, SIRA_FAWAID[fIdx], true); };
}
function wrapLines(ctx, text, max) {
  const words = text.split(/\s+/), lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
async function faidaCanvas(f) {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim() || "#000";
  try { await Promise.all(["700 60px Amiri", "400 40px Amiri", "400 90px LaylaDiwani", "700 30px Tajawal"].map(s => document.fonts.load(s, "ﷺ صلى"))); } catch {}
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, v("--bg2")); g.addColorStop(1, v("--bg")); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const gold = v("--gold"), gold2 = v("--gold2");
  // إطار مزخرف
  x.strokeStyle = gold; x.globalAlpha = .55; x.lineWidth = 3; x.strokeRect(46, 46, W - 92, H - 92); x.globalAlpha = .25; x.lineWidth = 1.5; x.strokeRect(64, 64, W - 128, H - 128); x.globalAlpha = 1;
  [[46, 46], [W - 46, 46], [46, H - 46], [W - 46, H - 46]].forEach(([a, b]) => { x.save(); x.translate(a, b); x.rotate(Math.PI / 4); x.fillStyle = gold; x.fillRect(-11, -11, 22, 22); x.restore(); });
  // شمسة
  x.save(); x.translate(W / 2, 220); x.fillStyle = gold; x.globalAlpha = .8;
  for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(0, -92); x.lineTo(12, -72); x.lineTo(0, -60); x.lineTo(-12, -72); x.closePath(); x.fill(); }
  x.globalAlpha = .6; x.strokeStyle = gold; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 56, 0, 7); x.stroke(); x.restore();
  x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = gold2; x.font = "400 54px LaylaDiwani, Amiri, serif"; x.fillText("ﷺ", W / 2, 224);
  x.font = "700 34px Tajawal, sans-serif"; x.fillStyle = gold; x.fillText("من فوائد السيرة النبوية", W / 2, 360);
  // النص
  let size = 62, lines; x.fillStyle = v("--ink");
  do { x.font = `700 ${size}px Amiri, serif`; lines = wrapLines(x, f.t, W - 240); size -= 4; } while (lines.length * size * 1.85 > 640 && size > 38);
  const lh = (size + 4) * 1.85, top = 720 - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => x.fillText(l, W / 2, top + i * lh));
  x.font = "400 34px Amiri, serif"; x.fillStyle = v("--mute"); x.fillText(`— ${f.s}`, W / 2, Math.min(1110, top + lines.length * lh + 40));
  x.fillStyle = gold; x.globalAlpha = .5; x.fillRect(W / 2 - 120, 1160, 240, 2); x.globalAlpha = 1;
  x.font = "400 46px LaylaDiwani, Amiri, serif"; x.fillStyle = gold2; x.fillText("صلوات", W / 2, 1215);
  x.font = "400 26px Tajawal, sans-serif"; x.fillStyle = v("--mute"); x.fillText("اللهم صلِّ وسلّم على نبينا محمد", W / 2, 1262);
  return c;
}
async function shareFaida(f) { shareCount("i");
  toast("يُجهَّز التصميم…");
  const c = await faidaCanvas(f), url = c.toDataURL("image/png");
  if (NATIVE && NATIVE.shareImage) { NATIVE.shareImage(url.split(",")[1], fText(f)); return; }
  try {
    const blob = await new Promise(r => c.toBlob(r, "image/png")), file = new File([blob], "faida.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: fText(f) }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = url; a.download = "faida-salawat.png"; a.click(); toast("حُفظت الصورة");
}

renderSiraHome();


// ----- المشاهدة: مناظر مرسومة وخرائط، بلا تصوير لأي شخص -----
const MAPP = { makka: [39.83, 21.42, "مكة"], madina: [39.61, 24.47, "المدينة"], badia: [40.4, 21.0, "بادية بني سعد"], abwa: [38.85, 23.1, "الأبواء"], busra: [36.48, 32.5, "بُصرى الشام"],
  taif: [40.42, 21.27, "الطائف", 1], shuayba: [39.3, 20.85, "الشُّعيبة"], habasha: [36.3, 20.5, "إلى الحبشة"], thawr: [39.85, 21.38, ""], coast: [39.1, 22.2, ""], coast2: [38.9, 23.4, ""], quba: [39.62, 24.44, ""], badr: [38.77, 23.78, "بدر"],
  hudaybiya: [39.62, 21.44, "الحديبية"], khaybar: [39.29, 25.7, "خيبر"], muta: [35.70, 31.08, "مؤتة", 1], hunayn: [40.08, 21.53, "حنين", 1], tabuk: [36.57, 28.38, "تبوك", 1] };
const ROUTES = { badia: ["makka", "badia"], abwa: ["madina", "abwa", "makka"], sham: ["makka", "madina", "busra"], habasha: ["makka", "shuayba", "habasha"], taif: ["makka", "taif"],
  aqaba: ["madina", "makka"], hijra: ["makka", "thawr", "coast", "coast2", "quba", "madina"], badr: ["madina", "badr"], hudaybiya: ["madina", "hudaybiya"], khaybar: ["madina", "khaybar"], muta: ["madina", "muta"],
  fath: ["madina", "makka"], hunayn: ["makka", "hunayn", "taif"], tabuk: ["madina", "tabuk"], wada: ["madina", "makka"] };
const mxy = k => { const [lo, la] = MAPP[k]; return [40 + (lo - 35.5) / 6 * 320, 90 + (33.2 - la) / 13 * 420]; };
function sceneSVG(kind) {
  const night = { kaaba: 1, cave: 1, badia: 1, sky: 1, madina: 1, mosque: 1, tents: 1, web: 1, idols: 1, storm: 1, light: 1, houses: 1, council: 1, night: 1, mushaf: 1, mihrab: 1, scroll: 1, candle: 1, campfire: 1, graves: 1, stormsea: 1 }[kind];
  const sky = night ? ["#050b1e", "#13234a", "#3a3352"] : ["#2b1b3a", "#a8513a", "#f2b35e"];
  let stars = ""; if (night) for (let i = 0; i < 70; i++) { const x = (i * 97) % 400, y = (i * 53) % 380, r = (i % 5 ? .8 : 1.6); stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${.3 + (i % 7) / 10}"><animate attributeName="opacity" values=".2;1;.2" dur="${3 + i % 5}s" repeatCount="indefinite"/></circle>`; }
  const orb = night ? `<g transform="translate(300 120)"><circle r="34" fill="#f6e7b8"/><circle r="34" cx="14" cy="-8" fill="${sky[0]}"/></g>` : `<circle cx="200" cy="430" r="70" fill="#ffd98a" opacity=".9"/>`;
  const dunes = night ? ["#0c1430", "#111b3d", "#070d22"] : ["#b5643a", "#8a4428", "#5e2c1c"];
  let mid = "";
  if (kind === "kaaba") mid = `<path d="M0 470 L60 420 L120 450 L190 390 L260 445 L330 405 L400 450 V700 H0Z" fill="#0b1330"/><g transform="translate(200 500)"><ellipse rx="150" ry="22" fill="#e8dcc0" opacity=".08"/><rect x="-52" y="-92" width="104" height="92" fill="#0a0a0a" stroke="#c9a24a" stroke-width="1"/><rect x="-52" y="-70" width="104" height="10" fill="#c9a24a"/><rect x="-14" y="-40" width="18" height="40" fill="#c9a24a" opacity=".85"/></g>`;
  if (kind === "cave") mid = `<path d="M-20 700 L90 360 L150 300 L210 330 L300 250 L420 520 V700Z" fill="#0b1124"/><path d="M188 395 q22 -30 44 0 v40 h-44z" fill="#000"/><path d="M188 395 q22 -30 44 0" stroke="#f6e7b8" stroke-opacity=".25" fill="none"/><circle cx="210" cy="250" r="90" fill="#f6e7b8" opacity=".06"><animate attributeName="r" values="70;110;70" dur="7s" repeatCount="indefinite"/></circle>`;
  if (kind === "badia") mid = `<g fill="#1a1530">${[[80, 560], [170, 580], [280, 555]].map(([x, y]) => `<path d="M${x - 40} ${y} L${x} ${y - 50} L${x + 40} ${y}Z"/><path d="M${x - 6} ${y} L${x} ${y - 22} L${x + 6} ${y}Z" fill="#f2b35e" opacity=".5"/>`).join("")}</g>` + palm(340, 600) + palm(30, 610);
  if (kind === "caravan") mid = `<g><animateTransform attributeName="transform" type="translate" values="-330 0;430 0" dur="48s" begin="-22s" repeatCount="indefinite"/>${[60, 150, 240].map((x, i) => camel(x + 30, 560 - i * 6, .9 - i * .1)).join("")}</g>` + palm(340, 600);
  if (kind === "sea") mid = `<path d="M0 470 H400 V700 H0Z" fill="#1d3a55"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M-40 ${490 + i * 30} q25 -10 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#ffd98a" stroke-opacity="${.35 - i * .05}" fill="none"><animateTransform attributeName="transform" type="translate" values="0 0;50 0;0 0" dur="${6 + i}s" repeatCount="indefinite"/></path>`).join("") + `<path d="M150 520 h90 l-12 18 h-66z" fill="#2a1410"/><path d="M195 520 v-60 l30 50z" fill="#f2dfb5" opacity=".85"/>`;
  if (kind === "sky") { mid = `<path d="M200 700 Q210 420 300 120" stroke="#f6e7b8" stroke-width="2" fill="none" opacity=".5" stroke-dasharray="4 8"><animate attributeName="stroke-dashoffset" values="0;-120" dur="4s" repeatCount="indefinite"/></path>`; for (let i = 0; i < 40; i++) mid += `<circle cx="${(i * 131) % 400}" cy="${(i * 71) % 460}" r="${i % 6 ? 1 : 2.2}" fill="#fff" opacity=".9"/>`; }
  if (kind === "madina") mid = `<g fill="#0e1530"><rect x="120" y="500" width="160" height="50"/><path d="M110 500 h180 l-10 -12 h-160z"/>${[140, 170, 200, 230, 260].map(x => `<rect x="${x - 6}" y="512" width="12" height="38" fill="#f2b35e" opacity=".35"/>`).join("")}</g>` + palm(60, 590) + palm(345, 585) + palm(95, 610);
  if (kind === "valley") mid = `<path d="M-20 560 L70 400 L140 470 L210 360 L290 460 L350 390 L420 540 V700 H-20Z" fill="#4a2418" opacity=".9"/><path d="M-20 600 L90 470 L160 520 L250 430 L330 500 L420 470 V700 H-20Z" fill="#2c140e"/>`;
  if (kind === "mountain") mid = `<path d="M-30 560 L60 430 L120 470 L200 300 L260 380 L310 340 L430 560Z" fill="#5a2a1a"/><path d="M200 300 L230 345 L215 360 L250 380 L260 380 L200 300Z" fill="#7a3a24" opacity=".7"/><path d="M90 560 q20 -28 40 0z" fill="#3a1a10"/><text x="110" y="545" text-anchor="middle" font-size="11" fill="#ffd98a" opacity=".55" font-family="Amiri,serif">جبل الرماة</text><text x="205" y="290" text-anchor="middle" font-size="14" fill="#ffd98a" opacity=".6" font-family="Amiri,serif">أُحُد</text>`;
  if (kind === "trench") mid = `<path d="M-20 520 L80 440 L150 470 L230 400 L320 450 L420 430 V700 H-20Z" fill="#4e2617"/><path d="M-10 575 L410 555 L410 572 L-10 594Z" fill="#160a06"/><path d="M-10 575 L410 555" stroke="#ffd98a" stroke-opacity=".35"/>` + [40, 120, 200, 280, 360].map(x => `<path d="M${x} 600 l6 -14 l6 14z" fill="#2c140e"/>`).join("") + `<text x="230" y="392" text-anchor="middle" font-size="13" fill="#ffd98a" opacity=".55" font-family="Amiri,serif">سَلْع</text>`;
  if (kind === "fort") mid = `<g fill="#3e2014">${[[70, 470, 70, 80], [170, 440, 90, 110], [290, 465, 75, 85]].map(([x, y, w, h]) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}"/><path d="M${x - w / 2} ${y} ${Array.from({ length: Math.floor(w / 10) }, (_, i) => `h5 v-7 h5 v7`).join(" ")}"/><rect x="${x - 5}" y="${y + h - 22}" width="10" height="22" fill="#140906"/>`).join("")}</g>` + palm(25, 600) + palm(370, 595) + palm(240, 615);
  if (kind === "mosque") mid = `<g fill="#0e1530"><rect x="70" y="470" width="260" height="80"/><path d="M60 470 h280 v-8 h-280z" fill="#1a2550"/>${[90, 125, 160, 195, 230, 265, 300].map(x => `<rect x="${x}" y="478" width="9" height="72" fill="#3b2a1a"/>`).join("")}<rect x="185" y="505" width="30" height="45" fill="#f2b35e" opacity=".45"><animate attributeName="opacity" values=".3;.6;.3" dur="5s" repeatCount="indefinite"/></rect></g>` + palm(30, 600) + palm(370, 600);
  if (kind === "arafat") mid = `<path d="M110 530 Q200 400 290 530Z" fill="#6b3420"/><path d="M200 440 v-26" stroke="#f2dfb5" stroke-width="3"/><g fill="#f2dfb5" opacity=".75">${Array.from({ length: 18 }, (_, i) => { const x = 10 + (i * 47) % 390, y = 560 + (i % 3) * 18; return `<path d="M${x - 12} ${y} L${x} ${y - 14} L${x + 12} ${y}Z"/>`; }).join("")}</g><text x="200" y="405" text-anchor="middle" font-size="13" fill="#fff3cf" opacity=".7" font-family="Amiri,serif">عرفات</text>`;
  if (kind === "tents") mid = `<g>${Array.from({ length: 12 }, (_, i) => { const x = 20 + (i * 67) % 380, y = 540 + (i % 4) * 16, s = .7 + (i % 3) * .2; return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0 L0 -36 L30 0Z" fill="#1a1530"/><path d="M-5 0 L0 -14 L5 0Z" fill="#f2b35e" opacity="${.3 + (i % 3) * .2}"><animate attributeName="opacity" values=".2;.7;.2" dur="${3 + i % 4}s" repeatCount="indefinite"/></path></g>`; }).join("")}</g>`;
  // مشاهد أحداث بعينها: بلا تصوير لأي شخص، والجيوش ظلالٌ بعيدة من رايات ورماح وغبار
  const eleph = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#1a0e0a"><animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 -2;0 0" dur="1.6s" repeatCount="indefinite"/><path d="M-50 0 v-34 q0 -30 34 -34 h30 q26 0 30 24 q10 4 10 20 q0 22 -8 40 h-8 q4 -16 2 -30 q-6 6 -12 6 v24 h-12 v-22 h-30 v22 h-12 v-22 q-10 2 -14 -8 v30z"/><path d="M44 -16 q14 10 12 30" stroke="#1a0e0a" stroke-width="6" fill="none"/></g>`;
  const spears = (n, y, c) => Array.from({ length: n }, (_, i) => `<path d="M${10 + i * 400 / n} ${y} v-${30 + (i % 3) * 8}" stroke="${c}" stroke-width="1.6"/><path d="M${10 + i * 400 / n - 3} ${y - 30 - (i % 3) * 8} l3 -8 l3 8z" fill="${c}"/>`).join("");
  const flag = (x, y, c) => `<path d="M${x} ${y} v-60" stroke="#2a1410" stroke-width="2"/><path d="M${x} ${y - 60} q14 -6 26 0 q-12 6 -26 12z" fill="${c}"><animate attributeName="d" values="M${x} ${y - 60} q14 -6 26 0 q-12 6 -26 12z;M${x} ${y - 60} q14 6 26 0 q-12 -2 -26 12z;M${x} ${y - 60} q14 -6 26 0 q-12 6 -26 12z" dur="2s" repeatCount="indefinite"/></path>`;
  const dust = `<g fill="#d9a066" opacity=".35">${[0, 1, 2, 3].map(i => `<ellipse cx="${60 + i * 100}" cy="${505 - i * 6}" rx="80" ry="26"><animate attributeName="rx" values="70;95;70" dur="${4 + i}s" repeatCount="indefinite"/></ellipse>`).join("")}</g>`;
  if (kind === "army") mid = dust + `<g><animateTransform attributeName="transform" type="translate" values="-60 0;40 0" dur="30s" repeatCount="indefinite"/>${eleph(170, 540, 1.1)}${eleph(300, 548, .7)}${eleph(70, 552, .6)}</g><g opacity=".8">${spears(26, 570, "#2a1410")}</g>${flag(40, 560, "#8a2a1a")}${flag(360, 556, "#8a2a1a")}`;
  if (kind === "birds") { mid = `<path d="M-20 560 L80 470 L160 520 L260 450 L420 540 V700 H-20Z" fill="#3a1d12"/>` + eleph(200, 590, .9); for (let i = 0; i < 46; i++) { const x = (i * 83) % 420, y = 60 + (i * 37) % 260, d = 9 + (i % 5) * 2; mid += `<g><animateTransform attributeName="transform" type="translate" values="${-120 - x} 0;${520 - x} 40" dur="${d}s" begin="-${(i * 1.7) % d}s" repeatCount="indefinite"/><path d="M${x} ${y} q6 -6 12 0 q6 -6 12 0" stroke="#120806" stroke-width="2.4" fill="none"><animate attributeName="d" values="M${x} ${y} q6 -6 12 0 q6 -6 12 0;M${x} ${y} q6 4 12 0 q6 4 12 0;M${x} ${y} q6 -6 12 0 q6 -6 12 0" dur=".5s" repeatCount="indefinite"/></path></g>`; } for (let i = 0; i < 14; i++) { const x = 40 + (i * 61) % 330; mid += `<circle cx="${x}" cy="0" r="2.4" fill="#5a2a18"><animate attributeName="cy" values="200;600" dur="${1.4 + (i % 4) * .3}s" begin="-${i * .37}s" repeatCount="indefinite"/></circle>`; } }
  if (kind === "cavalry") mid = dust + `<g><animateTransform attributeName="transform" type="translate" values="420 0;-260 0" dur="9s" repeatCount="indefinite"/>${[0, 70, 140, 210].map((d, i) => `<g transform="translate(${d} ${552 - i * 3}) scale(.8)" fill="#1a0e0a"><path d="M0 0 l8 -26 q2 -10 14 -12 h34 q10 -10 18 -18 l6 4 q-2 10 -10 18 q4 8 0 16 l-6 18 h-6 l4 -16 q-10 2 -24 0 l-6 16 h-6 l2 -16 q-8 -2 -12 -8 l-8 24z"><animateTransform attributeName="transform" type="rotate" values="-2 30 -20;2 30 -20;-2 30 -20" dur=".45s" repeatCount="indefinite"/></path></g>`).join("")}</g>` + flag(330, 570, "#2f6a4a");
  if (kind === "web") mid = `<path d="M-20 700 L60 330 L150 270 L240 300 L330 230 L430 560 V700Z" fill="#0b1124"/><path d="M170 420 q40 -50 80 0 v70 h-80z" fill="#000"/><g stroke="#e8e2d0" stroke-opacity=".55" stroke-width=".8" fill="none">${[10, 18, 26, 34].map(r => `<circle cx="210" cy="440" r="${r}"/>`).join("")}${[0, 45, 90, 135].map(a => `<path d="M${210 - 40 * Math.cos(a * Math.PI / 180)} ${440 - 40 * Math.sin(a * Math.PI / 180)} L${210 + 40 * Math.cos(a * Math.PI / 180)} ${440 + 40 * Math.sin(a * Math.PI / 180)}"/>`).join("")}<animate attributeName="stroke-opacity" values=".35;.7;.35" dur="4s" repeatCount="indefinite"/></g><g transform="translate(262 410)"><ellipse rx="14" ry="6" fill="#3a2a1a"/><path d="M-6 -6 q8 -12 18 -4 l4 -2 -2 5 q-6 6 -18 3z" fill="#cfc6b4"><animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="3s" repeatCount="indefinite"/></path></g>`;
  if (kind === "ships") mid = `<path d="M0 470 H400 V700 H0Z" fill="#1d3a55"/>` + [0, 1].map(i => `<g><animateTransform attributeName="transform" type="translate" values="${-160 + i * 140} ${i * 30};${420 + i * 60} ${i * 30}" dur="${40 + i * 12}s" begin="-${i * 18}s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="rotate" values="-2 60 500;2 60 500;-2 60 500" dur="3s" repeatCount="indefinite"/><path d="M20 500 h90 l-14 18 h-62z" fill="#2a1410"/><path d="M62 500 v-70" stroke="#2a1410" stroke-width="3"/><path d="M64 434 q30 26 0 60z" fill="#e8dcc0" opacity=".85"/></g></g>`).join("") + [0, 1, 2, 3].map(i => `<path d="M-40 ${520 + i * 34} q25 -10 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#ffd98a" stroke-opacity="${.3 - i * .05}" fill="none"><animateTransform attributeName="transform" type="translate" values="0 0;50 0;0 0" dur="${6 + i}s" repeatCount="indefinite"/></path>`).join("");
  if (kind === "rain") { mid = `<path d="M-20 560 L90 480 L180 520 L280 460 L420 530 V700 H-20Z" fill="#1a2430"/>` + `<g fill="#2b3645" opacity=".9"><ellipse cx="120" cy="120" rx="140" ry="50"/><ellipse cx="300" cy="100" rx="150" ry="55"/></g>`; for (let i = 0; i < 60; i++) { const x = (i * 53) % 400; mid += `<path d="M${x} 0 l-4 14" stroke="#9fc3e0" stroke-opacity=".6"><animateTransform attributeName="transform" type="translate" values="0 140;-20 620" dur="${.9 + (i % 5) * .15}s" begin="-${(i * .13) % 1}s" repeatCount="indefinite"/></path>`; } }
  if (kind === "idols") mid = `<g>${[[90, 560], [160, 575], [250, 562], [320, 578]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="rotate" values="0;${i % 2 ? 80 : -80};${i % 2 ? 80 : -80}" keyTimes="0;.15;1" dur="8s" begin="${i * 1.2}s" repeatCount="indefinite"/><rect x="-10" y="-60" width="20" height="60" rx="4" fill="#3a2a22"/><circle cx="0" cy="-68" r="10" fill="#3a2a22"/></g></g>`).join("")}</g>` + `<g transform="translate(200 470)"><rect x="-40" y="-64" width="80" height="64" fill="#0a0a0a" stroke="#c9a24a"/><rect x="-40" y="-50" width="80" height="7" fill="#c9a24a"/></g>`;
  if (kind === "storm") { mid = `<path d="M-20 520 L80 440 L150 470 L230 400 L320 450 L420 430 V700 H-20Z" fill="#2e1a12"/>`; for (let i = 0; i < 30; i++) { const y = 120 + (i * 41) % 420; mid += `<path d="M0 ${y} q60 -14 120 0 t120 0" stroke="#d9b48a" stroke-opacity="${.15 + (i % 4) * .08}" stroke-width="${1 + i % 3}" fill="none"><animateTransform attributeName="transform" type="translate" values="-260 0;460 0" dur="${2 + (i % 5) * .5}s" begin="-${(i * .41) % 2}s" repeatCount="indefinite"/></path>`; } mid += `<g>${[60, 150, 250, 330].map(x => `<path d="M${x - 18} 590 L${x} 560 L${x + 18} 590Z" fill="#1a0e0a"><animateTransform attributeName="transform" type="rotate" values="-6 ${x} 590;8 ${x} 590;-6 ${x} 590" dur="1.2s" repeatCount="indefinite"/></path>`).join("")}</g>`; }
  if (kind === "market") mid = `<g>${Array.from({ length: 7 }, (_, i) => { const x = 30 + i * 56, y = 548 + (i % 2) * 14, c = ["#8a2a1a", "#c9a24a", "#2f6a4a"][i % 3]; return `<path d="M${x - 26} ${y} L${x} ${y - 34} L${x + 26} ${y}Z" fill="#1a1530"/><path d="M${x} ${y - 34} v-26" stroke="#2a1410"/><path d="M${x} ${y - 60} h18 l-4 6 4 6 h-18z" fill="${c}"><animateTransform attributeName="transform" type="skewY" values="0;6;0" dur="${2 + i % 3}s" repeatCount="indefinite"/></path>`; }).join("")}</g>` + camel(330, 600, .55) + palm(380, 600);
  if (kind === "qaswa") mid = palm(60, 600) + palm(340, 595) + `<g transform="translate(200 590) scale(1.3)" fill="#1a0e0a"><path d="M-40 0 q-4 -16 10 -22 q12 -24 34 -10 q12 -2 18 10 l14 -22 q8 -10 16 -2 l-2 8 h-8 l-12 30 q2 8 -4 8z"><animateTransform attributeName="transform" type="rotate" values="0 30 -20;-3 30 -20;0 30 -20" dur="4s" repeatCount="indefinite"/></path></g>` + `<g fill="#0e1530"><rect x="120" y="500" width="160" height="40" opacity=".7"/></g>`;
  if (kind === "battle") mid = dust + `<g>${spears(18, 590, "#2a1410")}</g><g transform="translate(400 0) scale(-1 1)">${spears(14, 600, "#3a1d12")}</g>` + flag(70, 590, "#2f6a4a") + flag(330, 598, "#8a2a1a") + Array.from({ length: 10 }, (_, i) => `<path d="M0 0 l18 -4" stroke="#e8d8b0" stroke-width="1.4"><animateTransform attributeName="transform" type="translate" values="${80 + i * 8} ${420 + (i % 4) * 20};${320 - i * 6} ${470 + (i % 3) * 18}" dur="${1.6 + (i % 3) * .4}s" begin="-${i * .3}s" repeatCount="indefinite"/></path>`).join("");
  if (kind === "well") mid = palm(70, 600) + palm(330, 595) + `<g transform="translate(200 560)"><ellipse rx="44" ry="12" fill="#2a1a12"/><rect x="-44" y="-26" width="88" height="26" fill="#4a2e1e"/><ellipse cy="-26" rx="44" ry="12" fill="#1a2a3a"/><ellipse cy="-26" rx="30" ry="7" fill="#3a7fb0" opacity=".6"><animate attributeName="opacity" values=".4;.8;.4" dur="3s" repeatCount="indefinite"/></ellipse><path d="M-36 -26 v-50 h72 v50" stroke="#2a1a12" stroke-width="4" fill="none"/></g>`;
  // مشاهد المعاني والأماكن: بلا تصوير لأي شخص ولا للملائكة
  const lamp = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 0 h12 l-3 -14 h-6z" fill="#3a2a1a"/><ellipse cy="-18" rx="5" ry="8" fill="#ffcf6a"><animate attributeName="ry" values="8;10;7;8" dur="1.3s" repeatCount="indefinite"/></ellipse><circle cy="-18" r="26" fill="#ffcf6a" opacity=".12"><animate attributeName="r" values="22;30;22" dur="2.6s" repeatCount="indefinite"/></circle></g>`;
  const house = (x, y, w, h, c) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + w / 2 - 5}" y="${y - 18}" width="10" height="18" fill="#140d08"/><rect x="${x + 6}" y="${y - h + 8}" width="7" height="7" fill="#f2b35e" opacity=".55"><animate attributeName="opacity" values=".35;.7;.35" dur="${3 + (x % 3)}s" repeatCount="indefinite"/></rect>`;
  if (kind === "light") mid = `<path d="M200 -20 L120 700 L280 700Z" fill="url(#lg)" opacity=".5"><animate attributeName="opacity" values=".35;.65;.35" dur="5s" repeatCount="indefinite"/></path><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient></defs>` + Array.from({ length: 24 }, (_, i) => `<circle cx="${170 + (i * 37) % 60}" cy="0" r="${1 + i % 3}" fill="#fff6d8"><animate attributeName="cy" values="${(i * 53) % 300};${520 + (i * 31) % 150}" dur="${4 + i % 5}s" begin="-${i * .4}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="${4 + i % 5}s" begin="-${i * .4}s" repeatCount="indefinite"/></circle>`).join("") + `<path d="M-20 600 L90 430 L150 470 L230 380 L300 450 L420 520 V700 H-20Z" fill="#0b1124"/>`;
  if (kind === "houses") mid = `<g>${[[0, 600, 70, 90, "#2a1d16"], [66, 610, 80, 120, "#3a281c"], [142, 600, 60, 80, "#2e2118"], [198, 612, 90, 130, "#3a281c"], [284, 600, 64, 95, "#2a1d16"], [344, 606, 70, 110, "#33241a"]].map(([x, y, w, h, c]) => house(x, y, w, h, c)).join("")}</g>` + lamp(120, 520, .8) + lamp(300, 515, .8) + `<path d="M150 470 q6 -20 0 -40 q-6 -20 0 -40" stroke="#bbb" stroke-opacity=".15" fill="none" stroke-width="6"><animate attributeName="d" values="M150 470 q6 -20 0 -40 q-6 -20 0 -40;M150 470 q-6 -20 0 -40 q6 -20 0 -40;M150 470 q6 -20 0 -40 q-6 -20 0 -40" dur="6s" repeatCount="indefinite"/></path>`;
  if (kind === "council") mid = `<rect x="0" y="380" width="400" height="320" fill="#1a120c"/><path d="M40 380 v-120 q160 -90 320 0 v120" fill="#140d08"/>` + Array.from({ length: 7 }, (_, i) => `<rect x="${30 + i * 50}" y="${560 + (i % 2) * 6}" width="40" height="22" rx="8" fill="${["#6b2a1a", "#3a5a4a", "#6b4a1a"][i % 3]}"/>`).join("") + lamp(110, 430) + lamp(290, 430) + lamp(200, 400, 1.2);
  if (kind === "road") mid = `<path d="M150 700 Q190 560 198 470 L202 470 Q210 560 250 700Z" fill="#c08a52" opacity=".55"/>` + Array.from({ length: 9 }, (_, i) => { const y = 690 - i * 24, x = 200 + (i % 2 ? 8 : -8) * (1 - i / 10), r = 6 * (1 - i / 11); return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .55}" fill="#5e2c1c" opacity="0"><animate attributeName="opacity" values="0;.8;.8;0" keyTimes="0;.1;.85;1" dur="9s" begin="${i * .8}s" repeatCount="indefinite"/></ellipse>`; }).join("") + palm(60, 600) + palm(345, 610);
  if (kind === "night") { mid = `<g transform="translate(290 140)"><circle r="40" fill="#f6e7b8"/><circle r="40" cx="16" cy="-10" fill="#050b1e"/></g>`; for (let i = 0; i < 90; i++) mid += `<circle cx="${(i * 89) % 400}" cy="${(i * 47) % 420}" r="${i % 7 ? .8 : 1.8}" fill="#fff"><animate attributeName="opacity" values=".2;1;.2" dur="${2 + i % 6}s" repeatCount="indefinite"/></circle>`; mid += `<path d="M-20 560 L80 480 L160 520 L250 460 L420 540 V700 H-20Z" fill="#070d22"/>`; }
  if (kind === "dawn") mid = `<circle cx="200" cy="560" r="70" fill="#ffd27a"><animate attributeName="cy" values="600;470;470" keyTimes="0;.7;1" dur="12s" repeatCount="indefinite"/></circle><rect width="400" height="700" fill="#ffb060" opacity=".0"><animate attributeName="opacity" values=".25;0;.25" dur="12s" repeatCount="indefinite"/></rect><path d="M-20 560 L90 490 L180 530 L270 470 L420 545 V700 H-20Z" fill="#3a1d12"/>`;
  if (kind === "mushaf") mid = `<rect x="0" y="420" width="400" height="280" fill="#1a120c"/><g transform="translate(200 520)"><path d="M-90 30 L0 50 L90 30 L80 -20 L0 0 L-80 -20Z" fill="#5a2a18"/><path d="M-80 -20 L0 0 L0 -70 Q-40 -86 -80 -74Z" fill="#efe4c8"/><path d="M80 -20 L0 0 L0 -70 Q40 -86 80 -74Z" fill="#e8dcbc"/>${Array.from({ length: 5 }, (_, i) => `<path d="M${-70} ${-62 + i * 10} q30 4 62 6" stroke="#5a4a32" stroke-width="1.2" fill="none"/><path d="M8 ${-56 + i * 10} q30 -2 62 -6" stroke="#5a4a32" stroke-width="1.2" fill="none"/>`).join("")}<ellipse cy="-40" rx="110" ry="60" fill="#fff3c8" opacity=".12"><animate attributeName="opacity" values=".06;.2;.06" dur="4s" repeatCount="indefinite"/></ellipse></g>` + lamp(320, 470, .9);
  if (kind === "mihrab") mid = `<rect x="0" y="300" width="400" height="400" fill="#16100c"/><path d="M130 600 V420 Q200 330 270 420 V600Z" fill="#0c0806" stroke="#c9a24a" stroke-width="3"/><path d="M150 600 V430 Q200 360 250 430 V600Z" fill="none" stroke="#c9a24a" stroke-opacity=".4"/><rect x="140" y="600" width="120" height="60" fill="#5a1e18"/><path d="M150 610 h100 M150 650 h100" stroke="#c9a24a" stroke-opacity=".5"/>` + lamp(200, 410, 1.1);
  if (kind === "scroll") mid = `<rect x="0" y="420" width="400" height="280" fill="#1a120c"/><g transform="translate(200 540) rotate(-4)"><rect x="-110" y="-60" width="220" height="120" fill="#e6d3a8"/><rect x="-120" y="-66" width="16" height="132" rx="8" fill="#8a5a2a"/><rect x="104" y="-66" width="16" height="132" rx="8" fill="#8a5a2a"/>${Array.from({ length: 6 }, (_, i) => `<path d="M-90 ${-40 + i * 16} h${120 + (i % 3) * 20}" stroke="#4a3220" stroke-width="2" stroke-dasharray="200" stroke-dashoffset="200"><animate attributeName="stroke-dashoffset" values="200;0;0" keyTimes="0;.3;1" dur="8s" begin="${i * 1.1}s" repeatCount="indefinite"/></path>`).join("")}</g><g transform="translate(330 560) rotate(30)"><rect x="-2" y="-50" width="4" height="60" fill="#3a2a1a"/></g><ellipse cx="80" cy="600" rx="16" ry="8" fill="#111"/>`;
  if (kind === "sheep") mid = `<g>${Array.from({ length: 9 }, (_, i) => { const x = 40 + (i * 43) % 330, y = 560 + (i % 3) * 18; return `<g transform="translate(${x} ${y})"><animateTransform attributeName="transform" type="translate" values="${x} ${y};${x + 8} ${y};${x} ${y}" dur="${6 + i % 4}s" repeatCount="indefinite"/><ellipse rx="16" ry="10" fill="#e8dfcf"/><circle cx="15" cy="-4" r="5" fill="#2a1a12"/><path d="M-8 8 v8 M8 8 v8" stroke="#2a1a12" stroke-width="2"/></g>`; }).join("")}</g>` + palm(360, 600);
  if (kind === "spoils") mid = camel(120, 590, .8) + camel(250, 595, .7) + `<g>${[[90, 610], [140, 618], [300, 612]].map(([x, y]) => `<rect x="${x}" y="${y - 22}" width="34" height="22" fill="#6b3f22" stroke="#c9a24a"/><rect x="${x}" y="${y - 22}" width="34" height="6" fill="#c9a24a"/>`).join("")}</g>`;
  if (kind === "candle") mid = `<rect width="400" height="700" fill="#000" opacity=".55"/><rect x="0" y="560" width="400" height="140" fill="#100a06"/>` + lamp(200, 560, 2) + Array.from({ length: 12 }, (_, i) => `<path d="M${40 + i * 30} 0 l-3 12" stroke="#8fb0d0" stroke-opacity=".35"><animateTransform attributeName="transform" type="translate" values="0 ${100 + i * 20};-10 520" dur="${1.4 + (i % 4) * .2}s" begin="-${i * .2}s" repeatCount="indefinite"/></path>`).join("");
  if (kind === "campfire") mid = `<g transform="translate(200 600)"><path d="M-30 6 L30 -4 M-30 -4 L30 6" stroke="#3a2010" stroke-width="7"/>${[0, 1, 2].map(i => `<path d="M${-16 + i * 16} 0 Q${-22 + i * 16} -30 ${-10 + i * 14} -${50 + i * 8} Q${2 + i * 10} -26 ${-2 + i * 12} 0Z" fill="${["#ff8a2a", "#ffcf4a", "#ff6a1a"][i]}"><animateTransform attributeName="transform" type="scale" values="1 1;1 1.2;1 .9;1 1" dur="${.8 + i * .2}s" repeatCount="indefinite"/></path>`).join("")}<circle r="90" fill="#ff9a3a" opacity=".1"/></g>` + Array.from({ length: 10 }, (_, i) => `<circle cx="${190 + i * 3}" cy="580" r="1.5" fill="#ffcf6a"><animate attributeName="cy" values="580;380" dur="${2 + i % 3}s" begin="-${i * .3}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="${2 + i % 3}s" begin="-${i * .3}s" repeatCount="indefinite"/></circle>`).join("");
  if (kind === "thirst") mid = `<g opacity=".5"><animate attributeName="opacity" values=".2;.55;.2" dur="5s" repeatCount="indefinite"/><ellipse cx="260" cy="525" rx="90" ry="8" fill="#9fd0f0"/></g><g transform="translate(140 590)"><path d="M-20 0 q-6 -30 10 -40 q6 -8 20 -8 q14 0 20 8 q16 10 10 40z" fill="#6b4a2a"/><path d="M0 -48 v-10" stroke="#3a2a1a" stroke-width="4"/></g>`;
  if (kind === "graves") mid = `<g>${Array.from({ length: 11 }, (_, i) => { const x = 30 + (i * 37) % 350, y = 570 + (i % 3) * 22; return `<path d="M${x - 16} ${y} q16 -10 32 0z" fill="#3a2a20"/><rect x="${x - 2}" y="${y - 22}" width="5" height="16" fill="#8a7a6a"/>`; }).join("")}</g>` + palm(370, 590);
  if (kind === "palms") mid = [30, 90, 150, 250, 320, 380].map((x, i) => palm(x, 600 + (i % 2) * 14)).join("") + `<g fill="#3a281c">${[[110, 600, 50, 40], [190, 606, 60, 50], [270, 600, 44, 36]].map(([x, y, w, h]) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}"/>`).join("")}</g>`;
  if (kind === "stormsea") { mid = `<path d="M0 470 H400 V700 H0Z" fill="#12283c"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M-60 ${490 + i * 40} q30 -26 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" stroke="#cfe0ee" stroke-opacity="${.45 - i * .07}" stroke-width="2" fill="none"><animateTransform attributeName="transform" type="translate" values="0 0;60 -6;0 0" dur="${2 + i * .4}s" repeatCount="indefinite"/></path>`).join("") + `<g><animateTransform attributeName="transform" type="rotate" values="-10 200 500;10 200 500;-10 200 500" dur="2.4s" repeatCount="indefinite"/><path d="M150 500 h100 l-16 20 h-68z" fill="#2a1410"/><path d="M198 500 v-70" stroke="#2a1410" stroke-width="3"/><path d="M200 434 q30 26 0 60z" fill="#e8dcc0" opacity=".85"/></g>`; }
  if (kind === "desert") mid = palm(320, 590) + `<g opacity=".7"><animateTransform attributeName="transform" type="translate" values="420 0;-200 0" dur="70s" begin="-25s" repeatCount="indefinite"/>${[0, 40, 80].map(d => camel(d, 512, .38)).join("")}</g>` + `<path d="M0 470 Q120 430 220 470 T400 450" stroke="#ffd98a" stroke-opacity=".2" fill="none"/>`;
  return `<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".6" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient></defs>
  <rect width="400" height="700" fill="url(#skyG)"/>${stars}${orb}${clouds(night)}
  <path d="M0 520 Q100 480 200 515 T400 505 V700 H0Z" fill="${dunes[0]}"/>${mid}
  ${{ council: 1, mushaf: 1, mihrab: 1, scroll: 1, candle: 1 }[kind] ? "" : `<path d="M0 600 Q120 560 230 600 T400 590 V700 H0Z" fill="${dunes[1]}"/><path d="M0 650 Q150 625 260 655 T400 645 V700 H0Z" fill="${dunes[2]}"/>`}${{ sea: 1, sky: 1, mosque: 1, ships: 1, rain: 1, council: 1, mushaf: 1, mihrab: 1, scroll: 1, candle: 1, stormsea: 1, light: 1 }[kind] ? "" : sand(night)}</svg>`;
}
// سحب تنساب ببطء
function clouds(night) {
  const c = night ? "rgba(180,190,230,.07)" : "rgba(255,226,190,.22)";
  return [[40, 90, 1, 90], [220, 150, .75, 120], [-60, 210, .6, 150]].map(([x, y, s, d], i) => `<g fill="${c}"><animateTransform attributeName="transform" type="translate" values="${-160 - x} 0;${520 - x} 0" dur="${d}s" begin="-${d * (i + 1) / 3}s" repeatCount="indefinite"/><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="70" ry="16"/><ellipse cx="30" cy="-12" rx="40" ry="16"/><ellipse cx="-30" cy="-6" rx="34" ry="12"/></g></g>`).join("");
}
// ذرّات رمل تحملها الريح
function sand(night) {
  let g = ""; const c = night ? "#c8c0e0" : "#ffdca0";
  for (let i = 0; i < 26; i++) { const y = 470 + (i * 37) % 220, d = 5 + (i % 6) * 1.6, r = i % 4 ? .9 : 1.6; g += `<circle cx="0" cy="${y}" r="${r}" fill="${c}" opacity="${night ? .25 : .45}"><animate attributeName="cx" values="-20;420" dur="${d}s" begin="-${(i * 1.3) % d}s" repeatCount="indefinite"/><animate attributeName="cy" values="${y};${y - 18};${y + 6}" dur="${d}s" begin="-${(i * 1.3) % d}s" repeatCount="indefinite"/></circle>`; }
  return g;
}
function palm(x, y) { const d = 4 + (x % 3); return `<g transform="translate(${x} ${y})" fill="#140f22"><g><animateTransform attributeName="transform" type="rotate" values="-1.5 0 0;1.5 0 0;-1.5 0 0" dur="${d + 2}s" repeatCount="indefinite"/><path d="M-3 0 Q2 -50 0 -95 L4 -95 Q6 -50 3 0Z"/><g><animateTransform attributeName="transform" type="rotate" values="-4 2 -95;4 2 -95;-4 2 -95" dur="${d}s" repeatCount="indefinite"/>${[-60, -25, 15, 50, 85, 130].map(a => `<path d="M2 -95 q35 -12 60 8 q-30 -8 -60 -3z" transform="rotate(${a} 2 -95)"/>`).join("")}</g></g></g>`; }
function camel(x, y, s) { return `<g transform="translate(${x} ${y}) scale(${s})" fill="#2a1410"><animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 -2;0 0" dur="1.1s" repeatCount="indefinite"/><path d="M-40 0 l3 -38 q-2 -14 12 -18 q10 -22 26 -6 q10 -14 20 2 q10 -4 14 10 l16 -24 q8 -8 14 0 l-2 8 -8 0 -14 34 l2 34 h-6 l-4 -28 h-30 l-4 28 h-6 l1 -30 -8 2 -3 28 h-6z"/></g>`; }
function routeSVG(r) {
  const pts = ROUTES[r].map(mxy), d = "M" + pts.map(p => p.join(" ")).join(" L");
  const used = new Set([...ROUTES[r], "makka", "madina"]);
  const labels = [...used].filter(k => MAPP[k][2]).map(k => { const [x, y] = mxy(k), l = MAPP[k][3]; return `<circle cx="${x}" cy="${y}" r="5" fill="#f3dca0"/><text x="${l ? x + 10 : x - 10}" y="${y + 4}" text-anchor="${l ? "start" : "end"}" font-size="15" fill="#f3dca0" font-family="Amiri,serif">${MAPP[k][2]}</text>`; }).join("");
  return `<svg viewBox="0 0 400 700" style="position:absolute;inset:0;width:100%;height:100%"><rect x="20" y="70" width="360" height="460" rx="22" fill="rgba(5,7,12,.55)" stroke="rgba(243,220,160,.35)"/>
  <clipPath id="rClip"><rect x="20" y="70" width="360" height="460" rx="22"/></clipPath><g clip-path="url(#rClip)"><rect x="20" y="70" width="360" height="460" fill="rgba(20,50,74,.7)"/>${LAND.map(poly => `<path d="M${poly.map(q => { const lo = q[0], la = q[1]; return (40 + (lo - 35.5) / 6 * 320).toFixed(1) + " " + (90 + (33.2 - la) / 13 * 420).toFixed(1); }).join(" L")}Z" fill="rgba(58,42,28,.92)" stroke="rgba(243,220,160,.3)"/>`).join("")}</g><text x="95" y="330" font-size="12" fill="rgba(160,200,230,.7)" transform="rotate(58 95 330)">البحر الأحمر</text>
  <path class="route draw" d="${d}" pathLength="1200"/>${labels}</svg>`;
}
let cinT = null, cinI = 0, cinPlay = true, cinEp = null, cinStart = 0, cinDurs = [], cinAudio = false, cinSc = null, cinScI = 0, cinRng = null;
const SCENE_SET = { makka1: ["desert", "kaaba", "badia", "caravan"], makka2: ["kaaba", "desert", "sky", "cave"], hijra: ["desert", "cave", "sky", "madina"], madina: ["madina", "valley", "desert", "sky"] };
// مؤثرات طبيعية مسجَّلة للقراءة المصوّرة (بلا موسيقى): تتبع المشهد، خافتة تحت النص
// المصدر: مجموعة ESC-50 (K. J. Piczak) من تسجيلات Freesound، برخصة CC BY-NC
const FX_OF = { desert: "desert", badia: "sheep", caravan: "wind", valley: "wind", mountain: "wind", trench: "wind", storm: "wind", army: "wind", cavalry: "wind", battle: "wind", fort: "wind", tents: "fire", arafat: "wind",
  kaaba: "night", cave: "night", web: "night", sky: "night", madina: "night", mosque: "night", idols: "night", sea: "sea", ships: "sea", rain: "rain", well: "water", birds: "birds", market: "birds", qaswa: "birds", light: "night", houses: "night", council: "fire", road: "wind", night: "night", dawn: "birds", mushaf: "night", mihrab: "night", scroll: "night", sheep: "sheep", spoils: "wind", candle: "rain", campfire: "fire", thirst: "desert", graves: "wind", palms: "birds", stormsea: "sea" };
const FX = new Audio(); FX.loop = true; FX.volume = 0; let fxK = "", fxT = null;
function fxFade(to, done) { clearInterval(fxT); fxT = setInterval(() => { const v = FX.volume + (to > FX.volume ? .03 : -.03); if (Math.abs(v - to) < .035) { FX.volume = to; clearInterval(fxT); done && done(); } else FX.volume = Math.max(0, Math.min(1, v)); }, 60); }
function fxSet(kind) {
  if (!cinEp || cinAudio || S.set.fx === false || !cinPlay) return fxStop();
  const k = FX_OF[kind] || "wind"; if (k === fxK && !FX.paused) return; fxK = k;
  fxFade(0, () => { FX.src = `fx/${k}.mp3`; FX.play().then(() => fxFade(.35)).catch(() => {}); });
}
function fxStop() { fxK = ""; fxFade(0, () => FX.pause()); }
function cinScene(kind, fade) { fxSet(kind);
  const box = $("cScene");
  if (!fade) { box.innerHTML = sceneSVG(kind); return; }
  box.classList.add("swap"); setTimeout(() => { box.innerHTML = sceneSVG(kind); box.classList.remove("swap"); }, 700);
}
const EP_SCENES = { 1: ["kaaba", "desert", "caravan"], 2: ["desert", "kaaba", "sky"], 3: ["badia", "tents", "desert"], 8: ["cave", "sky", "kaaba"], 13: ["badia", "tents", "desert"],
  16: ["sky", "kaaba", "mosque"], 19: ["cave", "sky", "desert", "caravan"], 20: ["madina", "mosque", "desert"], 21: ["valley", "tents", "desert", "sky"], 22: ["mountain", "valley", "madina"],
  23: ["trench", "madina", "mountain"], 24: ["tents", "desert", "kaaba"], 25: ["fort", "valley", "desert"], 26: ["kaaba", "desert", "tents"], 27: ["kaaba", "tents", "desert", "sky"],
  28: ["valley", "mountain", "tents"], 29: ["desert", "caravan", "tents", "mosque"], 30: ["arafat", "kaaba", "tents", "sky"], 31: ["mosque", "madina", "sky"] };
// المشاهدة: فهرس الحلقة جانبًا، والنص يتبع الصوت، والمشهد والخريطة بحسب ما يُذكر
let cinSt = [], cinStK = -1, cinKey = "", cinSet = [], cinSec = 0, cinLastT = -1, cinCapped = false, cinScT = 0, cinParK = -1;
function cinOffOf(i) { return SERIES[cinRng.m].eps.slice(cinRng.a, i).reduce((t, e) => t + e[2], 0); }
function cinPos() { return cinClip ? (AU.currentTime || 0) - cinClip.a : cinOffOf(serI) + (AU.currentTime || 0); }
function cinOutline() {
  const L = $("cOutL"); L.innerHTML = "";
  cinSt.forEach((st, k) => { const li = document.createElement("li"); li.textContent = st.t; li.onclick = () => cinJump(k); L.appendChild(li); });
}
function cinJump(k) {
  const st = cinSt[k]; if (!st) return;
  if (cinClip) { if (serI === cinClip.i && AU.src) { AU.currentTime = st.s; AU.play().catch(() => {}); } else serLoad(cinClip.m, cinClip.i, st.s).then(() => { serStop = cinClip.i; AU.play().catch(() => {}); }); }
  else if (cinAudio) { serLoad(cinRng.m, st.i, st.at).then(() => { serStop = cinRng.b; AU.play().catch(() => {}); }); }
  else { cinI = st.p; cinShow(); }
  if (innerWidth < 760) $("cinema").classList.remove("outon");
}
function cinSetStation(k, txt) {
  if (k === cinStK) return; cinStK = k;
  $("cOutL").querySelectorAll("li").forEach((li, j) => { li.classList.toggle("now", j === k); li.classList.toggle("past", j < k); });
  const cur = $("cOutL").children[k]; if (cur) cur.scrollIntoView({ block: "center", behavior: "smooth" });
  $("cStN").textContent = `${AR(k + 1)} / ${AR(cinSt.length)}`;
  cinPickScene(txt, true); cinMapFor(txt);
}
// المشهد: ما تذكره المحطة أولًا، ثم تتبدّل المناظر كل ١٢ ثانية تقريبًا
function cinPickScene(txt, force) {
  const kw = kwPick(KW_SCENE, txt || ""), now = Date.now();
  if (!force && now - cinScT < 12000) return; cinScT = now;
  const cur = $("cScene").dataset.k;
  let k = force && kw ? kw : null;
  if (!k || k === cur) { const pool = cinSet.filter(s => s !== cur); k = pool[(cinScI++) % pool.length] || cur; }
  if (k !== cur) { $("cScene").dataset.k = k; cinScene(k, true); }
}
function cinMapFor(txt) {
  // خريطة الغزوة تتقدّم على الخرائط العامة، وإلا فالمكان المذكور، ثم خريطة الحلقة
  const kw = kwPick(KW_MAP, txt || ""), ep = EP_MAP[cinEp.id], war = { badr: 1, uhud: 1, khandaq: 1, hijra: 1, habasha: 1, hudaybiya: 1, khaybar: 1, muta: 1, fath: 1, hunayn: 1, tabuk: 1 };
  const key = war[ep] ? ep : (kw || ep), box = $("cMapIn");
  if (!key || !MAPS[key]) { box.hidden = true; return; }
  const sig = key + "|" + (txt || "").slice(0, 80); if (sig === cinKey) return; cinKey = sig;
  box.hidden = false; box.innerHTML = mapFor(key, txt) + `<span>${MAPS[key].t}</span>`; box.dataset.k = key;
}
function cinPar(k, x) {
  if (k === cinParK || !x.t[k]) return; cinParK = k;
  const e = $("cCap").querySelector(".cpar"); if (!e) return;
  e.classList.add("fade"); setTimeout(() => { e.textContent = x.t[k]; e.classList.remove("fade"); }, 300);
}
// المقطع الصوتي المختار للحلقة، ونصّه المفرَّغ من الصوت نفسه بتوقيت كل جملة (subs/<رقم>.json)
let cinClip = null;
async function clipLoad(id) {
  const c = SIRA_CLIPS[id]; if (!c) return null; if (c.L) return c;
  try { const r = await fetch(`subs/${id}.json`); if (!r.ok) return null; Object.assign(c, await r.json()); return c; } catch { return null; }
}
const clipLineAt = (c, t) => { let k = -1; for (let j = 0; j < c.L.length; j++) { if (c.L[j][0] <= t + .15) k = j; else break; } return k; };
const clipCredit = c => c.m === "dhilal" ? "الصوت: «في ظلال السيرة» — إذاعة القرآن الكريم" : "الصوت: الشيخ محمد سيد حاج رحمه الله";
// يظهر نص الجملة كلمةً كلمة بسرعة نطقها
function clipShowLine(k) {
  const c = cinClip, e = $("cCap").querySelector(".cpar"); if (!e || k === cinParK) return; cinParK = k;
  const L = c.L[k]; if (!L) { e.textContent = ""; return; }
  const words = L[2].split(/\s+/), dur = Math.max(.6, (L[1] - L[0]) / (AU.playbackRate || 1)), step = Math.min(.35, dur * .8 / words.length);
  e.innerHTML = ""; words.forEach((w, j) => { const sp = document.createElement("span"); sp.className = "w"; sp.style.animationDelay = (j * step).toFixed(2) + "s"; sp.textContent = w; e.appendChild(sp); e.appendChild(document.createTextNode(" ")); });
  // المشهد والخريطة بحسب ما يُقال الآن، مع الجملتين المجاورتين
  const ctx = [c.L[k - 1], L, c.L[k + 1]].filter(Boolean).map(l => l[2]).join(" ");
  const sk = kwPick(KW_SCENE, L[2]) ? L[2] : ctx; cinPickScene(sk, !!kwPick(KW_SCENE, sk)); cinMapFor(kwPick(KW_MAP, L[2]) ? L[2] : ctx);
}
function cinFinish() {
  watchDay(); const st = siraSt(); if (st.watch) delete st.watch[cinEp.id]; st.seen = st.seen || {}; st.seen[cinEp.id] = 1; save(); toast("✓ خُتمت مشاهدة الحلقة"); try { renderSira(); } catch {}
  $("cCap").innerHTML = `<b class="cep">صلّى الله عليه وسلّم</b>`; $("cProg").style.width = "100%"; cinT = setTimeout(cinClose, 4000);
}
async function watchEp(id, pref, startK) {
  if (SIRA_CLIPS[id] && pref !== "read") { const c = await clipLoad(id); if (c) return watchClip(id, c, startK); }
  cinClip = null; return watchEp0(id, pref, startK);
}
function watchClip(id, c, startK) {
  const x = SIRA.find(e => e.id === id); cinEp = x; cinClip = c; cinPlay = true; cinScI = 0; cinStK = -1; cinKey = ""; cinParK = -1; cinSec = 0; cinLastT = -1; cinCapped = false; cinScT = 0;
  $("cTitle").textContent = x.h; keepAwake(true); $("cCapQ").hidden = true; $("cMap").hidden = !x.route; $("cMapIn").classList.remove("big");
  cinSet = [...new Set([...(EP_SCENES[id] || [x.scene || "desert"]), x.scene || "desert", ...SCENE_SET[x.era]])];
  $("cScene").dataset.k = cinSet[0]; cinScene(cinSet[0]);
  $("cinema").hidden = false; $("cinema").classList.toggle("outon", innerWidth >= 760); $("cPlay").textContent = "❚❚";
  clearInterval(cinSc); clearTimeout(cinT);
  fxStop(); $("cFx").hidden = true; cinT = null; cinAudio = true; cinSt = c.ch.map(([t0, t]) => ({ t, s: t0 })); cinOutline();
  $("cCap").innerHTML = `<small class="cnow">${c.m === "dhilal" ? "🎙 في ظلال السيرة" : "📚 الشيخ محمد سيد حاج"}</small><b class="cep"></b><p class="cpar"></p><small class="cmeta"></small><small class="ccopy"></small>`;
  $("cCap").querySelector(".cep").textContent = c.h; $("cCap").querySelector(".ccopy").textContent = `© تطبيق صلوات · ${clipCredit(c)}`;
  cinRng = { m: c.m, a: c.i, b: c.i, total: c.b - c.a };
  const st = siraSt(); st.watch = st.watch || {}; const wp = st.watch[id];
  const sk = startK != null ? cinSt[startK] : null, resume = !sk && wp && wp.m === c.m && wp.i === c.i && wp.t > c.a + 5 && wp.t < c.b - 10;
  AU.pause();
  serLoad(c.m, c.i, sk ? sk.s : resume ? wp.t : c.a).then(() => { serStop = c.i; auUI(); auToggle(); });
  if (resume) toast("تُتابع من حيث توقّفت");
  cinSc = setInterval(() => { if (!AU.paused) cinPickScene("", false); }, 4000);
  $("cRate").textContent = "×" + AR(auRate);
}
function watchEp0(id, pref, startK) {
  const x = SIRA.find(e => e.id === id); cinEp = x; cinI = 0; cinPlay = true; cinScI = 0; cinStK = -1; cinKey = ""; cinParK = -1; cinSec = 0; cinLastT = -1; cinCapped = false; cinScT = 0;
  $("cTitle").textContent = x.h; keepAwake(true); $("cCapQ").hidden = true;
  $("cMap").hidden = true; $("cMapIn").classList.remove("big");
  cinSet = [...new Set([...(EP_SCENES[id] || [x.scene || "desert"]), x.scene || "desert", ...SCENE_SET[x.era]])];
  $("cScene").dataset.k = cinSet[0]; cinScene(cinSet[0]);
  $("cinema").hidden = false; $("cinema").classList.toggle("outon", innerWidth >= 760); $("cPlay").textContent = "❚❚";
  clearInterval(cinSc); clearTimeout(cinT);
  const au = epAudio(x, pref);
  cinAudio = !!au; cinSt = epStations(x, au ? au.m : pref); cinOutline();
  $("cCap").innerHTML = `<small class="cnow">${!au ? "📖 قراءة مصوّرة" : au.m === "dhilal" ? "🎙 في ظلال السيرة" : "📚 الشيخ محمد سيد حاج"}</small><b class="cep"></b><p class="cpar"></p><small class="cmeta"></small>`;
  if (cinAudio) {
    // المشاهدة بالصوت: «في ظلال السيرة» حتى خيبر، ثم دروس الشيخ محمد سيد حاج إلى الوفاة
    const S = SERIES[au.m];
    cinRng = { m: au.m, a: au.a - 1, b: au.b - 1, total: S.eps.slice(au.a - 1, au.b).reduce((t, e) => t + e[2], 0) };
    const st = siraSt(); st.watch = st.watch || {}; const wp = st.watch[id];
    const sk = startK != null ? cinSt[startK] : null;
    const resume = !sk && wp && wp.m === au.m && wp.i >= au.a - 1 && wp.i <= au.b - 1;
    AU.pause();
    serLoad(au.m, sk ? sk.i : resume ? wp.i : au.a - 1, sk ? sk.at : resume ? wp.t : 0).then(() => { serStop = au.b - 1; auUI(); auToggle(); });
    if (resume) toast("تُتابع من حيث توقّفت");
    cinSc = setInterval(() => { if (!AU.paused) cinPickScene("", false); }, 4000);
    cinTick();
  } else {
    if (startK != null && cinSt[startK]) cinI = cinSt[startK].p;
    cinDurs = x.t.map(p => Math.max(6000, p.length * 80) / cinSpeed); cinShow();
    cinSc = setInterval(() => { if (cinPlay) cinPickScene("", false); }, 4000);
  }
  $("cRate").textContent = "×" + AR(cinAudio ? auRate : cinSpeed);
  $("cFx").hidden = cinAudio; $("cFx").textContent = S.set.fx === false ? "🔇" : "🔊"; if (!cinAudio) fxSet($("cScene").dataset.k);
}
let cinSaveT = 0;
function cinTick() {
  if (!cinEp || !cinAudio || auMode !== cinRng.m) return;
  if (cinClip) return cinTickClip();
  const S = SERIES[cinRng.m], i = serI, ep = S.eps[i], x = cinEp; if (!ep) return;
  const pos = cinPos();
  // المحطة الحالية من الفهرس
  let k = 0; cinSt.forEach((st, j) => { if (cinOffOf(st.i) + st.at <= pos + 1) k = j; });
  const cep = $("cCap").querySelector(".cep"), stT = cinSt[k] ? cinSt[k].t : ep[1];
  if (cep && cep.textContent !== stT) { cep.classList.add("fade"); setTimeout(() => { cep.textContent = stT; cep.classList.remove("fade"); }, 300); }
  // الفقرة المقابلة من نص الحلقة، على نسبة ما مضى من الصوت
  const pk = Math.min(x.t.length - 1, Math.floor(pos / cinRng.total * x.t.length));
  cinPar(pk, x);
  cinSetStation(k, stT + " " + (x.t[pk] || ""));
  const cm = $("cCap").querySelector(".cmeta"); if (cm) cm.textContent = `${cinRng.m === "dhilal" ? "الحلقة" : "الدرس"} ${AR(i + 1)}${cinRng.b > cinRng.a ? ` · ${AR(i - cinRng.a + 1)} من ${AR(cinRng.b - cinRng.a + 1)}` : ""} · ${fmtT(AU.currentTime)} / ${fmtT(AU.duration || ep[2])}`;
  $("cProg").style.transition = "width .5s linear"; $("cProg").style.width = Math.min(100, pos / cinRng.total * 100) + "%";
  $("cPlay").textContent = AU.paused ? "▶" : "❚❚";
  $("cScene").style.animationPlayState = AU.paused ? "paused" : "running";
  $("cinema").classList.toggle("paused", AU.paused);
  // ربع ساعة من المشاهدة: وقفة لطيفة، ثم يتابع من شاء
  const t = AU.currentTime || 0;
  if (!AU.paused && cinLastT >= 0 && t > cinLastT && t - cinLastT < 3) cinSec += (t - cinLastT);
  cinLastT = t;
  if (!cinCapped && cinSec >= 900) { cinCapped = true; AU.pause(); $("cCapQ").hidden = false; $("cinema").classList.add("capq"); }
  const now = Date.now();
  if (AU.currentTime > 5 && now - cinSaveT > 5000) { cinSaveT = now; const st = siraSt(); st.watch = st.watch || {}; st.watch[cinEp.id] = { m: cinRng.m, i, t: Math.floor(AU.currentTime) }; save(); }
}
// حفظ تلقائي: صوت الحلقة بعد نصف دقيقة من مشاهدتها، والحلقة التالية مسبقًا على الواي فاي
const onWifi = () => { const c = navigator.connection; return !c || (!c.saveData && c.type !== "cellular" && !/2g|3g/.test(c.effectiveType || "")); };
function clipAutoCache(c) {
  if (c.cached) return; c.cached = 1;
  if (c.m === "dhilal" || onWifi()) dlAdd([[c.m, c.i]], true);
  const nxt = SIRA_CLIPS[cinEp.id + 1];
  if (nxt && onWifi()) clipLoad(cinEp.id + 1).then(n => { if (n && n.m === "dhilal") dlAdd([[n.m, n.i]], true); });
}
function cinTickClip() {
  const c = cinClip; if (serI !== c.i) return;
  const t = AU.currentTime || 0;
  if (t - c.a > 30 && !AU.paused) clipAutoCache(c);
  if (t >= c.b - .25 && !cinT) { AU.pause(); cinFinish(); return; }
  let k = 0; cinSt.forEach((st, j) => { if (st.s <= t + .5) k = j; });
  if (k !== cinStK) { cinStK = k; $("cOutL").querySelectorAll("li").forEach((li, j) => { li.classList.toggle("now", j === k); li.classList.toggle("past", j < k); }); const cur = $("cOutL").children[k]; if (cur) cur.scrollIntoView({ block: "center", behavior: "smooth" }); $("cStN").textContent = `${AR(k + 1)} / ${AR(cinSt.length)}`; }
  clipShowLine(clipLineAt(c, t));
  const cm = $("cCap").querySelector(".cmeta"); if (cm) cm.textContent = `${c.m === "dhilal" ? "الحلقة" : "الدرس"} ${AR(c.i + 1)} · ${fmtT(Math.max(0, t - c.a))} / ${fmtT(c.b - c.a)}`;
  $("cProg").style.transition = "width .5s linear"; $("cProg").style.width = Math.min(100, Math.max(0, (t - c.a) / (c.b - c.a) * 100)) + "%";
  $("cPlay").textContent = AU.paused ? "▶" : "❚❚";
  $("cScene").style.animationPlayState = AU.paused ? "paused" : "running";
  $("cinema").classList.toggle("paused", AU.paused);
  const now = Date.now();
  if (t > c.a + 5 && now - cinSaveT > 5000) { cinSaveT = now; const st = siraSt(); st.watch = st.watch || {}; st.watch[cinEp.id] = { m: c.m, i: c.i, t: Math.floor(t) }; save(); }
}
AU.addEventListener("timeupdate", cinTick); AU.addEventListener("pause", cinTick); AU.addEventListener("play", cinTick);
AU.addEventListener("ended", () => {
  if (cinEp && cinClip && serI === cinClip.i && !cinT) { cinFinish(); return; }
  if (cinEp && cinAudio && !cinClip && serI >= cinRng.b) {
    const st = siraSt(); if (st.watch) delete st.watch[cinEp.id]; st.seen = st.seen || {}; st.seen[cinEp.id] = 1; save(); toast("✓ خُتمت مشاهدة الحلقة"); try { renderSira(); } catch {}
    $("cCap").innerHTML = `<b class="cep">صلّى الله عليه وسلّم</b>`; $("cProg").style.width = "100%"; cinT = setTimeout(cinClose, 4000);
  }
});
function cinShow() {
  clearTimeout(cinT); const x = cinEp; if (!x) return;
  if (cinI >= x.t.length) { $("cCap").innerHTML = `<b class="cep">صلّى الله عليه وسلّم</b>`; { watchDay(); const st = siraSt(); st.seen = st.seen || {}; st.seen[x.id] = 1; save(); try { renderSira(); } catch {} } $("cProg").style.width = "100%"; cinT = setTimeout(cinClose, 4000); return; }
  if (x.route && cinI === 1 && !$("cScene").querySelector(".route")) $("cScene").insertAdjacentHTML("beforeend", routeSVG(x.route));
  if (x.route && cinI === 3) $("cScene").querySelectorAll("svg")[1]?.remove();
  { const k = cinSt.findIndex(st => st.p === cinI); if (k >= 0) { const cep = $("cCap").querySelector(".cep"); if (cep) cep.textContent = cinSt[k].t; cinSetStation(k, x.t[cinI]); } }
  cinPar(cinI, x);
  const tot = cinDurs.reduce((a, b) => a + b, 0), done = cinDurs.slice(0, cinI).reduce((a, b) => a + b, 0);
  $("cProg").style.transition = "none"; $("cProg").style.width = (done / tot * 100) + "%";
  requestAnimationFrame(() => { $("cProg").style.transition = `width ${cinDurs[cinI]}ms linear`; $("cProg").style.width = ((done + cinDurs[cinI]) / tot * 100) + "%"; });
  $("cPlay").textContent = "❚❚";
  cinT = setTimeout(() => { cinI++; cinShow(); }, cinDurs[cinI]);
}
// إبقاء الشاشة مضاءة أثناء المشاهدة
let cinLock = null;
async function keepAwake(on) {
  try { if (window.AndroidBridge && AndroidBridge.keepScreen) AndroidBridge.keepScreen(on); } catch {}
  try { if (on) { if (!cinLock && navigator.wakeLock) cinLock = await navigator.wakeLock.request("screen"); } else if (cinLock) { cinLock.release(); cinLock = null; } } catch {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && cinEp) { cinLock = null; keepAwake(true); } });
function cinMapToggle() {
  const r = $("cScene").querySelector(".route"); if (r) { r.closest("svg").remove(); return; }
  if (cinEp && cinEp.route) $("cScene").insertAdjacentHTML("beforeend", routeSVG(cinEp.route));
}
$("cMap").onclick = cinMapToggle;
$("cRate").onclick = () => {
  if (cinAudio) { const r = [1, 1.25, 1.5, 2, 0.75]; auRate = r[(r.indexOf(auRate) + 1) % r.length]; AU.playbackRate = auRate; auUI(); }
  else { const r = [1, 1.5, 2, 0.75]; cinSpeed = r[(r.indexOf(cinSpeed) + 1) % r.length]; if (cinEp) cinDurs = cinEp.t.map(p => Math.max(6000, p.length * 80) / cinSpeed); }
  $("cRate").textContent = "×" + AR(cinAudio ? auRate : cinSpeed);
};
let cinSpeed = 1;
function cinClose() { fxStop(); cinClip = null; cinT = null; $("cCapQ").hidden = true; $("cinema").classList.remove("capq", "outon"); $("cMapIn").classList.remove("big"); keepAwake(false); clearTimeout(cinT); clearInterval(cinSc); if (cinAudio) AU.pause(); cinAudio = false; $("cinema").hidden = true; cinEp = null; }
$("cClose").onclick = cinClose;
$("cFx").onclick = () => { S.set.fx = S.set.fx === false; save(); $("cFx").textContent = S.set.fx === false ? "🔇" : "🔊"; if (S.set.fx === false) fxStop(); else fxSet($("cScene").dataset.k); };
$("cPlay").onclick = () => {
  if (cinAudio) { auToggle(); return; }
  if (cinPlay) { clearTimeout(cinT); cinPlay = false; fxStop(); $("cPlay").textContent = "▶"; const w = getComputedStyle($("cProg")).width; $("cProg").style.transition = "none"; $("cProg").style.width = w; $("cScene").style.animationPlayState = "paused"; }
  else { cinPlay = true; $("cScene").style.animationPlayState = "running"; fxSet($("cScene").dataset.k); cinShow(); }
};
$("cIdx").onclick = () => $("cinema").classList.toggle("outon");
$("cOutX").onclick = () => $("cinema").classList.remove("outon");
$("cMapIn").onclick = () => $("cMapIn").classList.toggle("big");
$("cGoOn").onclick = () => { $("cCapQ").hidden = true; $("cinema").classList.remove("capq"); AU.play().catch(() => {}); };
$("cEnd").onclick = () => { $("cCapQ").hidden = true; cinClose(); };
$("cCap").ondblclick = () => { if (!cinEp || cinClip) return; if (cinAudio) { if (serI < cinRng.b) serLoad(cinRng.m, serI + 1, 0).then(() => AU.play().catch(() => {})); return; } cinI++; cinShow(); };

$("openListen").onclick = () => { renderListen(); open("lSheet"); };

// ----- مقطع قصير للمشاركة: دقيقة من الحلقة بالصورة والنص والصوت -----
let expRec = null, expStop = null, expBlob = null;
function expWrap(g, s, w) {
  const out = []; let line = "";
  for (const word of s.split(/\s+/)) { const t = line ? line + " " + word : word; if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line); return out;
}
function expScene(kind, W, H) {
  return new Promise(r => {
    const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null);
    i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sceneSVG(kind).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" `));
  });
}
async function cinExport(opt = {}) {
  if (!cinEp || expRec) return;
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast("جهازك لا يدعم صنع المقاطع"); return; }
  const x = cinEp, DUR = opt.dur || 60, W = 540, H = 960;
  // من أين يبدأ المقطع: الموضع الحالي من الصوت، أو الفقرة الحالية في القراءة
  const au = cinAudio ? { url: await srcFor(serUrl(cinRng.m, serI)), t0: opt.t0 != null ? opt.t0 : AU.currentTime || 0, base: cinPos() } : null;
  if (cinAudio) AU.pause(); else if (cinPlay) $("cPlay").click();
  const box = $("cExpQ"); box.hidden = false; $("cExpPick").hidden = true; $("cExpRes").hidden = true; $("cExpRun").hidden = false;
  $("cExpMsg").textContent = "يُجهَّز المقطع…";
  await Promise.all(["700 40px Amiri", "28px Amiri", "18px Tajawal"].map(f => document.fonts.load(f).catch(() => {})));
  // ثلاثة مناظر: ما تذكره المحطة أولًا ثم مناظر الحلقة
  const txt0 = (cinSt[cinStK] || {}).t || "", kinds = [...new Set([kwPick(KW_SCENE, txt0), ...cinSet].filter(Boolean))].slice(0, 3);
  // في المقطع الصوتي: يتبدّل المشهد مع كل جملة بحسب ما يُقال، ولا يقل بقاؤه عن أربع ثوانٍ
  let seq = null;
  if (au && cinClip) {
    seq = []; let last = -99, rot = 0;
    cinClip.L.filter(l => l[1] > au.t0 && l[0] < au.t0 + DUR).forEach(l => {
      const at = Math.max(0, l[0] - au.t0), kw = kwPick(KW_SCENE, l[2]), cur = seq.length ? seq[seq.length - 1].k : null;
      if (kw && kw !== cur && at - last >= 4) { seq.push({ at, k: kw }); last = at; }
      else if (!kw && at - last >= 9) { const pool = cinSet.filter(k => k !== cur); seq.push({ at, k: pool[rot++ % pool.length] || cur || "desert" }); last = at; }
    });
    if (!seq.length || seq[0].at > 0) seq.unshift({ at: 0, k: kinds[0] || "desert" });
    kinds.length = 0; [...new Set(seq.map(q => q.k))].slice(0, 14).forEach(k => kinds.push(k));
    seq = seq.filter(q => kinds.includes(q.k));
  }
  const imgs = await Promise.all(kinds.map(k => expScene(k, W, H)));
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  $("cExpCv").innerHTML = ""; $("cExpCv").appendChild(cv);
  // الصوت: من الملف المحمَّل أو من المصدر مباشرة؛ وإن تعذّر صار المقطع بلا صوت
  let el = null, ac = null, dest = null, silent = !au;
  if (au) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); dest = ac.createMediaStreamDestination();
      el = new Audio(); el.crossOrigin = "anonymous"; el.preload = "auto"; el.src = au.url;
      await new Promise((ok, no) => { el.onloadedmetadata = ok; el.onerror = no; setTimeout(no, 20000); });
      el.currentTime = au.t0;
      const n = ac.createMediaElementSource(el); n.connect(dest); n.connect(ac.destination);
    } catch { silent = true; el = null; }
  }
  const tracks = [...cv.captureStream(30).getVideoTracks(), ...(el && dest ? dest.stream.getAudioTracks() : [])];
  const mime = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
  const rec = new MediaRecorder(new MediaStream(tracks), mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : {});
  const parts = []; rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
  expRec = rec;
  const stAt = pos => { let k = 0; cinSt.forEach((st, j) => { if (cinOffOf(st.i) + st.at <= pos + 1) k = j; }); return k; };
  // نص القراءة بلا صوت: فقرات متتابعة بحسب طولها
  const rdStart = cinAudio ? 0 : cinI, rdDur = x.t.map(p => Math.max(6, p.length * 0.07));
  const frame = t => {
    let stT, par;
    if (au && cinClip) { const kk = clipLineAt(cinClip, au.t0 + t); stT = cinClip.h; par = kk >= 0 ? cinClip.L[kk][2] : ""; }
    else if (au) { const pos = au.base + t, k = stAt(pos); stT = (cinSt[k] || {}).t || x.h; par = x.t[Math.min(x.t.length - 1, Math.floor(pos / cinRng.total * x.t.length))]; }
    else { let i = rdStart, acc = 0; while (i < x.t.length - 1 && acc + rdDur[i] < t) { acc += rdDur[i]; i++; } par = x.t[i]; const k = cinSt.findIndex(st => st.p === i); stT = k >= 0 ? cinSt[k].t : x.h; }
    g.fillStyle = "#05070a"; g.fillRect(0, 0, W, H);
    const pic = (im, a, z) => { if (!im) return; g.save(); g.globalAlpha = a; const s = 1.04 + .1 * z; g.translate(W / 2, H * .58); g.scale(s, s); g.translate(-W / 2 - 14 * z, -H * .58 - 8 * z); g.drawImage(im, 0, 0, W, H); g.restore(); };
    if (seq) {
      let qi = 0; seq.forEach((q, j) => { if (q.at <= t) qi = j; });
      const q = seq[qi], nx = seq[qi + 1], len = (nx ? nx.at : DUR) - q.at, f = Math.min(1, (t - q.at) / Math.max(4, len));
      if (qi > 0 && t - q.at < .8) pic(imgs[kinds.indexOf(seq[qi - 1].k)], 1, 1);
      pic(imgs[kinds.indexOf(q.k)], qi > 0 ? Math.min(1, (t - q.at) / .8) : 1, f);
    } else {
      const seg = DUR / imgs.length, si = Math.min(imgs.length - 1, Math.floor(t / seg)), f = (t - si * seg) / seg;
      pic(imgs[si], 1, f); if (f > .93 && imgs[si + 1]) pic(imgs[si + 1], (f - .93) / .07, 0);
    }
    // سحب ورمل
    g.fillStyle = "rgba(255,226,190,.16)"; [[60, 150, 70, 16], [300, 230, 55, 13], [160, 300, 45, 10]].forEach(([cx, cy, rx, ry], i) => { const X = (cx + t * (8 + i * 4)) % (W + 200) - 100; g.beginPath(); g.ellipse(X, cy, rx, ry, 0, 0, 7); g.ellipse(X + 30, cy - 10, rx * .6, ry, 0, 0, 7); g.fill(); });
    g.fillStyle = "rgba(255,220,160,.5)"; for (let i = 0; i < 40; i++) { const sp = 60 + (i % 6) * 25, X = (i * 97 + t * sp) % (W + 40) - 20, Y = 640 + (i * 53) % 300 + Math.sin(t * 2 + i) * 8; g.fillRect(X, Y, i % 4 ? 1.5 : 2.5, i % 4 ? 1.5 : 2.5); }
    // تظليل للقراءة
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(0,0,0,.6)"); gr.addColorStop(.22, "rgba(0,0,0,0)"); gr.addColorStop(.45, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.88)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.direction = "rtl"; g.textAlign = "center"; g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 10;
    g.fillStyle = "rgba(243,220,160,.75)"; g.font = "18px Tajawal, sans-serif"; g.fillText(`السيرة النبوية · الحلقة ${AR(x.id)}`, W / 2, 52);
    g.fillStyle = "#f3dca0"; g.font = "700 40px Amiri, serif"; g.fillText(x.h, W / 2, 104);
    g.font = "26px Amiri, serif"; const pl = expWrap(g, par || "", W - 64).slice(0, 7);
    let y = H - 70 - pl.length * 44;
    g.fillStyle = "#fff"; g.font = "700 30px Amiri, serif"; g.fillText(stT, W / 2, y - 20);
    g.font = "26px Amiri, serif"; g.fillStyle = "rgba(255,255,255,.94)"; pl.forEach((l, j) => g.fillText(l, W / 2, y + 26 + j * 44));
    g.shadowBlur = 0; g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(40, H - 34, W - 80, 4); g.fillStyle = "#f3dca0"; g.fillRect(W - 40 - (W - 80) * (t / DUR), H - 34, (W - 80) * (t / DUR), 4);
    g.fillStyle = "rgba(243,220,160,.7)"; g.font = "16px Tajawal, sans-serif"; g.fillText(cinClip ? `© تطبيق صلوات ﷺ · ${clipCredit(cinClip)}` : "© تطبيق صلوات ﷺ", W / 2, H - 48);
  };
  frame(0);
  try { if (el) { await ac.resume(); await el.play(); } } catch { silent = true; }
  rec.start(500);
  const t0 = performance.now();
  await new Promise(done => {
    let raf = 0, iv = 0; const end = () => { cancelAnimationFrame(raf); clearInterval(iv); done(); }; expStop = end;
    const tick = () => {
      const t = Math.min(DUR, el && !silent ? Math.max(0, el.currentTime - au.t0) : (performance.now() - t0) / 1000);
      frame(t); $("cExpMsg").textContent = `🎬 يُصنع المقطع… ${AR(Math.ceil(DUR - t))} ث`;
      if (t >= DUR || (el && el.ended)) return end();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    iv = setInterval(() => { if (document.hidden) tick(); }, 250); // يبقى يعمل إن خفتت الشاشة
  });
  const cancelled = !expRec;
  await new Promise(r => { rec.onstop = r; try { rec.stop(); } catch { r(); } });
  try { el && el.pause(); ac && ac.close(); } catch {}
  expRec = null; expStop = null;
  if (cancelled) { box.hidden = true; return; }
  expBlob = new Blob(parts, { type: (mime || "video/webm").split(";")[0] });
  $("cExpRun").hidden = true; $("cExpRes").hidden = false;
  $("cExpV").src = URL.createObjectURL(expBlob);
  $("cExpNote").textContent = silent ? "صُنع المقطع بلا صوت لأن التسجيل لم يُتح من المصدر؛ حمّل الحلقة أولًا ليكون بالصوت." : "مقطع دقيقة من الحلقة، بالصوت والنص.";
}
async function expSend(action) {
  if (!expBlob) return; if (action === "share") shareCount("v");
  const ext = expBlob.type.includes("mp4") ? "mp4" : "webm", name = `salawat-sira-${cinEp ? cinEp.id : 0}-${Date.now() % 100000}.${ext}`;
  if (NATIVE && NATIVE.vidBegin) {
    toast("لحظة…");
    const buf = new Uint8Array(await expBlob.arrayBuffer()); NATIVE.vidBegin(name);
    for (let i = 0; i < buf.length; i += 786432) { let s = ""; const c = buf.subarray(i, i + 786432); for (let j = 0; j < c.length; j += 8192) s += String.fromCharCode.apply(null, c.subarray(j, j + 8192)); NATIVE.vidChunk(btoa(s)); }
    const r = NATIVE.vidDone(expBlob.type, action, cinEp ? `السيرة النبوية — ${cinEp.h}\nمن تطبيق صلوات ﷺ` : "");
    if (action === "save") toast(r === "ok" ? "✓ حُفظ المقطع في المعرض (Movies/صلوات)" : "تعذّر الحفظ");
    return;
  }
  const file = new File([expBlob], name, { type: expBlob.type });
  if (action === "share" && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: cinEp ? `السيرة النبوية — ${cinEp.h}` : "" }); } catch {} return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(expBlob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
// اختيار المقطع من فهرس الحلقة: من محطة إلى محطة، أو من الموضع الحالي
const EXP_MAX = 180;
function expPick() {
  const c = cinClip; if (!c || expRec) return cinExport();
  AU.pause();
  const now = Math.max(c.a, AU.currentTime || c.a), F = $("cExpFrom"), T = $("cExpTo");
  F.innerHTML = ""; T.innerHTML = "";
  F.add(new Option(`الموضع الحالي (${fmtT(now - c.a)})`, now));
  c.ch.forEach(([t0, t]) => F.add(new Option(`${fmtT(t0 - c.a)} · ${t}`, t0)));
  c.ch.forEach(([, t], k) => { const end = k + 1 < c.ch.length ? c.ch[k + 1][0] : c.b; T.add(new Option(`حتى نهاية: ${t} (${fmtT(end - c.a)})`, end)); });
  const upd = () => {
    const a = +F.value; [...T.options].forEach(o => o.disabled = +o.value <= a + 3);
    if (+T.value <= a + 3) { const o = [...T.options].find(o => !o.disabled); if (o) T.value = o.value; }
    const d = Math.min(EXP_MAX, +T.value - a);
    $("cExpLen").textContent = d > 0 ? `طول المقطع: ${fmtT(d)}${+T.value - a > EXP_MAX ? " (أقصى طول ثلاث دقائق)" : ""} — يُسجَّل في وقته الحقيقي` : "اختر نهاية بعد البداية";
    $("cExpGo").disabled = !(d > 0);
  };
  F.onchange = upd; T.onchange = upd; upd();
  $("cExpQ").hidden = false; $("cExpPick").hidden = false; $("cExpRun").hidden = true; $("cExpRes").hidden = true;
}
$("cExpGo").onclick = () => { const a = +$("cExpFrom").value; cinExport({ t0: a, dur: Math.min(EXP_MAX, +$("cExpTo").value - a) }); };
$("cExp").onclick = () => cinClip ? expPick() : cinExport();
$("cExpX").onclick = () => { $("cExpPick").hidden = true; if (expRec) { expRec = null; expStop && expStop(); } else { $("cExpQ").hidden = true; expBlob = null; $("cExpV").removeAttribute("src"); } };
$("cExpShare").onclick = () => expSend("share");
$("cExpSave").onclick = () => expSend("save");
