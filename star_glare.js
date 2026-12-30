// แสงดาวฤกษ์แบบภาพถ่ายจากกล้อง: แสงกระเจิงนุ่ม ๆ และ 6 แฉก (วางมุมแบบภาพกล้องเจมส์ เว็บบ์)
// เป็นเอฟเฟกต์ภาพเพื่อการชม
(() => {
  const cache = {}, N = 1024;
  const build = (color) => {
    const c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), img = g.createImageData(N, N), px = img.data, hex = new THREE.Color(color), tint = [hex.r, hex.g, hex.b];
    const gauss = (x) => Math.exp(-x * x);
    // เส้นใยแสงละเอียดรอบแกนกลาง แบบแสงกระเจิงบนหน้าเลนส์ (สุ่มแบบคงที่)
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const ray = Array.from({ length: 720 }, () => rnd() ** 3);
    const arms = [90, 30, -30, -90, -150, 150].map((a) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180), 0.82 + 0.18 * rnd()]); // [x, y, ความยาว]
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / (N / 2) - 1, y = 1 - (j + 0.5) / (N / 2), r = Math.hypot(x, y), o = (j * N + i) * 4;
      px[o + 3] = 255;
      if (r >= 1) continue;
      const edge = (1 - r) * (1 - r);
      const core = gauss(r / 0.03) * 1.5;                                  // ใจกลางขาวจ้า
      const bloom = (0.8 / (1 + (r / 0.055) ** 2) + 0.16 * Math.exp(-r * 4.5)) * edge; // แสงฟุ้งกว้าง
      const at = ((Math.atan2(y, x) / (Math.PI * 2) + 1) % 1) * 720, n0 = at | 0, f = at - n0;
      const fiber = (ray[n0 % 720] * (1 - f) + ray[(n0 + 1) % 720] * f) * 0.55 * Math.exp(-r * 9) * edge;
      let spike = 0;
      for (const [dx, dy, len] of arms) {
        const along = x * dx + y * dy, across = Math.abs(y * dx - x * dy);
        if (along <= 0 || along >= len || across > 0.12) continue;
        const w = 0.004 + 0.008 * along, fade = Math.pow(1 - along / len, 1.8) / (1 + along * 2);
        spike += (gauss(across / w) + 0.28 * gauss(across / (w * 4))) * fade; // แกนคม + ขอบฟุ้ง
      }
      const warm = Math.min(1, r * 4.5);
      for (let k = 0; k < 3; k++) {
        const col = 1 + (0.2 + 0.8 * tint[k] - 1) * warm; // ใจกลางขาว ออกไปด้านนอกเป็นสีของดาว
        px[o + k] = Math.min(255, 255 * (core + (bloom + fiber + spike * 1.25) * col));
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };
  // texture ใหม่ทุกครั้ง (ฉากเดิมทิ้งได้) แต่ใช้ภาพที่วาดไว้แล้วซ้ำ
  window.hzStarGlare = (color) => new THREE.CanvasTexture(cache[color] || (cache[color] = build(color)));
  // ขนาดบนจอลดลงช้า ๆ ตามระยะ (ระยะคิดเป็นจำนวนเท่าของรัศมีดาว)
  window.hzStarGlareSize = (radii) => Math.max(0.36, Math.min(0.85, 1.2 * Math.pow(Math.max(radii, 1), -0.12)));
})();
