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
