(() => {
  const TROG_CID = 'UCbdciT4-PG20O0TLli6nwDg';

  const WORKED_WITH = [
    {
      name: 'Troglodyte',
      url: 'https://www.youtube.com/@troglodyte480',
      avatar: 'https://yt3.googleusercontent.com/ytc/AIdro_l-BG7d9E6L9I5UzGqnILK9VBRkj7hTmzFF3tFannYvUA=s900-c-k-c0x00ffffff-no-rj',
      fallbackAvatar: 'trog-avatar.jpg',
      subId: 'trogSubs',
      sub: '177K subscribers',
      desc: 'Made a few Minecraft mods for him',
      links: [
        {
          type: 'video',
          label: 'Video',
          url: 'https://www.youtube.com/watch?v=swWIejLTwuM',
          title: 'Beating Minecraft As Tom Pearl',
          author: 'Troglodyte',
          views: 49378,
          likes: 1402,
        },
      ],
    },
    {
      name: 'XDan',
      url: 'https://xdan.cc/',
      avatar: 'xdan-icon.png',
      sub: 'xdan.cc',
      desc: 'Worked together on a few projects',
      links: [
        {
          type: 'page',
          label: 'ReBreak',
          url: 'https://xdan.cc/rebreak/',
          title: 'RE//BREAK | Rhythm FPS by STANCE',
          desc: 'Fast-paced, music-driven arena shooter where rhythm and movement define the killzone.',
          fallbackImg: 'https://xdan.cc/i/og-default.png',
        },
        {
          type: 'page',
          label: 'Fontify',
          url: 'https://xdan.cc/fontify/',
          title: 'Fontify | Your web, your type',
          desc: 'Change website fonts with Google Fonts, custom font files and per-site exceptions.',
          fallbackImg: 'https://xdan.cc/i/og-default.png',
        },
        {
          type: 'page',
          label: 'nt',
          url: 'https://nt.xdan.cc/',
          title: 'New tab',
          desc: 'Minimal custom new-tab page by XDan.',
        },
      ],
    },
  ];

  const bar = document.getElementById('workedBar');
  const pop = document.getElementById('linkPreview');
  const mediaEl = document.getElementById('previewMedia');
  const imgEl = document.getElementById('previewImg');
  const playEl = document.getElementById('previewPlay');
  const titleEl = document.getElementById('previewTitle');
  const descEl = document.getElementById('previewDesc');
  const metaEl = document.getElementById('previewMeta');

  const cache = new Map();
  let activeUrl = null;
  let hideTimer = 0;

  const fmtCompact = n => {
    if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
    return String(Math.round(n));
  };

  const ytId = url => {
    const m = url.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : null;
  };

  const hostOf = url => {
    try {
      const u = new URL(url);
      return (u.host + u.pathname).replace(/\/$/, '');
    } catch {
      return url;
    }
  };

  function renderWorkedBar() {
    if (!bar) return;
    const frag = document.createDocumentFragment();

    for (const person of WORKED_WITH) {
      const slot = document.createElement('div');
      slot.className = 'p2-w-slot';

      const avLink = document.createElement('a');
      avLink.className = 'p2-w-av';
      avLink.href = person.url;
      avLink.target = '_blank';
      avLink.rel = 'noopener';
      avLink.dataset.cursor = 'round';
      avLink.dataset.pad = '8';
      avLink.setAttribute('aria-label', person.name);
      const img = document.createElement('img');
      img.src = person.avatar;
      img.alt = person.name;
      if (person.fallbackAvatar) {
        img.onerror = () => { img.src = person.fallbackAvatar; };
      }
      avLink.innerHTML = '<span class="av-ring" aria-hidden="true"></span>';
      avLink.append(img);

      const info = document.createElement('div');
      info.className = 'p2-w-info';
      const subAttr = person.subId ? ` id="${person.subId}"` : '';
      info.innerHTML = `<div class="p2-w-top"><a class="p2-w-name" data-pad="4" href="${person.url}" target="_blank" rel="noopener"><span>${person.name}</span><iconify-icon class="p2-arr" icon="ph:arrow-up-right-bold" width="13" height="13" aria-hidden="true"></iconify-icon></a><span class="p2-w-sub"${subAttr}>${person.sub}</span></div><span class="p2-w-desc">${person.desc}</span>`;

      const acts = document.createElement('div');
      acts.className = 'p2-w-acts';

      for (const link of person.links) {
        const a = document.createElement('a');
        a.className = 'p2-w-btn';
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.dataset.pad = '4';
        a.dataset.radius = '18';

        if (link.type === 'video') {
          a.innerHTML = `<iconify-icon icon="ph:play-fill" width="11" height="11" aria-hidden="true"></iconify-icon><span>${link.label}</span>`;
        } else {
          a.innerHTML = `<span>${link.label}</span><iconify-icon icon="ph:arrow-up-right-bold" width="11" height="11" aria-hidden="true"></iconify-icon>`;
        }

        a.addEventListener('pointerenter', () => showPreview(a, link));
        a.addEventListener('pointerleave', scheduleHide);
        a.addEventListener('focus', () => showPreview(a, link));
        a.addEventListener('blur', scheduleHide);
        acts.append(a);
      }

      slot.append(avLink, info, acts);
      frag.append(slot);
    }

    bar.replaceChildren(frag);
    if (window.Site && Site.refreshCursor) Site.refreshCursor();
  }

  function applyPreviewData(link, data) {
    if (!pop || activeUrl !== link.url) return;
    const isVideo = link.type === 'video';

    playEl.hidden = !isVideo;
    mediaEl.classList.toggle('is-video', isVideo);

    const imgUrl = data.image || (!data.pending ? link.fallbackImg : '') || '';
    if (imgUrl) {
      mediaEl.classList.add('loading');
      imgEl.onload = () => mediaEl.classList.remove('loading');
      imgEl.onerror = () => {
        if (link.fallbackImg && imgEl.src !== link.fallbackImg) {
          imgEl.src = link.fallbackImg;
        } else {
          mediaEl.classList.remove('loading');
        }
      };
      if (imgEl.src !== imgUrl) imgEl.src = imgUrl;
      else if (imgEl.complete) mediaEl.classList.remove('loading');
      mediaEl.hidden = false;
    } else if (data.pending) {
      imgEl.removeAttribute('src');
      mediaEl.classList.add('loading');
      mediaEl.hidden = false;
    } else {
      mediaEl.hidden = true;
    }

    titleEl.textContent = data.title || link.title || link.label;

    if (isVideo) {
      descEl.hidden = true;
      const parts = [];
      if (data.views) parts.push(`<span><iconify-icon icon="ph:eye-bold" width="12" height="12"></iconify-icon>${fmtCompact(data.views)} views</span>`);
      if (data.likes) parts.push(`<span><iconify-icon icon="ph:thumbs-up-bold" width="12" height="12"></iconify-icon>${fmtCompact(data.likes)}</span>`);
      if (data.author) parts.push(`<span>${data.author}</span>`);
      metaEl.innerHTML = parts.join('<i class="p-sep">·</i>');
      metaEl.hidden = parts.length === 0;
    } else {
      const d = data.desc || link.desc || '';
      descEl.textContent = d;
      descEl.hidden = !d;
      metaEl.innerHTML = `<span>${hostOf(link.url)}</span>`;
      metaEl.hidden = false;
    }
  }

  async function loadMetadata(link) {
    if (cache.has(link.url)) return cache.get(link.url);

    if (link.type === 'video') {
      const id = ytId(link.url);
      const entry = {
        title: link.title || link.label,
        author: link.author || 'YouTube',
        views: link.views || 0,
        likes: link.likes || 0,
        image: id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : '',
      };
      cache.set(link.url, entry);

      const tasks = [
        fetch(`https://noembed.com/embed?url=${encodeURIComponent(link.url)}`)
          .then(r => r.json())
          .then(j => {
            if (j?.title) entry.title = j.title;
            if (j?.author_name) entry.author = j.author_name;
          })
          .catch(() => {}),
      ];

      if (id) {
        tasks.push(
          fetch(`https://api.socialcounts.org/youtube-video-live-view-count/${id}`)
            .then(r => r.json())
            .then(j => {
              const v = j?.counters?.api?.viewCount || j?.counters?.estimation?.viewCount;
              const l = j?.counters?.api?.likeCount || j?.counters?.estimation?.likeCount;
              if (v) entry.views = v;
              if (l) entry.likes = l;
            })
            .catch(() => {})
        );
      }

      Promise.all(tasks).then(() => applyPreviewData(link, entry));
      return entry;
    }

    const entry = {
      title: link.title || link.label,
      desc: link.desc || '',
      image: '',
      pending: true,
    };
    cache.set(link.url, entry);

    fetch(`https://api.microlink.io/?url=${encodeURIComponent(link.url)}&screenshot=true`)
      .then(r => r.json())
      .then(j => {
        entry.pending = false;
        const d = j?.data;
        if (d) {
          if (d.title) entry.title = d.title;
          if (d.description) entry.desc = d.description;
          if (d.screenshot?.url) entry.image = d.screenshot.url;
          else if (d.image?.url) entry.image = d.image.url;
        }
        applyPreviewData(link, entry);
      })
      .catch(() => {
        entry.pending = false;
        applyPreviewData(link, entry);
      });

    return entry;
  }

  function positionPop(anchor) {
    if (!pop) return;
    const r = anchor.getBoundingClientRect();
    const w = 304;
    const pad = 14;
    const cx = r.left + r.width * 0.5;
    const left = Math.max(pad, Math.min(innerWidth - w - pad, cx - w * 0.5));
    const bottom = innerHeight - r.top + 12;
    pop.style.left = `${left.toFixed(1)}px`;
    pop.style.bottom = `${bottom.toFixed(1)}px`;
  }

  function showPreview(anchor, link) {
    if (!pop || Site.coarse) return;
    clearTimeout(hideTimer);
    activeUrl = link.url;
    positionPop(anchor);
    loadMetadata(link).then(data => applyPreviewData(link, data));
    pop.classList.add('show');
    pop.setAttribute('aria-hidden', 'false');
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      activeUrl = null;
      if (pop) {
        pop.classList.remove('show');
        pop.setAttribute('aria-hidden', 'true');
      }
    }, 90);
  }

  addEventListener('wheel', scheduleHide, { passive: true });
  addEventListener('keydown', scheduleHide, { passive: true });

  renderWorkedBar();

  const subEl = document.getElementById('trogSubs');
  if (subEl) {
    const fmtSubs = n => {
      if (n >= 1e6) return `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M subscribers`;
      if (n >= 1e3) return `${Math.round(n / 1e3)}K subscribers`;
      return `${n} subscribers`;
    };
    fetch(`https://api.socialcounts.org/youtube-live-subscriber-count/${TROG_CID}`)
      .then(r => r.json())
      .then(j => {
        const count = j?.counters?.api?.subscriberCount || j?.counters?.estimation?.subscriberCount;
        if (count) subEl.textContent = fmtSubs(count);
      })
      .catch(() => {});
  }

  for (const person of WORKED_WITH) {
    for (const link of person.links) {
      if (link.type === 'video') loadMetadata(link);
    }
  }
})();
