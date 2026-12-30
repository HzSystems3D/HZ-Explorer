// ภาพพื้นผิวจริงของระบบสุริยะ (โหลดหลัง engine.js) ถ้าโหลดไม่ได้ ใช้ภาพที่เจนเหมือนเดิม
(function () {
  const CDN = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/";
  // ภาพจาก Solar System Scope (CC BY 4.0) ผ่าน Wikimedia Commons และ three.js
  const MAPS = [
    [/\bearth\b|^โลก( |$)/i, CDN + "earth_atmos_2048.jpg"],
    [/\bmoon\b|^ดวงจันทร์( |$)/i, CDN + "moon_1024.jpg"],
    [/\bmercury\b|ดาวพุธ/i, "https://upload.wikimedia.org/wikipedia/commons/9/92/Solarsystemscope_texture_2k_mercury.jpg"],
    [/\bvenus\b|ดาวศุกร์/i, "https://upload.wikimedia.org/wikipedia/commons/6/63/Solarsystemscope_texture_2k_venus_atmosphere.jpg"],
    [/\bmars\b|ดาวอังคาร/i, "https://upload.wikimedia.org/wikipedia/commons/4/46/Solarsystemscope_texture_2k_mars.jpg"],
    [/\bjupiter\b|ดาวพฤหัส/i, "https://upload.wikimedia.org/wikipedia/commons/b/be/Solarsystemscope_texture_2k_jupiter.jpg"],
    [/\bsaturn\b|ดาวเสาร์/i, "https://upload.wikimedia.org/wikipedia/commons/e/ea/Solarsystemscope_texture_2k_saturn.jpg"],
    [/\bneptune\b|ดาวเนปจูน/i, "https://upload.wikimedia.org/wikipedia/commons/1/1e/Solarsystemscope_texture_2k_neptune.jpg"]
  ];
  const done = new WeakSet();

  // วาดภาพจริงทับ canvas เดิม วัสดุที่ใช้ texture นี้จะอัปเดตเอง
  function swap(tex, url) {
    if (done.has(tex)) return tex;
    done.add(tex);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = tex.image;
      c.width = img.width; c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      c._real = true;
try { const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height), q = d.data; // เพิ่มคอนทราสต์ให้เห็นลายชัดขึ้น
for (let i = 0; i < q.length; i++) if (i % 4 < 3) q[i] = (q[i] - 128) * 1.2 + 122; g.putImageData(d, 0, 0); } catch (e) {}
try { const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height), q = d.data; // เพิ่มคอนทราสต์ให้เห็นลายชัดขึ้น
for (let i = 0; i < q.length; i++) if (i % 4 < 3) q[i] = (q[i] - 128) * 1.2 + 122; g.putImageData(d, 0, 0); } catch (e) {}
      tex.dispose();
      tex.needsUpdate = true;
    };
    img.src = url;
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

  function paint(tex, key, style) {
    if (done.has(tex)) return tex;
    done.add(tex);
    const [type, ...hex] = dryStyle(style || EXO[key], key), col = hex.map((h) => h && [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    const c = tex.image, W = c.width = 512, H = c.height = 256, ctx = c.getContext("2d"), img = ctx.createImageData(W, H);
    const seed = [...key].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 97;
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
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
    const c = tex.image, ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    for (const [a, b] of bands) {
      ctx.fillStyle = `rgba(200,190,175,${alpha})`;
      ctx.fillRect(a * c.width, 0, Math.max(2, (b - a) * c.width), c.height);
    }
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
  let lightsTex = null;
  window.HZNight = function (mesh, p, clouds) {
    if (![p?.name, p?.id].some((t) => /\bearth\b|^โลก( |$)/i.test(String(t || "").trim()))) return;
    const m = mesh.material;
    if (!clouds) {
      if (!lightsTex) lightsTex = new THREE.TextureLoader().load(CDN + "earth_lights_2048.png");
      m.emissiveMap = lightsTex;
      m.emissive.set(0xffd7a0);
      m.emissiveIntensity = 1.7;
    }
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
          float hzSun = dot(normal, normalize((viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + vViewPosition));
          float hzDay = smoothstep(-0.18, 0.18, hzSun);
          reflectedLight.directDiffuse *= mix(0.07, 1.0, hzDay);
          reflectedLight.indirectDiffuse *= mix(0.07, 1.0, hzDay);
          reflectedLight.directSpecular *= hzDay;
          #ifdef USE_EMISSIVEMAP
          // ใช้เฉพาะจุดที่เป็นแสงไฟจริง พื้นหลังสีม่วงน้ำเงินของภาพไม่นำมาเรืองแสง
          totalEmissiveRadiance = emissive * smoothstep(0.22, 0.8, texture2D(emissiveMap, vUv).r) * (1.0 - smoothstep(-0.2, 0.08, hzSun));
          #endif`);
    };
    m.customProgramCacheKey = () => "hz-night";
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

  const clouds = window.get3DEarthCloudTexture;
  window.get3DEarthCloudTexture = function () {
    return swap(clouds.apply(this, arguments), CDN + "earth_clouds_1024.png");
  };
})();
