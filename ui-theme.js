// กันแผงซ้อนกัน
window.addEventListener("load", () => setTimeout(() => {
  const $ = id => document.getElementById(id);
  const top = $("ui-top-wrapper");
  const fit = () => document.documentElement.style.setProperty("--tb", top.getBoundingClientRect().bottom + 8 + "px");
  if (top) { new ResizeObserver(fit).observe(top); addEventListener("resize", fit); fit(); }

  const shown = id => $(id) && !$(id).classList.contains("hidden");
  const panels = [
    { open: () => shown("settings-panel"), close: () => $("btn-close-settings").click() },
    { open: () => shown("hr-diagram-sidepanel"), close: () => $("btn-hr-diagram-toggle").click() },
    { open: () => $("hza-panel") && !$("hza-panel").hidden, close: () => { $("hza-panel").hidden = true; } },
    { open: () => $("planet-drawer") && !$("planet-drawer").classList.contains("translate-x-full"), close: () => $("btn-close-drawer").click() }
  ];
  let was = panels.map(p => !!p.open()), busy = false;
  document.addEventListener("click", () => {
    if (busy) return;
    was = panels.map(p => !!p.open()); // สถานะจริงก่อนกด
    setTimeout(() => {
      const now = panels.map(p => !!p.open());
      const fresh = now.findIndex((o, i) => o && !was[i]);
      if (fresh >= 0) { busy = true; panels.forEach((p, i) => { if (i !== fresh && p.open()) p.close(); }); busy = false; }
      was = panels.map(p => !!p.open());
    }, 80);
  }, true);
}, 400));

// จัดตำแหน่งปุ่ม (id และ event เดิม)
window.addEventListener("load", () => setTimeout(() => {
  const $ = id => document.getElementById(id);
  const panel = $("top-toolbar-panel"), big = $("btn-hz-analysis");
  if (panel && big) panel.appendChild(big);
  const hz = $("btn-hz-toggle"), pick = $("btn-hz-theory");
  if (hz && pick) { const seg = document.createElement("div"); seg.className = "hz-seg"; hz.before(seg); seg.append(hz, pick); }
}, 500));

// ปุ่มความเร็วเวลาจริง และย้ายปุ่มทัวร์ไปข้างปุ่มถ่ายภาพ
(() => {
  const ten = document.querySelector('.speed-preset-btn[data-speed="10"]');
  let real;
  if (ten) {
    real = document.createElement("button"); real.type = "button"; real.id = "btn-real-time";
    real.textContent = "1 วิ = 1 วัน"; real.title = "เวลาสมจริง: 1 วันของโลก = 1 วินาที";
    ten.after(real);
  }
  const set = (on) => { window.hzRealTime = on; real && real.classList.toggle("on", on); };
  document.addEventListener("click", (ev) => {
    if (ev.target.closest("#btn-real-time")) { updateSpeed(1); set(true); }
    else if (ev.target.closest(".speed-preset-btn")) set(false);
  });
  document.addEventListener("input", (ev) => { if (ev.target.type === "range" && ev.target.closest("#speed-controls-bar")) set(false); });
  setInterval(() => {
    const tourBtn = document.querySelector('[data-hz="tour"]'), cam = document.getElementById("btn-shot"); // ใช้ id เพราะ title เปลี่ยนตามภาษา
    if (!tourBtn || !cam) return;
    if (tourBtn.parentElement !== document.body) {
      document.body.appendChild(tourBtn); tourBtn.id = "btn-tour-float";
    }
    const hiddenNow = tourBtn.style.visibility; tourBtn.style.cssText = ""; if (hiddenNow) tourBtn.style.setProperty("visibility", hiddenNow, "important");
    const r = cam.getBoundingClientRect();
    if (r.height) [["bottom", innerHeight - r.bottom], ["height", r.height / 2], ["right", innerWidth - r.left + 10]].forEach(([k, v]) => tourBtn.style.setProperty(k, v + "px", "important"));
    tourBtn.hidden = getComputedStyle(cam).display === "none";
  }, 500);
  setStarfieldMode(false);
})();

// แผงข้อมูลดาวยาวลงมาทับปุ่มมุมขวาล่าง อ่านได้ง่ายขึ้น • ปุ่มทัวร์/ผู้ชมเตี้ยลง
(function () {
  const style = document.createElement("style");
  style.textContent = "#planet-drawer{bottom:16px!important;max-height:none!important;z-index:60!important}#btn-tour-float,#btn-free-float{min-height:0!important;padding-top:0!important;padding-bottom:0!important}";
  document.head.appendChild(style);
})();

(function () {
  setInterval(() => {
    const d = document.getElementById("planet-drawer"); if (!d || !d.parentElement || document.body.classList.contains("hz-phone")) return;
    const set = (k, v) => d.style.setProperty(k, v, "important");
    if (innerWidth < 640) return ["position", "top", "bottom", "right", "height"].forEach((k) => d.style.removeProperty(k));
    const r = d.parentElement.getBoundingClientRect();
    set("position", "fixed"); set("top", r.top + "px"); set("bottom", "12px"); set("right", innerWidth - r.right + "px"); set("height", "auto");
  }, 200);
})();
