const pad = n => String(n).padStart(2,"0");
const src = (id,i,thumb) => thumb ? `img/t/${id}-${pad(i)}.webp` : `img/w/${id}-${pad(i)}-1600.webp`;
const widthSet = paths => paths.map(p=>`${p} ${IMAGE_WIDTHS[p]}w`).join(", ");
const ss = (id,i) => widthSet([`img/w/${id}-${pad(i)}-800.webp`,src(id,i)]);
const $ = s => document.querySelector(s);
const esc = s => s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const label = (s,i) => `楊敏寬《${s.t}》${pad(i)} / ${pad(s.shape.length)}`;
const alt = (s,i) => `${s.t}｜第 ${i} 件：${s.alt[i-1]}`;
const roomHref = id => `${id}/`;
const COVER = {sakura:19, memory:8, people:5, flower:1};

/* 圖片載入失敗：保留原始畫框、顯示重試；快取錯誤時加上單次 retry 參數。 */
const failureFor = new WeakMap();
function clearImageError(img){
  const notice=failureFor.get(img); if(notice){notice.remove();failureFor.delete(img);}
  img.classList.remove("image-failed");
}
function imageFailed(img){
  if(!img.getAttribute("src") && !img.srcset) return;
  img.classList.remove("loading");
  if(failureFor.has(img)) return;
  img.classList.add("image-failed");
  const notice=document.createElement("button"); notice.type="button";
  notice.className="image-retry"; notice.textContent="圖片未載入 · 重試";
  notice.setAttribute("aria-label",`重新載入：${img.alt || "圖片"}`);
  // Retry controls are standalone siblings, not nested interactive controls.
  const link=img.closest("a,button"); const anchor=link || img;
  anchor.after(notice);
  failureFor.set(img,notice);
  notice.addEventListener("click",e=>{
    e.stopPropagation();e.preventDefault(); clearImageError(img);
    const fresh=path=>{const u=new URL(path,document.baseURI);u.searchParams.set("retry",Date.now());return u.href;};
    if(img.srcset) img.srcset=img.srcset.split(",").map(x=>{const [url,size]=x.trim().split(/\s+/);return `${fresh(url)} ${size||""}`.trim();}).join(", ");
    img.src=fresh(img.getAttribute("src"));
  });
}
document.addEventListener("error", e=>{if(e.target instanceof HTMLImageElement) imageFailed(e.target);},true);
document.addEventListener("load", e=>{if(e.target instanceof HTMLImageElement){e.target.classList.remove("loading");clearImageError(e.target);}},true);
// A static image may have completed before the script loaded.
for(const img of document.images) if(img.complete && !img.naturalWidth && img.getAttribute("src")) imageFailed(img);

/* 作品系列 */
$("#covers").innerHTML = SERIES.map(s=>`<li><a href="${roomHref(s.id)}">
  <div class="frame"><img src="${src(s.id,COVER[s.id])}" srcset="${ss(s.id,COVER[s.id])}" sizes="(max-width:820px) 50vw, 25vw" alt="${esc(alt(s,COVER[s.id]))}" loading="lazy" decoding="async"></div>
  <h3>${s.t}</h3><p class="en">${s.en}</p><p class="n">${s.shape.length} 件．${esc(s.meta)}</p></a></li>`).join("");

