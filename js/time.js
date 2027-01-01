(() => {
  const { $ } = Site;
  const clockEl = $('#clock');
  const cdEl = $('#countdown');

  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Etc/GMT-2',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const TARGET = Date.parse('2027-01-20T00:00:00+02:00');
  const pad2 = n => String(n).padStart(2, '0');

  function updateCountdown() {
    if (!cdEl) return;
    const ms = TARGET - Date.now();
    if (ms <= 0) {
      cdEl.textContent = '00:00:00:00';
      return;
    }
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    cdEl.textContent = `${pad2(d)}:${pad2(h)}:${pad2(m)}:${pad2(s % 60)}`;
  }

  function tick() {
    if (clockEl) clockEl.textContent = fmt.format(new Date());
    updateCountdown();
  }

  setInterval(tick, 1000);
  tick();
})();
