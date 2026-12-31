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
    "รัศมี " + parseStarSolarRadius(sys) + " เท่าดวงอาทิตย์", sys.star.age && "อายุ " + sys.star.age, sys.dist && "ระยะจากโลก " + sys.dist, "ดาวเคราะห์ " + sys.planets.length + " ดวง"]);
  const planetInfo = (sys, p) => {
    const a = auOf(sys, p), year = p.discoveryYear || sys.discoveryYear, method = p.discoveryMethod || sys.discoveryMethod;
    const lum = Math.pow(parseStarSolarRadius(sys), 2) * Math.pow(starT(sys) / 5772, 4), flux = lum / (a * a);
    return join([year && "ค้นพบปี " + year, method && "วิธีค้นพบ " + method, p.temp && "อุณหภูมิ " + p.temp, p.mass && "มวล " + p.mass,
      p.realRadiusEarth && "รัศมี " + p.realRadiusEarth + " เท่าโลก", p.periodDays && "คาบ " + p.periodDays + " วัน", a && "ห่างดาว " + a.toFixed(3) + " AU",
      a && "รับแสง " + flux.toFixed(2) + " เท่าโลก (คำนวณ)", a && hzText(sys, a),
      a && "โอกาสเห็นผ่านหน้าดาว " + (parseStarSolarRadius(sys) / (a * 215.03) * 100).toFixed(2) + "% (คำนวณ)", ...moreInfo(sys, p), ...more(sys, p), p.desc]);
  };

  const tx = (th, en) => (currentLang === "en" ? en : th);
  const MORE = [
    [/พุธ|mercury/i, "แกนเหล็กกินรัศมีประมาณ 85% ของดาว  •  อุณหภูมิต่างกันราว 430 ถึง −180°C  •  ยาน MESSENGER และ BepiColombo ถูกส่งไปสำรวจ", "Iron core spans about 85% of its radius  •  Temperatures range from about 430 to −180°C  •  Explored by MESSENGER; BepiColombo was sent to study it"],
    [/ศุกร์|venus/i, "บรรยากาศคาร์บอนไดออกไซด์หนาประมาณ 92 เท่าของโลก  •  ผิวร้อนราว 465°C จากเรือนกระจกรุนแรง  •  หมุนย้อนกลับทิศกับดาวเคราะห์ส่วนใหญ่", "CO2 atmosphere about 92 times Earth's pressure  •  Surface near 465°C from a strong greenhouse effect  •  Rotates backwards"],
    [/^โลก$|^earth$/i, "น้ำปกคลุมผิวราว 71%  •  สนามแม่เหล็กช่วยกันลมสุริยะ  •  มีการเคลื่อนที่ของแผ่นเปลือกโลกซึ่งช่วยควบคุมคาร์บอน", "Water covers about 71%  •  A magnetic field deflects the solar wind  •  Plate tectonics helps regulate carbon"],
    [/อังคาร|mars/i, "มีโอลิมปัสมอนส์ ภูเขาไฟสูงราว 22 กม.  •  มีน้ำแข็งที่ขั้วและร่องรอยน้ำในอดีต  •  ดวงจันทร์สองดวงคือโฟบอสและดีมอส", "Olympus Mons rises about 22 km  •  Polar ice and traces of ancient water  •  Two moons, Phobos and Deimos"],
    [/พฤหัส|jupiter/i, "มวลมากกว่าดาวเคราะห์อื่นรวมกันราว 2.5 เท่า  •  จุดแดงใหญ่เป็นพายุที่ใหญ่กว่าโลก  •  ดวงจันทร์ยูโรปาอาจมีมหาสมุทรใต้น้ำแข็ง", "About 2.5 times the mass of all other planets combined  •  The Great Red Spot is a storm wider than Earth  •  Europa may hide an ocean under its ice"],
    [/เสาร์|saturn/i, "วงแหวนส่วนใหญ่เป็นน้ำแข็ง กว้างมากแต่บาง  •  ความหนาแน่นเฉลี่ยต่ำกว่าน้ำ  •  ดวงจันทร์ไททันมีบรรยากาศหนาและทะเลมีเทน", "Rings are mostly ice, very wide but thin  •  Average density below water  •  Titan has a thick atmosphere and methane seas"],
    [/ยูเรนัส|uranus/i, "แกนหมุนเอียงราว 98° เหมือนนอนตะแคง  •  เป็นดาวยักษ์น้ำแข็ง  •  ยานวอยเอเจอร์ 2 บินผ่านปี 1986", "Tilted about 98°, rolling on its side  •  An ice giant  •  Visited by Voyager 2 in 1986"],
    [/เนปจูน|neptune/i, "ลมแรงได้ราว 2,000 กม./ชม.  •  ค้นพบจากการคำนวณในปี 1846  •  ดวงจันทร์ไทรทันโคจรย้อนทิศ", "Winds reach about 2,000 km/h  •  Predicted by calculation and found in 1846  •  Its moon Triton orbits backwards"],
  ];
  const more = (sys, p) => {
    const hit = sys.id === "sol" && MORE.find((m) => m[0].test(p.name));
    if (hit) return tx(hit[1], hit[2]).split("  •  ");
    const R = num(p.realRadiusEarth), P = num(p.periodDays);
    return [R && tx("ปริมาตรประมาณ " + (R ** 3).toFixed(1) + " เท่าโลก (คำนวณ)", "Volume about " + (R ** 3).toFixed(1) + " × Earth (calculated)"),
      P && tx("หนึ่งปีของดาวนี้เท่ากับ " + (P / 365.25).toPrecision(2) + " ปีโลก", "One year here is " + (P / 365.25).toPrecision(2) + " Earth years")];
  };
  const BELT = () => tx(
    "ตำแหน่ง: ระหว่างวงโคจรดาวอังคารกับดาวพฤหัสบดี ห่างดวงอาทิตย์ประมาณ 2.1–3.3 AU|ชั้นใน (2.06–2.5 AU): พบดาวเคราะห์น้อยชนิดหินซิลิเกต (S-type) มาก|ชั้นกลาง (2.5–2.82 AU): มีหินและคาร์บอนปะปนกัน|ชั้นนอก (2.82–3.28 AU): ส่วนใหญ่เป็นชนิดคาร์บอน (C-type) สีคล้ำ|องค์ประกอบ: C-type ราว 75%, S-type ราว 17% ที่เหลือรวมถึงชนิดโลหะ (M-type)|ดวงเด่น: ซีรีส (ดาวเคราะห์แคระ เส้นผ่านศูนย์กลางราว 940 กม.), เวสตา (ราว 525 กม.), พัลลัส และไฮเจีย|มวลรวมราว 3% ของดวงจันทร์ โดยสี่ดวงใหญ่รวมกันราวครึ่งหนึ่ง|กำเนิด: เศษวัตถุตั้งต้นจากยุคกำเนิดระบบสุริยะ แรงโน้มถ่วงของดาวพฤหัสบดีรบกวนจนรวมเป็นดาวเคราะห์ไม่ได้|ช่องว่างเคิร์กวูด: บริเวณที่มีวัตถุน้อย เกิดจากการสั่นพ้องกับดาวพฤหัสบดี เช่นที่ 2.50 และ 3.27 AU|แม้มีจำนวนมาก แต่ระยะห่างระหว่างกันไกลมาก ยานอวกาศผ่านได้โดยมีโอกาสชนต่ำ|การสำรวจ: ยาน Dawn ศึกษาเวสตา (2011) และซีรีส (2015)",
    "Location: between Mars and Jupiter, about 2.1–3.3 AU from the Sun|Inner belt (2.06–2.5 AU): rich in stony silicate (S-type) asteroids|Middle belt (2.5–2.82 AU): a mix of stony and carbonaceous bodies|Outer belt (2.82–3.28 AU): mostly dark carbonaceous (C-type) bodies|Composition: about 75% C-type, 17% S-type; the rest includes metallic M-type|Notable: Ceres (dwarf planet, about 940 km), Vesta (about 525 km), Pallas and Hygiea|Total mass about 3% of the Moon; the four largest hold about half|Origin: leftover building blocks; Jupiter's gravity stopped them forming a planet|Kirkwood gaps: sparse zones caused by resonances with Jupiter, e.g. 2.50 and 3.27 AU|Though numerous, they are very far apart, so spacecraft rarely come close|Exploration: Dawn studied Vesta (2011) and Ceres (2015)").split("|");

  // ---------- ข้อมูลละเอียดของดาวเคราะห์ ----------
  const DAYS = [[/พุธ|mercury/i, "176 วันโลก"], [/ศุกร์|venus/i, "117 วันโลก"], [/^โลก$|^earth$/i, "24 ชั่วโมง"], [/อังคาร|mars/i, "24 ชม. 39 นาที"], [/พฤหัส|jupiter/i, "9 ชม. 56 นาที"], [/เสาร์|saturn/i, "ประมาณ 10 ชม. 34 นาที"], [/ยูเรนัส|uranus/i, "17 ชม. 14 นาที"], [/เนปจูน|neptune/i, "16 ชม. 6 นาที"]];
  const ATMO = { none: "แทบไม่มีบรรยากาศ ท้องฟ้ามืดแม้ตอนกลางวัน", "N2/O2": "ไนโตรเจนและออกซิเจน แสงกระเจิงจนฟ้าเป็นสีฟ้า", "CO2 thin": "คาร์บอนไดออกไซด์เบาบาง มีฝุ่นลอยในอากาศ", "H/He": "ไฮโดรเจนและฮีเลียมหนาแน่น ไม่มีพื้นแข็งชัดเจน", "H/He/CH4": "ไฮโดรเจน ฮีเลียม และมีเทน ซึ่งทำให้เห็นเป็นสีฟ้า", H2O: "อุดมด้วยไอน้ำ" };
  const GROUND = { arid_terran: "ดินแดนแห้งแล้ง", cratered: "พื้นหินเต็มไปด้วยหลุมอุกกาบาต", earth: "พื้นดินและมหาสมุทร", gas_giant: "ชั้นเมฆแก๊ส ไม่มีพื้นแข็ง", jupiter: "แถบเมฆและพายุ ไม่มีพื้นแข็ง", ice_world: "พื้นน้ำแข็ง", lava: "พื้นหินหลอมเหลว", mars: "ทะเลทรายสีแดงและโขดหิน", neptune: "ชั้นเมฆ ไม่มีพื้นแข็ง", ocean_world: "มหาสมุทรปกคลุมทั้งดวง", rocky: "พื้นหิน", saturn: "ชั้นเมฆ ไม่มีพื้นแข็ง", uranus: "ชั้นเมฆ ไม่มีพื้นแข็ง", venus: "ที่ราบหินภูเขาไฟใต้เมฆหนา" };
  const facts = (sys, p) => {
    const R = num(p.realRadiusEarth), M = num(p.mass) != null ? parsePlanetEarthMass(p) : null, a = auOf(sys, p);
    const day = sys.planets.length >= 8 && DAYS.find((d) => d[0].test(p.name));
    return { R, M, a, day: day && day[1], rho: M && R ? 5.51 * M / R ** 3 : null, g: M && R ? M / R ** 2 : null, esc: M && R ? 11.19 * Math.sqrt(M / R) : null };
  };
  const moreInfo = (sys, p) => {
    const f = facts(sys, p);
    return [f.rho && "ความหนาแน่น " + f.rho.toFixed(2) + " g/cm³ (คำนวณ)", f.g && "แรงโน้มถ่วง " + f.g.toFixed(2) + " เท่าโลก (บุคคลมวล 60 กิโลกรัมจะรู้สึกเสมือนมีน้ำหนัก " + Math.round(60 * f.g) + " กิโลกรัมบนโลก)",
      f.esc && "ความเร็วหลุดพ้น " + f.esc.toFixed(1) + " กม./วินาที", f.day && "กลางวันรวมกลางคืน 1 รอบ " + f.day,
      f.a && "แสงดาวใช้เวลาเดินทางมาถึง " + (f.a * 8.317).toFixed(1) + " นาที", p._moons && p._moons.length && "ดวงจันทร์ในแบบจำลอง " + p._moons.length + " ดวง"];
  };
  const story = (sys, p) => {
    let pr = null; try { pr = window.getSurfaceProfile(p, sys); } catch (e) {}
    const f = facts(sys, p), solar = sys.planets.length >= 8;
    return join([pr && ATMO[pr.atmosphere] && "บรรยากาศ" + (solar ? "" : " (จำลอง)") + ": " + ATMO[pr.atmosphere], pr && GROUND[pr.biome] && "พื้นผิว (ภาพจำลอง): " + GROUND[pr.biome],
      f.rho && "ความหนาแน่น " + f.rho.toFixed(2) + " g/cm³ " + (f.rho > 3.5 ? "คาดว่าประกอบด้วยหินและโลหะเป็นหลัก" : "คาดว่ามีน้ำ น้ำแข็ง หรือแก๊สเป็นสัดส่วนสูง"),
      f.g && "แรงโน้มถ่วง " + f.g.toFixed(2) + " เท่าโลก", pr && "ดาวฤกษ์ปรากฏกว้าง " + pr.angularDiameterDeg.toFixed(2) + "° (จากโลกเห็นดวงอาทิตย์ 0.53°)",
      f.day && "กลางวันรวมกลางคืน " + f.day, pr && pr.tidalLocked && "คาดว่าหันด้านเดียวเข้าหาดาว ด้านนี้จึงเป็นกลางวันตลอด"]);
  };

  // ---------- ข้อมูลดาวฤกษ์ ----------
  const SPEC = { O: "ดาวร้อนจัดสีน้ำเงิน", B: "ดาวร้อนสีน้ำเงินขาว", A: "ดาวสีขาว", F: "ดาวสีขาวเหลือง", G: "ดาวสีเหลืองประเภทเดียวกับดวงอาทิตย์", K: "ดาวสีส้ม เย็นกว่าดวงอาทิตย์", M: "ดาวแคระแดง เย็นและจาง แต่พบมากที่สุด" };
  const starLines = (sys) => {
    const st = sys.star, sol = sys.id === "sol", R = parseStarSolarRadius(sys), M = parseStarSolarMass(sys), L = R * R * Math.pow(starT(sys) / 5772, 4);
    const cls = (String(st.type || st.desc || "").match(/\b([OBAFGKM])\d/) || [])[1];
    return [st.type && "ชนิดสเปกตรัม: " + st.type, cls && "ลักษณะ: " + SPEC[cls], "อุณหภูมิผิว: " + Math.round(starT(sys)).toLocaleString("th-TH") + " เคลวิน",
      sol && "อุณหภูมิแกนกลาง: ประมาณ 15.7 ล้านเคลวิน", "รัศมี: " + R + " เท่าดวงอาทิตย์ (ประมาณ " + Math.round(R * 695700).toLocaleString("th-TH") + " กม.)",
      "มวล: " + (+M.toFixed(3)) + " เท่าดวงอาทิตย์" + (num(st.mass) == null ? " (ประมาณ)" : ""), "กำลังส่องสว่าง: " + (+L.toPrecision(3)) + " เท่าดวงอาทิตย์ (คำนวณ)",
      "แรงโน้มถ่วงที่ผิว: " + (27.9 * M / (R * R)).toFixed(1) + " เท่าโลก (คำนวณ)",
      "อายุ: " + (sol ? "ประมาณ 4,600 ล้านปี" : st.age || "ไม่มีข้อมูล"),
      "ระยะเวลาหมุนรอบตัวเอง: " + (sol ? "ประมาณ 25 วันที่เส้นศูนย์สูตร และ 35 วันใกล้ขั้ว" : st.rotation || "ไม่มีข้อมูล"),
      "องค์ประกอบ: " + (sol ? "ไฮโดรเจนประมาณ 73% ฮีเลียม 25% และธาตุอื่น 2% โดยมวล" : "ส่วนใหญ่เป็นไฮโดรเจนและฮีเลียม (ไม่มีข้อมูลสัดส่วนเฉพาะดวง)"),
      "แหล่งพลังงาน: ปฏิกิริยาฟิวชันหลอมไฮโดรเจนเป็นฮีเลียมที่แกนกลาง", sys.dist && "ระยะจากโลก: " + sys.dist, "ดาวเคราะห์ในระบบ: " + sys.planets.length + " ดวง", st.desc].filter(Boolean);
  };

  let tour = null, warpFx = null, hzKindNow = "cons";
  const SKIP = Symbol("skip"); // สัญญาณว่าผู้ชมกดย้อนกลับ/ถัดไป ให้ตัดฉากที่กำลังเล่น
  // จอยสติ๊กบนผิวดาวต้องไม่ทับปุ่มย้อนกลับ/ถัดไป
  document.head.appendChild(document.createElement("style")).textContent = "body.hz-touring #surface-joystick{bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}";
  // ออกจากทัวร์: เฟดดำ 0.5 วิ แล้วเฟดกลับเข้าหน้าระบบ
  function exitTour() {
    const t = tour; if (!t || t.exiting) return;
    t.exiting = true;
    const veil = el("div", "position:fixed;inset:0;z-index:100000;background:#000;opacity:0;transition:opacity .5s ease;");
    void veil.offsetWidth; veil.style.opacity = 1;
    setTimeout(() => {
      if (tour === t) stopTour();
      warpFx?.remove();
      veil.style.opacity = 0;
      setTimeout(() => veil.remove(), 550);
    }, 550);
  }
  function stopTour() { window.HZSound?.stop();
    if (!tour) return;
    const t = tour; tour = null; window.HZHour = null;
    cancelAnimationFrame(t.raf);
    t.belt?.dispose(); t.oldBelt?.dispose();
    try { window.exitSurfaceView(); } catch (e) {}
    t.renderer.dispose(); t.renderer.forceContextLoss(); t.root.remove(); t.ui.remove();
    document.body.classList.remove("hz-touring");
  }
  const frozen = (t) => t.paused && !t.locked; // ฉากเก็บกวาดตอนกดข้ามต้องไม่ถูกหยุด
  function animate(t, seconds, draw, count) {
    return new Promise((done, fail) => {
      let prev = performance.now(), elapsed = 0, last = 0;
      const tick = (now) => {
        if (tour !== t) return;
        if (t.jump && !t.locked) { if (count) t.countdown?.(); return fail(SKIP); }
        if (!frozen(t)) elapsed += Math.max(0, now - prev);
        prev = now;
        const k = Math.min(1, elapsed / (seconds * 1000));
        draw(k, k - last); last = k;
        if (count) t.countdown?.(seconds * (1 - k), seconds);
        if (k < 1) t.raf = requestAnimationFrame(tick); else { if (count) t.countdown?.(); done(); }
      };
      t.raf = requestAnimationFrame(tick);
    });
  }
  const ease = (k) => k * k * (3 - 2 * k);
  function canvasTex(w, h, paint) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"));
    return new THREE.CanvasTexture(c);
  }
  // กลุ่มจุด: แถบดาวเคราะห์น้อย / แถบไคเปอร์ / เมฆออร์ต
  function cloud(scene, count, inner, outer, thick, color, size) {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = inner + Math.random() * (outer - inner), th = Math.random() * Math.PI * 2;
      const y = thick ? (Math.random() - 0.5) * thick : r * (Math.random() * 2 - 1), q = thick ? r : Math.sqrt(Math.max(0, r * r - y * y));
      a.set([Math.cos(th) * q, y, Math.sin(th) * q], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity: 0.75 }));
    scene.add(pts); return pts;
  }

  // บอกว่าอยู่ในเขตตามเกณฑ์ใด (ทัวร์ HZ นับดาวที่เข้าเกณฑ์ใดเกณฑ์หนึ่ง ป้ายจึงต้องตรงกัน)
  const hzText = (sys, a) => {
    const names = { cons: "Conservative", opt: "Optimistic", kas: "Kasting 1993" }, inside = [], outside = [];
    Object.keys(window.HZA.THEORY).forEach((k) => { const b = window.HZA.boundsFor(sys, k); (a >= b.min && a <= b.max ? inside : outside).push(names[k] || k); });
    if (!outside.length) return tx("อยู่ในเขตเอื้อชีวิต", "Inside the habitable zone");
    if (!inside.length) return tx("อยู่นอกเขตเอื้อชีวิต", "Outside the habitable zone");
    return tx(`อยู่ในเขตเอื้อชีวิตตามเกณฑ์ ${inside.join(", ")} (อยู่นอกเกณฑ์ ${outside.join(", ")})`, `Inside the habitable zone by ${inside.join(", ")} (outside by ${outside.join(", ")})`);
  };
  // ---------- ทัวร์เฉพาะดาวในเขตเอื้อชีวิต (ข้ามระบบ) ----------
  // นับดาวที่อยู่ในเขตตามทฤษฎีใดทฤษฎีหนึ่งใน 3 ทฤษฎีของ hz_analysis.js
  const hzPlanets = (sys) => { const zones = Object.keys(window.HZA.THEORY).map((k) => window.HZA.boundsFor(sys, k));
    return sys.planets.filter((p) => { const a = auOf(sys, p); return zones.some((b) => a >= b.min && a <= b.max); }).sort((x, y) => auOf(sys, x) - auOf(sys, y)); };
  const lightYears = (sys) => sys.id === "sol" ? 0 : num((String(sys.dist || "").match(/\d[\d,.]*/) || [])[0]) ?? 1e9;
  let overviewNext = false;
  function startHZTour() {
    const kind = window.HZA.kind();
    // เรียงตามรายการระบบดาวหน้าเว็บ แล้วเริ่มที่ระบบที่กำลังดูอยู่
    const all = window.hzSortSystems ? window.hzSortSystems(Object.keys(systemsData)) : Object.keys(systemsData);
    const from = Math.max(0, all.indexOf(currentSystemId));
    const queue = [...all.slice(from), ...all.slice(0, from)].filter((k) => hzPlanets(systemsData[k], kind).length);
    if (queue.length) enterTour(queue[0], { queue, n: 0, kind });
  }
  window.startHZTour = startHZTour;

  // ฉากวาร์ป: ผืนผ้าใบแยกต่างหาก จึงเล่นต่อเนื่องได้ระหว่างสลับระบบดาว
  // ดาวพื้นหลังชุดเดียวตลอดการเดินทาง: เป็นจุดตอนหยุด และยืดเป็นเส้นตอนวาร์ป
  let skyCarry = null;
  function makeStarField(scene, camera, sky, calm) {
    const pixel = 1;
    const dirs = [], R = 5000, v = new THREE.Vector3();
    sky.visible = false; // ใช้พื้นหลังแบบโหมดอิสระแทน
    for (let i = 0; i < 1800; i++) { const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - z * z); dirs.push(new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a))); }
    const N = dirs.length, fresh = new Uint8Array(N), bright = new Float32Array(N * 3).fill(1), head = new Float32Array(N * 3), line = new Float32Array(N * 6), c2 = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) c2.set([0, 0, 0, 0.61, 0.64, 0.69], i * 6);
    const dotCanvas = document.createElement("canvas"); dotCanvas.width = dotCanvas.height = 32;
    const dc = dotCanvas.getContext("2d"); dc.fillStyle = "#fff"; dc.beginPath(); dc.arc(16, 16, 15, 0, 7); dc.fill();
    const geo = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); if (c) g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; };
    const flat = { depthTest: false, depthWrite: false, transparent: false, blending: THREE.AdditiveBlending };
    const DOT = 1.5; // จุดกลมเล็ก
    const points = new THREE.Points(geo(head, bright), new THREE.PointsMaterial({ ...flat, color: 0x9ca3af, vertexColors: true, map: new THREE.CanvasTexture(dotCanvas), alphaTest: 0.5, size: DOT, sizeAttenuation: false }));
    const lines = new THREE.LineSegments(geo(line, c2), new THREE.LineBasicMaterial({ ...flat, vertexColors: true }));
    [points, lines].forEach((o) => { o.frustumCulled = false; o.renderOrder = -10; scene.add(o); });

    const axis = new THREE.Vector3(0, 0, -1), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), w = new Float32Array(N), phi = new Float32Array(N);
    // w = ln tan(θ/2): เมื่อยานเคลื่อนที่ w เพิ่มสม่ำเสมอ ดาวจึงไหลออกจากจุดข้างหน้าแบบมีมิติ
    const at = (i, k, out) => { const c = Math.max(-1, Math.min(1, k)), s = Math.sqrt(1 - c * c) * R; return out.copy(axis).multiplyScalar(c * R).addScaledVector(e1, Math.cos(phi[i]) * s).addScaledVector(e2, Math.sin(phi[i]) * s); };
    const draw = () => {
      const STEP = calm ? 6 : 14, LEN = calm ? 0.17 : 0.3, S = Math.floor(N / STEP); // มีเส้นเฉพาะบางดวง
      for (let i = 0; i < N; i++) { at(i, w[i], v); head.set([v.x, v.y, v.z], i * 3); bright.fill(fresh[i] ? shown : 1, i * 3, i * 3 + 3); }
      points.geometry.attributes.color.needsUpdate = true;
      for (let j = 0; j < S; j++) {
        const i = j * STEP; line.set([head[i * 3], head[i * 3 + 1], head[i * 3 + 2]], j * 6 + 3);
        const a = Math.acos(w[i]), tail = !calm ? w[i] + field.stretch * LEN : fresh[i] || a >= 1.25 ? w[i] : Math.cos(a * (1 - 0.24 * Math.min(1, field.stretch)));
        at(i, tail, v); line.set([v.x, v.y, v.z], j * 6);
      }
      points.geometry.attributes.position.needsUpdate = lines.geometry.attributes.position.needsUpdate = true;
      lines.visible = field.stretch > 0.001;
      lines.geometry.setDrawRange(0, S * 2);
      const k = Math.min(1, field.stretch);
      points.material.size = DOT * (1 + 0.9 * k) * pixel;
    };
    let prev = performance.now(), shown = 0; // shown: ความสว่างของดาวที่เข้ามาแทน (โผล่ตอนใกล้หยุด)
    const field = {
      stretch: 0, speed: 0,
      aim(forward) { // ตั้งทิศเดินทาง โดยดาวยังอยู่ตำแหน่งเดิมบนจอ
        axis.copy(forward).normalize(); e1.set(0, 1, 0).cross(axis); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0).cross(axis); e1.normalize(); e2.crossVectors(axis, e1);
        for (let i = 0; i < N; i++) { const d = dirs[i]; w[i] = Math.max(-1, Math.min(1, d.dot(axis))); phi[i] = Math.atan2(d.dot(e2), d.dot(e1)); }
        draw();
      },
      step(paused) {
        const now = performance.now(), dt = paused ? 0 : Math.min(0.05, (now - prev) / 1000); prev = now;
        points.position.copy(camera.position); lines.position.copy(camera.position);
        const reach = Math.max(100, camera.near * 4) / R; points.scale.setScalar(reach); lines.scale.setScalar(reach);
        if (!field.speed && !field.stretch) { if (points.material.size !== DOT) draw(); return; }
        for (let i = 0; i < N; i++) {
          if (calm) { // ขยับเฉียงออกเล็กน้อย; ดวงที่พ้นจอย้ายไปด้านหน้าแบบซ่อนไว้ ค่อยโผล่ตอนใกล้หยุด
            const a = Math.acos(w[i]); if (a >= 1.25) continue;
            const b = a + field.speed * dt * 0.04 * Math.sin(a);
            if (b >= 1.25) { w[i] = 1 - Math.random() * (1 - Math.cos(1.25)); fresh[i] = 1; } else w[i] = Math.cos(b);
          } else { w[i] -= field.speed * dt * 0.25; if (w[i] < -1) w[i] += 2; }
          at(i, w[i], v); dirs[i].copy(v).divideScalar(R);
        }
        draw();
      },
      reveal(k) { shown = k; draw(); if (k >= 1) { fresh.fill(0); shown = 0; } },
      save() { const inv = camera.quaternion.clone().invert(); return { d: dirs.slice(0, N).map((d) => d.clone().applyQuaternion(inv)), f: fresh.slice(), stretch: field.stretch, speed: field.speed }; },
      load(data) { // วางดาวตำแหน่งเดิมเทียบกับกล้อง จึงไม่เห็นรอยต่อตอนสลับระบบ
        for (let i = 0; i < Math.min(N, data.d.length); i++) dirs[i].copy(data.d[i]).applyQuaternion(camera.quaternion);
        fresh.set(data.f); field.stretch = data.stretch; field.speed = data.speed;
        field.aim(v.set(0, 0, -1).applyQuaternion(camera.quaternion));
      }
    };
    field.aim(axis.clone());
    return field;
  }
  // กดปุ่มทัวร์: เฟดดำ 0.25 วิ → สร้างหน้าทัวร์ → ดำจางลง 0.25 วิ → เริ่มทัวร์
  function enterTour(id, hz) {
    const veil = el("div", "position:fixed;inset:0;z-index:100000;background:#000;opacity:0;transition:opacity .25s ease;");
    void veil.offsetWidth; veil.style.opacity = 1;
    setTimeout(() => {
      startTour(id, 0.3, hz);
      requestAnimationFrame(() => requestAnimationFrame(() => { veil.style.opacity = 0; setTimeout(() => veil.remove(), 270); }));
    }, 270);
  }
  async function startTour(id, intro, hz) {
    stopTour();
    if (!hz?.arriving) warpFx?.remove();
    hzKindNow = hz ? hz.kind : "cons";
    const sys = systemsData[id], solar = sys.planets.some((p) => /โลก|earth/i.test(p.name)) && sys.planets.length >= 8;
    let W = innerWidth, H = innerHeight;
    const root = el("div", "position:fixed;inset:0;z-index:250;background:#010309;");
    const ui = el("div", "position:fixed;inset:0;z-index:300;pointer-events:none;");
    const flash = el("div", "position:absolute;inset:0;background:#000;opacity:0;", "", ui);
    const caption = el("div", "position:absolute;left:12px;right:12px;bottom:64px;padding:10px 14px;border-radius:12px;background:rgba(13,17,23,.82);border:1px solid #30363d;color:#e6edf3;font-size:13px;line-height:1.6;", "", ui);
    const exitBtn = el("button", BTN + "position:absolute;right:" + (W < 500 ? 12 : 28) + "px;bottom:calc(20px + env(safe-area-inset-bottom));border-radius:12px;padding:10px " + (W < 500 ? 10 : 16) + "px;pointer-events:auto;", "✕ ออกจากการนำชม", ui);
    exitBtn.onclick = exitTour;
    const side = el("div", "position:absolute;right:12px;width:min(34vw,380px);top:24px;bottom:70px;overflow:auto;padding:14px 16px;border-radius:14px;background:rgba(13,17,23,.86);border:1px solid #30363d;color:#e6edf3;font-size:13px;line-height:1.5;pointer-events:auto;display:none;", "", ui);
    if (W < 700) side.style.cssText += "left:12px;width:auto;top:55%;";
    const showSide = (p, lines) => { clearInterval(tour?.typing); side.innerHTML = ""; if (sys.id !== "sol" && sys.planets.includes(p)) el("span", "float:right;margin-left:8px;padding:3px 10px;border:1px solid #475569;border-radius:8px;background:#161b22;color:#e6edf3;font-size:12px;", tx("พื้นผิวจำลอง", "Simulated surface"), side); el("b", "display:block;font-size:17px;margin-bottom:6px;", p.name, side); (lines || planetInfo(sys, p).split("  •  ")).forEach((line) => el("div", "padding:5px 0;border-top:1px solid #21262d;", line, side)); side.style.display = ""; caption.style.display = "none"; };
    const type = (title, text) => { say(title, ""); const span = caption.lastChild, chars = Array.from(window.TR ? TR(text) : text), rate = Math.max(22, chars.length / 17), t0 = performance.now(), mine = tour, cur = el("span", "margin-left:1px;font-weight:300;", "|", caption); // เคอร์เซอร์ระหว่างพิมพ์
      const id = setInterval(() => { const n = Math.floor((performance.now() - t0) * rate / 1000); if (n > span.textContent.length && n <= chars.length && tour === mine) window.HZSound?.tick(); span.textContent = chars.slice(0, n).join(""); if (n >= chars.length || tour !== mine) { clearInterval(id); cur.remove(); } }, 40); if (mine) mine.typing = id; };
    const say = (title, body) => { clearInterval(tour?.typing); caption.style.display = ""; side.style.display = "none"; caption.innerHTML = ""; el("b", "display:block;font-size:15px;", title, caption); el("span", "", body, caption); };

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(W, H); root.appendChild(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, 0.001, 1e7);
    // จอโทรศัพท์แนวตั้ง: ขยายมุมกล้อง ดาวจะได้ไม่ล้นขอบจอ
    let wide = 1;
    const fitLens = () => { wide = document.body.classList.contains("hz-phone") && W < H ? Math.max(1, 0.85 * H / W) : 1; camera.fov = 2 * Math.atan(Math.tan(Math.PI / 8) * wide) * 180 / Math.PI; camera.updateProjectionMatrix(); };
    fitLens();
    caption.className = "tr-cap"; side.className = "tr-side"; exitBtn.className = "tr-exit";
    const t = (tour = { root, ui, renderer, raf: 0, jump: 0, locked: false, index: 0, phase: "", direct: false, started: false, from: new THREE.Vector3(), arriving: !!hz && hz.arriving !== false });
    document.body.classList.add("hz-touring");
    // ทัวร์ HZ: เตรียมลายผิวดาวของระบบถัดไปไว้ก่อน ตอนข้ามระบบจะได้ไม่ค้าง
    const nextSys = hz && systemsData[hz.queue[hz.n + 1]];
    if (nextSys && window.hzPrewarmPlanet) setTimeout(async () => {
      const pause = () => new Promise((r) => setTimeout(() => r(tour === t), 24));
      try {
        for (const p of nextSys.planets) { if (tour !== t) return; await window.hzPrewarmPlanet(p, pause); }
        if (tour === t) window.hzStarGlare(nextSys.star.color || "#ffd27a").dispose();
      } catch (e) { console.warn("เตรียมระบบถัดไปไม่ได้", e); }
    }, 1500);

    if (sys.planets.some((p) => !p._moons)) window.populatePlanetaryMoons?.(sys);
    const list = [...sys.planets].sort((a, b) => auOf(sys, a) - auOf(sys, b));
    const unit = 1000; // 1 AU = 1000 หน่วย: ระยะและขนาดใช้มาตราส่วนเดียวกัน
    const stars = window.buildRealSky(); stars.scale.setScalar(1000); scene.add(stars);
    const calm = !!hz; // ปรับเฉพาะทัวร์ดาวใน HZ
    const field = makeStarField(scene, camera, stars, calm);
    let sunGlow = 1; // ความแรงแสงดวงอาทิตย์ตอนมองทั้งระบบ
    const Rs = parseStarSolarRadius(sys) * 0.00465047 * unit;
    scene.add(new THREE.AmbientLight(0xffffff, 0.22), new THREE.PointLight(0xfff4e0, 1.7, 0, 0));
    const starColor = sys.star.color || "#ffd27a", sol = sys.id === "sol";
    const plasma = createSolarSurfaceMaterial3D(sys.star.color, sol);
    const star = new THREE.Mesh(new THREE.SphereGeometry(Rs, 96, 96), plasma.material);
    const corona = createSolarCoronaMesh3D(Rs, sys.star.color, sol); scene.add(corona);
    // แฉกแสง 6 แฉกและวงสนามแม่เหล็ก แบบเดียวกับโหมดผู้ชม
    let glowK = 1;
    const glareMap = window.hzStarGlare(starColor);
    const loops = Array.from({ length: 16 }, (_, k) => {
      const mesh = new THREE.LineSegments(createSolarBundleGeometry(Rs, randomUnitVec3(), 0.2 + Math.random() * 0.45, 0.03 + Math.random() * Math.random() * 0.2, 14 + (Math.random() * 14 | 0)), createSolarBundleMaterial(sys.star.color));
      mesh.renderOrder = 3; star.add(mesh);
      return { mesh, life: 7 + Math.random() * 9, offset: k / 16 };
    });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glareMap, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: false }));
    halo.scale.set(0.5, 0.5, 1); scene.add(star, halo);

    const planets = list.map((p, i) => {
      const R = num(p.realRadiusEarth) || 1, size = R * 4.2635e-5 * unit, r = auOf(sys, p) * unit, a = i * 2.4;
      const group = new THREE.Group(); group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(group);
      const tilt = new THREE.Group(); tilt.rotation.z = THREE.MathUtils.degToRad((window.getAxialTilt && window.getAxialTilt(p)) || 0); group.add(tilt);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 48), new THREE.MeshStandardMaterial({ map: get3DPlanetTexture(p), roughness: 0.95 }));
      window.HZNight?.(mesh, p);
      tilt.add(mesh);
      if (/โลก|earth/i.test(p.name) && solar) mesh.add(new THREE.Mesh(new THREE.SphereGeometry(size * 1.02, 48, 48), new THREE.MeshStandardMaterial({ map: get3DEarthCloudTexture(), transparent: true, opacity: 0.8, depthWrite: false })));
      if (p.hasRing) {
        const geo = new THREE.RingGeometry(size * 1.24, size * 2.28, 96), pos = geo.attributes.position, uv = geo.attributes.uv;
        for (let n = 0; n < pos.count; n++) uv.setXY(n, (Math.hypot(pos.getX(n), pos.getY(n)) / size - 1.24) / 1.04, 0.5);
        const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: get3DPlanetaryRingTexture(p), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      window.HZRing?.(ring);
        ring.rotation.x = Math.PI / 2; tilt.add(ring);
        window.HZRingDust?.(ring, p, size);
      }
      // เส้นทางที่กล้องมองดาว: ฝั่งกลางวัน เยื้องให้เห็นเงา
      const view = group.position.clone().add(group.position.clone().negate().normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.75).multiplyScalar(size / Math.sin(Math.atan(0.414 * Math.max(0.46, Math.min(0.68, 0.56 * Math.pow(R, 0.1))))))).add(new THREE.Vector3(0, size, 0));
      const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.3, "#fff"); r.addColorStop(0.5, "rgba(255,255,255,0.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), sizeAttenuation: false, depthWrite: false, depthTest: false, transparent: true }));
      dot.scale.set(0.005, 0.005, 1); group.add(dot);
      // ดาวบริวาร: วางไว้สองข้างของมุมกล้อง จะได้ไม่ถูกดาวแม่บัง
      const face = view.clone().sub(group.position), az = Math.atan2(face.x, face.z) + 0.35;
      let moonReach = 0;
      (p._moons || []).slice(0, 5).forEach((m, n) => {
        const mr = m.realRadiusEarth ? size * m.realRadiusEarth / R : size * (m.sizeMult || 0.1), d = m.realKm ? size * m.realKm / (R * 6371) : size * m.distMult, an = az + [1.35, -1.35, 1.9, -1.9, 0.9][n];
        const skin = /ดวงจันทร์|\bmoon\b/i.test(m.name) ? { map: get3DPlanetTexture(m) } : { color: m.color || 0xb8b8b8 };
        const moon = new THREE.Mesh(new THREE.SphereGeometry(mr, 32, 32), new THREE.MeshStandardMaterial({ ...skin, roughness: 1 }));
        moon.position.set(Math.sin(an) * d, 0, Math.cos(an) * d); moon.userData.moon = m; group.add(moon);
        moonReach = Math.max(moonReach, (d + mr) / size);
      });
      return { p, group, mesh, size, view, dot, moonReach };
    });
    // วงแถบดาวเคราะห์น้อยอยู่ในฉากเดียวกับดาวเคราะห์ตั้งแต่เริ่มทัวร์ รัศมี 2.72 AU
    const beltR = 2.72 * unit;
    const ringBelt = solar && window.buildBeltRing ? window.buildBeltRing(beltR) : null;
    if (ringBelt) scene.add(ringBelt.group);
    const edge = Math.max(...planets.map((o) => o.group.position.length()));
    const v = new THREE.Vector3(), look = new THREE.Vector3();
    const tags = []; // ไม่แสดงป้ายชื่อในทัวร์
    let shift = 0; // เลื่อนดาวไปทางซ้ายเพื่อเว้นที่ให้แถบข้อมูล
    const offset2 = (s) => { shift = s; side.style.opacity = s; side.style.transform = `translateX(${(1 - s) * 40}px)`; if (W >= 700) camera.setViewOffset(W, H, W * 0.17 * s, 0, W, H); else camera.setViewOffset(W, H, 0, H * 0.2 * s, W, H); };
    // เลื่อนดาวไปด้านข้างพร้อมแสดงแถบข้อมูลอย่างนุ่มนวล (to = 0 คือกลับมากลางจอ)
    const slide = (to, seconds = 1.2) => { const from = shift; if (from === to) return Promise.resolve(); return animate(t, seconds, (k) => { offset2(from + (to - from) * ease(k)); render(); }); };
    const onResize = () => { if (tour !== t) return removeEventListener("resize", onResize); W = innerWidth; H = innerHeight; renderer.setSize(W, H); camera.aspect = W / H; fitLens(); offset2(shift); t.layout?.(); };
    addEventListener("resize", onResize);
    const UP = new THREE.Vector3(0, 1, 0);
    // ลากเพื่อหมุนดูรอบดาว
    const cv = renderer.domElement, fingers = new Map();
    let yaw = 0, pitch = 0, gesture = null, pinch = 0, mid = null, lockUntil = 0;
    // ซูมใกล้ ๆ ให้หมุนช้าลงตามระยะจากผิวดาว จะได้เลื่อนดูได้ละเอียด
    const dragSpeed = () => {
      if (!viewing) return 0.006;
      const { o, d0 } = viewing;
      return 0.006 * Math.max(0.15, Math.min(1, (d0 * zoom - o.size) / (d0 - o.size)));
    };
    let first = null; // นิ้วแรก: ตำแหน่งล่าสุด เวลาที่แตะ และมุมกล้องตอนแตะ
    cv.style.touchAction = "none";
    cv.onwheel = (e) => { e.preventDefault(); setZoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); };
    cv.onpointerdown = (e) => {
      if (e.isPrimary) { fingers.clear(); gesture = null; } // กันนิ้วค้างจากเหตุการณ์ที่เบราว์เซอร์ไม่ส่งมา
      fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; mid = null;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      const now = performance.now();
      if (fingers.size === 1) {
        gesture = "one"; first = { x: e.clientX, y: e.clientY, at: now, yaw, pitch, moving: false };
      } else {
        // นิ้วที่สองแตะตามมาติด ๆ: คืนมุมที่เผลอขยับไปแล้ว
        if (gesture === "one" && now - first.at < 300) { yaw = first.yaw; pitch = first.pitch; }
        gesture = "pinch";
      }
    };
    cv.onpointermove = (e) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (gesture === "pinch") {
        if (fingers.size < 2) return;
        const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch && d) setZoom(pinch / d);
        pinch = d;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (mid) { yaw -= (m[0] - mid[0]) * dragSpeed(); pitch -= (m[1] - mid[1]) * dragSpeed(); }
        mid = m;
      } else if (gesture === "one") {
        if (performance.now() < lockUntil) { first.x = e.clientX; first.y = e.clientY; return; } // เพิ่งซูมเสร็จ: รอครู่เดียวแล้วหมุนได้ตามปกติ
        const dx = e.clientX - first.x, dy = e.clientY - first.y;
        if (!first.moving && Math.hypot(dx, dy) < 10) return; // มือสั่นเล็กน้อยไม่นับเป็นการลาก
        if (first.moving) { yaw -= dx * dragSpeed(); pitch -= dy * dragSpeed(); }
        first.moving = true; first.x = e.clientX; first.y = e.clientY;
      }
    };
    cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      pinch = 0; mid = null;
      if (fingers.size) {
        // ยกเหลือนิ้วเดียวหลังซูม: ใช้นิ้วนั้นลากต่อได้ทันที
        if (fingers.size === 1 && gesture === "pinch") {
          const [[x, y]] = fingers.values();
          gesture = "one"; first = { x, y, at: performance.now(), yaw, pitch, moving: false };
          lockUntil = performance.now() + 120;
        }
        return;
      }
      if (gesture === "pinch") lockUntil = performance.now() + 200; // กันมุมกระตุกตอนยกนิ้ว
      gesture = null;
    };
    // ยกครบทุกนิ้วแล้ว: ล้างสถานะ เผื่อเบราว์เซอร์ไม่ส่ง pointerup ของบางนิ้ว
    cv.ontouchend = cv.ontouchcancel = (e) => { if (e.touches.length) return; if (gesture === "pinch") lockUntil = performance.now() + 200; fingers.clear(); gesture = null; pinch = 0; };
    // จบช่วงชมดาว: นิ้วที่ยังค้างอยู่ต้องยกก่อนจึงจะหมุนได้อีก
    const releaseGesture = () => { gesture = fingers.size ? "pinch" : null; };
    // ชมดาวตามเวลาที่กำหนด หยุดเวลาได้ด้วยปุ่มเท่านั้น
    let zoom = 1, viewing = null;
    // [ใกล้สุด, ไกลสุด] เป็นจำนวนเท่าของระยะชมปกติ
    const zoomRange = () => {
      if (!viewing) return [1, 1];
      const { o, d0 } = viewing, half = Math.tan(Math.PI / 8); // ครึ่งมุมมองแนวตั้ง 45°
      // พื้นที่ว่างรอบดาว (พิกเซล) หลังหักแถบข้อมูลและปุ่มด้านล่าง
      const cx = W * 0.33, side2 = Math.min(W * 0.34, 380) + 12;
      const room = Math.max(80, W >= 700 ? Math.min(cx - 12, W - side2 - cx - 12, H / 2 - 70) : Math.min(W / 2 - 12, H * 0.25 - 8));
      // ไกลสุด: ครอบดาวบริวาร/วงแหวนพอดี ถ้าไม่มีก็ให้ดาวกว้างราวครึ่งหนึ่งของพื้นที่
      const reach = Math.max(2, o.moonReach / 0.92, o.p.hasRing ? 2.28 / 0.88 : 0);
      const far = reach * o.size / Math.sin(Math.atan(half * room / (H / 2)));
      // ใกล้สุด: ภาพพื้นผิว 1 พิกเซล ขยายบนจอไม่เกินราว 3 พิกเซล
      const texW = o.mesh.material.map?.image?.width || 512;
      const near = o.size * (1 + (2 * Math.PI / texW) * H * renderer.getPixelRatio() / (2 * half * 3));
      return [Math.max(0.45, Math.min(0.75, near / d0)), 3 * Math.max(1.15, far / d0)];
    };
    const setZoom = (k) => { const [lo, hi] = zoomRange(); zoom = Math.max(lo, Math.min(hi, zoom * k)); };
    const hold = (seconds, center, base, turn, spin, free = true, o = null) => new Promise((done, fail) => {
      let used = 0, last = performance.now(); yaw = pitch = 0; zoom = 1; releaseGesture();
      viewing = o && { o, d0: base.length() };
      const tick = (now) => {
        if (tour !== t) return;
        if (t.jump) { t.countdown?.(); return fail(SKIP); }
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        if (!free) { yaw = pitch = 0; } // ดาวฤกษ์ไม่ให้ลากหมุน
        if (!t.paused) { used += dt; if (spin) spin.rotation.y += dt * 0.3; }
        t.countdown?.(Math.max(0, seconds - used), seconds);
        const v = base.clone().applyAxisAngle(UP, yaw + turn * Math.min(1, used / seconds)), side2 = new THREE.Vector3().crossVectors(UP, v).normalize();
        const elev = Math.asin(v.y / v.length()), tilt = Math.max(-1.3 + elev, Math.min(1.3 + elev, pitch));
        pitch = tilt; v.applyAxisAngle(side2, tilt);
        camera.position.copy(center).addScaledVector(v, free ? zoom : 1); look.copy(center); render();
        if (used < seconds) t.raf = requestAnimationFrame(tick); else { releaseGesture(); t.countdown?.(); done(); }
      };
      t.raf = requestAnimationFrame(tick);
    });
    // ถอยออกจากดาวพร้อมค่อย ๆ หันไปยังดวงถัดไป
    const depart = (center, next) => { const rel = camera.position.clone().sub(center), d0 = look.clone().sub(camera.position).normalize();
      return animate(t, 3, (k) => { const s = ease(k); camera.position.copy(rel).applyAxisAngle(UP, s * 0.5).multiplyScalar(Math.pow(4, s)).add(center);
        const d1 = next.clone().sub(camera.position).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d0, d1), turn = new THREE.Quaternion().slerp(q, s);
        look.copy(camera.position).add(d0.clone().applyQuaternion(turn).multiplyScalar(next.distanceTo(camera.position))); render(); }); };
    tags.forEach((g) => { g.el = el("div", "position:absolute;transform:translateX(-50%);color:#fff;font-size:12px;white-space:nowrap;text-shadow:0 1px 4px #000;", g.name, ui); ui.insertBefore(g.el, caption); });
    const render = () => {
      camera.lookAt(look); stars.position.copy(camera.position); 
      const now = performance.now() / 1000; plasma.uniforms.t.value = now; star.rotation.y = now * 0.3;
      if (corona.material && corona.material.uniforms) corona.material.uniforms.t.value = now;
      let gap = camera.position.length() - Rs;
      halo.scale.setScalar(window.hzStarGlareSize(camera.position.length() / Rs) * glowK);
      halo.material.opacity = Math.max(0, Math.min(1, (camera.position.length() / Rs - 8) / 45)); // ยิ่งเข้าใกล้ แฉกยิ่งจาง
      loops.forEach((l) => { const k = (now / l.life + l.offset) % 1; l.mesh.material.uniforms.o.value = Math.max(0, Math.min(1, k * 4, (1 - k) * 3)); l.mesh.material.uniforms.t.value = now; });
      // มีดาวเคราะห์บังดาวฤกษ์ ต้องไม่เห็นแฉกทะลุออกมา
      const sunward = camera.position.clone().negate(), far2 = sunward.lengthSq();
      if (planets.some((o) => { const p = o.group.position.clone().sub(camera.position), k = sunward.dot(p) / far2; return k > 0 && k < 1 && p.addScaledVector(sunward, -k).length() < o.size; })) halo.material.opacity = 0;
      planets.forEach((o) => {
        // ดาวปลายทาง: เห็นเป็นจุดแสงนิ่ง แล้วค่อยจางเมื่อเข้าใกล้จนเห็นตัวดาว
        const app = o.size / camera.position.distanceTo(o.group.position);
        o.dot.visible = t.beacon === o && app < 0.06;
        if (o.dot.visible) {
          const near = Math.max(0, Math.min(1, (app - 0.004) / 0.056));
          o.dot.material.color.set(0xffffff); o.dot.material.opacity = 1 - near;
          o.dot.scale.setScalar(0.012 + near * 0.02);
        } gap = Math.min(gap, camera.position.distanceTo(o.group.position) - o.size); });
      if (calm && (t.phase === "warp" || t.phase === "arrive")) halo.material.opacity *= sunGlow;
      halo.visible = t.phase !== "warp" || calm; // ตอนมาถึง: เห็นแสงดาวแม่ก่อน // แสงจ้าเล็ก ๆ รอบดาวฤกษ์เมื่อมองจากแถบ // ไม่ใช้แสงเรืองรอบดาวฤกษ์เมื่อมองจากระยะไกล ยกเว้นตอนชมแถบดาวเคราะห์น้อย
      camera.near = t.belt ? 0.5 : Math.max(1e-5, t.oldBelt ? Math.min(3, gap * 0.3) : gap * 0.3); camera.updateProjectionMatrix(); // ในแถบดาวต้องเห็นหินที่อยู่ใกล้กล้อง
      field.step(t.paused); // หลังตั้งค่า near แล้ว
      ringBelt?.cull(camera);
      renderer.render(scene, camera);
      planets.forEach((o) => o.group.children.forEach((c) => {
        const m = c.userData.moon; if (!m) return;
        const show = t.phase === "view" && zoom > 1.08 && root.style.display !== "none" && camera.position.distanceTo(o.group.position) < o.size * 600;
        if (!show) { if (c.userData.el) c.userData.el.style.display = "none"; return; }
        if (!c.userData.el) c.userData.el = el("div", "position:absolute;transform:translateX(-50%);color:#cbd5e1;font-size:11px;white-space:nowrap;text-shadow:0 1px 4px #000;", tx(m.name, m.nameEn || (m.name.match(/\(([^)]+)\)/) || [])[1] || m.name), ui);
        c.getWorldPosition(v).project(camera);
        Object.assign(c.userData.el.style, { display: v.z < 1 ? "" : "none", left: (v.x + 1) * W / 2 + "px", top: (1 - v.y) * H / 2 + 6 + "px" });
      }));
      tags.forEach((g) => {
        v.copy(g.o.position); v.y -= g.r * 1.15; v.project(camera);
        g.el.style.display = root.style.display !== "none" && v.z < 1 ? "" : "none";
        g.el.style.left = (v.x + 1) * W / 2 + "px"; g.el.style.top = (1 - v.y) * H / 2 + "px";
      });
    };
    let toPlanet = false;
    const fly = (seconds, pos, target, arc = 0, each) => { window.HZSound?.warp(seconds);
      const p0 = camera.position.clone(), l0 = look.clone();
      const d0 = look.clone().sub(p0).normalize(), len = l0.distanceTo(p0);
      return animate(t, seconds, (k) => { const s = toPlanet ? ease(ease(k)) : ease(k), turn = ease(Math.min(1, k * 1.6)); camera.position.lerpVectors(p0, pos, s); camera.position.y += Math.sin(Math.PI * s) * arc;
        const d1 = target.clone().sub(camera.position), dist = d1.length(), q = new THREE.Quaternion().setFromUnitVectors(d0, d1.normalize());
        look.copy(camera.position).add(d0.clone().applyQuaternion(new THREE.Quaternion().slerp(q, turn)).multiplyScalar(len + (dist - len) * turn)); each?.(s); render(); }, toPlanet);
    };
    // ระยะจากดาวลดลงทางเดียว (สเกลลอการิทึม) ความเร็วเป็นศูนย์ทั้งต้นและปลาย จึงไม่ทะลุหรือเลยดาว
    const approach = (seconds, o, each) => { window.HZSound?.warp(seconds);
      const c = o.group.position, r0 = camera.position.clone().sub(c), d0 = r0.length(), r1 = o.view.clone().sub(c), d1 = r1.length();
      const u0 = r0.normalize(), swing = new THREE.Quaternion().setFromUnitVectors(u0, r1.normalize()), f0 = look.clone().sub(camera.position).normalize();
      return animate(t, seconds, (k) => {
        const s = k * k * k * (k * (k * 6 - 15) + 10), u = u0.clone().applyQuaternion(new THREE.Quaternion().slerp(swing, ease(Math.min(1, k / 0.65))));
        camera.position.copy(u).multiplyScalar(Math.exp(Math.log(d0) * (1 - s) + Math.log(d1) * s)).add(c);
        const to = c.clone().sub(camera.position), dist = to.length(), q = new THREE.Quaternion().setFromUnitVectors(f0, to.normalize());
        look.copy(camera.position).add(f0.clone().applyQuaternion(new THREE.Quaternion().slerp(q, ease(Math.min(1, k / 0.35)))).multiplyScalar(dist));
        each?.(k); render(); }, true);
    };
    const around = (a, d) => new THREE.Vector3(Math.sin(a) * d, d * 0.45, Math.cos(a) * d);

    const far = Math.max(90, Math.min(edge * 1.5, solar ? 6 * unit : edge * 1.5));
    const starView = new THREE.Vector3(0.3, 0.25, 1).setLength(Rs / Math.sin(Math.atan(0.414 * 0.62)));
    camera.position.copy(starView).multiplyScalar(40);
    const origin = new THREE.Vector3();

    // บินข้ามระยะจริงจากดาวดวงก่อนหน้าเข้าแถบ แล้วสำรวจ 20 วินาที (วินาทีที่ 7–13 หันมองดาวฤกษ์)
    const beltTour = async () => {
      t.phase = "travel"; t.beacon = null;
      await slide(0, 1);
      const r = beltR, a0 = Math.atan2(camera.position.z, camera.position.x);
      const track = (d) => new THREE.Vector3(Math.cos(a0 - d / r) * r, 0, Math.sin(a0 - d / r) * r);
      const step = (x) => ease(Math.max(0, Math.min(1, x)));
      const pose = (k, lift) => {
        const s = k * 20, d = k * Math.PI * r; // 20 วินาที = ครึ่งวง
        camera.position.copy(track(d)); camera.position.y = 12;
        look.copy(track(d + 300)); look.y = Math.sin(s * 0.9) * 8;
        const sunward = step((s - 6.3) / 1.4) * (1 - step((s - 12.3) / 1.4));
        look.lerp(origin, sunward);
        camera.position.y += 30 * sunward + lift;
      };
      const p0 = camera.position.clone(), l0 = look.clone();
      pose(0, 0); const entry = camera.position.clone(), aim = look.clone();
      camera.position.copy(p0); look.copy(l0);
      const leg = camera.position.distanceTo(entry) / unit;
      say(tx("กำลังเดินทางไปยังแถบดาวเคราะห์น้อย", "Heading to the Asteroid Belt"), tx(`ระยะทาง ${leg.toFixed(3)} AU (ประมาณ ${(leg * 149.6).toFixed(1)} ล้านกิโลเมตร)`, `Distance ${leg.toFixed(3)} AU (about ${(leg * 149.6).toFixed(1)} million km)`));
      if (!t.direct) await depart(look.clone(), entry);
      t.direct = false;
      // ยกขึ้นเหนือระนาบวงโคจร เห็นแถบอยู่ข้างหน้า แล้วค่อยลดระดับเข้าไป
      toPlanet = true; await fly(10, entry, aim, 900); toPlanet = false;
      t.started = true; t.phase = "belt"; t.belt = true;
      pose(0, 0); render();
      showSide({ name: tx("แถบดาวเคราะห์น้อย", "Asteroid Belt") }, BELT()); await slide(1, 0.6);
      window.HZSound?.warp(20);
      await animate(t, 20, (k) => { pose(k, 0); render(); }, true);
      await animate(t, 3, (k) => { pose(1, ease(k) * 80); render(); });
      t.belt = null;
    };
    const clearBelt = () => { if (!t.oldBelt) return; star.scale.setScalar(1); corona.scale.setScalar(1); scene.remove(t.oldBelt.group); t.oldBelt.dispose(); t.oldBelt = null; };

    // ---------- ข้ามระบบ: ซูมออก → พุ่ง → ดาวยืดเป็นเส้น → ชะลอเข้าระบบใหม่ ----------
    const systemLine = (n) => { const s = systemsData[hz.queue[n]], ly = lightYears(s);
      return tx(`ระบบที่ ${n + 1}/${hz.queue.length}`, `System ${n + 1}/${hz.queue.length}`) + (ly > 0 && ly < 1e9 ? tx(` • ห่างจากโลก ${s.dist}`, ` • ${s.dist} from Earth`) : "") + tx(` • ดาวใน HZ ${hzPlanets(s, hz.kind).length} ดวง`, ` • ${hzPlanets(s, hz.kind).length} HZ planet(s)`); };
    const glow = (pos, color, scale) => {
      const cv = document.createElement("canvas"); cv.width = cv.height = 64;
      const g = cv.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "#fff"); gr.addColorStop(0.18, color); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false, blending: THREE.AdditiveBlending }));
      sp.position.copy(pos); sp.scale.set(scale, scale, 1); scene.add(sp); return sp;
    };
    const drop = (o) => { scene.remove(o); o.geometry?.type === "BufferGeometry" && o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); };
    // ---------- มาถึงระบบใหม่: ชะลอ → หันขวาเข้าหาระบบ → ดูทั้งระบบตามขนาดจริง ----------
    const labelLayer = () => { // ◦ ชื่อ แบบโหมดอิสระ; ทับกัน: ดาวใน HZ ก่อน แล้วดวงที่ใกล้กล้องกว่า
      if (calm) return { update() {}, remove() {} };
      const layer = el("div", "position:absolute;inset:0;overflow:hidden", "", ui); ui.insertBefore(layer, caption);
      const hzSet = new Set(hzPlanets(sys, hzKindNow));
      const items = [{ pos: origin, name: getDisplayStarName(sys), hz: false }, ...planets.map((o) => ({ pos: o.group.position, name: getDisplayPlanetName(o.p), hz: hzSet.has(o.p) }))];
      items.forEach((it) => (it.tag = el("div", "position:absolute;left:0;top:0;color:#e6edf3;font-size:12px;white-space:nowrap;text-shadow:0 0 4px #000", "◦ " + (window.TR ? TR(it.name) : it.name), layer)));
      return {
        update() {
          const used = [], floor = caption.style.display === "none" ? H : caption.getBoundingClientRect().top;
          items.map((it) => ({ it, d: camera.position.distanceTo(it.pos) })).sort((m, n) => n.it.hz - m.it.hz || m.d - n.d).forEach(({ it }) => {
            v.copy(it.pos).project(camera);
            const x = (v.x + 1) * W / 2 - 4, y = (1 - v.y) * H / 2 - 8;
            let on = v.z < 1 && x > 0 && x < W && y > 0 && y < floor - 16;
            it.tag.style.display = on ? "block" : "none";
            if (!on) return;
            const width = it.tag.offsetWidth;
            on = !used.some((r) => x < r.x + r.w && x + width > r.x && Math.abs(y - r.y) < 17);
            if (on) used.push({ x, y, w: width });
            it.tag.style.display = on ? "block" : "none";
            it.tag.style.transform = `translate(${x}px,${y}px)`;
          });
        },
        remove: () => layer.remove()
      };
    };
    const orbitMarks = () => {
      let rmax = Rs * 20;
      const marks = planets.map((o) => {
        if (calm) { rmax = Math.max(rmax, Math.hypot(o.group.position.x, o.group.position.z));
          const glint = glow(o.group.position, "#fff1d0", 0.013); glint.material.color.setScalar(1.8); glint.material.opacity = 0; return glint; }
        const p = o.group.position, r = Math.hypot(p.x, p.z); rmax = Math.max(rmax, r);
        const pts = Array.from({ length: 256 }, (_, i) => new THREE.Vector3(Math.cos(i / 256 * Math.PI * 2) * r, p.y, Math.sin(i / 256 * Math.PI * 2) * r));
        const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0 }));
        scene.add(l); return l;
      });
      return { marks, D: (rmax * 3.4) / Math.min(1, camera.aspect * wide) };
    };
    const arrivalFlight = async () => {
      const { marks, D } = orbitMarks();
      const seat = (a) => new THREE.Vector3(Math.cos(a) * D * 0.55, D * 0.835, Math.sin(a) * D * 0.55); // มองจากด้านบนเฉียง
      // พุ่งมาจากอวกาศ: ดาวแม่เป็นจุดกลางจอ → ชะลอมาหยุดตรงมุมที่เห็นทั้งระบบ → ชื่อดาวปรากฏ
      const end = seat(1.2), u = end.clone().normalize();
      const far = calm ? Math.max(end.length(), Math.min(end.length() * 14, 3e6)) : end.length() * 8; // HZ: เริ่มไกลกว่า ดาวเคราะห์จึงเกาะกลุ่มก่อน
      const place = (a, b, k) => { camera.position.copy(u).multiplyScalar(Math.exp(Math.log(a) * (1 - k) + Math.log(b) * k)); look.copy(origin); };
      const glowSize = (k) => { glowK = 0.14 + 0.86 * k; }; // ตอนมาถึง: เริ่มเป็นจุดเล็กแล้วสว่างใหญ่ขึ้น
      place(far, end.length(), 0); camera.lookAt(look); glowSize(0);
      sunGlow = 1;
      if (skyCarry) { field.load(skyCarry); skyCarry = null; }
      else { field.aim(origin.clone().sub(camera.position)); field.stretch = 0.7; field.speed = 2; } // ระบบแรก: พุ่งเข้ามาจากอวกาศ
      render(); // วาดเฟรมแรกทันที ไม่ให้มีจอดำคั่น
      window.HZSound?.warp(8);
      const speed0 = field.speed, stretch0 = field.stretch;
      await animate(t, calm ? 9 : 7, (k) => {
        const slow = ease(Math.min(1, k / 0.55)); // เส้นดาวหดเป็นจุดในช่วงแรก
        field.stretch = stretch0 * (1 - slow); field.speed = speed0 * (1 - slow) * (1 - slow);
        if (calm) field.reveal(ease(Math.max(0, Math.min(1, (k - 0.5) / 0.4))));
        place(far, end.length(), calm ? ease(k) : 1 - Math.pow(1 - k, 2)); glowSize(ease(k));
        marks.forEach((m) => (m.material.opacity = 0.55 * (calm ? ease(Math.min(1, k / 0.15)) : ease(Math.max(0, (k - 0.45) / 0.55))))); // โหมดปกติ: วงโคจรปรากฏเมื่อเข้าใกล้ / HZ: เห็นจุดดาวตั้งแต่ไกล
        render();
      }, true);
      field.stretch = field.speed = 0;
      if (calm) field.reveal(1);
      const labels = labelLayer();
      say(tx("มาถึงแล้ว: ", "Arrived: ") + getDisplaySystemName(sys), hz ? systemLine(hz.n) : "");
      await animate(t, calm ? 4 : 7, (k) => { camera.position.copy(seat(1.2 + ease(k) * 0.3)); look.copy(origin); render(); labels.update(); }, true);
      labels.remove();
      return marks;
    };
    // ออกจากระบบ: ถอยจากดาว → ดูทั้งระบบ 5 วิ → ถอยจนเป็นจุดแสง → หันหาดาวปลายทาง → เร่งความเร็ว
    const departSystem = async (nextColor, onTurn) => {
      const { marks, D } = orbitMarks(), end = new THREE.Vector3(Math.cos(1.2) * D * 0.55, D * 0.835, Math.sin(1.2) * D * 0.55);
      const c = look.clone(), rel = camera.position.clone().sub(c), to = end.clone().sub(c);
      const d0 = Math.max(rel.length(), 1e-4), d1 = to.length(), from = rel.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(from, to.clone().normalize());
      let dots, farD;
      if (calm) { // HZ: ช็อตเดียวตั้งแต่ออกจากดาวจนระบบเหลือจุดแสงเดียว ชะลอเบา ๆ ตอนเห็นทั้งระบบแต่ไม่หยุด
        const SEC = 12, u = end.clone().normalize(), d2 = end.length(), side0 = shift;
        farD = Math.max(d2, Math.min(d2 * 40, 3e6));
        const spin = new THREE.Quaternion().setFromUnitVectors(from, u);
        const L0 = Math.log(d0), L1 = Math.log(d2), L2 = Math.log(farD), mid = Math.max(0, Math.min(2.1, 3 * (L2 - L1), 3 * (L1 - L0)));
        const curve = (x, y0, y1, m0, m1) => { const x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * y0 + (x3 - 2 * x2 + x) * m0 + (-2 * x3 + 3 * x2) * y1 + (x3 - x2) * m1; };
        const clamp = (x) => Math.max(0, Math.min(1, x));
        dots = [glow(origin, sys.star.color || "#ffd27a", 0.035), ...planets.map((o) => glow(o.group.position, "#9cc8ff", 0.014))];
        dots.forEach((d) => (d.material.opacity = 0));
        window.HZSound?.warp(SEC);
        await animate(t, SEC, (k) => {
          const x = clamp(k * 2), y = clamp(k * 2 - 1);
          const L = k < 0.5 ? curve(x, L0, L1, 0, mid) : curve(y, L1, L2, mid, 0);
          const q1 = k < 0.5 ? clamp((L - L0) / (L1 - L0 || 1)) : 1;
          const center = c.clone().lerp(origin, ease(clamp((q1 - 0.5) / 0.5)));
          camera.position.copy(from).applyQuaternion(new THREE.Quaternion().slerp(spin, ease(q1))).multiplyScalar(Math.exp(L)).add(center);
          look.copy(center); sunGlow = ease(q1);
          if (side0) offset2(side0 * (1 - ease(clamp(k * SEC))));
          marks.forEach((m) => (m.material.opacity = 0.55 * ease(clamp((q1 - 0.22) / 0.2)) * (1 - ease(clamp((y - 0.5) / 0.5)))));
          dots.forEach((d) => (d.material.opacity = ease(clamp(y / 0.5))));
          render();
        }, true);
      } else {
      window.HZSound?.warp(8);
      // ระยะเพิ่มแบบลอการิทึม ดาวที่กำลังชมจึงค่อยๆ เล็กลง ไม่หายทันที
      await animate(t, 5, (k) => { const e = ease(k), turn = new THREE.Quaternion().slerp(q, e);
        camera.position.copy(from).applyQuaternion(turn).multiplyScalar(Math.exp(Math.log(d0) * (1 - e) + Math.log(d1) * e)).add(c);
        look.copy(c).lerp(origin, ease(Math.max(0, (k - 0.5) / 0.5))); sunGlow = ease(k);
        marks.forEach((m) => (m.material.opacity = 0.55 * ease(Math.max(0, (k - 0.5) / 0.5)))); render(); }, true);
      const labels = labelLayer();
      await animate(t, calm ? 3 : 5, () => { render(); labels.update(); }, true);
      labels.remove();
      // ถอยไกลออกไป ดาวทุกดวงในระบบเหลือเป็นจุดสว่าง
      dots = [glow(origin, sys.star.color || "#ffd27a", 0.035), ...planets.map((o) => glow(o.group.position, "#9cc8ff", 0.014))];
      const u = end.clone().normalize(); farD = Math.max(d1, Math.min(d1 * 40, 3e6));
      await animate(t, 5, (k) => { const e = ease(k); camera.position.copy(u).multiplyScalar(Math.exp(Math.log(d1) * (1 - e) + Math.log(farD) * e)); look.copy(origin);
        marks.forEach((m) => (m.material.opacity = 0.55 * (1 - ease(Math.max(0, (k - 0.5) / 0.5))))); render(); }, true);
      }
      marks.forEach(drop);
      // หันไปหาจุดสว่างของระบบปลายทาง
      onTurn?.();
      const f0 = look.clone().sub(camera.position).normalize(), f1 = f0.clone().applyAxisAngle(UP, 1.75).setY(0).normalize();
      const reach = Math.min(farD * 1.5, 5e6), beacon = glow(camera.position.clone().addScaledVector(f1, reach), nextColor || "#ffd27a", 0.022);
      const turnQ = new THREE.Quaternion().setFromUnitVectors(f0, f1);
      await animate(t, 3.5, (k) => { const turn = new THREE.Quaternion().slerp(turnQ, ease(k)); look.copy(camera.position).add(f0.clone().applyQuaternion(turn).multiplyScalar(reach)); render(); }, true);
      dots.forEach(drop);
      field.aim(f1);
      await animate(t, 3.5, (k) => { sunGlow = 1 - ease(k); field.stretch = ease(k); field.speed = 2.4 * k * k; const size = 0.022 + 0.008 * k; beacon.scale.set(size, size, 1); render(); }, true);
      await animate(t, 2, () => render(), true);
      drop(beacon);
      skyCarry = field.save();
    };
    const warpOut = async (step = 1) => {
      t.phase = "warp"; t.beacon = null; syncNav();
      if (!calm) await slide(0, 1); // HZ: การเลื่อนภาพกลับกลางจอรวมอยู่ในช็อตออกจากระบบ
      const next = hz.queue[hz.n + step];
      say(tx("กำลังออกจาก ", "Leaving ") + getDisplaySystemName(sys), "");
      await departSystem(systemsData[next].star.color, () => say((step < 0 ? tx("กำลังย้อนกลับไปยังระบบ ", "Returning to ") : tx("กำลังเดินทางไปยังระบบ ", "Travelling to ")) + getDisplaySystemName(systemsData[next]).replace(/^ระบบ(?=สุริยะ)/, ""), systemLine(hz.n + step) + tx("  •  ภาพวาร์ปเป็นเอฟเฟกต์จำลอง", "  •  The warp is a visual effect")));
      startTour(next, 0, { ...hz, n: hz.n + step, arriving: true, atEnd: step < 0 });
    };
    // ชะลอความเร็ว แล้วเข้าหาดาวดวงแรกของระบบใหม่
    const arrive = async (o) => {
      t.phase = "arrive"; syncNav();
      say(tx("กำลังเข้าสู่ ", "Approaching ") + getDisplaySystemName(sys), systemLine(hz.n));
      const marks = await arrivalFlight(), c = o.group.position;
      say(tx("กำลังเดินทางไปยัง", "Heading to ") + o.p.name, "");
      t.beacon = o;
      await approach(12, o, (k) => { sunGlow = 1 - ease(Math.max(0, Math.min(1, (k - 0.4) / 0.5))); marks.forEach((m) => (m.material.opacity = 0.55 * (1 - ease(Math.max(0, Math.min(1, (k - 0.3) / 0.4)))))); });
      t.beacon = null; marks.forEach(drop);
      t.arriving = false; t.started = true; t.from.copy(c); t.phase = "view"; syncNav();
    };

    // ---------- ดาวฤกษ์ ----------
    const starStop = async () => {
      t.phase = "travel"; t.beacon = null;
      if (t.started) await slide(0, 1);
      say(sys.star.name || sys.name, "กำลังเข้าสู่ดาวฤกษ์ของ" + sys.name);
      if (t.started && !t.direct) await depart(look.clone(), origin);
      t.direct = false;
      toPlanet = true; await fly(t.started ? 8 : 6, starView, origin); toPlanet = false;
      t.started = true; t.from.copy(origin); clearBelt();
      t.phase = "view";
      showSide({ name: sys.star.name || sys.name }, starLines(sys));
      await slide(1);
      await hold(15, origin, starView, 0.6, null, false);
    };

    // ---------- ดาวเคราะห์: เดินทาง → ชมเต็มดวง → บินเข้าใส่ → ยืนบนผิว ----------
    const planetStop = async (o) => {
      if (t.arriving) await arrive(o);
      else {
        t.phase = "travel";
        await slide(0, 1);
        const leg = (t.direct ? camera.position : t.from).distanceTo(o.group.position) / unit;
        say("กำลังเดินทางไปยัง" + o.p.name, `ระยะทาง ${leg.toFixed(3)} AU (ประมาณ ${(leg * 149.6).toLocaleString("th-TH", { maximumFractionDigits: 1 })} ล้านกิโลเมตร) ใช้เวลาจำลอง 8 วินาที อัตราเร็วเฉลี่ยคิดเป็น ${Math.round(leg * 499 / 8).toLocaleString("th-TH")} เท่าของอัตราเร็วแสง`);
        t.beacon = o;
        // ถ้าเพิ่งกดข้ามระหว่างเดินทาง ให้หันไปดวงใหม่จากตรงนั้นเลย ไม่ต้องถอยออก
        if (!t.direct) await depart(look.clone(), o.group.position);
        t.direct = false;
        const gap = camera.position.distanceTo(o.view);
        if (calm) await approach(10, o);
        else { toPlanet = true; await fly(8, o.view, o.group.position, Math.min(gap * 0.05, 200)); toPlanet = false; }
        t.beacon = null; t.started = true; t.from.copy(o.group.position);
        clearBelt();
      }
      t.phase = "view";
      showSide(o.p);
      await slide(1);
      await hold(10, o.group.position, o.view.clone().sub(o.group.position), 0.7, o.mesh, true, o);
      // บินเข้าใส่ดาว จอสว่าง 1 วินาที แล้วยืนบนดาว
      const outside = camera.position.clone(), dive = outside.clone().sub(o.group.position).setLength(o.size * 1.2).add(o.group.position);
      t.shot = { o, outside, dive };
      await slide(0, 1);
      side.style.display = "none";
      t.phase = "dive";
      const rel = outside.clone().sub(o.group.position), ratio = dive.distanceTo(o.group.position) / rel.length();
      look.copy(o.group.position);
      await animate(t, 4, (k) => { camera.position.copy(rel).multiplyScalar(Math.pow(ratio, ease(k))).add(o.group.position); flash.style.opacity = ease(Math.max(0, (k - 0.6) / 0.4)); render(); });
      let landed = false;
      try {
        window.HZHour = -Math.PI / 2; window.enterSurfaceView(o.p, sys);
        root.style.display = "none"; landed = true; t.phase = "surface"; type("พื้นผิวของ" + o.p.name, story(sys, o.p) + "  •  ลากบนหน้าจอเพื่อหันมองโดยรอบ");
      } catch (e) { console.warn("ทัวร์พื้นผิวไม่ได้", e); }
      await animate(t, 0.6, () => {});
      await animate(t, 1.8, (k) => { flash.style.opacity = 1 - ease(k); });
      if (landed) {
        // กลางวัน 10 วิ → กลางคืน 10 วิ, ผู้ชมลากหน้าจอเพื่อหันมองเอง
        await animate(t, 20, (k) => {
          window.HZHour = -Math.PI / 2 + k * Math.PI * 2;
        }, true);
        await animate(t, 1, (k) => { flash.style.opacity = ease(k); });
        window.HZHour = null; window.exitSurfaceView();
      }
      t.phase = "return";
      root.style.display = ""; camera.position.copy(outside); look.copy(o.group.position); render();
      await animate(t, 1.2, (k) => { flash.style.opacity = 1 - ease(k); render(); });
    };

    // ---------- หน้าจบทัวร์ ----------
    const finale = async () => {
      t.phase = "travel"; t.beacon = null;
      await slide(0, 1);
      say(hz ? tx("จบทัวร์ดาวในเขตเอื้อชีวิต", "Habitable-zone tour complete") : "จบทัวร์ " + sys.name, hz ? tx(`ชมครบทั้ง ${hz.queue.length} ระบบแล้ว`, `All ${hz.queue.length} systems visited`) : "การเยี่ยมชมดาวเคราะห์ตั้งแต่วงในสุดถึงวงนอกสุดเสร็จสิ้นแล้ว");
      await fly(6, starView, origin, 30);
      t.phase = "finale";
      const row = el("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;pointer-events:auto;", "", caption);
      Object.keys(systemsData).filter((k) => k !== id && systemsData[k].planets.length).slice(0, hz ? 0 : 3).forEach((k) => {
        el("button", BTN, "เดินทางไปยังระบบ " + systemsData[k].name, row).onclick = async () => {
          t.locked = true; nav.style.display = "none";
          t.phase = "warp"; caption.style.display = "none";
          await departSystem();
          overviewNext = true;
          startTour(k);
        };
      });
      el("button", BTN, "สิ้นสุดการนำชม", row).onclick = exitTour;
      await animate(t, Infinity, () => {}); // รอจนกดปุ่ม
    };

    // ---------- ปุ่มย้อนกลับ / ถัดไป ----------
    const inHZ = hz && new Set(hzPlanets(sys, hz.kind));
    const stops = hz ? planets.filter((o) => inHZ.has(o.p)) : [{ star: true }];
    if (!hz) planets.forEach((o) => { if (sys.id === "sol" && /พฤหัส|jupiter/i.test(o.p.name)) stops.push({ belt: true }); stops.push(o); });
    const lastStop = () => stops.length - (hz && hz.n + 1 < hz.queue.length ? 0 : 1); // ทัวร์ HZ: ถัดจากดวงสุดท้ายคือวาร์ป
    const warping = () => t.phase === "warp" || t.phase === "arrive";
    const narrow = W < 500;
    const nav = el("div", "position:absolute;display:flex;gap:8px;pointer-events:auto;bottom:calc(20px + env(safe-area-inset-bottom));left:" + (narrow ? 12 : 28) + "px;", "", ui);
    const navStyle = BTN + "border-radius:12px;padding:10px " + (narrow ? 10 : 16) + "px;";
    nav.className = "tr-nav";
    const back = el("button", navStyle, tx("‹ ย้อนกลับ", "‹ Back"), nav), next = el("button", navStyle, tx("ถัดไป ›", "Next ›"), nav);
    const pauseBtn = el("button", navStyle + "white-space:nowrap;", "", nav);
    const setPaused = (on) => {
      t.paused = on;
      pauseBtn.innerHTML = `<i class="fa-solid fa-${on ? "play" : "pause"}" style="color:#fff;margin-right:6px"></i>` + (on ? tx("เล่นต่อ", "Resume") : tx("หยุดเวลา", "Pause"));
      if (on) window.HZSound?.stop();
    };
    setPaused(false);
    pauseBtn.onclick = () => setPaused(!t.paused);

    const timer = el("div", "position:absolute;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:12px;background:rgba(13,17,23,.86);border:1px solid #30363d;color:#e6edf3;font-size:13px;visibility:hidden;", "", ui);
    const track = el("div", "position:relative;flex:1;height:6px;border-radius:3px;background:#30363d;", "", timer);
    const fill = el("div", "position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#388bfd;", "", track);
    const secs = el("span", "min-width:52px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;", "", timer);
    timer.className = "tr-timer";
    t.countdown = (left, total) => {
      timer.style.visibility = left === undefined ? "hidden" : "visible";
      if (left === undefined) return;
      fill.style.width = (left / total) * 100 + "%";
      secs.textContent = Math.ceil(left) + tx(" วิ", " s");
    };
    // วางแถบในช่องว่างระหว่างปุ่มซ้ายกับปุ่มออก ถ้าจอแคบให้ย้ายขึ้นไปอีกแถว
    t.layout = () => {
      const a = nav.getBoundingClientRect(), b = exitBtn.getBoundingClientRect();
      const left = a.right + 8, right = W - b.left + 8, fits = W - left - right >= 140;
      Object.assign(timer.style, { left: (fits ? left : 12) + "px", right: (fits ? right : 12) + "px", height: a.height + "px", bottom: fits ? nav.style.bottom : `calc(${28 + a.height}px + env(safe-area-inset-bottom))` });
      caption.style.bottom = fits ? "64px" : "112px";
      if (W >= 700) side.style.bottom = "70px"; else side.style.bottom = fits ? "70px" : "116px";
    };
    t.layout(); setTimeout(t.layout, 300);
    const syncNav = () => { const first = t.index + t.jump <= 0 && !(hz && hz.n > 0), off = warping();
      back.disabled = first || off; back.style.opacity = back.disabled ? 0.4 : 1; next.disabled = off; next.style.opacity = off ? 0.4 : 1; };
    back.onclick = () => { if ((t.locked && t.phase === "finale") || warping()) return;
      if (hz && hz.n > 0 && t.index + t.jump <= 0) { t.jump = -1 - t.index; setPaused(false); return syncNav(); } // ดวงแรก: เดินทางกลับระบบก่อนหน้า
      if (t.index + t.jump > 0) { t.jump--; setPaused(false); } syncNav(); };
    next.onclick = () => {
      if (warping()) return;
      if (t.index + t.jump >= lastStop()) return exitTour(); // ดวงสุดท้ายแล้ว: เฟดดำกลับหน้าระบบ
      t.jump++; setPaused(false); syncNav();
    };

    // ซูมออกจากดาว (กลับทิศกับตอนบินเข้าใส่)
    const zoomOut = (o, outside, seconds) => {
      const c = o.group.position, r0 = camera.position.clone().sub(c), r1 = outside.clone().sub(c), d0 = r0.length(), d1 = r1.length(), f0 = +flash.style.opacity || 0;
      const n0 = r0.normalize(), n1 = r1.normalize();
      look.copy(c);
      return animate(t, seconds, (k) => { const s = ease(k);
        camera.position.copy(n0).lerp(n1, s).normalize().multiplyScalar(d0 * Math.pow(d1 / d0, s)).add(c);
        flash.style.opacity = f0 * (1 - ease(Math.min(1, k / 0.25))); render(); });
    };
    // เก็บกวาดฉากที่ถูกตัด ก่อนเดินทางไปจุดถัดไป
    const leave = async () => {
      const phase = t.phase;
      t.countdown();
      window.HZSound?.stop(); clearInterval(t.typing); window.HZHour = null; toPlanet = false; t.beacon = null;
      if (phase === "surface") {
        flash.style.opacity = 1; caption.style.display = "none"; // จอดำ 0.25 วิ
        await animate(t, 0.25, () => {});
        try { window.exitSurfaceView(); } catch (e) {}
        root.style.display = "";
        const { o, outside, dive } = t.shot;
        camera.position.copy(dive); look.copy(o.group.position); render();
        await zoomOut(o, outside, 3); // ตัดมาภาพดาวเต็มจอ แล้วซูมออก
      } else if (phase === "dive" || phase === "return") {
        root.style.display = "";
        await zoomOut(t.shot.o, t.shot.outside, 1.5);
      } else {
        const f0 = +flash.style.opacity || 0;
        if (f0) await animate(t, 0.25, (k) => { flash.style.opacity = f0 * (1 - k); render(); });
        await slide(0, 0.5);
      }
      if (t.belt) { t.oldBelt = t.belt; t.belt = null; }
      t.direct = phase === "travel" || phase === "belt";
    };

    // ---------- ลำดับการนำชม ----------
    let i = hz?.atEnd ? Math.max(0, stops.length - 1) : 0; // ย้อนกลับมา: ไปที่ดาวดวงสุดท้ายของระบบ
    if (intro && !t.arriving) await animate(t, intro, () => render()); // รอให้ดำจางหมดก่อนเริ่ม
    if (overviewNext) {
      overviewNext = false; t.phase = "arrive"; syncNav();
      say(tx("กำลังเข้าสู่ระบบ ", "Arriving at ") + sys.name, "");
      (await arrivalFlight()).forEach(drop);
    }
    while (tour === t) {
      t.index = i; syncNav();
      try {
        if (i < 0) await warpOut(-1);
        else if (i >= stops.length) await (hz && hz.n + 1 < hz.queue.length ? warpOut() : finale());
        else if (stops[i].belt) await beltTour();
        else if (stops[i].star) await starStop();
        else await planetStop(stops[i]);
        i++;
      } catch (e) {
        if (e !== SKIP) throw e;
        t.locked = true; await leave(); t.locked = false;
        i = Math.max(hz && hz.n > 0 ? -1 : 0, Math.min(lastStop(), i + t.jump)); t.jump = 0;
      }
    }
  }

  // ---------- หน้าต่างเครื่องมือ ----------
  function panel(title) {
    const box = el("div", "position:fixed;inset:0;z-index:260;background:#0d1117;color:#e6edf3;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 14px 14px;font-size:14px;");
    el("b", "display:inline-block;font-size:17px;padding:6px 14px;border:1px solid #475569;border-radius:10px;", title, box);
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
      g.strokeStyle = "#30363d"; g.beginPath(); g.moveTo(90, 320); g.lineTo(870, 320); g.stroke();
      g.strokeStyle = "#3fb950"; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x <= 780; x++) g.lineTo(90 + x, 320 - Math.sin((x / 780) * Math.PI * 4) * 90 * Math.sin(i * Math.PI / 180));
      g.stroke(); g.lineWidth = 1;
      const amp = 90 * Math.sin(i * Math.PI / 180), show = (x) => x.toFixed(Math.abs(x) < 1 ? 3 : 1);
      g.strokeStyle = "#8b949e"; g.fillStyle = "#c9d1d9"; g.font = "13px sans-serif"; g.beginPath(); g.moveTo(90, 210); g.lineTo(90, 420); g.lineTo(870, 420); g.stroke();
      [[K, 320 - amp], [0, 320], [-K, 320 + amp]].forEach(([value, y]) => { g.beginPath(); g.moveTo(85, y); g.lineTo(90, y); g.stroke(); g.textAlign = "right"; g.fillText((value > 0 ? "+" : "") + show(value), 80, y + 4); });
      g.textAlign = "center";
      for (let n = 0; n <= 4; n++) { const x = 90 + n * 195; g.beginPath(); g.moveTo(x, 420); g.lineTo(x, 425); g.stroke(); g.fillText((P * n / 2).toFixed(P < 20 ? 1 : 0), x, 437); }
      g.fillText(tx("เวลา (วัน)", "Time (days)"), 480, 415);
      g.save(); g.translate(18, 320); g.rotate(-Math.PI / 2); g.fillText(tx("ความเร็วแนวรัศมี (m/s)", "Radial velocity (m/s)"), 0, 0); g.restore();
      g.textAlign = "left"; g.font = "15px sans-serif";
      dot(g, 90 + ph * 390, 320 - rv * 90 * Math.sin(i * Math.PI / 180), 6, "#fff");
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
    // ขอบ HZ ที่ L = 1 คิดตามอุณหภูมิดาวดวงนี้ ใช้สูตรเดียวกับหน้าหลัก
    const theories = [["Conservative (Kopparapu 2014)", "cons"], ["Optimistic (Kopparapu 2014)", "opt"], ["Kasting et al. 1993", "kas"]].map(([name, key]) => {
      const b = window.HZA.boundsFor(sys, key);
      return [name, b.min / Math.sqrt(b.L), b.max / Math.sqrt(b.L)];
    });
    const u = panel("เขตเอื้อชีวิตตามอายุดาว: " + sys.name), view = u.box.querySelector("canvas");
    let pick = 0, zoom = 1, pinch = 0;
    const bar = el("div", "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px;", "", u.box);
    u.box.insertBefore(bar, view);
    const list = sys.planets.map((p) => ({ p, a: auOf(sys, p) })), g = u.g;
    const draw = () => {
      const time = +u.range.value, L = now * f(time) / f(age0), inner = theories[pick][1] * Math.sqrt(L), outer = theories[pick][2] * Math.sqrt(L);
      const span = outer * 1.6 / zoom, px = 840 / span, ring = (r) => { g.beginPath(); g.arc(0, 220, r * px, -1.57, 1.57); };
      g.clearRect(0, 0, 900, 440);
      g.fillStyle = "rgba(34,197,94,.3)"; ring(outer); g.arc(0, 220, inner * px, 1.57, -1.57, true); g.fill();
      g.font = "15px sans-serif";
      list.forEach((o, i) => {
        const inside = o.a >= inner && o.a <= outer, an = ((i % 7) - 3) * 0.13, x = Math.cos(an) * o.a * px, y = 220 + Math.sin(an) * o.a * px;
        g.strokeStyle = "#30363d"; ring(o.a); g.stroke();
        if (x > 900 || y < 0 || y > 440) return;
        dot(g, x, y, 7, inside ? "#4ade80" : "#94a3b8"); g.fillStyle = "#e6edf3"; g.fillText(o.p.name, x + 11, y + 5);
      });
      const sunR = Math.max(3, Math.min(46, 0.45 * Math.min(...list.map((o) => o.a)) * px));
      g.save(); g.shadowColor = sys.star.color || "#ffd27a"; g.shadowBlur = sunR * 0.8; dot(g, 0, 220, sunR, sys.star.color || "#ffd27a"); g.restore();
      [...bar.children].forEach((b, i) => { if (i < 3) b.innerHTML = (i === pick ? '<i class="fa-solid fa-check" style="color:#38bdf8!important;margin-right:6px"></i>' : "") + theories[i][0]; });
      const hit = list.filter((o) => o.a >= inner && o.a <= outer).map((o) => o.p.name);
      u.out.textContent = `อายุ ${time.toFixed(1)} พันล้านปี  •  ความสว่าง ${L.toFixed(3)} เท่าดวงอาทิตย์  •  เขต HZ ${inner.toFixed(3)}–${outer.toFixed(3)} AU  •  ในเขต: ${hit.join(", ") || "ไม่มี"}. ระยะเป็นสัดส่วนจริง (ขนาดดาวไม่ตามสัดส่วน) ซูมด้วยสองนิ้วหรือปุ่ม + −  •  แบบจำลองอย่างง่ายช่วงลำดับหลัก${age ? "" : " (ไม่มีข้อมูลอายุ จึงสมมติ " + age0.toFixed(1) + " พันล้านปี)"}`;
    };
    const scale = (k) => { zoom = Math.max(0.03, Math.min(30, zoom * k)); draw(); };
    theories.forEach((th, i) => { el("button", BTN, th[0], bar).onclick = () => { pick = i; draw(); }; });
    el("button", BTN, "ซูมเข้า +", bar).onclick = () => scale(1.5);
    el("button", BTN, "ซูมออก −", bar).onclick = () => scale(1 / 1.5);
    view.style.touchAction = "none";
    view.onwheel = (e) => { e.preventDefault(); scale(e.deltaY < 0 ? 1.15 : 1 / 1.15); };
    view.ontouchmove = (e) => { if (e.touches.length < 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinch) scale(d / pinch); pinch = d; };
    view.ontouchend = () => (pinch = 0);
    Object.assign(u.range, { min: 0.1, max: Math.min(life, 14), step: 0.1, value: age0 }); u.name.textContent = "อายุดาว";
    u.range.oninput = draw; draw();
  }

  // ---------- วางปุ่มไว้ในจุดของแต่ละเครื่องมือ ----------
  el("style", "", "body.hz-touring #surface-time,body.hz-touring #surface-joystick,body.hz-touring #surface-tag-toggle{display:none!important}[data-hz=\"tour\"]:not([hidden]){display:flex!important;align-items:stretch;justify-content:center;padding:0!important;overflow:hidden}", document.head);
  const findButton = (text) => [...document.querySelectorAll("button")].find((b) => !b.dataset.hz && [].concat(text).some((x) => b.textContent.includes(x)));
  const place = (key, anchorText, label, css, run) => {
    const anchor = anchorText[0] === "#" ? document.querySelector(anchorText) : findButton(anchorText);
    if (!anchor || anchor.parentElement.querySelector(`[data-hz="${key}"]`) || (key === "tour" && document.getElementById("btn-tour-float"))) return;
    const b = document.createElement("button");
    b.type = "button"; b.dataset.hz = key; b.innerHTML = label; b.className = anchor.className; b.style.cssText = css; b.onclick = run;
    anchor.after(b);
  };
  let tourMenu = null, tourKind = "system";
  const TOUR_NAMES = { system: "ทัวร์ระบบดาวนี้", hz: "ทัวร์ดาวใน HZ" }; // โหมดอังกฤษแปลโดย i18n_en.js
  const tourLabel = () => '<span style="flex:1;display:flex;align-items:center;justify-content:center;padding:0 14px;white-space:nowrap"><i class="fa-solid fa-rocket" style="color:#fff;margin-right:6px"></i><span>' + TOUR_NAMES[tourKind] + '</span></span>'
    + '<span data-part="menu" style="align-self:stretch;display:flex;align-items:center;padding:0 16px;border-left:1px solid rgba(255,255,255,.55)"><i class="fa-solid fa-caret-up" style="color:#fff"></i></span>';
  const pressTour = (ev) => {
    if (ev.target.closest('[data-part="menu"]')) return toggleTourMenu(ev);
    closeTourMenu(); tourKind === "hz" ? startHZTour() : enterTour(currentSystemId);
  };
  const closeTourMenu = () => { tourMenu?.remove(); tourMenu = null; };
  function toggleTourMenu(ev) {
    ev.stopPropagation();
    if (tourMenu) return closeTourMenu();
    const r = ev.currentTarget.getBoundingClientRect();
    tourMenu = el("div", `position:fixed;z-index:95;right:${Math.max(8, innerWidth - r.right)}px;bottom:${innerHeight - r.top + 8}px;width:${Math.max(220, r.width)}px;padding:8px;border-radius:12px;background:#0d1117;border:1px solid #475569;`);
    const button = ev.currentTarget;
    [["system", tx("ทัวร์ระบบดาวนี้", "Tour this system")], ["hz", tx("ทัวร์ดาวใน HZ", "Tour HZ planets")]].forEach(([kind, name]) => {
      const b = el("button", BTN + "display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;height:46px;margin:3px 0;padding:0 12px;line-height:1.6;", "", tourMenu);
      el("span", "", name, b); el("span", "", tourKind === kind ? "✓" : "", b);
      b.type = "button"; b.dataset.hz = "tour-option";
      b.onclick = () => { closeTourMenu(); tourKind = kind; button.innerHTML = tourLabel(); };
    });
  }
  document.addEventListener("click", closeTourMenu);

  setInterval(() => {
    place("tour", ["ที่มาและสูตร", "Sources"], tourLabel(), BTN + "display:flex;align-items:center;justify-content:center;padding:0;overflow:hidden;min-width:220px;font-size:15px;font-weight:700;background:#1f6feb;border-color:#388bfd;", pressTour);
    place("rv", "#btn-transit", "จำลอง Radial Velocity", "width:100%;margin-top:8px;", radialVelocity);
    place("age", ["เปรียบเทียบทั้ง 3", "Compare all 3"], "อายุดาวกับเขต HZ", "width:100%;margin-top:6px;", habitableAge);
  }, 500);
})();