/* 主視覺輪播 */
const SLIDES = [
  {img:"img/w/h-home-01", alt:"臺中國家歌劇院外牆，深藍天空下的曲面牆體", cap:"臺中國家歌劇院"},
  {img:"img/w/h-sakura-09", alt:"櫻花落滿步道，兩人撐傘走遠", cap:"《落花寂寂》", where:"靜岡，2018", link:"sakura"},
  {img:"img/w/h-memory-03", alt:"雪山與湖面，畫面被數位錯位成粉紅與深紅色塊", cap:"《記憶破碎》", link:"memory"},
  {img:"img/w/h-memory-02", alt:"草原上的小木屋，天空出現粉紅色的數位殘影", cap:"《記憶破碎》", link:"memory"}
];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const heroSet = s => widthSet([`${s.img}-1200.webp`,`${s.img}-2200.webp`]);
$("#slides").innerHTML = SLIDES.map((s,k)=>`<figure class="${k?"":"on"}"><img ${k?"":`src="${s.img}-1200.webp" srcset="${heroSet(s)}" fetchpriority="high"`} sizes="100vw" alt="${s.alt}" decoding="async"></figure>`).join("");
/* 只在需要時載入下一張主視覺 */
function loadSlide(k){ const im=$("#slides").children[k%SLIDES.length].querySelector("img"); if(!im.srcset){ im.srcset=heroSet(SLIDES[k%SLIDES.length]); im.src=`${SLIDES[k%SLIDES.length].img}-1200.webp`; } }
$("#dots").innerHTML = SLIDES.map((s,k)=>`<button type="button" data-k="${k}" aria-label="第 ${k+1} 張：${s.cap}" aria-current="${!k}"></button>`).join("") + (reduce?"":`<button type="button" class="pause" id="pause">暫停</button>`);
let cur = 0, auto = null;
function show(k){
  cur = (k+SLIDES.length)%SLIDES.length;
  loadSlide(cur); setTimeout(()=>loadSlide(cur+1), 1500);
  [...$("#slides").children].forEach((f,i)=>f.classList.toggle("on", i===cur));
  [...$("#dots").querySelectorAll("[data-k]")].forEach((b,i)=>b.setAttribute("aria-current", i===cur));
  const s = SLIDES[cur];
  $("#cap").innerHTML = `${s.cap}${s.where?`<span class="where">${s.where}</span>`:""}${s.link?`<a href="${roomHref(s.link)}">進入展廳</a>`:""}`;
}
let paused = false;
function play(){ clearInterval(auto); auto = setInterval(()=>show(cur+1), 6500); paused=false; const p=$("#pause"); if(p) p.textContent="暫停"; }
function stop(){ clearInterval(auto); auto=null; paused=true; const p=$("#pause"); if(p) p.textContent="播放"; }
$("#dots").addEventListener("click", e=>{
  const b = e.target.closest("button"); if(!b) return;
  if(b.id==="pause"){ auto ? stop() : play(); return; }
  show(+b.dataset.k); if(auto){ stop(); play(); }
});
show(0);

