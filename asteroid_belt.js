// แถบดาวเคราะห์น้อย 3 มิติ ใช้ร่วมกันทั้งหน้าปกติและทัวร์
// รูปทรงสร้างด้วยสูตร (ไม่ใช่ภาพสแกนจริง): ก้อนบิดเบี้ยว ผิวแตกเป็นเหลี่ยม หลุมอุกกาบาตหลายขนาด และหมุนคว้างช้า ๆ
(function () {
  const rng = (seed) => { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const unitVec = (rand) => { const z = rand() * 2 - 1, a = rand() * Math.PI * 2, q = Math.sqrt(1 - z * z); return new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), z); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- สัญญาณรบกวน 3 มิติ ----------
  const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
  function noise(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), s = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
    const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz), h = (a, b, c) => hash(ix + a, iy + b, iz + c);
    return L(L(L(h(0, 0, 0), h(1, 0, 0), fx), L(h(0, 1, 0), h(1, 1, 0), fx), fy), L(L(h(0, 0, 1), h(1, 0, 1), fx), L(h(0, 1, 1), h(1, 1, 1), fx), fy), fz) * 2 - 1;
  }

  // ---------- ทรงกลมแบบ icosphere (ไม่มีรอยต่อที่ขั้ว) ----------
  function icosphere(level) {
    const t = (1 + Math.sqrt(5)) / 2;
    const verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => new THREE.Vector3(...v).normalize());
    let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let l = 0; l < level; l++) {
      const cache = new Map(), mid = (a, b) => {
        const key = a < b ? a * 100000 + b : b * 100000 + a;
        if (!cache.has(key)) cache.set(key, verts.push(verts[a].clone().add(verts[b]).normalize()) - 1);
        return cache.get(key);
      };
      const next = [];
      faces.forEach(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); });
      faces = next;
    }
    return { verts, faces };
  }

  function rockGeometry(seed, level) {
    const rand = rng(seed), { verts, faces } = icosphere(level);
    const off = [rand() * 40, rand() * 40, rand() * 40];
    const binary = rand() < 0.3; // บางดวงเป็นสองกลีบติดกัน แบบดาวเคราะห์น้อย Itokawa
    const cuts = Array.from({ length: 4 + Math.floor(rand() * 4) }, () => ({ n: unitVec(rand), d: 0.68 + rand() * 0.28 }));
    const craters = Array.from({ length: level >= 4 ? 90 : level >= 2 ? 16 : 5 }, () => ({ c: unitVec(rand), r: 0.07 + Math.pow(rand(), 4) * 0.6 }));
    const pos = new Float32Array(verts.length * 3), shade = new Float32Array(verts.length);
    const fbm = (v, f, oct) => { let sum = 0, amp = 0.5; for (let i = 0; i < oct; i++) { sum += noise(v.x * f + off[0], v.y * f + off[1], v.z * f + off[2]) * amp; f *= 2.1; amp *= 0.5; } return sum; };
    verts.forEach((v, i) => {
      let r = 1 + fbm(v, 1.3, 2) * 0.55, s = 1;
      if (binary) r *= 0.7 + 0.45 * Math.pow(Math.abs(v.x), 1.4);
      cuts.forEach((c) => { const k = v.dot(c.n); if (k > 0.2 && r * k > c.d) r += (c.d / k - r) * 0.8; }); // หน้าตัดจากการแตกหัก
      craters.forEach((c) => {
        const d = v.distanceTo(c.c) / c.r;
        if (d < 1.5) {
          if (d < 1) { r -= (1 - d * d) * c.r * 0.2; s -= (1 - d) * 0.16; }
          const rim = Math.exp(-Math.pow((d - 1.05) / 0.16, 2)); r += rim * c.r * 0.055; s += rim * 0.13;
        }
      });
      if (level >= 2) { const rough = fbm(v, 5, level >= 4 ? 4 : 2); r += rough * 0.11; s += rough * 0.3; }
      if (level >= 4) r += Math.max(0, noise(v.x * 13 + off[1], v.y * 13 + off[2], v.z * 13 + off[0]) - 0.45) * 0.1; // ก้อนหินบนผิว
      r = clamp(r, 0.45, 1.4);
      pos.set([v.x * r, v.y * r, v.z * r], i * 3);
      shade[i] = clamp(s, 0.6, 1.3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("shade", new THREE.BufferAttribute(shade, 1));
    geo.setIndex(faces.flat());
    geo.computeVertexNormals();
    return geo;
  }

  // ---------- รายละเอียดผิว: เส้นตั้งฉาก (R,G) และความสว่างหิน (B) แบบต่อภาพได้ไร้รอย ----------
  function detailTexture() {
    const N = 512, h = new Float32Array(N * N), alb = new Float32Array(N * N), rand = rng(4242);
    [[8, 1], [16, 0.55], [32, 0.3], [64, 0.18], [128, 0.1]].forEach(([p, amp], o) => {
      const g = Float32Array.from({ length: p * p }, rand), at = (x, y) => g[((y % p) * p) + (x % p)];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = (x / N) * p, v = (y / N) * p, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy;
        const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx, b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx, val = a + (b - a) * fy - 0.5;
        h[y * N + x] += val * amp * 7; alb[y * N + x] += val * amp * (o < 2 ? 0.3 : 0.22);
      }
    });
    for (let i = 0; i < 900; i++) {
      const cx = rand() * N, cy = rand() * N, r = 2 + Math.pow(rand(), 5) * 46, fresh = rand() < 0.12 ? 0.2 : 0.05, R = Math.ceil(r * 1.4);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, d = Math.hypot(x - cx, y - cy) / r;
        if (d > 1.4) continue;
        const k = ((y + N * 2) % N) * N + ((x + N * 2) % N), rim = Math.exp(-Math.pow((d - 1) / 0.18, 2));
        if (d < 1) { h[k] -= (1 - d * d) * r * 0.22; alb[k] -= (1 - d) * 0.05; }
        h[k] += rim * r * 0.06; alb[k] += rim * fresh;
      }
    }
    const data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * 0.5, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * 0.5;
      data.set([clamp(128 - dx * 90, 0, 255), clamp(128 - dy * 90, 0, 255), clamp(150 + alb[k] * 255, 0, 255), 255], k * 4);
    }
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    return tex;
  }

  // ---------- แสง: ส่องจากดวงอาทิตย์ (จุดกำเนิด) ผิวด้านแบบฝุ่นหินในอวกาศ ----------
  const VERT = `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute float shade; attribute vec3 tint; attribute vec3 size; attribute vec4 spin;
    uniform float time, farLimit;
    varying vec3 vObj, vN, vB0, vB1, vB2, vWorld, vColor; varying float vFade;
    vec3 turn(vec3 p) { float a = spin.w * time, c = cos(a), s = sin(a); return p * c + cross(spin.xyz, p) * s + spin.xyz * dot(spin.xyz, p) * (1.0 - c); }
    void main() {
      mat4 m = modelMatrix * instanceMatrix; mat3 m3 = mat3(m);
      vFade = 1.0 - smoothstep(farLimit * 0.5, farLimit, distance((m * vec4(0.0, 0.0, 0.0, 1.0)).xyz, cameraPosition));
      vec4 world = m * vec4(turn(position * size), 1.0);
      vWorld = world.xyz; vObj = position; vN = normal; vColor = tint * shade;
      vB0 = m3 * turn(vec3(1.0 / size.x, 0.0, 0.0)); vB1 = m3 * turn(vec3(0.0, 1.0 / size.y, 0.0)); vB2 = m3 * turn(vec3(0.0, 0.0, 1.0 / size.z));
      gl_Position = projectionMatrix * viewMatrix * world;
      #include <logdepthbuf_vertex>
    }`;
  const FRAG = `
    #include <common>
    #include <logdepthbuf_pars_fragment>
    uniform sampler2D detail; uniform float ambient, sunPower;
    varying vec3 vObj, vN, vB0, vB1, vB2, vWorld, vColor; varying float vFade;
    void triplanar(vec3 p, vec3 w, out vec3 bump, out float light) {
      vec3 x = texture2D(detail, p.zy).rgb, y = texture2D(detail, p.xz).rgb, z = texture2D(detail, p.xy).rgb;
      vec2 nx = x.rg * 2.0 - 1.0, ny = y.rg * 2.0 - 1.0, nz = z.rg * 2.0 - 1.0;
      bump = vec3(0.0, nx.y, nx.x) * w.x + vec3(ny.x, 0.0, ny.y) * w.y + vec3(nz.x, nz.y, 0.0) * w.z;
      light = x.b * w.x + y.b * w.y + z.b * w.z;
    }
    void main() {
      #include <logdepthbuf_fragment>
      if (vFade < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard; // จางแบบโปร่งลายจุด
      vec3 n0 = normalize(vN), w = pow(abs(n0), vec3(4.0)); w /= w.x + w.y + w.z;
      vec3 bumpA, bumpB; float a, b;
      triplanar(vObj * 0.55, w, bumpA, a); triplanar(vObj * 2.3 + 0.37, w, bumpB, b);
      mat3 basis = mat3(vB0, vB1, vB2);
      vec3 geo = normalize(basis * n0), n = normalize(basis * normalize(n0 + bumpA * 0.75 + bumpB * 0.5));
      vec3 L = normalize(-vWorld), V = normalize(cameraPosition - vWorld);
      float mu0 = max(dot(n, L), 0.0), mu = max(dot(n, V), 0.04);
      float sun = (0.6 * mu0 + 0.55 * mu0 / (mu0 + mu)) * smoothstep(-0.08, 0.22, dot(geo, L));
      vec3 albedo = vColor * (0.35 + a * 0.75) * (0.55 + b * 0.75);
      vec3 sky = vec3(0.55, 0.65, 0.9) * (0.5 + 0.5 * n.y) * 0.1;
      gl_FragColor = vec4(albedo * (vec3(1.0, 0.95, 0.86) * sun * sunPower + ambient + sky), 1.0);
    }`;

  // สีตามชนิด: S-type (หินซิลิเกต), C-type (คาร์บอน สีคล้ำ), M-type (โลหะ) — สว่างกว่าจริงเพื่อให้มองเห็น
  const TINT = { S: [0.66, 0.53, 0.39], C: [0.37, 0.34, 0.31], M: [0.57, 0.55, 0.52] };
  const spectralType = (au, rand) => { const k = rand(); if (au < 2.5) return k < 0.65 ? "S" : k < 0.9 ? "C" : "M"; if (au < 2.82) return k < 0.35 ? "S" : k < 0.9 ? "C" : "M"; return k < 0.12 ? "S" : k < 0.92 ? "C" : "M"; };

  function createKit() {
    const detail = detailTexture();
    const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { detail: { value: detail }, time: { value: 0 }, ambient: { value: 0.07 }, sunPower: { value: 1.55 }, farLimit: { value: 1e9 } } });
    const cache = {}, geometry = (level, variant) => cache[level + "_" + variant] || (cache[level + "_" + variant] = rockGeometry(911 + variant * 131 + level * 17, level));
    return { material, geometry, dispose: () => { detail.dispose(); material.dispose(); Object.values(cache).forEach((g) => g.dispose()); } };
  }

  // สร้าง InstancedMesh แยกตามส่วนของวง เพื่อไม่ต้องวาดหินที่อยู่นอกจอ
  function addRocks(kit, group, list, level, variants, owned) {
    const buckets = new Map();
    list.forEach((o, i) => { const key = o.sector + "_" + (i % variants); (buckets.get(key) || buckets.set(key, []).get(key)).push(o); });
    const dummy = new THREE.Object3D();
    buckets.forEach((rocks, key) => {
      const base = kit.geometry(level, +key.split("_")[1]), geo = new THREE.BufferGeometry();
      ["position", "normal", "shade"].forEach((n) => geo.setAttribute(n, base.getAttribute(n)));
      geo.setIndex(base.getIndex());
      const n = rocks.length, tint = new Float32Array(n * 3), size = new Float32Array(n * 3), spin = new Float32Array(n * 4), box = new THREE.Box3();
      const mesh = new THREE.InstancedMesh(geo, kit.material, n);
      let big = 0;
      rocks.forEach((o, i) => {
        dummy.position.copy(o.pos); dummy.rotation.set(o.rot[0], o.rot[1], o.rot[2]); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        tint.set(o.tint, i * 3); size.set(o.size, i * 3); spin.set(o.spin, i * 4);
        box.expandByPoint(o.pos); big = Math.max(big, ...o.size);
      });
      geo.setAttribute("tint", new THREE.InstancedBufferAttribute(tint, 3));
      geo.setAttribute("size", new THREE.InstancedBufferAttribute(size, 3));
      geo.setAttribute("spin", new THREE.InstancedBufferAttribute(spin, 4));
      geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); geo.boundingSphere.radius += big * 1.5;
      group.add(mesh); owned.push(geo);
    });
  }

  function makeRock(rand, pos, k, au, sector) {
    const type = spectralType(au, rand), v = 0.82 + rand() * 0.36, a = unitVec(rand);
    return {
      pos, sector, tint: TINT[type].map((c) => c * v), size: [k * (1 + rand() * 0.45), k * (0.62 + rand() * 0.35), k * (0.75 + rand() * 0.3)],
      rot: [rand() * 6.28, rand() * 6.28, rand() * 6.28], spin: [a.x, a.y, a.z, (0.04 + rand() * 0.3) / (1 + k * 0.04)],
    };
  }

  function dustCloud(rand, count, minAU, maxAU, radius, thickness, gaps, size, opacity) {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      let au; do au = minAU + (rand() + rand()) * 0.5 * (maxAU - minAU) * 1.0 + (rand() - 0.5) * (maxAU - minAU) * 0.3; while (au < minAU || au > maxAU || (gaps && (Math.abs(au - 2.5) < 0.028 || Math.abs(au - 2.82) < 0.022)));
      const a = rand() * Math.PI * 2, r = radius(au);
      p.set([Math.cos(a) * r, (rand() + rand() + rand() - 1.5) * thickness * 0.8, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xa8998a, size, sizeAttenuation: false, transparent: true, opacity, depthWrite: false }));
  }

  // ---------- หน้าปกติ: แถบรอบดาว แบ่ง 3 ชั้นหมุนด้วยอัตราต่างกันตามกฎเคปเลอร์ ----------
  let mainKit = null;
  function buildSystemBelt({ minAU, maxAU, radius, rockUnit, speed, gaps }) {
    mainKit = mainKit || createKit();
    const rand = rng(Math.round(minAU * 997 + maxAU * 89)), group = new THREE.Group(), owned = [], zones = [];
    const width = radius(maxAU) - radius(minAU), thickness = Math.max(width * 0.09, rockUnit * 4);
    for (let z = 0; z < 3; z++) {
      const lo = minAU + ((maxAU - minAU) * z) / 3, hi = minAU + ((maxAU - minAU) * (z + 1)) / 3, zone = new THREE.Group();
      const make = (count, min, max) => Array.from({ length: count }, () => {
        let au; do au = lo + rand() * (hi - lo); while (gaps && (Math.abs(au - 2.5) < 0.028 || Math.abs(au - 2.82) < 0.022));
        const a = rand() * Math.PI * 2, r = radius(au) + (rand() - 0.5) * width * 0.08;
        const pos = new THREE.Vector3(Math.cos(a) * r, (rand() + rand() - 1) * thickness, Math.sin(a) * r);
        return makeRock(rand, pos, rockUnit * (min + Math.pow(rand(), 3) * (max - min)), au, Math.floor((a / (Math.PI * 2)) * 4));
      });
      addRocks(mainKit, zone, make(20, 1.8, 3.6), 3, 3, owned);
      addRocks(mainKit, zone, make(360, 0.45, 1.7), 1, 3, owned);
      zones.push({ zone, rate: speed * Math.pow((minAU + maxAU) / 2 / ((lo + hi) / 2), 1.5) });
      group.add(zone);
    }
    const dust = dustCloud(rand, 2600, minAU, maxAU, radius, thickness, gaps, 1.1, 0.45);
    group.add(dust); owned.push(dust.geometry, dust.material);
    return {
      group,
      step(dt, realistic, viewDistance) {
        // จุดฝุ่นมีขนาดพิกเซลคงที่ ซูมออกแล้วจะอัดกันจนดูแถบหนาขึ้น จึงให้จางลงตามระยะกล้อง
        const near = Math.min(1, (radius(maxAU) * 3.5) / Math.max(1, viewDistance || 1));
        dust.material.opacity = Math.min(0.07, 0.45 * near * near); // ซูมเข้าไม่สว่างขึ้น ซูมออกไกลยังจางลงตามเดิม
        dust.visible = near > 0.12;
        mainKit.material.uniforms.time.value += dt;
        mainKit.material.uniforms.ambient.value = realistic ? 0.08 : 0.95;
        zones.forEach((z) => (z.zone.rotation.y -= z.rate * dt));
      },
      dispose: () => owned.forEach((o) => o.dispose()),
    };
  }

  // ---------- ทัวร์: บินเหนือแถบเล็กน้อย แล้วเลาะขึ้นลงผ่านระหว่างก้อนหิน ----------
  window.buildAsteroidBelt = function (unit) {
    const kit = createKit(), rand = rng(2026), group = new THREE.Group(), owned = [];
    kit.material.uniforms.farLimit.value = 4200;
    // เส้นทางกล้องตามมุมรอบดวงอาทิตย์ (ครบรอบแล้วต่อกันพอดี)
    const path = (a) => ({ r: 2.72 * unit + 95 * Math.sin(a * 5) + 35 * Math.sin(a * 11), y: 62 + 42 * Math.sin(a * 7) + 16 * Math.sin(a * 13 + 1) });
    const place = (a, r, y, k) => {
      const c = path(a), dr = r - c.r, dy = y - c.y, d = Math.hypot(dr, dy) || 0.01, need = k * 1.9 + 11; // กันกล้องชนหิน
      const f = d < need ? need / d : 1;
      const rr = c.r + dr * f, yy = c.y + dy * f;
      return makeRock(rand, new THREE.Vector3(Math.cos(a) * rr, yy, Math.sin(a) * rr), k, rr / unit, Math.floor((((a / (Math.PI * 2)) % 1 + 1) % 1) * 16));
    };
    const scatter = (count, min, max, spread, height) => Array.from({ length: count }, () => {
      const a = rand() * Math.PI * 2;
      const au = rand() < 0.6 ? 2.72 + (rand() + rand() - 1) * spread : 2.06 + rand() * 1.22;
      return place(a, au * unit, (rand() + rand() - 1) * height, min + Math.pow(rand(), 3) * (max - min));
    });
    // ก้อนยักษ์เรียงข้างเส้นทาง ให้กล้องบินลอดผ่าน
    const heroes = Array.from({ length: 50 }, (_, i) => {
      const a = ((i + rand() * 0.6) / 50) * Math.PI * 2, c = path(a), k = 13 + Math.pow(rand(), 2) * 22, side = i % 2 ? 1 : -1;
      return place(a, c.r + side * (k * 2 + rand() * 75), c.y + (rand() - 0.62) * (k * 2 + 45), k);
    });
    addRocks(kit, group, heroes, 5, 4, owned);
    addRocks(kit, group, scatter(400, 5, 16, 0.38, 165), 3, 3, owned);
    addRocks(kit, group, scatter(1700, 1.2, 5.5, 0.42, 170), 2, 2, owned);
    const dust = dustCloud(rand, 16000, 2.06, 3.28, (au) => au * unit, 165, true, 3, 0.6);
    dust.material.sizeAttenuation = true;
    // จำกัดขนาดจุดใกล้กล้อง ไม่ให้กลายเป็นสี่เหลี่ยมใหญ่
    dust.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <logdepthbuf_vertex>", "gl_PointSize = min(gl_PointSize, 2.5);\nif (-mvPosition.z > 1600.0 + fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 437.5) * 2400.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n#include <logdepthbuf_vertex>"); };
    const start = performance.now(), tick = () => (kit.material.uniforms.time.value = (performance.now() - start) / 1000);
    const all = dust.geometry.getAttribute("position"), parts = Array.from({ length: 16 }, () => []);
    for (let i = 0; i < all.count; i += 2) { const x = all.getX(i), z = all.getZ(i); parts[Math.min(15, Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 0.5) * 16))].push(x, all.getY(i), z); }
    parts.forEach((list) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3)); geo.computeBoundingSphere();
      const piece = new THREE.Points(geo, dust.material); piece.onBeforeRender = tick; group.add(piece); owned.push(geo);
    });
    group.children.forEach((m) => { if (m.isInstancedMesh) m.onBeforeRender = tick; });
    dust.geometry.dispose(); owned.push(dust.material);
    return { group, path, dispose: () => { owned.forEach((o) => o.dispose()); kit.dispose(); } };
  };
  // ทัวร์: วงแหวนหินครบรอบ กระจายสม่ำเสมอ (แบ่งช่องมุมเท่า ๆ กันแล้วสุ่มภายในช่อง จึงไม่กระจุก)
  window.buildBeltRing = function (radius) {
    const kit = createKit(), rand = rng(777), group = new THREE.Group(), owned = [];
    kit.material.uniforms.ambient.value = 0.16;
    kit.material.uniforms.farLimit.value = 1100; // ไกลกว่านี้เห็นเป็นฝุ่นเท่านั้น
    // count = จำนวนรอบวง, ขนาด min–max, ระยะห่างจากเส้นทางกล้องด้านข้าง near–far
    [[36, 14, 22, 90, 210, 4], [100, 6, 10, 50, 200, 3], [420, 1.4, 3.4, 22, 200, 2]].forEach(([count, min, max, near, far, level]) => {
      const list = Array.from({ length: count }, (_, i) => {
        const a = ((i + rand() * 0.7) / count) * Math.PI * 2, k = min + rand() * (max - min);
        const r = radius + (rand() < 0.5 ? -1 : 1) * (near + rand() * (far - near));
        return makeRock(rand, new THREE.Vector3(Math.cos(a) * r, (rand() + rand() - 1) * 75, Math.sin(a) * r), k, 2.72, Math.floor((a / (Math.PI * 2)) * 12) % 12);
      });
      addRocks(kit, group, list, level, 2, owned);
    });
    const start = performance.now(), tick = () => (kit.material.uniforms.time.value = (performance.now() - start) / 1000);
    group.children.forEach((m) => (m.onBeforeRender = tick));
    const p = new Float32Array(14000 * 3);
    for (let i = 0; i < 14000; i++) {
      const a = rand() * Math.PI * 2, r = radius + (rand() + rand() - 1) * 260;
      p.set([Math.cos(a) * r, (rand() + rand() - 1) * 60, Math.sin(a) * r], i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const dust = new THREE.PointsMaterial({ color: 0xa8998a, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0.45, depthWrite: false });
    dust.onBeforeCompile = (sh) => {
      sh.vertexShader = "varying float vFade;\n" + sh.vertexShader.replace("#include <logdepthbuf_vertex>", "vFade = 1.0 - smoothstep(150.0, 900.0, -mvPosition.z);\n#include <logdepthbuf_vertex>");
      sh.fragmentShader = "varying float vFade;\n" + sh.fragmentShader.replace("vec4 diffuseColor = vec4( diffuse, opacity );", "vec4 diffuseColor = vec4( diffuse, opacity * vFade );");
    };
    group.add(new THREE.Points(geo, dust)); owned.push(geo, dust);

    // วาดเฉพาะก้อนที่อยู่ในมุมมอง (เผื่อขอบ 10%) และไม่ไกลเกินระยะที่มองเห็น
    const sets = group.children.filter((m) => m.isInstancedMesh).map((mesh) => {
      mesh.frustumCulled = false;
      const attrs = [mesh.instanceMatrix, ...["tint", "size", "spin"].map((n) => mesh.geometry.getAttribute(n))];
      return { mesh, attrs, src: attrs.map((a) => a.array.slice()), total: mesh.count, key: "" };
    });
    const frustum = new THREE.Frustum(), proj = new THREE.Matrix4(), ball = new THREE.Sphere();
    const cull = (camera) => {
      camera.updateMatrixWorld();
      proj.copy(camera.projectionMatrix); proj.elements[0] /= 1.1; proj.elements[5] /= 1.1;
      frustum.setFromProjectionMatrix(proj.multiply(camera.matrixWorldInverse));
      sets.forEach((set) => {
        const [m, , size] = set.src, seen = [];
        for (let i = 0; i < set.total; i++) {
          ball.center.set(m[i * 16 + 12], m[i * 16 + 13], m[i * 16 + 14]);
          ball.radius = Math.max(size[i * 3], size[i * 3 + 1], size[i * 3 + 2]) * 1.4;
          if (ball.center.distanceTo(camera.position) < 1100 && frustum.intersectsSphere(ball)) seen.push(i);
        }
        const key = seen.join();
        if (key === set.key) return; // ชุดเดิม ไม่ต้องส่งข้อมูลให้ GPU ใหม่
        set.key = key;
        set.attrs.forEach((a, n) => {
          const w = a.itemSize;
          seen.forEach((i, at) => a.array.set(set.src[n].subarray(i * w, i * w + w), at * w));
          a.needsUpdate = true;
        });
        set.mesh.count = seen.length;
      });
    };
    return { group, cull, dispose: () => { owned.forEach((o) => o.dispose()); kit.dispose(); } };
  };
  window.buildSystemBelt = buildSystemBelt;
})();
