// ปรับข้อมูลก่อนเว็บใช้งาน (ไฟล์ข้อมูลเดิมไม่ถูกแก้ ลบไฟล์นี้เพื่อกลับเป็นแบบเดิมได้)
(() => {
  const all = window.NASA_COLAB_SYSTEMS || window.NASA_SYSTEMS;
  if (!all) return;
  // ระบบที่ไม่มีดาวเคราะห์ผ่านเขต HZ เลยในทั้งสามทฤษฎี (คิดวงโคจรรีแล้ว)
  const REMOVE = ["epic_201238110", "g_261_6", "gj_536", "gj_3929", "hd_142245", "k2_155", "kap_crb", "kepler_235", "kepler_309", "kepler_1455", "kepler_1552", "kepler_1881", "kepler_1996", "toi_2285", "toi_4336_a"];
  // ประเภทสเปกตรัมจาก Open Exoplanet Catalogue
  const SPT = {"kepler_68": "G", "wasp_41": "G8V", "ny_vir": "sdB + M (ดาวคู่)"};
  REMOVE.forEach(id => delete all[id]);
  Object.entries(all).forEach(([id, s]) => {
    const st = s.star;
    if (!st || !s.planets) return;
    if (SPT[id]) { st.type = SPT[id]; s.type = SPT[id] + " (OEC)"; }
    const T = parseFloat(String(st.temp || "").replace(/,/g, "")), R = parseFloat(st.realRadiusSolar), M = parseFloat(st.mass);
    const L = +(String(st.desc || "").match(/ความสว่าง\s*([\d.]+)/) || [])[1];
    const warn = [];
    const ratio = R * R * (T / 5772) ** 4 / L;
    if (id !== "sol" && ratio && (ratio > 1.5 || ratio < 1 / 1.5)) warn.push("ค่าความส่องสว่าง รัศมี และอุณหภูมิมาจากคนละแหล่งและไม่สอดคล้องกัน");
    if (M && s.planets.some(p => p.periodDays && p.realDistAU && Math.abs(365.25 * Math.sqrt(p.realDistAU ** 3 / M) / p.periodDays - 1) > 0.2)) warn.push("คาบโคจร ระยะ และมวลดาวไม่สอดคล้องกับกฎเคปเลอร์ (คนละแหล่งข้อมูล)");
    if (warn.length) s.dataWarning = warn.join(" • ");
    if (warn.length && st.desc) st.desc = "⚠ " + warn.join(" • ") + " | " + st.desc;
  });
})();
