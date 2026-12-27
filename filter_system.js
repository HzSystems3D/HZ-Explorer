<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>HZ Explorer - 2D/3D Stellar Systems Simulation</title>

  <!-- Google Fonts: ฟอนต์มีหัวสำหรับงานโครงงาน -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai+Looped:wght@300;400;500;600;700&family=Sarabun:wght@300;400;500;600;700&display=swap" rel="stylesheet">

  <!-- Tailwind CSS & FontAwesome Icons -->
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

  <!-- Three.js & OrbitControls for 3D View -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>

  <!-- Stylesheet แยกไฟล์ -->
  <link rel="stylesheet" href="style.css?v=2026_105">

  <style>
    #add-system-modal input[type="color"] {
      -webkit-appearance: none;
      appearance: none;
      width: 28px !important;
      height: 28px !important;
      min-width: 28px !important;
      max-width: 28px !important;
      border-radius: 9999px !important;
      border: 2px solid rgba(148, 163, 184, 0.65) !important;
      padding: 0 !important;
      overflow: hidden !important;
      background: transparent !important;
      cursor: pointer;
      flex-shrink: 0 !important;
      box-shadow: 0 0 10px rgba(59, 130, 246, 0.35), inset 0 0 4px rgba(0, 0, 0, 0.4);
      transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
    }
    #add-system-modal input[type="color"]:hover {
      transform: scale(1.1);
      border-color: #60a5fa !important;
      box-shadow: 0 0 14px rgba(96, 165, 250, 0.65);
    }
    #add-system-modal input[type="color"]::-webkit-color-swatch-wrapper { padding: 0 !important; }
    #add-system-modal input[type="color"]::-webkit-color-swatch { border: none !important; border-radius: 9999px !important; }
    #add-system-modal input[type="color"]::-moz-color-swatch { border: none !important; border-radius: 9999px !important; }

    /* กันปุ่มแถบบนโดนทับหรือกดไม่ได้ */
    #ui-top-wrapper {
      position: relative;
      z-index: 60;
      pointer-events: auto;
      touch-action: manipulation;
    }
    #top-toolbar-panel {
      position: relative;
      z-index: 61;
      pointer-events: auto !important;
      touch-action: manipulation;
    }
    #top-toolbar-panel button,
    #top-toolbar-panel [role="button"] {
      position: relative;
      z-index: 62;
      pointer-events: auto !important;
      touch-action: manipulation;
      cursor: pointer;
    }
  </style>
<link rel="stylesheet" href="ui-theme.css?v=9">
<link rel="stylesheet" href="devices.css?v=2">
<style>
/* หน้าโหลด: แต่ละรายการบรรทัดเดียว ของเก่าถูกดันตกขอบ */
.in-foot{position:relative;z-index:5;display:flex;gap:10px;align-items:stretch;flex:none;min-width:0}
#in-info{flex:1;min-width:0;padding:6px 10px;border:1px solid #30363d;border-radius:8px;background:#161b22;color:#e6edf3;font-size:12px;line-height:20px}
#in-info div{display:flex;gap:8px;height:20px;overflow:hidden}
#in-info b{flex:none;width:64px;color:#3fb950}
#in-info span{flex:1;min-width:0;white-space:nowrap;overflow:hidden}
.in-side{display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-end;gap:6px}
#in-skip{color:#fff}
#in-skip[hidden]{display:none}
@media (max-width:600px){.in-foot{flex-direction:column}}
/* แยก 3 กรอบ และปุ่มข้ามกว้างเท่าปุ่มโหลด */
#in-info{display:flex;flex-direction:column;gap:4px;padding:0;border:0;background:transparent}
#in-info div{height:28px;box-sizing:border-box;align-items:center;padding:0 10px;border:1px solid #30363d;border-radius:8px;background:#21262d}
.in-side{width:230px;flex:none;align-items:stretch;justify-content:space-between}
#in-skip,#in-load{width:100%;align-self:stretch;min-height:36px!important;border-radius:8px!important}
@media (max-width:600px){.in-side{width:100%;gap:4px}}
</style>
</head>
<body class="relative h-[100dvh] w-screen overflow-hidden bg-[#010206]">

  <!-- HZ Explorer Preloader Screen -->
  <div id="hz-intro">
  <div class="in-title"><b>HZ Explorer</b><span>เว็บจำลองระบบดาวและเขตเอื้อต่อชีวิต</span></div>
  <div class="in-view" id="in-view"></div>
  <div class="in-foot">
    <div id="in-info">
      <div><b>ไฟล์</b><span id="in-files">กำลังรวบรวม…</span></div>
      <div><b>ระบบดาว</b><span id="in-systems">รอคิว</span></div>
      <div><b>โมเดล</b><span id="in-models">รอคิว</span></div>
    </div>
    <div class="in-side">
      <button type="button" id="in-skip" hidden>ข้าม <svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true" style="display:inline-block;vertical-align:-0.5px;margin-left:3px"><path d="M1 0l9 5-9 5z" fill="#fff"/></svg></button>
      <button type="button" class="in-load" id="in-load"><i></i><span>กำลังเตรียมข้อมูล 0%</span></button>
    </div>
  </div>
    <div id="hz-preloader"></div>
