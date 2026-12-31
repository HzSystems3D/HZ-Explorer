// ภาพพื้นผิวจริงของระบบสุริยะ (โหลดหลัง engine.js) ถ้าโหลดไม่ได้ ใช้ภาพที่เจนเหมือนเดิม
(function () {
  const CDN = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/";
  // ภาพจาก Solar System Scope (CC BY 4.0) ผ่าน Wikimedia Commons และ three.js
  const MAPS = [
    [/\bearth\b|^โลก( |$)/i, "textures/tex_earth_day.jpg?v=2"], // NASA Blue Marble (สาธารณสมบัติ) เกลี่ยทะเลให้เรียบ
    [/\bmoon\b|^ดวงจันทร์( |$)/i, CDN + "moon_1024.jpg"],
    [/\bmercury\b|ดาวพุธ/i, "https://upload.wikimedia.org/wikipedia/commons/9/92/Solarsystemscope_texture_2k_mercury.jpg"],
    [/\bvenus\b|ดาวศุกร์/i, "https://upload.wikimedia.org/wikipedia/commons/6/63/Solarsystemscope_texture_2k_venus_atmosphere.jpg"],
    [/\bmars\b|ดาวอังคาร/i, "https://upload.wikimedia.org/wikipedia/commons/4/46/Solarsystemscope_texture_2k_mars.jpg"],
    [/\bjupiter\b|ดาวพฤหัส/i, "https://upload.wikimedia.org/wikipedia/commons/b/be/Solarsystemscope_texture_2k_jupiter.jpg"],
    [/\bsaturn\b|ดาวเสาร์/i, "https://upload.wikimedia.org/wikipedia/commons/e/ea/Solarsystemscope_texture_2k_saturn.jpg"],
    [/\bneptune\b|ดาวเนปจูน/i, "https://upload.wikimedia.org/wikipedia/commons/1/1e/Solarsystemscope_texture_2k_neptune.jpg"]
  ];
  const done = new WeakSet();
  // ภาพความละเอียดสูง (กว้าง 3840 px) โหลดเฉพาะดวงที่กล้องเข้าใกล้ เพื่อประหยัดหน่วยความจำของ iPad ; โหลดไม่ได้จะใช้ภาพเดิม
  const HI = [
    [/2k_mercury/, "https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Solarsystemscope_texture_8k_mercury.jpg/3840px-Solarsystemscope_texture_8k_mercury.jpg"],
    [/2k_mars/, "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Solarsystemscope_texture_8k_mars.jpg/3840px-Solarsystemscope_texture_8k_mars.jpg"],
    [/2k_jupiter/, "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Solarsystemscope_texture_8k_jupiter.jpg/3840px-Solarsystemscope_texture_8k_jupiter.jpg"],
    [/2k_saturn/, "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Solarsystemscope_texture_8k_saturn.jpg/3840px-Solarsystemscope_texture_8k_saturn.jpg"],
    [/2k_venus/, "https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Solarsystemscope_texture_4k_venus_atmosphere.jpg/3840px-Solarsystemscope_texture_4k_venus_atmosphere.jpg"]
  ];

  // วาดภาพจริงทับ canvas เดิม วัสดุที่ใช้ texture นี้จะอัปเดตเอง
  function swap(tex, url) {
    if (done.has(tex)) return tex;
    done.add(tex);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = (event) => {
      const src = event.target; // ภาพที่เพิ่งโหลดเสร็จ (2k หรือ 4k)
      const c = tex.image;
      c.width = src.width; c.height = src.height;
      c.getContext("2d").drawImage(src, 0, 0);
      c._real = true;
if (!/tex_earth|earth_atmos/.test(src.src)) try { const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height), q = d.data; // เพิ่มคอนทราสต์ให้เห็นลายชัดขึ้น
for (let i = 0; i < q.length; i++) if (i % 4 < 3) q[i] = (q[i] - 128) * 1.2 + 122; g.putImageData(d, 0, 0); } catch (e) {}
if (!/tex_earth|earth_atmos/.test(src.src)) try { const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height), q = d.data; // เพิ่มคอนทราสต์ให้เห็นลายชัดขึ้น
for (let i = 0; i < q.length; i++) if (i % 4 < 3) q[i] = (q[i] - 128) * 1.2 + 122; g.putImageData(d, 0, 0); } catch (e) {}
      tex.dispose();
      tex.anisotropy = 16;
      tex.needsUpdate = true;
    };
    // ถ้ายังไม่ได้อัปโหลดไฟล์ในโฟลเดอร์ textures ให้ใช้ภาพสำรองจาก CDN
    const spare = /tex_earth_day/.test(url) ? CDN + "earth_atmos_2048.jpg" : /tex_earth_clouds/.test(url) ? CDN + "earth_clouds_1024.png" : "";
    if (spare) img.onerror = () => { img.onerror = null; img.src = spare; };
    img.src = url;
    const big = HI.find(([re]) => re.test(url));
    if (big) tex.hzHi = () => { delete tex.hzHi; const h = new Image(); h.crossOrigin = "anonymous"; h.onload = img.onload; h.src = big[1]; };
    return tex;
  }

  // ดาวนอกระบบชื่อดัง: ภาพจินตนาการ [ชนิด, สี1, สี2, สี3]
  const EXO = {
    "k218b": ["ice", "#1d4f8c", "#3f7fb8", "#bcd8ee"],
    "kepler18b": ["rock", "#3b241c", "#8a5236", "#d08a55"],
    "kepler22b": ["sea", "#0d3b66", "#1f7a8c", "#f4f7fb"],
    "kepler186f": ["rock", "#4a2a20", "#9c5b3c", "#7d8a5a"],
    "kepler452b": ["sea", "#123f63", "#5c6f48", "#eef2f5"],
    "kepler16b": ["gas", "#7a5a3c", "#c9a678", "#f0dfbc"],
    "proximacenb": ["rock", "#3a1d18", "#8f4a32", "#c99a80"],
    "proximacentaurib": ["rock", "#3a1d18", "#8f4a32", "#c99a80"],
    "trappist1b": ["rock", "#1c1a1a", "#4a4240", "#6e625c"],
    "trappist1e": ["sea", "#14385c", "#7d5f47", "#dfe8ee"],
    "toi700d": ["sea", "#1a4668", "#857055", "#e6edf2"],
    "55cnce": ["lava", "#170b08", "#5a2414", "#ffb020"],
    "51pegb": ["gas", "#6b3424", "#c0764a", "#f2c48e"],
    "hd189733b": ["gas", "#0b2a6b", "#2a63c4", "#9cc4f5"],
    "wasp12b": ["gas", "#12090a", "#4a1a14", "#ff7a30"],
    "gj1214b": ["gas", "#4d6273", "#8ea6b5", "#d5dfe4"]
  };

  function noise3(x, y, z) {
    const h = (a, b, c) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); };
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t;
    const plane = (c) => m(m(h(i, j, c), h(i + 1, j, c), u), m(h(i, j + 1, c), h(i + 1, j + 1, c), u), v);
    return m(plane(k), plane(k + 1), w);
  }
  const fbm = (x, y, z) => noise3(x, y, z) * 0.53 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.27 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.13 + noise3(x * 8.7, y * 8.7, z * 8.7) * 0.07;

  // สีดินและหินแบบสุ่มตามชื่อดาว (ดาวเดิมได้สีเดิมเสมอ) ใช้ทั้งภาพดาวและพื้นผิว
  const SOILS = [["#4a3426", "#8b6a4c", "#c2a27d"], ["#3b2a24", "#8a4f36", "#bf8461"], ["#3a3836", "#6f6a64", "#a8a199"], ["#4d3b22", "#9a7b4a", "#d0b684"], ["#2e2522", "#5d4a42", "#94807a"], ["#55402f", "#a5836a", "#d6bea6"], ["#33302f", "#77675a", "#b59f86"]];
  window.HZSoil = (name) => SOILS[[...String(name).toLowerCase().replace(/[^a-z0-9ก-๙]/g, "")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % SOILS.length];
  // ไม่มีข้อมูลยืนยันน้ำหรือพืชบนดาวนอกระบบ จึงไม่วาดมหาสมุทรหรือสีเขียว
  const greenish = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return g > r * 1.08 && g > b * 1.05; };
  function dryStyle(st, key) {
    const [type, ...hex] = st;
    if (type === "sea" || type === "rock") {
      if (type === "rock" && hex[1] === "#c3d6e2") return ["rock", "#8c9297", "#bcc3c9", "#eef1f3"];
      return ["rock", ...window.HZSoil(key)];
    }
    return type !== "lava" && hex.some((h) => h && greenish(h)) ? [type, ...window.HZSoil(key)] : st;
  }

  function paint(tex, key, style) { return hzDrain(paintSteps(tex, key, style)); }
  function* paintSteps(tex, key, style) {
    if (done.has(tex)) return tex;
    done.add(tex);
    const [type, ...hex] = dryStyle(style || EXO[key], key), col = hex.map((h) => h && [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    const c = tex.image, W = c.width = 512, H = c.height = 256, ctx = c.getContext("2d"), img = ctx.createImageData(W, H);
    const seed = [...key].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 97;
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
    for (let y = 0; y < H; y++, y % 4 || (yield)) for (let x = 0; x < W; x++) {
      const phi = (y / (H - 1)) * Math.PI, th = (x / W) * Math.PI * 2;
      const X = Math.sin(phi) * Math.cos(th) * 2 + seed, Y = Math.cos(phi) * 2, Z = Math.sin(phi) * Math.sin(th) * 2;
      const n = fbm(X, Y, Z), m = fbm(X * 2 + 9, Y * 2, Z * 2);
      let rgb;
      if (type === "gas") {
        const band = 0.5 + 0.5 * Math.sin(Y * 8 + (n - 0.5) * 7);
        rgb = mix(mix(col[0], col[1], band), col[2], (m - 0.55) * 3.5);
      } else if (type === "ice") {
        const band = 0.5 + 0.5 * Math.sin(Y * 4 + (n - 0.5) * 3);
        rgb = mix(mix(col[0], col[1], band), col[2], (m - 0.6) * 2.5);
      } else if (type === "lava") {
        const crack = 1 - Math.abs(fbm(X * 1.8, Y * 1.8, Z * 1.8) - 0.5) * 16;
        rgb = mix(mix(col[0], col[1], (n - 0.4) * 3), col[2], crack);
      } else if (type === "sea") {
        rgb = mix(col[0], col[1], (n - 0.52) * 14);
        if (col[2]) rgb = mix(rgb, col[2], (fbm(X * 1.3, Y * 3.5, Z * 1.3) - 0.52) * 4);
      } else {
        rgb = mix(mix(col[0], col[1], (n - 0.35) * 3), col[2], (m - 0.6) * 4);
      }
      img.data.set([rgb[0], rgb[1], rgb[2], 255], (y * W + x) * 4);
    }
    ctx.putImageData(img, 0, 0);
    tex.dispose();
    tex.needsUpdate = true;
    return tex;
  }

  // ดาวอื่น ๆ: เลือกลายจากชนิดดาวและสีเดิมของดาวในข้อมูล
  const shade = (color, to, t) => "#" + new THREE.Color(color).lerp(new THREE.Color(to), t).getHexString();
  function autoStyle(p) {
    const sys = Object.values(systemsData).find((x) => x.planets?.includes(p)) || systemsData[currentSystemId];
    if (window.getSurfaceProfile || typeof getSurfaceProfile === "function") {
      const f = getSurfaceProfile(p, sys), g = f.ground;
      if (!f.solid) return [/ice|neptune|uranus/.test(f.biome) ? "ice" : "gas", shade(g, f.skyHorizon, 0.3), shade(f.secondary, f.skyHorizon, 0.55), shade(f.skyHorizon, "#ffffff", 0.3)];
      if (f.biome === "lava") return ["lava", f.ground, f.secondary, "#ffb020"];
      return ["rock", f.secondary, g, shade(g, "#ffffff", 0.3)];
    }
    const b = analyzePlanetComposition(p).biome, c = p?.color || "#8a7a6a";
    const trio = [shade(c, "#000000", 0.45), shade(c, c, 0), shade(c, "#ffffff", 0.55)];
    if (["gas_giant", "jupiter", "saturn"].includes(b)) return ["gas", ...trio];
    if (["ice_giant", "neptune", "uranus", "venus"].includes(b)) return ["ice", shade(c, "#000000", 0.25), shade(c, c, 0), shade(c, "#ffffff", 0.45)];
    if (b === "lava") return ["lava", "#170b08", shade(c, "#3a140c", 0.7), "#ffb020"];
    if (b === "ocean_world" || b === "temperate_rocky") return ["sea", "#143d66", shade(c, "#5c5a3c", 0.65), null];
    if (b === "ice_world" || b === "tundra_world") return ["rock", shade(c, "#7f9fb3", 0.7), "#c3d6e2", "#f4f9fc"];
    return ["rock", ...trio];
  }

  // วงแหวน: แต่ละดาวไม่เหมือนกัน [ความทึบ, แถบ [เริ่ม, สิ้นสุด] ในช่วง 0-1]
  // วงแหวนดาวพฤหัสบดี (หน่วยรัศมีดาว): ฮาโล 1.29–1.72, วงหลัก 1.72–1.81, วงใยแมงมุมด้านนอกถึงขอบ
  // ของจริงจางมาก ที่นี่เพิ่มความสว่างให้มองเห็นได้
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function paintJupiterRing(tex) {
    const c = tex.image, g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    for (let x = 0; x < c.width; x++) {
      const r = 1.24 + (x / c.width) * 1.04;
      const halo = 0.13 * smooth(1.29, 1.7, r) * (1 - smooth(1.7, 1.74, r));
      const main = smooth(1.705, 1.735, r) * (1 - smooth(1.8, 1.815, r)) * (0.62 + 0.2 * Math.sin(r * 310) * Math.sin(r * 97));
      const gossamer = 0.14 * smooth(1.8, 1.83, r) * (1 - smooth(1.95, 2.27, r)) * (0.85 + 0.15 * Math.sin(r * 140));
      const alpha = Math.max(0, Math.min(1, halo + main + gossamer));
      g.fillStyle = `rgba(${Math.round(190 + 45 * main)},${Math.round(145 + 45 * main)},${Math.round(112 + 40 * main)},${alpha})`;
      g.fillRect(x, 0, 1, c.height);
    }
    tex.needsUpdate = true;
  }
  // เม็ดฝุ่นในวงแหวน ทำให้ดูเป็นฝุ่นจริง ไม่ใช่แผ่นใส
  window.HZRingDust = function (ring, p, R) {
    if (!/jupiter|พฤหัส/i.test(`${p?.id || ""} ${p?.name || ""}`)) return;
    ring.material.opacity = 1;
    const pos = [], col = [];
    for (let i = 0; i < 9000; i++) {
      const k = Math.random();
      const r = k < 0.6 ? 1.72 + Math.random() * 0.09 : k < 0.8 ? 1.4 + Math.random() * 0.32 : 1.81 + Math.pow(Math.random(), 1.8) * 0.45;
      const a = Math.random() * Math.PI * 2, thick = r < 1.72 ? 0.07 : r < 1.81 ? 0.004 : 0.02;
      pos.push(Math.cos(a) * r * R, Math.sin(a) * r * R, (Math.random() - 0.5) * thick * R);
      const v = (k < 0.6 ? 0.55 : 0.28) * (0.4 + Math.random() * 0.6);
      col.push(v, v * 0.8, v * 0.62);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const dust = new THREE.Points(geo, new THREE.PointsMaterial({ size: R * 0.014, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust.raycast = () => {};
    ring.add(dust);
  };

  // เงาของดาวเคราะห์ที่ทอดลงบนวงแหวน (หาตำแหน่งดาวฤกษ์จากแหล่งกำเนิดแสงในฉาก)
  const lights = new WeakMap();
  window.HZRing = function (ring) {
    const u = { hzC: { value: new THREE.Vector3() }, hzS: { value: new THREE.Vector3() }, hzR: { value: 0 } };
    const inner = ring.geometry.parameters.innerRadius, scale = new THREE.Vector3();
    ring.onBeforeRender = (r, scene) => {
      let light = lights.get(scene);
      if (!light) { scene.traverse((o) => { if (!light && o.isPointLight) light = o; }); if (light) lights.set(scene, light); }
      u.hzC.value.setFromMatrixPosition(ring.matrixWorld);
      u.hzR.value = light ? (inner / 1.24) * scale.setFromMatrixScale(ring.matrixWorld).x : 0;
      if (light) u.hzS.value.setFromMatrixPosition(light.matrixWorld);
    };
    ring.material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = "varying vec3 hzW;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n hzW = (modelMatrix * vec4(transformed, 1.0)).xyz - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;");
      sh.fragmentShader = "varying vec3 hzW; uniform vec3 hzC, hzS; uniform float hzR;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
        vec3 L = normalize(hzS - hzC);
        float along = dot(hzW, L), off = length(hzW - L * along);
        if (hzR > 0.0 && along < 0.0) gl_FragColor.rgb *= mix(0.15, 1.0, smoothstep(hzR * 0.96, hzR * 1.04, off));`);
    };
    ring.material.customProgramCacheKey = () => "hz-ring";
  };

  const originalRing = window.get3DPlanetaryRingTexture;
  window.get3DPlanetaryRingTexture = function (p) {
    const tex = originalRing.apply(this, arguments), name = `${p?.id || ""} ${p?.name || ""}`;
    if (done.has(tex) || /saturn|ดาวเสาร์/i.test(name)) return tex;
    if (/jupiter|พฤหัส/i.test(name)) { done.add(tex); paintJupiterRing(tex); return tex; }
    done.add(tex);
    let seed = [...name].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    let alpha, bands;
    if (/jupiter|ดาวพฤหัส/i.test(name)) { alpha = 0.12; bands = [[0.3, 0.42]]; }
    else if (/uranus|ดาวยูเรนัส/i.test(name)) { alpha = 0.55; bands = [[0.34, 0.35], [0.42, 0.427], [0.5, 0.507], [0.66, 0.685]]; }
    else if (/neptune|ดาวเนปจูน/i.test(name)) { alpha = 0.35; bands = [[0.2, 0.26], [0.45, 0.458], [0.68, 0.692]]; }
    else {
      alpha = 0.25 + rand() * 0.6;
      bands = Array.from({ length: 1 + Math.floor(rand() * 4) }, () => { const a = rand() * 0.85; return [a, a + 0.01 + rand() * rand() * 0.35]; });
    }
    const c = tex.image;
    c.width = 2048; c.height = 4;
    const ctx = c.getContext("2d"), img = ctx.createImageData(2048, 4);
    const noise = (cells) => { const v = Array.from({ length: cells + 2 }, rand); return (t) => { const x = t * cells, i = Math.floor(x); return v[i] + (v[i + 1] - v[i]) * (x - i); }; };
    const wide = noise(14), mid = noise(90), fine = noise(520), hue = noise(9);
    const dusty = [150, 128, 108], icy = [226, 216, 200];
    for (let x = 0; x < 2048; x++) {
      const t = x / 2047;
      const inBand = bands.some(([a, b]) => t >= a && t <= Math.max(b, a + 0.004));
      const narrow = /uranus|neptune|ยูเรนัส|เนปจูน/i.test(name);
      let d = narrow ? (inBand ? 0.75 + 0.25 * fine(t) : 0.025) : (inBand ? 1 : 0.3) * Math.max(0, wide(t) * 1.1 + mid(t) * 0.6 + fine(t) * 0.5 - 0.6);
      d *= Math.min(1, t / 0.04, (1 - t) / 0.03);
      const k = hue(t), shade = 0.8 + 0.35 * fine(t);
      const px = [0, 1, 2].map((j) => (dusty[j] + (icy[j] - dusty[j]) * k) * shade);
      for (let y = 0; y < 4; y++) img.data.set([...px, 255 * Math.min(0.95, d * (0.55 + alpha))], (y * 2048 + x) * 4);
    }
    ctx.putImageData(img, 0, 0);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  // มุมมอง 2D ใช้พื้นผิวเดียวกับ 3D (ยกเว้นดาวในระบบสุริยะที่โหลดภาพจริง)
  const original2D = window.get2DPlanetSprite, sprites = new WeakMap();
  window.get2DPlanetSprite = function (p) {
    const name = String(p?.name || "").trim(), id = String(p?.id || "").trim();
    const map = window.get3DPlanetTexture(p).image;
    if (!map._real && MAPS.some(([re]) => re.test(name) || re.test(id))) return original2D.apply(this, arguments);
    if (sprites.has(map)) return sprites.get(map);
    const size = 256, half = (size - 1) / 2, radius = half - 1;
    const out = document.createElement("canvas");
    out.width = out.height = size;
    const octx = out.getContext("2d"), img = octx.createImageData(size, size);
    const src = map.getContext("2d").getImageData(0, 0, map.width, map.height).data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let dx = (x - half) / radius, dy = (half - y) / radius;
      const r = Math.hypot(dx, dy);
      if (r > 1.01) continue;
      if (r > 1) { dx /= r; dy /= r; }
      const dz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)), light = 0.68 + 0.35 * Math.pow(dz, 0.45);
      const u = Math.floor((0.75 + Math.atan2(dx, dz) / (Math.PI * 2)) * map.width) % map.width;
      const v = Math.min(map.height - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, dy))) / Math.PI) * map.height));
      const i = (v * map.width + u) * 4, o = (y * size + x) * 4;
      img.data.set([src[i] * light, src[i + 1] * light, src[i + 2] * light, r > 0.99 ? 255 * (1.01 - r) / 0.02 : 255], o);
    }
    octx.putImageData(img, 0, 0);
    sprites.set(map, out);
    return out;
  };

  // โลกตอนกลางคืน: ฝั่งที่หันหนีดาวฤกษ์ (อยู่ที่จุดกำเนิดของฉาก) มืดลง และเห็นแสงไฟเมืองจากภาพถ่ายดาวเทียม
  let lightsTex = null, specTex = null;
  // ภาพโลก 8K แบ่งเป็น 2 แผ่น (ซีกตะวันตก/ตะวันออก แผ่นละ 4096x4096) โหลดเมื่อกล้องเข้าใกล้โลก
  // ส่งเข้าการ์ดจอตรง ๆ ไม่ผ่าน canvas เพราะ iPad จำกัดขนาด canvas ; ถ้าโหลดไม่ได้ ใช้ภาพ 4K ต่อไป
  const tileU = { hzTileW: { value: null }, hzTileE: { value: null }, hzTileOn: { value: 0 } };
  let tilesAsked = false;
  function loadTiles() {
    if (tilesAsked) return;
    tilesAsked = true;
    let left = 2;
    for (const [key, file] of [["hzTileW", "west"], ["hzTileE", "east"]]) {
      new THREE.TextureLoader().load(`textures/tex_earth_${file}.jpg?v=1`, (t) => {
        t.anisotropy = 8; tileU[key].value = t;
        if (!--left) tileU.hzTileOn.value = 1;
      });
    }
  }
  window.HZNight = function (mesh, p, clouds) {
    // เมื่อเข้าใกล้ดาว: เปลี่ยนเป็นภาพความละเอียดสูง และคำนวณว่าดาวฤกษ์ถูกดาวดวงนี้บังแค่ไหน
    if (!clouds && !mesh.userData.hzVis) {
      const vis = (mesh.userData.hzVis = { value: 1 }), before = mesh.onBeforeRender;
      const P = new THREE.Vector3(), C = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), S = new THREE.Vector3();
      mesh.onBeforeRender = function (renderer, scene, camera) {
        before.apply(this, arguments);
        P.setFromMatrixPosition(mesh.matrixWorld); C.setFromMatrixPosition(camera.matrixWorld);
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        const R = mesh.geometry.boundingSphere.radius * S.setFromMatrixScale(mesh.matrixWorld).x, d = P.distanceTo(C);
        const map = mesh.material.map;
        if (map && map.hzHi && d < R * 9) map.hzHi();
        if (mesh.userData.hzEarth && d < R * 9) loadTiles();
        const alpha = Math.asin(Math.min(0.999, R / d)), theta = a.copy(C).negate().angleTo(b.copy(P).sub(C));
        const t = Math.max(0, Math.min(1, (theta - alpha) / Math.max(0.07, alpha * 0.2)));
        vis.value = C.length() < d ? 1 : t * t * (3 - 2 * t);
      };
    }
    if (![p?.name, p?.id].some((t) => /\bearth\b|^โลก( |$)/i.test(String(t || "").trim()))) return;
    const m = mesh.material;
    if (!clouds) {
      mesh.userData.hzEarth = true;
      if (!lightsTex) lightsTex = new THREE.TextureLoader().load(CDN + "earth_lights_2048.png");
      m.emissiveMap = lightsTex;
      m.emissive.set(0xffd7a0);
      m.emissiveIntensity = 1.7;
    }
    m.onBeforeCompile = (sh) => {
      sh.uniforms.hzReal = { get value() { return mesh.userData.hzReal || (typeof realisticLighting !== "undefined" && realisticLighting) ? 1 : 0; } };
      if (!specTex) specTex = new THREE.TextureLoader().load(CDN + "earth_specular_2048.jpg");
      sh.uniforms.hzSpecMap = { value: specTex };
      Object.assign(sh.uniforms, clouds ? { hzTileW: { value: null }, hzTileE: { value: null }, hzTileOn: { value: 0 } } : tileU);
      sh.uniforms.hzGround = { value: clouds ? 0 : 1 };
      sh.uniforms.hzVis = mesh.userData.hzVis || { value: 1 };
      sh.fragmentShader = `uniform float hzReal, hzGround, hzVis, hzTileOn; uniform sampler2D hzSpecMap, hzTileW, hzTileE;
        float hzHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float hzNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hzHash(i), hzHash(i + vec2(1.0, 0.0)), f.x), mix(hzHash(i + vec2(0.0, 1.0)), hzHash(i + vec2(1.0, 1.0)), f.x), f.y); }
        ` + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <map_fragment>", `#include <map_fragment>
          #ifdef USE_MAP
          if (hzTileOn > 0.5) { // อ่านทั้งสองแผ่นแล้วเลือก จึงไม่มีเส้นรอยต่อ
            vec3 hzHiW = texture2D(hzTileW, vec2(vUv.x * 2.0, vUv.y)).rgb;
            vec3 hzHiE = texture2D(hzTileE, vec2(vUv.x * 2.0 - 1.0, vUv.y)).rgb;
            diffuseColor.rgb = diffuse * mix(hzHiW, hzHiE, step(0.5, vUv.x));
          }
          #endif`)
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
          float hzSun = dot(normal, normalize((viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + vViewPosition));
          float hzDay = smoothstep(-0.12, 0.18, hzSun);
          reflectedLight.directDiffuse *= mix(0.012, 1.0, hzDay);
          reflectedLight.indirectDiffuse *= mix(0.012, 1.0, hzDay);
          reflectedLight.directSpecular *= hzDay;
          #ifdef USE_MAP
          // ผิวน้ำจาก specular map (ขาว = ทะเล) ; เมฆไม่สะท้อนแบบน้ำ
          // เกลี่ยขอบชายฝั่งด้วยการสุ่มอ่าน 5 จุด ไม่ให้เป็นขั้นบันได
          vec2 hzPx = vec2(1.0 / 2048.0, 1.0 / 1024.0);
          float hzMask = (texture2D(hzSpecMap, vUv).r * 2.0 + texture2D(hzSpecMap, vUv + hzPx).r + texture2D(hzSpecMap, vUv - hzPx).r
            + texture2D(hzSpecMap, vUv + vec2(hzPx.x, -hzPx.y)).r + texture2D(hzSpecMap, vUv - vec2(hzPx.x, -hzPx.y)).r) / 6.0;
          float hzSea = smoothstep(0.05, 0.75, hzMask) * hzGround;
          vec3 hzV = normalize(vViewPosition), hzL = normalize((viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + vViewPosition), hzHalf = normalize(hzL + hzV);
          float hzNH = max(dot(normal, hzHalf), 0.001);
          float hzTan = (1.0 - hzNH * hzNH) / (hzNH * hzNH);   // ความชันของผิวคลื่นที่ต้องใช้สะท้อนเข้ากล้อง
          // ลมสงบ/ลมแรงเป็นหย่อมกว้างแบบนุ่ม (ไม่มีเม็ดรบกวนระดับพิกเซล)
          float hzWind = hzNoise(vUv * vec2(23.0, 13.0)) * 0.6 + hzNoise(mat2(0.8, -0.6, 0.6, 0.8) * vUv * 41.0) * 0.4;
          float hzGlint = exp(-hzTan / mix(0.007, 0.02, hzWind)) * 0.22 + exp(-hzTan / 0.045) * 0.07 + exp(-hzTan / 0.2) * 0.012;
          hzGlint *= (0.85 + 0.3 * hzWind) * (1.0 + 3.0 * pow(1.0 - max(dot(hzV, hzHalf), 0.0), 5.0)); // Fresnel
          hzGlint *= hzVis; // ดาวฤกษ์ถูกบัง แสงสะท้อนหายตาม
          vec3 hzTint = mix(vec3(1.0, 0.55, 0.25), vec3(1.0, 0.9, 0.72), smoothstep(0.08, 0.5, hzSun));
          float hzSky = pow(1.0 - max(dot(normal, hzV), 0.0), 4.0);             // ท้องฟ้าสะท้อนบนน้ำบริเวณขอบดาว
          reflectedLight.directSpecular += (hzTint * hzGlint + vec3(0.25, 0.42, 0.7) * hzSky * 0.08) * hzSea * hzDay;
          #endif
          #ifdef USE_EMISSIVEMAP
          // ใช้เฉพาะจุดที่เป็นแสงไฟจริง พื้นหลังสีม่วงน้ำเงินของภาพไม่นำมาเรืองแสง
          totalEmissiveRadiance = emissive * smoothstep(0.22, 0.8, texture2D(emissiveMap, vUv).r) * (1.0 - smoothstep(-0.2, 0.08, hzSun));
          #endif
          #ifdef USE_MAP
          // แสงสลัวฝั่งกลางคืน: ป่าเป็นเขียวเข้มมาก ทะเลเป็นน้ำเงินเกือบดำ
          float hzLand = (1.0 - hzSea) * (1.0 - smoothstep(0.2, 0.6, diffuseColor.r)) * hzGround;
          totalEmissiveRadiance += (diffuseColor.rgb * mix(0.03, 0.13, hzGround) + vec3(0.016, 0.05, 0.018) * hzLand + vec3(0.005, 0.01, 0.026) * hzSea) * (1.0 - smoothstep(0.02, 0.3, hzSun));
          #endif
          // ม่านอากาศสีฟ้าบาง ๆ บนผิวดาว เข้มขึ้นเมื่อมองเฉียงเข้าหาขอบ
          float hzHaze = pow(1.0 - max(dot(normal, normalize(vViewPosition)), 0.0), 2.2) * 0.7 + 0.04;
          reflectedLight.directDiffuse *= 0.93 * (1.0 - 0.45 * hzHaze);
          reflectedLight.directSpecular *= 1.0 - 0.45 * hzHaze;
          totalEmissiveRadiance += vec3(0.11, 0.25, 0.5) * hzHaze * smoothstep(-0.05, 0.45, hzSun) * hzGround;
          if (hzReal < 0.5) {
            reflectedLight.directDiffuse = vec3(0.0);
            reflectedLight.directSpecular = vec3(0.0);
            reflectedLight.indirectDiffuse = diffuseColor.rgb;
            totalEmissiveRadiance = vec3(0.0);
          }`);
    };
    m.customProgramCacheKey = () => "hz-night3";
    m.dithering = true;
    m.needsUpdate = true;
  };

  const original = window.get3DPlanetTexture, ownMaps = new Map();
  window.get3DPlanetTexture = function (p) {
    const tex = original.apply(this, arguments);
    const name = String(p?.name || "").trim(), id = String(p?.id || "").trim();
    const key = [name, id].map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, "")).find((k) => Object.hasOwn(EXO, k));
    if (key && /^(sol)$/.test(String(p?.systemId || ""))) return paint(tex, key);
    const hit = MAPS.find(([re]) => re.test(name) || re.test(id));
    if (hit) return swap(tex, hit[1]);
    const style = autoStyle(p), own = [name, id, ...style].join("|");
    if (!ownMaps.has(own)) {
      const map = new THREE.CanvasTexture(document.createElement("canvas"));
      map.wrapS = tex.wrapS; map.wrapT = tex.wrapT; map.anisotropy = tex.anisotropy; map.encoding = tex.encoding;
      ownMaps.set(own, paint(map, name || id, style));
    }
    return ownMaps.get(own);
  };

  // สร้างลายผิวล่วงหน้าทีละนิด (ใช้ตอนทัวร์ เตรียมระบบถัดไป) pause() คืนการควบคุมให้เบราว์เซอร์วาดภาพ
  window.hzPrewarmPlanet = async (p, pause) => {
    const run = async (gen) => {
      let r = gen.next(), t0 = performance.now();
      while (!r.done) {
        if (performance.now() - t0 > 6) { if ((await pause()) === false) return null; t0 = performance.now(); }
        r = gen.next();
      }
      return r.value;
    };
    const base = await run(planetTextureSteps(p)), name = String(p?.name || "").trim(), id = String(p?.id || "").trim();
    if (!base || MAPS.some(([re]) => re.test(name) || re.test(id)) || (await pause()) === false) return;
    const build = async (style, q = p) => {
      const name = String(q?.name || "").trim(), id = String(q?.id || "").trim(), own = [name, id, ...style].join("|");
      if (ownMaps.has(own)) return;
      const map = new THREE.CanvasTexture(document.createElement("canvas"));
      map.wrapS = base.wrapS; map.wrapT = base.wrapT; map.anisotropy = base.anisotropy; map.encoding = base.encoding;
      if ((await run(paintSteps(map, name || id, style))) && !ownMaps.has(own)) ownMaps.set(own, map);
    };
    // ลายชุดแรกใช้สำหรับดูดสีเฉลี่ย ต้องเตรียมก่อน ไม่งั้น autoStyle จะวาดรวดเดียวจนภาพค้าง
    // ตัวดูดสีอาจส่งวัตถุดาวคนละตัวกับ p จึงดักดูก่อนว่าส่งตัวไหน
    let sampled = p, first;
    const real = window.get3DPlanetTexture, blank = document.createElement("canvas");
    window.get3DPlanetTexture = (q) => { sampled = q; return { image: blank }; };
    blank.width = blank.height = 1;
    try { autoStyle(p); } finally { window.get3DPlanetTexture = real; }
    window.hzSampling = true;
    try { first = autoStyle(sampled); } finally { window.hzSampling = false; }
    await build(first, sampled);
    if ((await pause()) === false) return;
    await build(autoStyle(p));
  };

  const clouds = window.get3DEarthCloudTexture;
  window.get3DEarthCloudTexture = function () {
    return swap(clouds.apply(this, arguments), "textures/tex_earth_clouds.webp?v=1");
  };
})();

// ชั้นบรรยากาศเรืองแสงรอบดาว และแสงแฟลร์เลนส์ (เป็นภาพจำลองตามชนิดของดาว)
(() => {
  const planets = new Set(), lights = new WeakMap();
  const lightOf = (scene) => {
    let l = lights.get(scene);
    if (!l) { scene.traverse((o) => { if (!l && o.isPointLight) l = o; }); if (l) lights.set(scene, l); }
    return l;
  };
  // [สีชั้นนอก, สีชั้นล่าง, สีตอนแสงเฉียงช่วงรุ่ง/พลบ, ความหนา (เท่าของรัศมี), ความเข้ม]
  const AIR = {
    earth: [0x4f9dff, 0xbfe0ff, 0xff6a2a, 0.014, 1.0], venus: [0xf0d9a0, 0xfff1cc, 0xffa24a, 0.022, 0.95],
    mars: [0xc98a66, 0xe8b896, 0x6f9cff, 0.009, 0.6], jupiter: [0x6f9cf0, 0xc9dcfb, 0x7f9ad8, 0.012, 0.8],
    saturn: [0x78a4f2, 0xd2e2fb, 0x88a4d8, 0.014, 0.75], uranus: [0x7fe0ea, 0xc8f4f6, 0x9fd8c8, 0.016, 0.85],
    neptune: [0x4f86ff, 0x9cc4ff, 0x8a9cff, 0.016, 0.9],
    // ดาวนอกระบบ: สีประมาณจากชนิดและอุณหภูมิ (ภาพจำลอง ไม่ใช่สีที่ถ่ายได้จริง)
    gasClear: [0x3f74d8, 0x8fb4ee, 0x6f86c8, 0.016, 0.85],   // 350-900 K ไม่มีเมฆหนา กระเจิงแสงได้สีน้ำเงิน
    gasHot: [0x52648c, 0x8d93a8, 0x6a6880, 0.014, 0.7],      // 900-1400 K โซเดียม/โพแทสเซียมดูดกลืนแสง โทนเทาเข้ม
    gasUltra: [0x9a9ca6, 0xd8d6d2, 0x8f7f74, 0.016, 0.65],   // 1400 K ขึ้นไป เมฆแร่ซิลิเกต โทนเทาขาว
    haze: [0xc9c4ae, 0xe6e0cc, 0xa89c84, 0.014, 0.7],        // มินิเนปจูนร้อน หมอกควันขาวอมเหลือง
    methane: [0x5fc2d8, 0xc2ecee, 0x8fc4c0, 0.016, 0.85],    // เย็นพอให้มีมีเทน ฟ้าอมเขียว
    rockVapor: [0x8a6a55, 0xb89478, 0x5c4a42, 0.006, 0.45],  // ดาวลาวา ไอหินบางมาก
    carbon: [0x8c5f42, 0xb98a5e, 0x4a3a34, 0.011, 0.65],     // บรรยากาศคาร์บอนสูง ส้มน้ำตาลทองแดง
  };
  // ดาวที่มีผลตรวจองค์ประกอบจากงานวิจัย (55 Cnc e ยังไม่เป็นข้อยุติ)
  const KNOWN = [[/^k2-18 b$/i, "methane"], [/^55 cnc e$/i, "carbon"]];
  const kind = (p) => {
    const n = `${p?.name || ""}`.trim();
    const solar = [["earth", /^(earth|โลก)( |$)/i], ["venus", /^(venus|ดาวศุกร์)/i], ["mars", /^(mars|ดาวอังคาร)/i], ["jupiter", /^(jupiter|ดาวพฤหัส)/i],
      ["saturn", /^(saturn|ดาวเสาร์)/i], ["uranus", /^(uranus|ดาวยูเรนัส)/i], ["neptune", /^(neptune|ดาวเนปจูน)/i]].find(([, re]) => re.test(n));
    if (solar) return solar[0];
    if (/^(mercury|ดาวพุธ|moon|ดวงจันทร์)/i.test(n)) return null;
    const known = KNOWN.find(([re]) => re.test(n));
    if (known) return known[1];
    const c = window.analyzePlanetComposition?.(p);
    if (!c) return null;
    if (/lava/.test(c.biome)) return "rockVapor";
    if (/gas|jupiter/.test(c.biome)) return c.tempK < 200 ? "saturn" : c.tempK < 350 ? "jupiter" : c.tempK < 900 ? "gasClear" : c.tempK < 1400 ? "gasHot" : "gasUltra";
    if (/ice_giant/.test(c.biome)) return c.tempK < 90 ? "uranus" : c.tempK < 260 ? "neptune" : c.tempK < 800 ? "methane" : "haze";
    if (/saturn|uranus|neptune|venus/.test(c.biome)) return c.biome;
    return null; // ดาวหินที่ไม่มีข้อมูลบรรยากาศ ไม่ใส่
  };

  function addAir(mesh, p) {
    planets.add(mesh);
    const air = AIR[kind(p)], R = mesh.geometry?.parameters?.radius;
    if (!air || !R) return;
    const [outer, inner, dusk, thick, power] = air;
    const u = { hzCam: { value: new THREE.Vector3() }, hzSun: { value: new THREE.Vector3(1, 0, 0) }, hzR: { value: R }, hzH: { value: R * thick },
      cOut: { value: new THREE.Color(outer) }, cIn: { value: new THREE.Color(inner) }, cDusk: { value: new THREE.Color(dusk) }, hzP: { value: power } };
    const shell = new THREE.Mesh(new THREE.SphereGeometry(R * (1 + thick * 5), 64, 48), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      // คำนวณในพิกัดของตัวดาวเอง ชั้นบรรยากาศจึงแป้นและเอียงตามดาวพอดี
      vertexShader: "varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 hzCam, hzSun, cOut, cIn, cDusk; uniform float hzR, hzH, hzP; varying vec3 w;
        void main(){
          vec3 d = normalize(w - hzCam);
          vec3 q = w - d * dot(w, d);                  // จุดบนแนวมองที่ใกล้ศูนย์กลางดาวที่สุด (คิดจาก w เพื่อไม่ให้สั่นเมื่อกล้องอยู่ไกล)
          float h = (length(q) - hzR) / hzH;           // ความสูงเหนือผิว หน่วยเป็นความหนาชั้นบรรยากาศ
          float a = h > 0.0 ? exp(-h * 1.1) : pow(clamp(1.0 + h * hzH / hzR, 0.0, 1.0), 14.0);
          vec3 n = h > 0.0 ? normalize(q) : normalize(q - d * sqrt(max(0.0, hzR * hzR - dot(q, q))));
          float s = dot(n, hzSun);
          float day = smoothstep(-0.1, 0.3, s), tw = exp(-s * s / 0.005);   // สีสนธยาแคบ ๆ ตรงรอยต่อกลางวัน-กลางคืนเท่านั้น
          vec3 col = mix(cIn, cOut, smoothstep(0.2, 1.8, h));
          col = mix(col, cDusk, tw * (1.0 - smoothstep(0.5, 1.6, h)));
          gl_FragColor = vec4(col, clamp(a * (day + tw * 0.25) * hzP, 0.0, 1.0));
        }`,
    }));
    shell.raycast = () => {};
    const inv = new THREE.Matrix4();
    shell.onBeforeRender = (r, scene, camera) => {
      inv.copy(shell.matrixWorld).invert();
      u.hzCam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv);
      const l = lightOf(scene);
      if (l) u.hzSun.value.setFromMatrixPosition(l.matrixWorld).applyMatrix4(inv).normalize();
    };
    mesh.add(shell);
  }
  const night = window.HZNight;
  window.HZNight = function (mesh, p, clouds) {
    night.apply(this, arguments);
    if (!clouds) addAir(mesh, p);
  };

  // แสงแฟลร์เมื่อกล้องส่องเห็นดาวฤกษ์ (ใช้ในโหมดผู้ชมและทัวร์)
  window.HZFlare = function (scene, starRadius) {
    const u = { sun: { value: new THREE.Vector2() }, asp: { value: 1 }, k: { value: 0 } };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform vec2 sun; uniform float asp, k; varying vec2 v;
        float spot(vec2 p, float at, float r){ float d = length(p - sun * vec2(asp, 1.0) * at); return smoothstep(r, r * 0.75, d) * (0.35 + 0.65 * smoothstep(r * 0.2, r, d)); }
        void main(){
          vec2 p = v * vec2(asp, 1.0), q = p - sun * vec2(asp, 1.0);
          float d = length(q), a = atan(q.y, q.x);
          vec3 c = vec3(1.0, 0.86, 0.66) * (0.12 * exp(-d * 9.0) + 0.04 * exp(-d * 2.5));
          c += vec3(1.0, 0.94, 0.85) * pow(abs(cos(a * 2.0)), 400.0) * exp(-d * 14.0) * 0.18;   // แฉกสั้นบาง ๆ
          c += vec3(0.3, 0.6, 1.0) * spot(p, 0.45, 0.05) * 0.05 + vec3(0.4, 1.0, 0.6) * spot(p, -0.2, 0.09) * 0.035;
          c += vec3(1.0, 0.55, 0.25) * spot(p, -0.55, 0.035) * 0.07 + vec3(0.7, 0.45, 1.0) * spot(p, -0.95, 0.16) * 0.05;
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(c * k, 1.0);
        }`,
    }));
    quad.frustumCulled = false; quad.renderOrder = 1000; quad.raycast = () => {};
    const sun = new THREE.Vector3(), cam = new THREE.Vector3(), dir = new THREE.Vector3(), c = new THREE.Vector3(), s = new THREE.Vector3(), ndc = new THREE.Vector3();
    quad.onBeforeRender = (r, sc, camera) => {
      const l = lightOf(sc);
      let want = 0;
      if (l) {
        sun.setFromMatrixPosition(l.matrixWorld); cam.setFromMatrixPosition(camera.matrixWorld);
        ndc.copy(sun).applyMatrix4(camera.matrixWorldInverse);
        if (ndc.z < 0) {
          ndc.applyMatrix4(camera.projectionMatrix);
          u.sun.value.set(ndc.x, ndc.y);
          want = Math.max(0, Math.min(1, (1.35 - Math.max(Math.abs(ndc.x), Math.abs(ndc.y))) / 0.45));
          const dist = dir.copy(sun).sub(cam).length();
          dir.divideScalar(dist || 1);
          const R = starRadius ? starRadius() : 0; // ใกล้ดาวมากแล้วไม่ต้องมีแสงสะท้อน
          if (R > 0) want *= Math.max(0, Math.min(1, (dist / R - 12) / 30));
          planets.forEach((m) => {
            let root = m; while (root.parent) root = root.parent;
            if (root !== sc) return;
            c.setFromMatrixPosition(m.matrixWorld).sub(cam);
            const along = c.dot(dir), rad = m.geometry.parameters.radius * s.setFromMatrixScale(m.matrixWorld).x;
            if (along > 0 && along < dist) want *= Math.max(0, Math.min(1, (Math.sqrt(Math.max(0, c.lengthSq() - along * along)) / rad - 0.97) / 0.08));
          });
        }
      }
      u.k.value += (want - u.k.value) * 0.2; // ค่อย ๆ สว่างและจาง
      u.asp.value = camera.aspect || 1;
    };
    scene.add(quad);
  };
})();
