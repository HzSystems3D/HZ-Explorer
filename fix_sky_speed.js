// ไฟล์แก้แยก: ท้องฟ้าจริงในโหมด 2D • จอดำแล้วค่อย ๆ จางตอนเปลี่ยนระบบ • ลดอาการกระตุก
// ต้องโหลดเป็นไฟล์สุดท้ายใน index.html
(function () {
  // ---------- 1) ท้องฟ้าจริงใน 2D: วาดท้องฟ้าเดียวกับ 3D ครั้งเดียวแล้วใช้เป็นภาพพื้นหลัง ----------
  let picture = null, key = "";
  function paintSky(w, h) {
    const E = 23.439 * Math.PI / 180, rad = Math.PI / 180;
    const eq = (ra, dec) => {
      const x = Math.cos(dec * rad) * Math.cos(ra * rad), y = Math.cos(dec * rad) * Math.sin(ra * rad), z = Math.sin(dec * rad);
      return new THREE.Vector3(x, -y * Math.sin(E) + z * Math.cos(E), -(y * Math.cos(E) + z * Math.sin(E)));
    };
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setPixelRatio(1); renderer.setSize(w, h);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, w / h, 0.01, 10), sky = window.buildRealSky();
    scene.add(sky);
    const centre = eq(266.4, -28.94), pole = eq(192.86, 27.13);
    camera.up.copy(pole).applyAxisAngle(centre.clone().normalize(), 0.5); // ให้ทางช้างเผือกพาดเฉียง
    camera.lookAt(centre);
    renderer.render(scene, camera);
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    out.getContext("2d").drawImage(renderer.domElement, 0, 0);
    sky.traverse((o) => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
    renderer.dispose(); renderer.forceContextLoss();
    return out;
  }
  const oldStarfield = window.draw2DStarfield;
  window.draw2DStarfield = function () {
    if (typeof hzBg === "undefined" || hzBg !== "real" || !window.buildRealSky) return oldStarfield.apply(this, arguments);
    const w = canvas2D.width, h = canvas2D.height, size = w + "x" + h;
    if (size !== key) {
      key = size;
      try { picture = paintSky(w, h); } catch (e) { console.warn("วาดท้องฟ้าจริง 2D ไม่ได้", e); picture = null; }
    }
    if (picture) ctx2D.drawImage(picture, 0, 0); else oldStarfield.apply(this, arguments);
  };

  // ---------- 2) เปลี่ยนระบบ: จอดำ โหลดเฉพาะระบบนั้นทั้ง 2D และ 3D แล้วค่อย ๆ จาง ----------
  const veil = document.createElement("div");
  veil.style.cssText = "position:fixed;inset:0;background:#000;z-index:5000;opacity:0;pointer-events:none;display:flex;align-items:center;justify-content:center;will-change:opacity;";
  const box = document.createElement("div");
  box.style.cssText = "padding:12px 22px;border:1px solid #475569;border-radius:12px;background:#161b22;color:#e6edf3;font-size:14px;";
  veil.appendChild(box);
  document.body.appendChild(veil);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  // คืนหน่วยความจำของระบบก่อนหน้า
  const collect = () => {
    const found = new Set();
    if (typeof scene3D !== "undefined" && scene3D) scene3D.traverse((o) => {
      if (o.geometry) found.add(o.geometry);
      [].concat(o.material || []).forEach((m) => { found.add(m); if (m.map) found.add(m.map); });
    });
    return found;
  };
  const select = window.selectSystem;
  let ticket = 0;
  window.selectSystem = function (id) {
    const args = arguments;
    if (id === currentSystemId || !systemsData[id] || document.getElementById("hz-intro")) return select.apply(this, args);
    const mine = ++ticket;
    box.textContent = "กำลังโหลด " + systemsData[id].name + "…";
    // 0–0.25 วิ เฟดดำ • โหลดช่วง 0.15–0.35 วิ • 0.25 วิท้ายจางเข้า
    veil.style.transition = "opacity .25s linear"; veil.style.opacity = "1"; veil.style.pointerEvents = "auto";
    (async () => {
      const start = performance.now();
      await wait(150);
      if (mine !== ticket) return;
      const before = collect();
      try {
        select.apply(window, args);
        const after = collect();
        before.forEach((item) => { if (!after.has(item)) item.dispose(); });
        systemsData[id].planets.forEach((planet) => { get2DPlanetSprite(planet); get3DPlanetTexture(planet); });
      } catch (e) { console.warn("โหลดระบบไม่สมบูรณ์", e); }
      await wait(Math.max(30, 300 - (performance.now() - start)));
      if (mine !== ticket) return;
      veil.style.opacity = "0"; veil.style.pointerEvents = "none";
    })();
  };

  // ---------- 3) ลดอาการกระตุก ----------
  // หยุดวาดฉากหลักเมื่อถูกหน้าอื่นบังทั้งจอ (มุมมองจากดาว / ทัวร์)
  const hidden = () => document.body.classList.contains("hz-touring") || document.getElementById("surface-tag-toggle") || document.getElementById("surface-joystick");
  ["render2D", "render3D"].forEach((name) => {
    const draw = window[name];
    window[name] = function () { if (!hidden()) return draw.apply(this, arguments); };
  });
  // จอสัมผัสความละเอียดสูง: ลดความละเอียด 3D เล็กน้อย
  const afterStart = () => {
    if (navigator.maxTouchPoints && typeof renderer3D !== "undefined" && renderer3D) renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    setStarfieldMode("real"); // ท้องฟ้าเริ่มต้นเป็นท้องฟ้าจริง
  };
  // engine เริ่มทำงานตอน DOMContentLoaded จึงต้องรอให้เริ่มก่อน
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", afterStart); else afterStart();
  // รายการ 295 ระบบ: วาดเฉพาะการ์ดที่มองเห็น
  const style = document.createElement("style");
  style.textContent = '[id$="list-container"] > * { content-visibility: auto; contain-intrinsic-size: auto 66px; }';
  document.head.appendChild(style);
})();
