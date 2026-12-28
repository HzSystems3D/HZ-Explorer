// แปลข้อความไทยที่เหลือเมื่อเลือกภาษาอังกฤษ (ต้องโหลดก่อนสคริปต์อื่น)
(() => {
const isEn = () => { try { return currentLang === "en"; } catch (e) { return false; } };
const raw = `
ภาพจำลองมุมมองที่ขยายให้เห็นผิวดาว กล้องจริงเห็นดาวฤกษ์เป็นจุดแสง และวัดได้เพียงความสว่างที่ลดลง=Magnified illustration showing the stellar surface. A real telescope sees only a point of light and measures the dimming.
ความลึก ≈ (Rp/R★)² • คาบใช้ค่าจากข้อมูลดาว (ถ้าไม่มีจะคำนวณจากกฎเคปเลอร์ข้อสาม) • ลายผิวดาวเป็นภาพจำลอง ไม่นำไปคิดในกราฟ • คิดการมืดคล้ำที่ขอบดาว (limb darkening) ด้วยค่าประมาณ=Depth ≈ (Rp/R★)² • Period from the data (otherwise Kepler's third law) • Surface texture is illustrative and not in the curve • Limb darkening uses approximate
จุดข้อมูลแบบมีสัญญาณรบกวน (จำลอง)=Noisy data points (simulated)
พารามิเตอร์การกระทบ (Impact parameter)=Impact parameter
กราฟแสง (Light curve)=Light curve
ความสว่างขณะนี้=Current brightness
หยุดชั่วคราว=Pause
เล่นต่อ=Resume
ความลึกกลางการผ่าน=Mid-transit depth
ระยะเวลาผ่านหน้า=Transit duration
โอกาสที่แนวโคจรจะผ่านหน้า=Geometric transit probability
โอกาสเห็นผ่านหน้าดาว=Transit probability
รัศมีดาวเคราะห์=Planet radius
รัศมีดาวฤกษ์=Stellar radius
ระยะวงโคจร=Orbit distance
คาบโคจร=Orbital period
จำลองการผ่านหน้าดาว (Transit)=Transit simulation (Transit)
จำลอง Radial Velocity=Radial Velocity simulation
อายุดาวกับเขต HZ=Stellar age and HZ
 ผ่านหน้า = transiting 
เวลา →=Time →
ชั่วโมง= hours
เส้นสเปกตรัม (ขยายการเลื่อนให้เห็น): =Spectral lines (shift exaggerated): 
เลื่อนแดง ดาวถอยห่าง=redshift, star receding
เลื่อนน้ำเงิน ดาวเข้าหา=blueshift, star approaching
RV วัดได้เพียงมวลขั้นต่ำ (M sin i) สมมติวงโคจรกลม=RV gives only the minimum mass (M sin i); circular orbit assumed
แอมพลิจูด=Amplitude
มุมเอียงวงโคจร i=Orbital inclination i
เขตเอื้อชีวิตตามอายุดาว=Habitable zone over stellar age
ระยะเป็นสัดส่วนจริง (ขนาดดาวไม่ตามสัดส่วน) ซูมด้วยสองนิ้วหรือปุ่ม + −=Distances to scale (body sizes are not). Pinch or use + −
แบบจำลองอย่างง่ายช่วงลำดับหลัก=Simple main-sequence model
(ไม่มีข้อมูลอายุ จึงสมมติ=(no age data; assumed
พันล้านปี= billion years
ล้านปี= million years
อายุดาว=Stellar age
ซูมเข้า=Zoom in
ซูมออก=Zoom out
ในเขต: =In zone: 
เขต HZ=HZ
เท่าดวงอาทิตย์=× Sun
ออกจากการนำชม=Exit tour
สิ้นสุดการนำชม=End tour
เดินทางไปยังระบบ=Travel to system
การเยี่ยมชมดาวเคราะห์ตั้งแต่วงในสุดถึงวงนอกสุดเสร็จสิ้นแล้ว=You have visited the planets from the innermost to the outermost.
จบทัวร์=Tour complete:
ทัวร์ระบบดาวนี้=Tour this system
กำลังเข้าสู่ดาวฤกษ์ของ=Approaching the star of 
กำลังเดินทางไปยัง=Travelling to 
ใช้เวลาจำลอง 8 วินาที อัตราเร็วเฉลี่ยคิดเป็น=in 8 simulated seconds, average speed
เท่าของอัตราเร็วแสง=× the speed of light
ล้านกิโลเมตร=million km
พื้นผิวของ=Surface of 
ลากบนหน้าจอเพื่อหันมองโดยรอบ=Drag to look around
ระยะจากโลก=Distance from Earth
ระยะทาง=Distance
ประมาณ=about
ชนิดสเปกตรัม=Spectral type
ลักษณะ=Character
ดาวร้อนจัดสีน้ำเงิน=very hot blue star
ดาวร้อนสีน้ำเงินขาว=hot blue-white star
ดาวสีขาวเหลือง=yellow-white star
ดาวสีขาว=white star
ดาวสีเหลืองประเภทเดียวกับดวงอาทิตย์=yellow star like the Sun
ดาวสีส้ม เย็นกว่าดวงอาทิตย์=orange star, cooler than the Sun
ดาวแคระแดง เย็นและจาง แต่พบมากที่สุด=red dwarf: cool and faint, but the most common
อุณหภูมิแกนกลาง=Core temperature
อุณหภูมิผิว=Surface temperature
อุณหภูมิ=Temperature
ล้านเคลวิน=million K
เคลวิน=K
แรงโน้มถ่วงที่ผิว=Surface gravity
กำลังส่องสว่าง=Luminosity
ระยะเวลาหมุนรอบตัวเอง=Rotation period
ประมาณ 25 วันที่เส้นศูนย์สูตร และ 35 วันใกล้ขั้ว=about 25 days at the equator, 35 near the poles
องค์ประกอบ=Composition
ไฮโดรเจนประมาณ 73% ฮีเลียม 25% และธาตุอื่น 2% โดยมวล=about 73% hydrogen, 25% helium, 2% other by mass
ส่วนใหญ่เป็นไฮโดรเจนและฮีเลียม (ไม่มีข้อมูลสัดส่วนเฉพาะดวง)=mostly hydrogen and helium (no star-specific ratio)
แหล่งพลังงาน: ปฏิกิริยาฟิวชันหลอมไฮโดรเจนเป็นฮีเลียมที่แกนกลาง=Energy source: hydrogen-to-helium fusion in the core
ดาวเคราะห์ในระบบ=Planets in system
ไม่มีข้อมูล=no data
ค้นพบปี=Discovered
วิธีค้นพบ=Method
รับแสง=Light received
อยู่ในเขตเอื้อชีวิต=Inside the habitable zone
อยู่นอกเขตเอื้อชีวิต=Outside the habitable zone
ความหนาแน่น=Density
แรงโน้มถ่วง=Gravity
บุคคลมวล 60 กิโลกรัมจะรู้สึกเสมือนมีน้ำหนัก=a 60 kg person would feel like
กิโลกรัมบนโลก=kg on Earth
ความเร็วหลุดพ้น=Escape velocity
กม./วินาที=km/s
กลางวันรวมกลางคืน 1 รอบ=One day-night cycle
กลางวันรวมกลางคืน=Day-night cycle
แสงดาวใช้เวลาเดินทางมาถึง=Starlight travel time
ดวงจันทร์ในแบบจำลอง=Moons in the model
บรรยากาศ=Atmosphere
พื้นผิว (ภาพจำลอง)=Surface (illustrative)
(จำลอง)=(simulated)
(คำนวณ)=(calculated)
คาดว่าประกอบด้วยหินและโลหะเป็นหลัก=probably mostly rock and metal
คาดว่ามีน้ำ น้ำแข็ง หรือแก๊สเป็นสัดส่วนสูง=probably rich in water, ice or gas
ดาวฤกษ์ปรากฏกว้าง=Apparent size of the star
(จากโลกเห็นดวงอาทิตย์ 0.53°)=(the Sun from Earth: 0.53°)
คาดว่าหันด้านเดียวเข้าหาดาว ด้านนี้จึงเป็นกลางวันตลอด=probably tidally locked, so this side has permanent day
แทบไม่มีบรรยากาศ ท้องฟ้ามืดแม้ตอนกลางวัน=almost none; the sky is dark even by day
ไนโตรเจนและออกซิเจน แสงกระเจิงจนฟ้าเป็นสีฟ้า=nitrogen and oxygen; scattering makes the sky blue
คาร์บอนไดออกไซด์เบาบาง มีฝุ่นลอยในอากาศ=thin carbon dioxide with airborne dust
ไฮโดรเจนและฮีเลียมหนาแน่น ไม่มีพื้นแข็งชัดเจน=dense hydrogen and helium, no clear solid surface
ไฮโดรเจน ฮีเลียม และมีเทน ซึ่งทำให้เห็นเป็นสีฟ้า=hydrogen, helium and methane, which gives a blue colour
อุดมด้วยไอน้ำ=rich in water vapour
ดินแดนแห้งแล้ง=arid land
พื้นหินเต็มไปด้วยหลุมอุกกาบาต=cratered rock
พื้นดินและมหาสมุทร=land and ocean
ชั้นเมฆแก๊ส ไม่มีพื้นแข็ง=gas clouds, no solid surface
แถบเมฆและพายุ ไม่มีพื้นแข็ง=cloud bands and storms, no solid surface
พื้นน้ำแข็ง=ice
พื้นหินหลอมเหลว=molten rock
ทะเลทรายสีแดงและโขดหิน=red desert and boulders
ชั้นเมฆ ไม่มีพื้นแข็ง=cloud layers, no solid surface
มหาสมุทรปกคลุมทั้งดวง=global ocean
ที่ราบหินภูเขาไฟใต้เมฆหนา=volcanic plains under thick clouds
พื้นหิน=rock
ดาวเคราะห์นอกระบบสุริยะในระบบ=Exoplanet in the system
โคจรที่ระยะ=orbiting at
(ข้อมูลยืนยันจาก NASA)=(NASA-confirmed data)
(คำนวณจากคาบและมวลดาวด้วยกฎเคปเลอร์ข้อสาม)=(computed from period and stellar mass, Kepler's third law)
ใช้เวลาโคจรรอบดาวฤกษ์=It orbits the star
ครบ 1 รอบในเวลา=once every
วันโลก= Earth days
ความสว่าง=Luminosity
วงแหวน HZ=HZ ring
ระบบสุริยะ=Solar System
ดวงอาทิตย์=Sun
ดาวพฤหัสบดี=Jupiter
ดาวยูเรนัส=Uranus
ดาวเนปจูน=Neptune
ดาวอังคาร=Mars
ดาวศุกร์=Venus
ดาวเสาร์=Saturn
ดาวพุธ=Mercury
ดาวเคราะห์=Planets
ดาวฤกษ์=star
ปีแสง=light years
เท่าโลก=× Earth
ชั่วโมง=hours
นาที= min
ชม.= h
กม.=km
ชนิด=Type
รัศมี=Radius
มวล=Mass
อายุ=Age
คาบ=Period
ห่างดาว=Distance to star
ค้นพบ=Discovered
ไม่มี=none
วัน= days
ดวง=
กลับ=Back
โลก=Earth
ดาว=star
`;
const dict = raw.trim().split("\n").map(l => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1)]; }).sort((a, b) => b[0].length - a[0].length);
const TH = /[\u0E01-\u0E5B]/;
const tr = window.TR = s => {
  if (!isEn() || typeof s !== "string" || !TH.test(s)) return s;
  for (const [th, en] of dict) if (s.includes(th)) s = s.split(th).join(en);
  return s;
};
const changed = new Map();
function node(n) {
  if (n.nodeType === 3) { const v = tr(n.nodeValue); if (v !== n.nodeValue) { changed.set(n, [n.nodeValue, v]); n.nodeValue = v; } }
  else if (n.nodeType === 1 && !/SCRIPT|STYLE/.test(n.tagName)) n.childNodes.forEach(node);
}
new MutationObserver(list => {
  if (!isEn()) { changed.forEach(([th, en], n) => { if (n.nodeValue === en) n.nodeValue = th; }); changed.clear(); return; }
  list.forEach(m => m.type === "childList" ? m.addedNodes.forEach(node) : node(m.target));
}).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
const P = CanvasRenderingContext2D.prototype, fill = P.fillText;
P.fillText = function (s, ...a) { return fill.call(this, tr(s), ...a); };
let was = false;
setInterval(() => { if (isEn() !== was) { was = isEn(); document.body.childNodes.forEach(n => was ? node(n) : n); if (!was) document.body.dataset.hzLang = "th"; } }, 500);

// ปุ่มมุมมองจากดาวให้เด่นขึ้น และปุ่มติดตามเป็นสีน้ำเงิน
document.documentElement.insertAdjacentHTML("beforeend", `<style>
#btn-surface-view{background:#16a34a!important;border-color:#4ade80!important;color:#fff!important;font-size:14px!important;padding-top:12px!important;padding-bottom:12px!important}
#btn-track-drawer,#planet-selector-list button:has(.fa-crosshairs){background:#2563eb!important;border-color:#60a5fa!important;color:#fff!important}
#btn-track-drawer *,#planet-selector-list button:has(.fa-crosshairs) *{color:#fff!important}
</style>`);
})();
