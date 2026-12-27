// โหมดทดลอง: วงเปรียบเทียบ 5 ทฤษฎี, สถิติ, ที่มาและสูตร, ESI, เทียบกับโลก
(() => {
const DATA_DATE = "(ยังไม่ได้ระบุ)"; // ใส่วันที่ดึงข้อมูลจาก NASA ตรงนี้
const COL = { cons: "#34d399", opt: "#facc15", kas: "#60a5fa", sel: "#f472b6", m5: "#fb923c" };
const $ = id => document.getElementById(id);
const el = (tag, css, parent = document.body) => { const e = document.createElement(tag); e.style.cssText = css; parent.appendChild(e); return e; };
const box = "position:fixed;z-index:85;border-radius:14px;background:#070d1cf2;border:1px solid #334155;color:#e2e8f0;font-size:12px;line-height:1.7;overflow:auto;";
const radius = (sys, au) => isRealisticScale ? au * getAuScale(sys) : auToSchematicDistance(sys, au);
const au = (sys, p) => parseFloat(p._resolvedAU || p.realDistAU) || resolvePlanetAU(sys, p);
let on = false, legend, group, key = "";

function rings() {
  const sys = systemsData[currentSystemId];
  return Object.keys(COL).map(k => { const b = HZA.boundsFor(sys, k); return { k, b, r: [radius(sys, b.min), radius(sys, b.max)] }; });
}
function showLegend() {
  legend.hidden = !on; if (!on) return;
  legend.innerHTML = "<b>เปรียบเทียบ 5 ทฤษฎี</b> <button data-x style='float:right'>✕</button>" + rings().map(x =>
    `<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${COL[x.k]}"></span> ${HZA.THEORY[x.k]}<br><small>${x.b.min.toFixed(3)} – ${x.b.max.toFixed(3)} AU${x.b.outRange ? " (นอกช่วงสูตร)" : ""}</small></div>`).join("");
}
function toggle(v = !on) {
  on = v;
  if (on && showHabitableZone) toggleHabitableZone();
  key = ""; showLegend();
}
// เส้นประสลับช่วงกัน ทฤษฎีที่ขอบทับกันจึงยังเห็นครบทุกสี
function draw2D() {
  const x = canvas2D.width / 2 + panX, y = canvas2D.height / 2 + panY;
  ctx2D.save(); ctx2D.lineWidth = 2.5;
  rings().forEach((t, i) => t.r.forEach(r => {
    ctx2D.strokeStyle = COL[t.k]; ctx2D.setLineDash([12, 48]); ctx2D.lineDashOffset = -i * 12;
    ctx2D.beginPath(); ctx2D.arc(x, y, r * zoom2D, 0, Math.PI * 2); ctx2D.stroke();
  }));
  ctx2D.restore();
}
function sync3D() {
  const next = on ? currentSystemId + isRealisticScale : "";
  if (next !== key && scene3D) {
    key = next;
    if (group) { scene3D.remove(group); group.children.forEach(c => { c.geometry.dispose(); c.material.dispose(); }); group = null; }
    if (on) {
      group = new THREE.Group();
      rings().forEach((t, i) => t.r.forEach(r => {
        const pts = [], at = j => new THREE.Vector3(r * Math.cos(j / 300 * 2 * Math.PI), 0, r * Math.sin(j / 300 * 2 * Math.PI));
        for (let j = i; j < 300; j += 5) pts.push(at(j), at(j + 1));
        group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COL[t.k] })));
      }));
      scene3D.add(group);
    }
  }
  requestAnimationFrame(sync3D);
}