/* 展廳頁 */
let current = null, mode = "hang";
try{ mode = localStorage.getItem("hang-mode") || "hang"; }catch(e){}
const SIZES = {trio:"(max-width:480px) 100vw, (max-width:820px) 50vw, 30vw", pair:"(max-width:480px) 100vw, 45vw", solo:"(max-width:820px) 100vw, 70vw"};
function fig(s,i,cls){
  const [w,h] = s.shape[i-1]==="L" ? [1800,1200] : [1200,1800];
  return `<figure class="work ${s.shape[i-1]==="L"?"":"p"} ${cls||""}"><button type="button" data-i="${i}" aria-label="放大檢視：${esc(alt(s,i))}">
    <img src="${src(s.id,i)}" srcset="${ss(s.id,i)}" sizes="${SIZES[s.hang==="trio"?"trio":(cls||"pair")]}" width="${w}" height="${h}" alt="${esc(alt(s,i))}" loading="lazy" decoding="async"></button>
    <figcaption>${label(s,i)}</figcaption></figure>`;
}
function hangHTML(s){
  const out=[]; const n=s.shape.length;
  if(s.hang==="trio"){
    for(let i=1;i<=n;i+=3){ out.push(`<div class="trio">${[i,i+1,i+2].filter(k=>k<=n).map(k=>fig(s,k)).join("")}</div>`); }
  } else {
    let i=1;
    while(i<=n){
      if(s.shape[i-1]==="P" && i<n && s.shape[i]==="P"){ out.push(`<div class="pair">${fig(s,i)}${fig(s,i+1)}</div>`); i+=2; }
      else { out.push(fig(s,i,"solo")); i++; }
    }
  }
  return `<div class="hang hang-${s.hang}">${out.join("")}</div>`;
}
function gridHTML(s){
  return `<div class="grid">${[...s.shape].map((o,k)=>`<button type="button" class="${o==="P"?"p":""}" data-i="${k+1}" aria-label="放大檢視：${esc(alt(s,k+1))}"><img src="${src(s.id,k+1,true)}" alt="${esc(alt(s,k+1))}" loading="lazy"></button>`).join("")}</div>`;
}
/* 單張輪播 */
let svi = 1, svTimer = null;
function slideHTML(s){
  return `<div class="sv">
    <div class="sv-stage" id="sv-stage">
      <button type="button" class="sv-open" id="sv-open" aria-label="放大檢視目前這張"><img id="sv-img" alt=""></button>
      <button type="button" class="sv-nav prev" data-sv="-1" aria-label="上一張"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="sv-nav next" data-sv="1" aria-label="下一張"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="sv-foot">
      <div class="sv-bar"><span class="sv-count" id="sv-count" aria-live="polite"></span><button type="button" id="sv-play">自動播放</button></div>
      <div class="sv-strip" id="sv-strip">${[...s.shape].map((_,k)=>`<button type="button" data-k="${k+1}" aria-label="${esc(alt(s,k+1))}"><img src="${src(s.id,k+1,true)}" alt="" loading="lazy"></button>`).join("")}</div>
    </div>
  </div>`;
}
function svShow(k){
  const s=current, n=s.shape.length; svi=(k-1+n)%n+1;
  const img=$("#sv-img"); if(!img) return;
  img.classList.add("loading"); clearImageError(img);
  img.sizes="100vw"; img.srcset=ss(s.id,svi); img.src=src(s.id,svi); img.alt=alt(s,svi); $("#sv-open").setAttribute("aria-label",`放大檢視：${alt(s,svi)}`); $("#sv-stage").dataset.o = s.shape[svi-1];
  $("#sv-count").textContent=`${pad(svi)} / ${pad(n)}`;
  const strip=$("#sv-strip");
  strip.querySelectorAll("[data-k]").forEach(b=>b.setAttribute("aria-current", +b.dataset.k===svi));
  const th=strip.querySelector(`[data-k="${svi}"]`);
  strip.scrollTo({left: th.offsetLeft - strip.clientWidth/2 + th.offsetWidth/2, behavior: reduce?"auto":"smooth"});
  const pre=new Image(); pre.sizes="100vw"; pre.srcset=ss(s.id,svi%n+1);
}
function svBump(){ if(svTimer && !svHold) svPlay(); }
function svStop(){ clearInterval(svTimer); svTimer=null; svHold=false; const b=$("#sv-play"); if(b) b.textContent="自動播放"; }
function svPlay(){ svStop(); svTimer=setInterval(()=>svShow(svi+1),5000); $("#sv-play").textContent="停止播放"; }
function worksHTML(s){ return mode==="grid" ? gridHTML(s) : mode==="slide" ? slideHTML(s) : hangHTML(s); }
function fillWorks(){ svStop(); $("#v-room").classList.toggle("is-slide", mode==="slide"); $("#works").innerHTML = worksHTML(current); if(mode==="slide") svShow(1); }

