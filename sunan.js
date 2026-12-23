// ---------- السنن: أبواب، قولي وفعلي، وما عملتَ به ----------
// S.sn[id] = {n: مرات العمل, f: أول يوم}   S.snm["2026-12"][id] = مرات هذا الشهر   S.snp = «سنني»
const SN_BY = Object.fromEntries(SN.map(x => [x[0], x]));
const SN_IC = ["<path d='M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'/>","<path d='M4 21V11c0-4 8-8 8-8s8 4 8 8v10zM10 21v-5a2 2 0 0 1 4 0v5'/>","<circle cx='12' cy='5' r='2'/><path d='M12 7v7l5 2 1 4M12 14H7'/>","<circle cx='12' cy='12' r='8' stroke-dasharray='1 4.2' stroke-width='3'/>","<path d='M20 15A8 8 0 1 1 9 4a7 7 0 0 0 11 11z'/>","<path d='M12 3l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z'/>","<path d='M12 3v3M8 6h8l2 4-2 8H8l-2-8zM9 21h6M12 10v4'/>","<path d='M7 15a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1 0 7zM8 18l-1 3M13 18l-1 3M18 18l-1 3'/>",
"<path d='M3 18h18M7 18a5 5 0 0 1 10 0M12 5v3M5 10l2 2M19 10l-2 2'/>","<path d='M4 13c3 0 5 1 7 3h4a1.5 1.5 0 0 0 0-3h-3M4 20h9l7-4M14 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6'/>","<path d='M5 7h14v13H5zM5 11h14M9 7V4h6v3'/>","<path d='M12 6c-2-2-5-2-9-1v14c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1zM12 6v14'/>","<path d='M12 4v2M12 18v2M4 12h2M18 12h2M7 7l1 1M16 16l1 1M17 7l-1 1M8 16l-1 1'/><circle cx='12' cy='12' r='3'/>","<path d='M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z'/>","<path d='M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 1-2 1-4M14 7c0-2 1-2 1-4'/>","<path d='M8 4L3 8l3 3 2-1v10h8V10l2 1 3-3-5-4c-1 3-7 3-8 0z'/>","<path d='M3 11l9-7 9 7v9H3zM10 20v-6h4v6'/>","<circle cx='9' cy='8' r='3'/><circle cx='17' cy='10' r='2.500'/><path d='M3 20c0-4 3-6 6-6s6 2 6 6M15 15c3 0 6 1 6 5'/>","<path d='M4 5h16v11H9l-5 4z'/>","<path d='M5 21V9a7 7 0 0 1 14 0v12zM12 10v6M9 13h6'/>","<path d='M3 17l4-10h10l4 10zM6 21v-4M18 21v-4M5 13h14'/>","<path d='M12 21C6 17 4 13 4 8l8-4 8 4c0 5-2 9-8 13zM9 12l2 2 4-4'/>","<path d='M12 4v16M5 7h14M5 7l-3 6h6zM19 7l-3 6h6zM8 20h8'/>","<path d='M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5'/>"];
const SN_SHORT = { "الاستسقاء والكسوف والمطر": "المطر والكسوف", "النوافل وقيام الليل": "قيام الليل والنوافل", "السلام والاستئذان والمجالس": "السلام والمجالس", "الوالدان والأرحام والجار": "الوالدان والجار" };
const SN_SEASON = { ramadan: "رمضان", eid: "العيد وعشر ذي الحجة", hajj: "الحج", arafa: "يوم عرفة", ashura: "المحرم", shawwal: "شوال", friday: "الجمعة", event: "عند حدوث سببها" };
let snCh = null, snQ = null, snView = "path";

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
  save(); toast(r.n === 1 ? "✓ تقبّل الله — سُنّة جديدة أقمتَها" : "✓ تقبّل الله"); snRefresh();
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
const snText = x => `🌿 من سنن النبي ﷺ\n${x[3]}\n\n${x[5]}\n\n${x[4]}\n— من تطبيق صلوات`;
const snEl = (html, cls = "card sncard") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; return e; };
const snShamsa = (n, t) => { const N = 28, on = n ? Math.max(1, Math.round(n / t * N)) : 0; let p = ""; for (let k = 0; k < N; k++) p += `<path d="M60 4l4.500 8-4.500 8-4.500-8z" transform="rotate(${k * 360 / N} 60 60)" fill="${k < on ? "var(--gold)" : "var(--track)"}"/>`; return `<svg class="snsh" viewBox="0 0 120 120">${p}<text x="60" y="66" text-anchor="middle" class="n">${AR(n)}</text><text x="60" y="84" text-anchor="middle" class="t">من ${AR(t)}</text></svg>`; };
const snIcon = (ci, f) => { const C = 2 * Math.PI * 26; return `<span class="snic"><svg viewBox="0 0 62 62" class="r"><circle cx="31" cy="31" r="26" class="bg"/>${f ? `<circle cx="31" cy="31" r="26" class="fg" stroke-dasharray="${C * f} ${C}"/>` : ""}</svg><svg viewBox="0 0 24 24" class="i">${SN_IC[ci] || SN_IC[5]}</svg></span>`; };

