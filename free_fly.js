// โหมดบินอิสระ: ฉาก 3 มิติแยก หน่วยในฉาก = AU ขนาดดาวและระยะตามสัดส่วนจริง
(() => {
  const RS = 0.00465047, RE = 4.2635e-5, TRIP = 10, LAP = 180; // LAP = เวลาจริง (วินาที) ที่ดาวเคราะห์วงในสุดใช้โคจร 1 รอบ // รัศมีดวงอาทิตย์/โลก (AU), เวลาเดินทางอัตโนมัติ (วินาที)
  const num = (v) => parseFloat(String(v ?? "").replace(/,/g, "")) || 0;
  const en = () => typeof currentLang !== "undefined" && currentLang === "en";
  const L = (th, eng) => (en() ? eng : th);
  const tr = (s) => (window.TR ? window.TR(s) : s); // โหมดอังกฤษ: แปลชื่อที่เป็นภาษาไทย
  // ดาวบริวารหลักของระบบสุริยะ: [ไทย, อังกฤษ, รัศมี (กม.), ระยะจากดาวแม่ (กม.), คาบ (วัน; ลบ = โคจรสวนทาง), สี]
  const KM = 1 / 149597870.7, ZONE = 3; // ZONE: โซนชะลอ = ระยะจากศูนย์กลางไม่เกิน 3 เท่ารัศมี (สูงจากผิว 2 เท่า)
  const MOONS = [
    [/Earth|โลก/, 0, [["ดวงจันทร์", "Moon", 1737.4, 384400, 27.322, 0xb8b8b8]]],
    [/Mars|อังคาร/, -0.44, [["โฟบอส", "Phobos", 11.3, 9376, 0.319, 0x8a7a6d], ["ดีมอส", "Deimos", 6.2, 23463, 1.263, 0x9a8b7c]]],
    [/Jupiter|พฤหัส/, 0, [["ไอโอ", "Io", 1821.6, 421800, 1.769, 0xe6d36a], ["ยูโรปา", "Europa", 1560.8, 671100, 3.551, 0xd9d2c3], ["แกนีมีด", "Ganymede", 2631.2, 1070400, 7.155, 0x9d9488], ["คัลลิสโต", "Callisto", 2410.3, 1882700, 16.689, 0x6f665c]]],
    [/Saturn|เสาร์/, -0.4665, [["ไมมัส", "Mimas", 198.2, 185540, 0.942, 0xc9c9c9], ["เอนเซลาดัส", "Enceladus", 252.1, 238040, 1.370, 0xf4f7fa], ["เททิส", "Tethys", 531.1, 294670, 1.888, 0xdcdcdc], ["ไดโอนี", "Dione", 561.4, 377420, 2.737, 0xcfcfcf], ["เรีย", "Rhea", 763.8, 527070, 4.518, 0xbdbdbd], ["ไททัน", "Titan", 2574.7, 1221870, 15.945, 0xd8a54a], ["ไอแอพิตัส", "Iapetus", 734.5, 3560840, 79.32, 0x8d7f6e]]],
    [/Uranus|ยูเรนัส/, -1.706, [["มิแรนดา", "Miranda", 235.8, 129900, 1.413, 0xb5b5b5], ["แอเรียล", "Ariel", 578.9, 190900, 2.520, 0xc4c4c4], ["อัมเบรียล", "Umbriel", 584.7, 266000, 4.144, 0x777777], ["ไททาเนีย", "Titania", 788.4, 436300, 8.706, 0xada49c], ["โอเบอรอน", "Oberon", 761.4, 583500, 13.463, 0x968a82]]],
    [/Neptune|เนปจูน/, 0, [["ไทรทัน", "Triton", 1353.4, 354759, -5.877, 0xc8bcb4]]]
  ];
  // ลายพื้นผิวดาวบริวาร สร้างด้วยโค้ด (ภาพจำลองตามลักษณะเด่น ไม่ใช่แผนที่ถ่ายจริง)
  function moonTexture(name, hex) {
    const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"); let seed = [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 2147483646 + 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = "#" + hex.toString(16).padStart(6, "0"); g.fillRect(0, 0, W, H);
    const spot = (x, y, r, color) => { // วงบนผิวทรงกลม ยืดตามละติจูดและต่อขอบภาพ
      const sx = 1 / Math.max(0.2, Math.sin((Math.PI * y) / H));
      for (const dx of [-W, 0, W]) { g.beginPath(); g.ellipse(x + dx, y, r * sx, r, 0, 0, 7); g.fillStyle = color; g.fill(); }
    };
    const spots = (n, min, max, color) => { for (let i = 0; i < n; i++) spot(rnd() * W, rnd() * H, min + rnd() ** 3 * (max - min), color); };
    const crater = (x, y, r) => { spot(x, y, r, "rgba(255,255,255,.22)"); spot(x + r * 0.12, y + r * 0.12, r * 0.82, "rgba(0,0,0,.24)"); spot(x, y, r * 0.55, "rgba(255,255,255,.05)"); };
    const craters = (n, max) => { for (let i = 0; i < n; i++) crater(rnd() * W, rnd() * H, 1.5 + rnd() ** 4 * max); };
    const lines = (n, color, width) => {
      g.strokeStyle = color; g.lineWidth = width;
      for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 300 - 150, y + rnd() * 160 - 80, x + rnd() * 500 - 250, y + rnd() * 200 - 100); g.stroke(); }
    };
    spots(900, 3, 30, "rgba(0,0,0,.04)"); spots(900, 3, 30, "rgba(255,255,255,.04)");
    if (name === "Moon") { for (let i = 0; i < 40; i++) spot(180 + rnd() * 300, 90 + rnd() * 220, 10 + rnd() * 45, "rgba(45,48,55,.2)"); craters(900, 24); spot(430, 385, 9, "#e8e8e8"); lines(25, "rgba(255,255,255,.1)", 2); }
    else if (name === "Io") { spots(260, 4, 40, "rgba(214,120,30,.35)"); spots(120, 3, 28, "rgba(255,250,210,.5)"); for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * H, r = 3 + rnd() * 9; spot(x, y, r * 2, "rgba(170,60,20,.45)"); spot(x, y, r * 0.6, "#26190f"); } }
    else if (name === "Europa") { spots(120, 10, 60, "rgba(150,100,70,.14)"); lines(150, "rgba(132,66,40,.45)", 1.5); lines(30, "rgba(132,66,40,.35)", 4); }
    else if (name === "Ganymede") { spots(90, 15, 75, "rgba(50,40,32,.3)"); lines(90, "rgba(225,220,205,.25)", 3); craters(350, 18); spots(50, 2, 8, "rgba(255,255,255,.55)"); }
    else if (name === "Callisto") { craters(1100, 16); spots(500, 1, 5, "rgba(235,228,210,.6)"); }
    else if (name === "Titan") { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(90,55,20,.6)"); gr.addColorStop(0.4, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(120,80,30,.35)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else if (name === "Enceladus") { craters(120, 12); g.strokeStyle = "rgba(80,150,200,.6)"; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(200, 430 + i * 18); g.bezierCurveTo(400, 400 + i * 20, 600, 470 + i * 12, 820, 425 + i * 18); g.stroke(); } }
    else if (name === "Iapetus") { craters(500, 20); for (let i = 0; i < 90; i++) spot(130 + rnd() * 260, 120 + rnd() * 270, 25 + rnd() * 50, "rgba(35,22,12,.45)"); }
    else if (name === "Triton") { spots(140, 8, 45, "rgba(235,180,170,.3)"); craters(500, 7); lines(50, "rgba(90,70,70,.3)", 2); spots(40, 2, 6, "rgba(40,30,30,.5)"); }
    else { craters(650, 22); if (name === "Mimas") crater(300, 240, 75); if (name === "Phobos") { crater(300, 260, 90); lines(40, "rgba(0,0,0,.25)", 2); } if (name === "Miranda" || name === "Ariel") lines(45, "rgba(255,255,255,.25)", 4); }
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
  }
  // [ชื่อ, คาบหมุนรอบตัวเองแบบดาราคติ (วันโลก), ความเอียงแกน (องศา; เกิน 90 = หมุนย้อน)]
  const SPIN = [[/Mercury|พุธ/, 58.646, 0.03], [/Venus|ศุกร์/, 243.02, 177.36], [/Earth|โลก/, 0.99727, 23.44], [/Mars|อังคาร/, 1.02596, 25.19],
    [/Jupiter|พฤหัส/, 0.41354, 3.13], [/Saturn|เสาร์/, 0.44401, 26.73], [/Uranus|ยูเรนัส/, 0.71833, 97.77], [/Neptune|เนปจูน/, 0.67125, 28.32]];
  let box = null;

  function open(startId) {
    if (box) return;
    const div = (css, html, parent) => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html || ""; parent.appendChild(d); return d; };
    const btn = (html, parent, run, css = "") => {
      const b = document.createElement("button"); b.type = "button"; b.innerHTML = html; b.onclick = run;
      b.style.cssText = "background:#161b22e6;color:#e6edf3;border:1px solid #30363d;border-radius:10px;padding:9px 14px;font-size:14px;" + css;
      parent.appendChild(b); return b;
    };
    box = div("position:fixed;inset:0;z-index:9999;background:#000;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden", "", document.body);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); box.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1e-6, 1e5); camera.rotation.order = "YXZ";
    const labels = div("position:absolute;inset:0;pointer-events:none", "", box);
    const bar = div("position:absolute;top:max(10px,env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap", "", box);
    const info = div("position:absolute;bottom:14px;left:50%;transform:translateX(-50%);color:#c9d1d9;font-size:12px;text-align:center;white-space:nowrap;pointer-events:none;text-shadow:0 0 4px #000", "", box);

    let scene, bodies = [], sys, target = null, trip = null, follow = null, simDays = 0, clock = 0, rate = 0, yaw = 0, pitch = 0, extent = 1, raf, last = performance.now();
    const pos = new THREE.Vector3(), tmp = new THREE.Vector3(), prev = new THREE.Vector3(), stick = { x: 0, y: 0 }, keys = {};
    let lift = 0;

    const glare = (color) => {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g = c.getContext("2d"), col = new THREE.Color(color), rgb = [col.r, col.g, col.b].map((v) => Math.round(v * 255)).join(",");
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      [[0, "rgba(255,255,255,1)"], [0.06, `rgba(255,255,255,.8)`], [0.14, `rgba(${rgb},.38)`], [0.4, `rgba(${rgb},.09)`], [1, `rgba(${rgb},0)`]].forEach(([s, v]) => r.addColorStop(s, v));
      g.fillStyle = r; g.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    };

    const orbitPoint = (b, E, out) => {
      const x = b.a * (Math.cos(E) - b.e), z = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E);
      return out.set(x * Math.cos(b.w) - z * Math.sin(b.w), 0, -(x * Math.sin(b.w) + z * Math.cos(b.w)));
    };
    const place = (b) => {
      if (b.parent) { // ดาวบริวาร: วงโคจรกลมรอบดาวแม่
        const th = b.phase + (2 * Math.PI * clock) / b.lapSec, z = -b.am * Math.sin(th);
        b.obj.rotation.y = th; // หันด้านเดิมเข้าหาดาวแม่
        b.obj.position.set(b.am * Math.cos(th), -z * Math.sin(b.tilt), z * Math.cos(b.tilt)).add(b.parent.obj.position);
        return;
      }
      if (!b.a) return;
      const M = b.phase + (2 * Math.PI * simDays) / b.period; let E = M;
      for (let i = 0; i < 8; i++) E -= (E - b.e * Math.sin(E) - M) / (1 - b.e * Math.cos(E));
      orbitPoint(b, E, b.obj.position);
    };

    function addBody(name, radius, obj, extra) {
      const tag = div("position:absolute;pointer-events:auto;color:#e6edf3;font-size:12px;white-space:nowrap;text-shadow:0 0 4px #000;cursor:pointer", "", labels);
      tag.textContent = "◦ " + tr(name);
      const b = { name, radius, obj, tag, ...extra }; tag.onclick = () => go(b); scene.add(obj); bodies.push(b); return b;
    }

    function load(id) {
      scene?.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      scene = new THREE.Scene(); bodies = []; labels.innerHTML = ""; follow = trip = target = null;
      sys = systemsData[id];
      const color = sys.star.color || "#ffd27d", R = (num(sys.star.realRadiusSolar) || 1) * RS, M = num(sys.star.mass) || 1;
      const sol = id === "sol";
      const star = new THREE.Group();
      const plasma = createSolarSurfaceMaterial3D(color, sol);
      star.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 96), plasma.material));
      const corona = createSolarCoronaMesh3D(R, color, sol); star.add(corona);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glare(color), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: false }));
      halo.scale.set(0.16, 0.16, 1); star.add(halo);
      addBody(sol ? L("ดวงอาทิตย์", "Sun") : getDisplayStarName(sys), R, star, { plasma, corona, halo, spin: star.children[0], rot: sol ? 25.38 : 0 });
      scene.add(new THREE.PointLight(0xffffff, 1.15, 0, 0), new THREE.AmbientLight(0xffffff, 0.1));

      extent = 0;
      (sys.planets || []).forEach((p, i) => {
        const a = num(p._resolvedAU) || num(p.realDistAU); if (!a) return;
        const orb = (window.NASA_ORBITS_DATA || {})[String(p.name).toLowerCase()] || {};
        const e = Math.min(0.95, num(p._realEccentricity ?? orb.e ?? p.eccentricity));
        const size = (num(p.realRadiusEarth) || num(p.radius) || 1) * RE;
        const group = new THREE.Group();
        const spinData = (sol && SPIN.find(([re]) => re.test(`${p.name} ${p.nameEn || ""}`))) || [null, 0, 0]; // ดาวนอกระบบ: ไม่ทราบคาบหมุน จึงไม่หมุน
        const axis = new THREE.Group(); axis.rotation.x = (-spinData[2] * Math.PI) / 180; group.add(axis);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(size, 64, 64), new THREE.MeshStandardMaterial({ map: get3DPlanetTexture(p), roughness: 0.95 }));
        axis.add(globe);
        if (p.hasRing) {
          const geo = new THREE.RingGeometry(size * 1.24, size * 2.28, 96), at = geo.attributes.position, uv = geo.attributes.uv;
          for (let n = 0; n < at.count; n++) uv.setXY(n, (Math.hypot(at.getX(n), at.getY(n)) / size - 1.24) / 1.04, 0.5);
          const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: get3DPlanetaryRingTexture(p), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
          ring.rotation.x = Math.PI / 2; axis.add(ring);
        }
        const b = addBody(getDisplayPlanetName(p), size, group, { spin: globe, rot: spinData[1], a, e, w: i * 1.7, phase: i * 2.4, period: num(p.periodDays) || 365.25 * Math.sqrt(a ** 3 / M) });
        const pts = []; for (let n = 0; n <= 512; n++) pts.push(orbitPoint(b, (n / 512) * Math.PI * 2, new THREE.Vector3()));
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.55 })));
        place(b); extent = Math.max(extent, a * (1 + e));
        const moons = sol && MOONS.find(([re]) => re.test(`${p.name} ${p.nameEn || ""}`));
        if (!moons) return;
        const [, tilt, list] = moons, first = Math.min(...list.map((m) => Math.abs(m[4])));
        list.forEach(([th, eng, r, dist, period, hex], n) => {
          const am = dist * KM, moon = new THREE.Mesh(new THREE.SphereGeometry(r * KM, 32, 32), new THREE.MeshStandardMaterial({ map: moonTexture(eng, hex), roughness: 1 }));
          // ดวงในสุดของแต่ละดาวแม่ใช้ 3 นาทีต่อรอบ ดวงอื่นเทียบตามคาบจริง
          place(addBody(L(th, eng), r * KM, moon, { parent: b, am, tilt, phase: n * 2.1, days: Math.abs(period), lapSec: (LAP * period) / first }));
          const ring = []; for (let k = 0; k <= 256; k++) ring.push(new THREE.Vector3(am * Math.cos((k / 256) * Math.PI * 2), 0, am * Math.sin((k / 256) * Math.PI * 2)));
          const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring), new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.4 }));
          line.rotation.x = tilt; group.add(line);
        });
      });
      extent = extent || R * 40;
      // ทุกดวงใช้ตัวคูณเวลาเดียวกัน จึงคงสัดส่วนคาบจริง (บัญญัติไตรยางศ์)
      const periods = bodies.filter((b) => b.a).map((b) => b.period);
      rate = periods.length ? Math.min(...periods) / LAP : 0; // วันจำลองต่อ 1 วินาที

      const stars = new Float32Array(9000);
      for (let n = 0; n < 9000; n += 3) { tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).setLength(5e4); stars.set([tmp.x, tmp.y, tmp.z], n); }
      const sky = new THREE.BufferGeometry(); sky.setAttribute("position", new THREE.BufferAttribute(stars, 3));
      scene.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: 0x9ca3af, size: 1.2, sizeAttenuation: false })));

      pos.set(0, extent * 0.6, extent * 1.6); yaw = 0; pitch = -Math.atan2(0.6, 1.6);
    }

    // เดินทางอัตโนมัติ: ถึงเป้าหมายใน 10 วินาทีไม่ว่าใกล้หรือไกล
    function go(b) {
      const d0 = pos.distanceTo(b.obj.position), end = b.radius * (b.a || b.parent ? 2.8 : 5);
      target = b; follow = null;
      trip = { t: 0, d0: Math.max(d0, end), end, dir: pos.clone().sub(b.obj.position).normalize() };
    }
    const stop = () => { trip = null; };

    btn("✕ " + L("ออก", "Exit"), bar, close);

    // จอยสติ๊ก (ซ้ายล่าง) และปุ่มขึ้น/ลง (ขวาล่าง)
    const pad = div("position:absolute;left:24px;bottom:max(40px,env(safe-area-inset-bottom));width:130px;height:130px;border-radius:50%;background:#ffffff14;border:1px solid #ffffff40;touch-action:none", "", box);
    const knob = div("position:absolute;left:38px;top:38px;width:54px;height:54px;border-radius:50%;background:#ffffff66;pointer-events:none", "", pad);
    const moveStick = (e) => {
      const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - 65) / 50, y = (e.clientY - r.top - 65) / 50;
      const len = Math.max(1, Math.hypot(x, y)); stick.x = x / len; stick.y = y / len;
      knob.style.transform = `translate(${stick.x * 38}px,${stick.y * 38}px)`; stop();
    };
    const freeStick = () => { stick.x = stick.y = 0; knob.style.transform = ""; };
    pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); moveStick(e); };
    pad.onpointermove = (e) => { if (pad.hasPointerCapture(e.pointerId)) moveStick(e); };
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = freeStick;
    [["▲", 1, 112], ["▼", -1, 48]].forEach(([text, v, bottom]) => {
      const b = btn(text, box, null, `position:absolute;right:24px;bottom:${bottom}px;width:58px;height:54px;touch-action:none;`);
      b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); lift = v; stop(); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => (lift = 0);
    });

    // ลากบนจอเพื่อหันกล้อง
    const cv = renderer.domElement; let drag = null;
    cv.onpointerdown = (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      yaw -= (e.clientX - drag.x) * 0.004; pitch = Math.max(-1.55, Math.min(1.55, pitch - (e.clientY - drag.y) * 0.004));
      drag.x = e.clientX; drag.y = e.clientY; stop();
    };
    cv.onpointerup = cv.onpointercancel = () => (drag = null);
    const onKey = (e) => { keys[e.code] = e.type === "keydown"; if (e.code === "Escape") close(); else if (/^(Key[WASDQE])$/.test(e.code)) stop(); };
    const onSize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); };
    addEventListener("keydown", onKey); addEventListener("keyup", onKey); addEventListener("resize", onSize);

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (follow) prev.copy(follow.obj.position);
      simDays += dt * rate; clock += dt; bodies.forEach(place);
      if (follow) pos.add(tmp.copy(follow.obj.position).sub(prev));
      bodies.forEach((b) => { if (b.rot) b.spin.rotation.y = (2 * Math.PI * simDays) / b.rot; });

      let nearest = Infinity, starDist = pos.length(), speed = 0;
      bodies.forEach((b) => (nearest = Math.min(nearest, pos.distanceTo(b.obj.position) - b.radius)));

      if (trip) {
        trip.t = Math.min(1, trip.t + dt / TRIP);
        const s = trip.t ** 3 * (trip.t * (trip.t * 6 - 15) + 10);
        // ย่อระยะที่เหลือแบบลอการิทึม จึงเห็นเป้าหมายค่อยๆ ใหญ่ขึ้นทั้งใกล้และไกล
        const d = Math.exp(Math.log(trip.d0) * (1 - s) + Math.log(trip.end) * s);
        tmp.copy(pos); pos.copy(trip.dir).multiplyScalar(d).add(target.obj.position);
        speed = tmp.distanceTo(pos) / dt;
        const look = tmp.copy(target.obj.position).sub(pos).normalize();
        const wantYaw = Math.atan2(-look.x, -look.z), turn = Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw)), k = Math.min(1, dt * 4);
        yaw += turn * k; pitch += (Math.asin(look.y) - pitch) * k;
        if (trip.t === 1) { follow = target; trip = null; }
      }
      camera.rotation.set(pitch, yaw, 0);

      const fwd = -stick.y + (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), side = stick.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), up = lift + (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
      if (!trip && (fwd || side || up)) {
        // ในโซนชะลอ: ช้าตามขนาดดาว / นอกโซน: เร็ว และมีความเร็วขั้นต่ำ จึงไปถึงแน่นอน
        const cruise = Math.max(Math.min(0.1, extent / 10), starDist / 10);
        let inside = Infinity, gap = Infinity, near = bodies[0];
        bodies.forEach((b) => {
          const g = pos.distanceTo(b.obj.position) - b.radius * ZONE;
          if (g <= 0) inside = Math.min(inside, b.radius * 0.5);
          if (g < gap) { gap = g; near = b; }
        });
        speed = inside < Infinity ? inside : 2 * Math.max(near.radius * 8, Math.min(cruise, gap * 1.2));
        tmp.set(side, 0, -fwd).applyQuaternion(camera.quaternion); tmp.y += up;
        if (tmp.lengthSq() > 1) tmp.normalize();
        const step = speed * dt; speed *= tmp.length(); tmp.multiplyScalar(step);
        // ถ้าก้าวนี้จะพุ่งเข้าโซนของดาว ให้หยุดที่ขอบโซน ไม่ทะลุเลยไป
        let part = 1;
        bodies.forEach((b) => {
          const o = b.obj.position, x = pos.x - o.x, y = pos.y - o.y, z = pos.z - o.z, Z = b.radius * ZONE;
          if (Math.hypot(x, y, z) <= Z) return;
          const A = tmp.lengthSq(), B = 2 * (x * tmp.x + y * tmp.y + z * tmp.z), C = x * x + y * y + z * z - (Z * 0.98) ** 2, D = B * B - 4 * A * C;
          if (A > 0 && D > 0) { const k = (-B - Math.sqrt(D)) / (2 * A); if (k >= 0 && k < part) part = k; }
        });
        pos.addScaledVector(tmp, part);
      }
      bodies.forEach((b) => { // กันบินทะลุดาว
        const d = pos.distanceTo(b.obj.position), min = b.radius * 1.15;
        if (d < min) pos.sub(b.obj.position).setLength(min).add(b.obj.position);
      });

      // เข้าใกล้ดาวดวงไหน กล้องจะเกาะไปกับดวงนั้น (ดาวบริวารมาก่อนดาวเคราะห์)
      if (!trip) {
        const closest = (list, range) => list.reduce((best, b) => { const k = pos.distanceTo(b.obj.position) / (b.radius * range); return k < best.k ? { k, b } : best; }, { k: 1, b: null }).b;
        follow = closest(bodies.filter((b) => b.parent), 60) || closest(bodies.filter((b) => b.a), 1500);
      }
      camera.position.copy(pos);
      nearest = Infinity; bodies.forEach((b) => (nearest = Math.min(nearest, pos.distanceTo(b.obj.position) - b.radius)));
      camera.near = Math.max(1e-7, nearest * 0.2); camera.far = 2e5; camera.updateProjectionMatrix(); camera.updateMatrixWorld();

      const star = bodies[0], t = now / 1000;
      star.plasma.uniforms.t.value = t;
      if (star.corona.material?.uniforms) star.corona.material.uniforms.t.value = t;
      star.halo.material.opacity = Math.max(0, Math.min(1, (pos.length() / star.radius - 4) / 30)); // ใกล้ดาวใช้โคโรนาแทน
      renderer.render(scene, camera);

      // ป้ายชื่อ: เรียงจากใกล้ไปไกล ถ้าทับกันหรือถูกดาวอื่นบัง ให้ซ่อนของดวงที่ไกลกว่า
      const shown = [];
      bodies.map((b) => ({ b, d: pos.distanceTo(b.obj.position) })).sort((m, n) => m.d - n.d).forEach(({ b, d }) => {
        tmp.copy(b.obj.position).project(camera);
        let show = (!b.parent || pos.distanceTo(b.parent.obj.position) < b.am * 6) && tmp.z > -1 && tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 1;
        const x = (tmp.x + 1) * innerWidth / 2 - 4, y = (1 - tmp.y) * innerHeight / 2 - 8;
        if (show) show = !bodies.some((o) => { // ดวง o บังอยู่หน้า b หรือไม่
          if (o === b) return false;
          const ax = b.obj.position.x - pos.x, ay = b.obj.position.y - pos.y, az = b.obj.position.z - pos.z;
          const ox = o.obj.position.x - pos.x, oy = o.obj.position.y - pos.y, oz = o.obj.position.z - pos.z;
          const k = (ax * ox + ay * oy + az * oz) / (d * d);
          return k > 0 && k < 1 && Math.hypot(ox - ax * k, oy - ay * k, oz - az * k) < o.radius;
        });
        if (show) {
          b.tag.style.display = "block";
          const w = b.tw || (b.tw = b.tag.offsetWidth), h = 18;
          show = !shown.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + h && y + h > r.y);
          if (show) shown.push({ x, y, w });
        }
        b.tag.style.display = show ? "block" : "none";
        if (show) b.tag.style.transform = `translate(${x}px,${y}px)`;
      });
      const c = speed * 499.005, fmt = (v) => (v >= 0.01 ? v.toFixed(3) : v.toExponential(1));
      const body = (follow || target), days = (v) => +v.toFixed(v < 10 ? 2 : 0);
      const lap = (v) => { const sec = v / rate; return sec < 3600 ? `${(sec / 60).toFixed(1)} ${L("นาที", "min")}` : `${(sec / 3600).toFixed(1)} ${L("ชั่วโมง", "h")}`; };
      const orbit = (body?.a && rate) || body?.parent ? `<br>${tr(body.name)}: ${L("คาบจริง", "real period")} ${days(body.parent ? body.days : body.period)} ${L("วัน", "days")} → ${L("ในแบบจำลอง", "in this view")} ${lap(body.parent ? Math.abs(body.lapSec) * rate : body.period)}` : "";
      const spin = body?.rot && rate ? `<br>${L("หมุนรอบตัวเอง", "Rotation")} ${days(body.rot)} ${L("วัน", "days")} → ${(body.rot / rate).toFixed(1)} ${L("วิ", "s")}` : "";
      const times = c >= 1 ? c.toFixed(0) : c.toFixed(2);
      info.innerHTML = `${L("ห่างจากดาวฤกษ์", "Distance from star")} ${fmt(pos.length())} AU<br>${L("ความเร็ว", "Speed")} ${fmt(speed)} ${L("AU/วิ", "AU/s")} (≈ ${times} ${L("เท่าแสง", "× light speed")})<br>${L("ลากจอเพื่อหันมุมมอง • แตะชื่อดาวเพื่อบินไป", "Drag to look • Tap a name to fly there")}${orbit}${spin}`;
    }

    function close() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey); removeEventListener("keyup", onKey); removeEventListener("resize", onSize);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      renderer.dispose(); renderer.forceContextLoss(); box.remove(); box = null;
    }

    load(systemsData[startId] ? startId : "sol"); raf = requestAnimationFrame(frame);
  }
  window.enterFreeFly = open;

  // ปุ่ม "บินอิสระ" อยู่ทางซ้ายของปุ่มทัวร์
  setInterval(() => {
    const tour = document.getElementById("btn-tour-float"); if (!tour) return;
    let b = document.getElementById("btn-free-float");
    if (!b) {
      b = document.createElement("button"); b.type = "button"; b.id = "btn-free-float"; b.className = tour.className;
      b.onclick = () => open(currentSystemId); document.body.appendChild(b);
    }
    const label = L("บินอิสระ", "Free flight");
    if (b.textContent !== label) b.textContent = label;
    const s = getComputedStyle(tour), r = tour.getBoundingClientRect();
    b.style.cssText = `position:fixed;z-index:${s.zIndex};bottom:${innerHeight - r.bottom}px;height:${r.height}px;right:${innerWidth - r.left + 10}px;padding:0 18px;background:${s.backgroundColor};color:#fff;border:${s.border};border-radius:${s.borderRadius};font-size:15px;font-weight:700`;
    b.style.visibility = s.visibility; b.hidden = tour.hidden;
  }, 300);
})();
