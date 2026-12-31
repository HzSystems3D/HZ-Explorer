// โหมดทดลอง: วงเปรียบเทียบ 3 ทฤษฎี, สถิติ, ที่มาและสูตร, ESI, เทียบกับโลก
(() => {
const DATA_DATE = "21/10/69"; // วันที่ดึงข้อมูลจาก NASA
const COL = { kas: "#22c55e", cons: "#3b82f6", opt: "#a855f7" };
const $ = id => document.getElementById(id);
const el = (tag, css, parent = document.body) => { const e = document.createElement(tag); e.style.cssText = css; parent.appendChild(e); return e; };
const box = "position:fixed;z-index:85;border-radius:14px;background:#171a21f2;border:1px solid #333a46;color:#e2e8f0;font-size:12px;line-height:1.7;overflow:auto;";
const radius = (sys, au) => isRealisticScale ? au * getAuScale(sys) : auToSchematicDistance(sys, au);
const au = (sys, p) => parseFloat(p._resolvedAU || p.realDistAU) || resolvePlanetAU(sys, p);
let on = false, legend, group, key = "";

const ANGLE = { kas: Math.PI / 4, cons: -Math.PI / 4, opt: Math.PI / 2 };
let wasOn = false;
function rings() {
  const sys = systemsData[currentSystemId];
  return Object.keys(COL).map(k => { const b = HZA.boundsFor(sys, k); return { k, b, r: [radius(sys, b.min), radius(sys, b.max)] }; });
}
// เส้นขีดภายในวงแหวน คืนค่าเป็นคู่จุดปลายของแต่ละเส้น
function hatch(inner, outer, angle, shift) {
  const out = [], step = outer / 16, c = Math.cos(angle), s = Math.sin(angle);
  const seg = (d, u, v) => out.push([u * c - d * s, u * s + d * c], [v * c - d * s, v * s + d * c]);
  for (let d = -outer + step * shift; d < outer; d += step) {
    const o = Math.sqrt(Math.max(0, outer * outer - d * d));
    if (Math.abs(d) >= inner) seg(d, -o, o);
    else { const i = Math.sqrt(inner * inner - d * d); seg(d, -o, -i); seg(d, i, o); }
  }
  return out;
}
const swatch = k => `<span style="display:inline-block;width:16px;height:16px;border:2px solid ${COL[k]};border-radius:4px;vertical-align:middle;background:repeating-linear-gradient(${{ kas: 135, cons: 45, opt: 90 }[k]}deg,${COL[k]} 0 1px,transparent 1px 4px)"></span>`;
function showLegend() {
  legend.hidden = !on; if (!on) return;
  legend.innerHTML = "<button data-x style='float:right'>✕</button><b>เปรียบเทียบ 3 ทฤษฎี</b>" + rings().map(x =>
    `<div style="${FRAME}">${swatch(x.k)} ${HZA.THEORY[x.k]}<br><small style="color:#94a3b8">${x.b.min.toFixed(3)} – ${x.b.max.toFixed(3)} AU</small></div>`).join("");
  place();
}
function place() {
  const bar = $("btn-settings-toggle").closest(".glass-panel") || $("btn-settings-toggle").parentElement;
  const drawer = $("planet-drawer"), open = !drawer.classList.contains("translate-x-full") && innerWidth > 900;
  legend.style.top = bar.getBoundingClientRect().bottom + 10 + "px";
  legend.style.right = (open ? drawer.offsetWidth + 28 : 16) + "px";
}
function toggle(v = !on) {
  if (v === on) return;
  on = window.hzCompareOn = v;
  if (on) wasOn = showHabitableZone;
  if (showHabitableZone !== (on || wasOn)) toggleHabitableZone();
  else if (hzMesh3D) hzMesh3D.visible = showHabitableZone && !on;
  key = null; showLegend();
}
window.hzCompareDraw = (x, y) => {
  if (!on) return;
  ctx2D.save(); ctx2D.translate(x, y);
  rings().forEach((t, i) => {
    const [ri, ro] = t.r.map(r => r * zoom2D);
    ctx2D.strokeStyle = COL[t.k]; ctx2D.lineWidth = 1; ctx2D.beginPath();
    hatch(ri, ro, ANGLE[t.k], i / 3).forEach((p, j) => j % 2 ? ctx2D.lineTo(p[0], p[1]) : ctx2D.moveTo(p[0], p[1]));
    ctx2D.stroke();
    ctx2D.lineWidth = 2.5;
    [ri, ro].forEach(r => { ctx2D.beginPath(); ctx2D.arc(0, 0, r, 0, Math.PI * 2); ctx2D.stroke(); });
  });
  ctx2D.restore();
};
function sync3D() {
  if (on && !showHabitableZone) { wasOn = false; toggle(false); }
  const next = on ? currentSystemId + isRealisticScale : "";
  if (next !== key && scene3D) {
    key = next;
    if (group) { scene3D.remove(group); group.children.forEach(c => { c.geometry.dispose(); c.material.dispose(); }); group = null; }
    if (on) {
      group = new THREE.Group();
      rings().forEach((t, i) => {
        const pts = hatch(t.r[0], t.r[1], ANGLE[t.k], i / 3);
        t.r.forEach(r => { for (let j = 0; j < 180; j++) pts.push(...[j, j + 1].map(n => [r * Math.cos(n * Math.PI / 90), r * Math.sin(n * Math.PI / 90)])); });
        group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), new THREE.LineBasicMaterial({ color: COL[t.k] })));
      });
      scene3D.add(group);
    }
  }
  if (on) place();
  requestAnimationFrame(sync3D);
}

