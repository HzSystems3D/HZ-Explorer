// เพลงประกอบ: เล่นวนตั้งแต่ผู้ใช้แตะจอครั้งแรก (เบราว์เซอร์ไม่ให้เล่นเองก่อนแตะ) เปิด/ปิดได้ในหน้าตั้งค่า
(() => {
  const V = (window.VOY = window.VOY || {});
  const song = new Audio("explore_organ.mp3");
  song.loop = true; song.preload = "auto"; song.volume = 0.5;
  let on = localStorage.getItem("sr_music") !== "off";
  const sync = () => { if (on && !document.hidden) song.play().catch(() => {}); else song.pause(); };
  ["pointerup", "click", "keydown"].forEach((type) => document.addEventListener(type, () => { if (on && song.paused) sync(); }, true));
  document.addEventListener("visibilitychange", sync);
  V.music = { get on() { return on; }, set(v) { on = v; localStorage.setItem("sr_music", v ? "on" : "off"); sync(); } };
})();
