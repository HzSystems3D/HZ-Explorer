// ค่าดาวคู่/ดาวสามที่ตรวจกับงานวิจัยและ Wikipedia (ตรวจเมื่อ 2027-01-02) ทับค่าเก่าจาก Open Exoplanet Catalogue
// โครงสร้าง: ดาวแม่ของดาวเคราะห์ (s1) + ดาวคู่หู (s2) • ถ้าคู่หูเป็นดาวสองดวง จะมี pair (คู่ใน)
(() => {
  const B = (window.HZ_BINARY = window.HZ_BINARY || {});
  const MJ = 1 / 1047.57, RJ = 0.10276, YR = 365.25;
  const star = (name, m, r, t, sp) => ({ name, m: +m.toPrecision(4), r: +r.toPrecision(3), t, sp: sp || "", wd: 0 });
  const orbit = (a, years, e, extra) => ({ a, P: years * YR, e, w: 0, sep: 0, noe: 0, ...extra });
  const triple = (host, outer, pairName, x, y, inner, est) => ({
    type: "S", ...outer, s1: host, est: est || "",
    s2: { ...x, name: x.name, m: x.m, n: 2 },
    pair: { name: pairName, ...inner, s1: x, s2: y, m: x.m + y.m },
  });

  // Proxima โคจรรอบคู่ Alpha Centauri A+B
  B.proxima_cen = triple(star("Proxima Cen", 0.1221, 0.141, 2900, "M6 Ve"), orbit(8200, 511000, 0.5), "Alpha Cen AB",
    star("Alpha Cen A", 1.0788, 1.223, 5748, "G2 V"), star("Alpha Cen B", 0.9092, 0.864, 5154, "K1 V"), orbit(23.3, 79.762, 0.5195));

  // Epsilon Indi: ดาว A กับคู่ดาวแคระน้ำตาล Ba+Bb (วงนอกยังไม่รู้รูปร่าง ใช้ระยะ 3 มิติจาก Gaia ≈ 11,700 AU เป็นวงกลม)
  B.nasa_epsinda = triple(star("Epsilon Indi A", 0.782, 0.732, 4568, "K5V"), orbit(11700, Math.sqrt(11700 ** 3 / 0.897), 0, { sep: 1, noe: 1, dist3d: 1 }), "Epsilon Indi Ba+Bb",
    star("Epsilon Indi Ba", 66.92 * MJ, 0.081, 1312, "T1"), star("Epsilon Indi Bb", 53.25 * MJ, 0.082, 972, "T6"), orbit(2.4058, 11.0197, 0.5404));

  // GJ 229: ดาว A กับคู่ดาวแคระน้ำตาล Ba+Bb
  B.nasa_gj229 = triple(star("GJ 229 A", 0.581, 0.549, 3700, "M1V"), orbit(42.9, 349, 0.736), "GJ 229 Ba+Bb",
    star("GJ 229 Ba", 37.7 * MJ, 0.81 * RJ, 900, "T"), star("GJ 229 Bb", 33.4 * MJ, 0.85 * RJ, 775, "T"), orbit(0.0424, 12.1343 / YR, 0.2306));

  // GJ 667: ดาว C (มีดาวเคราะห์) กับคู่ A+B (วงนอกรู้แค่ระยะที่เห็นบนฟ้า)
  B.gj_667_c = triple(star("GJ 667 C", 0.33, 0.348, 3350, "M1.5V"), orbit(230, Math.sqrt(230 ** 3 / 1.428), 0, { sep: 1, noe: 1 }), "GJ 667 AB",
    star("GJ 667 A", 0.65, 0.76, 4270, "K3V"), star("GJ 667 B", 0.448, 0.7, 3998, "K5V"), orbit(12.6, 42.152, 0.5737));

  // LTT 1445: ดาว A (มีดาวเคราะห์) กับคู่ B+C (อุณหภูมิ B และ C เป็นค่าประมาณ)
  B.nasa_ltt1445a = triple(star("LTT 1445 A", 0.286, 0.271, 3337, "M2.5"), orbit(32.2, 216, 0.561), "LTT 1445 BC",
    star("LTT 1445 B", 0.215, 0.236, 3200, "M"), star("LTT 1445 C", 0.161, 0.197, 3100, "M"), orbit(8, 36.2, 0.5), "t");

  // tau Boo B (Justesen et al. 2019: a = 221 AU, P = 2,420 ปี, e = 0.87 ความคลาดเคลื่อนของ a และ P สูง)
  B.nasa_tauboo = { type: "S", ...orbit(221, 2420, 0.87), w: (B.nasa_tauboo || {}).w || 0, est: "r",
    s1: star("tau Boo A", 1.35, 1.42, 6399, "F7 V"), s2: star("tau Boo B", 0.49, 0.48, 3580, "M2") };
})();
