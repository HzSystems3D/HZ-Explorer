// HZ Analysis: Kopparapu et al. (2014), 1 M⊕ ; ใช้ได้กับ Teff 2600–7200 K
(() => {
const C = {
  rv: [1.776, 2.136e-4, 2.533e-8, -1.332e-11, -3.097e-15],  // Recent Venus
  rg: [1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15],   // Runaway Greenhouse
  mg: [0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16],  // Maximum Greenhouse
  em: [0.32, 5.547e-5, 1.526e-9, -2.874e-12, -5.011e-16]    // Early Mars
};
let mode = "opt", rockyOnly = false;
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
function bounds(sys) {
  const { teff, L } = star(sys), T = Math.min(7200, Math.max(2600, teff)) - 5780;
  const d = c => Math.sqrt(L / c.reduce((s, k, i) => s + k * T ** i, 0));
  return { L, teff, outRange: teff < 2600 || teff > 7200, min: d(mode === "opt" ? C.rv : C.rg), max: d(mode === "opt" ? C.em : C.mg) };
}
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
  return { a, e, q: a * (1 - e), Q: a * (1 + e), pct: inside / N * 100, R, rocky: R <= 1.6 };
}
function applyMode() {
  Object.values(systemsData).forEach(sys => {
    if (!sys.star || !sys.planets) return;
    const b = bounds(sys);
    sys.hzMinAU = +b.min.toFixed(4); sys.hzMaxAU = +b.max.toFixed(4);
    if (sys.star.desc) sys.star.desc = sys.star.desc.replace(/วงแหวน HZ:.*$/, `วงแหวน HZ: ${sys.hzMinAU} – ${sys.hzMaxAU} AU`);
    sys.planets.forEach(p => {
      const a = parseFloat(p._resolvedAU || p.realDistAU) || resolvePlanetAU(sys, p);
      p.habitable = a >= sys.hzMinAU && a <= sys.hzMaxAU;
    });
  });
  selectSystem(currentSystemId);
  if (typeof renderSystemList === "function") renderSystemList();
}
function ranking() {
  const rows = [];
  Object.entries(systemsData).forEach(([id, sys]) => {
    if (!sys.star || !sys.planets) return;
    const b = bounds(sys);
    sys.planets.forEach(p => rows.push({ id, sys, p, b, ...analyze(sys, p, b) }));
  });
  // เรียงตาม % เวลาใน HZ แล้วตามขนาดที่ใกล้โลก
  return rows.filter(r => r.pct > 0 && (!rockyOnly || r.rocky)).sort((x, y) => y.pct - x.pct || Math.abs(Math.log(x.R)) - Math.abs(Math.log(y.R)));
}
function exportCSV() {
  const head = "system,planet,mode,L_Lsun,Teff_K,HZ_in_AU,HZ_out_AU,a_AU,e,periastron_AU,apastron_AU,time_in_HZ_pct,radius_Rearth,rocky,teff_out_of_range";
  const cell = v => `"${String(v).replace(/"/g, '""')}"`;
  const lines = ranking().map(r => [r.sys.name, r.p.name, mode === "opt" ? "Optimistic HZ" : "Conservative HZ", r.b.L.toPrecision(4), r.b.teff, r.b.min.toFixed(4), r.b.max.toFixed(4), r.a.toFixed(4), r.e.toFixed(3), r.q.toFixed(4), r.Q.toFixed(4), r.pct.toFixed(1), r.R.toFixed(2), r.rocky, r.b.outRange].map(cell).join(","));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + [head, ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" }));
  link.download = `hz_ranking_${mode}.csv`; link.click();
}
function render() {
  const panel = $("hza-panel"); if (!panel || panel.hidden) return;
  const btn = (act, label, on) => `<button data-act="${act}" style="padding:6px 10px;border-radius:8px;border:1px solid #334155;background:${on ? "#047857" : "#0f172a"};color:#fff">${label}</button>`;
  const td = "border:1px solid #334155;padding:5px 6px;";
  // จัดกลุ่มตามระบบ เรียงลำดับเดียวกับรายชื่อระบบดาว
  const groups = new Map();
  ranking().forEach(r => { if (!groups.has(r.id)) groups.set(r.id, []); groups.get(r.id).push(r); });
  let rows = "";
  // สุริยะก่อน ตามด้วยระบบเด่น (เช่น TRAPPIST-1) แล้วจึงระบบอื่น
  const rank = id => /^(sol|solar)/i.test(id) ? 0 : getFeaturedMeta(systemsData[id]) ? 1 : 2;
  Object.keys(systemsData).sort((x, y) => rank(x) - rank(y)).forEach(id => {
    const list = groups.get(id); if (!list) return;
    list.sort((a, b) => a.a - b.a);
    list.forEach((r, n) => {
      const name = /^(sol|solar)/i.test(id) ? "สุริยะ" : esc(r.sys.name);
      rows += `<tr data-sys="${esc(id)}" style="cursor:pointer">${n ? "" : `<td rowspan="${list.length}" style="${td}font-weight:700;vertical-align:top">${name}</td>`}<td style="${td}">${esc(r.p.name)}</td><td style="${td}text-align:center">${r.a.toFixed(3)}</td><td style="${td}text-align:center">${r.pct.toFixed(0)}</td><td style="${td}text-align:center">${r.R.toFixed(1)}</td></tr>`;
    });
  });
  const head = ["ระบบ", "ดาวเคราะห์", "ระยะ (AU)", "เวลาใน HZ (%)", "รัศมี (R⊕)"].map(h => `<th style="${td}background:#064e3b">${h}</th>`).join("");
  const top = panel.scrollTop;
  panel.innerHTML = `<p>${btn("cons", "Conservative Habitable Zone", mode === "cons")} ${btn("opt", "Optimistic Habitable Zone", mode === "opt")} ${btn("close", "✕", false)}</p><p>${btn("rocky", "เฉพาะดาวหิน ≤1.6 R⊕", rockyOnly)} ${btn("csv", "ส่งออก CSV", false)}</p><table style="width:100%;border-collapse:collapse"><tr>${head}</tr>${rows}</table>`;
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
    else if (act === "cons" || act === "opt") { mode = act; applyMode(); }
    else if (act === "rocky") rockyOnly = !rockyOnly;
    else if (act === "csv") return exportCSV();
    else return;
    render();
  };
  $("system-list")?.addEventListener("click", () => setTimeout(render, 50));
  $("custom-system-form")?.addEventListener("submit", () => setTimeout(applyMode, 0));
  applyMode();
}, 0));
})();