const bar = (label, n, max, c) => `<div>${label}: <b>${n}</b><div style="height:8px;width:${n / max * 100}%;background:${c};border-radius:4px"></div></div>`;
function stats() {
  const all = Object.values(systemsData).filter(s => s.star && s.planets && !/^(sol|solar)/i.test(s.id));
  const res = Object.keys(COL).map(k => {
    const by = { F: 0, G: 0, K: 0, M: 0, "อื่นๆ": 0 }; let n = 0;
    all.forEach(s => {
      const b = HZA.boundsFor(s, k), c = String(s.star.type || s.type || "").trim()[0];
      s.planets.forEach(p => { const a = au(s, p); if (a >= b.min && a <= b.max) { n++; by[c in by ? c : "อื่นๆ"]++; } });
    });
    return { k, n, by };
  });
  const max = Math.max(1, ...res.map(r => r.n));
  return `<h3><b>สถิติดาวเคราะห์ใน HZ</b></h3><p>${all.length} ระบบ (ไม่รวมระบบสุริยะ) นับจากระยะครึ่งแกนเอก</p>` +
    res.map(r => bar(HZA.THEORY[r.k], r.n, max, COL[r.k])).join("") +
    `<p><b>แยกตามชนิดดาวแม่</b></p><table style="width:100%;text-align:center"><tr><th>ทฤษฎี</th>${Object.keys(res[0].by).map(c => `<th>${c}</th>`).join("")}</tr>` +
    res.map(r => `<tr><td style="color:${COL[r.k]}">${r.k}</td>${Object.values(r.by).map(v => `<td>${v}</td>`).join("")}</tr>`).join("") + "</table>";
}
function sources() {
  return `<h3><b>ที่มาของข้อมูลและสูตร</b></h3><p><b>ข้อมูล:</b> NASA Exoplanet Archive<br><b>วันที่ดึงข้อมูล:</b> ${DATA_DATE}</p>
  <p><b>ขอบ HZ</b></p><ul>
  <li>Kopparapu et al. (2013; 2014): d = √(L / S_eff), S_eff เป็นพหุนามของ Teff−5780</li>
  <li>Kasting et al. (1993): 0.95–1.37 AU × √L</li>
  <li>Selsis et al. (2007): ขอบกรณีไม่มีเมฆ ปรับตาม Teff</li></ul>
  <p><b>ESI (สูตร 2 ตัวแปรของ PHL @ UPR Arecibo)</b><br>ESI = 1 − √{½[((S−1)/(S+1))² + ((R−1)/(R+1))²]}<br>S = L/a² (โลก = 1), R = รัศมี (โลก = 1)</p>
  <p><b>ข้อจำกัด</b></p><ul><li>อันดับความดังจัดเอง</li><li>รัศมีบางดวงอาจเป็นค่าประมาณ</li><li>อยู่ใน HZ หรือ ESI สูง ไม่ได้แปลว่าอยู่อาศัยได้</li></ul>`;
}

function planetInfo(p) {
  const sys = systemsData[currentSystemId], a = au(sys, p), R = p._parsedEarthR ?? parsePlanetEarthRadius(p);
  const S = HZA.boundsFor(sys, "cons").L / (a * a), d = v => (v - 1) / (v + 1);
  const esi = 1 - Math.sqrt((d(S) ** 2 + d(R) ** 2) / 2), yr = parseFloat(p.periodDays);
  const size = v => Math.max(4, 56 * v / Math.max(1, R));
  const dot = (v, c, label) => `<div style="text-align:center"><div style="width:${size(v)}px;height:${size(v)}px;border-radius:50%;background:${c};margin:auto"></div>${label}</div>`;
  const cmp = (label, v, unit) => !(v > 0) ? "" : bar(`${label} (ดาวดวงนี้ ${v.toFixed(1)} ${unit})`, +v.toFixed(2), Math.max(1, v), "#38bdf8") + bar("โลก", 1, Math.max(1, v), "#34d399");
  return `<b>ดัชนีความคล้ายโลก (ESI): ${isFinite(esi) ? esi.toFixed(2) : "-"}</b><br><small>1.00 = เหมือนโลก คะแนนสูงไม่ได้แปลว่าอยู่อาศัยได้</small>
  <p><b>เทียบกับโลก</b></p><div style="display:flex;gap:24px;justify-content:center;align-items:end">${dot(R, "#38bdf8", `ดวงนี้ ${R.toFixed(2)} R⊕`)}${dot(1, "#34d399", "โลก")}</div>
  ${cmp("คาบโคจร", yr / 365.25, "ปีโลก")}${cmp("พลังงานที่ได้รับ", S, "เท่าของโลก")}`;
}

window.hzCompare = { toggle };
window.addEventListener("load", () => setTimeout(() => {
  legend = el("div", box + "left:8px;bottom:110px;padding:10px;max-width:280px;max-height:40vh"); legend.hidden = true;
  legend.onclick = e => { if (e.target.closest("[data-x]")) toggle(false); };
  const panel = el("div", box + "right:8px;top:max(90px,12vh);bottom:8px;width:min(460px,calc(100vw - 16px));padding:14px;z-index:88"); panel.hidden = true;
  let open = "";
  [["สถิติ", stats], ["ที่มาและสูตร", sources]].forEach(([name, page]) => {
    const b = el("button", "", $("btn-settings-toggle").parentElement);
    b.type = "button"; b.textContent = name; b.className = "px-2.5 py-1.5 text-xs rounded-lg bg-slate-700 text-white font-semibold";
    b.onclick = () => { panel.hidden = !panel.hidden && open === name; open = name; panel.innerHTML = "<button data-x style='float:right'>✕</button>" + page(); };
  });
  panel.onclick = e => { if (e.target.closest("[data-x]")) panel.hidden = true; };

  const r2 = window.render2D; window.render2D = (...args) => { r2(...args); if (on) draw2D(); };
  const card = el("div", "padding:10px;border-radius:10px;border:1px solid #334155;font-size:12px", $("info-hz-badge").parentElement);
  $("info-hz-badge").before(card); card.hidden = true;
  const show = window.showInfoDrawer;
  window.showInfoDrawer = (item, type) => { show(item, type); card.hidden = type === "star"; if (!card.hidden) card.innerHTML = planetInfo(item); };
  const select = window.selectSystem;
  window.selectSystem = (...args) => { select(...args); showLegend(); };
  sync3D();
}, 50));
})();
