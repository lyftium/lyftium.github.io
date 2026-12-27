// Toronto air show. See FLIGHT.md for recording credit and the offline evaluation pipeline.
(async () => {
  "use strict";
  const $ = id => document.getElementById(id);
  const player = $("flight"), video = $("formation"), canvas = $("tracking-preview");
  const ctx = canvas.getContext("2d"), timeline = $("timeline"), play = $("play");
  const buttons = player.querySelectorAll("[data-layer]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const words = (en, fr) => document.documentElement.lang === "fr" ? fr : en;
  const pad = num => String(num).padStart(2, "0");
  const setLanguage = () => {
    $("flight-link").href = "case-tracking.html" + words("", "?lang=fr") + "#flight-study";
    video.setAttribute("aria-label", words("Four aircraft at the Toronto air show", "Quatre avions au meeting de Toronto"));
    timeline.setAttribute("aria-label", words("Video position", "Position de lecture"));
    player.querySelector(".layers").setAttribute("aria-label", words("Video layers", "Affichage"));
  };
  setLanguage();
  document.addEventListener("preview-language", setLanguage);

  // The unannotated recording keeps native controls if data or canvas is unavailable.
  let data;
  try {
    const response = await fetch("assets/formation.json");
    if (!response.ok || !ctx) return;
    data = await response.json();
    if (!data.frames?.length || !data.fps || data.width !== canvas.width || data.height !== canvas.height) return;
  } catch {
    return;
  }
  const {frames, fps, width, height} = data, last = frames.length - 1;
  let mode = "t", frame = -1, task, inView = true, wanted = !motion.matches;
  const inks = ["#57fff1","#ffba76","#66edff","#dda7ff"];
  const overlay = player.querySelector(".flight-overlay");
  const background = ctx.createRadialGradient(width/2,height/2,130,width/2,height/2,680);
  background.addColorStop(0,"#01112400");
  background.addColorStop(1,"#00091a9e");

  function grid() {
    ctx.fillStyle=background;
    ctx.fillRect(0,0,width,height);
    ctx.strokeStyle="#c1f4ff12";
    ctx.lineWidth=1;
    ctx.beginPath();
    for (let x=36;x<width;x+=72) {ctx.moveTo(x,0);ctx.lineTo(x,height);}
    for (let y=36;y<height;y+=72) {ctx.moveTo(0,y);ctx.lineTo(width,y);}
    ctx.stroke();
    ctx.fillStyle="#bceeff99";
    for(let i=-8;i<=8;i++) ctx.fillRect(width/2+i*26,25,2,i%4===0?15:6);
    for(let i=-6;i<=6;i++) {
      const len=i%3===0?15:7;
      ctx.fillRect(24,height/2+i*31,len,2);
      ctx.fillRect(width-24-len,height/2+i*31,len,2);
    }
  }

  function trace(id, ink) {
    ctx.beginPath();
    for (let j=Math.max(0,frame-44);j<=frame;j++) {
      const p=frames[j].t.find(box=>box[0]===id);
      if (p) ctx.lineTo((p[1]+p[3])/2,(p[2]+p[4])/2);
    }
    ctx.strokeStyle=ink;
    ctx.lineWidth=3;
    ctx.globalAlpha=.68;
    ctx.stroke();
    ctx.globalAlpha=1;
  }

  function corners(x,y,right,bottom,ink) {
    ctx.lineWidth=2;
    ctx.strokeStyle=ink+"55";
    ctx.strokeRect(x,y,right-x,bottom-y);
    ctx.beginPath();
    for(const a of [x,right]) for(const b of [y,bottom]) {
      ctx.moveTo(a+(a===x?22:-22),b);
      ctx.lineTo(a,b);
      ctx.lineTo(a,b+(b===y?22:-22));
    }
    ctx.strokeStyle=ink;
    ctx.lineWidth=4;
    ctx.stroke();
  }

  function label(x,y,right,bottom,text,ink,cx,cy) {
    // Place labels outside the formation, away from the aircraft silhouettes.
    const left=(x+right)/2 < cx, up=(y+bottom)/2 < cy;
    const side=left?-1:1, rise=up?-1:1;
    const a=left?x:right, b=up?y:bottom;
    const font=player.clientWidth<500 ? 36 : 27;
    ctx.font="bold "+font+"px ui-monospace,monospace";
    const w=Math.ceil(ctx.measureText(text).width)+22, h=font+11;
    const lx=Math.max(6,Math.min(width-w-6,a+side*44-(left?w:0)));
    const ly=Math.max(8,Math.min(height-h-8,b+rise*33-h/2));
    ctx.strokeStyle=ink;
    ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+side*24,ly+h/2);ctx.lineTo(lx+(left?w:0),ly+h/2);ctx.stroke();
    ctx.fillStyle="#04111eee";ctx.fillRect(lx,ly,w,h);
    ctx.fillStyle=ink;ctx.fillRect(lx,ly,4,h);
    ctx.textBaseline="middle";
    ctx.fillText(text,lx+13,ly+h/2+1);
  }

  function render(seconds, force=false) {
    const n=Math.min(last,Math.max(0,Math.floor(seconds*fps+.005)));
    if(n===frame && !force) return;
    frame=n;
    const rows=frames[n][mode] || [];
    timeline.value=String(n);
    timeline.style.setProperty("--progress",100*n/last+"%");
    timeline.setAttribute("aria-valuetext",words("Frame ","Image ")+(n+1)+" / "+frames.length);
    $("frame-number").textContent="0:"+pad(Math.floor(n/fps))+" / 0:"+pad(Math.round(frames.length/fps));
    $("fcounter").textContent=String(n+1).padStart(3,"0")+" / "+frames.length;
    $("flight-status").textContent=mode==="video"?"TORONTO / 2023":pad(rows.length)+
      (mode==="t"?words(" tracks"," pistes"):words(" detections"," détections"));
    ctx.clearRect(0,0,width,height);
    if(mode==="video") return;
    if(mode==="t") grid();
    const boxes=rows.map(row => mode==="t" ? row : [row[4], ...row.slice(0,4)]);
    const cx=boxes.reduce((sum,b)=>sum+(b[1]+b[3])/2,0)/boxes.length;
    const cy=boxes.reduce((sum,b)=>sum+(b[2]+b[4])/2,0)/boxes.length;
    for(const [id,x,y,r,b] of boxes) {
      const ink=mode==="t"?inks[(id-1)%inks.length]:"#ffdb73";
      if(mode==="t") {
        trace(id,ink);
        corners(x,y,r,b,ink);
      } else {
        ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(x,y,r-x,b-y);
      }
      label(x,y,r,b,mode==="t"?"ID "+pad(id):id+"%",ink,cx,cy);
    }
  }

  function controls() {
    const paused=video.paused;
    play.querySelector("path").setAttribute("d",paused?"M5 2.5 17 10 5 17.5Z":"M4 3h4v14H4zM12 3h4v14h-4z");
    play.setAttribute("aria-label",paused?words("Play","Lecture"):"Pause");
    const expanded=document.fullscreenElement===player || player.classList.contains("expanded");
    $("enlarge").setAttribute("aria-label",expanded?words("Exit full screen","Quitter le plein écran"):words("Full screen","Plein écran"));
  }
  function stopFrames() {
    if(task === undefined) return;
    if(video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(task);
    else cancelAnimationFrame(task);
  }
  function schedule() {
    if(video.paused) return;
    if(video.requestVideoFrameCallback) {
      task=video.requestVideoFrameCallback((_,meta)=>{render(meta.mediaTime);schedule();});
    } else task=requestAnimationFrame(()=>{render(video.currentTime);schedule();});
  }
  async function sync() {
    if(!wanted || !inView || document.hidden) return video.pause();
    try { await video.play(); } catch { controls(); }
  }
  function toggle() {wanted=video.paused;sync();}
  // Simple static servers can play sequentially but reject time seeks, including loop resets.
  // Cache only this short local recording in memory if the browser exposes no seekable range.
  async function ensureSeekable() {
    if (video.seekable.length && video.seekable.end(0) > 0) return;
    const source=video.currentSrc;
    if (!source || !source.startsWith(location.origin+"/")) return;
    try {
      const result=await fetch(source);
      if (!result.ok) return;
      const blob=await result.blob();
      if (source!==video.currentSrc || (video.seekable.length && video.seekable.end(0)>0)) return;
      const at=video.currentTime;
      video.addEventListener("loadedmetadata",()=>{
        video.currentTime=at;
        sync();
      },{once:true});
      video.src=URL.createObjectURL(blob);
    } catch {
      // The original resource remains playable if this optional request is unavailable.
    }
  }
  if (video.readyState>=3) ensureSeekable();
  else video.addEventListener("canplay",ensureSeekable,{once:true});
  video.muted=true;
  video.controls=false;
  timeline.max=String(last);
  player.dataset.layer=mode;
  player.querySelector(".layers").hidden=false;
  $("replay-controls").hidden=false;
  overlay.hidden=false;
  video.addEventListener("play",()=>{controls();stopFrames();schedule();});
  video.addEventListener("pause",()=>{controls();stopFrames();});
  video.addEventListener("seeked",()=>render(video.currentTime,true));
  video.addEventListener("timeupdate",()=>{if(video.paused && !video.seeking) render(video.currentTime);});
  video.addEventListener("loadeddata",()=>render(video.currentTime,true));
  play.addEventListener("click",toggle);
  video.addEventListener("click",toggle);
  timeline.addEventListener("input",()=>{
    const target = Number(timeline.value)/fps;
    wanted=false;video.pause();video.currentTime=target;render(target,true);
  });
  buttons.forEach(btn=>btn.addEventListener("click",()=>{
    mode=btn.dataset.layer;
    player.dataset.layer=mode;
    buttons.forEach(other=>other.setAttribute("aria-pressed",String(other===btn)));
    overlay.hidden=mode==="video";
    render(video.currentTime,true);
  }));
  $("enlarge").addEventListener("click",async()=>{
    if(document.fullscreenElement===player) return document.exitFullscreen();
    if(!player.classList.contains("expanded") && player.requestFullscreen) {
      try {await player.requestFullscreen();return;} catch { /* use the inline fallback */ }
    }
    player.classList.toggle("expanded");
    controls();
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && player.classList.contains("expanded")){
      player.classList.remove("expanded");controls();$("enlarge").focus();
    }
  });
  document.addEventListener("fullscreenchange",controls);
  document.addEventListener("preview-language",()=>{controls();render(video.currentTime,true);});
  document.addEventListener("visibilitychange",sync);
  motion.addEventListener("change",()=>{wanted=!motion.matches;sync();});
  if("IntersectionObserver" in window) new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;sync();
  }).observe(player);
  new ResizeObserver(()=>render(video.currentTime,true)).observe(player);
  controls();
  render(video.currentTime,true);
  sync();
})();