const FRAME = "margin-top:8px;padding:8px;border:1px solid #475569;border-radius:10px";
const bar = (label, n, max, c) => `<div>${label}: <b>${n}</b><div style="height:8px;width:${n / max * 100}%;background:${c};border-radius:4px"></div></div>`;
function stats() {
  const all = Object.values(systemsData).filter(s => s.star && s.planets && !/^(sol|solar)/i.test(s.id));
  const res = Object.keys(COL).map(k => {
    const by = { F: 0, G: 0, K: 0, M: 0, A: 0, "O/B": 0, "อื่นๆ": 0 }; let n = 0;
    all.forEach(s => {
      const b = HZA.boundsFor(s, k), raw = String(s.star.type || s.type || "").trim(), t = parseFloat(String(s.star.temp || "").replace(/,/g, "")), c = /^[OBAFGKM](?![a-z])/i.test(raw) ? raw[0].toUpperCase() : t >= 10000 ? "O/B" : t >= 7500 ? "A" : t >= 6000 ? "F" : t >= 5200 ? "G" : t >= 3700 ? "K" : t > 0 ? "M" : "อื่นๆ";
      s.planets.forEach(p => { const a = au(s, p); if (a >= b.min && a <= b.max) { n++; by[c === "O" || c === "B" ? "O/B" : c in by ? c : "อื่นๆ"]++; } });
    });
    return { k, n, by };
  });
  const max = Math.max(1, ...res.map(r => r.n));
  return `<style>.hz-grid th,.hz-grid td{border:1px solid #64748b;padding:3px 6px}.hz-grid th{background:#262c38}</style><h3><b>สถิติดาวเคราะห์ใน HZ</b></h3><p>${all.length} ระบบ (ไม่รวมระบบสุริยะ) นับจากระยะครึ่งแกนเอก</p>` +
    res.map(r => `<div style="${FRAME}">${bar(HZA.THEORY[r.k], r.n, max, COL[r.k])}</div>`).join("") +
    `<p><b>แยกตามชนิดดาวแม่</b></p><table class="hz-grid" style="width:auto;font-size:12px;text-align:center;border-collapse:collapse"><tr><th>ทฤษฎี</th>${Object.keys(res[0].by).map(c => `<th>${c}</th>`).join("")}</tr>` +
    res.map(r => `<tr><td style="color:${COL[r.k]}">${r.k}</td>${Object.values(r.by).map(v => `<td>${v}</td>`).join("")}</tr>`).join("") + "</table>";
}
function sources() {
  const item = (title, body) => `<div style="${FRAME}"><b>${title}</b><br>${body}</div>`;
  const group = (title, body) => `<div style="margin-top:12px;padding:10px;border:1px solid #94a3b8;border-radius:12px"><b style="font-size:13px">${title}</b>${body}</div>`;
  return `<h3><b>ที่มาของข้อมูลและสูตร</b></h3>` +
    group("แหล่งข้อมูล", item("NASA Exoplanet Archive", `วันที่ดึงข้อมูล: ${DATA_DATE}`) +
      item("ความเอียงวงโคจร: NASA Exoplanet Archive (ตาราง pscomppars)", "วันที่ดึงข้อมูล: 30/12/69<br>แสดงเป็นค่า pl_orbincl − 90° ดวงที่ไม่มีข้อมูลแสดงเป็น 0° ส่วนระบบสุริยะใช้ค่าเดิม")) +
    group("ข้อมูลระยะและวงโคจร", item("ค่าที่ใช้", "ครึ่งแกนเอก (a), ความรี (e), คาบการโคจร (P)")) +
    group("ข้อมูลระบบดาว", item("ดาวฤกษ์แม่", "อุณหภูมิผิว (Teff), รัศมี, มวล, กำลังส่องสว่าง (L), ชนิดสเปกตรัม")) +
    group("ข้อมูลดาวเคราะห์", item("ค่าที่ใช้", "รัศมี, มวล, อุณหภูมิ บางค่าอาจเป็นค่าประมาณ")) +
    group("สูตรที่ใช้คำนวณ",
      item("กำลังส่องสว่าง (กรณีไม่มีค่าในข้อมูล)", "L = R² (Teff / 5772)⁴") +
      item("ขอบ HZ: Kopparapu et al. (2013; 2014)", "d = √(L / S_eff)<br>S_eff = S₀ + aT + bT² + cT³ + dT⁴<br>T = Teff − 5780 (Teff อยู่ในช่วง 2600–7200 K)<br>ดาวที่อยู่นอกช่วงคำนวณต่อแบบประมาณ<br>ค่าสัมประสิทธิ์อยู่ในไฟล์ hz_analysis.js") +
      item("ขอบ HZ: Kasting et al. (1993)", "0.95√L ถึง 1.37√L (หน่วย AU)") +
      item("ครึ่งแกนเอก (กรณีไม่มีค่าในข้อมูล)", "a = ∛(M P²) โดย P มีหน่วยเป็นปี") +
      item("จุดใกล้และไกลดาวฤกษ์ที่สุด", "q = a(1 − e), Q = a(1 + e)") +
      item("ร้อยละของเวลาที่อยู่ใน HZ", "M = E − e sin E, r = a(1 − e cos E)<br>สุ่มตำแหน่งตามเวลา 720 จุด") +
      item("พลังงานที่ได้รับเทียบโลก", "S = L / a²") +
      item("รัศมีจากหน่วยดาวพฤหัสบดี", "R⊕ = R_J × 11.209") +
      item("ความหนาแน่น", "ρ = 5.51 × M / R³ (g/cm³)") +
      item("ดัชนีความคล้ายโลก: PHL @ UPR Arecibo (2 ตัวแปร)", "ESI = 1 − √{½[((S−1)/(S+1))² + ((R−1)/(R+1))²]}")) +
    group("ข้อจำกัด", item("ข้อควรทราบ", "อันดับความมีชื่อเสียงจัดโดยผู้พัฒนา<br>การอยู่ใน HZ หรือมีค่า ESI สูง มิได้บ่งชี้ว่าดาวเคราะห์เอื้อต่อการอยู่อาศัย"));
}

