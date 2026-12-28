// แถบดาวเคราะห์น้อยสำหรับทัวร์: หินผิวขรุขระมีหลุมอุกกาบาต วางครบรอบดวงอาทิตย์ 2.06–3.28 AU
(function () {
  // ตัวสุ่มแบบกำหนดค่าเริ่มต้น ให้แถบดาวหน้าตาเหมือนเดิมทุกครั้ง
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  function rockGeometry(seed, wSeg, hSeg, craters) {
    const rand = rng(seed), geo = new THREE.SphereGeometry(1, wSeg, hSeg), pos = geo.attributes.position;
    const waves = Array.from({ length: 14 }, (_, i) => {
      const f = 1.3 + i * 0.55;
      return { d: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(f), ph: rand() * 6.28, amp: 0.21 / f };
    });
    const pits = Array.from({ length: craters }, () => ({ c: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), r: 0.15 + rand() ** 2 * 0.45 }));
    const colors = new Float32Array(pos.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      let h = 1, shade = 0.9;
      waves.forEach((w) => { const s = Math.sin(v.dot(w.d) * 2.2 + w.ph); h += s * w.amp; shade += s * w.amp * 0.35; });
      pits.forEach((p) => {
        const d = v.distanceTo(p.c) / p.r;
        if (d < 1) { h -= (1 - d * d) * p.r * 0.32; shade -= (1 - d) * 0.3; }
        else if (d < 1.35) { const rim = 1 - Math.abs(d - 1.15) / 0.2; if (rim > 0) { h += rim * p.r * 0.07; shade += rim * 0.12; } }
      });
      pos.setXYZ(i, v.x * h, v.y * h, v.z * h);
      const c = Math.max(0.45, Math.min(1.1, shade));
      colors.set([c, c, c], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function rockTexture() {
    const rand = rng(77), c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d"); g.fillStyle = "#b4aca2"; g.fillRect(0, 0, 512, 256);
    const blot = (n, min, max, alpha) => {
      for (let i = 0; i < n; i++) {
        const v = rand() < 0.5 ? 40 : 235;
        g.fillStyle = `rgba(${v},${v - 6},${v - 14},${alpha * rand()})`;
        g.beginPath(); g.arc(rand() * 512, rand() * 256, min + rand() * (max - min), 0, 6.29); g.fill();
      }
    };
    blot(180, 8, 30, 0.22); blot(1500, 2, 7, 0.4); blot(6000, 0.5, 1.8, 0.7);
    for (let i = 0; i < 70; i++) { // หลุมเล็ก: ก้นมืด ขอบสว่าง
      const x = rand() * 512, y = rand() * 256, r = 2 + rand() ** 2 * 10;
      g.fillStyle = "rgba(30,26,22,.45)"; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
      g.strokeStyle = "rgba(240,232,220,.5)"; g.lineWidth = 1 + r * 0.12; g.beginPath(); g.arc(x, y, r, 0.3, 3.3); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4;
    return tex;
  }

  window.buildAsteroidBelt = function (unit) {
    const rand = rng(2026), group = new THREE.Group(), tex = rockTexture(), trash = [tex];
    const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.12, vertexColors: true, roughness: 0.95, metalness: 0.02 });
    trash.push(mat);
    // C-type สีคล้ำ / S-type สีน้ำตาลหิน (ปรับให้สว่างกว่าจริงเพื่อให้มองเห็น)
    const tones = [0x9a948c, 0x827c76, 0xc4ab8c, 0xb59a7e, 0xa8a29a].map((h) => new THREE.Color(h));
    const dummy = new THREE.Object3D();
    const scatter = (total, wSeg, hSeg, craters, minSize, maxSize) => {
      for (let variant = 0; variant < 4; variant++) {
        const geo = rockGeometry(101 + variant * 37 + wSeg, wSeg, hSeg, craters), count = Math.round(total / 4);
        const mesh = new THREE.InstancedMesh(geo, mat, count);
        for (let i = 0; i < count; i++) {
          // ราวครึ่งหนึ่งเกาะกลุ่มใกล้เส้นทางกล้อง (2.72 AU) ที่เหลือกระจายทั้งแถบ
          const au = rand() < 0.55 ? 2.72 + (rand() + rand() - 1) * 0.26 : 2.06 + rand() * 1.22;
          const a = rand() * Math.PI * 2, r = au * unit, k = minSize + rand() ** 3 * (maxSize - minSize);
          dummy.position.set(Math.cos(a) * r, (rand() + rand() - 1) * 110, Math.sin(a) * r);
          dummy.scale.set(k * (0.8 + rand() * 0.6), k * (0.55 + rand() * 0.4), k * (0.7 + rand() * 0.4));
          dummy.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
          dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
          mesh.setColorAt(i, tones[Math.floor(rand() * tones.length)]);
        }
        mesh.frustumCulled = false;
        group.add(mesh); trash.push(geo);
      }
    };
    scatter(480, 36, 26, 9, 8, 30);   // ก้อนใหญ่ เห็นหลุมชัด
    scatter(5600, 9, 7, 2, 1.8, 8);   // ก้อนเล็ก

    // ฝุ่นและหินไกล ๆ ให้เห็นเป็นแถบต่อเนื่อง มีช่องว่างเคิร์กวูดที่ 2.50 และ 2.82 AU
    const n = 30000, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let au; do au = 2.06 + rand() * 1.22; while (Math.abs(au - 2.5) < 0.025 || Math.abs(au - 2.82) < 0.02);
      const a = rand() * Math.PI * 2;
      p.set([Math.cos(a) * au * unit, (rand() + rand() - 1) * 90, Math.sin(a) * au * unit], i * 3);
    }
    const dust = new THREE.BufferGeometry(); dust.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xb8a890, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false });
    group.add(new THREE.Points(dust, dustMat)); trash.push(dust, dustMat);

    const fill = new THREE.DirectionalLight(0xbfd0ff, 0.25); fill.position.set(0, 1, 0); group.add(fill);
    return { group, dispose: () => trash.forEach((o) => o.dispose()) };
  };
})();
