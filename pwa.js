// ลงทะเบียนโหมดออฟไลน์ และแจ้งเมื่อเก็บไฟล์ครบ
(function () {
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;
  const sw = navigator.serviceWorker;
  const L = (th, en) => { try { return localStorage.getItem("hz_explorer_lang") === "en" ? en : th; } catch (e) { return th; } };
  function toast(text) {
    const t = document.createElement("div");
    t.textContent = text;
    t.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;background:#111827;color:#fff;border:1px solid #334155;border-radius:10px;padding:8px 14px;font-size:13px;pointer-events:none;max-width:90vw";
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 6000);
  }
  sw.addEventListener("message", (e) => {
    const n = e.data.missing.length;
    if (n) { console.warn("ยังไม่ได้เก็บไว้ออฟไลน์", e.data.missing); toast(L(`เก็บไฟล์ออฟไลน์ไม่ครบ (ขาด ${n} ไฟล์) กรุณาเปิดใหม่ขณะต่อเน็ต`, `Offline copy incomplete (${n} files missing). Reopen while online.`)); return; }
    try { if (localStorage.getItem("hz-offline-ok")) return; localStorage.setItem("hz-offline-ok", "1"); } catch (err) {}
    toast(L("พร้อมใช้งานแบบออฟไลน์แล้ว", "Ready to use offline"));
  });
  addEventListener("load", async () => {
    try { await sw.register("sw.js"); (await sw.ready).active.postMessage("check"); }
    catch (e) { console.warn("เปิดโหมดออฟไลน์ไม่ได้", e); }
  });
})();