function planetInfo(p) {
  const sys = systemsData[currentSystemId], a = au(sys, p), R = p._parsedEarthR ?? parsePlanetEarthRadius(p);
  const S = HZA.boundsFor(sys, "cons").L / (a * a), d = v => (v - 1) / (v + 1);
  const esi = 1 - Math.sqrt((d(S) ** 2 + d(R) ** 2) / 2), yr = parseFloat(p.periodDays);
  const size = v => Math.max(10, 64 * v / Math.max(1, R));
  const name = String(getDisplayPlanetName(p));
  const dot = (v, c, label) => `<div style="${FRAME};flex:1;min-width:0;text-align:center"><div style="height:70px;display:flex;align-items:center;justify-content:center"><div style="width:${size(v)}px;height:${size(v)}px;border-radius:50%;background:${c};box-shadow:0 0 0 2px #000,0 0 0 3px #94a3b8"></div></div><div style="white-space:nowrap;overflow:hidden;font-size:${Math.max(8, Math.min(12, 150 / label.length))}px">${label}</div></div>`;
  const num = v => v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : String(Number(v.toPrecision(2)));
  const line = (label, v, max, c) => `<div>${label}: <b>~${num(v)} เท่า</b></div><div style="height:12px;border:1px solid #64748b;border-radius:6px;overflow:hidden"><div style="height:100%;width:${v / max * 100}%;min-width:4px;background:${c}"></div></div>`;
  const cmp = (title, v) => !(v > 0) ? "" : `<div style="${FRAME}"><b>${title}</b>${line(name, v, Math.max(1, v), "#38bdf8")}${line("โลก", 1, Math.max(1, v), "#34d399")}</div>`;
  return `<b>ดัชนีความคล้ายโลก (ESI): ${isFinite(esi) ? esi.toFixed(2) : "-"}</b><br><small>ค่า 1.00 หมายถึงมีลักษณะใกล้เคียงโลกมากที่สุด ทั้งนี้ ค่าที่สูงมิได้บ่งชี้ว่าดาวเคราะห์เอื้อต่อการอยู่อาศัย</small>
  <div style="display:flex;gap:8px">${dot(R, "#38bdf8", name)}${dot(1, "#34d399", "โลก")}</div>
  <div style="text-align:center"><small>รัศมี ~${num(R)} เท่าของโลก</small></div>
  ${cmp("คาบการโคจร", yr / 365.25)}${cmp("พลังงานที่ได้รับ", S)}`;
}