function renderRoom(s){
  current = s;
  const idx = SERIES.indexOf(s), nx = SERIES[(idx+1)%SERIES.length];
  const v = $("#v-room");
  v.className = `view on room room-${s.id}`;
  v.innerHTML = `<div class="room-in">
    <aside class="wall-text">
      <h1>${s.t}</h1><p class="en">${s.en}</p>${s.sub?`<p class="sub">又名〈${s.sub}〉</p>`:""}
      <div class="stmt" id="stmt">${s.stmt.map(p=>`<p>${esc(p)}</p>`).join("")}</div>
      <button type="button" class="more-btn" id="more-btn" aria-expanded="false" aria-controls="stmt">閱讀全文</button>
      <p class="meta">${s.shape.length} 件．${esc(s.meta)}</p>
    </aside>
    <div class="room-bar">
      <p class="bar-title" aria-hidden="true">${s.t}<span>${s.en}</span></p>
      <div class="toggle" role="group" aria-label="檢視方式">
        <button type="button" data-mode="slide" aria-pressed="${mode==="slide"}">單張輪播</button>
        <button type="button" data-mode="hang" aria-pressed="${mode==="hang"}">全部</button>
        <button type="button" data-mode="grid" aria-pressed="${mode==="grid"}">索引</button>
      </div>
    </div>
    <div id="works"></div>
    <nav class="next-room" aria-label="下一間展廳"><a href="./"><small>返回</small>展廳索引</a><a href="${roomHref(nx.id)}"><small>下一間</small>${nx.t}</a></nav>
  </div>`;
  fillWorks();
}
$("#v-room").addEventListener("click", e=>{
  const m = e.target.closest("[data-mode]");
  if(m){ mode = m.dataset.mode; try{localStorage.setItem("hang-mode",mode);}catch(err){}
    fillWorks();
    document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed", b===m)); return; }
  if(e.target.closest("#more-btn")){ const open=$("#stmt").classList.toggle("open"); const b=$("#more-btn"); b.setAttribute("aria-expanded",open); b.textContent=open?"收合":"閱讀全文"; return; }
  const sv = e.target.closest("[data-sv]"); if(sv){ svShow(svi + +sv.dataset.sv); svBump(); return; }
  const k = e.target.closest("[data-k]"); if(k){ svShow(+k.dataset.k); svBump(); return; }
  if(e.target.closest("#sv-play")){ svTimer ? svStop() : svPlay(); return; }
  if(e.target.closest("#sv-open")){ svStop(); openLB(svi, $("#sv-open")); return; }
  const b = e.target.closest("[data-i]");
  if(b) openLB(+b.dataset.i, b);
});
let svHold=false;
const svHoldOn=e=>{ if(e.target.closest && e.target.closest(".sv") && svTimer){ svHold=true; clearInterval(svTimer); } };
const svHoldOff=e=>{ if(svHold && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".sv"))){ svHold=false; svPlay(); } };
$("#v-room").addEventListener("mouseover", svHoldOn); $("#v-room").addEventListener("focusin", svHoldOn);
$("#v-room").addEventListener("mouseout", svHoldOff); $("#v-room").addEventListener("focusout", svHoldOff);
let svx=null;
$("#v-room").addEventListener("touchstart", e=>{ svx = e.target.closest("#sv-stage") && e.touches.length===1 ? e.touches[0].clientX : null; },{passive:true});
$("#v-room").addEventListener("touchend", e=>{ if(svx===null) return; const dx=e.changedTouches[0].clientX-svx; svx=null; if(Math.abs(dx)>50){ svShow(svi+(dx<0?1:-1)); svBump(); } });

/* 燈箱 */
let lbi = 1, opener = null;
function showLB(){ const s=current; $("#lb-img").sizes="100vw"; $("#lb-img").srcset = ss(s.id,lbi); $("#lb-img").src = src(s.id,lbi); $("#lb-img").alt = alt(s,lbi); clearImageError($("#lb-img"));
  $("#lb-cap").textContent = label(s,lbi); }
function openLB(i,el){ lbi=i; opener=el; showLB(); $("#lb").hidden=false; document.body.style.overflow="hidden"; $("#lb-close").focus(); }
function closeLB(){ $("#lb").hidden=true; document.body.style.overflow=""; opener && opener.focus(); }
function move(d){ const n=current.shape.length; lbi = (lbi-1+d+n)%n+1; showLB(); }
$("#lb-close").onclick = closeLB; $("#lb-prev").onclick=()=>move(-1); $("#lb-next").onclick=()=>move(1);
$("#lb").addEventListener("click", e=>{ if(e.target.classList.contains("lb-stage")) closeLB(); });
addEventListener("keydown", e=>{
  if(!$("#lb").hidden && e.key==="Tab"){
    const f=[...$("#lb").querySelectorAll("button")]; const i=f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey?-1:1) + f.length) % f.length].focus(); return;
  }
  if($("#lb").hidden){
    if(current && mode==="slide" && $("#v-room").classList.contains("on") && !e.target.closest("input,textarea")){
      if(e.key==="ArrowRight"){ svShow(svi+1); svBump(); }
      if(e.key==="ArrowLeft"){ svShow(svi-1); svBump(); }
    }
    return;
  }
  if(e.key==="Escape") closeLB(); if(e.key==="ArrowRight") move(1); if(e.key==="ArrowLeft") move(-1); });
let tx=null; $("#lb").addEventListener("touchstart",e=>{ tx = e.touches.length===1 ? e.touches[0].clientX : null; },{passive:true});
$("#lb").addEventListener("touchend",e=>{ if(tx===null || e.touches.length) { tx=null; return; } const dx=e.changedTouches[0].clientX-tx; if(Math.abs(dx)>50) move(dx<0?1:-1); tx=null; });

