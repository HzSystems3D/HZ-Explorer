// เสียงประกอบทัวร์ สร้างด้วย Web Audio จึงไม่ต้องใช้ไฟล์เสียง
(() => {
let ac, noise, last = 0;
const live = new Set();
function ctx() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ac) {
    ac = new C();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== "running") ac.resume();
  return ac;
}
// iPad เปิดเสียงได้หลังผู้ใช้แตะจอเท่านั้น
["pointerdown", "touchend", "click"].forEach((e) => document.addEventListener(e, ctx, true));

const node = (make, props) => { const n = make.call(ac); Object.entries(props).forEach(([k, v]) => { if (n[k] && n[k].setValueAtTime) n[k].value = v; else n[k] = v; }); return n; };

// เสียงยานพุ่ง: ลมวูบผ่าน เร่งขึ้นแล้วผ่อนลง
function warp(seconds) {
  if (!ctx()) return;
  const t = ac.currentTime, end = t + seconds, peak = t + seconds * 0.55;
  const out = node(ac.createGain, { gain: 0 }); out.connect(ac.destination);
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.5, t + Math.min(1.2, seconds / 3));
  out.gain.setValueAtTime(0.5, end - Math.min(1.5, seconds / 3));
  out.gain.linearRampToValueAtTime(0, end);

  // ใช้เฉพาะเสียงลมวูบผ่าน ไม่มีเสียงเครื่องยนต์
  const wind = node(ac.createBufferSource, { buffer: noise, loop: true }), band = node(ac.createBiquadFilter, { type: "bandpass", Q: 0.8 }), soft = node(ac.createBiquadFilter, { type: "lowpass", frequency: 3200 }), level = node(ac.createGain, { gain: 1 });
  band.frequency.setValueAtTime(180, t);
  band.frequency.exponentialRampToValueAtTime(1600, peak);
  band.frequency.exponentialRampToValueAtTime(160, end);
  wind.connect(band); band.connect(soft); soft.connect(level); level.connect(out);

  [wind].forEach((s) => { s.start(t); s.stop(end); live.add(s); s.onended = () => live.delete(s); });
}

// เสียงกดแป้นพิมพ์สั้น ๆ
function tick() {
  if (!ctx() || ac.currentTime - last < 0.06) return;
  const t = (last = ac.currentTime);
  const s = node(ac.createBufferSource, { buffer: noise }), f = node(ac.createBiquadFilter, { type: "highpass", frequency: 1800 + Math.random() * 1400 }), g = node(ac.createGain, { gain: 0 });
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
  s.connect(f); f.connect(g); g.connect(ac.destination);
  s.start(t, Math.random()); s.stop(t + 0.035);
}

const stop = () => { live.forEach((s) => { try { s.stop(); } catch (e) {} }); live.clear(); };
window.HZSound = { warp, tick, stop };
})();