window.hzCompare = { toggle };
window.addEventListener("load", () => setTimeout(() => {
  legend = el("div", box + "padding:12px 14px;width:270px;max-height:50vh"); legend.hidden = true;
  legend.onclick = e => { if (e.target.closest("[data-x]")) toggle(false); };
  const panel = el("div", box + "right:8px;top:max(90px,12vh);bottom:8px;width:min(460px,calc(100vw - 16px));padding:14px;z-index:88"); panel.hidden = true; panel.id = "lab-panel";
  let open = "";
  [["สถิติ", stats], ["ที่มาและสูตร", sources]].forEach(([name, page]) => {
    const b = el("button", "", $("btn-settings-toggle").parentElement);
    b.type = "button"; b.textContent = name; b.className = "px-2.5 py-1.5 text-xs rounded-lg bg-slate-700 text-white font-semibold";
    b.onclick = () => { panel.hidden = !panel.hidden && open === name; open = name; panel.innerHTML = "<button data-x style='float:right'>✕</button>" + page(); };
  });
  panel.onclick = e => { if (e.target.closest("[data-x]")) panel.hidden = true; };
  const card = el("div", "padding:10px;border-radius:10px;border:1px solid #334155;font-size:12px", $("info-hz-badge").parentElement);
  $("info-hz-badge").before(card); card.hidden = true;
  const show = window.showInfoDrawer;
  window.showInfoDrawer = (item, type) => { show(item, type); card.hidden = type === "star"; if (!card.hidden) card.innerHTML = planetInfo(item); };
  const select = window.selectSystem;
  window.selectSystem = (...args) => { select(...args); showLegend(); };
  // จัดแถบปุ่มสำหรับแท็บเล็ตและโทรศัพท์ (กติกาอยู่ใน devices.css)
  const tools = $("btn-settings-toggle").parentElement, tb = $("btn-mode-2d").parentElement.parentElement;
  tb.id = "tb"; tools.classList.add("tb-tools");
  (tb.closest(".glass-panel") || tb.parentElement).id = "tb-header";
  const br = document.createElement("span"); br.className = "tb-break";
  const ruler = document.getElementById("btn-ruler-toggle"); // ห้ามค้นด้วยข้อความ เพราะเปลี่ยนตามภาษา
  if (ruler) ruler.before(br);
  const logo = $("tb-header").querySelector(".fa-globe")?.parentElement;
  if (logo) { logo.classList.add("hz-logo"); logo.parentElement.classList.add("hz-brand"); logo.parentElement.parentElement.classList.add("hz-brandcol"); }
  const play = $("btn-play-pause"), frame = document.createElement("div");
  frame.className = "speed-frame"; play.before(frame); frame.append(play, frame.nextElementSibling);
  // แท็บเล็ต: ย้ายปุ่มตั้งค่าและปุ่มวิเคราะห์ไปรวมด้านขวา
  const gear = $("btn-settings-toggle"), home = document.createComment("gear"), side = document.createElement("div");
  gear.before(home); side.className = "tb-side";
  const tablet = matchMedia("(pointer: coarse) and (min-width: 700px) and (max-width: 1400px) and (min-height: 501px)");
  const move = () => {
    const a = $("btn-hz-analysis");
    if (tablet.matches) { tb.after(side); side.append(gear, ...(a ? [a] : [])); }
    else { home.after(gear); if (a) tools.appendChild(a); side.remove(); }
  };
  tablet.addEventListener("change", move); move();
  sync3D();
}, 50));
})();