/* 聯絡 */
$("#copy").onclick = ()=>{
  const t="nefer.yang@gmail.com";
  const done=()=>$("#hint").textContent="已複製信箱";
  const fallback=()=>{ const r=document.createRange(); r.selectNodeContents($("#mail")); const s=getSelection(); s.removeAllRanges(); s.addRange(r); $("#hint").textContent="已選取信箱，請按 Ctrl+C（或長按）複製"; };
  try{ navigator.clipboard.writeText(t).then(done,fallback); }catch(e){ fallback(); }
};
$("#yr").textContent = new Date().getFullYear();
$("#foot-social").innerHTML = $(".top .social").innerHTML;

/* 作品保護：停用右鍵與拖曳只是嚇阻，不能防止公開影像被下載。保留既有圖檔與視覺。 */
const isImg = e => e.target instanceof HTMLImageElement;
addEventListener("contextmenu", e=>{ if(isImg(e)) e.preventDefault(); });
addEventListener("dragstart", e=>{ if(isImg(e)) e.preventDefault(); });

/* 路由：實體系列網址可獨立索引；保留舊的 #series 連結與 SPA 返回行為。 */
const STATIC = ["home","about","contact"];
const base=new URL(document.baseURI), valid = id => STATIC.includes(id)||SERIES.some(s=>s.id===id);
function key(url=new URL(location.href)){
  const h=url.hash.slice(1); if(valid(h)) return h;
  const path=url.pathname.startsWith(base.pathname)?url.pathname.slice(base.pathname.length):"";
  const id=path.replace(/(?:index\.html)?\/$|index\.html$/g,"").replace(/\/$/,"");
  return valid(id)?id:"home";
}
const scrollMemo={}; let lastKey=null, lastURL=null;
function route(linkNav=false){
  if(lastURL===location.href && !linkNav) return;
  const h=key();
  if(lastKey!==null) scrollMemo[lastKey]=scrollY;
  const back=!linkNav && h in scrollMemo; lastKey=h;lastURL=location.href;
  if(!$("#lb").hidden) closeLB();
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("on"));
  const s=SERIES.find(x=>x.id===h);
  if(s){ renderRoom(s); document.title=`${s.t}｜楊敏寬 攝影`; }
  else { document.getElementById("v-"+h).classList.add("on"); document.title=h==="home"?"楊敏寬 攝影｜Ming-Kuan Yang Photography":`${h==="about"?"關於":"聯絡"}｜楊敏寬 攝影`; }
  const canonical=new URL(s?roomHref(s.id):"./",base).href;
  $("link[rel=canonical]").href=canonical;
  const shareTitle=document.title;
  $("meta[property='og:title']").content=shareTitle;
  $("meta[property='og:url']").content=canonical;
  $("meta[property='og:image']").content=new URL(s?src(s.id,COVER[s.id]):"img/h/home-01.jpg",base).href;
  $("meta[property='og:description']").content=s?`${s.t}（${s.en}），${s.meta}，共 ${s.shape.length} 件作品。`:HOME_DESCRIPTION;
  $("meta[name=description]").content=s?`${s.t}（${s.en}），${s.meta}，共 ${s.shape.length} 件作品。`:HOME_DESCRIPTION;
  clearInterval(auto);auto=null;svStop();
  if(h==="home"&&!reduce&&!paused) auto=setInterval(()=>show(cur+1),6500);
  document.querySelectorAll(".nav a").forEach(a=>{if(key(new URL(a.href))===h) a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  scrollTo(0,back?scrollMemo[h]:0);
  updateNavHint();
}
const HOME_DESCRIPTION="台灣攝影創作者楊敏寬（Ming-Kuan Yang）的作品網站，收錄四個系列共 77 件作品。";
function updateNavHint(){const nav=$(".nav"),hint=$(".nav-hint"); if(hint) hint.hidden=nav.scrollWidth<=nav.clientWidth+1;}
addEventListener("resize",updateNavHint); document.fonts?.ready.then(updateNavHint);
document.addEventListener("click",e=>{
  const a=e.target.closest("a[href]"); if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute("download")) return;
  const u=new URL(a.href); if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname)) return;
  const p=u.pathname.slice(base.pathname.length).replace(/\/$/,"");
  if(!(p===""||p==="index.html"||SERIES.some(s=>s.id===p)) || (u.hash&&!valid(u.hash.slice(1)))) return;
  e.preventDefault(); if(u.href===location.href) return; history.pushState(null,"",u.href);route(true);
});
history.scrollRestoration="manual";
addEventListener("popstate",()=>route()); addEventListener("hashchange",()=>route()); route();
