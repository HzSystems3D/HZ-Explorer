// ทัวร์ระบบดาว • Radial Velocity • เขตเอื้อชีวิตตามอายุดาว
(function () {
  const el = (tag, css, text, parent = document.body) => { const e = document.createElement(tag); e.style.cssText = css || ""; if (text) e.textContent = text; parent.appendChild(e); return e; };
  const BTN = "padding:8px 12px;border-radius:8px;border:1px solid #475569;background:#161b22;color:#e6edf3;font-size:13px;cursor:pointer;";
  const num = (v) => { const n = parseFloat(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : null; };
  const auOf = (sys, p) => p._resolvedAU || resolvePlanetAU(sys, p);
  const starT = (sys) => num(sys.star.temp) || 5778;

  // ---------- ข้อความอธิบาย (ไม่มีข้อมูลก็ไม่แสดง) ----------
  const join = (list) => list.filter(Boolean).join("  •  ");
  const starInfo = (sys) => join([sys.star.type && "ชนิด " + sys.star.type, sys.star.temp && "อุณหภูมิ " + sys.star.temp, num(sys.star.mass) && "มวล " + sys.star.mass,
    num(sys.star.radius) && "รัศมี " + sys.star.radius, sys.star.age && "อายุ " + sys.star.age, sys.dist && "ระยะจากโลก " + sys.dist, "ดาวเคราะห์ " + sys.planets.length + " ดวง"]);
  const planetInfo = (sys, p) => {
    const a = auOf(sys, p), year = p.discoveryYear || sys.discoveryYear, method = p.discoveryMethod || sys.discoveryMethod;
    const lum = Math.pow(parseStarSolarRadius(sys), 2) * Math.pow(starT(sys) / 5772, 4), flux = lum / (a * a);
    return join([year && "ค้นพบปี " + year, method && "วิธีค้นพบ " + method, p.temp && "อุณหภูมิ " + p.temp, p.mass && "มวล " + p.mass,
      p.realRadiusEarth && "รัศมี " + p.realRadiusEarth + " เท่าโลก", p.periodDays && "คาบ " + p.periodDays + " วัน", a && "ห่างดาว " + a.toFixed(3) + " AU",
      a && "รับแสง " + flux.toFixed(2) + " เท่าโลก (คำนวณ)", a && (a >= Math.sqrt(lum / 1.1) && a <= Math.sqrt(lum / 0.36) ? "อยู่ในเขตเอื้อชีวิต" : "อยู่นอกเขตเอื้อชีวิต"),
      a && "โอกาสเห็นผ่านหน้าดาว " + (parseStarSolarRadius(sys) / (a * 215.03) * 100).toFixed(2) + "% (คำนวณ)"]);
  };

  // ---------- ทัวร์ ----------
  let tour = null;
  function stopTour() {
    if (!tour) return;
    const t = tour; tour = null;
    cancelAnimationFrame(t.raf);
    try { window.exitSurfaceView(); } catch (e) {}
    t.renderer.dispose(); t.renderer.forceContextLoss(); t.root.remove(); t.ui.remove();
    document.body.classList.remove("hz-touring");
  }

  function animate(t, seconds, draw) {
    return new Promise((done) => {
      const start = performance.now(); let last = 0;
      const tick = (now) => {
        if (tour !== t) return;
        const k = Math.min(1, (now - start) / (seconds * 1000));
        draw(k, k - last); last = k;
        if (k < 1) t.raf = requestAnimationFrame(tick); else done();
      };
      t.raf = requestAnimationFrame(tick);
    });
  }

  async function startTour(id) {
    stopTour();
    const sys = systemsData[id], W = innerWidth, H = innerHeight;
    const root = el("div", "position:fixed;inset:0;z-index:250;background:#010309;");
    const ui = el("div", "position:fixed;inset:0;z-index:300;pointer-events:none;");
    const caption = el("div", "position:absolute;left:12px;right:12px;bottom:64px;padding:10px 14px;border-radius:12px;background:rgba(13,17,23,.85);border:1px solid #30363d;color:#e6edf3;font-size:13px;line-height:1.6;", "", ui);
    const exit = el("button", BTN + "position:absolute;right:76px;bottom:14px;pointer-events:auto;", "✕ ออกจากทัวร์", ui);
    exit.onclick = stopTour;
    const say = (title, body) => { caption.innerHTML = ""; el("b", "display:block;font-size:15px;", title, caption); el("span", "", body, caption); };

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H); root.appendChild(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 5000);
    const t = (tour = { root, ui, renderer, raf: 0 });
    document.body.classList.add("hz-touring");

    const pts = new Float32Array(3600).map(() => (Math.random() - 0.5) * 2400);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));
    scene.add(new THREE.AmbientLight(0xffffff, 0.25), new THREE.PointLight(0xffffff, 1.6, 0, 0));
    const star = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 48), new THREE.MeshBasicMaterial({ color: sys.star.color || "#ffd27a" }));
    scene.add(star);

    const planets = [...sys.planets].sort((a, b) => auOf(sys, a) - auOf(sys, b)).map((p, i) => {
      const size = Math.max(1.6, Math.min(6, Math.sqrt(num(p.realRadiusEarth) || 1) * 1.8));
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 48), new THREE.MeshStandardMaterial({ map: get3DPlanetTexture(p), roughness: 0.95 }));
      const r = 22 + i * 14, a = i * 2.4;
      mesh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(mesh);
      return { p, mesh, size };
    });
    const far = 60 + planets.length * 26;

    const tags = [{ mesh: star, name: sys.star.name || sys.name }, ...planets.map((o) => ({ mesh: o.mesh, name: o.p.name }))];
    tags.forEach((g) => { g.el = el("div", "position:absolute;transform:translateX(-50%);color:#fff;font-size:12px;white-space:nowrap;text-shadow:0 1px 4px #000;", g.name, ui); });
    const v = new THREE.Vector3();
    const render = (showTags) => {
      renderer.render(scene, camera);
      tags.forEach((g) => {
        v.copy(g.mesh.position); v.y -= g.mesh.geometry.parameters.radius; v.project(camera);
        g.el.style.display = showTags && v.z < 1 ? "" : "none";
        g.el.style.left = (v.x + 1) * W / 2 + "px"; g.el.style.top = (1 - v.y) * H / 2 + 4 + "px";
      });
    };

    // 1) กล้องวนรอบระบบหนึ่งรอบ
    say(sys.name, starInfo(sys));
    await animate(t, 20, (k) => { const a = k * Math.PI * 2; camera.position.set(Math.sin(a) * far, far * 0.42, Math.cos(a) * far); camera.lookAt(0, 0, 0); render(true); });

    for (const o of planets) {
      // 2) ซูมเข้าดาว แล้วดาวหมุนหนึ่งรอบใน 10 วินาที
      say(o.p.name, planetInfo(sys, o.p));
      const from = camera.position.clone(), target = o.mesh.position;
      const toStar = target.clone().negate().normalize();
      const near = target.clone().addScaledVector(toStar, o.size * 4).add(new THREE.Vector3(o.size * 1.6, o.size * 0.8, 0));
      await animate(t, 3, (k) => { const s = k * k * (3 - 2 * k); camera.position.lerpVectors(from, near, s); camera.lookAt(v.set(0, 0, 0).lerp(target, s)); render(false); });
      await animate(t, 10, (k) => { o.mesh.rotation.y = k * Math.PI * 2; camera.lookAt(target); render(false); });

      // 3) ลงไปมองรอบพื้นผิว 20 วินาที
      try {
        window.enterSurfaceView(o.p, sys);
        root.style.display = "none"; tags.forEach((g) => (g.el.style.display = "none"));
        await animate(t, 20, (k, dk) => window.HZLook && window.HZLook(dk * Math.PI * 2));
        window.exitSurfaceView();
      } catch (e) { console.warn("ทัวร์พื้นผิวไม่ได้", e); }
      root.style.display = "";
      await animate(t, 2, (k) => { camera.position.lerpVectors(near, from, k); camera.lookAt(v.copy(target).multiplyScalar(1 - k)); render(true); });
    }

    // 4) จบระบบนี้: วาปต่อหรือจบ
    say("จบทัวร์ " + sys.name, "เลือกระบบถัดไป หรือจบทัวร์");
    const row = el("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;pointer-events:auto;", "", caption);
    Object.keys(systemsData).filter((k) => k !== id && systemsData[k].planets.length).slice(0, 3).forEach((k) => {
      el("button", BTN, "วาปไป " + systemsData[k].name, row).onclick = async () => {
        await animate(t, 2, (s) => { camera.fov = 45 + s * s * 110; camera.position.multiplyScalar(1 - s * 0.04); camera.updateProjectionMatrix(); render(false); });
        startTour(k);
      };
    });
    el("button", BTN, "จบทัวร์", row).onclick = stopTour;
  }

  // ---------- หน้าต่างเครื่องมือ ----------
  function panel(title) {
    const box = el("div", "position:fixed;inset:0;z-index:260;background:#0d1117;color:#e6edf3;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 14px 14px;font-size:14px;");
    el("b", "font-size:17px;", title, box);
    const close = el("button", BTN + "float:right;", "✕ กลับ", box);
    const view = el("canvas", "display:block;width:100%;max-width:900px;margin:12px auto;background:#010409;border-radius:10px;", "", box);
    view.width = 900; view.height = 440;
    const label = el("label", "display:flex;gap:10px;max-width:900px;margin:auto;align-items:center;", "", box);
    const name = el("span", "", "", label), range = el("input", "flex:1;", "", label), out = el("p", "max-width:900px;margin:10px auto;line-height:1.7;", "", box);
    range.type = "range";
    close.onclick = () => box.remove();
    return { box, g: view.getContext("2d"), name, range, out };
  }
  const current = () => {
    const sys = systemsData[currentSystemId];
    return { sys, p: sys.planets.includes(selectedObject) ? selectedObject : sys.planets[0] };
  };
  const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  function radialVelocity() {
    const { sys, p } = current(); if (!p) return;
    const M = parseStarSolarMass(sys), a = auOf(sys, p), mj = parsePlanetEarthMass(p) / 317.8;
    const P = num(p.periodDays) || 365.25 * Math.sqrt(a ** 3 / M);
    const u = panel("Radial Velocity: " + p.name);
    Object.assign(u.range, { min: 5, max: 90, value: 90 }); u.name.textContent = "มุมเอียงวงโคจร i";
    const draw = (now) => {
      if (!u.box.isConnected) return;
      const i = +u.range.value, K = 28.4329 * mj * Math.sin(i * Math.PI / 180) * Math.pow(M, -2 / 3) * Math.pow(P / 365.25, -1 / 3);
      const ph = (now / 6000) % 1, w = ph * Math.PI * 2, rv = Math.sin(w), g = u.g;
      g.clearRect(0, 0, 900, 440);
      dot(g, 220 + Math.cos(w) * 18, 110 + Math.sin(w) * 7, 34, sys.star.color || "#ffd27a");
      dot(g, 220 - Math.cos(w) * 160, 110 - Math.sin(w) * 62, 9, "#60a5fa");
      const sp = g.createLinearGradient(470, 0, 870, 0);
      ["#6d28d9", "#2563eb", "#16a34a", "#eab308", "#dc2626"].forEach((c, n) => sp.addColorStop(n / 4, c));
      g.fillStyle = sp; g.fillRect(470, 80, 400, 60);
      g.fillStyle = "#000"; [540, 640, 700, 790].forEach((x) => g.fillRect(x + rv * 18, 80, 3, 60));
      g.fillStyle = "#8b949e"; g.font = "15px sans-serif"; g.fillText("เส้นสเปกตรัม (ขยายการเลื่อนให้เห็น): " + (rv > 0 ? "เลื่อนแดง ดาวถอยห่าง" : "เลื่อนน้ำเงิน ดาวเข้าหา"), 470, 168);
      g.strokeStyle = "#30363d"; g.beginPath(); g.moveTo(40, 320); g.lineTo(870, 320); g.stroke();
      g.strokeStyle = "#3fb950"; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x <= 830; x++) g.lineTo(40 + x, 320 - Math.sin((x / 830) * Math.PI * 4) * 90 * Math.sin(i * Math.PI / 180));
      g.stroke(); g.lineWidth = 1;
      dot(g, 40 + ph * 415, 320 - rv * 90 * Math.sin(i * Math.PI / 180), 6, "#fff");
      u.out.textContent = `แอมพลิจูด K = ${K.toFixed(K < 1 ? 3 : 1)} m/s  •  คาบ ${P.toFixed(2)} วัน  •  i = ${i}°  •  RV วัดได้เพียงมวลขั้นต่ำ (M sin i) สมมติวงโคจรกลม`;
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  function habitableAge() {
    const { sys } = current(), M = parseStarSolarMass(sys);
    const now = Math.pow(parseStarSolarRadius(sys), 2) * Math.pow(starT(sys) / 5772, 4);
    const life = 10 * Math.pow(M, -2.5), age = num(sys.star.age), age0 = Math.min(life, age || 4.6);
    const f = (time) => 1 / (1 + 0.4 * (1 - time / life));
    const u = panel("เขตเอื้อชีวิตตามอายุดาว: " + sys.name);
    Object.assign(u.range, { min: 0.1, max: Math.min(life, 14), step: 0.1, value: age0 }); u.name.textContent = "อายุดาว";
    const draw = () => {
      const time = +u.range.value, L = now * f(time) / f(age0), inner = Math.sqrt(L / 1.1), outer = Math.sqrt(L / 0.36);
      const list = sys.planets.map((p) => ({ p, a: auOf(sys, p) })), g = u.g;
      const span = Math.log10(Math.max(outer, ...list.map((o) => o.a)) * 30), X = (au) => 60 + 800 * Math.max(0, Math.log10(au * 20)) / span;
      g.clearRect(0, 0, 900, 440);
      g.fillStyle = "rgba(34,197,94,.3)"; g.fillRect(X(inner), 60, X(outer) - X(inner), 320);
      dot(g, 20, 220, 34, sys.star.color || "#ffd27a");
      g.font = "15px sans-serif";
      list.forEach((o, i) => { const y = 100 + (i % 6) * 48, inside = o.a >= inner && o.a <= outer; dot(g, X(o.a), y, 9, inside ? "#4ade80" : "#94a3b8"); g.fillStyle = "#e6edf3"; g.fillText(o.p.name, X(o.a) + 14, y + 5); });
      const hit = list.filter((o) => o.a >= inner && o.a <= outer).map((o) => o.p.name);
      u.out.textContent = `อายุ ${time.toFixed(1)} พันล้านปี  •  ความสว่าง ${L.toFixed(3)} เท่าดวงอาทิตย์  •  เขต HZ ${inner.toFixed(3)}–${outer.toFixed(3)} AU  •  ในเขต: ${hit.join(", ") || "ไม่มี"}. แบบจำลองอย่างง่ายช่วงลำดับหลัก แกนระยะเป็นสเกลลอการิทึม${age ? "" : " (ไม่มีข้อมูลอายุ จึงสมมติ " + age0.toFixed(1) + " พันล้านปี)"}`;
    };
    u.range.oninput = draw; draw();
  }

  // ---------- ปุ่มใต้ปุ่มตั้งค่า ----------
  el("style", "", "body.hz-touring #surface-joystick,body.hz-touring #surface-tag-toggle{display:none!important}", document.head);
  const open = el("button", BTN + "position:fixed;z-index:60;", "ทัวร์ ▾");
  const menu = el("div", "position:fixed;z-index:61;display:none;flex-direction:column;gap:6px;");
  [["ทัวร์ระบบนี้", () => startTour(currentSystemId)], ["Radial Velocity", radialVelocity], ["อายุดาวกับเขต HZ", habitableAge]].forEach(([text, run]) => {
    el("button", BTN, text, menu).onclick = () => { menu.style.display = "none"; run(); };
  });
  open.onclick = () => (menu.style.display = menu.style.display === "none" ? "flex" : "none");
  setInterval(() => {
    const anchor = document.getElementById("btn-settings-toggle"), r = anchor && anchor.getBoundingClientRect();
    const covered = document.getElementById("hz-intro") || document.getElementById("tr") || document.getElementById("surface-tag-toggle") || tour;
    open.style.display = r && r.width && !covered ? "" : "none";
    if (covered) menu.style.display = "none";
    if (!r) return;
    open.style.top = menu.style.top = r.bottom + 14 + "px"; menu.style.top = r.bottom + 54 + "px";
    open.style.left = menu.style.left = r.left + "px";
  }, 400);
})();
