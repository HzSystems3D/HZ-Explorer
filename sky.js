// ท้องฟ้าจริง: ดาวสว่างตามพิกัดจริง + ทางช้างเผือก (ดาวจางเป็นภาพจำลอง) วางตามระนาบสุริยวิถี
window.HZ_BRIGHT = [[101.29,-16.72,2.64,-1.46],[95.99,-52.7,95,-0.74],[219.9,-60.83,1.34,-0.27],[213.9,19.18,11.3,-0.05],[279.2,38.78,7.68,0.03],[79.17,46,13.1,0.08],[78.63,-8.2,264,0.13],[114.8,5.22,3.51,0.34],[24.43,-57.24,43,0.46],[88.79,7.41,168,0.5],[186.65,-63.1,99,0.76],[297.7,8.87,5.13,0.76],[68.98,16.51,20,0.86],[201.3,-11.16,77,0.97],[247.35,-26.43,170,1.06],[116.3,28.03,10.4,1.14],[344.4,-29.62,7.7,1.16],[310.36,45.28,800,1.25],[152.1,11.97,24,1.4],[84.05,-1.2,600,1.69],[85.19,-1.94,380,1.77],[83,-0.3,380,2.23],[81.28,6.35,77,1.64],[86.94,-9.67,198,2.07],[165.93,61.75,38,1.8],[206.9,49.31,32,1.85],[37.95,89.26,133,1.98]];
window.buildRealSky = function () {
  const E = 23.439 * Math.PI / 180, rad = Math.PI / 180;
  const eq = (ra, dec) => { const x = Math.cos(dec * rad) * Math.cos(ra * rad), y = Math.cos(dec * rad) * Math.sin(ra * rad), z = Math.sin(dec * rad);
    return new THREE.Vector3(x, -y * Math.sin(E) + z * Math.cos(E), -(y * Math.cos(E) + z * Math.sin(E))); };
  const sky = new THREE.Group(), pole = eq(192.86, 27.13), centre = eq(266.4, -28.94);
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, "#fff"); r.addColorStop(0.45, "#fff"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  const dot = new THREE.CanvasTexture(c), flat = { depthTest: false, depthWrite: false, transparent: false, blending: THREE.AdditiveBlending };
  const add = (o) => { o.renderOrder = -10; o.frustumCulled = false; sky.add(o); };
  const points = (list, size, shade) => {
    const geo = new THREE.BufferGeometry(); geo.setFromPoints(list);
    add(new THREE.Points(geo, new THREE.PointsMaterial(Object.assign({ map: dot, size: size * Math.min(devicePixelRatio, 2), sizeAttenuation: false, color: new THREE.Color(shade, shade, shade) }, flat))));
  };
  const faint = [], band = [];
  while (faint.length < 4000 || band.length < 9000) {
    const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1), n = v.length();
    if (n > 1 || n < 0.1) continue;
    v.divideScalar(n);
    if (faint.length < 4000) faint.push(v);
    else { v.addScaledVector(pole, -v.dot(pole) * (0.8 + Math.random() * 0.2)); if (Math.random() < 0.35) v.addScaledVector(centre, Math.random() * 0.9); band.push(v.normalize()); }
  }
  points(faint, 1.2, 0.45); points(band, 1, 0.28);
  [[-9, 1, 2.8, 0.85], [1, 2.5, 2.1, 0.65], [2.5, 7, 1.6, 0.5]].forEach(([lo, hi, size, shade]) =>
    points(window.HZ_BRIGHT.filter((s) => s[3] >= lo && s[3] < hi).map((s) => eq(s[0], s[1])), size, shade));
  // ดาวกะพริบ: สุ่มตำแหน่ง จังหวะ และความเร็วต่างกัน
  const tw = faint.filter(() => Math.random() < 0.09), phase = tw.map(() => Math.random() * 100);
  const tg = new THREE.BufferGeometry(); tg.setFromPoints(tw); tg.setAttribute("phase", new THREE.Float32BufferAttribute(phase, 1));
  const tm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uS: { value: 2.2 * Math.min(devicePixelRatio, 2) } },
    vertexShader: "attribute float phase; uniform float uT, uS; varying float a; void main(){ a = pow(0.5 + 0.5 * sin(uT * (0.8 + fract(phase) * 2.2) + phase), 3.0); gl_PointSize = uS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying float a; void main(){ float d = 1.0 - smoothstep(0.25, 0.5, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vec3(0.75) * a * d, 1.0); }" });
  const blink = new THREE.Points(tg, tm); blink.onBeforeRender = () => { tm.uniforms.uT.value = performance.now() / 1000; }; add(blink);
  add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial(Object.assign({ side: THREE.BackSide,
    uniforms: { uPole: { value: pole }, uCentre: { value: centre } },
    vertexShader: "varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uPole, uCentre; varying vec3 q; float h(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y), mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+1.0),f.x), f.y), f.z); } float fbm(vec3 p){ return 0.5*n(p) + 0.25*n(p*2.1) + 0.15*n(p*4.3) + 0.1*n(p*9.0); } void main(){ vec3 d = normalize(q); float b = dot(d, uPole), c = max(0.0, dot(d, uCentre)); float band = exp(-b*b / (0.012 + 0.03 * pow(c, 4.0))); float cloud = pow(fbm(d * 9.0), 2.0) * 2.2, dust = smoothstep(0.42, 0.68, fbm(d * 14.0 + 5.0)) * exp(-b*b / 0.003); float v = band * cloud * (0.45 + 1.1 * pow(c, 3.0)) * (1.0 - 0.75 * dust); gl_FragColor = vec4(mix(vec3(0.28, 0.5, 1.0), vec3(0.55, 0.72, 1.0), pow(c, 3.0)) * v * 0.28, 1.0); }" }, flat))));
  // ภาพถ่ายทางช้างเผือกจริง (ถ้ามีไฟล์ textures/sky_milkyway.jpg) พิกัดกาแล็กซี ใจกลางกาแล็กซีอยู่กลางภาพ
  // เครดิตภาพแสดงบนจอตามไฟล์ที่ใช้ (ดูด้านล่าง)
  const drawn = [sky.children[0], sky.children[1], ...sky.children.slice(-2)]; // ดาวจาง แถบดาว ดาวกะพริบ หมอกจำลอง
  const x = centre.clone().addScaledVector(pole, -centre.dot(pole)).normalize(), y = new THREE.Vector3().crossVectors(pole, x);
  // ปรับหน้าตาพื้นหลังได้ที่ค่าด้านล่าง: uBright ความสว่าง, uSoft กลบดาวจาง, uBlack ทำฟ้าให้มืด, uColor สีสัน (0 = เทา)
  const photo = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial(Object.assign({ side: THREE.BackSide,
    uniforms: { map: { value: null }, uX: { value: x }, uY: { value: y }, uZ: { value: pole }, uBright: { value: 0.5 }, uTexel: { value: new THREE.Vector2(1 / 6000, 1 / 3000) }, uSoft: { value: 0.0 }, uBlack: { value: 0.0 }, uGamma: { value: 1.0 }, uColor: { value: 1.0 } },
    vertexShader: "varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D map; uniform vec3 uX, uY, uZ; uniform float uBright, uSoft, uBlack, uGamma, uColor; uniform vec2 uTexel; varying vec3 q; void main(){ vec3 d = normalize(q); float l = atan(dot(d, uY), dot(d, uX)), b = asin(clamp(dot(d, uZ), -1.0, 1.0)); vec2 uv = vec2(fract(0.5 - l / 6.2831853), 0.5 + b / 3.14159265); vec3 c = texture2D(map, uv).rgb; vec2 px = uTexel * 1.5; vec3 around = 0.25 * (texture2D(map, uv + vec2(px.x, px.y)).rgb + texture2D(map, uv + vec2(-px.x, px.y)).rgb + texture2D(map, uv + vec2(px.x, -px.y)).rgb + texture2D(map, uv - px).rgb); c = mix(c, around, uSoft); c = pow(max(c - uBlack, 0.0) / (1.0 - uBlack), vec3(uGamma)); c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, uColor); gl_FragColor = vec4(c * uBright, 1.0); }" }, flat)));
  photo.visible = false; add(photo);
  const show = (credit) => (t) => {
    t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; // กันเส้นรอยต่อของภาพ
    photo.material.uniforms.map.value = t; photo.material.uniforms.uTexel.value.set(1 / t.image.width, 1 / t.image.height); photo.visible = true; window.hzSkyPhoto = true;
    window.hzSkyCredit = credit;
    // ซ่อนทางช้างเผือกที่จำลองด้วยโค้ด เหลือภาพจริง
    drawn.forEach((o) => { if (o !== photo) o.visible = false; });
  };
  // ใช้ภาพ ESO ก่อน ถ้าไม่มีจึงใช้ sky_milkyway.jpg (ภาพ NASA ที่แต่งไว้) ถ้าไม่มีทั้งคู่ใช้แบบเดิม
  const loader = new THREE.TextureLoader();
  loader.load("textures/eso0932a.jpg", show("ESO/S. Brunier (CC BY 4.0)"), undefined, () =>
    loader.load("textures/sky_milkyway.jpg", show("NASA/Goddard SVS, Gaia DR2: ESA/Gaia/DPAC"), undefined, () => {}));
  return sky;
};
