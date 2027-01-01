(() => {
  const { $, mouse, touch, coarse, reduce } = Site;
  const nameEl = $('#heroName');
  const stageEl = $('#nameStage');
  const quoteEl = $('#heroQuote');

  if (quoteEl) {
    let idx = 0;
    const lines = [...quoteEl.querySelectorAll('.q-line')];
    if (lines.length) {
      lines.forEach(line => {
        const words = line.textContent.trim().split(/\s+/).map(w => {
          const s = document.createElement('span');
          s.className = 'q-word';
          s.textContent = w;
          s.style.setProperty('--w', idx++);
          return s;
        });
        line.replaceChildren(...words);
      });
    }
  }

  if (!nameEl) return;

  const ownerView = nameEl.closest('.view');
  const text = nameEl.textContent.trim();
  const glyphs = [...text].map((ch, i) => {
    const s = document.createElement('span');
    if (ch === ' ') {
      s.className = 'glyph space';
      s.innerHTML = '&nbsp;';
    } else {
      s.className = 'glyph';
      s.textContent = ch;
    }
    s.setAttribute('aria-hidden', 'true');
    s.style.setProperty('--i', i);
    return s;
  });
  nameEl.replaceChildren(...glyphs);

  let centers = glyphs.map(() => ({ cx: 0, cy: 0 }));
  function measureGlyphs() {
    centers = glyphs.map(el => {
      const r = el.getBoundingClientRect();
      return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
    });
  }

  addEventListener('resize', measureGlyphs, { passive: true });
  addEventListener('load', measureGlyphs, { once: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureGlyphs);
  }
  setTimeout(measureGlyphs, 300);

  const state = glyphs.map(() => ({
    w: 320,
    d: 100,
    r: 0,
    sl: 0,
    y: 0,
    c: 0,
    dirty: false,
    fvs: '',
    ty: '',
    col: '',
    sh: '',
  }));

  const waves = [];

  Site.triggerNameWave = (originIdx = 0) => {
    if (reduce) return;
    measureGlyphs();
    waves.push({ origin: originIdx, t: performance.now() });
    if (waves.length > 4) waves.shift();
  };

  const theme = document.documentElement.dataset.theme || '';
  const hiR = theme === 'lumen' ? 191 : theme === 'poop' ? 240 : theme === 'trog' ? 253 : 96;
  const hiG = theme === 'lumen' ? 166 : theme === 'poop' ? 210 : theme === 'trog' ? 224 : 165;
  const hiB = theme === 'lumen' ? 224 : theme === 'poop' ? 122 : theme === 'trog' ? 71 : 255;
  const glowRgb = theme === 'lumen' ? '157, 126, 230' : theme === 'poop' ? '229, 185, 78' : theme === 'trog' ? '250, 204, 21' : '59, 130, 246';

  if (stageEl) {
    stageEl.addEventListener('click', e => {
      const targetGlyph = e.target.closest('.glyph');
      const idx = targetGlyph ? glyphs.indexOf(targetGlyph) : Math.floor(glyphs.length / 2);
      Site.triggerNameWave(idx >= 0 ? idx : 0);
      Site.emitPing(e.clientX, e.clientY);
    });
  }

  Site.nameStep = (now, dt = 1 / 60) => {
    if (ownerView && !ownerView.classList.contains('active')) return;

    for (let i = waves.length - 1; i >= 0; i--) {
      if (now - waves[i].t > 1400) waves.splice(i, 1);
    }

    const kLerp = 1 - Math.exp(-32 * dt);
    const yLerp = 1 - Math.exp(-34 * dt);

    let px = null, py = null, reach = 320;
    if (mouse.on && !coarse) {
      px = mouse.sx;
      py = mouse.sy;
    } else if (coarse && touch.on) {
      px = touch.sx;
      py = touch.sy;
      reach = 200;
    }

    if (px !== null && centers[0].cx === 0) measureGlyphs();

    for (let i = 0; i < glyphs.length; i++) {
      let t = 0;
      if (px !== null) {
        const c = centers[i];
        const dx = px - c.cx;
        const dy = py - c.cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          t = 1 - Math.sqrt(d2) / reach;
          t = t * t * (3 - 2 * t);
        }
      }

      let waveBoost = 0;
      for (let wi = 0; wi < waves.length; wi++) {
        const w = waves[wi];
        const age = (now - w.t) * 0.001;
        const local = age - Math.abs(i - w.origin) * 0.075;
        if (local > 0 && local < 0.85) {
          const env = Math.sin((local / 0.85) * Math.PI);
          if (env > waveBoost) waveBoost = env;
        }
      }

      const energy = Math.min(1.25, t + waveBoost * 0.95);
      const s = state[i];

      const tw = 320 + energy * 560;
      const td = 100 + (coarse ? 0 : energy * 24);
      const tr = energy * 95;
      const tsl = -energy * 8;
      const ty = -energy * 8;
      const tc = Math.min(1, energy);

      const settled =
        Math.abs(tw - s.w) < 0.5 &&
        Math.abs(td - s.d) < 0.2 &&
        Math.abs(tr - s.r) < 0.5 &&
        Math.abs(ty - s.y) < 0.06 &&
        Math.abs(tc - s.c) < 0.008;

      if (settled && !s.dirty) continue;

      s.w += (tw - s.w) * kLerp;
      s.d += (td - s.d) * kLerp;
      s.r += (tr - s.r) * kLerp;
      s.sl += (tsl - s.sl) * kLerp;
      s.y += (ty - s.y) * yLerp;
      s.c += (tc - s.c) * kLerp;
      s.dirty = !settled;

      const el = glyphs[i];
      const qw = Math.round(s.w / 8) * 8;
      const qd = Math.round(s.d / 2) * 2;
      const qr = Math.round(s.r / 6) * 6;
      const qsl = Math.round(s.sl * 2) * 0.5;
      const fvs = `"wght" ${qw}, "wdth" ${qd}, "ROND" ${qr}, "slnt" ${qsl}, "opsz" 144`;
      if (fvs !== s.fvs) {
        s.fvs = fvs;
        el.style.fontVariationSettings = fvs;
      }

      const tyStr = `translate3d(0, ${s.y.toFixed(1)}px, 0)`;
      if (tyStr !== s.ty) {
        s.ty = tyStr;
        el.style.transform = tyStr;
      }

      if (s.c > 0.03) {
        const qc = Math.round(s.c * 16) / 16;
        const rCol = Math.round(255 - (255 - hiR) * qc);
        const gCol = Math.round(255 - (255 - hiG) * qc);
        const bCol = Math.round(255 - (255 - hiB) * qc);
        const colStr = `rgb(${rCol}, ${gCol}, ${bCol})`;
        if (colStr !== s.col) {
          s.col = colStr;
          el.style.color = colStr;
        }
        const qg = Math.round(s.c * 6) / 6;
        const shStr = qg > 0 ? `0 0 ${(qg * 18).toFixed(0)}px rgba(${glowRgb}, ${(qg * 0.45).toFixed(2)})` : '';
        if (shStr !== s.sh) {
          s.sh = shStr;
          el.style.textShadow = shStr;
        }
      } else {
        if (s.col !== '') { s.col = ''; el.style.color = ''; }
        if (s.sh !== '') { s.sh = ''; el.style.textShadow = ''; }
      }
    }
  };
})();
