// โหมดบินอิสระ: ฉาก 3 มิติแยก หน่วยในฉาก = AU ขนาดดาวและระยะตามสัดส่วนจริง
(() => {
  const RS = 0.00465047, RE = 4.2635e-5, TRIP = 10; // รัศมีดวงอาทิตย์/โลก (AU), เวลาเดินทางอัตโนมัติ (วินาที)
  const num = (v) => parseFloat(String(v ?? "").replace(/,/g, "")) || 0;
  const en = () => typeof currentLang !== "undefined" && currentLang === "en";
  const L = (th, eng) => (en() ? eng : th);
  const tr = (s) => (window.TR ? window.TR(s) : s); // โหมดอังกฤษ: แปลชื่อที่เป็นภาษาไทย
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

    let scene, bodies = [], sys, target = null, trip = null, follow = null, simDays = 0, rate = 1 / 24, mult = 1, yaw = 0, pitch = 0, extent = 1, raf, last = performance.now();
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
      return out.set(x * Math.cos(b.w) - z * Math.sin(b.w), 0, x * Math.sin(b.w) + z * Math.cos(b.w));
    };
    const place = (b) => {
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
      addBody(sol ? L("ดวงอาทิตย์", "Sun") : getDisplayStarName(sys), R, star, { plasma, corona, halo });
      scene.add(new THREE.PointLight(0xffffff, 1.5, 0, 0), new THREE.AmbientLight(0xffffff, 0.12));

      extent = 0;
      (sys.planets || []).forEach((p, i) => {
        const a = num(p._resolvedAU) || num(p.realDistAU); if (!a) return;
        const orb = (window.NASA_ORBITS_DATA || {})[String(p.name).toLowerCase()] || {};
        const e = Math.min(0.95, num(p._realEccentricity ?? orb.e ?? p.eccentricity));
        const size = (num(p.realRadiusEarth) || num(p.radius) || 1) * RE;
        const group = new THREE.Group();
        group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 48, 48), new THREE.MeshStandardMaterial({ map: get3DPlanetTexture(p), roughness: 0.95 })));
        if (p.hasRing) {
          const geo = new THREE.RingGeometry(size * 1.24, size * 2.28, 96), at = geo.attributes.position, uv = geo.attributes.uv;
          for (let n = 0; n < at.count; n++) uv.setXY(n, (Math.hypot(at.getX(n), at.getY(n)) / size - 1.24) / 1.04, 0.5);
          const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: get3DPlanetaryRingTexture(p), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
          ring.rotation.x = Math.PI / 2 - 0.4; group.add(ring);
        }
        const b = addBody(getDisplayPlanetName(p), size, group, { a, e, w: i * 1.7, phase: i * 2.4, period: num(p.periodDays) || 365.25 * Math.sqrt(a ** 3 / M) });
        const pts = []; for (let n = 0; n <= 512; n++) pts.push(orbitPoint(b, (n / 512) * Math.PI * 2, new THREE.Vector3()));
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.55 })));
        place(b); extent = Math.max(extent, a * (1 + e));
      });
      extent = extent || R * 40;

      const lo = num(sys.hzMinAU), hi = num(sys.hzMaxAU);
      if (hi > lo && lo > 0) {
        const hz = new THREE.Mesh(new THREE.RingGeometry(lo, hi, 256), new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
        hz.rotation.x = -Math.PI / 2; scene.add(hz);
      }
      const stars = new Float32Array(9000);
      for (let n = 0; n < 9000; n += 3) { tmp.randomDirection().multiplyScalar(5e4); stars.set([tmp.x, tmp.y, tmp.z], n); }
      const sky = new THREE.BufferGeometry(); sky.setAttribute("position", new THREE.BufferAttribute(stars, 3));
      scene.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: 0x9ca3af, size: 1.2, sizeAttenuation: false })));

      pos.set(0, extent * 0.6, extent * 1.6); yaw = 0; pitch = -Math.atan2(0.6, 1.6);
      pick.innerHTML = ""; bodies.forEach((b, i) => pick.add(new Option(tr(b.name), i)));
    }

    // เดินทางอัตโนมัติ: ถึงเป้าหมายใน 10 วินาทีไม่ว่าใกล้หรือไกล
    function go(b) {
      const d0 = pos.distanceTo(b.obj.position), end = b.radius * (b.a ? 4 : 5);
      target = b; follow = null;
      trip = { t: 0, d0: Math.max(d0, end), end, dir: pos.clone().sub(b.obj.position).normalize() };
    }
    const stop = () => { trip = null; };

    const sel = "background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:10px;padding:9px;font-size:14px;max-width:190px";
    btn("✕ " + L("ออก", "Exit"), bar, close);
    const sysPick = document.createElement("select"); sysPick.style.cssText = sel; bar.appendChild(sysPick);
    Object.keys(systemsData).forEach((k) => sysPick.add(new Option(tr(getDisplaySystemName(systemsData[k]) || k), k)));
    const pick = document.createElement("select"); pick.style.cssText = sel; bar.appendChild(pick);
    btn(L("บินไป (10 วิ)", "Fly there (10 s)"), bar, () => go(bodies[pick.value]), "background:#1f6feb;");
    const speedBtn = btn(L("ความเร็ว", "Speed") + " ×1", bar, () => { mult = mult >= 4 ? 0.25 : mult * 2; speedBtn.textContent = L("ความเร็ว", "Speed") + " ×" + mult; });
    const timeBtn = btn(L("เวลา: 1 วิ = 1 ชม.", "Time: 1 s = 1 hour"), bar, () => {
      rate = rate === 0 ? 1 / 24 : rate < 1 ? 1 : 0;
      timeBtn.textContent = rate === 0 ? L("เวลา: หยุด", "Time: paused") : rate < 1 ? L("เวลา: 1 วิ = 1 ชม.", "Time: 1 s = 1 hour") : L("เวลา: 1 วิ = 1 วัน", "Time: 1 s = 1 day");
    });
    sysPick.onchange = () => { load(sysPick.value); go(bodies[0]); };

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
      yaw += (e.clientX - drag.x) * 0.004; pitch = Math.max(-1.55, Math.min(1.55, pitch + (e.clientY - drag.y) * 0.004));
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
      simDays += dt * rate; bodies.forEach(place);
      if (follow) pos.add(tmp.copy(follow.obj.position).sub(prev));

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
        // ระยะเปิด: ประมาณ 0.1 AU/วิ (ดวงอาทิตย์ถึงโลกราว 10 วิ) เร็วขึ้นเมื่ออยู่ไกล ช้าลงเมื่อเข้าใกล้ดาว
        const cruise = Math.max(Math.min(0.1, extent / 10), starDist / 10);
        speed = Math.max(1e-6, Math.min(cruise, nearest)) * mult;
        tmp.set(side, 0, -fwd).applyQuaternion(camera.quaternion); tmp.y += up;
        if (tmp.lengthSq() > 1) tmp.normalize();
        pos.addScaledVector(tmp, speed * dt); speed *= tmp.length();
        if (follow && pos.distanceTo(follow.obj.position) > follow.radius * 60) follow = null;
      }
      bodies.forEach((b) => { // กันบินทะลุดาว
        const d = pos.distanceTo(b.obj.position), min = b.radius * 1.15;
        if (d < min) pos.sub(b.obj.position).setLength(min).add(b.obj.position);
      });

      camera.position.copy(pos);
      nearest = Infinity; bodies.forEach((b) => (nearest = Math.min(nearest, pos.distanceTo(b.obj.position) - b.radius)));
      camera.near = Math.max(1e-7, nearest * 0.2); camera.far = 2e5; camera.updateProjectionMatrix(); camera.updateMatrixWorld();

      const star = bodies[0], t = now / 1000;
      star.plasma.uniforms.t.value = t;
      if (star.corona.material?.uniforms) star.corona.material.uniforms.t.value = t;
      star.halo.material.opacity = Math.max(0, Math.min(1, (pos.length() / star.radius - 4) / 30)); // ใกล้ดาวใช้โคโรนาแทน
      renderer.render(scene, camera);

      bodies.forEach((b) => {
        tmp.copy(b.obj.position).project(camera);
        const show = tmp.z > -1 && tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 1;
        b.tag.style.display = show ? "block" : "none";
        if (show) b.tag.style.transform = `translate(${(tmp.x + 1) * innerWidth / 2 - 4}px,${(1 - tmp.y) * innerHeight / 2 - 8}px)`;
      });
      const c = speed * 499.005, fmt = (v) => (v >= 0.01 ? v.toFixed(3) : v.toExponential(1));
      const times = c >= 1 ? c.toFixed(0) : c.toFixed(2);
      info.innerHTML = `${L("ห่างจากดาวฤกษ์", "Distance from star")} ${fmt(pos.length())} AU<br>${L("ความเร็ว", "Speed")} ${fmt(speed)} ${L("AU/วิ", "AU/s")} (≈ ${times} ${L("เท่าแสง", "× light speed")})`;
    }

    function close() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey); removeEventListener("keyup", onKey); removeEventListener("resize", onSize);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      renderer.dispose(); renderer.forceContextLoss(); box.remove(); box = null;
    }

    sysPick.value = systemsData[startId] ? startId : "sol"; load(sysPick.value); raf = requestAnimationFrame(frame);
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
