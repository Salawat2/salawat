// ---------- السنن: أبواب، قولي وفعلي، وما عملتَ به ----------
// S.sn[id] = {n: مرات العمل, f: أول يوم}   S.snm["2026-12"][id] = مرات هذا الشهر   S.snp = «سنني»
const SN_BY = Object.fromEntries(SN.map(x => [x[0], x]));
const SN_IC = ["<path d='M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'/>","<path d='M4 21V11c0-4 8-8 8-8s8 4 8 8v10zM10 21v-5a2 2 0 0 1 4 0v5'/>","<circle cx='12' cy='5' r='2'/><path d='M12 7v7l5 2 1 4M12 14H7'/>","<circle cx='12' cy='12' r='8' stroke-dasharray='1 4.2' stroke-width='3'/>","<path d='M20 15A8 8 0 1 1 9 4a7 7 0 0 0 11 11z'/>","<path d='M12 3l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z'/>","<path d='M12 3v3M8 6h8l2 4-2 8H8l-2-8zM9 21h6M12 10v4'/>","<path d='M7 15a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1 0 7zM8 18l-1 3M13 18l-1 3M18 18l-1 3'/>",
"<path d='M3 18h18M7 18a5 5 0 0 1 10 0M12 5v3M5 10l2 2M19 10l-2 2'/>","<path d='M4 13c3 0 5 1 7 3h4a1.5 1.5 0 0 0 0-3h-3M4 20h9l7-4M14 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6'/>","<path d='M5 7h14v13H5zM5 11h14M9 7V4h6v3'/>","<path d='M12 6c-2-2-5-2-9-1v14c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1zM12 6v14'/>","<path d='M12 4v2M12 18v2M4 12h2M18 12h2M7 7l1 1M16 16l1 1M17 7l-1 1M8 16l-1 1'/><circle cx='12' cy='12' r='3'/>","<path d='M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z'/>","<path d='M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 1-2 1-4M14 7c0-2 1-2 1-4'/>","<path d='M8 4L3 8l3 3 2-1v10h8V10l2 1 3-3-5-4c-1 3-7 3-8 0z'/>","<path d='M3 11l9-7 9 7v9H3zM10 20v-6h4v6'/>","<circle cx='9' cy='8' r='3'/><circle cx='17' cy='10' r='2.500'/><path d='M3 20c0-4 3-6 6-6s6 2 6 6M15 15c3 0 6 1 6 5'/>","<path d='M4 5h16v11H9l-5 4z'/>","<path d='M5 21V9a7 7 0 0 1 14 0v12zM12 10v6M9 13h6'/>","<path d='M3 17l4-10h10l4 10zM6 21v-4M18 21v-4M5 13h14'/>","<path d='M12 21C6 17 4 13 4 8l8-4 8 4c0 5-2 9-8 13zM9 12l2 2 4-4'/>","<path d='M12 4v16M5 7h14M5 7l-3 6h6zM19 7l-3 6h6zM8 20h8'/>","<path d='M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5'/>"];
const SN_SHORT = { "الاستسقاء والكسوف والمطر": "المطر والكسوف", "النوافل وقيام الليل": "قيام الليل والنوافل", "السلام والاستئذان والمجالس": "السلام والمجالس", "الوالدان والأرحام والجار": "الوالدان والجار" };
const SN_SEASON = { ramadan: "رمضان", eid: "العيد وعشر ذي الحجة", hajj: "الحج", arafa: "يوم عرفة", ashura: "المحرم", shawwal: "شوال", friday: "الجمعة", event: "عند حدوث سببها" };
let snCh = null, snQ = null, snView = "path", snQuery = "";
const snNorm = s => s.replace(/[\u064b-\u065f\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();

const snCount = id => ((S.sn || {})[id] || {}).n || 0;
const snDone = () => SN.filter(x => snCount(x[0])).length;
const snTimes = n => n === 1 ? "مرة" : n === 2 ? "مرتين" : `${AR(n)} ${n <= 10 ? "مرات" : "مرة"}`;
const snYm = (k = todayKey()) => k.slice(0, 7);
const snMonth = (ym = snYm()) => (S.snm || {})[ym] || {};
function snInSeason(x, d = new Date()) {
  const s = x[6]; if (!s) return true;
  const h = hijri(d) || {};
  return s === "ramadan" ? h.m === 9 : s === "eid" ? (h.m === 12 && h.d <= 13) || (h.m === 10 && h.d <= 3) || (h.m === 9 && h.d >= 29)
    : s === "hajj" ? h.m >= 10 && (h.m < 12 || h.d <= 13) : s === "arafa" ? h.m === 12 && h.d >= 7 && h.d <= 9
    : s === "ashura" ? h.m === 1 && h.d <= 10 : s === "shawwal" ? h.m === 10 && h.d >= 2 : s === "friday" ? d.getDay() === 5 : false;
}
function snMark(id) {
  const k = todayKey(), ym = snYm(k);
  S.sn = S.sn || {}; S.snm = S.snm || {};
  const r = S.sn[id] || (S.sn[id] = { n: 0, f: k }); r.n++;
  const m = S.snm[ym] || (S.snm[ym] = {}); m[id] = (m[id] || 0) + 1;
  save(); toast(r.n === 1 ? "✓ تقبّل الله — سُنّة جديدة أقمتَها" : "✓ تقبّل الله");
  // النور للسنة الجديدة مرة واحدة، ولو تراجع ثم أعاد
  S.snl = S.snl || {}; if (!S.snl[id]) { S.snl[id] = 1; addLight(5); } else checkBadges();
  snRefresh();
}
function snUndo(id) {
  const m = snMonth(), r = (S.sn || {})[id]; if (!r || !m[id]) return;
  if (!--m[id]) delete m[id];
  if (!--r.n) delete S.sn[id];
  save(); snRefresh();
}
function snPin(id) {
  S.snp = S.snp || []; const i = S.snp.indexOf(id);
  if (i < 0) { S.snp.push(id); toast("أُضيفت إلى «سُنني» في وِردك"); } else S.snp.splice(i, 1);
  save(); snRefresh();
}
function snRefresh() {
  if (curView === "sira" && siraView === "sunan") { const y = scrollY; renderSira(); scrollTo(0, y); }
  if (curView === "streak") snCards();
  if ($("snSheet").classList.contains("on")) snOpen($("snSheet").dataset.id);
}
const snText = x => `🌿 من سنن النبي ﷺ\n${x[3]}\n${SN_HOW[x[0]]}\n\nالدليل:\n${x[5]}\n\n${x[4]}\n— من تطبيق صلوات`;
const snEl = (html, cls = "card sncard") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; return e; };
const snShamsa = (n, t) => { const N = 28, on = n ? Math.max(1, Math.round(n / t * N)) : 0; let p = ""; for (let k = 0; k < N; k++) p += `<path d="M60 4l4.500 8-4.500 8-4.500-8z" transform="rotate(${k * 360 / N} 60 60)" fill="${k < on ? "var(--gold)" : "var(--track)"}"/>`; return `<svg class="snsh" viewBox="0 0 120 120">${p}<text x="60" y="66" text-anchor="middle" class="n">${AR(n)}</text><text x="60" y="84" text-anchor="middle" class="t">من ${AR(t)}</text></svg>`; };
const snIcon = (ci, f) => { const C = 2 * Math.PI * 26; return `<span class="snic"><svg viewBox="0 0 62 62" class="r"><circle cx="31" cy="31" r="26" class="bg"/>${f ? `<circle cx="31" cy="31" r="26" class="fg" stroke-dasharray="${C * f} ${C}"/>` : ""}</svg><svg viewBox="0 0 24 24" class="i">${SN_IC[ci] || SN_IC[5]}</svg></span>`; };

function snRow(x, how) {
  const n = snCount(x[0]);
  const e = snEl(`<button class="snck${n ? " on" : ""}" aria-label="عملتُ بها">${n ? "✓" : ""}</button><button class="snt"><b></b><small></small></button>${n ? '<button class="pill snag">أعدتُها</button>' : ""}`, "card snrow");
  e.querySelector("b").textContent = x[3];
  if (how) { const h_ = document.createElement("span"); h_.className = "snhow"; h_.textContent = SN_HOW[x[0]]; e.querySelector("b").after(h_); }
  if (SN_RARE.has(x[0])) { const r_ = document.createElement("i"); r_.className = "snrare"; r_.textContent = "سنّة مهجورة"; e.querySelector("b").append(" ", r_); }
  e.querySelector("small").textContent = [n ? "عملتَ بها " + snTimes(n) : "", x[6] ? "موسمها: " + SN_SEASON[x[6]] : ""].filter(Boolean).join(" · ");
  e.querySelector(".snck").onclick = () => n ? snOpen(x[0]) : snMark(x[0]);
  e.querySelector(".snt").onclick = () => snOpen(x[0]);
  if (n) e.querySelector(".snag").onclick = () => snMark(x[0]);
  return e;
}
function snOpen(id) {
  const x = SN_BY[id]; if (!x) return;
  const n = snCount(id), pinned = (S.snp || []).includes(id), B = $("snBody"), sh = $("snSheet"), fresh_ = !sh.classList.contains("on") || sh.dataset.id !== id;
  sh.dataset.id = id;
  B.innerHTML = `<div class="rdtop"><span class="rdcat"></span><span class="rdno">${x[2] ? "قولي" : "فعلي"}</span></div><h3 class="sph"></h3>${SN_RARE.has(id) ? '<p class="snrarep"><i class="snrare">سنّة مهجورة</i> أحيِها، فلك أجر من تبعك</p>' : ""}<div class="card snsum"><p></p></div><details class="card snhd"><summary>📖 الدليل <small></small></summary><p></p></details>
    <button class="btn gold" id="snDo">${n ? `أعدتُها — عملتَ بها ${snTimes(n)}` : "عملتُ بها ✓"}</button><button class="btn" id="snImg">مشاركة صورة 🖼</button><button class="btn" id="snSh">مشاركة نصًا ↗</button><button class="btn" id="snPn">${pinned ? "إزالة من «سُنني»" : "أنوي العمل بها"}</button>${snMonth()[id] ? '<button class="btn" id="snUn">تراجع عن آخر مرة</button>' : ""}`;
  B.querySelector(".rdcat").textContent = SN_CH[x[1]]; B.querySelector("h3").textContent = x[3];
  B.querySelector(".snsum p").textContent = SN_HOW[id]; B.querySelector(".snhd p").textContent = x[5]; B.querySelector(".snhd small").textContent = x[4];
  $("snImg").onclick = () => snShareImg(x);
  $("snDo").onclick = () => snMark(id); $("snSh").onclick = () => shareText(snText(x)); $("snPn").onclick = () => snPin(id);
  if ($("snUn")) $("snUn").onclick = () => snUndo(id);
  if (fresh_) sh.querySelector(".box").scrollTop = 0;
  open("snSheet");
}
// ---------- مسار السنن: منزلة كل يوم، من سنة إلى ثلاث، ولمن شاء أن يزيد ----------
// S.snw = {per, d: يوم المنزلة, ids: سننها, done: منازل تمّت, c: تمّت الحالية, skip: لا تنطبق الآن}
const SN_FIRST = ["أذكار الاستيقاظ", "السواك عند القيام من الليل", "التسمية على الطعام والأكل مما يلي", "الأكل والشرب باليمين", "الحمد بعد الأكل والشرب", "إفشاء السلام", "السواك عند دخول البيت", "التيمن في الطهور والترجل والتنعل", "الشهادتان بعد الوضوء", "ترديد الأذان مع المؤذن", "الصلاة على النبي ﷺ بعد الأذان", "الاستغفار ثلاثا بعد السلام", "السنن الرواتب اثنتا عشرة ركعة"];
const SN_ORDER = [12, 0, 1, 2, 3, 14, 18, 16, 17, 21, 15, 13, 11, 9, 4, 8, 22, 23];
// المسار منوّع: نأخذ من كل باب سنةً بالدور، ونبدّل بين القولي والفعلي، فلا يطول المقام في باب واحد
const SN_PATH = [];
{ const Q = SN_ORDER.map(ci => { const it = SN.filter(x => x[1] === ci && !x[6]), first = SN_FIRST.map(t => it.find(y => y[3] === t)).filter(Boolean); return first.concat(it.filter(x => !first.includes(x))); });
  for (let r = 0; Q.some(q => q.length); r++) Q.forEach((q, i) => { if (!q.length) return; const j = q.findIndex(x => x[2] === (r + i + 1) % 2); SN_PATH.push(q.splice(Math.max(0, j), 1)[0]); }); }
// القائمة التالية: سنة موسمٍ حاضر أولًا (واحدة)، ثم ما لم تعمله من المسار
function snNext(k, have, seasonal) {
  const skip = S.snw.skip || [], ok = x => !snCount(x[0]) && !have.includes(x[0]) && !skip.includes(x[0]);
  const L = seasonal ? SN.filter(x => x[6] && x[6] !== "event" && snInSeason(x) && ok(x)).slice(0, 1) : [];
  // كل سنة من باب غير أبواب سنن اليوم، ومخالفة لنوع التي قبلها (قولي ثم فعلي) ما أمكن
  const pool = SN_PATH.filter(ok), chs = have.map(id => SN_BY[id][1]).concat(L.map(x => x[1]));
  let last = L.length ? L[L.length - 1][2] : have.length ? SN_BY[have[have.length - 1]][2] : 0;
  while (L.length < k) {
    const x = pool.find(y => !L.includes(y) && !chs.includes(y[1]) && y[2] !== last) || pool.find(y => !L.includes(y) && !chs.includes(y[1])) || pool.find(y => !L.includes(y));
    if (!x) break; L.push(x); chs.push(x[1]); last = x[2];
  }
  return L.slice(0, Math.max(0, k)).map(x => x[0]);
}
function snStation() {
  const t = todayKey(), W = S.snw || (S.snw = { per: 2, d: "", ids: [], done: 0, skip: [] });
  W.ids = W.ids.filter(id => SN_BY[id]);
  if (W.v !== 2) { W.v = 2; W.ids = W.ids.filter(snCount); if (!W.c) W.ids = W.ids.concat(snNext(W.per - W.ids.length, W.ids, true)); save(); }
  if (W.d !== t) {
    // لا تنتقل قبل أن تقيمها: ما بقي من أمس ينتظرك
    const left = W.c ? [] : W.ids.filter(id => !snCount(id)).slice(0, W.per);
    W.ids = left.concat(snNext(W.per - left.length, left, true)); W.d = t; W.c = false; save();
  }
  if (!W.c && W.ids.length && W.ids.every(snCount)) { W.c = true; W.done++; save(); setTimeout(() => addLight(10), 0); setTimeout(() => toast("✦ أتممتَ منزلة اليوم، تقبّل الله"), 2400); }
  return W;
}
function snPer(n) {
  const W = snStation(); W.per = n;
  if (!W.c) {
    const did = W.ids.filter(snCount), rest = W.ids.filter(id => !snCount(id)).slice(0, Math.max(0, n - did.length));
    W.ids = did.concat(rest); W.ids = W.ids.concat(snNext(n - W.ids.length, W.ids));
  }
  save(); snRefresh();
}
function snMore() { const W = snStation(); W.ids = W.ids.concat(snNext(1, W.ids)); save(); snRefresh(); }
function snSkipOne(id) { const W = snStation(); (W.skip = W.skip || []).push(id); W.ids = W.ids.filter(x => x !== id); W.ids = W.ids.concat(snNext(1, W.ids)); save(); toast("أُجّلت، وتبقى في أبوابها متى تيسّرت"); snRefresh(); }
// سنة سبقت، للتثبيت
function snReview(W) {
  const L = SN.filter(x => snCount(x[0]) && !W.ids.includes(x[0]) && snInSeason(x) && (S.sn[x[0]].f < todayKey())); if (!L.length) return null;
  return L[Math.abs(Math.floor(parseKey(todayKey()) / 864e5)) % L.length];
}
function snStationEls(host) {
  const W = snStation(), n = W.done + (W.c ? 0 : 1), did = W.ids.filter(snCount).length;
  host.appendChild(snEl(`<b></b><small></small>`, "card snstn" + (W.c ? " full" : "")));
  host.lastChild.querySelector("b").textContent = `المنزلة ${AR(n)}`;
  host.lastChild.querySelector("small").textContent = W.c ? "✦ أتممتَها — تُفتح التالية غدًا" : `أقمتَ ${AR(did)} من ${AR(W.ids.length)} · سنن اليوم`;
  W.ids.forEach(id => {
    host.appendChild(snRow(SN_BY[id], true));
    if (!snCount(id)) { const s_ = document.createElement("button"); s_.className = "snskip"; s_.textContent = "لا تتيسّر لي الآن — أعطني غيرها"; s_.onclick = () => snSkipOne(id); host.appendChild(s_); }
  });
  if (snNext(1, W.ids).length) { const m = snEl("+ زدني سنة", "btn"); m.setAttribute("role", "button"); m.onclick = snMore; host.appendChild(m); }
}
// خريطة المسار: مخطوطة مرسومة (غير جغرافية) تتلوّن بمظهر التطبيق (الألوان تُستبدل في index.html)، كل محطة على طريقها المنقّط باب من السنن
function snMapEl(W) {
  const INK = "#5a3517", SOFT = "#8a6236", RED = "#9c3b1e", GOLD = "#b8862b";
  const N = SN_ORDER.length, STEP = 112, TOP = 205, H = TOP + N * STEP + 190 + 250;
  const XS = [200, 284, 298, 216, 116, 102], pos = i => [XS[i % XS.length], TOP + i * STEP];
  const stat = ci => { const it = SN.filter(x => x[1] === ci); return [it.filter(x => snCount(x[0])).length, it.length]; };
  const today = new Set(W.ids.filter(id => !snCount(id)).map(id => SN_BY[id][1]));
  let cur = 0; while (cur < N) { const [d_, t_] = stat(SN_ORDER[cur]); if (d_ < t_) break; cur++; } // الأبواب المكتملة من أول الطريق
  const line = `fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
  // رسوم باليد: جبال، نخيل، كثبان، خيمة، بئر
  const mount = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 14 L-14-16 L-6-6 L6-24 L34 14Z" fill="#c9a06a" fill-opacity=".45" ${line}/><path d="M6-24 L2-8 L10-2 L8 8 M-14-16 L-18-2 L-12 6 M14-12 L20 4 M22-2 L26 10" ${line} stroke-width="1"/></g>`;
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 22 C2 10 -2 0 1-10" ${line} stroke-width="2.6"/><path d="M1-10 C-8-20 -18-18 -22-8 M1-10 C-4-24 -14-26 -20-22 M1-10 C4-24 14-26 20-21 M1-10 C10-20 19-17 23-7 M1-10 C1-20 3-26 8-29" ${line} stroke="#4f6b2c" stroke-width="2"/><circle cx="-2" cy="-7" r="2" fill="${RED}"/><circle cx="4" cy="-6" r="2" fill="${RED}"/><path d="M-12 23 Q0 19 13 23" ${line}/></g>`;
  const dune = (x, y) => `<path d="M${x - 30} ${y} q16 -13 32 0 M${x - 6} ${y + 7} q18 -12 36 0 M${x - 24} ${y + 13} h10 M${x + 8} ${y + 16} h14" ${line} stroke="${SOFT}" stroke-width="1.2"/>`;
  const tent = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-18 10 L0-14 L18 10Z" fill="#b5673a" fill-opacity=".5" ${line}/><path d="M0-14 L-5 10 M0-14 L5 10 M-24 10 H24" ${line} stroke-width="1"/></g>`;
  const well = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="6" rx="13" ry="6" fill="#6f98a0" fill-opacity=".6" ${line}/><path d="M-13 6 v-18 M13 6 v-18 M-15-12 h30 M0-12 v10" ${line}/></g>`;
  let decor = "";
  for (let i = 0; i < N; i++) {
    const [x, y] = pos(i), side = x > 200 ? 62 : 338, far = x > 200 ? 112 : 290;
    decor += [() => mount(side, y, 1.1), () => palm(side, y - 6, 1) + palm(side + 24, y + 6, .7), () => dune(side, y), () => mount(side, y + 4, .8) + dune(far, y + 38), () => tent(side, y), () => well(side, y) + palm(side + 28, y, .65)][(i * 5 + 1) % 6]();
  }
  // الطريق: منحنيات بين المحطات، منقّطة، وما قطعتَه منها بالذهبي
  const seg = (a, b) => ` C${a[0]} ${a[1] + 62} ${b[0]} ${b[1] - 62} ${b[0]} ${b[1]}`;
  const start = [200, 120], end = [200, TOP + N * STEP + 25], P = [start].concat(SN_ORDER.map((_, i) => pos(i)), [end]);
  const d = n => "M" + P[0].join(" ") + P.slice(1, n).map((p, i) => seg(P[i], p)).join("");
  const stops = SN_ORDER.map((ci, i) => {
    const [x, y] = pos(i), [dn, t] = stat(ci), full = dn === t, C = 2 * Math.PI * 27, name = SN_SHORT[SN_CH[ci]] || SN_CH[ci], w = Math.max(84, name.length * 8.2 + 22);
    return `<g class="snstop${full ? " full" : ""}" data-ci="${ci}" role="button" tabindex="0">${today.has(ci) ? `<circle cx="${x}" cy="${y}" r="36" fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="3 5"/>` : ""}
      <circle cx="${x}" cy="${y}" r="29" fill="${full ? "#e8c56a" : "#f6e8c4"}" stroke="${INK}" stroke-width="1.5"/>${dn && !full ? `<circle cx="${x}" cy="${y}" r="27" fill="none" stroke="${GOLD}" stroke-width="4" stroke-dasharray="${C * dn / t} ${C}" transform="rotate(-90 ${x} ${y})"/>` : ""}<circle cx="${x}" cy="${y}" r="23" fill="none" stroke="${INK}" stroke-width=".7"/>
      <svg x="${x - 14}" y="${y - 14}" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${SN_IC[ci]}</svg>
      <path d="M${x - w / 2} ${y + 34} h${w} l-7 11 7 11 h${-w} l7 -11Z" fill="#f3dfae" stroke="${INK}" stroke-width="1"/>
      <text x="${x}" y="${y + 50}" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">${name}</text>
      <text x="${x}" y="${y + 69}" text-anchor="middle" font-size="12.5" fill="${RED}" stroke="#f0dcaa" stroke-width="4" paint-order="stroke">${full ? "✦ اكتمل" : `${AR(dn)} من ${AR(t)}`}${today.has(ci) ? " · اليوم" : ""}</text></g>`;
  }).join("");
  // واحات المواسم والأحوال: خارج الطريق، تُزار في وقتها
  const side = SN_CH.map((_, ci) => ci).filter(ci => !SN_ORDER.includes(ci)), OY = end[1] + 205;
  const oases = side.map((ci, k) => {
    const x = [320, 200, 80][k % 3], y = OY + Math.floor(k / 3) * 112, [dn, t] = stat(ci), name = SN_SHORT[SN_CH[ci]] || SN_CH[ci];
    return `<g class="snstop${dn === t ? " full" : ""}" data-ci="${ci}" role="button" tabindex="0"><circle cx="${x}" cy="${y}" r="27" fill="${dn === t ? "#e8c56a" : "#f6e8c4"}" stroke="${INK}" stroke-width="1.3" stroke-dasharray="4 3"/>
      <svg x="${x - 13}" y="${y - 13}" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${SN_IC[ci]}</svg>
      <text x="${x}" y="${y + 46}" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}">${name}</text><text x="${x}" y="${y + 62}" text-anchor="middle" font-size="11.5" fill="${RED}">${AR(dn)} من ${AR(t)}</text></g>`;
  }).join("");
  const star = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r / 10})" d="M0-10 2.9-2.9 10 0 2.9 2.9 0 10 -2.9 2.9 -10 0 -2.9-2.9Z M-7-7 H7 V7 H-7Z" fill="${GOLD}" fill-opacity=".8" stroke="${INK}" stroke-width=".8"/>`;
  const svg = `<svg viewBox="0 0 400 ${H}" font-family="Amiri,serif" direction="rtl">
    <defs><radialGradient id="snpg" cx="50%" cy="50%" r="72%"><stop offset="0" stop-color="#f5e6c0"/><stop offset=".7" stop-color="#e6cc94"/><stop offset="1" stop-color="#b98f56"/></radialGradient>
    <filter id="snnz" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .24  0 0 0 0 .08  0 0 0 .55 -.18"/></filter></defs>
    <rect width="400" height="${H}" fill="url(#snpg)"/><rect width="400" height="${H}" filter="url(#snnz)" opacity=".3"/>
    <rect x="9" y="9" width="382" height="${H - 18}" fill="none" stroke="${INK}" stroke-width="2.5"/><rect x="15" y="15" width="370" height="${H - 30}" fill="none" stroke="${INK}" stroke-width=".8" stroke-dasharray="2 3"/>
    ${[[15, 15], [385, 15], [15, H - 15], [385, H - 15]].map(([x, y]) => star(x, y, 11)).join("")}
    <text x="200" y="52" text-anchor="middle" font-size="27" font-weight="700" fill="${INK}">مسار السنن</text>
    <path d="M110 66 Q155 58 200 66 T290 66" ${line}/>${star(200, 66, 6)}
    <g transform="translate(58 112)"><circle r="22" fill="none" stroke="${INK}"/><path d="M0-30 5-5 30 0 5 5 0 30 -5 5 -30 0 -5-5Z" fill="#c9a06a" stroke="${INK}"/><text y="-35" text-anchor="middle" font-size="11" fill="${INK}">ش</text></g>
    <g transform="translate(200 108)"><path d="M-19-12 L0-19 L19-12 V18 H-19Z" fill="#33231a" stroke="${INK}"/><path d="M-19-4 L0-10 L19-4" fill="none" stroke="#d9ae4e" stroke-width="3"/></g>
    ${mount(330, 108, 1.2)}${palm(268, 122, .8)}${decor}
    <path d="${d(P.length)}" fill="none" stroke="${RED}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray=".5 9"/>
    ${cur > 0 ? `<path d="${d(cur + 1)}" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>` : ""}
    <g transform="translate(200 ${end[1] + 40})"><path d="M-44 30 V0 H44 V30Z" fill="#e8d3a0" ${line}/><path d="M-20 0 C-20-30 20-30 20 0Z" fill="#4f7a58" ${line}/><path d="M0-22 v-10 M-44 0 v-36 l6-8 6 8 V0 M32 0 v-36 l6-8 6 8 V0 M-8 30 v-12 a8 8 0 0 1 16 0 v12" ${line}/></g>
    <text x="200" y="${end[1] + 96}" text-anchor="middle" font-size="17" font-weight="700" fill="${INK}">المسجد النبوي</text>
    ${palm(100, end[1] + 62, 1)}${palm(302, end[1] + 62, 1)}
    <path d="M40 ${OY - 74} H360" ${line} stroke-dasharray="6 5"/><text x="200" y="${OY - 46}" text-anchor="middle" font-size="18" font-weight="700" fill="${INK}">واحات المواسم والأحوال</text>
    ${stops}${oases}</svg>`;
  const e = snEl(svg, "snparch");
  e.querySelectorAll(".snstop").forEach(g => { const go_ = () => { snCh = +g.dataset.ci; snQ = null; renderSira(); scrollTo(0, 0); }; g.onclick = go_; g.onkeydown = v => { if (v.key === "Enter") go_(); }; });
  return e;
}
function renderSnPath(L) {
  const W = snStation();
  const per = snEl(`<span>سنن كل يوم</span>${[1, 2, 3].map(n => `<button data-n="${n}" class="${W.per === n ? "on" : ""}">${n}</button>`).join("")}`, "seg snper");
  per.onclick = e => { const b = e.target.closest("button"); if (b) snPer(+b.dataset.n); }; L.appendChild(per);
  if (W.done) L.appendChild(snEl(`✓ ${AR(W.c ? W.done - 1 : W.done)} منازل سبقت`, "snpast"));
  if (L.lastChild.textContent.startsWith("✓ 0")) L.lastChild.remove();
  snStationEls(L);
  const r = snReview(W); if (r) { L.appendChild(snEl("↻ للتثبيت", "sec-title")); L.appendChild(snRow(r)); }
  if (NATIVE && NATIVE.takeSunnah) L.appendChild(snRemindEl());
  L.appendChild(snMapEl(W));
}
// بطاقة الصورة: السنة ومختصرها وحديثها بمظهر التطبيق
async function snImage(x) {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g_ = c.getContext("2d"), cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim() || "#000";
  try { await Promise.all(["700 60px Amiri", "400 40px Amiri", "400 90px LaylaDiwani", "700 30px Tajawal"].map(s => document.fonts.load(s, "ﷺ صلى"))); } catch {}
  const bg = g_.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, v("--bg2")); bg.addColorStop(1, v("--bg")); g_.fillStyle = bg; g_.fillRect(0, 0, W, H);
  const gold = v("--gold"), gold2 = v("--gold2");
  g_.strokeStyle = gold; g_.globalAlpha = .55; g_.lineWidth = 3; g_.strokeRect(46, 46, W - 92, H - 92); g_.globalAlpha = .25; g_.strokeRect(64, 64, W - 128, H - 128); g_.globalAlpha = 1;
  g_.direction = "rtl"; g_.textAlign = "center"; g_.textBaseline = "middle";
  const block = (text, weight, max, min, room, lh) => { let size = max, lines; for (;;) { g_.font = `${weight} ${size}px Amiri, serif`; lines = wrapLines(g_, text, W - 220); if (lines.length * size * lh <= room || size <= min) return { size, lines, lh: size * lh }; size -= 2; } };
  const draw = (b, top, color, weight) => { g_.font = `${weight} ${b.size}px Amiri, serif`; g_.fillStyle = color; b.lines.forEach((l, i) => g_.fillText(l, W / 2, top + i * b.lh + b.lh / 2)); return top + b.lines.length * b.lh; };
  g_.font = "700 34px Tajawal, sans-serif"; g_.fillStyle = gold; g_.fillText("من سنن النبي ﷺ", W / 2, 130);
  let y = draw(block(x[3], 700, 66, 44, 220, 1.6), 180, gold2, 700) + 24;
  y = draw(block(SN_HOW[x[0]], 400, 46, 34, 240, 1.7), y, v("--ink"), 400) + 28;
  g_.fillStyle = gold; g_.globalAlpha = .5; g_.fillRect(W / 2 - 120, y, 240, 2); g_.globalAlpha = 1; y += 26;
  // الحديث كاملًا إن اتسع له المكان بخط مقروء، وإلا يُكتفى بتخريجه ولا يُقطع
  const room = 1110 - y, h = block(x[5].replace(/\s+/g, " "), 400, 38, 26, room, 1.75);
  if (h.lines.length * h.lh <= room) draw(h, y + (room - h.lines.length * h.lh) / 2, v("--ink2"), 400);
  g_.font = "400 32px Amiri, serif"; g_.fillStyle = v("--mute"); g_.fillText(x[4], W / 2, 1145);
  g_.font = "400 52px LaylaDiwani, Amiri, serif"; g_.fillStyle = gold2; g_.fillText("صلوات", W / 2, 1220);
  return c;
}
async function snShareImg(x) {
  shareCount("i"); toast("يُجهَّز التصميم…");
  const c = await snImage(x), url = c.toDataURL("image/png");
  if (NATIVE && NATIVE.shareImage) { NATIVE.shareImage(url.split(",")[1], snText(x)); return; }
  try {
    const blob = await new Promise(r => c.toBlob(r, "image/png")), file = new File([blob], "sunnah.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = url; a.download = "sunnah-salawat.png"; a.click(); toast("حُفظت الصورة");
}
// تذكير سنة اليوم (داخل تطبيق أندرويد)
function snRemindEl() {
  const at = S.set.snAt || "", e = snEl(`<span>⏰ تذكير بسُنّة اليوم</span><input type="time" value="${at || "09:00"}"><button class="pill${at ? " gold" : ""}">${at ? "مفعّل ✓" : "فعّله"}</button>`, "card snrem");
  const t = e.querySelector("input");
  e.querySelector("button").onclick = () => { S.set.snAt = S.set.snAt ? "" : t.value || "09:00"; save(); toast(S.set.snAt ? "سيصلك التذكير كل يوم" : "أُوقف التذكير"); renderSira(); };
  t.onchange = () => { if (S.set.snAt) { S.set.snAt = t.value || "09:00"; save(); toast("حُفظ الوقت"); } };
  return e;
}
// ما يحتاجه التذكير والويدجت: سنن اليوم الباقية ثم ما يليها من المسار
function snNative() {
  const W = snStation(), ids = W.ids.filter(id => !snCount(id));
  return { at: S.set.snAt || "", per: W.per, list: ids.concat(snNext(30, W.ids)).map(id => [id, SN_BY[id][3], SN_HOW[id]]) };
}
function snPull() {
  if (!NATIVE || !NATIVE.takeSunnah) return;
  let L = []; try { L = JSON.parse(NATIVE.takeSunnah() || "[]"); } catch {}
  L.forEach(id => { if (SN_BY[id] && !snCount(id)) snMark(id); });
}
setTimeout(() => { try { snPull(); save(); } catch {} }, 600);
addEventListener("visibilitychange", () => { if (!document.hidden) try { snPull(); } catch {} });
function renderSunan(L) {
  if (snCh == null) {
    const tg = snEl([["path", "مساري"], ["all", "الأبواب"]].map(([v, n]) => `<button data-v="${v}" class="${snView === v ? "on" : ""}">${n}</button>`).join(""), "stabs");
    tg.onclick = e => { const b = e.target.closest("button"); if (b) { snView = b.dataset.v; renderSira(); } }; L.appendChild(tg);
    if (snView === "path") { renderSnPath(L); return; }
    const newM = Object.keys(snMonth()).filter(id => snYm((S.sn[id] || {}).f || "") === snYm()).length;
    L.appendChild(snEl(`${snShamsa(snDone(), SN.length)}<div class="m"><small>هذا الشهر</small><b>+${AR(newM)}</b><span>سنة جديدة أقمتَها</span></div>`, "card snhero"));
    const q = document.createElement("input"); q.type = "search"; q.className = "snfind"; q.placeholder = "🔎 ابحث: نوم، سفر، طعام، مهجورة…"; q.value = snQuery; L.appendChild(q);
    const found = snEl("", "snfound"); L.appendChild(found);
    const grid = snEl("", "sngrid"); L.appendChild(grid);
    const find = () => {
      snQuery = q.value; const w = snNorm(q.value).split(" ").filter(Boolean); found.innerHTML = ""; grid.hidden = !!w.length; if (!w.length) return;
      const hit = SN.filter(x => { const t = snNorm(`${x[3]} ${SN_HOW[x[0]]} ${SN_CH[x[1]]} ${SN_RARE.has(x[0]) ? "مهجوره" : ""}`); return w.every(k => t.includes(k)); });
      found.appendChild(snEl(hit.length ? `${AR(hit.length)} نتيجة` : "لا نتائج، جرّب كلمة أخرى", "note"));
      hit.slice(0, 60).forEach(x => found.appendChild(snRow(x, true)));
    };
    q.oninput = find; find();
    SN_CH.forEach((c, ci) => {
      const it = SN.filter(x => x[1] === ci), d = it.filter(x => snCount(x[0])).length;
      const b = document.createElement("button"); b.className = "card sntile" + (d === it.length ? " full" : "");
      b.innerHTML = `${snIcon(ci, d / it.length)}<b></b><small>${d === it.length ? "✦ اكتمل الباب" : `${AR(d)} من ${AR(it.length)}`}</small>`;
      b.querySelector("b").textContent = SN_SHORT[c] || c;
      b.onclick = () => { snCh = ci; snQ = null; renderSira(); scrollTo(0, 0); };
      grid.appendChild(b);
    });
    L.appendChild(snEl("الأحاديث من صحيحي البخاري ومسلم بنصها.", "note"));
    return;
  }
  const it = SN.filter(x => x[1] === snCh), has = q => it.some(x => x[2] === q);
  if (snQ == null || !has(snQ)) snQ = has(1) ? 1 : 0;
  const back = document.createElement("button"); back.className = "snback"; back.textContent = "› " + SN_CH[snCh];
  back.onclick = () => { snCh = null; renderSira(); }; L.appendChild(back);
  const t = snEl([[1, "قولي"], [0, "فعلي"]].filter(([q]) => has(q)).map(([q, n]) => `<button data-q="${q}" class="${q === snQ ? "on" : ""}">${n} (${AR(it.filter(x => x[2] === q).length)})</button>`).join(""), "stabs");
  t.onclick = e => { const b = e.target.closest("button"); if (b) { snQ = +b.dataset.q; renderSira(); } }; L.appendChild(t);
  it.filter(x => x[2] === snQ).forEach(x => L.appendChild(snRow(x)));
}
// حصاد شهر من السنن
function snHarvest(ym) {
  const m = snMonth(ym), ids = Object.keys(m).filter(id => SN_BY[id]);
  const top = ids.slice().sort((a, b) => m[b] - m[a])[0];
  return { nw: ids.filter(id => snYm(((S.sn || {})[id] || {}).f || "") === ym).length, times: ids.reduce((a, id) => a + m[id], 0), top: top ? SN_BY[top][3] : "" };
}
function snCards() {
  const W = $("snWird"), St = $("snStats");
  W.innerHTML = ""; St.innerHTML = "";
  W.appendChild(snEl("🌿 مسار السنن اليوم", "sec-title")); snStationEls(W);
  const pins = (S.snp || []).filter(id => SN_BY[id]);
  if (pins.length) { W.appendChild(snEl("🌿 سُنني", "sec-title")); pins.forEach(id => W.appendChild(snRow(SN_BY[id]))); }
  const all = snEl("افتح مسار السنن", "btn"); all.setAttribute("role", "button");
  all.onclick = () => { siraView = "sunan"; snCh = null; snView = "path"; $("sirTabs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.v === "sunan")); go("sira"); };
  W.appendChild(all);
  const h = snHarvest(snYm()), done = snDone();
  St.appendChild(snEl("🌿 حصاد الشهر من السنن", "sec-title"));
  const c = snEl(`<b class="big">${AR(h.nw)}</b> سنة جديدة<small></small>${snShamsa(done, SN.length)}<button class="btn">مشاركة نصًا ↗</button>`, "card snharv");
  c.querySelector("small").textContent = `مرات العمل: ${AR(h.times)}${h.top ? " · أكثرها: " + h.top : ""}`;
  c.querySelector(".btn").onclick = () => shareText(`🌿 حصادي من سنن النبي ﷺ هذا الشهر\nسنن جديدة: ${AR(h.nw)}\nمرات العمل: ${AR(h.times)}\nالمجموع: ${AR(done)} من ${AR(SN.length)}\n— من تطبيق صلوات`);
  St.appendChild(c);
}
// أول فتح في شهر جديد: إشعار هادئ بحصاد الشهر السابق
function snMonthNote() {
  const prev = snYm(keyOf(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)));
  if (S.snNoted === prev) return;
  const h = snHarvest(prev); if (!h.times) return;
  S.snNoted = prev; save();
  noteAdd("🌿 حصاد الشهر من السنن", `${AR(h.nw)} سنة جديدة · ${AR(h.times)} مرة عمل · المجموع ${AR(snDone())} من ${AR(SN.length)}`);
}
setTimeout(() => { try { snMonthNote(); } catch {} }, 800);