</div>
<script>
(function(){
  var intro=document.getElementById('hz-intro'), label=document.querySelector('#in-load span'), bar=document.querySelector('#in-load i');
  var root=document.documentElement, t0=0, last=0, prevMode='2d', home=null;
  root.classList.add('intro-on');
  var done=false;
  function put(id,list,part){
    var el=document.getElementById(id), n=Math.ceil(list.length*Math.max(0,Math.min(1,part)));
    if(!n || el.dataset.n==n) return;
    el.dataset.n=n; el.textContent='('+n+'/'+list.length+') '+list.slice(0,n).reverse().join(' · ');
  }
  function describe(p){
    try{
      var files=[].map.call(document.querySelectorAll('script[src],link[rel=stylesheet]'),function(e){ return (e.getAttribute('src')||e.getAttribute('href')).split('?')[0].split('/').pop(); })
        .filter(function(f){ return /\.(js|css)$/i.test(f); });
      put('in-files',files,p/.3);
      if(typeof systemsData==='undefined') return;
      var all=Object.values(systemsData);
      put('in-systems',all.map(function(s){ return s.name; }),(p-.1)/.5);
      var sun=all.filter(function(s){ return /^sol/i.test(s.id); })[0]||all[0];
      put('in-models',['ดวงอาทิตย์'].concat((sun.planets||[]).map(function(q){ return q.name; })),(p-.5)/.45);
    }catch(e){ console.warn(e); }
  }
function show(p){ describe(p); bar.style.width=p*100+'%'; label.textContent=(p<.1?'กำลังโหลดไฟล์':p<.6?'กำลังเตรียมข้อมูลระบบดาว':p<1?'กำลังจัดฉาก 3 มิติ':'พร้อมแล้ว')+' '+Math.floor(p*100)+'%'; }
  function finish(){
    if(done) return; done=true;
    try{ camera3D.up.set(0,1,0); if(home){ camera3D.position.copy(home); controls3D.update(); } switchViewMode(prevMode); }catch(e){ console.warn(e); }
    intro.style.opacity=0; root.classList.remove('intro-on');
    setTimeout(function(){ intro.remove(); },600);
  }
  var tilt=Math.PI/8; // ระนาบกล้องเอียง 22.5 องศา แบบดวงจันทร์โคจรรอบโลก
  function frame(now){
    if(done) return;
    var p=Math.min(1,(now-t0)/10000), da=(now-last)/15000*Math.PI*2; last=now;
    try{ var c=controls3D.target; var axis=new THREE.Vector3(Math.sin(tilt),Math.cos(tilt),0); camera3D.position.sub(c).applyAxisAngle(axis,da).add(c); var dir=c.clone().sub(camera3D.position).normalize(), up=new THREE.Vector3(0,1,0); up.addScaledVector(dir,-up.dot(dir)).normalize().applyAxisAngle(dir,tilt); camera3D.up.copy(up); camera3D.lookAt(c); }catch(e){}
    show(p);
    if(p<1) requestAnimationFrame(frame); else finish();
  }
  function start(){
    try{ prevMode=viewMode; switchViewMode('3d'); home=camera3D.position.clone(); intro.classList.add('ready'); }catch(e){ console.warn(e); }
    t0=last=performance.now(); requestAnimationFrame(frame);
    var skip=document.getElementById('in-skip'); skip.hidden=false; skip.onclick=finish;
  }
  show(0);
  window.addEventListener('load',function(){ setTimeout(start,600); });
})();
</script>

  <!-- Canvas Rendering Views -->
  <div id="canvas-container-2d" class="fixed inset-0 w-screen h-[100dvh] z-0">
    <canvas id="solar2dCanvas" class="w-full h-full block cursor-grab active:cursor-grabbing"></canvas>
  </div>
  <div id="canvas-container-3d" class="hidden fixed inset-0 w-screen h-[100dvh] z-0">
    <div id="labels-container-3d" class="absolute inset-0 pointer-events-none overflow-hidden z-10"></div>
  </div>

  <!-- UI Overlay -->
  <div class="relative z-30 flex flex-col justify-between h-full pointer-events-none p-2.5 sm:p-4 md:p-5">

    <!-- 1. Top Bar -->
    <div id="ui-top-wrapper" class="pointer-events-auto w-fit max-w-full relative z-[60]">
      <div id="top-toolbar-panel" class="glass-panel p-2 md:px-3.5 md:py-2.5 rounded-2xl border border-slate-700/70 border-l-4 border-l-blue-500 shadow-2xl flex flex-wrap items-center gap-2 md:gap-3">

        <div class="flex items-center justify-between md:justify-start gap-2.5 md:gap-3 w-full md:w-auto md:pr-3 md:border-r md:border-slate-700/60">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="p-2 md:p-2.5 bg-blue-600/30 rounded-xl text-blue-400 flex-shrink-0">
              <i class="fa-solid fa-globe text-base md:text-xl"></i>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <h1 class="text-sm md:text-lg font-bold bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent truncate max-w-[155px] sm:max-w-[200px]">
                  HZ Systems Explorer
                </h1>
                <span id="header-featured-badge" class="hidden px-2 py-0.5 bg-slate-800 border border-slate-600 text-slate-200 text-[10px] font-semibold flex items-center gap-1 flex-shrink-0" style="border-radius:8px !important">
                  <i class="fa-solid fa-star text-[9px]"></i> <span id="header-featured-badge-text">ระบบเด่น</span>
                </span>
              </div>
              <p class="text-[10px] md:text-[11px] text-slate-400 truncate max-w-[200px] sm:max-w-[250px]" id="current-system-subtitle">แบบจำลองระบบดาวแบบโต้ตอบ 2D / 3D</p>
            </div>
          </div>

          <button id="btn-toggle-systems" type="button" class="px-2.5 py-1.5 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/40 text-blue-300 text-xs font-semibold flex items-center gap-1.5 flex-shrink-0 transition-all">
            <i class="fa-regular fa-circle-dot text-white"></i>
            <span id="btn-toggle-systems-text">ระบบดาว</span>
          </button>
        </div>

        <div class="flex items-center gap-1.5 md:gap-2 flex-wrap w-full md:w-auto justify-between md:justify-start">
          <div class="flex bg-slate-900/80 p-0.5 md:p-1 rounded-lg border border-slate-700/50">
            <button id="btn-mode-2d" type="button" class="px-2.5 md:px-3 py-1 text-[11px] md:text-xs font-semibold rounded-md bg-blue-600 text-white transition-all shadow-md">
              <i class="fa-solid fa-layer-group mr-1"></i> 2D View
            </button>
            <button id="btn-mode-3d" type="button" class="px-2.5 md:px-3 py-1 text-[11px] md:text-xs font-semibold rounded-md text-slate-400 hover:text-white transition-all">
              <i class="fa-solid fa-cube mr-1"></i> 3D View
            </button>
          </div>

          <button id="btn-hz-toggle" type="button" class="px-2.5 md:px-3 py-1 text-[11px] md:text-xs font-semibold rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-400 transition-all border border-emerald-600/50 flex items-center gap-1.5">
            <i class="fa-solid fa-leaf"></i> <span>HZ: <strong id="hz-status-text">OFF</strong></span>
          </button>

          <button id="btn-scale-toggle" type="button" class="px-2.5 md:px-3 py-1 text-[11px] md:text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all border border-slate-700 flex items-center gap-1.5">
            <i class="fa-solid fa-ruler-combined text-blue-400"></i> <span id="scale-mode-text">Schematic</span>
          </button>

          <div class="flex items-center gap-1.5 flex-wrap">
            <button id="btn-orbit-toggle" type="button" title="วงโคจร" class="p-1.5 md:p-2 text-xs rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 transition-all border border-blue-500/30">
              <i class="fa-solid fa-circle-notch"></i>
            </button>

            <button id="btn-label-toggle" type="button" title="ป้ายชื่อ" class="p-1.5 md:p-2 text-xs rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 transition-all border border-blue-500/30">
              <i class="fa-solid fa-tag"></i>
            </button>

            <button id="btn-reset-camera" type="button" title="รีเซ็ตมุมกล้อง" class="p-1.5 md:p-2 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all border border-slate-700">
              <i class="fa-solid fa-arrows-to-dot"></i>
            </button>

            <button id="btn-settings-toggle" type="button" class="px-2 md:px-2.5 py-1.5 md:py-2 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all border border-slate-700 flex items-center gap-1.5">
              <i class="fa-solid fa-gear text-blue-400"></i>
              <span id="settings-btn-label" class="hidden sm:inline font-semibold">ตั้งค่า</span>
            </button>
          </div>
        </div>

      </div>
    </div>

    <!-- Settings Floating Panel -->
    <div id="settings-panel" class="hidden fixed top-24 sm:top-20 right-3 sm:right-6 w-72 sm:w-80 glass-panel p-4 rounded-2xl border border-blue-500/30 shadow-2xl pointer-events-auto z-[70] text-xs space-y-4">
      <div class="flex justify-between items-center pb-2.5 border-b border-slate-700/60">
        <h3 class="font-bold text-white flex items-center gap-2 text-sm">
          <i class="fa-solid fa-gear text-blue-400"></i> <span id="settings-modal-title">ตั้งค่าการแสดงผล</span>
        </h3>
        <button id="btn-close-settings" type="button" class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/70 transition-all">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="space-y-1.5">
        <span class="font-semibold text-slate-200 flex items-center gap-1.5">
          <i class="fa-solid fa-language text-emerald-400 text-xs"></i> <span id="settings-lang-label">ภาษา (Language)</span>
        </span>
        <div class="grid grid-cols-2 gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button type="button" id="btn-lang-th" class="py-1.5 px-2 rounded-lg font-semibold text-[11px] bg-blue-600 text-white shadow transition-all flex items-center justify-center gap-1.5">ไทย</button>
          <button type="button" id="btn-lang-en" class="py-1.5 px-2 rounded-lg font-semibold text-[11px] text-slate-400 hover:text-white transition-all flex items-center justify-center gap-1.5">English</button>
        </div>
      </div>

      <div class="space-y-1.5 pt-1 border-t border-slate-800/80">
        <span class="font-semibold text-slate-200 flex items-center gap-1.5">
          <i class="fa-solid fa-star text-amber-300 text-[11px]"></i> <span id="settings-bg-label">พื้นหลังอวกาศ</span>
        </span>
        <div class="grid grid-cols-2 gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button type="button" id="btn-bg-stars" class="py-1.5 px-2 rounded-lg font-semibold text-[11px] bg-blue-600 text-white shadow transition-all flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-sparkles text-[10px]"></i> <span id="settings-bg-stars-text">ดวงดาวประปราย</span>
          </button>
          <button type="button" id="btn-bg-black" class="py-1.5 px-2 rounded-lg font-semibold text-[11px] text-slate-400 hover:text-white transition-all flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-square text-[10px]"></i> <span id="settings-bg-black-text">สีดำปกติ</span>
          </button>
        </div>
      </div>

      <div class="space-y-1.5 pt-1 border-t border-slate-800/80">
        <span class="font-semibold text-slate-200 flex items-center gap-1.5">
          <i class="fa-solid fa-circle-half-stroke text-amber-400 text-[11px]"></i> <span id="settings-light-label">แสงเงาสมจริงจากดาวฤกษ์</span>
        </span>
        <p id="settings-light-desc" class="text-[10px] text-slate-400 leading-relaxed">
          จำลองทิศทางแสงจากดาวฤกษ์ ทำให้ด้านหน้าสว่างตามสีจริงของดาวและด้านหลังมืดลงเหมือนเงาจริง
        </p>
        <div class="grid grid-cols-2 gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button type="button" id="btn-light-normal" class="py-1.5 px-2 rounded-lg font-semibold text-[11px] bg-blue-600 text-white shadow transition-all">ปกติ</button>
          <button type="button" id="btn-light-realistic" class="py-1.5 px-2 rounded-lg font-semibold text-[11px] text-slate-400 hover:text-white transition-all">สมจริง (ด้านหลังมืด)</button>
        </div>
      </div>
    </div>

    <!-- Main Content Grid -->
    <div class="flex-1 my-2 md:my-3 flex justify-between pointer-events-none overflow-hidden relative">

      <!-- 2. Left Sidebar -->
      <div id="system-sidebar" class="flex glass-panel w-[255px] sm:w-[265px] p-3 rounded-xl flex-col pointer-events-auto h-full max-h-full z-30 transition-all duration-200">
        <div class="flex justify-between items-center mb-2">
          <h2 class="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <span id="sidebar-title-text">เลือกระบบดาว</span>
          </h2>
          <div class="flex items-center gap-1.5">
            <span class="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700/60" id="system-count-badge">ระบบดาว</span>
            <button id="btn-close-sidebar" type="button" class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/70 transition-all">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div class="relative mb-2">
          <i class="fa-solid fa-magnifying-glass text-[11px] text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
          <input type="text" id="system-search-input" placeholder="ค้นหาชื่อระบบ..." autocomplete="off" class="w-full bg-slate-900/90 border border-slate-700/80 focus:border-blue-500 rounded-lg pl-7 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-all">
          <button type="button" id="btn-clear-search" class="hidden absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white w-4 h-4 flex items-center justify-center rounded-full hover:bg-slate-700/70 transition-all">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </div>

        <div class="mb-2">
          <div class="flex items-center justify-between text-[10px] text-slate-400 mb-1 px-0.5">
            <span><i class="fa-solid fa-filter text-blue-400 mr-1"></i><span id="filter-label-text">ตัวกรองด่วน:</span></span>
            <span id="prefix-active-hint" class="text-amber-300 font-medium hidden">กำลังกรอง</span>
          </div>
          <div id="prefix-filter-chips" class="flex items-center gap-1 overflow-x-auto scrollable-strip pb-1"></div>
        </div>

        <div class="flex-1 overflow-y-auto space-y-1.5 pr-1 scrollable-panel" id="system-list"></div>

        <button id="btn-add-system" type="button" class="mt-2.5 w-full py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 glow-effect">
          <i class="fa-solid fa-plus-circle"></i> <span id="btn-add-system-text">เพิ่มระบบดาวใหม่</span>
        </button>
      </div>

      <!-- Right Panel: Selected Planet Info -->
      <div id="planet-drawer" class="glass-panel w-full sm:w-80 p-4 md:p-5 rounded-xl pointer-events-auto max-h-[55vh] md:max-h-full md:h-full self-end md:self-auto overflow-y-auto scrollable-panel transform transition-all duration-300 translate-x-full opacity-0 pointer-events-none z-30 ml-auto">
        <div class="flex justify-between items-start gap-2 pb-3 border-b border-slate-700/50">
          <div class="min-w-0">
            <span class="text-[10px] text-blue-400 font-semibold uppercase tracking-widest" id="info-type">ดาวเคราะห์</span>
            <div class="flex items-center gap-2">
              <span id="info-color-badge" class="w-3 h-3 rounded-full inline-block flex-shrink-0"></span>
              <h3 class="text-lg md:text-xl font-bold text-white truncate" id="info-name">Earth</h3>
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button id="btn-track-drawer" type="button" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all flex items-center gap-1 bg-slate-800 hover:bg-emerald-600/30 border-slate-700 text-slate-300 hover:text-emerald-300">
              <i class="fa-solid fa-crosshairs"></i>
              <span id="btn-track-drawer-text">ติดตาม</span>
            </button>
            <button id="btn-close-drawer" type="button" class="text-slate-400 hover:text-white p-1">
              <i class="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>
        </div>

        <div class="mt-3 md:mt-4 space-y-3 md:space-y-4 text-xs">
          <div id="info-featured-box" class="hidden p-2.5 rounded-lg border border-amber-500/40 bg-amber-950/35 text-amber-200 flex items-start gap-2.5">
            <i class="fa-solid fa-star text-amber-400 mt-0.5"></i>
            <div>
              <div class="font-semibold text-[11px] text-amber-300" id="info-featured-title">ระบบดาวเด่นระดับโลก</div>
              <div class="text-[10px] text-amber-300/80 font-medium" id="info-featured-tag"></div>
              <div class="text-[11px] text-amber-100/90 leading-relaxed" id="info-featured-note">-</div>
            </div>
          </div>

          <div class="p-3 bg-blue-950/30 rounded-lg border border-blue-900/40">
            <p class="text-slate-300 leading-relaxed" id="info-desc">-</p>
          </div>

          <div class="grid grid-cols-2 gap-2 text-slate-300">
            <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <span class="text-slate-400 block text-[10px]" id="info-mass-label">มวล (Mass)</span>
              <span class="font-semibold text-blue-300 text-sm" id="info-mass">-</span>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <span class="text-slate-400 block text-[10px]" id="info-radius-label">รัศมี (Radius)</span>
              <span class="font-semibold text-blue-300 text-sm" id="info-radius">-</span>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <span class="text-slate-400 block text-[10px]" id="info-period-label">ระยะโคจร (Period)</span>
              <span class="font-semibold text-amber-300 text-sm" id="info-period">-</span>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <span class="text-slate-400 block text-[10px]" id="info-temp-label">อุณหภูมิ (Temp)</span>
              <span class="font-semibold text-rose-300 text-sm" id="info-temp">-</span>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <span class="text-slate-400 block text-[10px]" id="info-distance-label">ระยะห่างจากดาวฤกษ์ (Distance)</span>
              <span class="font-semibold text-cyan-300 text-sm" id="info-distance">-</span>
            </div>
            <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <span class="text-slate-400 block text-[10px]" id="info-rotation-label">หมุนรอบตัวเอง (Rotation)</span>
              <span class="font-semibold text-purple-300 text-sm" id="info-rotation">-</span>
            </div>
          </div>

          <div id="info-hz-badge" class="hidden"></div>

          <div class="p-3 bg-amber-950/20 rounded-lg border border-amber-900/30">
            <span class="text-amber-400 font-semibold block text-[11px] mb-1">
              <i class="fa-solid fa-lightbulb mr-1"></i> <span id="info-funfact-label">เกร็ดน่ารู้ (Fun Fact)</span>
            </span>
            <p class="text-slate-300 text-[11px] leading-relaxed" id="info-funfact">-</p>
          </div>
        </div>
      </div>

    </div>

    <!-- 3. Bottom Area -->
    <div class="flex flex-col items-start pointer-events-none z-40">
      <div id="tracking-status-banner" class="hidden mb-1.5 glass-panel px-3.5 py-1 rounded-full border border-emerald-500/60 bg-emerald-950/75 text-emerald-300 text-xs flex items-center gap-2.5 pointer-events-auto track-glow">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        <span><span id="tracking-prefix-text">กำลังติดตาม:</span> <strong id="tracking-target-name" class="text-white">-</strong></span>
        <button id="btn-stop-tracking" type="button" class="ml-1 px-2 py-0.5 rounded-full bg-emerald-800/70 hover:bg-rose-600 text-[10px] text-white transition-all flex items-center gap-1">
          <i class="fa-solid fa-xmark"></i> <span id="tracking-cancel-text">ยกเลิก</span>
        </button>
      </div>

      <div id="bottom-unified-group" class="flex flex-col items-start pointer-events-auto max-w-[96vw]">
        <div id="planet-selector-strip" class="glass-panel px-2.5 md:px-3 py-1.5 rounded-t-xl rounded-br-xl border-b border-slate-700/60 flex items-center gap-1.5 max-w-[95vw] md:max-w-3xl shadow-xl">
          <div id="planet-selector-list" class="flex items-center gap-1.5 overflow-x-auto scrollable-strip flex-1 min-w-0"></div>
          <button id="btn-close-planet-strip" type="button" title="ปิดแถบควบคุมด้านล่าง" class="w-7 h-7 rounded-lg bg-slate-800/90 hover:bg-rose-600/80 text-slate-400 hover:text-white border border-slate-700/70 flex items-center justify-center transition-all flex-shrink-0 ml-1">
            <i class="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>

        <div id="speed-controls-bar" class="-mt-px glass-panel px-3.5 md:px-4 py-2 rounded-b-2xl rounded-tr-2xl border-t border-slate-700/60 flex flex-wrap sm:flex-nowrap items-center justify-start gap-2.5 md:gap-3.5 shadow-2xl max-w-[96vw]">
          <button id="btn-play-pause" type="button" class="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition-all shadow-lg glow-effect flex-shrink-0">
            <i class="fa-solid fa-pause text-xs" id="icon-play-pause"></i>
          </button>

          <div class="flex items-center gap-2">
            <i class="fa-solid fa-gauge-high text-xs text-blue-400"></i>
            <span class="text-xs font-semibold text-slate-200 w-11 text-center tabular-nums" id="speed-label">1.0x</span>
            <input type="range" id="speed-slider" min="0" max="100" step="0.1" value="1" class="w-24 sm:w-32 accent-blue-500 h-2 bg-slate-700 rounded-lg cursor-pointer">
          </div>

          <div class="hidden sm:block h-5 w-px bg-slate-700/70"></div>

          <div class="flex items-center gap-1 bg-slate-900/85 p-1 rounded-xl border border-slate-700/60" id="speed-preset-group">
            <button type="button" data-speed="1" class="speed-preset-btn px-2 py-0.5 md:px-2.5 md:py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white shadow transition-all">1x</button>
            <button type="button" data-speed="2" class="speed-preset-btn px-2 py-0.5 md:px-2.5 md:py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white transition-all">2x</button>
            <button type="button" data-speed="3" class="speed-preset-btn px-2 py-0.5 md:px-2.5 md:py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white transition-all">3x</button>
            <button type="button" data-speed="5" class="speed-preset-btn px-2 py-0.5 md:px-2.5 md:py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white transition-all">5x</button>
            <button type="button" data-speed="10" class="speed-preset-btn px-2 py-0.5 md:px-2.5 md:py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white transition-all">10x</button>
          </div>

          <button id="btn-close-speed-bar" type="button" title="ปิดแถบควบคุมด้านล่าง" class="w-7 h-7 rounded-lg bg-slate-800/90 hover:bg-rose-600/80 text-slate-400 hover:text-white border border-slate-700/70 flex items-center justify-center transition-all flex-shrink-0">
            <i class="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>
      </div>

      <div id="mini-reopen-row" class="flex items-center justify-start gap-2 pointer-events-none">
        <button type="button" id="btn-open-planet-strip" class="hidden glass-panel px-3.5 py-1.5 rounded-full border border-blue-500/40 hover:border-blue-400 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-2 pointer-events-auto shadow-lg transition-all">
          <i class="fa-solid fa-sliders text-blue-400"></i>
          <span id="mini-planet-strip-label">แถบดาว & ความเร็ว</span>
          <strong id="mini-speed-label" class="text-blue-300 tabular-nums">1.0x</strong>
          <i class="fa-solid fa-chevron-up text-[10px] text-slate-400"></i>
        </button>
        <button type="button" id="btn-open-speed-bar" class="hidden"></button>
      </div>
    </div>

    <!-- Bottom-Right Vertical Cartographic AU Scale Bar -->
    <div id="au-scale-bar" class="hidden fixed bottom-3 right-3 sm:bottom-5 sm:right-6 z-20 pointer-events-none select-none">
      <div class="bg-slate-950/60 backdrop-blur-sm px-2.5 py-2 rounded-xl border border-cyan-500/25 shadow-lg flex items-center gap-2">
        <div id="au-scale-ticks" class="relative w-3 border-r-2 border-cyan-400/90" style="height: 150px;"></div>
        <div id="au-scale-labels" class="relative w-16 text-[10px] font-medium text-cyan-200 tabular-nums" style="height: 150px;"></div>
      </div>
    </div>
  </div>

  <!-- Add Custom System Modal -->
  <div id="add-system-modal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3 hidden">
    <div class="glass-panel w-full max-w-lg p-5 md:p-6 rounded-2xl border border-blue-500/30 shadow-2xl relative text-xs">
      <div class="flex justify-between items-center pb-3 border-b border-slate-700/50 mb-4">
        <h3 class="text-base font-bold text-white flex items-center gap-2">
          <i class="fa-solid fa-plus-circle text-emerald-400"></i> <span id="modal-add-title">เพิ่มระบบดาวใหม่ (Create System)</span>
        </h3>
        <button id="btn-close-modal" type="button" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-lg"></i>
        </button>
      </div>

      <form id="custom-system-form" class="space-y-4 max-h-[75vh] overflow-y-auto pr-1 scrollable-panel">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label id="modal-sys-name-label" class="block text-slate-400 mb-1">ชื่อระบบดาว (System Name)</label>
            <input type="text" id="inp-sys-name" required placeholder="e.g. Kepler-186" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
          </div>
          <div>
            <label id="modal-sys-year-label" class="block text-slate-400 mb-1">ปีที่ค้นพบ (Year)</label>
            <input type="text" id="inp-sys-year" placeholder="e.g. 2024" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
          </div>
        </div>

        <div class="p-3 bg-slate-900/50 rounded-xl border border-slate-800 space-y-3">
          <h4 class="font-semibold text-amber-400 flex items-center gap-1.5 text-xs">
            <span id="modal-star-section-title">ข้อมูลดาวแม่ (Host Star)</span>
          </h4>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label id="modal-star-name-label" class="block text-slate-400 mb-1">ชื่อดาวแม่</label>
              <input type="text" id="inp-star-name" required placeholder="e.g. Kepler-186 Star" class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white">
            </div>
            <div>
              <label class="block text-slate-400 mb-1">รัศมีดาว / Radius (R☉)</label>
              <input type="number" id="inp-star-radius" value="1" min="0.08" max="100" step="0.01" required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white">
            </div>
            <div>
              <label class="block text-slate-400 mb-1">มวลดาว / Mass (M☉)</label>
              <input type="number" id="inp-star-mass" value="1" min="0.08" max="150" step="0.01" required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white">
            </div>
            <div>
              <label class="block text-slate-400 mb-1">อุณหภูมิผิว / Teff (K)</label>
              <input type="number" id="inp-star-teff" value="5772" min="2300" max="50000" step="1" required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white">
            </div>
            <div>
              <label id="modal-star-color-label" class="block text-slate-400 mb-1">สีของดาวแม่</label>
              <div class="flex items-center gap-2.5 h-8">
                <input type="color" id="inp-star-color" value="#ffaa00">
                <span class="text-[11px] text-slate-400">เลือกสีดาว</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-between items-center pt-2">
          <h4 class="font-semibold text-blue-400 flex items-center gap-1.5 text-xs">
            <span id="modal-planets-section-title">รายการดาวเคราะห์ (Planets)</span>
          </h4>
          <button type="button" id="modal-btn-add-planet" class="px-2.5 py-1 bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/40 text-blue-300 text-[11px] rounded-lg transition-all">
            + เพิ่มดาวเคราะห์
          </button>
        </div>

        <div id="planet-rows-container" class="space-y-3"></div>

        <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
          <button type="button" id="modal-btn-cancel" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all">ยกเลิก</button>
          <button type="submit" id="modal-btn-submit" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg transition-all glow-effect">
            บันทึกและสร้างระบบดาว
          </button>
        </div>
      </form>
    </div>
  </div>

  <script src="data_catalog.js?v=7"></script>
  <script src="nasa_data.js?v=2026_105"></script>
  <script src="orbits_data.js?v=2026_105"></script>
  <script src="filter_system.js?v=20261229"></script>
  <script src="ruler_system.js?v=20261227lab"></script>
  <script src="axial_tilt.js?v=2026_109"></script>
  <script src="engine.js?v=20261228"></script>
  <script src="planet_textures.js?v=20261228"></script>
  <script src="surface_view.js?v=20261227lab2"></script>
  <script src="hr_diagram.js?v=2026_105"></script>
  <script src="space_audio.js?v=2026_113"></script>
  <script src="hz_analysis.js?v=20261227d"></script>
  <script src="lab_modes.js?v=20261228"></script>
<script src="ui-theme.js?v=7"></script>
<script src="extra_data.js"></script>
<script src="upgrades.js?v=5"></script>

</body>
</html>
