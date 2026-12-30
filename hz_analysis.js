// HZ Analysis: Kopparapu et al. (2014), 1 M⊕ ; รองรับ Teff 2600–7200 K (นอกช่วงคำนวณต่อแบบประมาณ พร้อมหมายเหตุ)
(() => {
const C = {
  rv: [1.776, 2.136e-4, 2.533e-8, -1.332e-11, -3.097e-15],  // Recent Venus
  rg: [1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15],   // Runaway Greenhouse
  mg: [0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16],  // Maximum Greenhouse
  em: [0.32, 5.547e-5, 1.526e-9, -2.874e-12, -5.011e-16]    // Early Mars
};
let mode = "cons", view = "sys", habOnly = false, menu = false;
const THEORY = {
  cons: "Conservative HZ (Kopparapu 2014)",
  opt: "Optimistic HZ (Kopparapu 2014)",
  kas: "Kasting et al. 1993 (0.95–1.37 AU × √L)"
};
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function star(sys) {
  const teff = parseFloat(String(sys.star.temp || "").replace(/,/g, "")) || 5772;
  const m = String(sys.star.desc || "").match(/ความสว่าง\s*([\d.]+)/);
  if (sys._lum === undefined) {
    const R = parseFloat(sys.star.realRadiusSolar) || parseStarSolarRadius(sys);
    sys._lum = m ? +m[1] : (/^(sol|solar)/i.test(sys.id) ? 1 : R * R * (teff / 5772) ** 4);
  }
  return { teff, L: sys._lum };
}
const teffOf = sys => star(sys).teff;
// ช่วงอุณหภูมิดาวฤกษ์ที่แต่ละทฤษฎีรองรับ (Kopparapu et al. 2013)
const RANGE = { cons: [2600, 7200], opt: [2600, 7200], kas: [3700, 7200] };
const valid = (m, t) => t >= RANGE[m][0] && t <= RANGE[m][1];
// นอกช่วงยังคำนวณตามสูตร ยกเว้นดาวร้อนมากจนพหุนามให้ค่าติดลบ จึงใช้ค่าที่ขอบช่วง
const modelTeff = t => t > 10000 ? 7200 : t;
function bounds(sys) {
  const { teff, L } = star(sys), T = modelTeff(teff) - 5780, m = mode, extrapolated = !valid(m, teff);
  const d = c => Math.sqrt(L / c.reduce((a, k, n) => a + k * T ** n, 0));
  if (m === "kas") return { L, teff, used: m, outRange: false, extrapolated, min: 0.95 * Math.sqrt(L), max: 1.37 * Math.sqrt(L) };
  return { L, teff, used: m, outRange: false, extrapolated, min: d(m === "opt" ? C.rv : C.rg), max: d(m === "opt" ? C.em : C.mg) };
}
// ---------- หมายเหตุสำหรับดาวที่อุณหภูมิอยู่นอกช่วงของทฤษฎี ----------
const L2 = (th, en) => (typeof currentLang !== "undefined" && currentLang === "en" ? en : th);
function noteButton(sys, k) {
  if (valid(k, teffOf(sys))) return null;
  const b = document.createElement("button"); b.type = "button"; b.textContent = "!";
  b.title = L2("หมายเหตุ: อยู่นอกช่วงของทฤษฎี", "Note: outside the theory's range");
  b.setAttribute("aria-label", b.title);
  b.dataset.note = k;
  b.style.cssText = "flex:none;width:30px;height:30px;border-radius:8px;border:1px solid rgba(56,139,253,.7);background:rgba(31,111,235,.3);color:#fff;font-weight:700;font-size:15px;cursor:pointer";
  b.onclick = ev => { ev.stopPropagation(); showNote(sys, k); };
  return b;
}
let openNote = null;
function showNote(sys, k) {
  openNote = [sys, k];
  const { teff, L } = star(sys), b = window.HZA.boundsFor(sys, k), [lo, hi] = RANGE[k], T = modelTeff(teff) - 5780;
  const box = body => `<div style="border:1px solid #475569;border-radius:10px;padding:10px;margin-top:10px">${body}</div>`;
  const head = t => `<div style="font-weight:700;margin-bottom:4px">${t}</div>`;
  const where = teff < lo ? L2(`ต่ำกว่าช่วง ${lo - teff} K`, `${lo - teff} K below the range`) : L2(`สูงกว่าช่วง ${teff - hi} K`, `${teff - hi} K above the range`);
  const ranges = Object.entries(THEORY).map(([key, name]) => `<div style="padding:4px 0;border-bottom:1px solid #334155">${key === "kas" ? "Kasting et al. 1993" : name}<br><b>${RANGE[key][0]}–${RANGE[key][1]} K</b> • ${valid(key, teff) ? L2("ดาวดวงนี้อยู่ในช่วง", "this star is inside") : `<span style="color:#fbbf24">${L2("ดาวดวงนี้อยู่นอกช่วง", "this star is outside")}</span>`}</div>`).join("");
  let formula;
  if (k === "kas") {
    formula = `${L2("ขอบใน", "Inner")} = 0.95 × √L<br>${L2("ขอบนอก", "Outer")} = 1.37 × √L<br>L = ${L.toPrecision(3)} L☉<br><br>` +
      `<span style="color:#94a3b8">${L2("0.95–1.37 AU คือค่าของดวงอาทิตย์ เว็บนี้ขยายตาม √L โดยไม่ได้ปรับตามสีของแสงดาว", "0.95–1.37 AU are the Sun's values. This site scales them by √L without adjusting for the star's spectrum.")}</span>`;
  } else {
    const [ci, co, ni, no] = k === "opt" ? [C.rv, C.em, "Recent Venus", "Early Mars"] : [C.rg, C.mg, "Runaway Greenhouse", "Maximum Greenhouse"];
    const seff = c => c.reduce((a, v, n) => a + v * T ** n, 0);
    const coef = c => `S₀=${c[0]}, a=${c[1]}, b=${c[2]}, c=${c[3]}, d=${c[4]}`;
    formula = `d = √(L / S_eff)<br>S_eff = S₀ + aT + bT² + cT³ + dT⁴<br>T = Teff − 5780 = ${T} K<br>L = ${L.toPrecision(3)} L☉<br><br>` +
      `${L2("ขอบใน", "Inner")} (${ni})<br><small style="color:#94a3b8">${coef(ci)}</small><br>S_eff = ${seff(ci).toFixed(4)}<br><br>` +
      `${L2("ขอบนอก", "Outer")} (${no})<br><small style="color:#94a3b8">${coef(co)}</small><br>S_eff = ${seff(co).toFixed(4)}`;
  }
  const clamped = k !== "kas" && modelTeff(teff) !== teff;
  let el = $("hz-note");
  if (!el) { el = document.createElement("div"); el.id = "hz-note"; document.body.appendChild(el); el.addEventListener("click", ev => ev.stopPropagation()); }
  el.style.cssText = "position:fixed;z-index:10001;top:12px;bottom:12px;left:50%;transform:translateX(-50%);width:min(400px,calc(100vw - 16px));box-sizing:border-box;overflow:auto;background:#161a22;border:1px solid #475569;border-radius:14px;padding:14px;color:#e2e8f0;font-size:12px;line-height:1.7;box-shadow:0 10px 40px #000c";
  el.innerHTML = `<button type="button" aria-label="${L2("ปิด", "Close")}" style="float:right;font-size:22px;width:34px;height:34px">×</button>` +
    `<div style="font-size:16px;font-weight:700">${L2("หมายเหตุ: นอกช่วงของทฤษฎี", "Note: outside the theory's range")}</div>` +
    box(head(esc(sys.name)) + `${L2("อุณหภูมิผิวดาวฤกษ์", "Stellar effective temperature")} <b>${teff} K</b><br>${THEORY[k]}<br>${L2("รองรับ", "Valid for")} ${lo}–${hi} K — <span style="color:#fbbf24">${where}</span>`) +
    box(head(L2("ช่วงอุณหภูมิของแต่ละทฤษฎี", "Temperature range of each theory")) + ranges) +
    box(head(L2("สูตรที่ใช้คำนวณ", "Formula used")) + formula) +
    box(head(L2("ผลที่ได้", "Result")) + `${L2("เขต HZ", "Habitable zone")} <b>${b.min.toFixed(4)} – ${b.max.toFixed(4)} AU</b><br>` +
      (clamped ? L2("ดาวร้อนเกินกว่าที่สูตรจะคำนวณได้ จึงใช้ค่าที่ขอบช่วง 7200 K แทน ", "The star is too hot for the formula to work, so the 7200 K edge value is used instead. ") : "") +
      L2("เป็นการคำนวณต่อออกไปนอกช่วงที่งานวิจัยรองรับ ใช้เป็นค่าประมาณเท่านั้น", "This extends the formula beyond the range the research supports, so treat it as an estimate only.")) +
    box(head(L2("แหล่งอ้างอิง", "References")) +
      `<a href="https://arxiv.org/abs/1301.6674" target="_blank" rel="noopener" style="color:#60a5fa">Kopparapu et al. 2013</a> (${L2("ช่วง 2600–7200 K และช่วงของ Kasting 1993", "the 2600–7200 K range, and the range of Kasting 1993")})<br>` +
      `<a href="https://arxiv.org/abs/1404.5292" target="_blank" rel="noopener" style="color:#60a5fa">Kopparapu et al. 2014</a> (${L2("ค่าสัมประสิทธิ์", "coefficients")})`);
  el.querySelector("button").onclick = () => { el.remove(); openNote = null; };
}
// กลุ่มสำหรับเรียงรายชื่อ โดยยึดทฤษฎีตั้งต้น (cons) เสมอ ไม่ว่าจะเลือกทฤษฎีไหนอยู่
// 2 = อยู่ใน HZ ตลอด, 3 = บางช่วง, 4 = เข้า HZ เฉพาะทฤษฎีอื่น, 5 = ไม่เข้าเลย
window.hzListGroup = sys => {
  if (!sys.star || !sys.planets) return 5;
  const current = mode;
  const status = m => {
    mode = m;
    const b = bounds(sys);
    return getSystemHZStatus({ hzMinAU: b.min, hzMaxAU: b.max, planets: sys.planets.map(p => ({ ...p, habitable: !b.outRange && p.realDistAU >= b.min && p.realDistAU <= b.max })) });
  };
  mode = "cons";
  const base = status("cons");
  let group = base.hasPermanent ? 2 : base.hasPartial ? 3 : 5;
  if (group === 5 && ["opt", "kas"].some(m => { const s = status(m); return s.hasPermanent || s.hasPartial; })) group = 4;
  mode = current;
  return group;
};
window.HZA = { THEORY, noteButton, showNote, kind: () => mode, boundsFor(sys, k) { const old = mode; mode = k; const b = bounds(sys); mode = old; return b; } };
function analyze(sys, p, b) {
  const a = parseFloat(p._resolvedAU || p.realDistAU) || resolvePlanetAU(sys, p);
  const e = Math.min(0.97, p._realEccentricity ?? resolvePlanetOrbitalElements(p).e ?? 0);
  // สุ่มเวลาเท่าๆ กัน (mean anomaly) แล้วแก้สมการเคปเลอร์ M = E − e sinE
  let inside = 0; const N = 720;
  for (let i = 0; i < N; i++) {
    const M = (i + 0.5) / N * 2 * Math.PI; let E = e > 0.8 ? Math.PI : M;
    for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const r = a * (1 - e * Math.cos(E));
    if (r >= b.min && r <= b.max) inside++;
  }
  const R = p._parsedEarthR ?? parsePlanetEarthRadius(p);
  return { a, e, q: a * (1 - e), Q: a * (1 + e), pct: b.outRange ? 0 : inside / N * 100, oor: b.outRange, R, rocky: R <= 1.6 };
}
function applyMode() {
  Object.values(systemsData).forEach(sys => {
    if (!sys.star || !sys.planets) return;
    const b = bounds(sys);
    sys.hzMinAU = +b.min.toFixed(4); sys.hzMaxAU = +b.max.toFixed(4);
    sys.hzInvalid = b.outRange; // ไม่มีทฤษฎีใดใช้กับดาวดวงนี้ได้
    if (sys.star.desc) sys.star.desc = sys.star.desc.replace(/วงแหวน HZ:.*$/, b.outRange ? "วงแหวน HZ: อยู่นอกเหนือทฤษฎี" : `วงแหวน HZ: ${sys.hzMinAU} – ${sys.hzMaxAU} AU`);
    sys.planets.forEach(p => {
      const a = parseFloat(p._resolvedAU || p.realDistAU) || resolvePlanetAU(sys, p);
      p.habitable = !b.outRange && a >= sys.hzMinAU && a <= sys.hzMaxAU;
    });
  });
  Object.values(systemsData).forEach(sys => {
    const meta = getFeaturedMeta(sys); if (!meta || !sys.planets) return;
    const inHZ = sys.planets.filter(p => p.habitable).map(p => String(p.name).trim().split(" ").pop());
    ["tagTh", "tagEn", "noteTh", "noteEn"].forEach(k => {
      if (meta[k]) meta[k] = meta[k].replace(/\d+ ดวงใน HZ/, `${inHZ.length} ดวงใน HZ`).replace(/\d+ in HZ/, `${inHZ.length} in HZ`)
        .replace(/อยู่ใน HZ ถึง \d+ ดวง \([^)]*\)/, `อยู่ใน HZ ${inHZ.length} ดวง (${inHZ.join(", ")})`);
    });
  });
  selectSystem(currentSystemId);
  if (typeof renderSystemList === "function") renderSystemList();
}
// แถวข้อมูลตามมุมมอง: ระบบที่เลือก หรือ ทุกระบบ (สุริยะก่อน ตามด้วยระบบเด่น)
function tableRows() {
  const rank = id => /^(sol|solar)/i.test(id) ? 0 : getFeaturedMeta(systemsData[id]) ? 1 : 2;
  const ids = view === "sys" ? [currentSystemId] : Object.keys(systemsData).sort((x, y) => rank(x) - rank(y));
  return ids.flatMap(id => {
    const sys = systemsData[id]; if (!sys.star || !sys.planets) return [];
    const b = bounds(sys);
    let list = sys.planets.map(p => ({ id, sys, p, b, ...analyze(sys, p, b) }));
    // อาจอาศัยได้ = เข้า HZ อย่างน้อยบางช่วง และรัศมี ≤1.6 R⊕
    if (view === "all" && habOnly) list = list.filter(r => r.pct > 0 && r.rocky);
    return list.sort((x, y) => x.a - y.a);
  });
}
const sysName = (id, sys) => /^(sol|solar)/i.test(id) ? "สุริยะ" : sys.name;
function exportCSV() {
  const head = "system,planet,hz_theory,L_Lsun,Teff_K,HZ_in_AU,HZ_out_AU,a_AU,e,periastron_AU,apastron_AU,time_in_HZ_pct,radius_Rearth,radius_le_1.6,teff_out_of_range";
  const tr = window.TR || (s => s); // แปลชื่อไทยในไฟล์ CSV เมื่ออยู่โหมด English
  const cell = v => `"${tr(String(v)).replace(/"/g, '""')}"`;
  const lines = tableRows().map(r => [r.sys.name, r.p.name, THEORY[r.b.used], r.b.L.toPrecision(4), r.b.teff, r.b.min.toFixed(4), r.b.max.toFixed(4), r.a.toFixed(4), r.e.toFixed(3), r.q.toFixed(4), r.Q.toFixed(4), r.oor ? "" : r.pct.toFixed(1), r.R.toFixed(2), r.rocky, r.b.extrapolated].map(cell).join(","));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + [head, ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" }));
  link.download = `hz_${view}_${mode}.csv`; link.click();
}
function render() {
  const panel = $("hza-panel"); if (!panel || panel.hidden) return;
  const btn = (act, label, on) => `<button data-act="${act}" style="padding:6px 10px;margin:0 4px 6px 0;border-radius:8px;border:1px solid #334155;background:${on ? "#047857" : "#0f172a"};color:#fff">${label}</button>`;
  const td = "border:1px solid #334155;padding:5px 6px;";
  const cur = systemsData[currentSystemId], list = tableRows();
  const count = new Map(); list.forEach(r => count.set(r.id, (count.get(r.id) || 0) + 1));
  let last = null;
  const rows = list.map(r => {
    const first = r.id !== last; last = r.id;
    return `<tr data-sys="${esc(r.id)}" style="cursor:pointer">${first ? `<td rowspan="${count.get(r.id)}" style="${td}font-weight:700;vertical-align:top">${esc(sysName(r.id, r.sys))}</td>` : ""}<td style="${td}${r.pct > 0 ? "color:#6ee7b7" : ""}">${esc(r.p.name)}</td><td style="${td}text-align:center">${r.a.toFixed(3)}</td><td style="${td}text-align:center">${r.oor ? "Out of Model Validity Range" : r.pct.toFixed(0)}</td><td style="${td}text-align:center">${r.R.toFixed(1)}</td></tr>`;
  }).join("");
  const head = ["ระบบ", "ดาวเคราะห์", "ระยะ (AU)", "เวลาใน HZ (%)", "รัศมี (R⊕)"].map(h => `<th style="${td}background:#064e3b">${h}</th>`).join("");
  const b = bounds(cur);
  const items = menu ? `<div style="border:1px solid #10b981;border-radius:10px;padding:6px;margin-bottom:6px">${Object.entries(THEORY).map(([k, v]) => `<div data-row="${k}" style="display:flex;align-items:center;gap:4px">${btn("th-" + k, v, mode === k)}</div>`).join("")}</div>` : "";
  const info = view === "sys" ? `<p data-row="${mode}">${THEORY[b.used]} • ขอบ HZ ${b.min.toFixed(3)} – ${b.max.toFixed(3)} AU • L ${b.L.toPrecision(3)} L☉ • Teff ${b.teff} K</p>` : `<p>${btn("hab", "ดาวเคราะห์ที่อาจอาศัยได้", habOnly)} พบ ${list.length} ดวง</p>`;
  const top = panel.scrollTop;
  panel.innerHTML = `<div>${btn("menu", `HZ: ${THEORY[mode]} ▼`, menu)}${btn("close", "✕", false)}</div>${items}<div>${btn("sys", `ระบบ | ${esc(sysName(currentSystemId, cur))}`, view === "sys")}${btn("all", `ทุกระบบ (${Object.keys(systemsData).length})`, view === "all")}${btn("csv", "ส่งออก CSV", false)}</div>${info}<table style="width:100%;border-collapse:collapse"><tr>${head}</tr>${rows}</table>`;
  panel.querySelectorAll("[data-row]").forEach(row => { const n = noteButton(cur, row.dataset.row); if (n) { n.style.marginLeft = "6px"; row.appendChild(n); } });
  panel.scrollTop = top;
}
window.addEventListener("load", () => setTimeout(() => {
  const open = document.createElement("button");
  open.id = "btn-hz-analysis"; open.type = "button"; open.textContent = "วิเคราะห์ HZ";
  open.className = "px-2.5 py-1.5 text-xs rounded-lg bg-emerald-700 text-white font-semibold";
  $("btn-settings-toggle").parentElement.appendChild(open);
  const panel = document.createElement("div");
  panel.id = "hza-panel"; panel.hidden = true;
  panel.style.cssText = "position:fixed;z-index:80;right:8px;top:max(90px,12vh);bottom:8px;width:min(520px,calc(100vw - 16px));overflow:auto;padding:12px;border-radius:14px;background:#070d1cf2;border:1px solid #10b981;color:#e2e8f0;font-size:12px;line-height:1.7";
  document.body.appendChild(panel);
  open.onclick = () => { panel.hidden = !panel.hidden; render(); };
  panel.onclick = ev => {
    const act = ev.target.closest("[data-act]")?.dataset.act, row = ev.target.closest("[data-sys]");
    if (row) { selectSystem(row.dataset.sys); }
    else if (act === "close") panel.hidden = true;
    else if (act === "menu") menu = !menu;
    else if (act?.startsWith("th-")) { mode = act.slice(3); menu = false; applyMode(); }
    else if (act === "sys" || act === "all") { view = act; panel.scrollTop = 0; }
    else if (act === "hab") habOnly = !habOnly;
    else if (act === "csv") return exportCSV();
    else return;
    render();
  };
  $("system-list")?.addEventListener("click", () => setTimeout(render, 50));
  $("custom-system-form")?.addEventListener("submit", () => setTimeout(applyMode, 0));
  const hzBtn = $("btn-hz-toggle"), pick = document.createElement("button"), list = document.createElement("div");
  pick.id = "btn-hz-theory"; pick.type = "button"; pick.textContent = "▼";
  pick.setAttribute("aria-label", "เลือกทฤษฎี HZ");
  pick.className = "px-2.5 py-1.5 text-xs rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-600";
  hzBtn.after(pick);
  list.hidden = true;
  list.style.cssText = "position:fixed;z-index:90;padding:8px;border-radius:12px;background:#070d1c;border:1px solid #10b981;font-size:12px;width:min(290px,calc(100vw - 16px))";
  document.body.appendChild(list);
  pick.onclick = ev => {
    ev.stopPropagation();
    const cur = systemsData[currentSystemId];
    list.innerHTML = Object.entries(THEORY).map(([k, v]) => `<div data-row="${k}" style="display:flex;align-items:center;gap:6px;margin:3px 0"><button type="button" data-th="${k}" style="flex:1;min-width:0;text-align:left;padding:8px;border-radius:8px;color:#fff;background:${mode === k ? "#047857" : "#0f172a"}">${mode === k ? "✓ " : ""}<span>${v}</span></button></div>`).join("") + `<div style="margin-top:8px;padding:6px;border:1px solid #94a3b8;border-radius:10px"><button type="button" data-th="cmp" style="display:block;width:100%;text-align:center;margin:3px 0;padding:8px;border-radius:8px;color:#fff;background:#334155">เปรียบเทียบทั้ง 3 ทฤษฎี</button><button type="button" data-th="hztour" style="display:block;width:100%;text-align:center;margin:3px 0;padding:8px;border-radius:8px;color:#fff;background:#334155">${window.tx ? tx("ทัวร์เฉพาะดาวใน HZ", "Tour HZ planets only") : "ทัวร์เฉพาะดาวใน HZ"}</button></div>`;
    list.querySelectorAll("[data-row]").forEach(row => { const n = noteButton(cur, row.dataset.row); if (n) row.appendChild(n); });
    const r = pick.getBoundingClientRect();
    list.style.top = `${r.bottom + 6}px`; list.style.left = `${Math.max(8, Math.min(r.left - 100, window.innerWidth - 298))}px`;
    list.hidden = !list.hidden;
  };
  list.onclick = ev => {
    ev.stopPropagation();
    const k = ev.target.closest("[data-th]")?.dataset.th; if (!k) return;
    list.hidden = true;
    if (k === "cmp") return hzCompare.toggle();
    if (k === "hztour") return window.startHZTour?.();
    hzCompare.toggle(false); mode = k; applyMode(); render();
  };
  document.addEventListener("click", () => { list.hidden = true; });
  // สลับภาษาขณะหน้าต่างเปิดอยู่: สร้างเนื้อหาใหม่เป็นภาษาที่เลือกทันที
  const setLang = window.setLanguage;
  window.setLanguage = (...a) => {
    setLang(...a);
    const el = $("hz-note");
    if (el && openNote) { const top = el.scrollTop; showNote(...openNote); el.scrollTop = top; }
    render();
  };
  applyMode();
}, 0));
})();
