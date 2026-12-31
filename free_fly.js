// โหมดบินอิสระ: ฉาก 3 มิติแยก หน่วยในฉาก = AU ขนาดดาวและระยะตามสัดส่วนจริง
(() => {
  const RS = 0.00465047, RE = 4.2635e-5, TRIP = 10, LAP = 300, MIN_LAP = 150, MERCURY = 87.969; // ดาวพุธโคจร 1 รอบใน LAP วินาที, ไม่มีดาวเคราะห์ดวงใดเร็วกว่า MIN_LAP // รัศมีดวงอาทิตย์/โลก (AU), เวลาเดินทางอัตโนมัติ (วินาที)
  const num = (v) => parseFloat(String(v ?? "").replace(/,/g, "")) || 0;
  const en = () => typeof currentLang !== "undefined" && currentLang === "en";
  const L = (th, eng) => (en() ? eng : th);
  const tr = (s) => (window.TR ? window.TR(s) : s); // โหมดอังกฤษ: แปลชื่อที่เป็นภาษาไทย
  // ดาวบริวารหลักของระบบสุริยะ: [ไทย, อังกฤษ, รัศมี (กม.), ระยะจากดาวแม่ (กม.), คาบ (วัน; ลบ = โคจรสวนทาง), สี]
  const KM = 1 / 149597870.7;
  const MOONS = [
    [/Earth|โลก/, [["ดวงจันทร์", "Moon", 1737.4, 384400, 27.322, 0xb8b8b8]]],
    [/Mars|อังคาร/, [["โฟบอส", "Phobos", 11.3, 9376, 0.319, 0x8a7a6d], ["ดีมอส", "Deimos", 6.2, 23463, 1.263, 0x9a8b7c]]],
    [/Jupiter|พฤหัส/, [["ไอโอ", "Io", 1821.6, 421800, 1.769, 0xe6d36a], ["ยูโรปา", "Europa", 1560.8, 671100, 3.551, 0xd9d2c3], ["แกนีมีด", "Ganymede", 2631.2, 1070400, 7.155, 0x9d9488], ["คัลลิสโต", "Callisto", 2410.3, 1882700, 16.689, 0x6f665c]]],
    [/Saturn|เสาร์/, [["ไมมัส", "Mimas", 198.2, 185540, 0.942, 0xc9c9c9], ["เอนเซลาดัส", "Enceladus", 252.1, 238040, 1.370, 0xf4f7fa], ["เททิส", "Tethys", 531.1, 294670, 1.888, 0xdcdcdc], ["ไดโอนี", "Dione", 561.4, 377420, 2.737, 0xcfcfcf], ["เรีย", "Rhea", 763.8, 527070, 4.518, 0xbdbdbd], ["ไททัน", "Titan", 2574.7, 1221870, 15.945, 0xd8a54a], ["ไอแอพิตัส", "Iapetus", 734.5, 3560840, 79.32, 0x8d7f6e]]],
    [/Uranus|ยูเรนัส/, [["มิแรนดา", "Miranda", 235.8, 129900, 1.413, 0xb5b5b5], ["แอเรียล", "Ariel", 578.9, 190900, 2.520, 0xc4c4c4], ["อัมเบรียล", "Umbriel", 584.7, 266000, 4.144, 0x777777], ["ไททาเนีย", "Titania", 788.4, 436300, 8.706, 0xada49c], ["โอเบอรอน", "Oberon", 761.4, 583500, 13.463, 0x968a82]]],
    [/Neptune|เนปจูน/, [["ไทรทัน", "Triton", 1353.4, 354759, 5.877, 0xc8bcb4]]]
  ];
  // ความเอียงระนาบวงโคจร (องศา) จาก NASA/JPL: เทียบเส้นศูนย์สูตรของดาวแม่ ยกเว้นดวงจันทร์ของโลกที่เทียบสุริยวิถี • เกิน 90 = โคจรสวนทาง
  const INC = { Moon: 5.16, Phobos: 1.08, Deimos: 1.79, Io: 0.04, Europa: 0.47, Ganymede: 0.18, Callisto: 0.3, Mimas: 1.57, Enceladus: 0.01, Tethys: 1.09, Dione: 0.03, Rhea: 0.33, Titan: 0.31, Iapetus: 15.47, Miranda: 4.4, Ariel: 0.04, Umbriel: 0.13, Titania: 0.08, Oberon: 0.07, Triton: 157.3 };
  const SHAPE = { Phobos: [1.15, 0.81, 1.01], Deimos: [1.26, 0.82, 0.97] }; // รูปร่างไม่กลม (แกน x, y, z)
  const OBLATE = { Jupiter: 0.0649, Saturn: 0.0980, Uranus: 0.0229, Neptune: 0.0171 }; // ความแป้นที่ขั้ว
  // แผนที่พื้นผิวจากข้อมูลยานอวกาศ (ดูที่มาใน TEXTURE_CREDITS.txt) โหลดไม่ได้จะใช้ภาพที่สร้างด้วยโค้ดแทน
  const texCache = {};
  const photo = (file, onLoad) => {
    if (texCache[file]) return onLoad(texCache[file]);
    const done = (t) => { t.anisotropy = 8; texCache[file] = t; onLoad(t); };
    // หาในโฟลเดอร์ textures ก่อน ถ้าไม่มีจึงหาข้าง index.html
    const loader = new THREE.TextureLoader();
    loader.load("textures/" + file + "?v=4", done, undefined, () => loader.load(file + "?v=4", done, undefined, () => {}));
  };
  const usePhoto = (mat, file) => photo(file, (t) => { mat.map = t; mat.needsUpdate = true; });
  const rad = Math.PI / 180, AXIS_X = new THREE.Vector3(1, 0, 0), AXIS_Y = new THREE.Vector3(0, 1, 0);
  const FAST_SPIN = 30; // ดาวที่หมุนรอบตัวเองเร็วที่สุด ใช้ 30 วินาทีต่อรอบ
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
  let box = null, audio;
  function shutter() { // เสียงชัตเตอร์แบบเดียวกับหน้าเว็บหลัก
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    audio = audio || new AC(); audio.resume();
    const hzr = audio.sampleRate, buf = audio.createBuffer(1, hzr * 0.16, hzr), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const t = i / hzr, k = t < 0.09 ? t : t - 0.09; d[i] = (Math.random() * 2 - 1) * Math.exp(-k * 110) * 0.5; }
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1200;
    src.buffer = buf; src.connect(f).connect(audio.destination); src.start(audio.currentTime + 0.2);
  }

  // ไล่สีวงกลมแบบคำนวณทีละพิกเซล (canvas บน iPad ทำให้เกิดจุดสีเพี้ยนตรงส่วนจาง)
  window.hzGlowTexture = (color, stops) => {
    const n = 256, data = new Uint8Array(n * n * 4), base = new THREE.Color(color);
    const rgb = [base.r, base.g, base.b].map((v) => Math.round(v * 255));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.min(1, Math.hypot(x - 127.5, y - 127.5) / 127.5);
      let i = 1; while (i < stops.length - 1 && stops[i][0] < d) i++;
      const a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0] || 1)));
      const mix = (p, q) => p + (q - p) * k, ca = a[2] ? [255, 255, 255] : rgb, cb = b[2] ? [255, 255, 255] : rgb;
      data.set([mix(ca[0], cb[0]), mix(ca[1], cb[1]), mix(ca[2], cb[2]), mix(a[1], b[1]) * 255], (y * n + x) * 4);
    }
    const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    return tex;
  };

  function open(startId) {
    if (box) return;
    const div = (css, html, parent) => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html || ""; parent.appendChild(d); return d; };
    const btn = (html, parent, run, css = "") => {
      const b = document.createElement("button"); b.type = "button"; b.innerHTML = html; b.onclick = run;
      b.style.cssText = "background:#161b22;color:#e6edf3;border:1px solid #475569;border-radius:10px;padding:9px 14px;font-size:14px;font-weight:600;min-height:40px;" + css;
      parent.appendChild(b); return b;
    };
    box = div("position:fixed;inset:0;z-index:9999;background:#000;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden", "", document.body);
    box.id = "ff-root";
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const getFlySize = () => {
      const r = box.getBoundingClientRect(), v = window.visualViewport;
      return { w: Math.max(1, Math.floor(r.width || v?.width || innerWidth)), h: Math.max(1, Math.floor(r.height || v?.height || innerHeight)) };
    };
    const flySize = getFlySize();
    renderer.setSize(flySize.w, flySize.h, false);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    box.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(60, flySize.w / flySize.h, 1e-6, 1e5); camera.rotation.order = "YXZ";
    const labels = div("position:absolute;inset:0;pointer-events:none", "", box);
    const bar = div("position:absolute;top:max(10px,env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap", "", box);
    const info = div("position:absolute;bottom:14px;left:50%;transform:translateX(-50%);color:#c9d1d9;font-size:12px;text-align:center;white-space:nowrap;pointer-events:none;text-shadow:0 0 4px #000", "", box);
    const viewerToggleStyle = "background:rgba(22,27,34,.92);color:#fff;border:1px solid #64748b;border-radius:10px;padding:9px 12px;font-size:13px;font-weight:600;min-height:40px;display:flex;align-items:center;gap:7px";
    const orbitToggle = btn('<i class="fa-solid fa-circle-notch"></i> ' + L("เส้นวงโคจร: เปิด", "Orbits: On"), bar, () => { orbitsEnabled = !orbitsEnabled; updateViewerToggles(); }, viewerToggleStyle);
    const labelToggle = btn('<i class="fa-solid fa-tag"></i> ' + L("แท็กดาว: เปิด", "Labels: On"), bar, () => { labelsEnabled = !labelsEnabled; updateViewerToggles(); }, viewerToggleStyle);
    function updateViewerToggles() {
      orbitToggle.innerHTML = `<i class="fa-solid fa-circle-notch"></i> ${L("เส้นวงโคจร", "Orbits")}: ${orbitsEnabled ? L("เปิด", "On") : L("ปิด", "Off")}`;
      labelToggle.innerHTML = `<i class="fa-solid fa-tag"></i> ${L("แท็กดาว", "Labels")}: ${labelsEnabled ? L("เปิด", "On") : L("ปิด", "Off")}`;
      bodies.forEach((b) => { if (b.line) b.line.visible = orbitsEnabled; if (b.tag) b.tag.style.display = labelsEnabled ? "block" : "none"; });
    }

    if (innerWidth < 600) { info.style.bottom = "185px"; info.style.whiteSpace = "normal"; info.style.width = "94vw"; } // จอมือถือ: ไม่ให้ข้อความทับจอยสติ๊ก

    let scene, bodies = [], sys, target = null, trip = null, follow = null, simDays = 0, clock = 0, rate = 0, yaw = 0, pitch = 0, extent = 1, raf, last = performance.now();
    const vel = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), pos = new THREE.Vector3(), tmp = new THREE.Vector3(), prev = new THREE.Vector3(), stick = { x: 0, y: 0 }, keys = {};
    let lock = null, lockRange = 0, lift = 0, watch = false, hz = null, hzKind = "cons", spinRate = 0, sky = null, labelsEnabled = true, orbitsEnabled = true;

    // แสงรอบดาวฤกษ์ไล่เฉดต่อเนื่อง (คำนวณทีละพิกเซลและใส่นอยส์ละเอียด ไม่เห็นเป็นชั้น)
    const softGlow = (color, limb) => {
      const n = 512, c = document.createElement("canvas"); c.width = c.height = n;
      const g = c.getContext("2d"), img = g.createImageData(n, n), col = new THREE.Color(color);
      const rgb = [col.r, col.g, col.b];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const t = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
        const o = Math.max(0, t - limb) / (1 - limb), end = Math.max(0, 1 - o);
        const a = limb ? 0.9 * Math.exp(-o * 4.2) * end * end : (Math.exp(-t * 22) + 0.3 * Math.exp(-t * 6)) * Math.max(0, 1 - t);
        const white = limb ? 0.6 * Math.exp(-o * 7) : Math.exp(-t * 18);
        const dim = limb ? 1 - 0.35 * o : 1, i = (y * n + x) * 4;
        rgb.forEach((v, j) => { img.data[i + j] = 255 * (v * dim + (1 - v) * white); });
        img.data[i + 3] = Math.max(0, Math.min(255, 255 * a + (a > 0.003 ? Math.random() * 2 - 1 : 0)));
      }
      g.putImageData(img, 0, 0);
      return new THREE.CanvasTexture(c);
    };
    const glare = (color) => window.hzGlowTexture(color, [[0, 1, 1], [0.06, 0.8, 1], [0.14, 0.38], [0.4, 0.09], [1, 0]]);


    const limbGlow = (color) => window.hzGlowTexture(color, [[0, 0.85], [0.5, 0.85], [0.55, 0.5], [0.65, 0.2], [0.8, 0.06], [1, 0]]);
    // วงโคจร: คำนวณจุดเทียบกับดาวทุกเฟรม (ความละเอียดสูงใกล้ดาว) เส้นจึงนิ่งและผ่านกลางดาวพอดี
    const ORBIT_N = 4096;
    const drawOrbit = (b) => {
      const at = b.line.geometry.attributes.position;
      b.line.position.copy(pos);
    const nu = Math.atan2(pos.z / (Math.cos(b.inc || 0) || 1), pos.x) - b.w; // มุมของกล้องบนระนาบวงโคจร
      const near = 2 * Math.atan(Math.sqrt((1 - b.e) / (1 + b.e)) * Math.tan(nu / 2));
      for (let n = 0; n <= ORBIT_N; n++) {
        const u = (2 * n) / ORBIT_N - 1;
        orbitPoint(b, near + Math.PI * (0.4 * u + 0.6 * u * u * u), tmp).sub(pos);
        at.setXYZ(n, tmp.x, tmp.y, tmp.z);
      }
      at.needsUpdate = true;
    };
    const orbitPoint = (b, E, out) => {
      const x = b.a * (Math.cos(E) - b.e), z = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E);
      const r = Math.hypot(x, z), th = Math.atan2(z, x) + b.w, inc = b.inc || 0;
      return out.set(r * Math.cos(th), r * Math.sin(th - b.w) * Math.sin(inc), r * Math.sin(th) * Math.cos(inc));
    };
    const place = (b) => {
      if (b.parent) { // ดาวบริวาร: วงโคจรกลมรอบดาวแม่
        const th = b.phase + (2 * Math.PI * clock) / b.lapSec;
        b.obj.quaternion.copy(b.plane).multiply(tmpQ.setFromAxisAngle(AXIS_Y, th)); // หันด้านเดิมเข้าหาดาวแม่
        b.obj.position.set(b.am, 0, 0).applyQuaternion(b.obj.quaternion).add(b.parent.obj.position);
        b.obj.quaternion.multiply(tmpQ.setFromAxisAngle(AXIS_Y, Math.PI)); // ลองจิจูด 0° ของแผนที่หันเข้าหาดาวแม่
        return;
      }
      if (!b.a) return;
      const M = b.phase + (2 * Math.PI * simDays) / b.period; let E = M;
      for (let i = 0; i < 8; i++) E -= (E - b.e * Math.sin(E) - M) / (1 - b.e * Math.cos(E));
      b.E = E; orbitPoint(b, E, b.obj.position);
    };

    function addBody(name, radius, obj, extra) {
      const tag = div("position:absolute;pointer-events:auto;color:#e6edf3;font-size:12px;white-space:nowrap;line-height:16px;padding-left:15px;text-shadow:0 0 4px #000;cursor:pointer", "", labels);
      tag.textContent = tr(name);
      div("position:absolute;left:0;top:3.5px;width:9px;height:9px;box-sizing:border-box;border:1px solid #e6edf3;border-radius:50%", "", tag);
      const b = { name, radius, obj, tag, ...extra }; tag.onclick = () => go(b); scene.add(obj); bodies.push(b); return b;
    }

    function load(id) {
      scene?.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      scene = new THREE.Scene(); bodies = []; labels.innerHTML = ""; follow = trip = target = lock = null; watch = false; vel.set(0, 0, 0); hz = null;
      sys = systemsData[id];
      const color = sys.star.color || "#ffd27d", R = (num(sys.star.realRadiusSolar) || 1) * RS, M = num(sys.star.mass) || 1;
      const sol = id === "sol";
      const star = new THREE.Group();
      const plasma = createSolarSurfaceMaterial3D(color, sol);
      star.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 96), plasma.material));
      // ใกล้ดาว: โคโรนาและวงสนามแม่เหล็กแบบเดียวกับหน้าหลัก
      const corona = createSolarCoronaMesh3D(R, color, sol); star.add(corona);
      const loops = Array.from({ length: 16 }, (_, k) => {
        const mesh = new THREE.LineSegments(createSolarBundleGeometry(R, randomUnitVec3(), 0.2 + Math.random() * 0.45, 0.03 + Math.random() * Math.random() * 0.2, 14 + (Math.random() * 14 | 0)), createSolarBundleMaterial(color));
        mesh.renderOrder = 3; star.children[0].add(mesh);
        return { mesh, life: 7 + Math.random() * 9, offset: k / 16 };
      });
      // ไกล: แสงจ้ามีแฉก 6 แฉกแบบภาพจากกล้องเจมส์ เว็บบ์
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: window.hzStarGlare(color), transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, sizeAttenuation: false }));
      halo.scale.set(0.5, 0.5, 1); star.add(halo);
      // แสงฟุ้งกลมจาง ๆ รอบนอกแฉก และจุดสีดาวตอนอยู่ไกลมาก
      const flare = (stops) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: window.hzGlowTexture(color, stops), transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, sizeAttenuation: false, opacity: 0 })); star.add(s); return s; };
      const soft = flare([[0, 0.2], [0.15, 0.14], [0.35, 0.07], [0.65, 0.022], [1, 0]]);
      const point = flare([[0, 1, 1], [0.28, 1], [0.5, 0.45], [1, 0]]); point.renderOrder = 10; // อยู่เหนือจุดบอกตำแหน่งดาวเคราะห์
      // ไกล: ดวงแสงเนียนคลุมผิวดาว เข้าใกล้แล้วจึงค่อยจางให้เห็นพื้นผิว
      const veilGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: window.hzGlowTexture(color, [[0, 1, 1], [0.4, 1, 1], [0.5, 0.8], [0.7, 0.22], [1, 0]]), transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, sizeAttenuation: false }));
      veilGlow.renderOrder = 9; star.add(veilGlow);
      addBody(sol ? L("ดวงอาทิตย์", "Sun") : getDisplayStarName(sys), R, star, { plasma, corona, loops, halo, soft, point, veilGlow, spin: star.children[0], rot: sol ? 25.38 : 0 });
      scene.add(new THREE.PointLight(0xffffff, 1.02, 0, 0), new THREE.AmbientLight(0xffffff, 0.1));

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
        globe.userData.hzReal = true; // โหมดบินอิสระใช้แสงจริงเสมอ (กลางวัน-กลางคืนและไฟเมือง)
        window.HZNight?.(globe, p);
        if (sol && /\bearth\b|^โลก( |$)/i.test(String(p.name).trim())) { // ชั้นเมฆของโลก
          const cloud = new THREE.Mesh(new THREE.SphereGeometry(size * 1.006, 96, 96), new THREE.MeshStandardMaterial({ map: window.get3DEarthCloudTexture(), transparent: true, opacity: 0.88, depthWrite: false, roughness: 1 }));
          cloud.userData.hzReal = true; cloud.raycast = () => {};
          globe.add(cloud); window.HZNight?.(cloud, p, true);
        }
        const pname = sol ? Object.keys(OBLATE).find((k) => SPIN.find(([re]) => re.test(k))[0].test(`${p.name} ${p.nameEn || ""}`)) : null;
        if (pname) globe.scale.y = 1 - OBLATE[pname];
        const saturn = pname === "Saturn";
        if (saturn) usePhoto(globe.material, "tex_saturn.jpg");
        if (p.hasRing) {
          const inner = saturn ? 74510 / 60268 : 1.24, outer = saturn ? 140245 / 60268 : 2.28; // รัศมีวงแหวนเสาร์จริง
          const geo = new THREE.RingGeometry(size * inner, size * outer, 256), at = geo.attributes.position, uv = geo.attributes.uv;
          for (let n = 0; n < at.count; n++) uv.setXY(n, (Math.hypot(at.getX(n), at.getY(n)) / size - inner) / (outer - inner), 0.5);
          const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: get3DPlanetaryRingTexture(p), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
          if (saturn) photo("tex_saturn-rings.png", (t) => { ring.material.map = t; ring.material.color.set(0xf0dcb4); ring.material.needsUpdate = true; });
          window.HZRing?.(ring);
          ring.rotation.x = -Math.PI / 2; axis.add(ring);
        }
        const b = addBody(getDisplayPlanetName(p), size, group, { spin: globe, rot: spinData[1], a, e, w: p._omegaRad || 0, inc: p._incRad || 0, phase: i * 2.4, period: num(p.periodDays) || 365.25 * Math.sqrt(a ** 3 / M) });
        const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array((ORBIT_N + 1) * 3), 3));
        b.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.55 }));
        b.line.frustumCulled = false; b.line.visible = orbitsEnabled; scene.add(b.line);
        b.dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glare("#9ecbff"), transparent: true, depthWrite: false, sizeAttenuation: false }));
        b.dot.scale.set(0.03, 0.03, 1); b.dot.visible = false; group.add(b.dot);
        place(b); extent = Math.max(extent, a * (1 + e));
        const moons = sol && MOONS.find(([re]) => re.test(`${p.name} ${p.nameEn || ""}`));
        if (!moons) return;
        b.zone = Math.max(...moons[1].map((m) => m[3])) * KM * 1.2; // ขอบเขตระบบดาวบริวาร
        const [, list] = moons, first = Math.min(...list.map((m) => Math.abs(m[4])));
        list.forEach(([th, eng, r, dist, period, hex], n) => {
          const am = dist * KM, moon = new THREE.Mesh(new THREE.SphereGeometry(r * KM, 64, 64), new THREE.MeshStandardMaterial({ map: moonTexture(eng, hex), roughness: 1 }));
          if (SHAPE[eng]) moon.scale.set(...SHAPE[eng]);
          usePhoto(moon.material, `tex_${eng.toLowerCase()}.jpg`);
          if (eng === "Phobos" || eng === "Deimos") moon.material.color.setScalar(2.6); // ผิวจริงมืดมาก จึงเพิ่มความสว่างให้มองเห็น
          // ระนาบวงโคจร = ระนาบศูนย์สูตรดาวแม่ (ดวงจันทร์ใช้สุริยวิถี) แล้วเอียงตามค่าจริง
          const plane = new THREE.Quaternion();
          if (eng !== "Moon") plane.copy(axis.quaternion);
          plane.multiply(tmpQ.setFromAxisAngle(AXIS_Y, n * 1.3)).multiply(tmpQ.setFromAxisAngle(AXIS_X, INC[eng] * rad));
          // ดวงในสุดของแต่ละดาวแม่ใช้ 3 นาทีต่อรอบ ดวงอื่นเทียบตามคาบจริง
          place(addBody(L(th, eng), r * KM, moon, { parent: b, am, plane, phase: n * 2.1, days: Math.abs(period), lapSec: (LAP * period) / first }));
          const ring = []; for (let k = 0; k <= 512; k++) ring.push(new THREE.Vector3(am * Math.cos((k / 512) * Math.PI * 2), 0, -am * Math.sin((k / 512) * Math.PI * 2)));
          const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring), new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.4 }));
          line.quaternion.copy(plane); group.add(line);
        });
      });
      extent = extent || R * 40;
      // ทุกดวงใช้ตัวคูณเวลาเดียวกัน จึงคงสัดส่วนคาบจริง (บัญญัติไตรยางศ์)
      const periods = bodies.filter((b) => b.a).map((b) => b.period);
      // เทียบบัญญัติไตรยางศ์กับดาวพุธ ; ระบบที่วงในเร็วมากจะชะลอทั้งระบบเท่ากัน สัดส่วนจึงยังถูกต้อง
      rate = periods.length ? Math.min(MERCURY / LAP, Math.min(...periods) / MIN_LAP) : 0; // วันจำลองต่อ 1 วินาที

      const spins = bodies.filter((b) => b.a && b.rot).map((b) => b.rot);
      spinRate = spins.length ? Math.min(...spins) / FAST_SPIN : 0;
      drawHZ();

      const stars = new Float32Array(9000);
      for (let n = 0; n < 9000; n += 3) { tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).setLength(5e4); stars.set([tmp.x, tmp.y, tmp.z], n); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(stars, 3));
      scene.add(sky = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x9ca3af, size: 1.2, sizeAttenuation: false, depthTest: false, depthWrite: false })));
      sky.renderOrder = -1;
      sky.renderOrder = -1;

      pos.set(0, extent * 0.6, extent * 1.6); yaw = 0; pitch = -Math.atan2(0.6, 1.6);
    }

    // เดินทางอัตโนมัติ: ถึงเป้าหมายใน 10 วินาทีไม่ว่าใกล้หรือไกล
    function go(b) {
      const d0 = pos.distanceTo(b.obj.position), end = b.radius * (b.a || b.parent ? 2.8 : 5);
      target = b; follow = lock = null; watch = false;
      trip = { t: 0, d0: Math.max(d0, end), end, dir: pos.clone().sub(b.obj.position).normalize() };
    }
    const halt = () => { if (trip) { follow = lock = target; lockRange = Math.max(pos.distanceTo(target.obj.position) * 3, target.radius * 60); vel.set(0, 0, 0); trip = null; } };
  const stop = halt;
    const move = () => { halt(); watch = false; };

    const icon = (name, color = "#fff") => `<i class="fa-solid fa-${name}" style="color:${color};margin-right:7px"></i>`;
    btn(icon("xmark") + L("ออก", "Exit"), bar, leave);
    let hzOn = false, hzRange = "";
    function drawHZ() {
      if (hz) { scene.remove(hz); hz.geometry.dispose(); hz.material.dispose(); hz = null; }
      hzRange = "";
      if (!hzOn || !window.HZA) return;
      const { min, max, extrapolated } = window.HZA.boundsFor(sys, hzKind);
      hz = new THREE.Mesh(new THREE.RingGeometry(min, max, 720, 1), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
      hz.rotation.x = -Math.PI / 2; scene.add(hz);
      hzRange = `${L("เขตเอื้อชีวิต", "Habitable zone")} ${min.toFixed(3)}–${max.toFixed(3)} AU${extrapolated ? L(" (อุณหภูมิดาวอยู่นอกช่วงของสูตร กด ! ในเมนู HZ)", " (outside the model's range, see ! in the HZ menu)") : ""}`;
    }
    // เมนู HZ แบบเดียวกับหน้าเว็บหลัก: ปุ่มเปิด/ปิด + ▼ เลือกทฤษฎี
    const group = div("display:flex;gap:4px;padding:3px;border:1px solid #475569;border-radius:12px;background:#0d1117", "", bar);
    const hzBtn = btn("", group, () => { hzOn = !hzOn; syncHZ(); }, "min-height:34px;padding:5px 12px;border:0;");
    const pickBtn = btn("▼", group, () => { menu.hidden = !menu.hidden; paintItems(); const r = group.getBoundingClientRect(); menu.style.top = `${r.bottom + 8}px`; menu.style.left = `${Math.max(8, Math.min(r.left, innerWidth - 328))}px`; }, "min-height:34px;padding:5px 11px;");
    pickBtn.setAttribute("aria-label", L("เลือกทฤษฎี HZ", "Choose HZ model"));
    const menu = div("position:fixed;z-index:5;padding:10px;border-radius:14px;background:#161b22;border:1px solid #30363d;width:min(320px,calc(100vw - 16px));box-sizing:border-box;box-shadow:0 10px 30px #000a", "", box);
    menu.hidden = true;
    const names = window.HZA?.THEORY || {};
    const items = Object.keys(names).map((k) => [k, btn("", menu, () => { hzKind = k; hzOn = true; menu.hidden = true; syncHZ(); }, "display:block;width:100%;text-align:left;margin:4px 0;padding:10px 12px;font-weight:500;font-size:13px;background:#1d232c;border-color:#30363d;")]);
    // ปุ่ม ! ข้างชื่อทฤษฎีที่ดาวฤกษ์ดวงนี้อยู่นอกช่วง
    items.forEach(([, el]) => { const row = div("display:flex;align-items:center;gap:6px", "", menu); row.appendChild(el); el.style.flex = "1"; });
    function paintItems() {
      items.forEach(([k, el]) => {
        el.textContent = (k === hzKind ? "✓ " : "") + names[k];
        el.parentNode.querySelector("[data-note]")?.remove();
        const n = sys && window.HZA.noteButton(sys, k);
        if (n) el.parentNode.appendChild(n);
      });
    }
    function syncHZ() {
      hzBtn.innerHTML = `${icon("leaf", hzOn ? "#34d399" : "#fff")}HZ: ${hzOn ? "ON" : "OFF"}`;
      hzBtn.style.background = hzOn ? "#064e3b" : "#161b22";
      paintItems();
      drawHZ();
    }
    hzBtn.innerHTML = `${icon("leaf")}HZ: OFF`;
    paintItems();
    // ดูการโคจร: กล้องลอยนิ่งเหนือดาวฤกษ์ ดาวเคราะห์จึงเป็นฝ่ายเคลื่อนที่
    const watchButton = btn(icon("satellite") + L("ดูการโคจร", "Watch orbit"), bar, () => {
      const near = bodies.filter((b) => b.a).sort((m, n) => pos.distanceTo(m.obj.position) - pos.distanceTo(n.obj.position))[0];
      const pl = target?.a ? target : target?.parent || follow?.parent || (follow?.a ? follow : near);
      if (!pl) return;
      const half = Math.tan(Math.PI / 6) * Math.min(1, innerWidth / innerHeight), d = (Math.max(...bodies.filter((b) => b.a).map((b) => b.a * (1 + (b.e || 0)))) * 1.15) / half;
      watch = true; trip = follow = lock = null; target = pl;
      pos.set(0, d * 0.87, d * 0.5); yaw = 0; pitch = -Math.atan2(0.87, 0.5);
    });
    bar.insertBefore(orbitToggle, watchButton);
    bar.insertBefore(labelToggle, watchButton);
    const camIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" style="display:inline-block;vertical-align:-4px;margin-right:7px"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
    let shooting = false;
    let bg = typeof hzBg !== "undefined" && hzBg === "real" ? "real" : typeof hzBg !== "undefined" && !hzBg ? "black" : "stars", realSky = null;
    const BG = () => ({ real: L("ทางช้างเผือก", "Milky Way"), stars: L("ดาวประปราย", "Sparse stars"), black: L("สีดำ", "Black") });
    const bgWrap = div("position:relative;margin-left:auto", "", bar);
    const bgButton = btn("", bgWrap, () => (bgMenu.hidden = !bgMenu.hidden));
    const bgMenu = div("position:absolute;right:0;top:46px;min-width:180px;background:#0d1117;border:1px solid #30363d;border-radius:10px;padding:6px", "", bgWrap);
    bgMenu.hidden = true;
    const bgItems = Object.keys(BG()).map((key) => [key, btn("", bgMenu, () => { bg = key; bgMenu.hidden = true; applyBg(); }, "display:block;width:100%;margin:3px 0;")]);
    function applyBg() {
      if (bg === "real" && !realSky && window.buildRealSky && scene) {
        realSky = window.buildRealSky(); realSky.scale.setScalar(4e4);
        realSky.traverse((o) => { o.frustumCulled = false; o.renderOrder = -2; if (o.material) { o.material.depthTest = false; o.material.depthWrite = false; } });
        scene.add(realSky);
        scene.onBeforeRender = (r, sc, cam) => { realSky.position.copy(cam.position); realSky.updateMatrixWorld(true); };
      }
      if (realSky) realSky.visible = bg === "real";
      if (sky) sky.visible = bg === "stars";
      bgButton.innerHTML = icon("image") + L("พื้นหลัง", "Background");
      bgItems.forEach(([key, el]) => (el.textContent = (key === bg ? "✓ " : "") + BG()[key]));
    }
    bgButton.innerHTML = icon("image") + L("พื้นหลัง", "Background");
    setTimeout(applyBg, 0);
    btn(camIcon + L("ถ่ายรูป", "Photo"), bar, () => {
      if (shooting) return; shooting = true; menu.hidden = true;
      shutter();
      if (!document.getElementById("hz-shot-css")) { const st = document.createElement("style"); st.id = "hz-shot-css"; st.textContent = ".hz-shot-anim>*:not(canvas):not(.hz-veil){transition:opacity .35s ease!important}.hz-shot-hide>*:not(canvas):not(.hz-veil){opacity:0!important;pointer-events:none!important}"; document.head.appendChild(st); }
      const stage = box; stage.classList.add("hz-shot-anim", "hz-shot-hide"); // ยูไอค่อย ๆ จางหาย
      setTimeout(() => stage.classList.remove("hz-shot-hide"), 1400); // ค่อย ๆ กลับมา
      setTimeout(() => { stage.classList.remove("hz-shot-anim"); shooting = false; }, 1800);
      const veil = div("position:fixed;inset:0;z-index:2147483647;background:#000;opacity:0;pointer-events:none", "", box);
      veil.className = "hz-veil";
      setTimeout(() => { veil.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 1000, easing: "ease-out" }); setTimeout(() => veil.remove(), 1000); }, 350); // เฟดดำ
      setTimeout(() => { // จอมืดสนิท: เก็บภาพ
        if (!box) return;
        renderer.render(scene, camera);
        const url = renderer.domElement.toDataURL("image/png"), bytes = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
        const file = new File([bytes], `hz-${Date.now()}.png`, { type: "image/png" });
        const save = () => { const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); };
        setTimeout(() => { // รอให้เอฟเฟกต์จบก่อนเปิดหน้าบันทึก/แชร์
          if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file] }).catch((e) => { if (e.name !== "AbortError") save(); });
          else save();
        }, 600);
      }, 600);
    });

    // จอยสติ๊ก (ซ้ายล่าง) และปุ่มขึ้น/ลง (ขวาล่าง)
    const pad = div("position:absolute;left:24px;bottom:max(40px,env(safe-area-inset-bottom));width:130px;height:130px;border-radius:50%;background:#ffffff14;border:1px solid #ffffff40;touch-action:none", "", box);
    const knob = div("position:absolute;left:38px;top:38px;width:54px;height:54px;border-radius:50%;background:#ffffff66;pointer-events:none", "", pad);
    const moveStick = (e) => {
      const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - 65) / 50, y = (e.clientY - r.top - 65) / 50;
      const len = Math.max(1, Math.hypot(x, y)); stick.x = x / len; stick.y = y / len;
      knob.style.transform = `translate(${stick.x * 38}px,${stick.y * 38}px)`; move();
    };
    const freeStick = () => { stick.x = stick.y = 0; knob.style.transform = ""; };
    pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); moveStick(e); };
    pad.onpointermove = (e) => { if (pad.hasPointerCapture(e.pointerId)) moveStick(e); };
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = freeStick;
    [["▲", 1, 112], ["▼", -1, 48]].forEach(([text, v, bottom]) => {
      const b = btn(text, box, null, `position:absolute;right:24px;bottom:${bottom}px;width:58px;height:54px;touch-action:none;`);
      b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); lift = v; move(); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => (lift = 0);
    });

    // ลากบนจอเพื่อหันกล้อง
    const cv = renderer.domElement; let drag = null;
    cv.onpointerdown = (e) => { menu.hidden = true; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      yaw -= (e.clientX - drag.x) * 0.004; pitch = Math.max(-1.55, Math.min(1.55, pitch - (e.clientY - drag.y) * 0.004));
      drag.x = e.clientX; drag.y = e.clientY;
      if (trip) trip.free = true; else stop();
    };
    cv.onpointerup = cv.onpointercancel = () => (drag = null);
    const onKey = (e) => { keys[e.code] = e.type === "keydown"; if (e.code === "Escape") leave(); else if (/^(Key[WASDQE])$/.test(e.code)) move(); };
    const onSize = () => {
      if (!box?.isConnected || document.hidden) return;
      const size = getFlySize();
      camera.aspect = size.w / size.h;
      camera.updateProjectionMatrix();
      renderer.setSize(size.w, size.h, false);
    };
    addEventListener("keydown", onKey); addEventListener("keyup", onKey);
    addEventListener("resize", onSize, { passive: true });
    addEventListener("pageshow", onSize);
    document.addEventListener("visibilitychange", onSize);
    window.visualViewport?.addEventListener("resize", onSize, { passive: true });

    // ความเร็วบินตามระยะ: ใกล้ผิว (ไม่เกิน 4 รัศมี) = 1 รัศมีต่อวินาที • ในระบบดาวบริวารช้าลง 2 เท่า • เขตรอบนอกช้าลง 1.5 เท่า • อวกาศไกลคงเดิม
    function flySpeed(starDist) {
      let gap = Infinity, cap = Infinity, floor = 0, slow = 1, boost = 1;
    const ramp = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
      const mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
      bodies.forEach((b) => {
        const d = pos.distanceTo(b.obj.position), c = b.radius * (1 + 0.8 * Math.max(0, d / b.radius - 4));
        gap = Math.min(gap, Math.max(0, d - b.radius));
        if (c < cap) { cap = c; floor = b.radius; }
        if (b.parent) return;
      const n = d / b.radius;
      boost = Math.max(boost, 1 + 0.5 * ramp(4, 7, n) * (1 - ramp(60, 90, n)));
        const k = d / (b.zone || b.radius * 200);
        slow = Math.min(slow, k < 1 ? mix(0.5, 2 / 3, (k - 0.4) / 0.6) : mix(2 / 3, 1, (k - 2) / 6));
      });
      const cruise = Math.max(Math.min(0.1, extent / 10), starDist / 10);
      return boost * Math.max(floor, Math.min(cap, 2 * Math.min(cruise, gap * 1.2) * slow));
    }

    // กล้องเคลื่อนตามดาวแบบค่อยเป็นค่อยไป: ใกล้ = ตามเต็มที่, ไกลออกไป = ค่อย ๆ ปล่อย จึงไม่เห็นดาวพุ่งหนี
    const weight = (d, near, far) => { const u = Math.max(0, Math.min(1, (far - d) / (far - near))); return u * u * (3 - 2 * u); };
    const blend = (list, before, zone) => {
      const move = new THREE.Vector3(); let sum = 0, top = 0, best = null;
      list.forEach((b) => {
        const i = bodies.indexOf(b), w = weight(pos.distanceTo(before[i]), ...zone(b));
        if (!w) return;
        const delta = b.obj.position.clone().sub(before[i]);
        if (b.parent) { const j = bodies.indexOf(b.parent); delta.sub(b.parent.obj.position.clone().sub(before[j])); }
        move.addScaledVector(delta, w * w); sum += w * w;
        if (w > top) { top = w; best = b; }
      });
      if (sum) move.multiplyScalar(top / sum);
      return { move, top, best };
    };
    function carry(before) {
      const planet = blend(bodies.filter((b) => b.a), before, (b) => [Math.max(b.radius * 60, b.a * 0.1), Math.max(b.radius * 200, b.a * 0.35)]);
      const moon = blend(bodies.filter((b) => b.parent), before, (b) => [Math.max(b.radius * 60, b.am * 0.15), Math.max(b.radius * 200, b.am * 0.5)]);
      pos.add(planet.move).add(moon.move);
      follow = moon.top > 0.5 ? moon.best : planet.top > 0.5 ? planet.best : null;
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const before = bodies.map((b) => b.obj.position.clone());
      simDays += dt * rate; clock += dt; bodies.forEach(place);
      if (!trip && !watch) carry(before);
      bodies.forEach((b) => { if (b.rot) b.spin.rotation.y = (2 * Math.PI * clock * spinRate) / b.rot; });

      let nearest = Infinity, starDist = pos.length(), speed = 0;
      bodies.forEach((b) => (nearest = Math.min(nearest, pos.distanceTo(b.obj.position) - b.radius)));

      if (trip) {
        trip.t = Math.min(1, trip.t + dt / TRIP);
        const s = trip.t ** 3 * (trip.t * (trip.t * 6 - 15) + 10);
        // ย่อระยะที่เหลือแบบลอการิทึม จึงเห็นเป้าหมายค่อยๆ ใหญ่ขึ้นทั้งใกล้และไกล
        const d = Math.exp(Math.log(trip.d0) * (1 - s) + Math.log(trip.end) * s);
        tmp.copy(pos); const dir = trip.dir.clone();
        if (target.a || target.parent) { // หันเส้นทางไปจบฝั่งกลางวัน จะได้เห็นพื้นผิว
          const day = target.obj.position.clone().negate().normalize().applyAxisAngle(AXIS_Y, 0.6);
          dir.applyQuaternion(new THREE.Quaternion().slerp(tmpQ.setFromUnitVectors(trip.dir, day), s));
        }
        pos.copy(dir).multiplyScalar(d).add(target.obj.position);
        speed = tmp.distanceTo(pos) / dt;
        const look = tmp.copy(target.obj.position).sub(pos).normalize();
        const keepYaw = yaw, keepPitch = pitch;
        const wantYaw = Math.atan2(-look.x, -look.z), turn = Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw)), k = Math.min(1, dt * 4);
        yaw += turn * k; pitch += (Math.asin(look.y) - pitch) * k;
        if (trip.free) { yaw = keepYaw; pitch = keepPitch; } // ผู้ใช้หันมองเอง กล้องยังบินต่อจนถึง
        if (trip.t === 1) { follow = target; trip = null; }
      }
      camera.rotation.set(pitch, yaw, 0);

      const fwd = -stick.y + (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), side = stick.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), up = lift + (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
      const input = !trip && (fwd || side || up);
      if (trip || watch) vel.set(0, 0, 0);
      else if (input || vel.lengthSq() > 0) {
        let want = 0;
        tmp.set(0, 0, 0);
        if (input) {
          want = flySpeed(starDist);
          tmp.set(side, 0, -fwd).applyQuaternion(camera.quaternion); tmp.y += up;
          const len = Math.min(1, tmp.length());
          tmp.setLength(want * len * Math.sqrt(len)); // ดันจอยเบา ๆ = ขยับละเอียด
        }
        vel.lerp(tmp, 1 - Math.exp(-dt * 7)); // เร่งและหยุดอย่างนุ่มนวล
        if (!input && vel.length() < flySpeed(starDist) * 0.02) vel.set(0, 0, 0);
        pos.addScaledVector(vel, dt);
        speed = vel.length();
      }
      bodies.forEach((b) => { // กันบินทะลุดาว
        const d = pos.distanceTo(b.obj.position), min = b.radius * 1.15;
        if (d < min) pos.sub(b.obj.position).setLength(min).add(b.obj.position);
      });

      // เข้าใกล้ดาวดวงไหน กล้องจะเกาะไปกับดวงนั้น (ดาวบริวารมาก่อนดาวเคราะห์)
      camera.position.copy(pos);
      sky.position.copy(pos);
      const pxPer = innerHeight / 2 / Math.tan(Math.PI / 6); // พิกเซลต่อแทนเจนต์ของมุมมอง
      bodies.forEach((b) => { if (!b.a) return; drawOrbit(b); b.dot.visible = (b.radius / pos.distanceTo(b.obj.position)) * pxPer < 2; });
      nearest = Infinity; bodies.forEach((b) => (nearest = Math.min(nearest, pos.distanceTo(b.obj.position) - b.radius)));
      camera.near = Math.max(1e-7, nearest * 0.2); camera.far = 2e5; camera.updateProjectionMatrix(); camera.updateMatrixWorld();

      const star = bodies[0], t = now / 1000;
      star.plasma.uniforms.t.value = t;
      const far = pos.length() / star.radius;
      // ใกล้: แฉกขนาดเกือบคงที่บนจอ / ไกลเกินระยะ r0: หดตามระยะ ไม่ให้บังดาวเคราะห์ จนเหลือเป็นจุดสีดาว
      if (!star.r0) { const orbits = bodies.filter((b) => b.a && !b.parent).map((b) => b.a); star.r0 = Math.max(60, Math.min(600, orbits.length ? (7 * Math.min(...orbits)) / star.radius : 400)); }
      const size = Math.min(0.5, 1.05 * Math.pow(Math.max(far, 1), -0.12), 1.05 * Math.pow(star.r0, -0.12)) * Math.pow(Math.min(1, star.r0 / far), 0.65);
      const near = Math.max(0, Math.min(1, (far - 8) / 45)); // ยิ่งเข้าใกล้ แฉกยิ่งจาง เห็นพื้นผิวแทน
      star.halo.scale.setScalar(size); star.halo.material.opacity = near;
      star.soft.scale.setScalar(size * 1.6); star.soft.material.opacity = near;
      star.point.scale.setScalar(Math.max(0.022, size * 0.06)); star.point.material.opacity = near * Math.max(0, Math.min(1, (0.2 - size) / 0.14));
      star.corona.material.uniforms.t.value = t;
      star.loops.forEach((l) => { const k = (t / l.life + l.offset) % 1; l.mesh.material.uniforms.o.value = Math.max(0, Math.min(1, k * 4, (1 - k) * 3)); l.mesh.material.uniforms.t.value = t; });
      const sun = bodies[0].obj.position, sx = sun.x - pos.x, sy = sun.y - pos.y, sz = sun.z - pos.z, far2 = sx * sx + sy * sy + sz * sz;
    const eclipsed = bodies.some((o, i) => { // มีดาวเคราะห์หรือบริวารขวางแนวสายตาไปดาวฤกษ์
      if (!i) return false;
      const ox = o.obj.position.x - pos.x, oy = o.obj.position.y - pos.y, oz = o.obj.position.z - pos.z;
      const k = (sx * ox + sy * oy + sz * oz) / far2;
      return k > 0 && k < 1 && Math.hypot(ox - sx * k, oy - sy * k, oz - sz * k) < o.radius;
    });
    if (eclipsed) star.halo.material.opacity = star.soft.material.opacity = star.point.material.opacity = 0;
    { // รัศมีดาวบนจอ: ต่ำกว่า 6 พิกเซล = แสงล้วน, เกิน 60 พิกเซล = เห็นพื้นผิวเต็มที่
      const d = Math.max(pos.length(), star.radius * 1.15), starPx = (star.radius / d) * pxPer;
      const u = Math.max(0, Math.min(1, (60 - starPx) / 54)), cover = u * u * (3 - 2 * u);
      star.veilGlow.position.copy(pos).setLength(star.radius * 1.05); // อยู่หน้าผิวดาวเสมอ ดาวเคราะห์ที่ผ่านหน้ายังบังได้
      star.veilGlow.scale.setScalar(Math.max(0.035, (5 * star.radius) / d));
      star.veilGlow.material.opacity = cover;
      star.spin.visible = star.corona.visible = cover < 0.98; // ไกลมากไม่ต้องวาดผิว จึงไม่กะพริบ
    }
    renderer.render(scene, camera);
      // ป้ายชื่อ: ดวงอาทิตย์เป็นป้ายหลักเสมอ ส่วนดาวเคราะห์ทุกดวงแสดงได้
      // ซ่อนเฉพาะป้ายที่ถูกผิววัตถุด้านหน้าบังจริง หรือทับกับป้ายที่มีลำดับสูงกว่า
      const shown = [];
      const ray = new THREE.Raycaster(), ball = new THREE.Sphere(), hit = new THREE.Vector3();
      const screenSamples = [[0.5, 0.5], [0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]];
      const projected = bodies.map((b) => {
        const d = pos.distanceTo(b.obj.position);
        const v = b.obj.position.clone().project(camera);
        const cx = (v.x + 1) * innerWidth / 2, cy = (1 - v.y) * innerHeight / 2;
        const rpx = (b.radius / Math.sqrt(Math.max(d * d - b.radius * b.radius, 1e-20))) * pxPer;
        return { b, d, v, cx, cy, rpx };
      });
      projected.sort((m, n) => (n.b === bodies[0]) - (m.b === bodies[0]) || m.d - n.d);

      const labelOccluded = (b, x, y, w, h, depth) => {
        // ยิงรังสีผ่านจุดกึ่งกลางและมุมทั้งสี่ของป้าย นับเฉพาะ "ตัวดาว" ดวงอื่นที่อยู่ข้างหน้า
        // (ไม่นับแสงฟุ้ง โคโรนา วงสนามแม่เหล็ก และเส้นวงโคจร)
        for (const [fx, fy] of screenSamples) {
          const ndc = new THREE.Vector2(((x + w * fx) / innerWidth) * 2 - 1, 1 - ((y + h * fy) / innerHeight) * 2);
          ray.setFromCamera(ndc, camera);
          if (bodies.some((o) => o !== b && ray.ray.intersectSphere(ball.set(o.obj.position, o.radius), hit) && camera.position.distanceTo(hit) < depth * (1 - 1e-5))) return true;
        }
        return false;
      };

      projected.forEach(({ b, d, v, cx, cy, rpx }) => {
        if (!labelsEnabled) { b.tag.style.display = "none"; return; }
        let show = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
        // ดวงจันทร์แสดงชื่อเมื่ออยู่ในระยะที่มองเห็นใกล้ดาวแม่เท่านั้น
        if (b.parent && pos.distanceTo(b.parent.obj.position) >= b.am * 6) show = false;
        let x = cx - 4.5, y = cy - 8;
        const big = rpx > 8 && v.z > -1 && v.z < 1 && cx + rpx > 0 && cx - rpx < innerWidth && cy - rpx < innerHeight && cy + rpx > 0;
        if (big) { x = Math.max(8, Math.min(innerWidth - b.tag.offsetWidth - 8, cx - b.tag.offsetWidth / 2)); y = Math.min(innerHeight - info.offsetHeight - 40, cy + rpx + 8); }
        b.tag.style.display = "block";
        const w = b.tag.offsetWidth || 60, h = Math.max(18, b.tag.offsetHeight || 18);
        const depthPoint = new THREE.Vector3(v.x, v.y, v.z).unproject(camera);
        const labelDepth = camera.position.distanceTo(depthPoint);

        // วัตถุอื่นที่อยู่หน้ากล้องต้องบังป้ายจริง จึงค่อยซ่อนป้ายทั้งอัน
        if (show && b !== bodies[0] && !big && labelOccluded(b, x, y, w, h, labelDepth)) show = false;

        // ป้ายที่วางใต้ดาวดวงใหญ่ (ระยะใกล้) ต้องไม่ถูกซ่อนเพราะกรอบป้ายอื่นทับกัน
        // ป้ายของดาวเองไม่ถูกตรวจเป็นสิ่งบัง และให้คงแสดงเมื่อเข้าใกล้ดาว
        const overlapsOtherLabel = shown.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
        if (show && !big && overlapsOtherLabel) show = false;
        if (show) shown.push({ x, y, w, h });
        b.tag.style.display = show ? "block" : "none";
        if (show) b.tag.style.transform = `translate(${x}px,${y}px)`;
      });
      const c = speed * 499.005, fmt = (v) => (v >= 0.01 ? v.toFixed(3) : v.toExponential(1));
      const body = (follow || target), days = (v) => +v.toFixed(v < 10 ? 2 : 0);
      const lap = (v) => { const sec = v / rate; return sec < 3600 ? `${(sec / 60).toFixed(1)} ${L("นาที", "min")}` : `${(sec / 3600).toFixed(1)} ${L("ชั่วโมง", "h")}`; };
      const orbit = (body?.a && rate) || body?.parent ? `<br>${tr(body.name)}: ${L("คาบจริง", "real period")} ${days(body.parent ? body.days : body.period)} ${L("วัน", "days")} → ${L("ในแบบจำลอง", "in this view")} ${lap(body.parent ? Math.abs(body.lapSec) * rate : body.period)}` : "";
      const spin = body?.rot && spinRate ? `<br>${L("หมุนรอบตัวเอง", "Rotation")} ${days(body.rot)} ${L("วัน", "days")} → ${(body.rot / spinRate).toFixed(0)} ${L("วิ", "s")}` : "";
      const times = c >= 1 ? c.toFixed(0) : c.toFixed(2);
      const credit = bg === "real" && window.hzSkyPhoto ? `<br>${L("ภาพพื้นหลัง", "Sky image")}: ${window.hzSkyCredit}` : "";
      info.innerHTML = `${L("ห่างจากดาวฤกษ์", "Distance from star")} ${fmt(pos.length())} AU<br>${L("ความเร็ว", "Speed")} ${fmt(speed)} ${L("AU/วิ", "AU/s")} (≈ ${times} ${L("เท่าแสง", "× light speed")})<br>${L("ลากจอเพื่อหันมุมมอง • แตะชื่อดาวเพื่อบินไป", "Drag to look • Tap a name to fly there")}${orbit}${spin}${hzRange ? "<br>" + hzRange : ""}${credit}`;
    }

    function leave() {
      if (document.getElementById("ff-veil")) return;
      const veil = document.createElement("div"); veil.id = "ff-veil";
      veil.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000"; document.body.appendChild(veil);
      veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "forwards" });
      setTimeout(() => {
        try { close(); } finally { veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" }); setTimeout(() => veil.remove(), 260); }
      }, 250);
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
      b.onclick = () => {
        const veil = document.createElement("div");
        veil.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000";
        document.body.appendChild(veil); // ดักการแตะซ้ำระหว่างเฟด
        veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "forwards" });
        setTimeout(() => {
          try { open(currentSystemId); } finally {
            requestAnimationFrame(() => { veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" }); setTimeout(() => veil.remove(), 250); });
          }
        }, 250);
      }; document.body.appendChild(b);
    }
    const label = '<i class="fa-solid fa-eye" style="margin-right:7px"></i>' + L("โหมดผู้ชม", "Viewer mode");
    if (b.dataset.label !== label) { b.dataset.label = label; b.innerHTML = label; }
    const s = getComputedStyle(tour), r = tour.getBoundingClientRect();
    b.style.cssText = `position:fixed;z-index:${s.zIndex};bottom:${innerHeight - r.bottom}px;height:${r.height}px;right:${innerWidth - r.left + 10}px;padding:0 18px;background:${s.backgroundColor};color:#fff;border:${s.border};border-radius:${s.borderRadius};font-size:15px;font-weight:700`;
    b.style.visibility = s.visibility; b.hidden = tour.hidden;
  }, 300);
})();
