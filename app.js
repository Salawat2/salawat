// صلوات — كل البيانات تُحفظ على الجهاز فقط (localStorage)
"use strict";

const $ = id => document.getElementById(id);
const KEY = "salawat-v1";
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
  set: { goal: 300, thr: 100, formula: "short", vib: true, snd: false },
  read: {},          // القصص المقروءة
  act: {},           // "YYYY-MM-DD" -> { story, niyya } لتحديات اليوم
  chests: {},        // صناديق التحديات المفتوحة
  qdone: {},         // التحديات التي أُعلن إنجازها
  light: 0,          // ✦ نور من الصناديق
  months: {},        // تحديات الشهر المكتملة
  niyya: { mode: "daily", sel: ["amr", "hubb", "ashr", "dream"] } // daily: نية واحدة تتجدد كل يوم، multi: نوايا يختارها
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
  if (NATIVE) try { NATIVE.sync(JSON.stringify({ days: S.days, thr: S.set.thr, goal: S.set.goal, full, niyya: todayNiyyat().map(x => x.icon + " " + x.t), niyyaAll: NIYYAT.map(x => x.icon + " " + x.t), niyyaMode: S.niyya.mode })); } catch {}
}

// ---------- التاريخ ----------
const pad = n => String(n).padStart(2, "0");
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const countOf = k => S.days[k] || 0;

