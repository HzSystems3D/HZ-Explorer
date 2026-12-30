// แสงจ้าของดาวฤกษ์แบบภาพจากกล้องเจมส์ เว็บบ์ (กระจกหกเหลี่ยม): 6 แฉกยาว + 2 แฉกสั้นแนวนอนจากขายึดกระจกรอง
// เป็นภาพจำลองเพื่อการชม ไม่ใช่การคำนวณ PSF จริงของกล้อง
(() => {
  const cache = {}, N = 1024;
  const build = (color) => {
    const c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), img = g.createImageData(N, N), px = img.data, hex = new THREE.Color(color), tint = [hex.r, hex.g, hex.b];
    const arms = [90, 270, 30, 150, 210, 330].map((a) => [a, 1, 1]).concat([[0, 0.3, 0.45], [180, 0.3, 0.45]]) // [มุม, ความสว่าง, ความยาว]
      .map(([a, power, len]) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180), power, len]);
    const fringe = [0.86, 1, 1.16], gauss = (x) => Math.exp(-x * x);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / (N / 2) - 1, y = 1 - (j + 0.5) / (N / 2), r = Math.hypot(x, y);
      if (r >= 1) { px[(j * N + i) * 4 + 3] = 255; continue; }
      const edge = (1 - r) * (1 - r);
      const core = gauss(r / 0.016) * 1.4, bloom = (0.85 / Math.pow(1 + (r / 0.038) ** 2, 1.05) + 0.11 * Math.exp(-r * 5)) * edge;
      // วงเลี้ยวเบนรูปหกเหลี่ยมรอบแกนกลาง
      const sector = Math.atan2(y, x) - Math.PI / 6, hr = r * Math.cos(sector - (Math.floor(sector / (Math.PI / 3)) + 0.5) * (Math.PI / 3));
      const ring = Math.pow(0.5 + 0.5 * Math.cos(hr * 210), 3) * 0.24 * Math.exp(-r * 11);
      const spike = [0, 0, 0];
      for (const [dx, dy, power, len] of arms) {
        const along = x * dx + y * dy, across = Math.abs(y * dx - x * dy);
        if (along <= 0 || along >= len || across > 0.05) continue;
        const w = 0.0022 + 0.0045 * along;
        const line = gauss(across / w) + 0.22 * gauss((across - 2.6 * w) / w) + 0.16 * gauss(across / (w * 5));
        const fall = (power * line * Math.pow(1 - along / len, 1.35)) / (1 + along * 2.4);
        for (let k = 0; k < 3; k++) spike[k] += fall * (0.8 + 0.2 * Math.cos(along * 190 * fringe[k])); // ริ้วสีรุ้งจาง ๆ
      }
      const warm = Math.min(1, r * 7), o = (j * N + i) * 4;
      for (let k = 0; k < 3; k++) {
        const col = 1 + (0.25 + 0.75 * tint[k] - 1) * warm; // ใจกลางขาว ออกไปด้านนอกเป็นสีของดาว
        px[o + k] = Math.min(255, 255 * (core + (bloom + ring + spike[k] * 2.1) * col));
      }
      px[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  };
  // texture ใหม่ทุกครั้ง (ฉากเดิมทิ้งได้) แต่ใช้ภาพที่วาดไว้แล้วซ้ำ
  window.hzStarGlare = (color) => new THREE.CanvasTexture(cache[color] || (cache[color] = build(color)));
  // ขนาดบนจอลดลงช้า ๆ ตามระยะ (ระยะคิดเป็นจำนวนเท่าของรัศมีดาว)
  window.hzStarGlareSize = (radii) => Math.max(0.36, Math.min(0.85, 1.2 * Math.pow(Math.max(radii, 1), -0.12)));
})();
