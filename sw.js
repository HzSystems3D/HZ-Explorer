// ทำให้เว็บเปิดแบบออฟไลน์ได้ — ถ้าเพิ่มไฟล์ใหม่ ให้เพิ่มชื่อใน LOCAL และเปลี่ยนเลข VERSION
const VERSION = "hz-v6-near-planet-labels-fix4-phone4";
const LOCAL = ["mobile.css", "mobile.js", "./", "asteroid_belt.js", "axial_tilt.js", "data_catalog.js", "data_fix.js", "devices.css", "engine.js", "explore_organ.mp3", "extra_data.js", "filter_system.js", "fix_sky_speed.js", "free_fly.js", "hr_diagram.js", "hz_analysis.js", "i18n_en.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "index.html", "lab_modes.js", "lobby_calm.mp3", "manifest.webmanifest", "nasa_data.js", "orbits_data.js", "planet_textures.js", "ruler_system.js", "sky.js", "space_audio.js", "star_glare.js", "style.css", "surface_view.js", "textures/tex_ariel.jpg", "textures/tex_callisto.jpg", "textures/tex_deimos.jpg", "textures/tex_dione.jpg", "textures/tex_earth_clouds.webp", "textures/tex_earth_day.jpg", "textures/tex_earth_east.jpg", "textures/tex_earth_west.jpg", "textures/tex_enceladus.jpg", "textures/tex_europa.jpg", "textures/tex_ganymede.jpg", "textures/tex_iapetus.jpg", "textures/tex_io.jpg", "textures/tex_mimas.jpg", "textures/tex_miranda.jpg", "textures/tex_moon.jpg", "textures/tex_oberon.jpg", "textures/tex_phobos.jpg", "textures/tex_proteus.jpg", "textures/tex_rhea.jpg", "textures/tex_saturn-rings.png", "textures/tex_saturn.jpg", "textures/tex_tethys.jpg", "textures/tex_titan.jpg", "textures/tex_titania.jpg", "textures/tex_triton.jpg", "textures/tex_umbriel.jpg", "tour.js", "tour_sound.js", "transit.js", "ui-theme.css", "ui-theme.js", "upgrades.js", "pwa.js"];
const REMOTE = [
 "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai+Looped:wght@300;400;500;600;700&family=Sarabun:wght@300;400;500;600;700&display=swap",
 "https://cdn.tailwindcss.com",
 "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
 "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
 "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js",
 "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=STIX+Two+Text:wght@600;700&family=Sarabun:wght@400;500;600;700&display=swap",
 "https://upload.wikimedia.org/wikipedia/commons/9/92/Solarsystemscope_texture_2k_mercury.jpg",
 "https://upload.wikimedia.org/wikipedia/commons/6/63/Solarsystemscope_texture_2k_venus_atmosphere.jpg",
 "https://upload.wikimedia.org/wikipedia/commons/4/46/Solarsystemscope_texture_2k_mars.jpg",
 "https://upload.wikimedia.org/wikipedia/commons/b/be/Solarsystemscope_texture_2k_jupiter.jpg",
 "https://upload.wikimedia.org/wikipedia/commons/e/ea/Solarsystemscope_texture_2k_saturn.jpg",
 "https://upload.wikimedia.org/wikipedia/commons/1/1e/Solarsystemscope_texture_2k_neptune.jpg",
 "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/moon_1024.jpg",
 "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/earth_lights_2048.png",
 "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/earth_specular_2048.jpg"
];

const keyOf = (url) => { const u = new URL(url, self.location); if (u.origin === self.location.origin) { u.search = ""; if (u.pathname.endsWith("/index.html")) u.pathname = u.pathname.slice(0, -10); } return u.href; };

async function save(cache, url) {
  let res;
  try { res = await fetch(url, { mode: "cors", cache: "no-cache" }); }
  catch (e) { res = await fetch(url, { mode: "no-cors" }); }
  if (!res.ok && res.type !== "opaque") throw new Error(res.status + " " + url);
  await cache.put(keyOf(url), res.clone());
  // ไฟล์ CSS อ้างถึงฟอนต์ต่อ ต้องเก็บฟอนต์ด้วย
  if (res.type !== "opaque" && (res.headers.get("content-type") || "").includes("text/css")) {
    const fonts = [...(await res.text()).matchAll(/url\(\s*['"]?([^'")]+\.(?:woff2|ttf)[^'")]*)/g)].map((m) => new URL(m[1], url).href);
    await Promise.all(fonts.filter((f) => f.includes(".woff2")).map((f) => save(cache, f)));
  }
}

let failed = [];
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const all = [...LOCAL, ...REMOTE];
    const results = await Promise.allSettled(all.map((u) => save(cache, u)));
    failed = all.filter((u, i) => results[i].status === "rejected");
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("hz-") && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

// หน้าเว็บถามว่าเก็บครบหรือยัง
self.addEventListener("message", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const missing = [];
    for (const u of [...LOCAL, ...REMOTE]) if (!(await cache.match(keyOf(u)))) missing.push(u);
    e.source.postMessage({ missing });
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith("http")) return;
  const same = new URL(req.url).origin === self.location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const key = keyOf(req.url);
    // ไฟล์ CDN ใช้ที่เก็บไว้ก่อน ส่วนไฟล์ของเว็บเองดึงใหม่ก่อนเสมอ (อัปเดตแล้วเห็นทันที)
    if (!same) { const hit = await cache.match(key); if (hit) return hit; }
    try {
      const res = await fetch(req);
      if (res.status === 200 || res.type === "opaque") cache.put(key, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await cache.match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});
