const COLORS = {
  Bug: 0x3b82f6,
  Crash: 0xef4444,
  Suggestion: 0x9f82d4,
};

const ICONS = {
  'Lumen Lyrics': 'https://fenstic.com/images/lumen-icon.png',
  'The Ultimate Poop Mod': 'https://fenstic.com/images/poop-mod-icon.png',
  'Trog SMP 2.0': 'https://fenstic.com/images/trogcoin.png',
};

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  },
});

const clean = (v, max) => String(v || '').trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  const webhook = env.DISCORD_WEBHOOK_URL;
  if (!webhook) {
    return json({ error: 'Webhook is not configured.' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request body.' }, 400);
  }

  if (body.website) {
    return json({ ok: true }, 200);
  }

  const mod = clean(body.mod, 60) || 'Other';
  const type = ['Bug', 'Crash', 'Suggestion'].includes(body.type) ? body.type : 'Bug';
  const mc = clean(body.mc, 40) || 'Not specified';
  const loader = clean(body.loader, 60) || 'Not specified';
  const contact = clean(body.contact, 60);
  const title = clean(body.title, 140);
  const details = clean(body.body, 2500);

  if (!title) {
    return json({ error: 'Add a short summary first.' }, 400);
  }
  if (!details) {
    return json({ error: 'Add some details about the issue.' }, 400);
  }

  const fields = [
    { name: 'Mod', value: mod, inline: true },
    { name: 'Type', value: type, inline: true },
    { name: 'Minecraft', value: mc, inline: true },
    { name: 'Loader / Version', value: loader, inline: true },
  ];

  if (contact) {
    fields.push({ name: 'Contact', value: contact, inline: true });
  }

  const embed = {
    title: `[${type}] ${title}`,
    description: details,
    color: COLORS[type] || 0x2563eb,
    fields,
    timestamp: new Date().toISOString(),
    footer: { text: 'fenstic.com/mods/issues' },
  };

  if (ICONS[mod]) {
    embed.thumbnail = { url: ICONS[mod] };
  }

  const res = await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'Mod Issues',
      avatar_url: 'https://fenstic.com/logo.png',
      embeds: [embed],
    }),
  });

  if (!res.ok) {
    return json({ error: 'Could not deliver report right now.' }, 502);
  }

  return json({ ok: true }, 200);
}
