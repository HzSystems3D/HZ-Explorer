// จัดกลุ่มปุ่มและกันแผงซ้อนกัน (ย้ายตำแหน่งปุ่มเท่านั้น id และ event เดิมอยู่ครบ)
window.addEventListener("load", () => setTimeout(() => {
  const $ = id => document.getElementById(id);
  const mode = $("btn-mode-2d")?.parentElement, row = mode?.parentElement;
  if (row) {
    const groups = [
      [mode, "btn-scale-toggle", "btn-orbit-toggle", "btn-label-toggle", "btn-reset-camera"],
      ["btn-hz-toggle", "btn-hz-theory", "btn-hz-analysis"],
      ["btn-gravity-grid-toggle", "btn-hr-diagram-toggle", "btn-ruler-toggle"],
      ["btn-settings-toggle"]
    ].map(items => {
      const g = document.createElement("div"); g.className = "tb-group";
      items.forEach(x => { const el = typeof x === "string" ? $(x) : x; if (el) g.appendChild(el); });
      return g;
    });
    row.classList.add("tb-row"); row.prepend(...groups);
  }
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
    setTimeout(() => {
      const now = panels.map(p => !!p.open());
      const fresh = now.findIndex((o, i) => o && !was[i]);
      if (fresh >= 0) { busy = true; panels.forEach((p, i) => { if (i !== fresh && p.open()) p.close(); }); busy = false; }
      was = panels.map(p => !!p.open());
    }, 80);
  }, true);
}, 400));
