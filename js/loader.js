(() => {
  const loader = document.getElementById('loader');
  const fill = document.getElementById('loaderFill');
  const root = document.documentElement;

  if (!loader) {
    root.classList.add('ready');
    setTimeout(() => window.Site && Site.triggerNameWave(0), 500);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    root.classList.add('ready');
    loader.remove();
    return;
  }

  const MIN = 780;
  const MAX = 2600;
  const t0 = performance.now();
  let finished = false;
  let rafId = 0;

  function tick(now) {
    if (finished) return;
    const p = Math.min(0.92, (now - t0) / MIN);
    if (fill) fill.style.transform = `scaleX(${p.toFixed(3)})`;
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const loaded = new Promise(r => {
    if (document.readyState === 'complete') r();
    else addEventListener('load', r, { once: true });
  });
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);

    if (fill) fill.style.transform = 'scaleX(1)';

    setTimeout(() => {
      root.classList.add('ready');
      loader.classList.add('leave');
      setTimeout(() => {
        if (window.Site && Site.triggerNameWave) Site.triggerNameWave(0);
      }, 480);
    }, 120);

    setTimeout(() => {
      loader.remove();
    }, 750);
  }

  Promise.all([loaded, fonts.catch(() => {})])
    .then(() => wait(Math.max(0, MIN - (performance.now() - t0))))
    .then(finish);
  setTimeout(finish, MAX);
})();
