// เพลงบรรยากาศ: หน้าหลักเล่น lobby_calm.mp3 โหมดผู้ชมและทัวร์เล่น explore_organ.mp3
(function () {
  let ctx = null, master = null, on = false;
  const VOLUME = 0.5;
  // end = จุดวนกลับ (ทุกไฟล์เผื่อหัวท้ายไว้ด้านละ 1 วินาที ให้วนไร้รอยต่อ)
  const tracks = {
    lobby: { file: "lobby_calm.mp3", end: 193 },
    explore: { file: "explore_organ.mp3", end: 181 }, // โหมดผู้ชมและโหมดทัวร์
  };

  // เลือกเพลงตามหน้าที่กำลังเปิดอยู่
  const scene = () => (document.body.classList.contains("hz-touring") || document.getElementById("ff-root") ? "explore" : "lobby");

  function load(name) {
    const track = tracks[name];
    if (track.gain) return;
    track.gain = ctx.createGain();
    track.gain.gain.value = 0;
    track.gain.connect(master);
    fetch(track.file)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((data) => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
      .then((buffer) => {
        track.buffer = buffer;
        mix();
      })
      .catch((e) => console.warn("โหลดเสียงไม่ได้", e));
  }

  // เฟดสลับเพลง: เพลงของหน้านั้นดังขึ้น อีกเพลงเบาลงแล้วหยุด เข้าครั้งใหม่จะเริ่มจากต้นเพลง
  let current = null;
  function mix() {
    if (!ctx) return;
    const name = scene(), t = ctx.currentTime;
    load(name);
    Object.entries(tracks).forEach(([key, track]) => {
      if (!track.gain) return;
      const active = key === name;
      if (active && track.buffer && !track.source) {
        const source = ctx.createBufferSource();
        source.buffer = track.buffer;
        source.loop = true;
        source.loopStart = 1;
        source.loopEnd = track.end;
        source.connect(track.gain);
        source.start(0, 1);
        track.source = source;
      }
      if (current !== name || active) track.gain.gain.setTargetAtTime(active ? 1 : 0, t, 0.7);
      if (active) { clearTimeout(track.stopping); track.stopping = 0; }
      else if (track.source && !track.stopping) {
        track.stopping = setTimeout(() => { track.source.stop(); track.source = null; track.stopping = 0; }, 4000);
      }
    });
    current = name;
  }
  setInterval(mix, 300);

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    mix();
  }

  function setOn(value, button) {
    on = value;
    try { localStorage.setItem("hz-audio", on ? "on" : "off"); } catch (e) {}
    if (on && !ctx) build();
    if (ctx) {
      if (on) ctx.resume();
      master.gain.setTargetAtTime(on ? VOLUME : 0, ctx.currentTime, 0.6);
    }
    button.innerHTML = `<i class="fa-solid fa-volume-${on ? "high" : "xmark"}" style="color:#fff;margin-right:6px"></i>เสียงอวกาศ: ${on ? "เปิด" : "ปิด"}`;
    button.setAttribute("aria-pressed", String(on));
  }

  const panel = document.getElementById("settings-panel");
  if (!panel) return;
  const button = document.createElement("button");
  button.type = "button";
  button.id = "btn-space-audio";
  button.className = "w-full mt-3 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold";
  button.onclick = () => setOn(!on, button);
  panel.appendChild(button);
  let wanted = true;
  try { wanted = localStorage.getItem("hz-audio") !== "off"; } catch (e) {}
  button.innerHTML = `<i class="fa-solid fa-volume-${wanted ? "high" : "xmark"}" style="color:#fff;margin-right:6px"></i>เสียงอวกาศ: ${wanted ? "เปิด" : "ปิด"}`;
  on = wanted;

  // เริ่มเพลงเมื่อหน้าโหลดหายไป ถ้าเบราว์เซอร์ยังไม่ยอม จะเริ่มตอนแตะครั้งแรก
  const unlock = () => { if (on && ctx && ctx.state !== "running") ctx.resume(); };
  ["click", "touchend", "keydown"].forEach((type) => document.addEventListener(type, unlock, true));
  const wait = setInterval(() => {
    const loader = document.getElementById("hz-preloader");
    if (loader && getComputedStyle(loader).visibility !== "hidden" && getComputedStyle(loader).display !== "none") return;
    clearInterval(wait);
    if (on) setOn(true, button);
  }, 200);
})();
