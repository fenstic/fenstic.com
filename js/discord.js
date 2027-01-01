(() => {
  const { $, UID } = Site;

  function render(d) {
    const u = d.discord_user || {};
    const anim = u.avatar && u.avatar.startsWith('a_');
    const av = $('#avatar');
    if (av) {
      av.src = u.avatar
        ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${anim ? 'gif' : 'png'}?size=160`
        : 'https://cdn.discordapp.com/embed/avatars/0.png';
    }

    const dn = $('#dn');
    if (dn) dn.textContent = u.global_name || u.display_name || u.username || 'fenstic';
    const un = $('#un');
    if (un) un.textContent = u.username ? '@' + u.username : '';
  }

  fetch(`https://api.lanyard.rest/v1/users/${UID}`)
    .then(r => r.json())
    .then(j => { if (j.success) render(j.data); })
    .catch(() => {});

  let ws, hb, retry = 1000;
  function connect() {
    try {
      ws = new WebSocket('wss://api.lanyard.rest/socket');
    } catch {
      return;
    }

    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.op === 1) {
        clearInterval(hb);
        hb = setInterval(() => ws.readyState === 1 && ws.send('{"op":3}'), m.d.heartbeat_interval);
        ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: UID } }));
      } else if (m.op === 0 && (m.t === 'INIT_STATE' || m.t === 'PRESENCE_UPDATE')) {
        render(m.d);
        retry = 1000;
      }
    };

    ws.onclose = () => {
      clearInterval(hb);
      setTimeout(connect, retry);
      retry = Math.min(retry * 2, 30000);
    };
  }
  connect();
})();
