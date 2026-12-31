// หน้าจอเฉพาะโทรศัพท์ (iPad และคอมพิวเตอร์ไม่ถูกแตะต้อง)
// ปุ่มใหม่ทุกปุ่ม "กดแทน" ปุ่มเดิม ฟังก์ชันการทำงานจึงเหมือนกันทุกอย่าง
(function () {
  if (!matchMedia("(pointer: coarse) and (max-width: 699px), (pointer: coarse) and (max-height: 500px)").matches) return;

  const $ = (id) => document.getElementById(id);
  const L = (th, en) => { try { return localStorage.getItem("hz_explorer_lang") === "en" ? en : th; } catch (e) { return th; } };
  const byText = (re) => () => [...document.querySelectorAll("#ui-top-wrapper button")].find((b) => !b.id && re.test(b.textContent));
  const id = (name) => () => $(name);
  const on = (name, cls) => () => !!$(name)?.className.includes(cls);

  // [ไอคอน, ไทย, อังกฤษ, ปุ่มเดิม, เช็กว่าเปิดอยู่ไหม]
  const GROUPS = [
    ["เขตเอื้อชีวิต", "Habitable zone", [
      ["leaf", "แสดง HZ", "Show HZ", id("btn-hz-toggle"), () => /ON/.test($("btn-hz-toggle")?.textContent)],
      ["list-ul", "ทฤษฎี HZ", "HZ theory", id("btn-hz-theory")],
      ["magnifying-glass-chart", "วิเคราะห์ HZ", "HZ analysis", id("btn-hz-analysis")],
    ]],
    ["การแสดงผล", "Display", [
      ["circle-notch", "วงโคจร", "Orbits", id("btn-orbit-toggle"), on("btn-orbit-toggle", "text-blue-400")],
      ["tag", "ชื่อดาว", "Labels", id("btn-label-toggle"), on("btn-label-toggle", "text-blue-400")],
      ["ruler-combined", "สเกลระยะ", "Scale", id("btn-scale-toggle")],
      ["arrows-to-dot", "รีเซ็ตมุม", "Reset view", id("btn-reset-camera")],
      ["clock", "เวลาจริง", "Real time", id("btn-real-time")],
      ["gear", "ตั้งค่า", "Settings", id("btn-settings-toggle")],
    ]],
    ["เครื่องมือ", "Tools", [
      ["ruler", "วัดระยะ", "Measure", id("btn-ruler-toggle")],
      ["border-all", "แรงโน้มถ่วง", "Gravity", id("btn-gravity-grid-toggle")],
      ["chart-line", "HR Diagram", "HR Diagram", id("btn-hr-diagram-toggle")],
      ["chart-column", "สถิติ", "Statistics", byText(/สถิติ|stat/i)],
      ["book", "ที่มา/สูตร", "Sources", byText(/ที่มา|source/i)],
      ["camera", "ถ่ายรูป", "Photo", id("btn-shot")],
    ]],
    ["สำรวจ", "Explore", [
      ["eye", "โหมดผู้ชม", "Viewer", id("btn-free-float")],
      ["rocket", "ทัวร์ระบบนี้", "System tour", id("btn-tour-float")],
      ["seedling", "ทัวร์ดาวใน HZ", "HZ tour", () => (window.startHZTour ? { click: () => window.startHZTour() } : null)],
    ]],
  ];

  document.body.classList.add("hz-phone");
  const make = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent.appendChild(e); return e; };
  const root = make("div", "", document.body); root.id = "m-ui";

  // กดปุ่มเดิมแทนผู้ใช้ (กันไม่ให้การแตะครั้งนี้ไปปิดหน้าต่างที่เพิ่งเปิด)
  const press = (get) => (ev) => {
    ev.stopPropagation();
    const target = get();
    closeMenu();
    target?.click();
    setTimeout(paint, 80);
  };

  const items = [];
  const button = (parent, [icon, th, en, get, active]) => {
    const b = make("button", "m-btn", parent); b.type = "button";
    const i = make("i", "fa-solid fa-" + icon, b), t = make("span", "", b);
    b.onclick = press(get);
    items.push({ b, i, t, th, en, active });
    return b;
  };

  // แถบบน: เลือกระบบดาว + 2D/3D
  const top = make("div", "", root); top.id = "m-top";
  const sys = button(top, ["list", "ระบบดาว", "Systems", id("btn-toggle-systems")]); sys.id = "m-systems";
  const seg = make("div", "", top); seg.id = "m-seg";
  const mode2 = button(seg, ["layer-group", "2D", "2D", id("btn-mode-2d"), on("btn-mode-2d", "bg-blue-600")]);
  const mode3 = button(seg, ["cube", "3D", "3D", id("btn-mode-3d"), on("btn-mode-3d", "bg-blue-600")]);

  // แผงเมนู: ทุกปุ่มมีข้อความกำกับ
  const shade = make("div", "", root); shade.id = "m-shade";
  const menu = make("div", "", root); menu.id = "m-menu";
  const heads = [];
  GROUPS.forEach(([th, en, list]) => {
    heads.push({ e: make("h4", "", menu), th, en });
    const grid = make("div", "m-grid", menu);
    list.forEach((item) => button(grid, item));
  });

  // แถบล่าง 4 ปุ่มหลัก
  const tabs = make("div", "", root); tabs.id = "m-tabs";
  button(tabs, GROUPS[0][2][2]);
  button(tabs, GROUPS[3][2][0]);
  button(tabs, GROUPS[3][2][1]);
  const menuBtn = make("button", "m-btn", tabs); menuBtn.type = "button";
  make("i", "fa-solid fa-bars", menuBtn); const menuText = make("span", "", menuBtn);

  const openMenu = (open) => { root.classList.toggle("open", open); if (open) paint(); };
  const closeMenu = () => openMenu(false);
  menuBtn.onclick = (ev) => { ev.stopPropagation(); openMenu(!root.classList.contains("open")); };
  shade.onclick = (ev) => { ev.stopPropagation(); closeMenu(); };

  // อัปเดตข้อความ ภาษา และสถานะเปิด/ปิด
  function paint() {
    items.forEach((x) => { const s = L(x.th, x.en); if (x.t.textContent !== s) x.t.textContent = s; if (x.active) x.b.classList.toggle("on", !!x.active()); });
    heads.forEach((h) => { const s = L(h.th, h.en); if (h.e.textContent !== s) h.e.textContent = s; });
    menuText.textContent = L("เมนู", "Menu");
    // แผงข้อมูลดาว / รายชื่อระบบ เปิดอยู่หรือไม่
    const d = $("planet-drawer"), s = $("system-sidebar");
    document.body.classList.toggle("m-info", !!d && !d.classList.contains("translate-x-full") && !d.classList.contains("hidden"));
    document.body.classList.toggle("m-list", !!s && getComputedStyle(s).display !== "none" && s.getBoundingClientRect().right > 40 && !s.className.includes("-translate-x"));
    // ความสูงของแถบดาว+ความเร็ว เพื่อไม่ให้ของอื่นทับ
    const g = $("bottom-unified-group");
    if (g) document.body.style.setProperty("--m-dock", g.offsetHeight + "px");
  }
  paint(); setInterval(paint, 300);
})();
