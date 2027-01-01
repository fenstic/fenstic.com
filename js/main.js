(() => {
  const { mouse, touch } = Site;
  let lastNow = 0;

  function frame(now) {
    requestAnimationFrame(frame);

    const dt = lastNow ? Math.min(0.05, (now - lastNow) * 0.001) : 1 / 120;
    lastNow = now;

    const mLerp = 1 - Math.exp(-80 * dt);
    const tLerp = 1 - Math.exp(-48 * dt);
    const kLerp = 1 - Math.exp(-20 * dt);

    mouse.sx += (mouse.x - mouse.sx) * mLerp;
    mouse.sy += (mouse.y - mouse.sy) * mLerp;
    touch.sx += (touch.x - touch.sx) * tLerp;
    touch.sy += (touch.y - touch.sy) * tLerp;
    touch.k += ((touch.on ? 1 : 0) - touch.k) * kLerp;

    if (Site.drawBackground) Site.drawBackground(now);
    if (Site.nameStep) Site.nameStep(now, dt);
    if (Site.lumenStep) Site.lumenStep(now, dt);
    if (Site.cursorStep) Site.cursorStep(now);
  }

  requestAnimationFrame(frame);
})();
