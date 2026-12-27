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
  const inks = ["#00f0ff","#ff9c42","#2df598","#d68cff"];
  const overlay = player.querySelector(".flight-overlay");
  const modeSpan = overlay.querySelector("span:last-child");
  const background = ctx.createRadialGradient(width/2,height/2,120,width/2,height/2,690);
  background.addColorStop(0,"#01112400");
  background.addColorStop(1,"#000816b8");

  function iou(a, b) {
    const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
    const iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const inter = ix * iy;
    if (inter <= 0) return 0;
    const ua = Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
    const ub = Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
    const union = ua + ub - inter;
    return union > 0 ? inter / union : 0;
  }

  function matchScore(tBox, dets) {
    let best = 0.2, score = null;
    for (const d of dets) {
      const v = iou(tBox, d);
      if (v >= best) { best = v; score = d[4]; }
    }
    return score;
  }

  // Offline replay only. A centred 0.4 s window smooths box jitter and never
  // bridges the loop seam. All positions use the unscaled 1152 x 648 frame.
  // Aviation estimates (kt, relative ft) derive strictly from box geometry using
  // a 16.0 m oblique F/A-18E/F span reference (13.62 m wingspan / 18.31 m length).
  const REF_SPAN_M = 16.0, MPS_TO_KT = 1.943844, M_TO_FT = 3.28084;
  const F_PX_EST = (height / 2) / Math.tan(17.5 * Math.PI / 180);
  const mPerPx = box => REF_SPAN_M / Math.max(box[3] - box[1], box[4] - box[2], 1);
  const ids = frames[0].t.map(row => row[0]);
  const tracks = ids.map(id => frames.map(f => f.t.find(box => box[0] === id)));
  const speeds = tracks.map(track => track.map((box, i) => {
    const lo = Math.max(0, i-6), hi = Math.min(last, i+6);
    const a = track[lo], b = track[hi];
    if (!box || !a || !b || hi === lo) return null;
    return Math.hypot(b[1]+b[3]-a[1]-a[3], b[2]+b[4]-a[2]-a[4]) * fps / (2*(hi-lo));
  }));
  const speedsKt = tracks.map((track, ti) => track.map((box, i) => {
    const v = speeds[ti][i];
    return (!box || v == null) ? null : v * mPerPx(box) * MPS_TO_KT;
  }));
  const formRef = frames.map(f => {
    const ts = f.t || [];
    if (!ts.length) return {cy: height / 2, scale: REF_SPAN_M / 195};
    const cy = ts.reduce((s, t) => s + (t[2] + t[4]) / 2, 0) / ts.length;
    const scale = ts.reduce((s, t) => s + mPerPx(t), 0) / ts.length;
    return {cy, scale};
  });
  const relAltFt = tracks.map(track => track.map((box, i) => {
    if (!box) return null;
    const cy = (box[2] + box[4]) / 2;
    return (formRef[i].cy - cy) * formRef[i].scale * M_TO_FT;
  }));
  const estRangeM = tracks.map(track => track.map(box => {
    if (!box) return null;
    const spanPx = Math.max(box[3] - box[1], box[4] - box[2], 1);
    return F_PX_EST * REF_SPAN_M / spanPx;
  }));
  const peak = Math.max(1, ...speeds.flat().filter(Number.isFinite));
  const peakKt = Math.max(1, ...speedsKt.flat().filter(Number.isFinite));
  let selected = 0, unit = "kt", types;
  const review = document.createElement("button");
  review.className = "clip-review";
  review.type = "button";
  review.hidden = true;
  player.querySelector(".flight-foot").insertBefore(review,$("flight-link"));
  let misses = [], cursor = -1;
  function describeReview() {
    const current = misses[cursor];
    const inspecting = mode==="t" && current && current.track===selected && current.frame===frame && video.paused;
    review.textContent = inspecting ? (cursor+1)+"/"+misses.length+" →" :
      words("Errors","Erreurs")+" · "+misses.length;
    review.setAttribute("aria-label",review.textContent+words(" · Inspect next CLIP error"," · Voir l’erreur CLIP suivante"));
    panel.classList.toggle("inspect",Boolean(inspecting));
    if (inspecting) {
      panel.querySelector(".read-type span").textContent = words("CLIP · error","CLIP · erreur");
      type.textContent = words("Prop plane","À hélice");
    }
  }
  review.onclick = () => {
    wanted = false;
    video.pause();
    cursor = (cursor+1)%misses.length;
    const item = misses[cursor];
    if(mode !== "t") player.querySelector("button[data-layer=t]").click();
    selected = item.track;
    select();
    video.currentTime = item.frame/fps;
    render(video.currentTime,true);
  };
  const panel = document.createElement("div");
  panel.className = "analysis-strip";
  panel.innerHTML = `
    <div class="track-ids" role="group"></div>
    <div class="read-type"><span></span><strong></strong></div>
    <div class="read-speed"><div class="read-speed-head"><span></span><button type="button" class="unit-toggle"></button></div><strong></strong></div>
    <div class="read-alt"><span></span><strong></strong></div>
    <svg class="motion-line" viewBox="0 0 120 36" aria-hidden="true">
      <path d="M0 34H120" stroke="#365060"/>
      <polyline fill="none" stroke="currentColor" stroke-width="1.5"/>
      <line y1="0" y2="36" stroke="white"/>
      <circle r="3" fill="currentColor" stroke="#041321"/>
    </svg>`;
  const layerNote = document.createElement("div");
  layerNote.className = "layer-note";
  panel.append(layerNote);
  player.insertBefore(panel, $("replay-controls"));
  const idsGroup = panel.querySelector(".track-ids");
  const graph = panel.querySelector("svg");
  const speed = panel.querySelector(".read-speed strong");
  const unitBtn = panel.querySelector(".unit-toggle");
  const altEl = panel.querySelector(".read-alt strong");
  const type = panel.querySelector(".read-type strong");
  const sx = i => 120*i/last;
  const sy = (v, maxV) => 32-28*(v ?? 0)/maxV;
  const fmtAlt = ft => ft == null ? "—" : (ft >= 0 ? "+" : "") + Math.round(ft) + " ft";
  const fmtSpd = (i, n) => {
    const v = unit === "kt" ? speedsKt[i][n] : speeds[i][n];
    if (v == null) return "—";
    return unit === "kt" ? v.toFixed(1) + " kt" : Math.round(v) + " px/s";
  };
  unitBtn.addEventListener("click", () => {
    unit = unit === "kt" ? "px" : "kt";
    select();
    render(video.currentTime, true);
  });
  const choices = ids.map((id, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = pad(id);
    button.style.setProperty("--ink", inks[i]);
    button.onclick = () => { selected = i; select(); render(video.currentTime, true); };
    idsGroup.append(button);
    return button;
  });
  function select() {
    idsGroup.setAttribute("aria-label",words("Inspect an aircraft","Choisir un avion"));
    choices.forEach((btn, i) => {
      btn.setAttribute("aria-pressed", String(i === selected));
      btn.setAttribute("aria-label", words("Track ","Piste ")+pad(ids[i]));
    });
    panel.style.setProperty("--track", inks[selected]);
    panel.querySelector(".read-speed span").textContent = unit === "kt"
      ? words("Camera est.","Caméra est.")
      : words("Image speed","Vitesse image");
    unitBtn.textContent = unit === "kt" ? "kt" : "px/s";
    unitBtn.setAttribute("aria-label", unitBtn.textContent+" · "+(unit === "kt"
      ? words("Switch speed unit to pixels per second","Passer la vitesse en pixels par seconde")
      : words("Switch speed unit to estimated knots","Passer la vitesse en nœuds estimés")));
    panel.querySelector(".read-alt span").textContent = words("ΔY est.","Écart Y est.");
    const votes = types?.votes[ids[selected]] || [];
    const count = votes.filter(v => v === "fighter jet").length;
    const majority = count > votes.length/2;
    panel.querySelector(".read-type span").textContent = majority ?
      "CLIP · "+count+"/"+votes.length : "YOLO11n";
    type.textContent = majority ? words("Fighter jet","Chasseur") : words("Aircraft","Avion");
    const series = unit === "kt" ? speedsKt[selected] : speeds[selected];
    const maxV = unit === "kt" ? peakKt : peak;
    graph.querySelector("polyline").setAttribute("points",
      series.map((v,i) => sx(i).toFixed(1)+","+sy(v, maxV).toFixed(1)).join(" "));
  }
  function updatePanel(n) {
    if (misses.length && (panel.classList.contains("inspect") || (cursor >= 0 && video.paused))) {
      if (panel.classList.contains("inspect")) select();
      describeReview();
    }
    if (mode !== "t") return;
    const series = unit === "kt" ? speedsKt[selected] : speeds[selected];
    const maxV = unit === "kt" ? peakKt : peak;
    const v = series[n];
    speed.textContent = fmtSpd(selected, n);
    altEl.textContent = fmtAlt(relAltFt[selected][n]);
    const line = graph.querySelector("line"), dot = graph.querySelector("circle");
    line.setAttribute("x1", sx(n)); line.setAttribute("x2", sx(n));
    dot.setAttribute("cx", sx(n)); dot.setAttribute("cy", sy(v, maxV));
  }
  select();
  document.addEventListener("preview-language", () => { select(); describeReview(); });
  fetch("assets/airshow-types.json").then(r => r.ok ? r.json() : null).then(result => {
    if (result?.video !== data.video || !ids.every(id => Array.isArray(result?.votes?.[id]))) return;
    types = result;
    // Each vote belongs to one crop, including different aircraft in the same frame.
    misses = ids.flatMap((id,track)=>types.votes[id].map((vote,i)=>
      vote==="propeller airplane" ? {track,frame:i*types.step} : null
    )).filter(Boolean).sort((a,b)=>a.frame-b.frame);
    review.hidden = !misses.length;
    describeReview();
    select();
  }).catch(() => { /* The detector class remains available without the optional votes. */ });

  function grid() {
    ctx.fillStyle=background;
    ctx.fillRect(0,0,width,height);
    // Subtle CRT scanlines
    ctx.fillStyle="rgba(0,0,0,0.16)";
    for (let y=0;y<height;y+=4) ctx.fillRect(0,y,width,1);
    ctx.strokeStyle="#00f0ff14";
    ctx.lineWidth=1;
    ctx.beginPath();
    for (let x=36;x<width;x+=72) {ctx.moveTo(x,0);ctx.lineTo(x,height);}
    for (let y=36;y<height;y+=72) {ctx.moveTo(0,y);ctx.lineTo(width,y);}
    ctx.stroke();
    ctx.fillStyle="#8bf4ffa8";
    for(let i=-8;i<=8;i++) ctx.fillRect(width/2+i*26,25,2,i%4===0?15:6);
    for(let i=-6;i<=6;i++) {
      const len=i%3===0?15:7;
      ctx.fillRect(24,height/2+i*31,len,2);
      ctx.fillRect(width-24-len,height/2+i*31,len,2);
    }
    // Crisp cyan viewport corner L-brackets (28px inset)
    ctx.save();
    ctx.strokeStyle="#00f0ff88";
    ctx.lineWidth=2.5;
    const m=28, k=26;
    ctx.beginPath();
    ctx.moveTo(m,m+k);ctx.lineTo(m,m);ctx.lineTo(m+k,m);
    ctx.moveTo(width-m-k,m);ctx.lineTo(width-m,m);ctx.lineTo(width-m,m+k);
    ctx.moveTo(m,height-m-k);ctx.lineTo(m,height-m);ctx.lineTo(m+k,height-m);
    ctx.moveTo(width-m-k,height-m);ctx.lineTo(width-m,height-m);ctx.lineTo(width-m,height-m-k);
    ctx.stroke();
    ctx.restore();
  }

  function drawTelemetryPills(n) {
    if (player.clientWidth < 500) return;
    const spdTxt = unit === "kt"
      ? (speedsKt[selected][n] == null ? "SPD —" : "IMG ≈" + speedsKt[selected][n].toFixed(1) + " KT")
      : (speeds[selected][n] == null ? "SPD —" : "SPD " + Math.round(speeds[selected][n]) + " PX/S");
    const altVal = relAltFt[selected][n];
    const altTxt = "ΔY ≈" + (altVal == null ? "—" : (altVal >= 0 ? "+" : "") + Math.round(altVal) + " FT");
    const rngVal = estRangeM[selected][n];
    const rngTxt = rngVal == null ? "" : " · RNG ~" + Math.round(rngVal) + "M";
    const ink = inks[selected];
    ctx.save();
    ctx.font = "600 18px ui-monospace,monospace";
    ctx.textBaseline = "middle";
    // Left SPD pill beside tick ladder
    const lw = Math.ceil(ctx.measureText(spdTxt).width) + 22, ph = 32;
    const py = Math.round(height / 2 - ph / 2);
    ctx.fillStyle = "#04111ee0";
    ctx.fillRect(50, py, lw, ph);
    ctx.fillStyle = ink;
    ctx.fillRect(50, py, 3, ph);
    ctx.fillStyle = "#e0fbff";
    ctx.fillText(spdTxt, 61, py + ph / 2 + 1);
    // Right ΔALT pill beside tick ladder
    const rw = Math.ceil(ctx.measureText(altTxt).width) + 22;
    const rx = width - 50 - rw;
    ctx.fillStyle = "#04111ee0";
    ctx.fillRect(rx, py, rw, ph);
    ctx.fillStyle = ink;
    ctx.fillRect(rx + rw - 3, py, 3, ph);
    ctx.fillStyle = "#e0fbff";
    ctx.fillText(altTxt, rx + 10, py + ph / 2 + 1);
    // Bottom-center honest scale reference indicator
    const foot = words("CAMERA EST. · 16 m REF", "EST. CAMÉRA · RÉF. 16 m") + rngTxt;
    ctx.font = "500 18px ui-monospace,monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#b4f4ff";
    ctx.fillText(foot, width / 2, height - 30);
    ctx.restore();
  }

  function trace(id, ink) {
    const start=Math.max(0,frame-44);
    const pts=[];
    for (let j=start;j<=frame;j++) {
      const p=frames[j].t.find(box=>box[0]===id);
      if (p) pts.push([(p[1]+p[3])/2,(p[2]+p[4])/2]);
    }
    if (pts.length<2) return;
    ctx.save();
    ctx.lineCap="round";
    for (let i=1;i<pts.length;i++) {
      const t=i/(pts.length-1);
      ctx.strokeStyle=ink;
      ctx.globalAlpha=0.08+t*0.77;
      ctx.lineWidth=1.5+t*2.5;
      if (t>0.72) {
        ctx.shadowColor=ink;
        ctx.shadowBlur=10;
      } else {
        ctx.shadowBlur=0;
      }
      ctx.beginPath();
      ctx.moveTo(pts[i-1][0],pts[i-1][1]);
      ctx.lineTo(pts[i][0],pts[i][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function corners(x,y,right,bottom,ink) {
    const mx=(x+right)/2, my=(y+bottom)/2;
    const k=Math.max(12,Math.min(24,(right-x)*0.28,(bottom-y)*0.28));
    ctx.save();
    ctx.fillStyle=ink+"14";
    ctx.fillRect(x,y,right-x,bottom-y);
    ctx.lineWidth=1.5;
    ctx.strokeStyle=ink+"55";
    ctx.strokeRect(x,y,right-x,bottom-y);
    ctx.shadowColor=ink;
    ctx.shadowBlur=12;
    ctx.beginPath();
    for(const a of [x,right]) for(const b of [y,bottom]) {
      ctx.moveTo(a+(a===x?k:-k),b);
      ctx.lineTo(a,b);
      ctx.lineTo(a,b+(b===y?k:-k));
    }
    ctx.strokeStyle=ink;
    ctx.lineWidth=4;
    ctx.stroke();
    // Center crosshair
    ctx.shadowBlur=6;
    ctx.lineWidth=1.8;
    ctx.beginPath();
    ctx.moveTo(mx-7,my);ctx.lineTo(mx+7,my);
    ctx.moveTo(mx,my-7);ctx.lineTo(mx,my+7);
    ctx.stroke();
    ctx.restore();
  }

  function velocityArrow(id, mx, my, ink) {
    if (frame < 3) return;
    const prev = frames[frame-3].t.find(box=>box[0]===id);
    if (!prev) return;
    const dx = mx - (prev[1]+prev[3])/2;
    const dy = my - (prev[2]+prev[4])/2;
    const mag = Math.hypot(dx, dy);
    if (mag < 2) return;
    const len = Math.max(18, Math.min(70, mag * 2.2));
    const ex = mx + (dx/mag)*len, ey = my + (dy/mag)*len;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle=ink;
    ctx.shadowColor=ink;
    ctx.shadowBlur=8;
    ctx.lineWidth=2.4;
    ctx.beginPath();
    ctx.moveTo(mx,my);ctx.lineTo(ex,ey);
    ctx.moveTo(ex,ey);ctx.lineTo(ex-Math.cos(ang-0.5)*10,ey-Math.sin(ang-0.5)*10);
    ctx.moveTo(ex,ey);ctx.lineTo(ex-Math.cos(ang+0.5)*10,ey-Math.sin(ang+0.5)*10);
    ctx.stroke();
    ctx.restore();
  }

  function drawFormationGeometry(boxes, cx, cy) {
    if (boxes.length < 2) return;
    ctx.save();
    ctx.strokeStyle="rgba(0,240,255,0.34)";
    ctx.lineWidth=1.5;
    ctx.setLineDash([6,5]);
    ctx.beginPath();
    for (const [,x,y,r,b] of boxes) {
      ctx.moveTo(cx,cy);
      ctx.lineTo((x+r)/2,(y+b)/2);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // Tactical centroid diamond reticle
    ctx.strokeStyle="#00f0ff";
    ctx.shadowColor="#00f0ff";
    ctx.shadowBlur=10;
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(cx,cy-11);ctx.lineTo(cx+11,cy);ctx.lineTo(cx,cy+11);ctx.lineTo(cx-11,cy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function label(x,y,right,bottom,text,ink,cx,cy) {
    // Place labels outside the formation, away from the aircraft silhouettes.
    const left=(x+right)/2 < cx, up=(y+bottom)/2 < cy;
    const side=left?-1:1, rise=up?-1:1;
    const a=left?x:right, b=up?y:bottom;
    const mobile=player.clientWidth<500;
    const font=mobile ? 36 : 27;
    ctx.font="bold "+font+"px ui-monospace,monospace";
    const w=Math.ceil(ctx.measureText(text).width)+22, h=font+11;
    const minX=mobile ? 48 : 6, maxX=width-w-(mobile ? 48 : 6);
    const minY=mobile ? 58 : 8, maxY=height-h-(mobile ? 48 : 8);
    const lx=Math.max(minX,Math.min(maxX,a+side*44-(left?w:0)));
    const ly=Math.max(minY,Math.min(maxY,b+rise*33-h/2));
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
    if (force && mode !== "t") {
      layerNote.textContent = mode === "video"
        ? words("Original view · Toronto air show, 2023", "Vue originale · Meeting de Toronto, 2023")
        : words("Airplane · YOLO11n detection scores", "Avion · Scores de détection YOLO11n");
    }
    updatePanel(n);
    $("flight-status").textContent=mode==="video"?"TORONTO / 2023":
      pad(rows.length)+(mode==="t"?words(" tracks"," pistes"):words(" detections"," détections"));
    if(modeSpan) modeSpan.textContent=mode==="t"?words("TRACK ","PISTE ")+pad(ids[selected]):"YOLO11n";
    ctx.clearRect(0,0,width,height);
    if(mode==="video") return;
    if(mode==="t") grid();
    const dets=frames[n].d || [];
    const boxes=rows.map(row => mode==="t" ? row : [row[4], ...row.slice(0,4)]);
    const cx=boxes.length?boxes.reduce((sum,b)=>sum+(b[1]+b[3])/2,0)/boxes.length:width/2;
    const cy=boxes.length?boxes.reduce((sum,b)=>sum+(b[2]+b[4])/2,0)/boxes.length:height/2;
    if(mode==="t") {
      drawFormationGeometry(boxes,cx,cy);
      drawTelemetryPills(n);
    }
    for(const [id,x,y,r,b] of boxes) {
      const ink=mode==="t"?inks[(id-1)%inks.length]:"#ffdb73";
      if(mode==="t") {
        ctx.save();
        const isSel = id === ids[selected];
        if (!isSel) ctx.globalAlpha = .83;
        trace(id,ink);
        corners(x,y,r,b,ink);
        if (isSel) {
          ctx.save();
          ctx.strokeStyle = ink;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(x - 7, y - 7, (r - x) + 14, (b - y) + 14);
          ctx.restore();
        }
        velocityArrow(id,(x+r)/2,(y+b)/2,ink);
        const sc=matchScore([x,y,r,b],dets);
        const tag=sc!==null && isSel && player.clientWidth>=500 ? ("ID "+pad(id)+" · "+Math.round(sc)+"%") : ("ID "+pad(id));
        label(x,y,r,b,tag,ink,cx,cy);
        ctx.restore();
      } else {
        ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(x,y,r-x,b-y);
        label(x,y,r,b,id+"%",ink,cx,cy);
      }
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
    if(!wanted || !inView || document.hidden || player.classList.contains("archive-open")) return video.pause();
    try { await video.play(); } catch { controls(); }
  }
  function toggle() {wanted=video.paused;sync();}
  // Pick the nearest centre in overlapping boxes. Empty sky toggles playback.
  video.addEventListener("click", event => {
    if (mode !== "t" || frame < 0) return toggle();
    const rect = video.getBoundingClientRect();
    const x = (event.clientX-rect.left)*width/rect.width;
    const y = (event.clientY-rect.top)*height/rect.height;
    let best = Infinity, pick = -1;
    tracks.forEach((track, i) => {
      const box = track[frame];
      if (!box || x<box[1] || x>box[3] || y<box[2] || y>box[4]) return;
      const dist = Math.hypot(x-(box[1]+box[3])/2, y-(box[2]+box[4])/2);
      if (dist < best) { pick=i; best=dist; }
    });
    if (pick < 0) toggle(); else choices[pick].click();
  });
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
        video.loop=true;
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
  video.loop=true;
  video.controls=false;
  video.addEventListener("ended",()=>{
    if (wanted && inView && !document.hidden) { video.currentTime=0; sync(); }
  });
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
  player.addEventListener("flight-view",sync);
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
