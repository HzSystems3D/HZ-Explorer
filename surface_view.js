// ============================================================================
// SURFACE VIEW MODE — Data-driven planetary surface explorer (Synced)
// Reads NASA_COLAB_SYSTEMS / planet & star metadata + inverse-square flux
// ============================================================================
(function () {
  "use strict";

  const AU_KM = 149597870.7;
  const R_SUN_KM = 695700;
  const T_SUN = 5778;

  let surfaceActive = false;
  let surfaceRenderer = null;
  let surfaceScene = null;
  let surfaceCamera = null;
  let surfaceCanvas = null;
  let surfaceAnimId = null;

  let lookYaw = 0;
  let lookPitch = 0.12;
  let isDragging = false;
  let lastPointer = { x: 0, y: 0 };
  const keysPressed = new Set();

  let clouds = [];
  let dustParticles = null;
  let rainParticles = null;
  let trees = [];
  let props = [];
  let waveMesh = null;
  let stormBands = [];
  let windOffset = 0;
  let currentProfile = null;
  let dayTick = null;
  let currentGroundMesh = null;
  let villageLights = null;
  let boundLookCleanup = null;

  // --------------------------------------------------------------------------
  // 1. Data Sync Helpers (nasa_data.js + engine.js globals)
  // --------------------------------------------------------------------------
  function syncSystemAndPlanet(planet, sys) {
    const catalog = window.NASA_COLAB_SYSTEMS || {};
    let resolvedSys = sys || window.currentSystem || window.activeSystem || null;

    if (!resolvedSys && planet?.id) {
      for (const key of Object.keys(catalog)) {
        const candidate = catalog[key];
        if (candidate?.planets?.some((p) => p.id === planet.id || p.name === planet.name)) {
          resolvedSys = candidate;
          break;
        }
      }
    }

    let resolvedPlanet = planet || {};
    if (resolvedSys?.planets && planet) {
      const matched = resolvedSys.planets.find(
        (p) => (planet.id && p.id === planet.id) || (planet.name && p.name === planet.name)
      );
      if (matched) {
        resolvedPlanet = Object.assign({}, matched, planet);
      }
    }

    return { planet: resolvedPlanet, sys: resolvedSys };
  }

  function parseNumber(val, fallback) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (!val) return fallback;
    const m = String(val).replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : fallback;
  }

  function parseLuminositySolar(star) {
    if (!star) return null;
    if (typeof star.luminositySolar === "number" && Number.isFinite(star.luminositySolar)) {
      return star.luminositySolar;
    }
    if (typeof star.desc === "string") {
      const m = star.desc.match(/([\d.]+)\s*L☉/i);
      if (m) return parseFloat(m[1]);
    }
    return null;
  }

  function tempToSpectralColor(tempK, fallbackHex) {
    if (!Number.isFinite(tempK) || tempK <= 0) return fallbackHex || "#ffbe33";
    if (tempK >= 30000) return "#9bb0ff";
    if (tempK >= 10000) return "#cad7ff";
    if (tempK >= 7500)  return "#f8f7ff";
    if (tempK >= 6000)  return "#fff4ea";
    if (tempK >= 5200)  return "#ffd2a1";
    if (tempK >= 3700)  return "#ffcc6f";
    return "#ff6b3d";
  }

  function inferBiomeFromData(planet, sys) {
    // ดาวร้อนจัดขนาดเล็ก (เช่น 55 Cnc e) ให้เป็นดาวลาวา ไม่ใช่ดาวยักษ์
    if (parseNumber(planet?.temp, 0) >= 1100 && parseNumber(planet?.realRadiusEarth ?? planet?.radius, 99) < 3.5) return "lava";
    if (typeof analyzePlanetComposition === "function") {
      const comp = analyzePlanetComposition(planet);
      if (comp?.biome) return comp.biome;
    }

    const name = String(planet?.name || planet?.id || "").toLowerCase();
    const radiusEarth = parseNumber(planet?.realRadiusEarth ?? planet?.radius, 1);
    const tempK = parseNumber(planet?.temp, 288);

    if (name === "earth" || name.includes("โลก")) return "earth";
    if (name.includes("mars") || name.includes("อังคาร")) return "mars";
    if (name.includes("venus") || name.includes("ศุกร์")) return "venus";
    if (name.includes("mercury") || name.includes("พุธ") || name === "moon") return "cratered";
    if (name.includes("jupiter") || name.includes("พฤหัส")) return "jupiter";
    if (name.includes("saturn") || name.includes("เสาร์")) return "saturn";
    if (name.includes("uranus") || name.includes("ยูเรนัส")) return "uranus";
    if (name.includes("neptune") || name.includes("เนปจูน")) return "neptune";

    if (radiusEarth >= 6.5) {
      return tempK < 180 ? "ice_giant" : "gas_giant";
    }
    if (tempK >= 1100) return "lava";
    if (tempK < 190) return "ice_world";
    if (planet?.hasRing && radiusEarth >= 4) return "gas_giant";
    if (radiusEarth >= 0.85 && radiusEarth <= 1.6 && tempK >= 255 && tempK <= 325 && !planet?.hasRing) {
      return "ocean_world";
    }
    if (tempK > 450) return "arid_terran";
    return "rocky";
  }

  function resolveAU(planet, sys) {
    if (typeof planet?._resolvedAU === "number" && planet._resolvedAU > 0) return planet._resolvedAU;
    if (typeof resolvePlanetAU === "function" && sys) {
      const au = resolvePlanetAU(sys, planet);
      if (typeof au === "number" && au > 0) return au;
    }
    const direct = parseNumber(planet?.realDistAU, NaN);
    if (Number.isFinite(direct) && direct > 0) return direct;
    if (sys?.realAuScale && planet?.dist) return planet.dist / sys.realAuScale;
    return 1.0;
  }

  // --------------------------------------------------------------------------
  // 2. Physics & Surface Profile Builder
  // --------------------------------------------------------------------------
  function getSurfaceProfile(rawPlanet, rawSys) {
    const { planet, sys } = syncSystemAndPlanet(rawPlanet, rawSys);
    let biome = inferBiomeFromData(planet, sys);
    const isEarth = biome === "earth";
    const orbitAU = resolveAU(planet, sys), orbitDays = parseNumber(planet?.periodDays, 0);
    const tidalLocked = (orbitAU > 0 && orbitAU <= (parseNumber(sys?.star?.temp, 5778) < 5000 ? 0.25 : 0.15)) || (orbitDays > 0 && orbitDays <= 35);

    const au = Math.max(0.004, resolveAU(planet, sys));
    const star = sys?.star || {};
    const starTemp = parseNumber(star.temp, 5778);
    const spectralColor = tempToSpectralColor(starTemp, star.color || "#ffbe33");
    const starColor = blendHex(spectralColor, star.color || spectralColor, 0.35);

    const starRadiusSolar = Math.max(0.05, parseNumber(star.realRadiusSolar, 1.0));
    const lumFromData = parseLuminositySolar(star);
    const relLuminosity = lumFromData !== null
      ? Math.max(0.0001, lumFromData)
      : Math.max(0.0001, Math.pow(starRadiusSolar, 2) * Math.pow(starTemp / T_SUN, 4));

    // True inverse-square irradiance relative to Earth at 1 AU around Sun (1 L_sun)
    // Neptune (~30 AU) -> ~1/900 of Earth's sunlight
    const irradianceRatio = relLuminosity / (au * au);
    // ประมาณ: ดาวหินเล็กที่รับแสงมากมักเสียบรรยากาศ
    if (biome === "rocky" && irradianceRatio > 4 && parseNumber(planet?.realRadiusEarth ?? planet?.radius, 1) <= 1.6) biome = "cratered";

    // Angular diameter of star in degrees (2 * atan(R / d))
    const starRadiusKm = starRadiusSolar * R_SUN_KM;
    const distKm = au * AU_KM;
    const angularRadius = Math.atan(starRadiusKm / distKm);
    const angularDiameterDeg = angularRadius * 2 * (180 / Math.PI);

    const planetTempK = parseNumber(planet?.temp, biome === "cratered" ? 440 : 288);
    const planetColor = planet?.color || null;

    const baseProfiles = {
      earth:           { ground: "#3d6e2c", secondary: "#595449", sky: "#3b82dc", skyHorizon: "#a9d4f8", atmosphere: "N2/O2",     solid: true,  oceanOnly: false, hasTrees: true,  hasWaves: true,  hasClouds: true,  hasDust: false, hasRain: false, hasStorm: false, hasCraters: false, wind: 0.45, terrainAmp: 3.4 },
      ocean_world:     { ground: "#0b3554", secondary: "#114d75", sky: "#2f6db8", skyHorizon: "#7fb2e3", atmosphere: "H2O",       solid: true,  oceanOnly: true,  hasTrees: false, hasWaves: true,  hasClouds: true,  hasDust: false, hasRain: true,  hasStorm: false, hasCraters: false, wind: 0.75, terrainAmp: 0.0 },
      tundra_world:    { ground: "#8d9296", secondary: "#c9d6df", sky: "#6f8aa6", skyHorizon: "#c3d2df", atmosphere: "thin", solid: true, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true, hasDust: false, hasCraters: true, wind: 0.4 },
      temperate_rocky: { ground: "#635c52", secondary: "#47433d", sky: "#6286ab", skyHorizon: "#b3c7db", atmosphere: "thin",      solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: false, hasCraters: true,  wind: 0.35, terrainAmp: 4.5 },
      arid_terran:     { ground: "#966137", secondary: "#6e4324", sky: "#b59163", skyHorizon: "#dec097", atmosphere: "dust",      solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: false, hasDust: true,  hasRain: false, hasStorm: false, hasCraters: true,  wind: 0.95, terrainAmp: 5.4 },
      mars:            { ground: "#944326", secondary: "#5e2b1a", sky: "#b57054", skyHorizon: "#dfa48a", atmosphere: "CO2 thin",  solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: false, hasDust: true,  hasRain: false, hasStorm: false, hasCraters: true,  wind: 1.15, terrainAmp: 5.0 },
      venus:           { ground: "#8f562b", secondary: "#5e381c", sky: "#bf8437", skyHorizon: "#e3b166", atmosphere: "CO2 thick", solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: false, hasCraters: false, wind: 0.35, terrainAmp: 3.2 },
      cratered:        { ground: "#6e6d73", secondary: "#46454a", sky: "#020306", skyHorizon: "#0c0e14", atmosphere: "none",      solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: false, hasDust: false, hasRain: false, hasStorm: false, hasCraters: true,  wind: 0.0,  terrainAmp: 4.6 },
      rocky:           { ground: "#635549", secondary: "#423932", sky: "#4b647d", skyHorizon: "#859cb3", atmosphere: "thin",      solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: false, hasDust: true,  hasRain: false, hasStorm: false, hasCraters: true,  wind: 0.4,  terrainAmp: 5.0 },
      ice_world:       { ground: "#b6cedc", secondary: "#7f9fb3", sky: "#8fb3cc", skyHorizon: "#cfe3f0", atmosphere: "thin",      solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: false, hasRain: false, hasStorm: false, hasCraters: true,  wind: 0.45, terrainAmp: 3.9 },
      lava:            { ground: "#361613", secondary: "#7a2414", sky: "#3b130e", skyHorizon: "#943218", atmosphere: "hot",       solid: true,  oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: false, hasDust: true,  hasRain: false, hasStorm: false, hasCraters: true,  wind: 0.6,  terrainAmp: 5.8 },
      jupiter:         { ground: "#a87446", secondary: "#c99e6b", sky: "#c49660", skyHorizon: "#e3bf92", atmosphere: "H/He",      solid: false, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: true,  hasCraters: false, wind: 1.6,  terrainAmp: 0.0 },
      gas_giant:       { ground: "#996d42", secondary: "#bd9364", sky: "#b58a5b", skyHorizon: "#d9b589", atmosphere: "H/He",      solid: false, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: true,  hasCraters: false, wind: 1.4,  terrainAmp: 0.0 },
      saturn:          { ground: "#bfa069", secondary: "#d9c293", sky: "#d1b786", skyHorizon: "#ebd9b7", atmosphere: "H/He",      solid: false, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: true,  hasCraters: false, wind: 1.3,  terrainAmp: 0.0 },
      uranus:          { ground: "#57a6c2", secondary: "#84c4d9", sky: "#68b0c9", skyHorizon: "#a6d6e6", atmosphere: "H/He/CH4",  solid: false, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: true,  hasCraters: false, wind: 1.0,  terrainAmp: 0.0 },
      neptune:         { ground: "#234285", secondary: "#3b65bd", sky: "#264e99", skyHorizon: "#5379bf", atmosphere: "H/He/CH4",  solid: false, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: true,  hasCraters: false, wind: 1.15, terrainAmp: 0.0 },
      ice_giant:       { ground: "#386b99", secondary: "#6394bf", sky: "#4279a8", skyHorizon: "#7faed1", atmosphere: "H/He/CH4",  solid: false, oceanOnly: false, hasTrees: false, hasWaves: false, hasClouds: true,  hasDust: true,  hasRain: false, hasStorm: true,  hasCraters: false, wind: 1.05, terrainAmp: 0.0 }
    };

    if (biome === "ocean_world" && !isEarth) biome = "rocky"; // ไม่มีข้อมูลยืนยันมหาสมุทร
    const base = Object.assign({}, baseProfiles[biome] || baseProfiles.rocky);

    // Blend with planet's own composition color for exoplanets/custom bodies
    if (!isEarth && biome !== "cratered" && biome !== "ice_world" && biome !== "tundra_world" && planetColor && /^#[0-9a-f]{6}$/i.test(planetColor)) {
      if (!base.solid) base.ground = blendHex(base.ground, planetColor, 0.35);
      if (!base.solid) {
        base.sky = blendHex(base.sky, planetColor, 0.35);
        base.skyHorizon = blendHex(base.skyHorizon, planetColor, 0.25);
      }
    }

    if (!isEarth && window.HZSoil && ["rocky", "temperate_rocky", "arid_terran", "tundra_world"].includes(biome)) {
      const soil = window.HZSoil(planet?.name || planet?.id || biome);
      base.ground = soil[1]; base.secondary = soil[0];
    }

    // Tint sky subtly by star spectrum (only when atmosphere exists)
    let sky = base.sky;
    let skyHorizon = base.skyHorizon;
    if (base.atmosphere !== "none") {
      if (starTemp > 6500) {
        sky = blendHex(sky, "#9ec5ff", 0.22);
        skyHorizon = blendHex(skyHorizon, "#cfe3ff", 0.16);
      } else if (starTemp < 3800) {
        sky = blendHex(sky, "#9e4733", 0.3);
        skyHorizon = blendHex(skyHorizon, "#d98d73", 0.22);
      } else if (starTemp < 5200) {
        sky = blendHex(sky, "#c47c45", 0.16);
        skyHorizon = blendHex(skyHorizon, "#e3be96", 0.14);
      }
    }

    // True inverse-square light scale with perceptual floor so distant worlds aren't pitch black
    // Example: Earth (1.0) -> 1.0, Mercury (~0.15 AU) -> ~44x (clamped for HDR), Neptune (~30 AU) -> ~0.0011 (dimmed strongly)
    const rawLightScale = irradianceRatio;
    // แสงบนพื้นผิว: พลังงานจากดาวฤกษ์ (ขนาด อุณหภูมิ ระยะห่าง) × การส่องผ่านชั้นบรรยากาศตามองค์ประกอบ
    const air = { "none": [1.0, 0.35], "thin": [0.92, 0.7], "CO2 thin": [0.9, 0.7], "N2/O2": [0.8, 1.0], "H2O": [0.72, 1.0],
      "dust": [0.65, 1.0], "hot": [0.45, 0.9], "CO2 thick": [0.25, 1.15], "H/He": [0.55, 1.0], "H/He/CH4": [0.5, 1.0] }[base.atmosphere] || [0.85, 0.8];
    const directLightIntensity = Math.max(0.05, Math.min(2.4, 1.35 * Math.pow(irradianceRatio, 0.3))) * air[0];
    const ambientLightIntensity = Math.max(0.1, Math.min(0.75, 0.45 * Math.pow(irradianceRatio, 0.22))) * air[1];
    const exposure = Math.max(0.65, Math.min(1.05, 0.9 + 0.12 * Math.log10(irradianceRatio + 0.05)));

    // ระบบสุริยะใช้ค่าตามลักษณะวงแหวนจริง ; ดาวนอกระบบเป็นภาพจำลอง สุ่มคงที่ตามชื่อดาว
    const solarRings = { saturn: { opacity: 0.95, color: "#e8d3a6" }, jupiter: { opacity: 0.18, color: "#b9987a" },
      uranus: { opacity: 0.3, color: "#b8dbe6" }, neptune: { opacity: 0.2, color: "#a9bfe8" } };
    let ringStyle = solarRings[String(planet?.id || "").toLowerCase()] || null;
    if (!ringStyle && ((!base.solid && planet?.hasRing) || solarRings[biome])) {
      let h = 2166136261;
      for (const ch of String(planet?.name || planet?.id || biome)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
      const rnd = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296;
      const inner = 1.2 + 0.3 * rnd();
      ringStyle = { opacity: 0.55 + 0.35 * rnd(), radii: [inner, inner + 0.6 + 0.4 * rnd()],
        color: ["#dcc9a4", "#c9b8a0", "#b8dbe6", "#d8b48c"][Math.floor(rnd() * 4)] };
    }

    return {
      ...base,
      tidalLocked,
      starName: rawSys?.star?.name || rawSys?.name || sys?.star?.name || sys?.name || "ดาวฤกษ์",
      walkLimit: 600,
      ringStyle,
      seedName: String(planet?.id || planet?.name || biome),
      biome,
      isEarth,
      isGas: !base.solid,
      hasTrees: isEarth && Boolean(base.hasTrees),
      au,
      starTemp,
      starColor,
      spectralColor,
      relLuminosity,
      irradianceRatio,
      angularDiameterDeg,
      angularRadius,
      planetTempK,
      sky,
      skyHorizon,
      directLightIntensity,
      ambientLightIntensity,
      exposure,
      planetName: typeof getDisplayPlanetName === "function" ? getDisplayPlanetName(planet) : (planet?.name || "Unknown")
    };
  }

  function blendHex(a, b, t) {
    const pa = hexToRgb(a);
    const pb = hexToRgb(b);
    const r = Math.round(pa.r + (pb.r - pa.r) * t);
    const g = Math.round(pa.g + (pb.g - pa.g) * t);
    const bl = Math.round(pa.b + (pb.b - pa.b) * t);
    return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
  }

  function hexToRgb(hex) {
    const n = parseInt(String(hex || "#888888").replace("#", ""), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  // --------------------------------------------------------------------------
  // 3. Procedural Textures (Ground, Craters, Clouds, Fog/Mist, Halo)
  // --------------------------------------------------------------------------
  function createGroundTexture(profile) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");

    const baseRgb = hexToRgb(profile.ground);
    const secRgb = hexToRgb(profile.secondary || profile.ground);

    ctx.fillStyle = `rgb(${baseRgb.r},${baseRgb.g},${baseRgb.b})`;
    ctx.fillRect(0, 0, size, size);

    // Fine dust / sand / rock grain
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 34;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);

    // Secondary patches (grass/soil on Earth, sediment on Mars, glow on lava)
    const patchCount = profile.isEarth ? 45 : 28;
    for (let i = 0; i < patchCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 20 + Math.random() * 85;
      const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
      const alpha = profile.biome === "lava" ? 0.55 : 0.24;
      g.addColorStop(0, `rgba(${secRgb.r},${secRgb.g},${secRgb.b},${alpha})`);
      g.addColorStop(1, `rgba(${secRgb.r},${secRgb.g},${secRgb.b},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // รอยแตกบนผิวน้ำแข็ง
    if (profile.biome === "ice_world" || profile.biome === "tundra_world") {
      for (let i = 0; i < 70; i++) {
        let x = Math.random() * size, y = Math.random() * size, a = Math.random() * Math.PI * 2;
        ctx.strokeStyle = i % 3 ? "rgba(70,130,175,0.45)" : "rgba(255,255,255,0.6)";
        ctx.lineWidth = 0.6 + Math.random() * 1.6;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) { a += (Math.random() - 0.5) * 1.1; x += Math.cos(a) * 14; y += Math.sin(a) * 14; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(18, 18);
    tex.needsUpdate = true;
    return tex;
  }

  function createRayTexture(hex) {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d"); g.translate(256, 256);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 150);
    glow.addColorStop(0, "rgba(255,255,255,0.95)"); glow.addColorStop(0.18, "rgba(255,250,235,0.45)"); glow.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = glow; g.fillRect(-256, -256, 512, 512);
    for (let i = 0; i < 16; i++) {
      const len = i % 2 ? 150 : 250, w = i % 2 ? 2 : 3.5;
      const line = g.createLinearGradient(0, 0, len, 0);
      line.addColorStop(0, "rgba(255,255,255,0.9)"); line.addColorStop(0.4, hex + "66"); line.addColorStop(1, "rgba(255,255,255,0)");
      g.save(); g.rotate(i * Math.PI / 8 + 0.1); g.fillStyle = line;
      g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.fill(); g.restore();
    }
    return new THREE.CanvasTexture(c);
  }

  function createRadialHaloTexture(hex) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 512;
    const g = cv.getContext("2d"), c = hexToRgb(hex), grd = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    for (let i = 0; i <= 20; i++) {
      const r = i / 20, w = Math.max(0, 1 - r / 0.4), m = v => Math.round(v + (255 - v) * w);
      grd.addColorStop(r, `rgba(${m(c.r)},${m(c.g)},${m(c.b)},${Math.pow(1 - r, 2.2)})`);
    }
    g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
    return new THREE.CanvasTexture(cv);
  }

  function createStarTexture(hex) {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
    const g = cv.getContext("2d"), c = hexToRgb(hex);
    const tone = k => `rgb(${[c.r, c.g, c.b].map(v => Math.round(Math.min(255, v * k))).join(",")})`;
    g.fillStyle = tone(0.85); g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 14000; i++) {
      g.globalAlpha = 0.5; g.fillStyle = tone([1.35, 1.15, 0.6, 0.45][i % 4]);
      g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 5, 0, 7); g.fill();
    }
    for (let i = 0; i < 14; i++) {
      g.globalAlpha = 0.75; g.fillStyle = tone(0.25);
      g.beginPath(); g.arc(Math.random() * 1024, 120 + Math.random() * 270, 4 + Math.random() * 14, 0, 7); g.fill();
    }
    return new THREE.CanvasTexture(cv);
  }

  function createMoonTexture(color) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
    const g = cv.getContext("2d"); g.fillStyle = color; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(20,20,30,0.22)"; g.beginPath(); g.arc(Math.random() * 512, 50 + Math.random() * 156, 14 + Math.random() * 34, 0, 7); g.fill(); }
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 512, y = Math.random() * 256, r = 1 + Math.pow(Math.random(), 3) * 13;
      g.fillStyle = "rgba(0,0,0,0.28)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = Math.max(1, r * 0.22); g.beginPath(); g.arc(x, y, r, 0.3, 3.6); g.stroke();
    }
    return new THREE.CanvasTexture(cv);
  }

  function createCloudTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    const puffs = [
      [128, 66, 58, 0.58],
      [80, 72, 44, 0.44],
      [176, 72, 46, 0.44],
      [110, 52, 40, 0.36],
      [150, 54, 38, 0.36]
    ];
    for (const [px, py, pr, alpha] of puffs) {
      const grad = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
      grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // --------------------------------------------------------------------------
  // 4. Terrain & Props
  // --------------------------------------------------------------------------
  const TERRAIN = { // [ความสูงภูเขา, จำนวนหลุมอุกกาบาต]
    cratered: [30, 110], mars: [38, 30], rocky: [42, 24], tundra_world: [34, 12], temperate_rocky: [36, 6],
    arid_terran: [32, 8], ice_world: [46, 14], lava: [36, 4], venus: [22, 5], earth: [24, 0]
  };

  function seededRandom(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }

  function valueNoise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
    const top = rnd(ix, iz) + (rnd(ix + 1, iz) - rnd(ix, iz)) * u;
    const bottom = rnd(ix, iz + 1) + (rnd(ix + 1, iz + 1) - rnd(ix, iz + 1)) * u;
    return top + (bottom - top) * w;
  }

  function getTerrainFeatures(profile) {
    if (profile.features) return profile.features;
    const rand = seededRandom(profile.seedName || profile.biome);
    const [mountain, count] = TERRAIN[profile.biome] || [26, 8];
    const craters = [];
    for (let i = 0; i < count; i++) {
      const radius = 6 + Math.pow(rand(), 2.6) * 55;
      const x = (rand() - 0.5) * 760, z = (rand() - 0.5) * 760;
      if (profile.biome === "cratered" || Math.hypot(x, z) < radius * 1.5 + 10) continue;
      craters.push({ x, z, radius, depth: radius * (0.13 + rand() * 0.14) });
    }
    // หลุมระยะใกล้ด้านหน้าผู้ชม ให้มองเห็นขอบและก้นหลุมชัด
    const near = count >= 90 ? 16 : count >= 20 ? 8 : count >= 10 ? 4 : 0;
    for (let i = 0; i < near; i++) {
      const radius = 6 + rand() * 15;
      const x = (rand() - 0.5) * 150, z = -28 - rand() * 120;
      if (profile.biome === "cratered" || Math.hypot(x, z) < radius * 1.5 + 6) continue;
      craters.push({ x, z, radius, depth: radius * (0.2 + rand() * 0.12) });
    }
    if (profile.biome === "cratered") {
      for (let i = 0; i < 700; i++) {
        const radius = 5 + Math.pow(rand(), 3) * 34;
        const x = (rand() - 0.5) * 900, z = (rand() - 0.5) * 900;
        if (Math.hypot(x, z) < radius + 6 || craters.some(c => Math.hypot(x - c.x, z - c.z) < (c.radius + radius) * 0.8)) continue;
        craters.push({ x, z, radius, depth: radius * (0.14 + rand() * 0.1) });
      }
      [[-9, -24, 8], [15, -38, 11], [-28, -62, 17], [6, -72, 9]].forEach(([x, z, radius]) => craters.push({ x, z, radius, depth: radius * 0.24 }));
    }
    profile.features = { mountain: profile.biome === "cratered" ? mountain * 0.3 : mountain, craters, ox: rand() * 100, oz: rand() * 100 };
    return profile.features;
  }

  const WATER_Y = 0.2;
  const riverOffset = (x, z) => Math.abs(x - Math.sin(z * 0.025) * 14 - Math.sin(z * 0.008) * 22);
  const timeUniform = { value: 0 };

  function gasTexture(profile, alphaMode, seed) {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d"), img = g.createImageData(512, 512), rand = seededRandom(profile.biome + seed);
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a = hex(profile.ground), b = hex(profile.secondary), k = 2 * Math.PI / 512;
    const f = [0, 1, 2, 3].map(() => rand() * 6.28);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      // ใช้คลื่นคาบลงตัว ภาพจึงต่อกันไร้รอยต่อ
      const warp = 18 * Math.sin(3 * x * k + f[0] + Math.sin(4 * y * k)) + 7 * Math.sin(9 * x * k + 5 * y * k + f[1]);
      const v = 0.5 + 0.28 * Math.sin(6 * (y + warp) * k + f[2]) + 0.18 * Math.sin(17 * (y + warp * 1.6) * k + f[3]);
      const i = (y * 512 + x) * 4, t = Math.max(0, Math.min(1, v));
      for (let j = 0; j < 3; j++) img.data[i + j] = Math.min(255, (a[j] * (1 - t) + b[j] * t) * (0.7 + 0.6 * t));
      img.data[i + 3] = alphaMode ? 210 * Math.pow(t, 3) : 255;
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }
  function buildGas(profile) {
    [[1.1, 0.016, 9], [2.3, -0.028, 14]].forEach(([y, speed, rep], n) => {
      const tex = gasTexture(profile, true, "layer" + n); tex.repeat.set(rep, rep);
      const layer = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8, depthWrite: false }));
      layer.rotation.x = -Math.PI / 2; layer.position.y = y; surfaceScene.add(layer);
      gasLayers.push({ tex, speed, mesh: layer });
    });
  }
  function sampleTerrainHeight(x, z, profile) {
    if (profile.isGas || profile.oceanOnly || profile.biome === "cratered") return rawTerrainHeight(x, z, profile);
    const h = (dx, dz) => rawTerrainHeight(x + dx, z + dz, profile);
    return (2 * h(0, 0) + h(9, 0) + h(-9, 0) + h(0, 9) + h(0, -9)) / 6;
  }

  function rawTerrainHeight(x, z, profile) {
    if (profile.oceanOnly) return 0;
    if (profile.isGas) return 0; // พื้นก๊าซเรียบ ลายไหลมาจากเชดเดอร์
    const f = getTerrainFeatures(profile);
    const dist = Math.hypot(x, z);
    const flatten = Math.min(1, Math.max(0, (dist - 12) / 45));

    let h = (Math.sin(x * 0.045 + z * 0.031) * 1.1 + (valueNoise(x * 0.07 + f.ox, z * 0.07 + f.oz) - 0.5) * 2.4) * (0.25 + 0.75 * flatten);

    const ridge = (s) => 1 - Math.abs(valueNoise(x * s + f.ox, z * s + f.oz) * 2 - 1);
    const range = Math.max(0, valueNoise(x * 0.006 + f.oz, z * 0.006 + f.ox) - 0.38) / 0.62;
    const far = Math.min(1, Math.max(0, (dist - 55) / 150));
    h += f.mountain * far * range * (Math.pow(ridge(0.016), 2) * 1.25 + Math.pow(ridge(0.045), 2) * 0.3);

    if (profile.biome === "cratered") h *= 0.22;
    for (const c of f.craters) {
      const dx = x - c.x, dz = z - c.z;
      if (Math.abs(dx) > c.radius * 1.7 || Math.abs(dz) > c.radius * 1.7) continue;
      const t = Math.hypot(dx, dz) / c.radius;
      if (t < 1) h -= c.depth * (1 - t * t);
      h += c.depth * 0.38 * Math.exp(-Math.pow((t - 1) / 0.24, 2));
    }
    if (profile.biome === "cratered") {
      h += (valueNoise(x * 0.35, z * 0.35) - 0.5) * 1.1 + (valueNoise(x * 0.9, z * 0.9) - 0.5) * 0.45;
    }
    if (profile.isEarth) {
      const k = Math.min(1, Math.max(0, (riverOffset(x, z) - 9) / 12));
      h = -1.6 + (Math.max(h, 1.1) + 1.6) * k * k * (3 - 2 * k);
    }
    return h;
  }

  // แรเงาพื้นตามความสูง: ก้นหลุมเข้มกว่า ยอดเขาสว่างกว่า
  function paintTerrain(geo, profile) {
    const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
    const snowy = profile.biome === "ice_world" || profile.biome === "tundra_world" || profile.biome === "earth";
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getZ(i);
      let v = Math.max(0.55, Math.min(1.18, 0.95 + h * 0.012)), b = v;
      if (snowy && h > 14) { const k = Math.min(1, (h - 14) / 12); v += k * 0.9; b += k * 1.2; }
      if (profile.biome === "cratered") { // ก้นหลุมเข้ม ขอบและเศษดินกระเด็นสว่าง
        const x = pos.getX(i), z = -pos.getY(i);
        for (const c of getTerrainFeatures(profile).craters) {
          if (Math.abs(x - c.x) > c.radius * 1.4 || Math.abs(z - c.z) > c.radius * 1.4) continue;
          const t = Math.hypot(x - c.x, z - c.z) / c.radius;
          const k = t < 0.8 ? 0.72 : 1 + 0.45 * Math.max(0, 1 - Math.abs(t - 1) / 0.25);
          v *= k; b *= k;
        }
        v = Math.max(0.35, Math.min(1.5, v)); b = Math.max(0.35, Math.min(1.5, b));
      }
      colors.set([v, v, b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }

  function createIceShard(rand) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xcfefff, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.88, emissive: 0x2a6f8f, flatShading: true });
    const n = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      const height = 1.5 + rand() * 8;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.35 + rand() * 1.1, height, 5), mat);
      shard.position.set((rand() - 0.5) * 4, height * 0.4, (rand() - 0.5) * 4);
      shard.rotation.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
      group.add(shard);
    }
    return group;
  }

  // คลื่นละเอียดบนผิวน้ำ (normal map แบบต่อกันได้ไร้รอย) และฟองคลื่นประปราย
  function createWaterTextures() {
    const size = 256, normal = document.createElement("canvas"), foam = document.createElement("canvas");
    normal.width = normal.height = foam.width = foam.height = size;
    const nctx = normal.getContext("2d"), fctx = foam.getContext("2d");
    const img = nctx.createImageData(size, size), col = fctx.createImageData(size, size);
    const waves = [[3, 7, 1.0], [-5, 9, 0.7], [11, 13, 0.45], [-17, 15, 0.3], [2, 23, 0.25]];
    const k = (Math.PI * 2) / size;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let dx = 0, dy = 0, h = 0;
        for (const [fx, fy, a] of waves) {
          const phase = (fx * x + fy * y) * k + a * 9, len = Math.hypot(fx, fy);
          dx += Math.cos(phase) * a * (fx / len); dy += Math.cos(phase) * a * (fy / len); h += Math.sin(phase) * a;
        }
        const i = (y * size + x) * 4, nx = -dx * 0.38, ny = -dy * 0.38, m = Math.hypot(nx, ny, 1);
        img.data.set([(nx / m * 0.5 + 0.5) * 255, (ny / m * 0.5 + 0.5) * 255, (1 / m * 0.5 + 0.5) * 255, 255], i);
        const white = h > 1.9 && Math.random() > 0.45;
        col.data.set(white ? [255, 255, 255, 255] : [150, 165, 175, 255], i);
      }
    }
    nctx.putImageData(img, 0, 0); fctx.putImageData(col, 0, 0);
    return [normal, foam].map((c) => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(34, 34);
      return t;
    });
  }

  function createCloudDeckTexture(profile) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = profile.ground; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const x = Math.random() * 512, y = Math.random() * 512;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.13)" : i % 3 === 1 ? profile.secondary + "55" : "rgba(0,0,0,0.09)";
      ctx.beginPath(); ctx.ellipse(x, y, 20 + Math.random() * 90, 3 + Math.random() * 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 5);
    return t;
  }

  // วงแหวนพาดฟ้า เหมือนมองจากละติจูดกลางของดาว (ศูนย์กลางวงอยู่ใต้ผู้สังเกต)
  function createRingArch(profile) {
    const [ri, ro] = profile.ringStyle.radii || ({ jupiter: [1.3, 2.3], uranus: [1.64, 2.0], neptune: [1.7, 2.55] })[profile.biome] || [1.11, 2.35];
    const R = 320, inner = R * ri, outer = R * ro, lat = 28 * Math.PI / 180;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
      uniforms: { uColor: { value: new THREE.Color(profile.ringStyle.color) }, uOpacity: { value: profile.ringStyle.opacity },
        uInner: { value: inner }, uOuter: { value: outer } },
      vertexShader: `
        varying float vR; varying float vY;
        void main() {
          vR = length(position.xy);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vY = wp.y;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uOpacity; uniform float uInner; uniform float uOuter;
        varying float vR; varying float vY;
        void main() {
          float t = (vR - uInner) / (uOuter - uInner);
          float bands = 0.62 + 0.2 * sin(t * 90.0) + 0.12 * sin(t * 233.0 + 1.3) + 0.1 * sin(t * 37.0);
          float body = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.93, 1.0, t));
          body *= 1.0 - 0.9 * smoothstep(0.60, 0.62, t) * (1.0 - smoothstep(0.665, 0.685, t));
          body *= mix(0.4, 1.0, smoothstep(0.18, 0.3, t));
          vec3 col = uColor * (0.75 + 0.45 * sin(t * 14.0 + 0.6) * 0.5 + 0.2 * bands);
          float haze = smoothstep(-4.0, 70.0, vY);
          gl_FragColor = vec4(col, clamp(body * bands * 1.3, 0.0, 1.0) * uOpacity * haze);
        }`
    });
    if (profile.biome === "jupiter") { // วงแหวนดาวพฤหัสบดี: 3 ชั้นจาง ๆ
      mat.fragmentShader = "uniform vec3 uColor; uniform float uOpacity, uInner, uOuter; varying float vR; void main(){ float t = (vR - uInner) / (uOuter - uInner); float a = step(0.0, t) * (1.0 - step(0.25, t)) * 0.4 + step(0.45, t) * (1.0 - step(0.65, t)) + step(0.8, t) * (1.0 - step(0.9, t)) * 0.6; if (a <= 0.0) discard; gl_FragColor = vec4(uColor, a * min(1.0, uOpacity * 1.6)); }";
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 256, 8), mat);
    ring.rotation.x = -lat;
    ring.position.set(0, -R, 0);
    const holder = new THREE.Group();
    holder.rotation.y = -0.12;
    holder.add(ring);
    return holder;
  }

  const leafMats = [0x2f6b2a, 0x3f7f2f, 0x5a8f35, 0x245a30].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true }));
  const barkMats = [0x5c3c24, 0xd8d4c8].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
  function lumpy(radius) {
    const geo = new THREE.IcosahedronGeometry(radius, 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 7.1 + y * 5.3) * Math.cos(z * 6.7) * 0.28;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    geo.computeVertexNormals(); return geo;
  }
  const leafGeo = lumpy(1), pineGeo = new THREE.ConeGeometry(1, 1, 11, 3), trunkGeo = new THREE.CylinderGeometry(0.6, 1, 1, 7);
  // บ้านคนริมแม่น้ำ (เฉพาะโลก): หน้าต่างและแสงไฟติดตอนกลางคืน
  function createVillages(profile) {
    const rand = seededRandom("village");
    const wall = new THREE.MeshStandardMaterial({ color: 0xb9a58c, roughness: 0.9 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x6e3b2e, roughness: 0.85 });
    const pane = new THREE.MeshBasicMaterial({ color: 0xffc978, transparent: true, opacity: 0 });
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, "rgba(255,205,130,0.9)"); fill.addColorStop(0.3, "rgba(255,180,90,0.28)"); fill.addColorStop(1, "rgba(255,160,60,0)");
    g.fillStyle = fill; g.fillRect(0, 0, 64, 64);
    const halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const body = new THREE.BoxGeometry(3.2, 2, 2.6), top = new THREE.ConeGeometry(2.45, 1.4, 4), win = new THREE.PlaneGeometry(0.55, 0.65);
    // กลุ่มบ้าน 8 กลุ่ม กระจายรอบจุดยืน ไม่อยู่ในแม่น้ำ
    for (let v = 0; v < 8; v++) {
      const a = (v / 8) * Math.PI * 2 + rand() * 0.5, r = 40 + rand() * 150;
      for (let n = 0, made = 0; n < 40 && made < 6; n++) {
        const x = Math.cos(a) * r + (rand() - 0.5) * 44, z = Math.sin(a) * r + (rand() - 0.5) * 44;
        if (Math.hypot(x, z) < 22 || riverOffset(x, z) < 24) continue;
        made++;
        const house = new THREE.Group();
        const walls = new THREE.Mesh(body, wall); walls.position.y = 1;
        const cap = new THREE.Mesh(top, roof); cap.position.y = 2.7; cap.rotation.y = Math.PI / 4;
        house.add(walls, cap);
        [-0.8, 0.8].forEach((wx) => [1, -1].forEach((side) => {
          const w = new THREE.Mesh(win, pane); w.position.set(wx, 1.05, side * 1.32); w.rotation.y = side > 0 ? 0 : Math.PI; house.add(w);
        }));
        const light = new THREE.Sprite(halo); light.position.set(0, 1.3, 0); light.scale.set(7, 7, 1); house.add(light);
        house.position.set(x, sampleTerrainHeight(x, z, profile) - 0.15, z);
        house.rotation.y = Math.atan2(-x, -z) + (rand() - 0.5) * 1.2;
        surfaceScene.add(house);
      }
    }
    return (night) => { pane.opacity = night; halo.opacity = night * 0.85; };
  }

  function createTree() {
    const group = new THREE.Group(), kind = Math.floor(Math.random() * 4), leaf = leafMats[Math.floor(Math.random() * 4)];
    const add = (geo, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); group.add(m); };
    if (kind === 0) { // สน
      add(trunkGeo, barkMats[0], 0, 0.8, 0, 0.24, 1.6, 0.24);
      for (let i = 0; i < 5; i++) add(pineGeo, leafMats[3], 0, 1.6 + i * 0.7, 0, 1.6 - i * 0.26, 1.3, 1.6 - i * 0.26);
    } else if (kind === 3) { // พุ่มไม้
      for (let i = 0; i < 4; i++) add(leafGeo, leaf, Math.random() - 0.5, 0.45, Math.random() - 0.5, 0.7, 0.55, 0.7);
    } else { // ใบกว้าง และเบิร์ชลำต้นขาว
      const slim = kind === 2, h = slim ? 3.4 : 2.4;
      add(trunkGeo, barkMats[slim ? 1 : 0], 0, h / 2, 0, slim ? 0.17 : 0.34, h, slim ? 0.17 : 0.34);
      for (let i = 0; i < 7; i++) {
        const r = (slim ? 0.55 : 0.9) + Math.random() * 0.4;
        add(leafGeo, leaf, (Math.random() - 0.5) * (slim ? 1 : 2.2), h + (Math.random() - 0.2) * 1.4, (Math.random() - 0.5) * (slim ? 1 : 2.2), r, r * 0.85, r);
      }
    }
    group.scale.setScalar(0.8 + Math.random() * 0.7); group.rotation.y = Math.random() * 6.28;
    return group;
  }

  function createGrass(profile) {
    const geo = new THREE.BufferGeometry(), v = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12;
      v.push(x - 0.035, 0, z, x + 0.035, 0, z, x * 2.2, 0.35 + (i % 3) * 0.12, z * 2.2);
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x5f8f32, roughness: 1, side: THREE.DoubleSide }), 32000);
    const o = new THREE.Object3D(); let n = 0;
    for (let i = 0; i < 40000 && n < 32000; i++) {
      const r = 3 + 520 * Math.pow(Math.random(), 1.5), a = Math.random() * 6.283;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (riverOffset(x, z) < 14) continue;
      o.position.set(x, sampleTerrainHeight(x, z, profile), z); o.rotation.y = Math.random() * 6.28; o.scale.setScalar((0.7 + Math.random()) * (1 + r / 160));
      o.updateMatrix(); mesh.setMatrixAt(n++, o.matrix);
    }
    mesh.count = n; return mesh;
  }

  const rockGeos = [];
  function createRock(profile) {
    if (!rockGeos[0] || !rockGeos[0].attributes) rockGeos.length = 0;
    if (rockGeos.length < 6) {
      const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position, s = Math.random() * 10;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 + 0.28 * Math.sin(2.3 * x + s) * Math.sin(2.7 * y + s * 2) * Math.sin(2.1 * z + s * 3) + 0.12 * Math.sin(6 * x + 5 * z + s) * Math.cos(5 * y);
        p.setXYZ(i, x * k, Math.max(y * k, -0.55), z * k);
      }
      geo.computeVertexNormals();
      rockGeos.push(geo);
    }
    const color = new THREE.Color(profile.secondary || profile.ground).offsetHSL(0, -0.08, (Math.random() - 0.5) * 0.08);
    const mesh = new THREE.Mesh(rockGeos[Math.floor(Math.random() * rockGeos.length)].clone(), new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true }));
    const size = 0.6 + Math.pow(Math.random(), 3) * 2.6;
    mesh.scale.set(size * (1 + Math.random() * 0.5), size * (0.5 + Math.random() * 0.35), size * (1 + Math.random() * 0.5));
    mesh.rotation.y = Math.random() * 6.28;
    return mesh;
  }

  // --------------------------------------------------------------------------
  // 5. Scene Lifecycle
  // --------------------------------------------------------------------------
  function enterSurfaceView(planet, sys) {
    if (surfaceActive) exitSurfaceView();
    surfaceActive = true;

    clouds = [];
    trees = [];
    props = [];
    stormBands = [];
    dustParticles = null;
    rainParticles = null;
    waveMesh = null;
    currentGroundMesh = null;
    windOffset = 0;

    const profile = getSurfaceProfile(planet, sys);
    currentProfile = profile;
    profile.moons = (planet && planet._moons) || [];
    profile.hostName = (planet && (planet.name || planet.id)) || "";

    surfaceCanvas = document.createElement("canvas");
    surfaceCanvas.id = "surface-view-canvas";
    surfaceCanvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:80;background:#000;touch-action:none;cursor:grab;";
    document.body.appendChild(surfaceCanvas);

    const exitBtn = document.createElement("button");
    exitBtn.id = "btn-exit-surface";
    exitBtn.innerHTML = `<i class="fa-solid fa-arrow-left"></i> กลับสู่ระบบดาว`;
    exitBtn.className = "fixed top-4 left-4 z-[85] px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-600 text-white text-sm font-semibold flex items-center gap-2 hover:bg-slate-800 transition-all";
    exitBtn.onclick = exitSurfaceView;
    document.body.appendChild(exitBtn);

    const info = document.createElement("div");
    info.id = "surface-info-overlay";
    info.className = "fixed top-4 right-4 z-[85] glass-panel px-4 py-3 rounded-xl text-xs text-slate-200 max-w-xs pointer-events-none";
    info.innerHTML = `
      <div class="font-bold text-white text-sm mb-1">${profile.planetName}</div>
      <div class="text-[11px] text-cyan-300">${profile.biome} • ${profile.atmosphere} • ${profile.au.toFixed(3)} AU${profile.tidalLocked ? " • ล็อกด้วยแรงไทดัล" : ""}</div>
      <div class="text-[11px] text-slate-300 mt-1">
        แสงเทียบโลก: ${(profile.irradianceRatio * 100).toFixed(profile.irradianceRatio < 0.01 ? 4 : 1)}%
        • ดาวฤกษ์ ≈ ${profile.angularDiameterDeg.toFixed(2)}°
      </div>
      <div class="text-[10px] text-slate-400 mt-1">ภูมิประเทศและสภาพพื้นผิวเป็นภาพจำลอง</div>
      <div class="text-[10px] text-slate-400 mt-1">ลากเพื่อมอง • จอยสติ๊ก / WASD / ลูกศรเพื่อเดิน</div>
    `;
    if (window.hzTr) { info.innerHTML = hzTr(info.innerHTML); exitBtn.innerHTML = hzTr(exitBtn.innerHTML); }
  document.body.appendChild(info);

    initSurfaceScene(profile);
    startSurfaceLoop();
    bindLookControls();
    createJoystick();
  createTimeControl();
  }

  // ตัวคูณเวลา 1–10 เท่า และปุ่มหยุด
function createTimeControl() {
  window.HZSpeed = 1; window.HZPaused = false;
  const box = document.createElement("div"); box.id = "surface-time";
  box.style.cssText = "position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:86;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(15,23,42,.9);border:1px solid #475569;color:#fff;font-size:13px";
  box.innerHTML = '<button type="button" style="width:44px;height:44px;border-radius:10px;background:#2563eb;"><svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" style="display:block;margin:auto"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button><input type="range" min="1" max="10" step="1" value="1" style="width:160px"><b style="min-width:34px">1x</b>';
  const [btn, range, out] = box.children;
  btn.onclick = () => { window.HZPaused = !window.HZPaused; btn.innerHTML = window.HZPaused ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" style="display:block;margin:auto"><path d="M8 5l11 7-11 7z"/></svg>' : '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" style="display:block;margin:auto"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'; };
  range.oninput = () => { window.HZSpeed = +range.value; out.textContent = range.value + "x"; };
  document.body.appendChild(box);
}

function exitSurfaceView() {
    document.getElementById("surface-joystick")?.remove();
  document.getElementById("surface-time")?.remove();
    document.getElementById("surface-tags")?.remove();
    document.getElementById("surface-tag-toggle")?.remove();
    stick.x = stick.y = 0;
    wallMesh = null;
    skyScene?.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    skyScene = null;
    surfaceActive = false;
    if (surfaceAnimId) cancelAnimationFrame(surfaceAnimId);
    if (typeof boundLookCleanup === "function") {
      boundLookCleanup();
      boundLookCleanup = null;
    }
    keysPressed.clear();
    window.removeEventListener("resize", onSurfaceResize);

    if (surfaceScene) {
      surfaceScene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    if (surfaceRenderer) {
      surfaceRenderer.dispose();
      surfaceRenderer = null;
    }
    surfaceCanvas?.remove();
    document.getElementById("btn-exit-surface")?.remove();
    document.getElementById("surface-info-overlay")?.remove();

    surfaceCanvas = null;
    surfaceScene = null;
    surfaceCamera = null;
    currentProfile = null;
    currentGroundMesh = null;
    lookYaw = 0;
    lookPitch = 0.12;
    clouds = [];
    trees = [];
    props = [];
    stormBands = [];
  }

  const NOISE_GLSL = `
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.0), f.x), f.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.07; a *= 0.5; } return v; }
  `;

  function createFlowMaterial(profile, isLava) {
    const light = Math.max(0.85, Math.min(1.1, Math.pow(profile.irradianceRatio, 0.2)));
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: timeUniform, uSeed: { value: Math.random() * 100 }, uLight: { value: light },
        uA: { value: new THREE.Color(profile.ground) }, uB: { value: new THREE.Color(profile.secondary) },
        uFog: { value: new THREE.Color(profile.skyHorizon) }
      },
      vertexShader: NOISE_GLSL + `
        uniform float uTime, uSeed;
        varying vec3 vW; varying vec3 vView;
        void main(){
          vec3 p = position;
          
          vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
          vec4 mv = viewMatrix * w; vView = mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: NOISE_GLSL + (isLava ? `
        uniform float uTime, uSeed;
        uniform vec3 uFog;
        varying vec3 vW; varying vec3 vView;
        void main(){
          vec2 p = vW.xz * 0.09 + uSeed;
          p += vec2(fbm(p * 0.8), fbm(p * 0.8 + 7.3)) * 1.6;
          vec2 i = floor(p), f = fract(p);
          float d1 = 8.0, d2 = 8.0;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
            vec2 g = vec2(x, y), o = vec2(hash(i+g), hash(i+g+19.7));
            float d = length(g + o - f);
            if(d < d1){ d2 = d1; d1 = d; } else if(d < d2) d2 = d;
          }
          float crack = 1.0 - smoothstep(0.02, 0.22, d2 - d1);
          float river = 1.0 - smoothstep(0.015, 0.07, abs(fbm(p * 0.22 + 3.0) - 0.5));
          float flow = fbm(p * 2.5 - vec2(uTime * 0.25, uTime * 0.12));
          float hot = max(crack * (0.45 + flow), river * (0.7 + flow * 0.8));
          vec3 rock = vec3(0.07, 0.035, 0.03) * (0.6 + fbm(p * 6.0));
          vec3 lava = mix(vec3(0.75, 0.07, 0.0), vec3(1.0, 0.75, 0.15), smoothstep(0.5, 1.2, hot));
          vec3 col = mix(rock, lava, clamp(hot, 0.0, 1.0));
          float fog = 1.0 - exp(-pow(length(vView) * 0.0018, 2.0));
          gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
        }` : `
        uniform float uTime, uSeed, uLight;
        uniform vec3 uA, uB, uFog;
        varying vec3 vW; varying vec3 vView;
        void main(){
          vec2 p = vW.xz * 0.018 + uSeed;
          vec2 q = vec2(fbm(p + uTime * 0.05), fbm(p + 5.2 - uTime * 0.04));
          float n = fbm(p + q * 2.5 + vec2(uTime * 0.09, 0.0));
          float band = 0.5 + 0.5 * sin(p.y * 3.0 + n * 6.0);
          vec3 col = mix(uA * 0.65, uB, band);
          col = mix(col, vec3(1.0, 0.95, 0.85), smoothstep(0.55, 0.8, n) * 0.55);
          float fog = 1.0 - exp(-pow(length(vView) * 0.0021, 2.0));
          // ชั้นก๊าซ: สันสว่าง ร่องมืด และริ้วละเอียดที่ไหลเร็วกว่า
          float h = clamp((vW.y + 3.5) / 6.0, 0.0, 1.0);
          float streak = fbm(vec2(vW.x * 0.05 - uTime * 0.6, vW.z * 0.28 + n * 3.0));
          col *= (0.55 + 0.75 * h) * (0.75 + 0.5 * streak);
          float bands = 0.5 + 0.5 * sin(vW.z * 0.16 + n * 9.0 + uTime * 0.5);
          col = mix(col * 0.65, col * 1.4 + 0.04, smoothstep(0.25, 0.75, bands));
          gl_FragColor = vec4(mix(col * uLight, uFog * uLight, fog), 1.0);
        }`)
    });
  }

  let wallMesh = null;
  const stick = { x: 0, y: 0 };

  let skyScene = null, skyCamera = null;

  function widePlane(segments, textureSpan, lin = 0.35) {
    const geo = new THREE.PlaneGeometry(2, 2, segments, segments);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const warp = (u) => 2200 * (lin * u + (1 - lin) * u * u * u);
    for (let i = 0; i < pos.count; i++) {
      const x = warp(pos.getX(i)), y = warp(pos.getY(i));
      pos.setXY(i, x, y);
      uv.setXY(i, x / textureSpan + 0.5, y / textureSpan + 0.5);
    }
    return geo;
  }

  let gasLayers = [];
  function tileGround(mesh, tiles = 8) {
    const geo = mesh.geometry, pos = geo.attributes.position, index = geo.index.array;
    const buckets = new Map(), cell = (v) => Math.min(tiles - 1, Math.max(0, Math.floor((Math.cbrt(v / 2200) + 1) * tiles / 2)));
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], key = cell(pos.getX(a)) * tiles + cell(pos.getY(a));
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(a, index[i + 1], index[i + 2]);
    }
    const p = new THREE.Vector3();
    buckets.forEach((list) => {
      const part = new THREE.BufferGeometry();
      for (const name in geo.attributes) part.setAttribute(name, geo.attributes[name]);
      part.setIndex(list);
      const box = new THREE.Box3();
      list.forEach((i) => box.expandByPoint(p.fromBufferAttribute(pos, i)));
      part.boundingBox = box;
      part.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      part.boundingSphere.radius += 6;
      const tile = mesh.clone();
      tile.geometry = part;
      surfaceScene.add(tile);
    });
    surfaceScene.remove(mesh);
    mesh.updateMatrixWorld(true);
  }

  function initSurfaceScene(profile) {
    const airless = profile.atmosphere === "none";
    const light = Math.max(0.001, profile.irradianceRatio || 1);
    profile.directLightIntensity = Math.max(0.3, Math.min(3, 1.5 * Math.pow(light, 0.3)));
    if (airless) profile.ambientLightIntensity = 0.3;
    gasLayers = [];
    const w = window.innerWidth;
    const h = window.innerHeight;

    surfaceRenderer = new THREE.WebGLRenderer({ canvas: surfaceCanvas, antialias: true });
    surfaceRenderer.setSize(w, h);
    surfaceRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    surfaceRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    surfaceRenderer.toneMappingExposure = profile.exposure;

    surfaceScene = new THREE.Scene();
    skyScene = new THREE.Scene();
    surfaceRenderer.autoClear = false;
    const fogDensity = profile.atmosphere === "none"
      ? 0.00035
      : profile.isGas
        ? 0.0021
        : profile.oceanOnly
          ? 0.0018
          : 0.0022;
    surfaceScene.fog = new THREE.FogExp2(new THREE.Color(profile.skyHorizon), fogDensity);
    skyScene.fog = surfaceScene.fog;

    surfaceCamera = new THREE.PerspectiveCamera(72, w / h, 0.1, 2400);
    const startY = sampleTerrainHeight(0, 0, profile) + (profile.oceanOnly ? 4.5 : profile.biome === "cratered" ? 12 : 7.5);
    surfaceCamera.position.set(0, startY, 0);

    // === GROUND / OCEAN ===
    const groundTex = createGroundTexture(profile);
    if (!profile.oceanOnly) {
      const groundSegments = profile.isGas ? 300 : 360;
      const groundGeo = widePlane(profile.biome === "cratered" ? Math.max(groundSegments, 480) : groundSegments, 1400, profile.biome === "cratered" ? 0.14 : 0.35);
      const pos = groundGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const worldX = pos.getX(i);
        const worldZ = -pos.getY(i);
        pos.setZ(i, sampleTerrainHeight(worldX, worldZ, profile));
      }
      groundGeo.computeVertexNormals();
      if (!profile.isGas) paintTerrain(groundGeo, profile);

      const groundMat = profile.isGas || profile.biome === "lava"
        ? createFlowMaterial(profile, !profile.isGas)
        : new THREE.MeshStandardMaterial({
        map: groundTex,
        vertexColors: true,
        roughness: profile.isGas ? 0.98 : 0.9,
        metalness: profile.biome === "lava" ? 0.15 : 0.03,
        emissive: profile.biome === "lava" ? new THREE.Color(0x6b1d0b) : new THREE.Color(0x000000),
        emissiveIntensity: profile.biome === "lava" ? 0.65 : 0
      });
      if (profile.biome === "ice_world" || profile.biome === "tundra_world") {
        const ice = profile.biome === "ice_world";
        groundMat.color.setRGB(ice ? 2.1 : 1.45, ice ? 2.35 : 1.6, ice ? 2.6 : 1.8);
        groundMat.emissive.setHex(ice ? 0x223f55 : 0x0f1d28);
        groundMat.emissiveIntensity = 1;
      }
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      surfaceScene.add(ground);
      currentGroundMesh = ground;
    }

    if (profile.hasWaves) {
      const waveGeo = widePlane(180, 1400);
      const waveMat = new THREE.MeshStandardMaterial({
        color: profile.oceanOnly ? 0x0e4f7a : 0x165a8a,
        transparent: !profile.oceanOnly,
        opacity: profile.oceanOnly ? 1.0 : 0.72,
        roughness: 0.34,
        metalness: 0.18
      });
      const [waterNormal, waterFoam] = createWaterTextures();
      waveMat.normalMap = waterNormal;
      waveMat.normalScale.set(0.9, 0.9);
      waveMat.map = waterFoam;
      waveMat.color.multiplyScalar(1.55);
      if (profile.isEarth) { // น้ำแม่น้ำ: ใส ระลอกเล็ก สะท้อนสีฟ้า
        waveMat.map = null;
        waveMat.color.set(0x2f6f73);
        waveMat.emissive.set(profile.skyHorizon).multiplyScalar(0.12);
        waveMat.roughness = Math.min(0.55, 0.1 + (profile.angularDiameterDeg || 0.53) / 60);
        waveMat.metalness = 0.3;
        waveMat.opacity = 0.8;
        waveMat.normalScale.set(0.35, 0.35);
        waterNormal.repeat.set(110, 110);
      }
      waveMesh = new THREE.Mesh(waveGeo, waveMat);
      waveMesh.rotation.x = -Math.PI / 2;
      waveMesh.position.y = profile.oceanOnly ? 0 : 0.2;
      surfaceScene.add(waveMesh);
    }

    // === TREES (Earth only) ===
    if (profile.hasTrees) {
      for (let i = 0; i < 260; i++) {
        const tx = (Math.random() - 0.5) * 1400;
        const tz = (Math.random() - 0.5) * 1400;
        if (Math.hypot(tx, tz) < 16 || riverOffset(tx, tz) < 20) continue;
        const tree = createTree();
        tree.position.set(tx, sampleTerrainHeight(tx, tz, profile), tz);
        surfaceScene.add(tree);
        trees.push(tree);
      }
    }

    villageLights = profile.isEarth ? createVillages(profile) : null;

    // === ROCKS (Solid non-ocean, non-Earth) ===
    if (profile.solid && !profile.oceanOnly && !profile.isEarth) {
      for (let i = 0; i < 190; i++) {
        const rx = (Math.random() - 0.5) * 1300;
        const rz = (Math.random() - 0.5) * 1300;
        if (Math.hypot(rx, rz) < 14) continue;
        const rock = createRock(profile);
        const reach = Math.max(rock.scale.x, rock.scale.z) * 0.8;
        const low = Math.min(...[[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].map(([dx, dz]) => sampleTerrainHeight(rx + dx, rz + dz, profile)));
        rock.position.set(rx, low + rock.scale.y * 0.1, rz);
        surfaceScene.add(rock);
        props.push(rock);
      }
    }

    // === ICE SPIRES ===
    if (profile.biome === "ice_world" || profile.biome === "tundra_world") {
      const rand = seededRandom("ice" + profile.seedName);
      const count = profile.biome === "ice_world" ? 220 : 80;
      for (let i = 0; i < count; i++) {
        const x = (rand() - 0.5) * 1100, z = (rand() - 0.5) * 1100;
        if (Math.hypot(x, z) < 18) continue;
        const shard = createIceShard(rand);
        shard.position.set(x, sampleTerrainHeight(x, z, profile) - 0.4, z);
        surfaceScene.add(shard);
        props.push(shard);
      }
    }

    // === SKY ===
    const skyGeo = new THREE.SphereGeometry(1100, 44, 32);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(profile.sky) },
        uHorizon: { value: new THREE.Color(profile.skyHorizon) },
        uBottom: { value: new THREE.Color(profile.isGas ? profile.sky : "#05070d") },
        uIrradiance: { value: profile.atmosphere === "none" ? 0.05 : Math.max(0.08, Math.min(1.0, Math.pow(profile.irradianceRatio, 0.25))) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        uniform float uIrradiance;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h > 0.0
            ? mix(uHorizon, uTop, pow(max(h, 0.0), 0.45))
            : mix(uHorizon, uBottom, pow(max(-h, 0.0), 0.35));
          gl_FragColor = vec4(col * uIrradiance, 1.0);
        }
      `
    });
    skyScene.add(new THREE.Mesh(skyGeo, skyMat));

    // === STAR (proportional angular size + inverse-square halo) ===
    const starDist = 560;
    const SUN_ZOOM = 4; // ขยายทุกดาวเท่ากัน อัตราส่วนระหว่างดาวจึงยังตรง
    const clampedDeg = Math.min(90, (profile.angularDiameterDeg || 0.53) * SUN_ZOOM);
    const starRadius = Math.max(0.1, starDist * Math.tan((clampedDeg * 0.5) * (Math.PI / 180)));
    const starCoreColor = new THREE.Color(profile.starColor).lerp(new THREE.Color(0xffffff), 0.12);

    const star = new THREE.Mesh(
      new THREE.SphereGeometry(starRadius, 32, 24),
      new THREE.MeshBasicMaterial({ color: starCoreColor, fog: false, toneMapped: false, transparent: true, depthWrite: false })
    );
    star.position.set(0, 155, -starDist);
    const bigStar = clampedDeg > 8;
    skyScene.add(star);

    const haloTex = createRadialHaloTexture(profile.starColor);
    const haloOpacity = Math.max(0.08, Math.min(0.88, 0.25 + Math.log10(1 + profile.irradianceRatio * 10) * 0.35));
    const haloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: haloOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false
    }));
    haloSprite.scale.set(starRadius * 5.2, starRadius * 5.2, 1);
    haloSprite.position.copy(star.position);
    skyScene.add(haloSprite);
    const core = new THREE.Sprite(haloSprite.material.clone()); // แสงจ้ารอบดวง
    core.material.opacity = bigStar ? 0.12 : 0.9;
    if (bigStar) haloSprite.material.opacity = 0.35;
    core.scale.set(starRadius * 2.8, starRadius * 2.8, 1);
    core.position.copy(star.position);
    skyScene.add(core);
    star.renderOrder = 2;
    haloSprite.renderOrder = core.renderOrder = 3;

    // === LIGHTING ===
    const sunLight = new THREE.DirectionalLight(new THREE.Color(profile.starColor).lerp(new THREE.Color(0xffffff), 0.45), profile.directLightIntensity);
    sunLight.position.copy(star.position);
    surfaceScene.add(sunLight);
    // แสงแฉกและแสงฟุ้งเหมือนภาพถ่าย (เอฟเฟกต์เลนส์ ไม่ใช่ขนาดของดาว)
    const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: createRayTexture(profile.starColor), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    const rayScale = Math.max(70, Math.min(800, starRadius * 24));
    rays.scale.set(rayScale, rayScale, 1);
    rays.renderOrder = 4;
    rays.position.copy(star.position);
    rays.visible = !bigStar;
    skyScene.add(rays);
    surfaceRenderer.shadowMap.enabled = airless;
    surfaceRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (airless && currentGroundMesh) {
      star.position.set(starDist * 0.35, starDist * 0.48, -starDist * 0.8); // ไม่มีอากาศกระจายแสง: เงาคมและมืด
      sunLight.position.copy(star.position).normalize().multiplyScalar(500);
      sunLight.castShadow = true;
      core.position.copy(star.position); haloSprite.position.copy(star.position); rays.position.copy(star.position);
      sunLight.shadow.mapSize.set(1024, 1024);
      const c = sunLight.shadow.camera;
      c.left = c.bottom = -170; c.right = c.top = 170; c.near = 50; c.far = 1100;
      sunLight.shadow.bias = -0.0008; sunLight.shadow.normalBias = 0.6;
      currentGroundMesh.castShadow = currentGroundMesh.receiveShadow = true;
      currentGroundMesh.material.roughness = 1;
    }
    if (profile.isGas && currentGroundMesh) buildGas(profile);

    const ambientColor = profile.atmosphere === "none" ? 0x2a2e38 : 0x7a8a9c;
    const ambient = new THREE.AmbientLight(ambientColor, profile.ambientLightIntensity);
    surfaceScene.add(ambient);

    // === กลางวัน/กลางคืน: ดาวหมุนรอบตัวเอง 1 รอบ = 4 นาที (ค่าจำลอง) ===
    {
      const D = star.position.length(), skyR = (skyScene.children[0].geometry.parameters.radius || D * 1.2) * 0.97;
      // ผู้สังเกตสมมติที่ละติจูด 15° เหนือ เดคลิเนชันของดาวฤกษ์ตามแกนเอียงและช่วงเวลาของปี (จำลอง)
      const lat = THREE.MathUtils.degToRad(15), who = String(profile.hostName || "");
      let tilt = (window.getAxialTilt && window.getAxialTilt({ name: who })) || 0; if (tilt > 90) tilt = 180 - tilt;
      const day0 = (Date.now() - Date.UTC(new Date().getFullYear(), 2, 21)) / 86400000;
      const dec = THREE.MathUtils.degToRad(tilt) * Math.sin((day0 / 365.25) * Math.PI * 2);
      const u = new THREE.Vector3(0, Math.cos(lat), -Math.sin(lat)), west = new THREE.Vector3(1, 0, 0), pole = u.clone().cross(west).normalize();
      // เริ่มเมื่อดาวฤกษ์ขึ้นสูงพอ แล้วหมุนท้องฟ้าให้ดาวอยู่มุมซ้ายบนของจอ
      {
        const at = (h) => u.clone().multiplyScalar(Math.cos(h)).addScaledVector(west, Math.sin(h)).multiplyScalar(Math.cos(dec)).addScaledVector(pole, -Math.sin(dec));
        let h0 = 0, best = 9;
        for (let h = -Math.PI; h < Math.PI; h += 0.02) { const e = Math.abs(at(h).y - 0.22) + (h > 0 ? 0.02 : 0); if (e < best) { best = e; h0 = h; } }
        const d = at(h0), hf = Math.atan(Math.tan(THREE.MathUtils.degToRad((surfaceCamera.fov || 60) / 2)) * (innerWidth / innerHeight));
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(d.x, -d.z) + hf * 0.65);
        u.applyQuaternion(q); west.applyQuaternion(q); pole.applyQuaternion(q);
        window.HZStartHour = h0;
      }
      const airlessSky = profile.atmosphere === "none";
      haloSprite.visible = core.visible = rays.visible = false;
      // แสงเรืองคำนวณในเชดเดอร์ ไม่ใช้รูปภาพ จึงไม่มีเม็ดสีเพี้ยน
      const dim = THREE.MathUtils.clamp(Math.pow(profile.irradianceRatio, 0.25), 0.18, 1); // ไกลดาวฤกษ์ แสงเรืองยิ่งน้อย
      const size = Math.min(Math.max(starRadius * 9, D * 0.45 * dim), D * 2);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
        uniforms: { uDisc: { value: 2 * starRadius / size }, uColor: { value: new THREE.Color(profile.starColor) }, uRays: { value: bigStar ? 0 : 1 }, uPower: { value: bigStar ? 0.3 : haloOpacity } },
        vertexShader: "varying vec2 p; void main(){ p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform vec3 uColor; uniform float uRays, uPower, uDisc; varying vec2 p;
          void main(){
            float r = length(p), k = max(0.0, 1.0 - r), a = atan(p.y, p.x), spikes = 0.0;
            for (int i = 0; i < 3; i++) {
              float d = r * abs(sin(a - 0.26 - float(i) * 1.0472));
              spikes += exp(-pow(d / (0.0025 + 0.006 * k), 2.0)) * exp(-r * (3.0 + float(i)));
            }
            float streak = pow(abs(sin(a * 23.0 + sin(a * 7.0) * 2.0) * sin(a * 41.0)), 8.0) * exp(-r * 7.0);
            float halo = exp(-r * 11.0) + 0.35 * exp(-r * 3.5);
            float e = max(r - uDisc * 0.92, 0.0);
          float v = uPower * (0.8 * exp(-e * 16.0) + 0.55 * exp(-e * 4.0)) * k;
            gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.08), min(v, 1.0));
          }`
      }));
      
      glow.renderOrder = 3; skyScene.add(glow);
      const heavens = new THREE.Group(); skyScene.add(heavens);
      const pts = [];
      for (let n = 0; n < 2500; n++) {
        const y = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - y * y);
        pts.push(skyR * q * Math.cos(a), skyR * y, skyR * q * Math.sin(a));
      }
      const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const clarity = ({ none: 1, thin: 0.9, "CO2 thin": 0.9, "N2/O2": 0.8, H2O: 0.5, "H/He": 0.25, "H/He/CH4": 0.25, dust: 0.3, hot: 0.25, "CO2 thick": 0.04 })[profile.atmosphere] ?? 0.7;
    const glare = { uSun: { value: new THREE.Vector3(0, -1, 0) }, uGlare: { value: 0 } };
    starMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, glare);
      sh.vertexShader = "uniform vec3 uSun; varying float vGlare;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vGlare = dot(normalize(mat3(modelMatrix) * position), uSun);");
      sh.fragmentShader = "uniform float uGlare; varying float vGlare;\n" + sh.fragmentShader.replace("vec4 diffuseColor = vec4( diffuse, opacity );", "vec4 diffuseColor = vec4( diffuse, opacity * (1.0 - 0.93 * uGlare * smoothstep(0.45, 0.99, vGlare)) );");
    };
    const orbiting = [], wp = new THREE.Vector3();
    const labels = [{ obj: star, text: profile.starName }], edge = new THREE.Vector3();
    const tagLayer = document.createElement("div"), tagButton = document.createElement("button");
    tagLayer.id = "surface-tags"; tagButton.id = "surface-tag-toggle"; tagButton.type = "button";
    tagLayer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden;";
    tagButton.style.cssText = "position:fixed;left:calc(16px + env(safe-area-inset-left,0px));top:calc(64px + env(safe-area-inset-top,0px));z-index:90;padding:8px 12px;border-radius:8px;border:1px solid #475569;background:rgba(15,23,42,.85);color:#e2e8f0;font-size:13px;";
    let showTags = true;
    try { showTags = localStorage.getItem("hz-tags") !== "off"; } catch (e) {}
    const paintToggle = () => { tagButton.textContent = showTags ? "ชื่อดาว: เปิด" : "ชื่อดาว: ปิด"; tagLayer.style.display = showTags ? "" : "none"; };
    tagButton.onclick = () => { showTags = !showTags; try { localStorage.setItem("hz-tags", showTags ? "on" : "off"); } catch (e) {} paintToggle(); };
    paintToggle();
    document.body.append(tagLayer, tagButton);
      heavens.add(new THREE.Points(starGeo, starMat));
      // พิกัด [RA, Dec (องศา), ระยะ (พาร์เซก), ความสว่างปรากฏจากโลก]
      const eq = (ra, dec) => {
        const a = THREE.MathUtils.degToRad(ra), d = THREE.MathUtils.degToRad(dec);
        return u.clone().multiplyScalar(Math.cos(d) * Math.cos(a)).addScaledVector(west, -Math.cos(d) * Math.sin(a)).addScaledVector(pole, Math.sin(d));
      };
      const HOSTS = [["proxima", 217.43, -62.68, 1.30], ["trappist-1", 346.62, -5.04, 12.47], ["kepler-452", 296.0, 44.28, 552], ["k2-18", 172.56, 7.59, 38], ["55 cnc", 133.15, 28.33, 12.6], ["16 cyg", 295.47, 50.52, 21.1], ["47 uma", 164.87, 40.43, 13.8]];
      const BRIGHT = window.HZ_BRIGHT;
      const planetName = String(profile.hostName || profile.seedName || "").toLowerCase();
      const host = HOSTS.find(x => planetName.startsWith(x[0]));
      const hostPos = host ? eq(host[1], host[2]).multiplyScalar(host[3]) : new THREE.Vector3();
      const sky2 = BRIGHT.map(x => ({ v: eq(x[0], x[1]).multiplyScalar(x[2]).sub(hostPos), d0: x[2], m: x[3] }));
      if (host) sky2.push({ v: hostPos.clone().negate(), d0: 10, m: 4.83, sun: true }); // ดวงอาทิตย์ของเรามองจากดาวดวงนั้น
      const brightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, fog: false, depthWrite: false });
      sky2.forEach(x => {
        const d = x.v.length(), mag = x.m + 5 * Math.log10(d / x.d0);
        if (mag > 6) return;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(skyR * THREE.MathUtils.clamp(0.0034 - mag * 0.0005, 0.0008, 0.0045), 10, 8), x.sun ? brightMat.clone() : brightMat);
        if (x.sun) dot.material.color.set(0xfff1b0);
        dot.position.copy(x.v).normalize().multiplyScalar(skyR * 0.96); heavens.add(dot);
      });
      const galaxy = new THREE.Mesh(new THREE.SphereGeometry(skyR * 0.99, 48, 32), new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uPole: { value: eq(192.86, 27.13) }, uCentre: { value: eq(266.4, -28.94) }, uOp: { value: 0 } },
        vertexShader: "varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform vec3 uPole, uCentre; uniform float uOp; varying vec3 q;
          float h(vec3 p){ p = fract(p * 0.3183099 + 0.1) * 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          float n(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.0-2.0*f);
            return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
                       mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+1.0),f.x), f.y), f.z); }
          float fbm(vec3 p){ return 0.5*n(p) + 0.25*n(p*2.1) + 0.15*n(p*4.3) + 0.1*n(p*9.0); }
          void main(){
            vec3 d = normalize(q); float b = dot(d, uPole), c = max(0.0, dot(d, uCentre));
            float band = exp(-b*b / (0.012 + 0.03 * pow(c, 4.0)));
            float cloud = pow(fbm(d * 9.0), 2.0) * 2.2, dust = smoothstep(0.42, 0.68, fbm(d * 14.0 + 5.0)) * exp(-b*b / 0.003);
            float v = band * cloud * (0.45 + 1.1 * pow(c, 3.0)) * (1.0 - 0.75 * dust);
            gl_FragColor = vec4(mix(vec3(0.28, 0.5, 1.0), vec3(0.55, 0.72, 1.0), pow(c, 3.0)), clamp(v * uOp * 0.45, 0.0, 1.0));
          }`
      }));
      heavens.add(galaxy);
      const sunDir = { value: new THREE.Vector3() }, moonFade = { value: 1 };
      (profile.moons || []).slice(0, 5).forEach((m, n) => { // มีเฉพาะดาวบริวารที่ยืนยันแล้วของระบบสุริยะ
        const moon = new THREE.Mesh(new THREE.SphereGeometry(Math.max(skyR * 0.0018, 0.92 * skyR * ((m.realRadiusEarth || 0.1) * 6371 / (m.realKm || 500000)) * ((starRadius / D) / Math.tan(THREE.MathUtils.degToRad((profile.angularDiameterDeg || 0.53) / 2)))), 48, 32), new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          uniforms: { map: { value: createMoonTexture(m.color || "#c9ccd1") }, uSun: sunDir, uFade: moonFade },
          vertexShader: "varying vec2 p; varying vec3 n; void main(){ p = uv; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: "uniform sampler2D map; uniform vec3 uSun; uniform float uFade; varying vec2 p; varying vec3 n; void main(){ float lit = max(dot(normalize(n), uSun), 0.0); gl_FragColor = vec4(texture2D(map, p).rgb * (0.04 + 1.15 * pow(lit, 0.8)) * uFade, 1.0); }"
        }));
        const a = 2.75 + n * 0.3; // อยู่เกือบตรงข้ามดาวฤกษ์ จึงขึ้นตอนกลางคืน
        moon.position.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(west, -Math.sin(a)).addScaledVector(pole, 0.12 * (n % 3)).normalize().multiplyScalar(skyR * 0.92);
        heavens.add(moon);
        labels.push({ obj: moon, text: m.name || "ดาวบริวาร" });
        const en = String(m.name || "").toLowerCase();
        const [days, inc] = [["moon", 27.32, 5.1], ["phobos", 0.319, 1.1], ["deimos", 1.263, 1.8], ["ganymede", 7.155, 0.2], ["callisto", 16.69, 0.3], ["europa", 3.551, 0.5], ["enceladus", 1.37, 0], ["titan", 15.95, 0.3], ["rhea", 4.518, 0.3], ["triton", 5.877, 157], ["titania", 8.706, 0.1], ["oberon", 13.46, 0.1], ["io", 1.769, 0]]
          .find(([k]) => new RegExp("\\b" + k + "\\b").test(en))?.slice(1) || [3 + n * 4, 1];
        orbiting.push({ mesh: moon, a: Math.random() * Math.PI * 2, roll: (Math.random() - 0.5) * 2.6, r: moon.position.length(), inc: THREE.MathUtils.degToRad(inc), speed: 0.08 / days });
      });
      const base = { irr: skyMat.uniforms.uIrradiance.value, sun: sunLight.intensity, amb: ambient.intensity, fog: surfaceScene.fog.color.clone() };
      const started = performance.now(), dir = new THREE.Vector3();
      const sky = skyMat.uniforms, top0 = sky.uTop.value.clone(), hor0 = sky.uHorizon.value.clone();
      const mars = profile.biome === "mars"; // อาทิตย์ตกบนดาวอังคารออกสีฟ้า
      const [dTop, dHor, dSun] = ({ "N2/O2": [0x3a3f78, 0xff8a45, 0xff7a2e], "CO2 thin": [0x4a4f6e, 0x6f9fd8, 0x9cc4ff], "CO2 thick": [0x5a3416, 0x9a5a1e, 0xd0701c],
        dust: [0x5b4a4a, 0xc58a5a, 0xffa25a], H2O: [0x39406a, 0xf0a060, 0xff8c42], thin: [0x2b355c, 0xc9957a, 0xffb27a], hot: [0x2a0d08, 0x8a2a12, 0xff5a1e],
        "H/He": [0x2e3a62, 0xc8a070, 0xffc07a], "H/He/CH4": [0x061a38, 0x1f6f8f, 0x8fd8e0] })[profile.atmosphere] || [0x3a3f78, 0xff8a45, 0xff7a2e];
      const duskTop = new THREE.Color(dTop), duskHor = new THREE.Color(dHor);
      const nightTop = new THREE.Color(0x02040c), nightHor = new THREE.Color(0x0a1022);
      const sunBase = sunLight.color.clone(), discBase = star.material.color.clone(), warm = new THREE.Color(dSun);
      let simT = 0, lastT = performance.now();
      dayTick = () => {
      const nowT = performance.now(); simT += (nowT - lastT) * (window.HZPaused ? 0 : window.HZSpeed || 1); lastT = nowT;
        const h = window.HZHour != null && !profile.tidalLocked ? window.HZHour : profile.tidalLocked ? window.HZStartHour : (window.HZStartHour ?? -0.45) + (simT / 240000) * Math.PI * 2; // กลางวัน 2 นาที กลางคืน 2 นาที
        dir.copy(u).multiplyScalar(Math.cos(h)).addScaledVector(west, Math.sin(h)).multiplyScalar(Math.cos(dec)).addScaledVector(pole, -Math.sin(dec));
        const day = THREE.MathUtils.smoothstep(dir.y, -0.12, 0.2);
        star.position.copy(dir).multiplyScalar(D); glow.position.copy(star.position); glow.quaternion.copy(skyCamera.quaternion);
        star.visible = glow.visible = dir.y > -0.1;
        heavens.quaternion.setFromAxisAngle(pole, h);
        starMat.opacity = airlessSky ? 0.9 : (1 - day) * clarity;
        brightMat.opacity = starMat.opacity; galaxy.material.uniforms.uOp.value = starMat.opacity;
        const high = Math.sqrt(THREE.MathUtils.clamp(dir.y / 0.5, 0, 1)); // ดาวยิ่งสูง แสงยิ่งแรง
        const dusk = airlessSky ? 0 : Math.max(0, 1 - Math.abs(dir.y - 0.06) / 0.42);
        sunDir.value.copy(dir);
        moonFade.value = airlessSky ? 1 : 1 - 0.55 * day;
      glare.uSun.value.copy(dir);
      glare.uGlare.value = dir.y > -0.1 ? 1 : 0;
      heavens.updateMatrixWorld(true);
      heavens.children.forEach((o) => { // จุดดาวสว่างจางลงเมื่ออยู่ใกล้ดาวฤกษ์
        if (!o.material?.isMeshBasicMaterial) return;
        if (o.material === brightMat) o.material = brightMat.clone();
        const near = glare.uGlare.value * THREE.MathUtils.smoothstep(o.getWorldPosition(wp).normalize().dot(dir), 0.45, 0.99);
        o.material.opacity = starMat.opacity * (1 - 0.93 * near);
      });
      const seconds = simT / 1000;
      orbiting.forEach((o) => { // ดาวบริวารโคจร ดวงในเร็วกว่า
        const a = o.a + seconds * o.speed;
        o.mesh.position.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(west, -Math.sin(a) * Math.cos(o.inc)).addScaledVector(pole, Math.sin(a) * Math.sin(o.inc)).normalize().multiplyScalar(o.r);
        // บีบมุมห่างจากดาวฤกษ์ 0–180° ให้เหลือ 110–180° ดาวบริวารจึงไม่ไปอยู่ชิดดาวฤกษ์
        const dm = o.mesh.position.clone().normalize(), c = THREE.MathUtils.clamp(dm.dot(u), -1, 1);
        const side = dm.addScaledVector(u, -c);
        if (side.lengthSq() < 1e-6) side.copy(west);
        const sep = THREE.MathUtils.degToRad(110) + Math.acos(c) * (70 / 180);
        side.normalize().applyAxisAngle(u, o.roll); // สุ่มทิศของดาวบริวารแต่ละดวง
          o.mesh.position.copy(u).multiplyScalar(Math.cos(sep)).addScaledVector(side.normalize(), Math.sin(sep)).multiplyScalar(o.r);
      });
      const box = surfaceRenderer.domElement.getBoundingClientRect();
      heavens.updateMatrixWorld(true); star.updateMatrixWorld();
      labels.forEach((l) => {
        if (!l.el) {
          l.el = document.createElement("div"); l.el.textContent = l.text;
          l.el.style.cssText = "position:absolute;transform:translateX(-50%);white-space:nowrap;color:#f1f5f9;font-size:12px;text-shadow:0 1px 3px #000,0 0 4px #000;";
          tagLayer.appendChild(l.el);
        }
        l.obj.getWorldPosition(wp);
        const above = wp.y > skyCamera.position.y;
        edge.setFromMatrixColumn(skyCamera.matrixWorld, 1).multiplyScalar(-l.obj.geometry.parameters.radius);
        wp.add(edge).project(skyCamera);
        l.el.style.display = l.obj.visible && above && wp.z < 1 ? "" : "none";
        l.el.style.left = box.left + (wp.x + 1) * box.width / 2 + "px";
        l.el.style.top = box.top + (1 - wp.y) * box.height / 2 + 4 + "px";
      });
        if (airlessSky) {
          sky.uIrradiance.value = base.irr;
        } else {
          sky.uTop.value.copy(nightTop).lerp(top0, day).lerp(duskTop, dusk * 0.7);
          sky.uHorizon.value.copy(nightHor).lerp(hor0, day).lerp(duskHor, dusk);
          sky.uIrradiance.value = THREE.MathUtils.lerp(1, base.irr, day);
          surfaceScene.fog.color.copy(sky.uHorizon.value).multiplyScalar(sky.uIrradiance.value);
        }
        sunLight.position.copy(dir).multiplyScalar(500);
        sunLight.intensity = base.sun * high;
        const redden = airlessSky ? 0 : 1 - high;
        sunLight.color.copy(sunBase).lerp(warm, redden * 0.8);
        star.material.color.copy(discBase).lerp(warm, redden * 0.6);
        glow.material.uniforms.uColor.value.set(profile.starColor).lerp(warm, redden);
        glow.material.uniforms.uPower.value = dim * (airlessSky ? 1 : 0.6 + 0.4 * high);
        if (waveMesh) waveMesh.material.emissiveIntensity = 0.05 + 0.95 * day;
        ambient.intensity = base.amb * (0.3 + 0.7 * day);
        clouds.forEach(c => { c.material.color.setScalar(0.08 + 0.92 * day); });
        villageLights?.(1 - day);
      };
    }

    // === CLOUDS / GAS MIST ===
    if (profile.hasClouds) {
      const cloudTex = createCloudTexture();
      const count = profile.isGas ? 36 : 24;
      for (let i = 0; i < count; i++) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: cloudTex,
          color: profile.isGas
            ? new THREE.Color(profile.secondary || profile.skyHorizon)
            : profile.biome === "venus"
              ? 0xf2c879
              : 0xf4f7fb,
          transparent: true,
          opacity: profile.isGas ? 0.32 + Math.random() * 0.2 : 0.22 + Math.random() * 0.16,
          depthWrite: false
        }));
        const cw = profile.isGas ? 180 + Math.random() * 240 : 95 + Math.random() * 145;
        const ch = profile.isGas ? 48 + Math.random() * 65 : 22 + Math.random() * 30;
        sprite.scale.set(cw, ch, 1);
        sprite.position.set(
          (Math.random() - 0.5) * 760,
          profile.isGas ? 18 + Math.random() * 140 : 75 + Math.random() * 95,
          -90 - Math.random() * 540
        );
        sprite.userData.speed = (0.18 + Math.random() * 0.34) * (profile.wind || 0.3);
        skyScene.add(sprite);
        clouds.push(sprite);
      }
    }

    // === RING ARCH ===
    if (profile.ringStyle) skyScene.add(createRingArch(profile));

    // === DUST / POWDER PARTICLES ===
    if (profile.hasDust && !profile.isGas) {
      const dustGeo = new THREE.BufferGeometry();
      const dustCount = profile.isGas ? 1800 : 1200;
      const dustPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 520;
        dustPos[i * 3 + 1] = Math.random() * (profile.isGas ? 85 : 38);
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 520;
      }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
      const dustMat = new THREE.PointsMaterial({
        color: profile.isGas
          ? new THREE.Color(profile.skyHorizon)
          : profile.biome === "mars"
            ? 0xc77a52
            : 0xb5956b,
        size: 0.3,
        map: createRadialHaloTexture("#ffffff"),
        depthWrite: false,
        transparent: true,
        opacity: profile.isGas ? 0.45 : 0.38
      });
      dustParticles = new THREE.Points(dustGeo, dustMat);
      surfaceScene.add(dustParticles);
    }

    // === RAIN ===
    if (profile.hasRain) {
      const rainGeo = new THREE.BufferGeometry();
      const rainCount = 950;
      const rainPos = new Float32Array(rainCount * 3);
      for (let i = 0; i < rainCount; i++) {
        rainPos[i * 3] = (Math.random() - 0.5) * 350;
        rainPos[i * 3 + 1] = Math.random() * 75;
        rainPos[i * 3 + 2] = (Math.random() - 0.5) * 350;
      }
      rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
      const rainMat = new THREE.PointsMaterial({
        color: 0xb8d4eb,
        size: 0.16,
        transparent: true,
        opacity: 0.45
      });
      rainParticles = new THREE.Points(rainGeo, rainMat);
      surfaceScene.add(rainParticles);
    }

    wallMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(profile.walkLimit + 2, profile.walkLimit + 2, 90, 96, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    surfaceScene.add(wallMesh);
    if (currentGroundMesh?.geometry.index) tileGround(currentGroundMesh);

    window.addEventListener("resize", onSurfaceResize);
  }

  function onSurfaceResize() {
    if (!surfaceRenderer || !surfaceCamera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    surfaceCamera.aspect = w / h;
    surfaceCamera.updateProjectionMatrix();
    surfaceRenderer.setSize(w, h);
  }

  function createJoystick() {
    if (!("ontouchstart" in window) && !navigator.maxTouchPoints) return;
    const base = document.createElement("div"), knob = document.createElement("div");
    base.id = "surface-joystick";
    base.style.cssText = "position:fixed;left:calc(24px + env(safe-area-inset-left,0px));bottom:calc(28px + env(safe-area-inset-bottom,0px));width:128px;height:128px;border-radius:50%;background:rgba(15,23,42,.45);border:2px solid rgba(255,255,255,.35);z-index:85;touch-action:none;user-select:none;-webkit-user-select:none;";
    knob.style.cssText = "position:absolute;left:36px;top:36px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.75);pointer-events:none;";
    base.appendChild(knob);
    let id = null;
    const move = (e) => {
      if (e.pointerId !== id) return;
      const r = base.getBoundingClientRect();
      let x = (e.clientX - r.left - 64) / 48, y = (e.clientY - r.top - 64) / 48;
      const m = Math.max(1, Math.hypot(x, y));
      stick.x = x / m; stick.y = y / m;
      knob.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`;
    };
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null; stick.x = stick.y = 0; knob.style.transform = "";
    };
    base.addEventListener("pointerdown", (e) => { e.preventDefault(); id = e.pointerId; base.setPointerCapture(id); move(e); });
    base.addEventListener("pointermove", move);
    base.addEventListener("pointerup", end);
    base.addEventListener("pointercancel", end);
    document.body.appendChild(base);
  }

  function bindLookControls() {
    const el = surfaceCanvas;
    if (!el) return;

    const onDown = (e) => {
      isDragging = true;
      const p = e.targetTouches ? e.targetTouches[0] : e;
      lastPointer.x = p.clientX;
      lastPointer.y = p.clientY;
      el.style.cursor = "grabbing";
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const p = e.targetTouches ? e.targetTouches[0] : e;
      const dx = p.clientX - lastPointer.x;
      const dy = p.clientY - lastPointer.y;
      lookYaw += dx * 0.004;
      lookPitch = Math.max(-0.65, Math.min(1.15, lookPitch - dy * 0.003));
      lastPointer.x = p.clientX;
      lastPointer.y = p.clientY;
    };
    const onUp = () => {
      isDragging = false;
      if (el) el.style.cursor = "grab";
    };
    const onKeyDown = (e) => keysPressed.add(e.code);
    const onKeyUp = (e) => keysPressed.delete(e.code);

    el.addEventListener("mousedown", onDown);
    el.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    el.addEventListener("touchstart", onDown, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    boundLookCleanup = () => {
      el.removeEventListener("mousedown", onDown);
      el.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      el.removeEventListener("touchstart", onDown);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }

  function startSurfaceLoop() {
    let t = 0;
    function loop() {
      if (!surfaceActive || !surfaceRenderer) return;
      surfaceAnimId = requestAnimationFrame(loop);
      t += 0.016;
      timeUniform.value = t;
      windOffset += 0.02;

      const profile = currentProfile;
      const cy = Math.cos(lookYaw);
      const sy = Math.sin(lookYaw);
      const cp = Math.cos(lookPitch);
      const sp = Math.sin(lookPitch);
      const forward = new THREE.Vector3(sy, 0, -cy).normalize();
      const right = new THREE.Vector3(cy, 0, sy).normalize();

      const moveSpeed = 0.45;
      if (keysPressed.has("KeyW") || keysPressed.has("ArrowUp")) surfaceCamera.position.addScaledVector(forward, moveSpeed);
      if (keysPressed.has("KeyS") || keysPressed.has("ArrowDown")) surfaceCamera.position.addScaledVector(forward, -moveSpeed);
      if (keysPressed.has("KeyD") || keysPressed.has("ArrowRight")) surfaceCamera.position.addScaledVector(right, moveSpeed);
      if (keysPressed.has("KeyA") || keysPressed.has("ArrowLeft")) surfaceCamera.position.addScaledVector(right, -moveSpeed);

      surfaceCamera.position.addScaledVector(forward, -stick.y * moveSpeed);
      surfaceCamera.position.addScaledVector(right, stick.x * moveSpeed);

      if (profile) {
        const p = surfaceCamera.position, d = Math.hypot(p.x, p.z), lim = profile.walkLimit;
        if (d > lim) { p.x *= lim / d; p.z *= lim / d; }
        if (wallMesh) wallMesh.material.opacity = Math.max(0, Math.min(1, (d - lim + 15) / 15)) * 0.16;
        const groundY = sampleTerrainHeight(surfaceCamera.position.x, surfaceCamera.position.z, profile);
        const eyeHeight = profile.oceanOnly ? 4.5 : profile.biome === "cratered" ? 12 : 7.5;
        surfaceCamera.position.y = profile.isEarth ? Math.max(groundY, WATER_Y) + 4.5 : groundY + eyeHeight;
      }

      gasLayers.forEach((l) => {
        l.tex.offset.x = (t * l.speed) % 1;
        if (l.mesh) l.mesh.position.y += Math.sin(t * 0.8 + l.speed * 200) * 0.004;
      });
      clouds.forEach((c) => {
        c.position.x += c.userData.speed * 0.35;
        if (c.position.x > 460) c.position.x = -460;
      });

      if (waveMesh) {
        const wp = waveMesh.geometry.attributes.position;
        const amp = profile?.oceanOnly ? 0.75 : 0.06;
        const maps = waveMesh.material;
        if (maps.normalMap) { maps.normalMap.offset.set(profile.isEarth ? 0 : t * 0.012, profile.isEarth ? t * 0.45 : t * 0.028);
          if (maps.map) maps.map.offset.copy(maps.normalMap.offset); }
        for (let i = 0; i < wp.count; i++) {
          const x = wp.getX(i);
          const z = -wp.getY(i);
          wp.setZ(i, (Math.sin(x * 0.11 + t * 1.3) * Math.cos(z * 0.09 + t * 0.9) + 0.55 * Math.sin((x + z) * 0.21 + t * 2.1)) * amp);
        }
        wp.needsUpdate = true;
        waveMesh.geometry.computeVertexNormals();
      }

      if (dustParticles) {
        const dp = dustParticles.geometry.attributes.position;
        for (let i = 0; i < dp.count; i++) {
          dp.setX(i, dp.getX(i) + 0.14);
          if (dp.getX(i) > 260) dp.setX(i, -260);
          dp.setY(i, dp.getY(i) + Math.sin(t + i) * 0.015);
        }
        dp.needsUpdate = true;
      }

      if (rainParticles) {
        const rp = rainParticles.geometry.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          rp.setY(i, rp.getY(i) - 0.9);
          if (rp.getY(i) < 0) rp.setY(i, 70 + Math.random() * 20);
        }
        rp.needsUpdate = true;
      }

      stormBands.forEach((b) => {
        b.position.x += b.userData.speed * 0.3;
        if (b.position.x > 260) b.position.x = -260;
      });

      const dir = new THREE.Vector3(sy * cp, sp, -cy * cp);
      surfaceCamera.lookAt(
        surfaceCamera.position.x + dir.x,
        surfaceCamera.position.y + dir.y,
        surfaceCamera.position.z + dir.z
      );

      if (!skyCamera) skyCamera = new THREE.PerspectiveCamera();
      skyCamera.copy(surfaceCamera);
      skyCamera.position.set(0, surfaceCamera.position.y, 0);
      skyCamera.updateMatrixWorld();
      [dustParticles, rainParticles].forEach((o) => o && o.position.set(surfaceCamera.position.x, 0, surfaceCamera.position.z));
      if (dayTick) dayTick();
      surfaceRenderer.clear();
      surfaceRenderer.render(skyScene, skyCamera);
      surfaceRenderer.clearDepth();
      surfaceRenderer.render(surfaceScene, surfaceCamera);
    }
    loop();
  }

  window.getSurfaceProfile = getSurfaceProfile;
  window.enterSurfaceView = enterSurfaceView;
  window.exitSurfaceView = exitSurfaceView;
  window.HZLook = (d) => { lookYaw += d; };
})();
