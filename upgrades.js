(() => {
const $=id=>document.getElementById(id), n=v=>parseFloat(String(v??"").replace(/,/g,"")), f=(v,d=2)=>!Number.isFinite(v)?"—":v&&Math.abs(v)<0.1?+v.toPrecision(3):+v.toFixed(d),BOX='<div style="border:1.5px solid #64748b;border-radius:12px;padding:8px 10px;margin-top:10px;background:#1b202a">',head=t=>`<p style="font-size:14px;margin-bottom:6px"><b>${t}</b></p>`;
const esc=s=>String(s??"—").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const R=p=>n(p.realRadiusEarth)||parsePlanetEarthRadius(p);
// ประเภทดาวเคราะห์ (เกณฑ์รัศมีและอุณหภูมิอย่างง่าย)
const TYPES={rocky:["ดาวเคราะห์หิน (Terrestrial)",r=>r<1.6],hotRock:["ดาวเคราะห์หินร้อน (Hot rocky)",(r,t)=>r<1.6&&t>=700],mini:["มินิเนปจูน (Sub-Neptune)",r=>r>=1.6&&r<3.5],
gasS:["ดาวเคราะห์คล้ายเนปจูน (Neptune-like)",r=>r>=3.5&&r<8],gasL:["ดาวเคราะห์แก๊สยักษ์ (Gas giant)",r=>r>=8],hotJ:["Hot Jupiter",(r,t)=>r>=8&&t>=1000],
temp:["ดาวเคราะห์เขตอบอุ่น (Temperate)",(r,t)=>t>=200&&t<=320],cold:["ดาวเคราะห์เขตเย็น (Cold)",(r,t)=>t<200]};
const is=(p,k)=>TYPES[k][1](R(p),n(p.temp));
window.hzTypes=new Set();
window.hzTypeLabels=()=>[...hzTypes].map(k=>TYPES[k][0]);
window.hzTypeMatch=s=>!hzTypes.size||(s.planets||[]).some(p=>[...hzTypes].some(k=>is(p,k)));
const render=window.renderAdvancedFilterModalBody;
window.renderAdvancedFilterModalBody=()=>{render();const h=[...document.querySelectorAll("span")].find(e=>/^(คำขึ้นต้น|Catalog Name)/.test(e.textContent.trim()));if(!h)return;
const sec=h.closest("div").parentElement,box=document.createElement("div");box.innerHTML='<p class="text-xs font-bold text-slate-200 mb-2">ประเภทดาวเคราะห์ในระบบ (มีอย่างน้อย 1 ดวง)</p>';
for(const k in TYPES){const b=document.createElement("button");b.type="button";b.textContent=(hzTypes.has(k)?"☑ ":"☐ ")+TYPES[k][0];b.className="mr-1.5 mb-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border "+(hzTypes.has(k)?"bg-blue-600 border-blue-400 text-white":"bg-slate-800 border-slate-700 text-slate-300");
if(hzTypes.has(k)){b.style.setProperty("background","#345a96","important");b.style.setProperty("color","#fff","important");}
b.onclick=()=>{hzTypes.has(k)?hzTypes.delete(k):hzTypes.add(k);renderAdvancedFilterModalBody();renderSystemList();};box.append(b);}sec.before(box);};
// แผงข้อมูลระบบ
function info(key){
 const s=systemsData[key],st=s.star||{},sol=key==="sol",X=(window.HZ_EXTRA||{})[String(s.name).toLowerCase().replace(/\s/g,"")]||{};
 const B=["cons","opt","kas"].map(k=>HZA.boundsFor(s,k)),L=B[0].L;
 const P=s.planets.map(p=>{const a=n(p.realDistAU)||resolvePlanetAU(s,p),o=resolvePlanetOrbitalElements(p)||{};return{p,a,e:o.e||0,w:o.omega||0,r:R(p),m:n(p.mass)}});
 const far=Math.max(B[1].max,...P.map(q=>q.a*(1+q.e))),k=140/far;
 const ring=(b,c)=>`<circle r="${(b.min+b.max)/2*k}" fill="none" stroke="${c}" stroke-width="${(b.max-b.min)*k}"/>`;
 const orbit=`<svg viewBox="-150 -150 300 300" width="100%" id="orb" style="touch-action:pan-y;display:block">${ring(B[1],"#22c55e22")}${ring(B[0],"#22c55e44")}<circle r="3" data-r="3" fill="${st.color||"#fb0"}"/>`+
 P.map(q=>`<g transform="rotate(${-q.w})"><ellipse cx="${-q.a*q.e*k}" rx="${q.a*k}" ry="${q.a*Math.sqrt(1-q.e*q.e)*k}" fill="none" stroke="#94a3b8" stroke-width=".7"/><circle cx="${q.a*(1-q.e)*k}" r="3" data-r="3" fill="${q.p.color}"/></g>`).join("")+"</svg>";
 const big=Math.max(1,...P.map(q=>q.r||1)),sz=(r,c,t)=>`<div style="text-align:center;font-size:10px;flex:none"><div style="width:${r/big*56}px;height:${r/big*56}px;min-width:2px;min-height:2px;border-radius:50%;background:${c};margin:auto"></div>${esc(t)}<br>${f(r)} R⊕</div>`;
 const row=(a,b)=>`<div style="display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #334155;padding:3px 0"><span>${a}</span><b style="text-align:right">${b}</b></div>`;
 let el=$("sys-info");if(!el){el=document.createElement("div");el.id="sys-info";document.body.append(el);}
 el.style.cssText=`position:fixed;z-index:60;top:12px;bottom:12px;left:${innerWidth>760?340:8}px;width:min(380px,calc(100vw - 16px));overflow:auto;background:#161a22;border:1px solid #475569;border-radius:14px;padding:14px;color:#e2e8f0;font-size:12px`;
 el.innerHTML=`<button id="sys-x" style="float:right;font-size:20px">×</button><h3 style="font-size:17px"><b>${esc(s.name)}</b></h3>`+BOX+
 row("ดาวแม่",esc(st.name))+row("ชนิด",esc(st.type))+row("อุณหภูมิผิว",esc(st.temp))+row("รัศมี",f(n(st.realRadiusSolar))+" R☉")+row("มวล",esc(st.mass))+row("กำลังส่องสว่าง",f(L,4)+" L☉")+
 row("อายุดาวแม่",sol?"ประมาณ 4.6 พันล้านปี":X.age!=null?X.age+" พันล้านปี":"—")+row("ระยะจากโลก",X.dist!=null?f(X.dist*3.2616)+" ปีแสง":"—")+row("องค์ประกอบ [ธาตุ]",sol?"[Fe/H] 0":X.feh!=null?"[Fe/H] "+X.feh:"—")+row("ปีที่ค้นพบ",esc(s.discoveryYear))+row("จำนวนดาวเคราะห์",P.length)+
 ["Conservative","Optimistic","Kasting"].map((t,i)=>row("HZ "+t,f(B[i].min,3)+"–"+f(B[i].max,3)+" AU")).join("")+
 `</div>${BOX}${head("ผังวงโคจร")}<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" id="zo" style="width:36px;height:36px;border:1px solid #64748b;border-radius:10px;font-size:20px">−</button><button type="button" id="zi" style="width:36px;height:36px;border:1px solid #64748b;border-radius:10px;font-size:20px">+</button></div>${orbit}</div>${BOX}${head("ขนาดเทียบกับโลก")}<div style="display:flex;gap:10px;align-items:flex-end;overflow:auto">${sol?"":sz(1,"#4aa3df","โลก")}${P.map(q=>sz(q.r,q.p.color,q.p.name)).join("")}</div></div>`+
 P.map(q=>BOX+head(esc(q.p.name))+row("ประเภท",sol&&/uranus|neptune/i.test(q.p.id)?"ดาวเคราะห์น้ำแข็งยักษ์":Object.keys(TYPES).filter(t=>!["temp","cold"].includes(t)&&is(q.p,t)).map(t=>TYPES[t][0]).join(", ")||"—")+row("ครึ่งแกนเอก",f(q.a,4)+" AU")+row("ความรี",f(q.e,3))+row("ใกล้สุด / ไกลสุด",f(q.a*(1-q.e),3)+" / "+f(q.a*(1+q.e),3)+" AU")+row("คาบ",f(n(q.p.periodDays))+" วัน")+row("รัศมี",f(q.r)+" R⊕")+row("มวล",f(q.m)+" M⊕")+row("ความหนาแน่น (คำนวณ)",f(5.51*q.m/q.r**3)+" g/cm³")+row("แรงโน้มถ่วง (คำนวณ)",f(q.m/q.r**2)+" g")+row("อุณหภูมิ",esc(q.p.temp))+row("แสงที่ได้รับ (โลก = 1)",f(L/q.a**2))+row("อยู่ในช่วง Conservative HZ (ที่ระยะ a)",q.a>=B[0].min&&q.a<=B[0].max?"ใช่":"ไม่")+"</div>").join("");
 if(window.hzTr)el.innerHTML=hzTr(el.innerHTML);
 $("sys-x").onclick=()=>el.remove();
 el.dataset.key=key;
 const svg=$("orb");let z=1,d0=0,z0=1;
 const zoom=v=>{z=Math.min(80,Math.max(1,v));const h=150/z;svg.setAttribute("viewBox",`${-h} ${-h} ${2*h} ${2*h}`);
  svg.querySelectorAll("circle[r][data-r]").forEach(c=>c.setAttribute("r",c.dataset.r/z));svg.querySelectorAll("ellipse").forEach(c=>c.setAttribute("stroke-width",.7/z));};
 const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 svg.addEventListener("touchstart",e=>{if(e.touches.length===2){d0=dist(e.touches);z0=z}},{passive:true});
 svg.addEventListener("touchmove",e=>{if(e.touches.length===2&&d0){e.preventDefault();zoom(z0*dist(e.touches)/d0)}},{passive:false});
 svg.addEventListener("wheel",e=>{e.preventDefault();zoom(z*(e.deltaY<0?1.2:1/1.2))},{passive:false});
 $("zi").onclick=()=>zoom(z*1.6);$("zo").onclick=()=>zoom(z/1.6);
}
const pick=window.selectSystem;
window.selectSystem=(...a)=>{pick(...a);const el=$("sys-info");if(el&&el.dataset.key!==a[0]&&systemsData[a[0]]){info(a[0]);el.scrollTop=0;}};
window.hzInfoBtn=key=>{const b=document.createElement("button");b.type="button";b.textContent="!";b.title="ข้อมูลระบบ";b.style.cssText="flex:none;width:28px;height:28px;margin-left:8px;border-radius:8px;border:1px solid #60a5fa;background:#2563eb;color:#fff;font-weight:700";b.style.setProperty("background","rgba(31,111,235,.3)","important");b.style.setProperty("border-color","rgba(56,139,253,.7)","important");b.style.setProperty("color","#fff","important");b.onclick=e=>{e.stopPropagation();const el=$("sys-info");if(el&&el.dataset.key===key)el.remove();else info(key);};return b;};
// แถบเครื่องมือ: ปิด | วิเคราะห์ HZ | ตั้งค่า
addEventListener("load",()=>setTimeout(()=>{const gear=$("btn-settings-toggle"),a=$("btn-hz-analysis"),bar=$("tb-header");if(!a||!bar)return;
const x=document.createElement("button"),o=document.createElement("button");x.type=o.type="button";x.textContent="✕";x.title="ปิดแถบเครื่องมือ";o.textContent="☰";o.title="เปิดแถบเครื่องมือ";
const css="width:60px!important;height:60px!important;min-width:60px!important;flex:none;border-radius:14px!important;padding:4px;font-size:12px;line-height:1.25;white-space:normal;display:flex;align-items:center;justify-content:center;";
o.style.cssText="position:fixed;top:12px;right:12px;z-index:50;background:#1e293b;color:#fff;border:1px solid #475569;"+css+"display:none";
x.onclick=()=>{bar.style.setProperty("display","none","important");o.style.display="flex";document.body.classList.add("hz-tb-closed")};o.onclick=()=>{bar.style.display="";o.style.display="none";document.body.classList.remove("hz-tb-closed");dispatchEvent(new Event("resize"))};document.body.append(o);
const place=()=>{gear.before(x,a);x.style.cssText=css+"background:#1e293b;border:1px solid #475569;color:#fff";a.style.cssText+=css;gear.style.cssText+=css;gear.parentElement.style.flexWrap="nowrap";gear.parentElement.style.gap="8px";};
place();x.style.setProperty("font-size","30px","important");o.style.setProperty("font-size","40px","important");
const gi=gear.querySelector("i,svg");if(gi){gi.style.setProperty("font-size","28px","important");}matchMedia("(pointer: coarse) and (min-width: 700px) and (max-width: 1400px) and (min-height: 501px)").addEventListener("change",()=>setTimeout(()=>{place();x.style.setProperty("font-size","30px","important")}));},500));
function snap(){
 const is3D=!$("canvas-container-3d").classList.contains("hidden");
 if(is3D)renderer3D.render(scene3D,camera3D);
 const src=is3D?renderer3D.domElement:canvas2D,c=document.createElement("canvas");c.width=src.width;c.height=src.height;
 const g=c.getContext("2d");g.fillStyle="#02040a";g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0);
 const url=c.toDataURL("image/png"),bin=atob(url.split(",")[1]),file=new File([Uint8Array.from(bin,ch=>ch.charCodeAt(0))],"hz-"+Date.now()+".png",{type:"image/png"});
 const save=()=>{const a=document.createElement("a");a.href=url;a.download=file.name;a.click();};
 // รอให้เห็นแฟลชก่อน แล้วจึงเปิดหน้าบันทึก/แชร์
 setTimeout(()=>{
  if(navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file]}).catch(e=>{if(e.name!=="AbortError")save();});
  else save();
 },700);
}
let shutterCtx;
function shutterSound(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 shutterCtx=shutterCtx||new AC();shutterCtx.resume();
 const rate=shutterCtx.sampleRate,buf=shutterCtx.createBuffer(1,rate*0.16,rate),d=buf.getChannelData(0);
 for(let i=0;i<d.length;i++){const t=i/rate,k=t<0.09?t:t-0.09;d[i]=(Math.random()*2-1)*Math.exp(-k*110)*0.5;} // คลิก-แชะ
 const s=shutterCtx.createBufferSource(),f=shutterCtx.createBiquadFilter();f.type="highpass";f.frequency.value=1200;
 s.buffer=buf;s.connect(f).connect(shutterCtx.destination);s.start(shutterCtx.currentTime+0.35);
}
function flash(){
 const w=document.createElement("div");w.className="cap-flash";
 w.style.cssText="position:fixed;inset:0;background:#fff;z-index:2147483647;pointer-events:none;opacity:1";
 document.body.append(w);
 w.animate([{opacity:1},{opacity:1,offset:0.15},{opacity:0}],{duration:1000,easing:"ease-out",fill:"forwards"});
 setTimeout(()=>w.remove(),1000);
}
const cam=document.createElement("button");cam.type="button";cam.id="btn-shot";cam.title="ถ่ายภาพ";
cam.innerHTML='<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
cam.style.cssText="position:fixed;right:20px;bottom:28px;z-index:40;width:60px;height:60px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:#1e293b;border:1px solid #64748b;color:#fff";
const capCss=document.createElement("style");
capCss.textContent="body.cap-anim>*:not(.cap-flash){transition:opacity .35s ease!important}body.cap-hide>*:not(#canvas-container-2d):not(#canvas-container-3d):not(.cap-flash){opacity:0!important;pointer-events:none!important}";
document.head.append(capCss);
let capturing=false;
cam.onclick=()=>{
 if(capturing)return;capturing=true;
 shutterSound(); // ต้องเรียกตอนแตะ iPad จึงยอมให้เล่นเสียง
 document.body.classList.add("cap-anim","cap-hide"); // ยูไอค่อยๆ จางหาย
 setTimeout(()=>{try{snap();}finally{flash();}},350);
 setTimeout(()=>document.body.classList.remove("cap-hide"),1400); // ค่อยๆ กลับมา
 setTimeout(()=>{document.body.classList.remove("cap-anim");capturing=false;},1800);
};document.body.append(cam);
renderSystemList();
// ซ่อนปุ่มทัวร์และปุ่มถ่ายภาพเมื่อมีแผงข้อมูลมาทับตำแหน่ง
setInterval(()=>{
 const btns=[cam,document.getElementById("btn-tour-float")||document.querySelector('[data-hz="tour"]')].filter(Boolean);
 const panels=[...document.querySelectorAll("#hr-diagram-sidepanel,#hza-panel,#settings-panel,#planet-drawer,#sys-info,.glass-panel,body>div[style*='z-index']")]
  .filter(e=>!e.hidden&&(!e.checkVisibility||e.checkVisibility({opacityProperty:true,visibilityProperty:true})));
 const open=btns.some(b=>{const q=b.getBoundingClientRect();return panels.some(e=>{if(e.contains(b))return false;const r=e.getBoundingClientRect();return r.width>150&&r.height>150&&r.width<innerWidth*.98&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top;});});
 btns.forEach(b=>b.style.setProperty("visibility",open?"hidden":"visible","important"));
},300);
})();
