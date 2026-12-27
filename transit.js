// จำลองการค้นพบดาวเคราะห์แบบ Transit
(() => {
  const css = document.createElement("style");
  css.textContent = `#tr{position:fixed;inset:0;z-index:200;background:#0d1117;color:#e6edf3;display:flex;flex-direction:column;gap:8px;padding:max(8px,env(safe-area-inset-top)) 12px 12px}
#tr .top{flex:none;display:flex;justify-content:space-between;align-items:center;gap:8px}
#tr .main{flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/1.1fr 1fr;gap:10px}
#tr .box{background:#161b22;border:1px solid #30363d;border-radius:12px;min-height:0;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
#tr canvas{width:100%;display:block;border-radius:8px;background:#010409}
#tr dl{display:grid;grid-template-columns:auto auto;gap:4px 12px;margin:0;font-size:13px}#tr dt{color:#8b949e}#tr dd{margin:0;text-align:right}
#tr small{color:#8b949e}#tr label{font-size:13px;display:flex;gap:8px;align-items:center}
@media(orientation:portrait){#tr .main{grid-template:minmax(0,1fr) minmax(0,1.2fr)/1fr}}`;
  document.head.append(css);

  function open() {
    const sys = systemsData[currentSystemId], p = selectedObject;
    if (!sys || !p || p === sys.star || document.getElementById("tr")) return;
    const Rs = parseStarSolarRadius(sys), Rp = parsePlanetEarthRadius(p), M = parseStarSolarMass(sys);
    const a = p._resolvedAU || resolvePlanetAU(sys, p), k = Rp * 0.009158 / Rs, aR = a * 215.03 / Rs;
    const P = 365.25 * Math.sqrt(a ** 3 / M), color = sys.star.color || "#ffd27a";
    const el = document.createElement("div"); el.id = "tr";
    el.innerHTML = `<div class="top"><b></b><button type="button" data-x>✕ กลับ</button></div><div class="main">
<div class="box"><canvas data-sky></canvas><small>ภาพจำลองมุมมองที่ขยายให้เห็นผิวดาว กล้องจริงเห็นดาวฤกษ์เป็นจุดแสง และวัดได้เพียงความสว่างที่ลดลง</small></div>
<div class="box"><b>กราฟแสง (Light curve)</b><canvas data-lc></canvas>
<label>ความสว่างขณะนี้ <b data-now></b></label>
<label>พารามิเตอร์การกระทบ (Impact parameter) <input data-b type="range" min="0" max="0.95" step="0.05" value="0" style="flex:1"><span data-bv>0</span></label>
<label><input data-noise type="checkbox" checked> จุดข้อมูลแบบมีสัญญาณรบกวน (จำลอง)</label>
<button type="button" data-play>หยุดชั่วคราว</button><dl></dl>
<small>ความลึก ≈ (Rp/R★)² • คาบคำนวณจากกฎเคปเลอร์ข้อสาม • คิดการมืดคล้ำที่ขอบดาว (limb darkening) ด้วยค่าประมาณ u₁=0.4, u₂=0.26 • สมมติวงโคจรกลมและแนวโคจรตัดหน้าดาวพอดี ของจริงดาวเคราะห์นี้อาจไม่ผ่านหน้าเมื่อมองจากโลก • ช่วงแกน Y ปรับตามดาวแต่ละดวง ให้เทียบความลึกจากตัวเลขเปอร์เซ็นต์ • ระดับสัญญาณรบกวนเป็นค่าสุ่มจำลอง • วงบรรยากาศรอบดาวเคราะห์เป็นภาพประกอบ ไม่ได้ยืนยันว่าดาวดวงนั้นมีบรรยากาศ</small></div></div>`;
    el.querySelector(".top b").textContent = `Transit: ${p.name} ผ่านหน้า ${sys.star.name || sys.name}`;
    document.body.append(el);
    const $ = s => el.querySelector(s), sky = $("[data-sky]"), lc = $("[data-lc]");
    // สุ่มกรอบแกน Y และระดับสัญญาณรบกวนตามชื่อดาว: ดาวเดิมได้กราฟหน้าตาเดิมทุกครั้ง
    let seed = [...String(p.name)].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 2147483647, 7) || 7;
    const rnd = (lo, hi) => lo + (hi - lo) * ((seed = seed * 16807 % 2147483647) / 2147483647);
    rnd(0, 1); rnd(0, 1);
    const below = rnd(1.15, 2.3), above = rnd(0.2, 0.9), noise = rnd(0.04, 0.3);
    let b = 0, t = 0, last = performance.now(), paused = false, pts = [];
    const S = 1.5 + k; // ระยะเริ่มและจบ หน่วยรัศมีดาว
    const flux = x => {
      let sum = 0, n = 0;
      for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
        const dx = i / 12.5, dy = j / 12.5; if (dx * dx + dy * dy > 1) continue; n++;
        const r = Math.hypot(x + dx * k, b + dy * k);
        if (r < 1) { const m = 1 - Math.sqrt(1 - r * r); sum += 1 - 0.4 * m - 0.26 * m * m; }
      }
      return 1 - k * k * (sum / n) / (1 - 0.4 / 3 - 0.26 / 6);
    };
    const info = () => {
      const chord = Math.sqrt(Math.max(0, (1 + k) ** 2 - b * b)), T = P / Math.PI * Math.asin(Math.min(1, chord / aR)) * 24;
      const depth = 1 - flux(0), rows = [["รัศมีดาวเคราะห์", Rp.toFixed(2) + " R⊕"], ["รัศมีดาวฤกษ์", Rs.toFixed(3) + " R☉"], ["ระยะวงโคจร", a.toFixed(3) + " AU"], ["คาบโคจร", P.toFixed(2) + " วัน"],
        ["ความลึกกลางการผ่าน", (depth * 100).toFixed(4) + " % (" + Math.round(depth * 1e6) + " ppm)"], ["ระยะเวลาผ่านหน้า", T.toFixed(2) + " ชั่วโมง"], ["โอกาสที่แนวโคจรจะผ่านหน้า", (100 / aR).toFixed(2) + " %"]];
      $("dl").innerHTML = rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("");
    };
    const fit = (c, ratio) => { const d = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = Math.round(w * ratio); if (c.width !== w * d) { c.width = w * d; c.height = h * d; c.style.height = h + "px"; } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h]; };
    function frame(now) {
      if (!el.isConnected) return;
      if (!paused) t += (now - last) / 12000; last = now;
      if (t > 1) { t = 0; pts = []; }
      const x = -S + 2 * S * t, f = flux(x), depth = Math.max(1 - flux(0), 1e-7);
      let [g, w, h] = fit(sky, 0.8); g.clearRect(0, 0, w, h);
      const R = Math.min(w / (2 * S + 0.4), h * 0.38), cx = w / 2, cy = h / 2;
      const dpr = Math.min(devicePixelRatio, 2), glow = 1 - 0.55 * Math.min(1, (1 - f) / depth);
      g.save(); g.shadowColor = color; g.shadowBlur = R * 0.3 * glow * dpr; g.fillStyle = color;
      for (let i = 0; i < (glow > 0.75 ? 2 : 1); i++) { g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
      g.restore();
      const px = cx + x * R, py = cy + b * R, pr = Math.max(2, k * R);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); // แสงดาวหักเหผ่านบรรยากาศ เห็นเฉพาะตอนอยู่หน้าดาว
      const air = g.createRadialGradient(px, py, pr, px, py, pr * 1.45);
      air.addColorStop(0, "rgba(0,0,0,0.75)"); air.addColorStop(0.35, "rgba(40,15,30,0.4)"); air.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = air; g.beginPath(); g.arc(px, py, pr * 1.45, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,240,215,0.8)"; g.lineWidth = Math.max(0.8, pr * 0.07); g.beginPath(); g.arc(px, py, pr * 1.06, 0, 7); g.stroke();
      g.restore();
      g.fillStyle = "#020204"; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
      [g, w, h] = fit(lc, 0.62); g.clearRect(0, 0, w, h);
      const full = Math.max(1 - flux(0), depth), hi = 1 + full * above, lo = 1 - full * below;
      const X = v => 62 + v * (w - 70), Y = v => 8 + (hi - v) / (hi - lo) * (h - 30);
      g.font = "11px sans-serif"; g.strokeStyle = "#30363d"; g.fillStyle = "#8b949e";
      const digits = Math.min(5, Math.max(2, Math.ceil(-Math.log10(full * 100)) + 1));
      [1, 1 - full / 2, 1 - full].forEach(v => { g.beginPath(); g.moveTo(62, Y(v)); g.lineTo(w - 8, Y(v)); g.stroke(); g.fillText((v * 100).toFixed(digits) + "%", 2, Y(v) + 4); });
      g.fillText("เวลา →", w - 48, h - 6);
      if (!paused) pts.push([t, f, f + (Math.random() - 0.5) * depth * noise]);
      if ($("[data-noise]").checked) { g.fillStyle = "#8b949e"; pts.forEach(q => g.fillRect(X(q[0]) - 1, Y(q[2]) - 1, 2.5, 2.5)); }
      g.strokeStyle = "#3fb950"; g.lineWidth = 2; g.beginPath(); pts.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(q[0]), Y(q[1]))); g.stroke(); g.lineWidth = 1;
      $("[data-now]").textContent = (f * 100).toFixed(4) + " %";
      requestAnimationFrame(frame);
    }
    $("[data-x]").onclick = () => el.remove();
    $("[data-play]").onclick = e => { paused = !paused; e.target.textContent = paused ? "เล่นต่อ" : "หยุดชั่วคราว"; };
    $("[data-b]").oninput = e => { b = +e.target.value; $("[data-bv]").textContent = b; t = 0; pts = []; info(); };
    info(); requestAnimationFrame(frame);
  }

  // วางปุ่มใต้ปุ่ม "มุมมองจากดาว" ในแผงข้อมูลดาว
  const original = ensureSurfaceViewButton;
  window.ensureSurfaceViewButton = function () {
    const sv = original.apply(this, arguments);
    if (!sv) return sv;
    let btn = document.getElementById("btn-transit");
    if (!btn) {
      btn = document.createElement("button"); btn.id = "btn-transit"; btn.type = "button";
      btn.className = "mb-2 w-full px-3 py-2 rounded-lg text-xs font-semibold border";
      btn.textContent = "จำลองการผ่านหน้าดาว (Transit)"; btn.onclick = open;
      sv.after(btn);
    }
    setTimeout(() => { btn.style.display = sv.classList.contains("hidden") || sv.style.display === "none" ? "none" : ""; });
    return sv;
  };
})();
