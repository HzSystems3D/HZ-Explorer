// จำลองการค้นพบดาวเคราะห์แบบ Transit
(() => {
  const css = document.createElement("style");
  css.textContent = `#tr{position:fixed;inset:0;z-index:200;background:#0d1117;color:#e6edf3;display:flex;flex-direction:column;gap:8px;padding:max(8px,env(safe-area-inset-top)) 12px 12px}
#tr .top{flex:none;display:flex;justify-content:space-between;align-items:center;gap:8px}
#tr .main{flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/1.1fr 1fr;gap:10px}
#tr .box{background:#161b22;border:1px solid #30363d;border-radius:12px;min-height:0;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
#tr .box>*{flex:none}#tr .box{overflow-anchor:none}#tr [data-now]{display:inline-block;min-width:11ch;font-variant-numeric:tabular-nums}
#tr canvas{width:100%;display:block;border-radius:8px;background:#010409}
#tr dl{display:grid;grid-template-columns:auto auto;gap:4px 12px;margin:0;font-size:13px}#tr dt{color:#8b949e}#tr dd{margin:0;text-align:right}
#tr small{color:#8b949e}#tr label{font-size:13px;display:flex;gap:8px;align-items:center}
@media(orientation:portrait){#tr .main{grid-template:minmax(0,1fr) minmax(0,1.2fr)/1fr}}
@media(orientation:portrait) and (max-width:699px){#tr .main{display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain}#tr .box{flex:none;overflow:visible}}`;
  document.head.append(css);

  // ผิวดาวฤกษ์: มืดคล้ำที่ขอบ + แกรนูล + จุดมืด ปรับตามอุณหภูมิดาว
  function starSurface(color, temp, seed) {
    const n = 640, c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"); g.fillStyle = color; g.fillRect(0, 0, 1, 1);
    const base = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
    let s = seed % 2147483646 + 1;
    const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
    const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed % 97) * 43758.5453; return v - Math.floor(v); };
    const noise = (x, y, z) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), m = (a, b, t) => a + (b - a) * t;
      const u = f(x - i), v = f(y - j), w = f(z - k);
      const q = (d) => m(m(hash(i, j, k + d), hash(i + 1, j, k + d), u), m(hash(i, j + 1, k + d), hash(i + 1, j + 1, k + d), u), v);
      return m(q(0), q(1), w);
    };
    // M/K จุดมืดมาก เม็ดแกรนูลเล็กใหญ่ชัด, A/F ผิวเรียบกว่า
    const count = temp < 4000 ? 11 : temp < 5300 ? 7 : temp < 6300 ? 4 : temp < 7500 ? 1 : 0;
    const grain = temp > 7500 ? 0.05 : temp > 6300 ? 0.1 : 0.17;
    const spots = Array.from({ length: count }, () => {
      const lat = (rand() < 0.5 ? -1 : 1) * (0.1 + rand() * 0.4), lon = (rand() - 0.5) * 2.4;
      return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon), 0.02 + rand() * rand() * (temp < 4000 ? 0.12 : 0.07)];
    });
    const img = g.createImageData(n, n);
    for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
      const x = (px + 0.5) / n * 2 - 1, y = (py + 0.5) / n * 2 - 1, r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2), m = 1 - z;
      const limb = 1 - 0.4 * m - 0.26 * m * m;
      let v = limb * (1 + grain * ((noise(x * 55, y * 55, z * 55) - 0.5) * 1.3 + (noise(x * 120, y * 120, z * 120) - 0.5) * 0.7));
      v *= 1 + 0.12 * (noise(x * 5, y * 5, z * 5) - 0.5);
      v += Math.max(0, noise(x * 14 + 9, y * 14, z * 14) - 0.66) * m * 0.9; // ฟาคูลาสว่างใกล้ขอบ
      const wobble = 1 + 0.5 * (noise(x * 40, y * 40, z * 40) - 0.5);
      for (const [sx, sy, sz, size] of spots) {
        const d = Math.hypot(x - sx, y - sy, z - sz) * wobble / size;
        if (d < 1) v *= d < 0.5 ? 0.32 : 0.62 + 0.1 * noise(x * 200, y * 200, z * 200);
      }
      const o = (py * n + px) * 4, hot = Math.max(0, z - 0.55) * 0.55;
      const tint = [1, 1 - 0.18 * m, 1 - 0.42 * m]; // ขอบดาวอมส้มแดง
      for (let ch = 0; ch < 3; ch++) img.data[o + ch] = (base[ch] + (255 - base[ch]) * hot) * tint[ch] * v * 1.06;
      img.data[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(r2)) * n / 2);
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function open() {
    const sys = systemsData[currentSystemId], p = selectedObject;
    if (!sys || !p || p === sys.star || document.getElementById("tr")) return;
    const Rs = parseStarSolarRadius(sys), Rp = parsePlanetEarthRadius(p), M = parseStarSolarMass(sys);
    const a = p._resolvedAU || resolvePlanetAU(sys, p), k = Rp * 0.009158 / Rs, aR = a * 215.03 / Rs;
    const P = Number(p.periodDays) > 0 ? Number(p.periodDays) : 365.25 * Math.sqrt(a ** 3 / M), color = sys.star.color || "#ffd27a";
    const el = document.createElement("div"); el.id = "tr";
    el.innerHTML = `<div class="top"><b></b><button type="button" data-x>✕ กลับ</button></div><div class="main">
<div class="box"><canvas data-sky></canvas><small>ภาพจำลองมุมมองที่ขยายให้เห็นผิวดาว กล้องจริงเห็นดาวฤกษ์เป็นจุดแสง และวัดได้เพียงความสว่างที่ลดลง</small></div>
<div class="box"><b>กราฟแสง (Light curve)</b><canvas data-lc></canvas>
<label>ความสว่างขณะนี้ <b data-now></b></label>
<label>พารามิเตอร์การกระทบ (Impact parameter) <input data-b type="range" min="0" max="0.95" step="0.05" value="0" style="flex:1"><span data-bv>0</span></label>
<label><input data-noise type="checkbox" checked> จุดข้อมูลแบบมีสัญญาณรบกวน (จำลอง)</label>
<button type="button" data-play>หยุดชั่วคราว</button><dl></dl>
<small>ความลึก ≈ (Rp/R★)² • คาบใช้ค่าจากข้อมูลดาว (ถ้าไม่มีจะคำนวณจากกฎเคปเลอร์ข้อสาม) • ลายผิวดาวเป็นภาพจำลอง ไม่นำไปคิดในกราฟ • คิดการมืดคล้ำที่ขอบดาว (limb darkening) ด้วยค่าประมาณ u₁=0.4, u₂=0.26 • สมมติวงโคจรกลมและแนวโคจรตัดหน้าดาวพอดี ของจริงดาวเคราะห์นี้อาจไม่ผ่านหน้าเมื่อมองจากโลก • ช่วงแกน Y ปรับตามดาวแต่ละดวง ให้เทียบความลึกจากตัวเลขเปอร์เซ็นต์ • ระดับสัญญาณรบกวนเป็นค่าสุ่มจำลอง • วงบรรยากาศรอบดาวเคราะห์เป็นภาพประกอบ ไม่ได้ยืนยันว่าดาวดวงนั้นมีบรรยากาศ</small></div></div>`;
    el.querySelector(".top b").textContent = `Transit: ${p.name} ผ่านหน้า ${sys.star.name || sys.name}`;
    document.body.append(el);
    const $ = s => el.querySelector(s), sky = $("[data-sky]"), lc = $("[data-lc]");
    // สุ่มกรอบแกน Y และระดับสัญญาณรบกวนตามชื่อดาว: ดาวเดิมได้กราฟหน้าตาเดิมทุกครั้ง
    let seed = [...String(p.name)].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 2147483647, 7) || 7;
    const rnd = (lo, hi) => lo + (hi - lo) * ((seed = seed * 16807 % 2147483647) / 2147483647);
    rnd(0, 1); rnd(0, 1);
    const below = rnd(1.15, 2.3), above = rnd(0.2, 0.9), noise = rnd(0.04, 0.3);
    const surface = starSurface(color, parseFloat(String(sys.star.temp || "").replace(/,/g, "")) || 5778, [...String(sys.star.name || p.name)].reduce((v, ch) => (v * 31 + ch.codePointAt(0)) % 2147483647, 7));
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
      const gk = Math.round(R) + "|" + dpr;
    if (!el.hzGlow || el.hzGlow.key !== gk) {
      const c = document.createElement("canvas"), r = R * dpr, size = Math.ceil(r * 3.2); c.width = c.height = size;
      const q = c.getContext("2d"); q.shadowColor = color; q.shadowBlur = r * 0.3; q.fillStyle = color;
      for (let i = 0; i < 2; i++) { q.beginPath(); q.arc(size / 2, size / 2, r, 0, 7); q.fill(); }
      el.hzGlow = { key: gk, c, side: size / dpr };
    }
    g.globalAlpha = glow; g.drawImage(el.hzGlow.c, cx - el.hzGlow.side / 2, cy - el.hzGlow.side / 2, el.hzGlow.side, el.hzGlow.side); g.globalAlpha = 1;
    g.drawImage(surface, cx - R, cy - R, 2 * R, 2 * R);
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