function snRow(x) {
  const n = snCount(x[0]);
  const e = snEl(`<button class="snck${n ? " on" : ""}" aria-label="عملتُ بها">${n ? "✓" : ""}</button><button class="snt"><b></b><small></small></button>${n ? '<button class="pill snag">أعدتُها</button>' : ""}`, "card snrow");
  e.querySelector("b").textContent = x[3];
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
  B.innerHTML = `<div class="rdtop"><span class="rdcat"></span><span class="rdno">${x[2] ? "قولي" : "فعلي"}</span></div><h3 class="sph"></h3><div class="card snhd"><p></p><small></small></div>
    <button class="btn gold" id="snDo">${n ? `أعدتُها — عملتَ بها ${snTimes(n)}` : "عملتُ بها ✓"}</button><button class="btn" id="snSh">مشاركة نصًا ↗</button><button class="btn" id="snPn">${pinned ? "إزالة من «سُنني»" : "أنوي العمل بها"}</button>${snMonth()[id] ? '<button class="btn" id="snUn">تراجع عن آخر مرة</button>' : ""}`;
  B.querySelector(".rdcat").textContent = SN_CH[x[1]]; B.querySelector("h3").textContent = x[3];
  B.querySelector("p").textContent = x[5]; B.querySelector("small").textContent = x[4];
  $("snDo").onclick = () => snMark(id); $("snSh").onclick = () => shareText(snText(x)); $("snPn").onclick = () => snPin(id);
  if ($("snUn")) $("snUn").onclick = () => snUndo(id);
  if (fresh_) sh.querySelector(".box").scrollTop = 0;
  open("snSheet");
}
// ---------- مسار السنن: منزلة كل يوم، من سنة إلى ثلاث، ولمن شاء أن يزيد ----------
// S.snw = {per, d: يوم المنزلة, ids: سننها, done: منازل تمّت, c: تمّت الحالية, skip: لا تنطبق الآن}
const SN_FIRST = ["أذكار الاستيقاظ", "السواك عند القيام من الليل", "التسمية على الطعام والأكل مما يلي", "الأكل والشرب باليمين", "الحمد بعد الأكل والشرب", "إفشاء السلام", "السواك عند دخول البيت", "التيمن في الطهور والترجل والتنعل", "الشهادتان بعد الوضوء", "ترديد الأذان مع المؤذن", "الصلاة على النبي ﷺ بعد الأذان", "الاستغفار ثلاثا بعد السلام", "السنن الرواتب اثنتا عشرة ركعة", "النوم على الشق الأيمن", "أذكار النوم: باسمك أموت وأحيا"];
const SN_ORDER = [12, 0, 1, 2, 3, 14, 18, 16, 17, 21, 15, 13, 11, 9, 4, 8, 22, 23];
const SN_PATH = [...SN_FIRST.map(t => SN.find(x => x[3] === t)).filter(Boolean)];
SN_ORDER.forEach(ci => SN.filter(x => x[1] === ci && !x[6] && !SN_PATH.includes(x)).forEach(x => SN_PATH.push(x)));
// القائمة التالية: سنة موسمٍ حاضر أولًا (واحدة)، ثم ما لم تعمله من المسار
function snNext(k, have, seasonal) {
  const skip = S.snw.skip || [], ok = x => !snCount(x[0]) && !have.includes(x[0]) && !skip.includes(x[0]);
  const L = seasonal ? SN.filter(x => x[6] && x[6] !== "event" && snInSeason(x) && ok(x)).slice(0, 1) : [];
  SN_PATH.forEach(x => { if (ok(x)) L.push(x); });
  return L.slice(0, k).map(x => x[0]);
}
function snStation() {
  const t = todayKey(), W = S.snw || (S.snw = { per: 2, d: "", ids: [], done: 0, skip: [] });
  W.ids = W.ids.filter(id => SN_BY[id]);
  if (W.d !== t) {
    // لا تنتقل قبل أن تقيمها: ما بقي من أمس ينتظرك
    const left = W.c ? [] : W.ids.filter(id => !snCount(id)).slice(0, W.per);
    W.ids = left.concat(snNext(W.per - left.length, left, true)); W.d = t; W.c = false; save();
  }
  if (!W.c && W.ids.length && W.ids.every(snCount)) { W.c = true; W.done++; save(); setTimeout(() => toast("✦ أتممتَ منزلة اليوم، تقبّل الله"), 2400); }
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
    host.appendChild(snRow(SN_BY[id]));
    if (!snCount(id)) { const s_ = document.createElement("button"); s_.className = "snskip"; s_.textContent = "لا تتيسّر لي الآن — أعطني غيرها"; s_.onclick = () => snSkipOne(id); host.appendChild(s_); }
  });
  if (snNext(1, W.ids).length) { const m = snEl("+ زدني سنة", "btn"); m.setAttribute("role", "button"); m.onclick = snMore; host.appendChild(m); }
}
// خريطة المسار: طريق الهجرة من مكة إلى المدينة، تتقدّم عليه بكل سنة جديدة تقيمها
const SN_AT = [0, 10, 40, 80, 130, 190, 260, 330, 400, 460, 501]; // عدد السنن عند كل نقطة من الطريق
const SN_STOPS = [[10, "غار ثور"], [130, "قُديد"], [460, "قباء"], [501, "المدينة المنورة"]];
function snMapEl(done) {
  const M = MAPS.hijra, R = M.routes[0].p;
  let i = 0; while (i < R.length - 2 && done >= SN_AT[i + 1]) i++;
  const f = Math.min(1, Math.max(0, (done - SN_AT[i]) / (SN_AT[i + 1] - SN_AT[i])));
  const here = [R[i][0] + (R[i + 1][0] - R[i][0]) * f, R[i][1] + (R[i + 1][1] - R[i][1]) * f];
  const gone = R.slice(0, i + 1).concat([here]);
  const cfg = { t: "مسارك على طريق الهجرة", box: M.box, h: M.h, land: 1, mts: M.mts, src: M.src,
    routes: [{ p: R, c: "rgba(243,220,160,.35)" }].concat(done ? [{ p: gone, c: "#3fd39a" }] : []),
    pts: M.pts.concat([[here[0], here[1], "أنت هنا", "dot", "w"]]) };
  const next = SN_STOPS.find(x => x[0] > done);
  const e = snEl(`<div class="mapbig snmap">${geoMap(cfg, { hi: ["أنت هنا"] })}</div><div class="snmcap"><b></b><small></small></div>`, "snmapw");
  e.querySelector("b").textContent = `${AR(done)} من ${AR(SN.length)} سنة`;
  e.querySelector("small").textContent = next ? `بقي ${AR(next[0] - done)} سنة لتبلغ ${next[1]}` : "✦ بلغتَ المدينة المنورة، الحمد لله";
  return e;
}
function renderSnPath(L) {
  const W = snStation();
  L.appendChild(snMapEl(snDone()));
  const per = snEl(`<span>سنن كل يوم</span>${[1, 2, 3].map(n => `<button data-n="${n}" class="${W.per === n ? "on" : ""}">${n}</button>`).join("")}`, "seg snper");
  per.onclick = e => { const b = e.target.closest("button"); if (b) snPer(+b.dataset.n); }; L.appendChild(per);
  const cur = W.done + (W.c ? 0 : 1);
  if (W.done) L.appendChild(snEl(`✓ ${AR(W.c ? W.done - 1 : W.done)} منازل سبقت`, "snpast"));
  if (L.lastChild.textContent.startsWith("✓ 0")) L.lastChild.remove();
  snStationEls(L);
  const r = snReview(W); if (r) { L.appendChild(snEl("↻ للتثبيت", "sec-title")); L.appendChild(snRow(r)); }
  L.appendChild(snEl(`🔒 المنزلة ${AR(cur + 1)}`, "card snlock"));
}
function renderSunan(L) {
  if (snCh == null) {
    const tg = snEl([["path", "مساري"], ["all", "الأبواب"]].map(([v, n]) => `<button data-v="${v}" class="${snView === v ? "on" : ""}">${n}</button>`).join(""), "stabs");
    tg.onclick = e => { const b = e.target.closest("button"); if (b) { snView = b.dataset.v; renderSira(); } }; L.appendChild(tg);
    if (snView === "path") { renderSnPath(L); return; }
    const newM = Object.keys(snMonth()).filter(id => snYm((S.sn[id] || {}).f || "") === snYm()).length;
    L.appendChild(snEl(`${snShamsa(snDone(), SN.length)}<div class="m"><small>هذا الشهر</small><b>+${AR(newM)}</b><span>سنة جديدة أقمتَها</span></div>`, "card snhero"));
    const grid = snEl("", "sngrid"); L.appendChild(grid);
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
