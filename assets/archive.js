// A separate, historical two-aircraft recording. No video measurements enter this view.
(async () => {
  const player = document.getElementById("flight");
  const video = document.getElementById("formation");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tr = (en,fr) => document.documentElement.lang === "fr" ? fr : en;
  let data;
  try {
    const response = await fetch("assets/flight-pair.json");
    if (!response.ok) return;
    data = await response.json();
    if (data.tracks.length !== 2 || !data.tracks.every(t => t.length === 301)) return;
  } catch { return; }
  const open = document.createElement("button");
  open.className = "archive-switch";
  open.type = "button";
  player.querySelector(".flight-head").append(open);
  const panel = document.createElement("div");
  panel.id = "telemetry";
  panel.hidden = true;
  panel.innerHTML = `
    <div class="flight-head"><strong></strong><button type="button" class="archive-switch"></button></div>
    <div class="archive-map">
      <canvas width="1200" height="675" aria-hidden="true"></canvas>
      <div class="map-label"><span>01 DEC 2017</span><span class="utc"></span></div>
      <div class="map-scale"><span></span><span>1 Hz</span></div>
    </div>
    <div class="archive-stats"></div>
    <div class="archive-controls">
      <button class="archive-play" type="button"></button>
      <input type="range" min="0" max="300" step="1">
      <select><option value="1">1×</option><option value="5">5×</option><option value="15" selected>15×</option><option value="30">30×</option></select>
      <a href="https://github.com/lyftium/lyftium.github.io/blob/main/FLIGHT.md#paired-flight-data"></a>
    </div>`;
  player.append(panel);
  const $ = sel => panel.querySelector(sel);
  const ctx = $("canvas").getContext("2d");
  if (!ctx) { open.remove(); panel.remove(); return; }
  const play = $(".archive-play"), slider = $("input"), rate = $("select"), back = $(".archive-switch");
  const colors = ["#52f6ff", "#ffad65"];
  const names = ["Boeing 787", "TBM 900"];
  const rows = names.map((name,i) => {
    const row=document.createElement("div");
    row.className="aircraft-record";
    row.style.setProperty("--signal",colors[i]);
    row.innerHTML = '<strong>'+name+'</strong><span></span><span></span><span></span>';
    $(".archive-stats").append(row);
    return [...row.querySelectorAll("span")];
  });
  function playback() {
    play.textContent=running ? "Ⅱ" : "▶";
    play.setAttribute("aria-label",running? "Pause" : tr("Play","Lecture"));
  }
  function language() {
    open.textContent=tr("Flight data","Données")+" · kt / ft ↗";
    $(".flight-head strong").textContent=tr("Recorded flights","Vols enregistrés");
    back.textContent="← "+tr("Video","Vidéo");
    $(".map-scale span").textContent=tr("FRANCE / ARCHIVE","FRANCE / ARCHIVES");
    $("a").textContent="Source"+" ↗";
    rate.setAttribute("aria-label",tr("Playback speed","Vitesse de lecture"));
    slider.setAttribute("aria-label",tr("Time in the recording","Temps dans le relevé"));
    const labels = [tr("Ground speed","Vitesse sol"),"Altitude",tr("Track","Route")];
    rows.forEach(row=>row.forEach((cell,i)=>cell.innerHTML="<small>"+labels[i]+"</small><b></b>"));
    playback();
    paint();
  }

  // Local longitude/latitude projection, north up. Altitude is exaggerated
  // relative to a fixed 9,000 ft reference surface. All readouts use source samples.
  const project = ([lat,lon,,,course],alt) => [
    570 + (lon-3.06)*2040, 593 - (lat-43.4)*900 - (alt-9000)*.021, course
  ];
  const paths = data.tracks.map(t=>t.map(p=>project(p,p[3])));
  const floor = data.tracks.map(t=>t.map(p=>project(p,9000)));
  const grid=document.createElement("canvas");
  grid.width=1200;grid.height=675;
  const g=grid.getContext("2d");
  const bg=g.createRadialGradient(605,380,30,605,380,700);
  bg.addColorStop(0,"#11334d"); bg.addColorStop(1,"#030b17");
  g.fillStyle=bg;g.fillRect(0,0,1200,675);
  function line(c,points,color,width=1) {
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.stroke();
  }
  for(let x=-600;x<=1800;x+=90) line(g,[[x,675],[600+(x-600)*.5,80]],"#478da640");
  for(let y=675;y>80;y-=26+(y-80)*.058) line(g,[[0,y],[1200,y]],"#478da640");
  // Plot recorded future samples as faint dashes, distinct from past movement.
  paths.forEach((path,i)=>{
    g.setLineDash([8,8]);line(g,path,colors[i]+"78",2.5);g.setLineDash([]);
    line(g,floor[i],colors[i]+"26",2);
    for(let j=0;j<path.length;j+=12) line(g,[path[j],floor[i][j]],colors[i]+"25",1.5);
  });
  g.fillStyle="#a8d5e8";g.font="bold 23px monospace";g.fillText("N",60,133);
  line(g,[[56,102],[67,78],[78,102]],"#a8d5e8",3);
  const symbol=new Path2D("M0 -32 Q4 -31 4 -20 L5 -8 L30 9 L30 14 L5 6 L3 21 L12 27 L12 30 L0 27 L-12 30 L-12 27 L-3 21 L-5 6 L-30 14 L-30 9 L-5 -8 L-4 -20 Q-4 -31 0 -32 Z");
  let index=180, running=!motion.matches, visible=true, task, previous, carry=0;
  function paint(){
    const time=new Date((data.utc+index)*1000).toISOString().slice(11,19)+" UTC";
    $(".utc").textContent=time;slider.value=String(index);slider.setAttribute("aria-valuetext", time);
    ctx.drawImage(grid,0,0);
    paths.forEach((path,i)=>{
      const ink=colors[i], [x,y,course]=path[index];
      const [,,,alt]=data.tracks[i][index];
      const speed=data.tracks[i][index][2];
      const ft=alt.toLocaleString(tr("en-US","fr-FR"));
      [speed+" kt",ft+" ft",String(course).padStart(3,"0")+"°"].forEach((v,k)=>rows[i][k].querySelector("b").textContent=v);
      const tail=path.slice(0,index+1);
      line(ctx,tail,ink+"35",12);line(ctx,tail,ink,4);
      line(ctx,[floor[i][index],path[index]],ink+"88",2);
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(Math.sin(course*Math.PI/180),.61*Math.cos(course*Math.PI/180)));
      ctx.fillStyle=ink;ctx.shadowColor=ink;ctx.shadowBlur=18;
      ctx.fill(symbol);ctx.restore();
      // Keep labels on opposite sides while tracks overlap.
      const dir=i===0?1:-1;
      const lx=Math.max(120,Math.min(1080,x+(x>902?-1:x<260?1:dir)*161));
      const ly=i===0 ? Math.max(109,y-78) : Math.min(577,y-38);
      line(ctx,[[x,y],[x+Math.sign(lx-x)*34,ly],[lx,ly]],ink,2);
      ctx.fillStyle="#04101fef";ctx.fillRect(lx-99,ly-22,198,44);
      ctx.fillStyle=ink;ctx.font="bold 28px monospace";ctx.textAlign="center";
      ctx.fillText(names[i],lx,ly+10);
    });
  }
  function clock(now){
    if (previous!==undefined) carry+=(now-previous)*Number(rate.value)/1000;
    previous=now;
    if(carry>=1){index=(index+Math.floor(carry))%301;carry%=1;paint();}
    task=requestAnimationFrame(clock);
  }
  function sync(){
    cancelAnimationFrame(task);previous=undefined;
    if(!panel.hidden && running && visible && !document.hidden) task=requestAnimationFrame(clock);
    playback();
  }
  function view(active,focus=false){
    panel.hidden=!active;
    player.classList.toggle("archive-open",active);
    player.dispatchEvent(new Event("flight-view"));
    if(active){video.pause();paint();}
    if(focus){
      history.replaceState(null,"",active?"#telemetry":"#flight");
      (active?back:open).focus({preventScroll:true});
    }
    sync();
  }
  open.onclick=()=>view(true,true);
  back.onclick=()=>view(false,true);
  play.onclick=()=>{running=!running;sync();};
  slider.oninput=()=>{running=false;carry=0;index=+slider.value;paint();sync();};
  document.addEventListener("preview-language",language);
  document.addEventListener("visibilitychange",sync);
  motion.addEventListener("change",()=>{running=!motion.matches;sync();});
  if ("IntersectionObserver" in window) new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;sync();
  }).observe(player);
  window.addEventListener("hashchange",()=>view(location.hash==="#telemetry"));
  language();
  if(location.hash==="#telemetry"){
    view(true);
    player.scrollIntoView({block:"nearest",behavior:"instant"});
  }
})();
