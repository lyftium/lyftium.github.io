/* Interactive object-tracking & spoof-gated EKF tactical HUD for #about. */
(() => {
  const roots = document.querySelectorAll('.about-hud');
  if (!roots.length) return;

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LABELS = {
    en: {
      locks: (n, coast) =>
        coast > 0 ? `TRACKING · ${n - coast} LOCK / ${coast} COAST` : `TRACKING · ${n} LOCKS`,
      spoofBanner: 'GNSS SPOOF REJECTED · EKF GATE 0.417 µs',
      occludeBanner: 'OPTICAL BLIND ZONE · KALMAN COASTING',
      spoofTag: 'SPOOF +Δ',
      coastTag: 'COAST',
      lockedTag: 'LOCK',
      blindTitle: 'OCCLUSION ZONE',
      blindSub: 'NO OPTICAL · PREDICTION ONLY',
      defaultFocus: 'AUTO ACQUIRE · HOVER TO LOCK',
      focusPrefix: (id, spd, res, state) => `${id} · ${spd} m/s · Δ ${res} px · ${state}`,
      pingTag: 'ACQ PING',
      gridTag: 'SECTOR 04 · 60 HZ',
      modeNormal: 'KALMAN 0.875 µs · EKF 0.417 µs',
      modeSpoof: 'MAHALANOBIS GATE ACTIVE · Δ > 3σ',
    },
    fr: {
      locks: (n, coast) =>
        coast > 0 ? `SUIVI · ${n - coast} ACTIF / ${coast} PRÉDIT` : `SUIVI · ${n} CIBLES`,
      spoofBanner: 'SPOOF GNSS REJETÉ · PORTE EKF 0,417 µs',
      occludeBanner: 'ZONE AVEUGLE · PRÉDICTION KALMAN',
      spoofTag: 'SPOOF +Δ',
      coastTag: 'PRÉDIT',
      lockedTag: 'VERROU',
      blindTitle: 'OCCULTATION',
      blindSub: 'SANS OPTIQUE · PRÉDICTION SEULE',
      defaultFocus: 'ACQUISITION AUTO · SURVOLER',
      focusPrefix: (id, spd, res, state) => `${id} · ${spd} m/s · Δ ${res} px · ${state}`,
      pingTag: 'PING ACQ',
      gridTag: 'SECTEUR 04 · 60 HZ',
      modeNormal: 'KALMAN 0,875 µs · EKF 0,417 µs',
      modeSpoof: 'PORTE MAHALANOBIS · Δ > 3σ',
    },
  };

  function makeTracks(w, h) {
    return [
      {
        id: 'TRK-01',
        cls: 'UAV',
        color: '#60f5ff',
        phase: 0.4,
        speed: 0.42,
        ax: 0.31,
        ay: 0.24,
        fx: 1.0,
        fy: 1.35,
        cx: 0.34,
        cy: 0.35,
        size: 16,
        trail: [],
      },
      {
        id: 'TRK-02',
        cls: 'ROT',
        color: '#2df598',
        phase: 1.9,
        speed: 0.33,
        ax: 0.26,
        ay: 0.22,
        fx: 1.25,
        fy: 1.0,
        cx: 0.62,
        cy: 0.68,
        size: 14,
        trail: [],
      },
      {
        id: 'TRK-03',
        cls: 'FIX',
        color: '#98a7ff',
        phase: 3.6,
        speed: 0.29,
        ax: 0.28,
        ay: 0.18,
        fx: 0.9,
        fy: 1.4,
        cx: 0.35,
        cy: 0.69,
        size: 15,
        trail: [],
      },
      {
        id: 'TRK-04',
        cls: 'UAV',
        color: '#ff9868',
        phase: 5.0,
        speed: 0.37,
        ax: 0.24,
        ay: 0.21,
        fx: 1.35,
        fy: 1.1,
        cx: 0.68,
        cy: 0.33,
        size: 13,
        trail: [],
      },
    ].map((t) => ({ ...t, x: w * t.cx, y: h * t.cy, vx: 0, vy: 0, occluded: false }));
  }

  function posAt(t, time, w, h) {
    const a = time * t.speed + t.phase;
    const x = w * (t.cx + t.ax * Math.sin(a * t.fx));
    const y = h * (t.cy + t.ay * Math.cos(a * t.fy) + 0.04 * Math.sin(a * 2.4));
    return { x, y };
  }

  function drawCornerBox(ctx, x, y, r, color, dashed) {
    const arm = Math.max(5, r * 0.46);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    if (dashed) {
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    } else {
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x - r, y - r + arm);
      ctx.lineTo(x - r, y - r);
      ctx.lineTo(x - r + arm, y - r);
      // Top-right
      ctx.moveTo(x + r - arm, y - r);
      ctx.lineTo(x + r, y - r);
      ctx.lineTo(x + r, y - r + arm);
      // Bottom-right
      ctx.moveTo(x + r, y + r - arm);
      ctx.lineTo(x + r, y + r);
      ctx.lineTo(x + r - arm, y + r);
      // Bottom-left
      ctx.moveTo(x - r + arm, y + r);
      ctx.lineTo(x - r, y + r);
      ctx.lineTo(x - r, y + r - arm);
      ctx.stroke();
    }
    ctx.restore();
  }

  function initHud(root) {
    const canvas = root.querySelector('.hud-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lang = root.dataset.lang === 'fr' ? 'fr' : 'en';
    const copy = LABELS[lang];
    const statusEl = root.querySelector('[data-hud-status]');
    const lockEl = root.querySelector('[data-hud-lock]');
    const metricEl = root.querySelector('[data-hud-metric]');
    const buttons = root.querySelectorAll('[data-hud-mode]');

    const W = 600;
    const H = 440;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Prebuild diagonal hatch pattern for the occlusion zone
    const hatchCanvas = document.createElement('canvas');
    hatchCanvas.width = 16;
    hatchCanvas.height = 16;
    const hctx = hatchCanvas.getContext('2d');
    hctx.strokeStyle = 'rgba(255, 112, 56, 0.22)';
    hctx.lineWidth = 1;
    hctx.beginPath();
    hctx.moveTo(-4, 16);
    hctx.lineTo(16, -4);
    hctx.moveTo(4, 20);
    hctx.lineTo(20, 4);
    hctx.stroke();
    const hatchPattern = ctx.createPattern(hatchCanvas, 'repeat');

    const tracks = makeTracks(W, H);
    let spoof = false;
    let occlude = false;
    let simTime = 12.4;
    let lastTs = null;
    let rafId = null;
    let visible = true;
    let pointer = null;
    let lockedId = 'TRK-01';
    const pings = [];

    // Seed short motion trails so even the first static frame looks alive
    function seedTrails() {
      const steps = 28;
      tracks.forEach((t) => {
        t.trail = [];
        for (let i = steps; i >= 0; i -= 1) {
          t.trail.push(posAt(t, simTime - i * 0.055, W, H));
        }
      });
    }
    seedTrails();

    const zone = { x: W * 0.61, y: 34, w: W * 0.36, h: H - 68 };

    function render(time, dt) {
      ctx.clearRect(0, 0, W, H);

      // Base obsidian-navy gradient
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.62);
      bg.addColorStop(0, '#091b2b');
      bg.addColorStop(1, '#040a12');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle Cartesian tactical grid
      ctx.save();
      ctx.strokeStyle = 'rgba(96, 245, 255, 0.07)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 40; gy < H; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Polar radar rings & crosshairs centered at (W/2, H/2)
      const cx = W * 0.5;
      const cy = H * 0.5;
      ctx.strokeStyle = 'rgba(96, 245, 255, 0.14)';
      [78, 146, 214].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(cx - 230, cy);
      ctx.lineTo(cx + 230, cy);
      ctx.moveTo(cx, cy - 205);
      ctx.lineTo(cx, cy + 205);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating radar sweep cone
      const sweepAngle = (time * 0.72) % (Math.PI * 2);
      const coneSpan = 0.55;
      const sweepGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 224);
      sweepGrad.addColorStop(0, 'rgba(96, 245, 255, 0.03)');
      sweepGrad.addColorStop(1, 'rgba(96, 245, 255, 0.16)');
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 224, sweepAngle - coneSpan, sweepAngle);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(96, 245, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * 224, cy + Math.sin(sweepAngle) * 224);
      ctx.stroke();
      ctx.restore();

      // Optional Occlusion Blind Zone
      if (occlude) {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 12, 10, 0.58)';
        ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
        if (hatchPattern) {
          ctx.fillStyle = hatchPattern;
          ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
        }
        ctx.strokeStyle = 'rgba(255, 112, 56, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
        ctx.setLineDash([]);

        ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.fillStyle = '#ff9868';
        ctx.fillText(copy.blindTitle, zone.x + 10, zone.y + 18);
        ctx.font = '500 9px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.fillStyle = 'rgba(255, 182, 120, 0.85)';
        ctx.fillText(copy.blindSub, zone.x + 10, zone.y + 32);
        ctx.restore();
      }

      // Click acquisition pings
      for (let i = pings.length - 1; i >= 0; i -= 1) {
        const p = pings[i];
        p.age += dt;
        if (p.age > 1.3) {
          pings.splice(i, 1);
          continue;
        }
        const alpha = 1 - p.age / 1.3;
        const radius = 8 + p.age * 58;
        ctx.save();
        ctx.strokeStyle = `rgba(96, 245, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '600 9px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.fillStyle = `rgba(96, 245, 255, ${alpha.toFixed(3)})`;
        ctx.fillText(copy.pingTag, p.x + 10, p.y - 6);
        ctx.restore();
      }

      // Update tracks
      let coastCount = 0;
      let nearest = null;
      let nearestDist = Infinity;

      tracks.forEach((t) => {
        const next = posAt(t, time, W, H);
        const prev = posAt(t, time - 0.05, W, H);
        t.x = next.x;
        t.y = next.y;
        t.vx = (next.x - prev.x) / 0.05;
        t.vy = (next.y - prev.y) / 0.05;
        t.occluded =
          occlude &&
          t.x >= zone.x &&
          t.x <= zone.x + zone.w &&
          t.y >= zone.y &&
          t.y <= zone.y + zone.h;
        if (t.occluded) coastCount += 1;

        if (dt > 0) {
          t.trail.push({ x: t.x, y: t.y });
          if (t.trail.length > 34) t.trail.shift();
        }

        if (pointer) {
          const d = Math.hypot(t.x - pointer.x, t.y - pointer.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = t;
          }
        }
      });

      if (nearest && nearestDist < 120) {
        lockedId = nearest.id;
      }

      // Draw tracks
      tracks.forEach((t) => {
        const isLocked = t.id === lockedId;
        const speedMag = Math.hypot(t.vx, t.vy);
        const heading = Math.atan2(t.vy, t.vx);
        const displayColor = t.occluded ? '#ffb678' : t.color;

        // Motion trail
        for (let i = 1; i < t.trail.length; i += 1) {
          const alpha = (i / t.trail.length) * (t.occluded ? 0.35 : 0.62);
          ctx.strokeStyle = displayColor;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = isLocked ? 2.1 : 1.4;
          ctx.beginPath();
          ctx.moveTo(t.trail[i - 1].x, t.trail[i - 1].y);
          ctx.lineTo(t.trail[i].x, t.trail[i].y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // 2-sigma covariance ellipse (expands during Kalman coasting)
        const major = t.occluded ? 34 + 6 * Math.sin(time * 2.5 + t.phase) : 16;
        const minor = t.occluded ? 24 + 4 * Math.cos(time * 2.1 + t.phase) : 11;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(heading);
        ctx.fillStyle = t.occluded ? 'rgba(255, 182, 120, 0.11)' : 'rgba(96, 245, 255, 0.08)';
        ctx.strokeStyle = t.occluded ? 'rgba(255, 182, 120, 0.55)' : 'rgba(96, 245, 255, 0.30)';
        ctx.lineWidth = 1;
        if (t.occluded) ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.ellipse(0, 0, major, minor, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Predicted velocity vector
        const vLen = Math.min(44, Math.max(18, speedMag * 0.42));
        const tx = t.x + Math.cos(heading) * vLen;
        const ty = t.y + Math.sin(heading) * vLen;
        ctx.save();
        ctx.strokeStyle = displayColor;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = displayColor;
        ctx.beginPath();
        ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Target bounding box & center marker
        drawCornerBox(ctx, t.x, t.y, t.size + (isLocked ? 5 : 0), displayColor, t.occluded);
        ctx.fillStyle = displayColor;
        ctx.beginPath();
        ctx.arc(t.x, t.y, isLocked ? 3.5 : 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Reticle ring on locked target
        if (isLocked) {
          ctx.save();
          ctx.strokeStyle = 'rgba(96, 245, 255, 0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.size + 13, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Track ID tag
        const labelText = `${t.id} ${t.occluded ? copy.coastTag : t.cls}`;
        ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Consolas, monospace';
        const tw = ctx.measureText(labelText).width;
        const lx = Math.min(W - tw - 14, Math.max(6, t.x + t.size + 7));
        const ly = Math.max(18, t.y - t.size - 1);
        ctx.fillStyle = 'rgba(4, 12, 22, 0.84)';
        ctx.fillRect(lx - 4, ly - 10, tw + 8, 13);
        ctx.strokeStyle = t.occluded ? 'rgba(255, 182, 120, 0.5)' : 'rgba(96, 245, 255, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(lx - 4, ly - 10, tw + 8, 13);
        ctx.fillStyle = displayColor;
        ctx.fillText(labelText, lx, ly);
      });

      // Optional GNSS Spoof Injection against TRK-01
      if (spoof) {
        const primary = tracks[0];
        const sx = Math.min(W - 48, Math.max(48, primary.x + 92 + Math.sin(time * 2.2) * 16));
        const sy = Math.min(H - 46, Math.max(48, primary.y - 54 + Math.cos(time * 1.9) * 14));
        ctx.save();
        ctx.strokeStyle = '#ff7038';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(primary.x, primary.y);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ghost spoof diamond
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = 'rgba(255, 112, 56, 0.22)';
        ctx.strokeStyle = '#ff7038';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.rotate(-Math.PI / 4);

        ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Consolas, monospace';
        const sLabel = copy.spoofTag;
        const sw = ctx.measureText(sLabel).width;
        ctx.fillStyle = 'rgba(30, 10, 8, 0.9)';
        ctx.fillRect(-sw / 2 - 5, -28, sw + 10, 14);
        ctx.fillStyle = '#ff8a5b';
        ctx.fillText(sLabel, -sw / 2, -18);
        ctx.restore();
      }

      // Corner HUD micro-reticles & sector label
      ctx.save();
      ctx.strokeStyle = 'rgba(96, 245, 255, 0.42)';
      ctx.lineWidth = 1;
      const m = 10;
      const b = 12;
      ctx.beginPath();
      ctx.moveTo(m, m + b); ctx.lineTo(m, m); ctx.lineTo(m + b, m);
      ctx.moveTo(W - m - b, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + b);
      ctx.moveTo(W - m, H - m - b); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m - b, H - m);
      ctx.moveTo(m + b, H - m); ctx.lineTo(m, H - m); ctx.lineTo(m, H - m - b);
      ctx.stroke();

      ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Consolas, monospace';
      ctx.fillStyle = 'rgba(181, 214, 232, 0.72)';
      ctx.fillText(copy.gridTag, 18, 22);
      if (spoof) {
        ctx.fillStyle = '#ff8a5b';
        ctx.fillText(copy.spoofBanner, 18, H - 15);
      } else if (occlude) {
        ctx.fillStyle = '#ffb678';
        ctx.fillText(copy.occludeBanner, 18, H - 15);
      } else {
        ctx.fillStyle = 'rgba(96, 245, 255, 0.76)';
        ctx.fillText(copy.defaultFocus, 18, H - 15);
      }
      ctx.restore();

      // Sync DOM telemetry strip
      const lockedTrack = tracks.find((t) => t.id === lockedId) || tracks[0];
      if (statusEl) {
        statusEl.textContent = spoof
          ? (lang === 'fr' ? 'SPOOF BLOQUÉ' : 'SPOOF GATED')
          : copy.locks(tracks.length, coastCount);
      }
      if (lockEl) {
        const spd = Math.round(Math.hypot(lockedTrack.vx, lockedTrack.vy) * 0.48 + 18);
        const res = (lockedTrack.occluded ? (4.8 + Math.sin(time) * 0.9) : (0.32 + Math.abs(Math.sin(time * 1.3)) * 0.24)).toFixed(2);
        const st = lockedTrack.occluded ? copy.coastTag : copy.lockedTag;
        lockEl.textContent = copy.focusPrefix(lockedTrack.id, spd, res, st);
      }
      if (metricEl) {
        metricEl.textContent = spoof ? copy.modeSpoof : copy.modeNormal;
      }
      root.dataset.alert = spoof ? 'spoof' : occlude ? 'occlude' : 'nominal';
    }

    function tick(ts) {
      if (!visible) {
        rafId = null;
        return;
      }
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      simTime += dt;
      render(simTime, dt);
      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (reducedMotion) {
        render(simTime, 0);
        return;
      }
      if (rafId === null && visible) {
        lastTs = null;
        rafId = requestAnimationFrame(tick);
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.hudMode;
        if (mode === 'spoof') {
          spoof = !spoof;
          btn.setAttribute('aria-pressed', String(spoof));
        } else if (mode === 'occlude') {
          occlude = !occlude;
          btn.setAttribute('aria-pressed', String(occlude));
        }
        if (reducedMotion) render(simTime, 0);
      });
    });

    function toCanvasCoords(ev) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * W,
        y: ((ev.clientY - rect.top) / rect.height) * H,
      };
    }

    canvas.addEventListener('pointermove', (ev) => {
      pointer = toCanvasCoords(ev);
      if (reducedMotion) render(simTime, 0);
    });
    canvas.addEventListener('pointerleave', () => {
      pointer = null;
    });
    canvas.addEventListener('click', (ev) => {
      const pt = toCanvasCoords(ev);
      pings.push({ x: pt.x, y: pt.y, age: 0 });
      pointer = pt;
      if (reducedMotion) render(simTime, 0);
    });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries.some((e) => e.isIntersecting);
          if (visible) start();
        },
        { rootMargin: '120px' }
      );
      io.observe(root);
    }

    render(simTime, 0);
    start();
  }

  roots.forEach(initHud);

  // 1-click Copy Email buttons inside #contact command deck
  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const email = btn.dataset.copyEmail;
    const defaultLabel = btn.dataset.labelCopy || btn.textContent;
    const copiedLabel = btn.dataset.labelCopied || 'Copied ✓';
    let timer = null;

    function showCopied() {
      btn.dataset.copied = 'true';
      btn.textContent = copiedLabel;
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.dataset.copied = 'false';
        btn.textContent = defaultLabel;
      }, 2000);
    }

    btn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showCopied).catch(() => {
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          document.body.removeChild(ta);
          showCopied();
        });
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
        showCopied();
      }
    });
  });
})();
