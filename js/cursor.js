(() => {
  const { $, mouse, reduce, fine } = Site;
  const cur = $('#cur');
  if (!cur || !fine) return;

  document.documentElement.classList.add('has-cur');

  const TARGETS = 'a,button,[data-cursor]';
  const NEAR = 80;
  const DOT = 10;
  const SWELL = 8;

  const S = (v = 0) => ({ v, vel: 0 });
  const morph = S();
  const g = {
    x: S(), y: S(), w: S(DOT), h: S(DOT),
    tl: S(DOT / 2), tr: S(DOT / 2), br: S(DOT / 2), bl: S(DOT / 2),
  };
  let hoverEl = null, lastEl = null, pressed = false, placed = false, lastT = 0;

  let prevW = '', prevH = '', prevRad = '', prevTx = '', prevP = '', prevRound = false, prevShow = false;

  function parseCorners(el) {
    if (el.dataset.corners) {
      const p = el.dataset.corners.trim().split(/\s+/).map(Number);
      if (p.length === 4 && p.every(n => !Number.isNaN(n))) return p;
    }
    if (el.dataset.radius != null) {
      const v = +el.dataset.radius;
      return [v, v, v, v];
    }
    return null;
  }

  let cachedTargets = [];
  function measureTargets() {
    cachedTargets = [...document.querySelectorAll(TARGETS)]
      .filter(el => !el.closest('.view:not(.active)'))
      .map(el => ({
        el,
        r: el.getBoundingClientRect(),
        pad: el.dataset.pad != null ? +el.dataset.pad : 8,
        round: el.dataset.cursor === 'round',
        corners: parseCorners(el),
      }))
      .filter(item => item.r.width > 0);
  }
  Site.refreshCursor = () => {
    hoverEl = null;
    lastEl = null;
    hoverRect = null;
    morph.v = 0;
    morph.vel = 0;
    requestAnimationFrame(measureTargets);
  };
  measureTargets();
  addEventListener('load', measureTargets);
  addEventListener('resize', measureTargets, { passive: true });
  addEventListener('scroll', measureTargets, { passive: true });
  setTimeout(measureTargets, 900);

  let hoverRect = null;

  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const t = e.target.closest(TARGETS);
    hoverEl = t;
    if (t) {
      lastEl = t;
      hoverRect = {
        r: t.getBoundingClientRect(),
        pad: t.dataset.pad != null ? +t.dataset.pad : 8,
        round: t.dataset.cursor === 'round',
        corners: parseCorners(t),
      };
    }
  }, { passive: true });
  addEventListener('pointerdown', () => { pressed = true; }, { passive: true });
  addEventListener('pointerup', () => { pressed = false; }, { passive: true });

  function spring(s, target, dt, w, z) {
    const n = dt > 0.005 ? Math.ceil(dt / (1 / 240)) : 1;
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      s.vel += (w * w * (target - s.v) - 2 * z * w * s.vel) * h;
      s.v += s.vel * h;
    }
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const clamp01 = t => Math.max(0, Math.min(1, t));

  function nearest() {
    let bestD = NEAR, px = mouse.x, py = mouse.y, found = false;
    for (let i = 0; i < cachedTargets.length; i++) {
      const r = cachedTargets[i].r;
      if (mouse.x < r.left - NEAR || mouse.x > r.right + NEAR || mouse.y < r.top - NEAR || mouse.y > r.bottom + NEAR) continue;
      const nx = Math.max(r.left, Math.min(mouse.x, r.right));
      const ny = Math.max(r.top, Math.min(mouse.y, r.bottom));
      const d = Math.hypot(mouse.x - nx, mouse.y - ny);
      if (d < bestD) { bestD = d; px = nx; py = ny; found = true; }
    }
    const q = found ? clamp01(1 - bestD / NEAR) : 0;
    return { q: ease(q), px, py };
  }

  function outlineOf(info) {
    const { r, pad, round, corners } = info;
    let w = r.width + pad * 2;
    let h = r.height + pad * 2;
    if (pressed) { w -= 6; h -= 6; }

    let tl = 0, tr = 0, br = 0, bl = 0;
    let hideBrackets = false;

    if (round) {
      tl = tr = br = bl = Math.min(w, h) * 0.5;
      hideBrackets = true;
    } else if (corners) {
      [tl, tr, br, bl] = corners;
      hideBrackets = true;
    }

    return {
      x: r.left + r.width * 0.5 + (mouse.x - (r.left + r.width * 0.5)) * 0.04,
      y: r.top + r.height * 0.5 + (mouse.y - (r.top + r.height * 0.5)) * 0.06,
      w, h, tl, tr, br, bl,
      hideBrackets,
    };
  }

  Site.cursorStep = now => {
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
    lastT = now;

    if (mouse.on !== prevShow) {
      prevShow = mouse.on;
      cur.classList.toggle('show', mouse.on);
    }
    if (!mouse.on) { placed = false; return; }

    const over = !!(hoverEl && hoverEl.isConnected);
    const n = over ? { q: 1, px: mouse.x, py: mouse.y } : nearest();
    const q = n.q;
    let size = DOT + SWELL * q;
    if (pressed) size *= 0.7;

    const hr = size * 0.5;
    const dot = {
      x: mouse.x + (n.px - mouse.x) * q * 0.28,
      y: mouse.y + (n.py - mouse.y) * q * 0.28,
      w: size, h: size,
      tl: hr, tr: hr, br: hr, bl: hr,
      hideBrackets: false,
    };

    if (!placed || reduce) {
      morph.v = over ? 1 : 0;
      morph.vel = 0;
    } else {
      spring(morph, over ? 1 : 0, dt, 20, 1);
    }

    const e = ease(clamp01(morph.v));
    const out = hoverRect && lastEl && lastEl.isConnected && e > 0.001 ? outlineOf(hoverRect) : dot;
    const tgt = {
      x: lerp(dot.x, out.x, e),
      y: lerp(dot.y, out.y, e),
      w: lerp(dot.w, out.w, e),
      h: lerp(dot.h, out.h, e),
      tl: lerp(dot.tl, out.tl, e),
      tr: lerp(dot.tr, out.tr, e),
      br: lerp(dot.br, out.br, e),
      bl: lerp(dot.bl, out.bl, e),
    };

    const isRound = !!out.hideBrackets;
    if (isRound !== prevRound) {
      prevRound = isRound;
      cur.classList.toggle('round', isRound);
    }

    if (!placed || reduce) {
      for (const k in g) { g[k].v = tgt[k]; g[k].vel = 0; }
      placed = true;
    } else {
      const wPos = lerp(90, 32, e);
      const wSize = lerp(60, 28, e);
      spring(g.x, tgt.x, dt, wPos, 1);
      spring(g.y, tgt.y, dt, wPos, 1);
      spring(g.w, tgt.w, dt, wSize, 0.95);
      spring(g.h, tgt.h, dt, wSize, 0.95);
      spring(g.tl, tgt.tl, dt, wSize, 1);
      spring(g.tr, tgt.tr, dt, wSize, 1);
      spring(g.br, tgt.br, dt, wSize, 1);
      spring(g.bl, tgt.bl, dt, wSize, 1);
    }

    const w = Math.max(4, g.w.v);
    const h = Math.max(4, g.h.v);
    const maxR = Math.min(w, h) * 0.5;

    const wStr = `${w.toFixed(1)}px`;
    const hStr = `${h.toFixed(1)}px`;
    if (wStr !== prevW) { prevW = wStr; cur.style.width = wStr; }
    if (hStr !== prevH) { prevH = hStr; cur.style.height = hStr; }

    const tl = Math.max(0, Math.min(g.tl.v, maxR)).toFixed(1);
    const tr = Math.max(0, Math.min(g.tr.v, maxR)).toFixed(1);
    const br = Math.max(0, Math.min(g.br.v, maxR)).toFixed(1);
    const bl = Math.max(0, Math.min(g.bl.v, maxR)).toFixed(1);
    const radStr = `${tl}px ${tr}px ${br}px ${bl}px`;
    if (radStr !== prevRad) { prevRad = radStr; cur.style.borderRadius = radStr; }

    const txStr = `translate3d(${(g.x.v - w * 0.5).toFixed(1)}px, ${(g.y.v - h * 0.5).toFixed(1)}px, 0)`;
    if (txStr !== prevTx) { prevTx = txStr; cur.style.transform = txStr; }

    const pStr = e.toFixed(2);
    if (pStr !== prevP) {
      prevP = pStr;
      cur.style.setProperty('--p', pStr);
      cur.style.setProperty('--c', pStr);
    }
  };
})();
