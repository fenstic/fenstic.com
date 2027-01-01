(() => {
  const { $, mouse, touch, reduce, coarse } = Site;
  const cv = $('#bgCanvas');
  if (!cv) return;

  const hcv = document.createElement('canvas');
  hcv.id = 'bgHorizon';
  hcv.setAttribute('aria-hidden', 'true');
  hcv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;';
  cv.parentNode.insertBefore(hcv, cv);

  const ctx = cv.getContext('2d', { alpha: true });
  const bctx = hcv.getContext('2d', { alpha: false });

  const theme = document.documentElement.dataset.theme || '';
  const BG_HEX = theme === 'lumen' ? '#030206' : theme === 'poop' ? '#050302' : theme === 'trog' ? '#040402' : '#010205';

  const PALETTE = [
    [255, 92, 138],
    [255, 138, 92],
    [255, 206, 86],
    [110, 231, 183],
    [56, 217, 245],
    [96, 165, 250],
    [129, 140, 248],
    [192, 132, 252],
    [244, 114, 182],
  ];

  const SPR = 16;
  const atlas = document.createElement('canvas');
  atlas.width = SPR * (PALETTE.length + 1);
  atlas.height = SPR;
  const actx = atlas.getContext('2d');

  function bakeCircle(idx, r, g, b) {
    const cx = idx * SPR + SPR * 0.5;
    const cy = SPR * 0.5;
    const gr = actx.createRadialGradient(cx, cy, 0, cx, cy, SPR * 0.48);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
    gr.addColorStop(0.52, `rgba(${r},${g},${b},0.92)`);
    gr.addColorStop(0.78, `rgba(${r},${g},${b},0.28)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    actx.fillStyle = gr;
    actx.fillRect(idx * SPR, 0, SPR, SPR);
  }
  bakeCircle(0, 255, 255, 255);
  for (let i = 0; i < PALETTE.length; i++) {
    const c = PALETTE[i];
    bakeCircle(i + 1, c[0], c[1], c[2]);
  }

  let W = 0, H = 0, HDPR = 1;
  const LENS_R = 175;
  const LENS_R2 = LENS_R * LENS_R;

  let stars = [];
  let meteors = [];
  let nextMeteor = 0;
  let warpStart = 0;
  const WARP_DUR = 900;
  let warpDir = 1;
  let lastT = 0;

  Site.triggerWarp = (dir = 1) => {
    if (reduce) return;
    warpDir = dir;
    warpStart = performance.now();
  };

  function buildHorizon() {
    bctx.setTransform(HDPR, 0, 0, HDPR, 0, 0);

    bctx.fillStyle = BG_HEX;
    bctx.fillRect(0, 0, W, H);

    const radius = Math.max(W * 0.85, 920);
    const cx = W * 0.5;
    const cy = H * 0.65 + radius;

    const atmo = bctx.createRadialGradient(cx, cy, radius * 0.98, cx, cy, radius + 240);
    if (theme === 'lumen') {
      atmo.addColorStop(0, 'rgba(253, 241, 255, 0.34)');
      atmo.addColorStop(0.03, 'rgba(191, 166, 224, 0.42)');
      atmo.addColorStop(0.18, 'rgba(122, 100, 159, 0.28)');
      atmo.addColorStop(0.48, 'rgba(66, 46, 102, 0.11)');
      atmo.addColorStop(1, 'rgba(3, 2, 6, 0)');
    } else if (theme === 'poop') {
      atmo.addColorStop(0, 'rgba(255, 249, 239, 0.32)');
      atmo.addColorStop(0.03, 'rgba(240, 210, 122, 0.38)');
      atmo.addColorStop(0.18, 'rgba(148, 94, 42, 0.26)');
      atmo.addColorStop(0.48, 'rgba(79, 48, 23, 0.11)');
      atmo.addColorStop(1, 'rgba(5, 3, 2, 0)');
    } else if (theme === 'trog') {
      atmo.addColorStop(0, 'rgba(255, 253, 245, 0.34)');
      atmo.addColorStop(0.03, 'rgba(253, 224, 71, 0.38)');
      atmo.addColorStop(0.18, 'rgba(202, 138, 4, 0.24)');
      atmo.addColorStop(0.48, 'rgba(113, 63, 18, 0.10)');
      atmo.addColorStop(1, 'rgba(4, 4, 2, 0)');
    } else {
      atmo.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      atmo.addColorStop(0.03, 'rgba(96, 165, 250, 0.42)');
      atmo.addColorStop(0.18, 'rgba(37, 99, 235, 0.24)');
      atmo.addColorStop(0.48, 'rgba(29, 78, 216, 0.08)');
      atmo.addColorStop(1, 'rgba(1, 2, 5, 0)');
    }
    bctx.fillStyle = atmo;
    bctx.fillRect(0, 0, W, H);

    bctx.beginPath();
    bctx.arc(cx, cy, radius, 0, Math.PI * 2);
    bctx.fillStyle = BG_HEX;
    bctx.fill();

    bctx.beginPath();
    bctx.arc(cx, cy, radius + 0.6, Math.PI * 1.15, Math.PI * 1.85);
    bctx.strokeStyle = theme === 'lumen'
      ? 'rgba(224, 204, 250, 0.46)'
      : theme === 'poop'
        ? 'rgba(240, 210, 122, 0.44)'
        : theme === 'trog'
          ? 'rgba(254, 240, 138, 0.46)'
          : 'rgba(191, 219, 254, 0.45)';
    bctx.lineWidth = 1.2;
    bctx.stroke();
  }

  function initStars() {
    const count = Math.min(180, Math.max(100, Math.floor((W * H) / 9200)));
    stars = [];
    for (let i = 0; i < count; i++) {
      const z = 0.2 + Math.random() * 0.8;
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.84,
        r: 0.9 + z * 1.65,
        z,
        vx: 2.5 + z * 9.5,
        vy: -(0.7 + z * 2.8),
        phase: Math.random() * Math.PI * 2,
        twSpeed: 0.9 + Math.random() * 2.2,
        ci: (i % PALETTE.length) + 1,
      });
    }
  }

  function resize() {
    HDPR = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth;
    H = innerHeight;
    hcv.width = Math.round(W * HDPR);
    hcv.height = Math.round(H * HDPR);
    cv.width = W;
    cv.height = H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    buildHorizon();
    initStars();
  }
  addEventListener('resize', resize);
  resize();

  const pings = [];
  const interactiveSel = 'a,button,.name-stage';

  Site.emitPing = (x, y) => {
    if (reduce) return;
    pings.push({ x, y, t: performance.now() });
    if (pings.length > 4) pings.shift();
  };

  addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest(interactiveSel)) return;
    Site.emitPing(e.clientX, e.clientY);
  });

  function getLens() {
    if (mouse.on && !coarse) return [mouse.sx, mouse.sy, 1];
    if (coarse && !reduce && touch.k > 0.01) return [touch.sx, touch.sy, touch.k];
    return null;
  }

  Site.drawBackground = now => {
    const dt = lastT ? Math.min(0.05, (now - lastT) * 0.001) : 1 / 120;
    lastT = now;

    for (let i = pings.length - 1; i >= 0; i--) {
      if (now - pings[i].t > 1250) pings.splice(i, 1);
    }

    const L = getLens();
    const tSec = now * 0.001;
    const skyH = H * 0.86;

    ctx.clearRect(0, 0, W, H);

    const warpP = warpStart ? (now - warpStart) / WARP_DUR : 2;
    const warpAmt = warpP > 0 && warpP < 1 ? Math.pow(Math.sin(warpP * Math.PI), 1.5) : 0;

    if (!reduce) {
      const boostX = warpAmt * 560 * warpDir;
      /* const boostY = warpAmt * 460 * warpDir; */
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        st.x += (st.vx - boostX * (0.45 + st.z * 0.75)) * dt;
        st.y += st.vy * dt;
        /* st.x += st.vx * dt; st.y += (st.vy - boostY * (0.45 + st.z * 0.75)) * dt; */
        if (st.x > W + 6) st.x = -4;
        else if (st.x < -6) st.x = W + 4;
        if (st.y < -6) st.y = skyH + 4;
        else if (st.y > skyH + 6) st.y = -4;
      }
    }

    if (warpAmt > 0.02) {
      ctx.globalAlpha = 0.38 + warpAmt * 0.52;
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#FFFFFF';
      ctx.beginPath();
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const tail = warpAmt * (8 + st.z * 22) * warpDir;
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x + tail, st.y);
        /* const tail = warpAmt * (6 + st.z * 18) * warpDir; ctx.moveTo(st.x, st.y); ctx.lineTo(st.x, st.y + tail); */
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.36;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const tw = Math.sin(tSec * st.twSpeed + st.phase);
        if (tw >= 0) continue;
        if (L) {
          const vx = st.x - L[0], vy = st.y - L[1];
          if (vx * vx + vy * vy < LENS_R2) continue;
        }
        const s = st.r * (1.7 + (tw + 1) * 0.42);
        const hs = s * 0.5;
        ctx.drawImage(atlas, 0, 0, SPR, SPR, st.x - hs, st.y - hs, s, s);
      }

      ctx.globalAlpha = 0.88;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const tw = Math.sin(tSec * st.twSpeed + st.phase);
        if (tw < 0) continue;
        if (L) {
          const vx = st.x - L[0], vy = st.y - L[1];
          if (vx * vx + vy * vy < LENS_R2) continue;
        }
        const s = st.r * (2.1 + tw * 0.52);
        const hs = s * 0.5;
        ctx.drawImage(atlas, 0, 0, SPR, SPR, st.x - hs, st.y - hs, s, s);
      }

      if (L) {
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          const vx = st.x - L[0], vy = st.y - L[1];
          const d2 = vx * vx + vy * vy;
          if (d2 >= LENS_R2) continue;
          const dist = Math.sqrt(d2);
          const k = (1 - dist / LENS_R) * L[2];
          const push = k * k * 9;
          const inv = dist > 0.001 ? 1 / dist : 0;
          const px = st.x + vx * inv * push;
          const py = st.y + vy * inv * push;
          const s = st.r * (2.4 + k * 2.5);
          const hs = s * 0.5;
          const mix = Math.min(1, k * 1.45);
          if (mix < 0.95) {
            ctx.globalAlpha = (1 - mix) * (0.55 + k * 0.45);
            ctx.drawImage(atlas, 0, 0, SPR, SPR, px - hs, py - hs, s, s);
          }
          ctx.globalAlpha = mix * (0.62 + k * 0.38);
          ctx.drawImage(atlas, st.ci * SPR, 0, SPR, SPR, px - hs, py - hs, s, s);
        }
      }
      ctx.globalAlpha = 1;
    }

    if (!reduce && now > nextMeteor) {
      nextMeteor = now + 4200 + Math.random() * 5200;
      meteors.push({
        x: Math.random() * W * 0.75 + W * 0.1,
        y: Math.random() * H * 0.32,
        vx: 540 + Math.random() * 240,
        vy: 170 + Math.random() * 130,
        t: now,
      });
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      const age = (now - m.t) / 620;
      if (age >= 1) { meteors.splice(i, 1); continue; }
      const x = m.x + m.vx * age;
      const y = m.y + m.vy * age;
      const tail = 90 * (1 - age * 0.45);
      const tx = x - (m.vx / 560) * tail;
      const ty = y - (m.vy / 560) * tail;
      const alpha = Math.sin(age * Math.PI) * 0.75;
      const grad = ctx.createLinearGradient(x, y, tx, ty);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
      grad.addColorStop(0.35, theme === 'lumen'
        ? `rgba(191, 166, 224, ${(alpha * 0.72).toFixed(2)})`
        : theme === 'poop'
          ? `rgba(240, 210, 122, ${(alpha * 0.72).toFixed(2)})`
          : theme === 'trog'
            ? `rgba(253, 224, 71, ${(alpha * 0.72).toFixed(2)})`
            : `rgba(96, 165, 250, ${(alpha * 0.7).toFixed(2)})`);
      grad.addColorStop(1, theme === 'lumen' ? 'rgba(122, 100, 159, 0)' : theme === 'poop' ? 'rgba(148, 94, 42, 0)' : theme === 'trog' ? 'rgba(202, 138, 4, 0)' : 'rgba(37, 99, 235, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    for (const p of pings) {
      const age = Math.max(0, (now - p.t) / 1250);
      const rad = age * 520;
      const alpha = (1 - age) * 0.45;
      ctx.strokeStyle = theme === 'lumen'
        ? `rgba(191, 166, 224, ${alpha.toFixed(2)})`
        : theme === 'poop'
          ? `rgba(240, 210, 122, ${alpha.toFixed(2)})`
          : theme === 'trog'
            ? `rgba(253, 224, 71, ${alpha.toFixed(2)})`
            : `rgba(96, 165, 250, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  };
})();