// ---------- الحسابات ----------
function streakInfo() {
  const thr = S.set.thr, t = new Date();
  const todayOk = countOf(keyOf(t)) >= thr;
  let cur = 0, d = todayOk ? t : addDays(t, -1);
  while (countOf(keyOf(d)) >= thr) { cur++; d = addDays(d, -1); }
  // أطول سلسلة عبر كل الأيام المسجّلة
  const keys = Object.keys(S.days).filter(k => S.days[k] >= thr).sort();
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
document.querySelectorAll(".sheet").forEach(sh => {
  sh.addEventListener("click", e => { if (e.target === sh || e.target.closest("[data-close]")) close(sh); });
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
function renderHome() {
  const k = todayKey(), n = countOf(k), goal = S.set.goal, st = streakInfo();
  const shown = countOf(dayFor());
  $("today").textContent = AR(shown);
  $("dayLbl").textContent = pickDay ? "أمس" : "اليوم";
  const inHundred = shown % 100;
  $("ring").style.strokeDashoffset = C - (C * (shown > 0 && inHundred === 0 ? 100 : inHundred)) / 100;
  $("toNext").textContent = `${AR(100 - inHundred)} للكنز التالي`;
  const pct = Math.min(100, Math.round((n / goal) * 100));
  $("goalTxt").textContent = `هدف اليوم: ${AR(n)} / ${AR(goal)}`;
  $("goalPct").textContent = n >= goal ? "تمّ ✓" : pct + "%";
  $("goalBar").style.width = pct + "%";
  $("tCount").textContent = AR(Math.min(S.treasures, TREASURES.length));

  // الويدجت
  $("wDays").textContent = AR(st.cur);
  $("wFlame").classList.toggle("dead", st.cur === 0);
  const left = Math.max(0, S.set.thr - n);
  $("wTitle").textContent = st.cur ? `سلسلة ${AR(st.cur)} ${st.cur === 1 ? "يوم" : st.cur <= 10 ? "أيام" : "يومًا"}` : "ابدأ سلسلتك اليوم";
  $("wSub").innerHTML = st.todayOk
    ? `أحسنت! حافظت على سلسلتك اليوم ✓ · أطول سلسلة: ${AR(st.longest)}`
    : st.cur
      ? `باقٍ <b style="color:var(--gold2)">${AR(left)}</b> صلاة لتحافظ على السلسلة اليوم`
      : `صلِّ ${AR(left)} صلاة اليوم لتبدأ أول يوم في سلسلتك`;
  const wk = $("wWeek"); wk.innerHTML = "";
  for (let i = 6; i >= 0; i--) {
    const d = addDays(new Date(), -i), c = countOf(keyOf(d)), el = document.createElement("i");
    el.textContent = i === 0 ? "اليوم" : DAYS[d.getDay()];
    if (c >= S.set.thr) el.classList.add("ok"); else if (c > 0) el.classList.add("part");
    if (i === 0) el.classList.add("today");
    wk.appendChild(el);
  }

  // الجمعة
  const now = new Date(), dow = now.getDay(), fr = $("friday");
  if (dow === 5 || (dow === 4 && now.getHours() >= 17)) {
    fr.hidden = false;
    fr.innerHTML = `<b>${dow === 5 ? "يوم الجمعة" : "ليلة الجمعة"}</b> — «أكثِروا عليَّ من الصلاة يوم الجمعة وليلة الجمعة». اجعل هدفك اليوم أكبر 🤍`;
  } else fr.hidden = true;

  const f = FORMULAS.find(x => x.id === S.set.formula) || FORMULAS[0];
  $("formula").innerHTML = `${f.text}<small>اضغط لتغيير الصيغة</small>`;
  $("formula").classList.toggle("long", f.text.length > 60);
  $("dateLine").textContent = `${DAYS[now.getDay()]} ${AR(now.getDate())} ${MONTHS[now.getMonth()]}`;

  renderNiyyaCard();
  renderQuestChip();
  renderStoryDay();
  renderLog();
  if ("setAppBadge" in navigator) { (st.cur ? navigator.setAppBadge(st.cur) : navigator.clearAppBadge()).catch(() => {}); }
}

// كل إضافة تُسجَّل كقيد مستقل (العدد، الوقت، المصدر) حتى يمكن حذف قيد خاطئ
const SRC = { manual: "تسجيل", tasbeeh: "المسبحة الإلكترونية", widget: "الويدجت" };
let session = null; // قيد جلسة المسبحة المفتوحة الآن

function add(amount, e, src = "manual", dayKey = todayKey()) {
  const k = dayKey, isToday = k === todayKey(), before = countOf(k), after = before + amount;
  S.days[k] = after;
  const log = (S.log[k] = S.log[k] || []);
  if (src === "tasbeeh" && session && log.includes(session)) session.n += amount;
  else { const en = { n: amount, t: Date.now(), src }; log.push(en); if (src === "tasbeeh") session = en; }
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
  } else if (newOnes && S.set.vib) tick(true);
  const b = $("today"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  renderHome();
  if (newOnes) {
    sparks(src === "tasbeeh" ? "counter" : "today");
    // عند إضافة عدد كبير دفعة واحدة تظهر مكافأة واحدة تجمع الكنوز الجديدة
    setTimeout(() => showReward(hundreds * 100, S.treasures - 1, newOnes, isToday), 350);
  } else if (isToday && before < S.set.goal && after >= S.set.goal) toast("🎉 أتممت هدف اليوم، زادك الله نورًا");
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
[[10, ""], [33, "دورة مسبحة"], [100, ""], [300, ""], [500, ""], [1000, "ألف"]].forEach(([n, hint]) => {
  const b = document.createElement("button");
  b.innerHTML = `<span dir="ltr">+${AR(n)}</span>${hint ? `<small>${hint}</small>` : ""}`;
  b.onclick = () => addManual(n);
  $("quick").appendChild(b);
});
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
  if (!log.length && legacy <= 0) { el.innerHTML = `<div class="empty">لم تسجّل شيئًا ${pickDay ? "لأمس" : "اليوم"} بعد</div>`; return; }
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
$("widget").onclick = () => go("streak");
$("goTreasures").onclick = () => go("treasures");
// ---------- النوايا ----------
const dayIndex = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const niyyaOfDay = () => NIYYAT[dayIndex() % NIYYAT.length];
function todayNiyyat() {
  if (S.niyya.mode === "daily") return [niyyaOfDay()];
  const l = NIYYAT.filter(x => S.niyya.sel.includes(x.id));
  return l.length ? l : [niyyaOfDay()];
}
function renderNiyyaCard() {
  const l = todayNiyyat();
  $("nIcon").textContent = l[0].icon;
  if (S.niyya.mode === "daily") {
    $("nTitle").textContent = "نية اليوم: " + l[0].t;
    $("nSub").textContent = "جدّد نيتك قبل أن تصلّي عليه ﷺ · اضغط لترى النوايا كلها";
  } else {
    $("nTitle").textContent = `نواياك اليوم (${AR(l.length)})`;
    $("nSub").textContent = l.map(x => x.t).join(" · ");
  }
}
function renderNiyyat() {
  seg($("nMode"), ["daily", "multi"], S.niyya.mode, v => v === "daily" ? "نية واحدة تتجدد كل يوم" : "نوايا متعددة كل يوم", v => S.niyya.mode = v);
  const daily = S.niyya.mode === "daily", today = niyyaOfDay(), L = $("nList");
  $("nHint").textContent = daily ? "يعرض التطبيق كل يوم نية جديدة. لتختار نواياك بنفسك اختر «نوايا متعددة»."
    : `اختر ما تستحضره من النوايا (${AR(S.niyya.sel.length)} مختارة)، وتبقى معك كل يوم.`;
  L.innerHTML = "";
  NIYYAT.forEach(n => {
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
    if (!daily) b.onclick = () => {
      const i = S.niyya.sel.indexOf(n.id);
      if (i >= 0) S.niyya.sel.splice(i, 1); else S.niyya.sel.push(n.id);
      save(); renderNiyyat(); renderNiyyaCard();
    };
    L.appendChild(b);
  });
}
// ---------- القصص ----------
let libCat = "all", rdList = STORIES, rdIdx = 0;
const catOf = id => STORY_CATS.find(c => c.id === id) || STORY_CATS[0];
const storyOfDay = () => STORIES[(dayIndex() * 7) % STORIES.length];
function renderStoryDay() {
  const st = storyOfDay();
  $("sdIc").textContent = catOf(st.cat).icon; $("sdT").textContent = st.h;
  $("sdS").textContent = S.read[st.id] ? "✓ قرأتها اليوم — اضغط لتقرأ غيرها" : st.t.slice(0, 70) + "…";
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
function openStory(i, list = rdList) {
  rdList = list; rdIdx = (i + list.length) % list.length; const x = list[rdIdx];
  $("rdCat").textContent = catOf(x.cat).icon + " " + catOf(x.cat).t;
  $("rdNo").textContent = `${AR(rdIdx + 1)} / ${AR(list.length)}`;
  $("rdT").textContent = x.h; $("rdB").textContent = x.t; $("rdS").textContent = "المصدر: " + x.s;
  $("rdL").innerHTML = x.l ? "<b>💡 العبرة: </b>" : ""; if (x.l) $("rdL").append(x.l); $("rdL").hidden = !x.l;
  if (!S.read[x.id]) { S.read[x.id] = 1; }
  mark("story"); save();
  open("rdSheet"); $("rdSheet").querySelector(".box").scrollTop = 0;
  if ($("libSheet").classList.contains("on")) renderLib();
  renderStoryDay();
}
$("rdPrev").onclick = () => openStory(rdIdx - 1, rdList);
$("rdNext").onclick = () => openStory(rdIdx + 1, rdList);
$("rdShare").onclick = () => { const x = rdList[rdIdx]; shareText(`📜 ${x.h}\n\n${x.t}\n\n${x.l ? "💡 " + x.l + "\n" : ""}المصدر: ${x.s}\n\nاللهم صلِّ وسلّم على نبينا محمد ﷺ`); };
$("storyDay").onclick = () => openStory(STORIES.indexOf(storyOfDay()), STORIES);
$("openLib").onclick = () => { renderLib(); open("libSheet"); };

$("niyyaCard").onclick = () => { mark("niyya"); renderNiyyat(); open("nSheet"); };

// ---------- التحديات ----------
function mark(what) { const k = todayKey(), a = (S.act[k] = S.act[k] || {}); if (!a[what]) { a[what] = 1; save(); } }
const entriesOf = k => (S.log[k] || []).filter(e => keyOf(new Date(e.t)) === k);
function questsFor(k) {
  const d = parseKey(k), di = dayIndex(d), fri = d.getDay() === 5, goal = S.set.goal * (fri ? 2 : 1);
  const main = { id: "goal", icon: fri ? "🕌" : "🎯", t: fri ? `يوم الجمعة: ضاعِف هدفك — ${AR(goal)} صلاة` : `صلِّ ${AR(goal)} صلاة اليوم`, goal };
  return [main, QUESTS[di % QUESTS.length], QUESTS[(di + 3) % QUESTS.length]].map(q => {
    let v = 0;
    switch (q.id) {
      case "goal": v = countOf(k); break;
      case "times3": v = (S.log[k] || []).length; break;
      case "morning": v = entriesOf(k).filter(e => new Date(e.t).getHours() < 12).reduce((a, e) => a + e.n, 0); break;
      case "evening": v = entriesOf(k).filter(e => new Date(e.t).getHours() >= 18).reduce((a, e) => a + e.n, 0); break;
      case "dhikr": v = ADHKAR.filter(x => ((S.adhkar[k] || {})[x.id] || 0) >= x.goal).length; break;
      case "story": case "niyya": v = (S.act[k] || {})[q.id] || 0; break;
      case "chests": v = Math.floor(countOf(k) / 100); break;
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
    toast(qs.every(q => q.done) ? "🎁 أنجزت تحديات اليوم كلها! افتح الصندوق" : `✓ أنجزت تحديًا: ${fresh[0].t}`);
  }
  const mi = monthInfo();
  if (mi.done >= mi.target && !S.months[mi.ym]) { S.months[mi.ym] = 1; setTimeout(() => toast(`🏆 أتممت تحدي ${mi.name}! بارك الله فيك`), 2400); }
}
function renderQuestChip() {
  const qs = questsFor(todayKey()), n = qs.filter(q => q.done).length, got = S.chests[todayKey()];
  $("qcS").textContent = got ? "✓ فتحت صندوق اليوم — أحسنت" : n === 3 ? "🎁 صندوقك جاهز، افتحه الآن" : qs.find(q => !q.done).t;
  $("qcT").textContent = `تحديات اليوم ${AR(n)}/3`;
  $("qcBar").style.width = (n / 3) * 100 + "%";
}
$("qChip").onclick = () => go("streak");
function renderChallenges() {
  const st = streakInfo(), k = todayKey(), qs = questsFor(k);
  $("hDays").textContent = AR(st.cur);
  $("hTitle").textContent = st.cur ? `${AR(st.cur)} ${st.cur === 1 ? "يوم" : st.cur <= 10 ? "أيام" : "يومًا"} على التوالي` : "ابدأ سلسلتك اليوم";
  $("hSub").textContent = st.todayOk ? "✓ حافظت على سلسلتك اليوم، أكمِلها غدًا" : `صلِّ ${AR(Math.max(0, S.set.thr - countOf(k)))} صلاة اليوم لتشتعل السلسلة`;
  $("hLight").textContent = AR(S.light);
  const wk = $("hWeek"); wk.innerHTML = "";
  const sat = addDays(new Date(), -((new Date().getDay() + 1) % 7)); // الأسبوع من السبت
  for (let i = 0; i < 7; i++) {
    const d = addDays(sat, i), c = countOf(keyOf(d)), e = document.createElement("div");
    const ok = c >= S.set.thr, today = keyOf(d) === k;
    e.className = (ok ? "ok" : c > 0 ? "part" : "") + (today ? " today" : "");
    e.innerHTML = `${today ? "اليوم" : DAYS[d.getDay()]}<i>${ok ? "✓" : ""}</i>`;
    wk.appendChild(e);
  }
  const done = qs.filter(q => q.done).length;
  $("qLeft").textContent = `${AR(done)} من 3`;
  const L = $("qList"); L.innerHTML = "";
  qs.forEach(q => {
    const e = document.createElement("div"); e.className = "quest" + (q.done ? " done" : "");
    e.innerHTML = `<span class="qi">${q.icon}</span><div class="qb"><b></b><div class="qbar"><i style="width:${(q.v / q.goal) * 100}%"></i><span dir="ltr">${AR(q.v)} / ${AR(q.goal)}</span></div></div><span class="qr">${q.done ? "✅" : "🎁"}</span>`;
    e.querySelector("b").textContent = q.t;
    L.appendChild(e);
  });
  const got = S.chests[k], ready = done === 3 && !got, cb = $("chestBtn");
  cb.className = "chest" + (ready ? " ready" : got ? " got" : "");
  $("chestIc").textContent = got ? "✨" : "🎁";
  $("chestT").textContent = got ? "فتحت صندوق اليوم ✓" : ready ? "افتح صندوق اليوم!" : "صندوق اليوم";
  $("chestS").textContent = got ? "عُد غدًا لتحديات جديدة" : ready ? "اضغط لتأخذ جائزتك" : `أكمل التحديات الثلاثة ليُفتح (${AR(done)}/3)`;

  const mi = monthInfo();
  $("mTitle").textContent = `تحدي ${mi.name}: أكمل ${AR(mi.target)} تحديًا يوميًا`;
  $("mSub").textContent = mi.done >= mi.target ? "🏆 أتممته! لك وسام الشهر" : `باقٍ ${AR(mi.left)} ${mi.left === 1 ? "يوم" : "أيام"} على نهاية الشهر`;
  $("mBar").style.width = (mi.done / mi.target) * 100 + "%";
  $("mTxt").textContent = `${AR(mi.done)}/${AR(mi.target)}`; $("mTxt").dir = "ltr";
  $("mBadge").classList.toggle("won", mi.done >= mi.target);
}
$("chestBtn").onclick = () => {
  const k = todayKey();
  if (S.chests[k] || !questsFor(k).every(q => q.done)) return;
  S.chests[k] = 1; S.light += 30; save();
  const r = TREASURES[Math.floor(Math.random() * TREASURES.length)];
  $("cText").textContent = r.t; $("cSrc").textContent = r.s;
  tick(true); sparks("chestBtn"); open("cSheet"); renderChallenges(); renderQuestChip();
};

// ---------- السلسلة ----------
let calMonth = new Date(); calMonth.setDate(1);
function level(c) {
  if (!c) return ""; if (c >= S.set.goal) return "l4";
  const p = c / S.set.goal; return p >= 0.66 ? "l3" : p >= 0.33 ? "l2" : "l1";
}
function renderStreak() {
  renderChallenges();
  const st = streakInfo();
  $("sCur").textContent = AR(st.cur); $("sLong").textContent = AR(st.longest);
  $("sTotal").textContent = AR(total()); $("sBest").textContent = AR(best());
  $("streakRule").textContent = `يُحسب اليوم في السلسلة إذا بلغت فيه ${AR(S.set.thr)} صلاة أو أكثر. السلسلة لا تنقطع حتى ينتهي اليوم، فلا تقلق إن لم تُكمل بعد. (يمكنك تغيير الشرط من الإعدادات)`;

  const ch = $("chart"); ch.innerHTML = "";
  const vals = []; for (let i = 29; i >= 0; i--) vals.push(countOf(keyOf(addDays(new Date(), -i))));
  const mx = Math.max(S.set.goal, ...vals);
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
    e.className = "d " + level(c) + (k === tk ? " today" : "") + (dt > now ? " fut" : "");
    e.textContent = AR(i); e.title = `${AR(c)} صلاة`;
    e.onclick = () => toast(`${AR(i)} ${MONTHS[dt.getMonth()]}: ${AR(c)} صلاة`);
    cal.appendChild(e);
  }

  const bd = $("badges"); bd.innerHTML = "";
  BADGES.forEach(b => {
    const on = S.badges.includes(b.id), e = document.createElement("div");
    e.className = "badge" + (on ? "" : " lock");
    e.innerHTML = `<span class="e">${b.icon}</span><b>${b.name}</b><small>${b.desc}</small>`;
    bd.appendChild(e);
  });
}
$("calPrev").onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); renderStreak(); };
$("calNext").onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); renderStreak(); };

function checkBadges() {
  const st = streakInfo(), s = { total: total(), best: best(), longest: st.longest };
  BADGES.forEach(b => {
    if (!S.badges.includes(b.id) && b.test(s)) {
      S.badges.push(b.id); save();
      setTimeout(() => toast(`${b.icon} وسام جديد: ${b.name}`), $("reward").classList.contains("on") ? 2500 : 600);
    }
  });
}

// ---------- الكنوز ----------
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
    e.querySelector(".share").onclick = () => shareText(`${r.t}\n${r.s}\n\nاللهم صلِّ وسلّم على نبينا محمد ﷺ`);
    L.appendChild(e);
  }
  if (opened < TREASURES.length) {
    const need = 100 - (countOf(todayKey()) % 100), e = document.createElement("div");
    e.className = "card treasure locked";
    e.innerHTML = `<span class="lk">🔒</span><div>الكنز التالي يُفتح بعد <b style="color:var(--gold2)">${AR(need)}</b> صلاة<br><small>باقٍ ${AR(TREASURES.length - opened)} كنزًا لم تُفتح بعد</small></div>`;
    L.prepend(e);
  }
}
async function shareText(t) {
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
  const r = n % g; $("dRing").style.strokeDashoffset = C - C * ((n && !r) ? 1 : r / g);
}
$("dCounter").addEventListener("pointerdown", e => {
  e.preventDefault(); const n = dCount(curD.id) + 1; setD(curD.id, n);
  ripple($("dCounter"), e); tick(n === curD.goal);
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
  seg($("goalSeg"), [100, 200, 300, 500, 1000, 2000], S.set.goal, AR, v => S.set.goal = v);
  seg($("thrSeg"), [1, 10, 33, 100, 300], S.set.thr, v => v === 1 ? "أي عدد" : AR(v), v => S.set.thr = v);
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
$("importFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!d.days) throw 0;
    S = Object.assign(fresh(), d); S.set = Object.assign(fresh().set, d.set); save(); renderAll(); renderSettings(); toast("تمت الاستعادة ✓");
  } catch { toast("الملف غير صالح"); }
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
const RENDER = { home: renderHome, streak: renderStreak, treasures: renderTreasures, adhkar: renderAdhkar, virtues: renderVirtues };
let curView = "home";
function go(v) {
  curView = v;
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  RENDER[v](); scrollTo({ top: 0 });
  if (location.hash.slice(1) !== v) history.replaceState(null, "", v === "home" ? location.pathname + location.search : "#" + v);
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
if (!NATIVE && "serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

renderHome();
if (NATIVE) { save(); pullPending(); }
go(RENDER[location.hash.slice(1)] ? location.hash.slice(1) : "home");
checkBadges();
