(() => {
  const FENT_SVG = '<svg class="fent-mark" viewBox="247 269 538 486" aria-hidden="true"><path d="M344 454H698L647 563H466L375 755H247L344 454Z"/><path d="M358 424 416 303C428 277 443 269 471 269H785L734 378H501L479 424H358Z"/></svg>';
  const TROG_IMG = '<img class="proj-icon" src="trogcoin.png" alt="" aria-hidden="true">';
  const GIGA_IMG = '<img class="proj-img round" src="gigaquoter.jpg" alt="" aria-hidden="true">';
  const COPY_IMG = '<img class="proj-img" src="copy-icon.png" alt="" aria-hidden="true">';
  const M3E_IMG = '<img class="proj-img" src="m3e-icon.png" alt="" aria-hidden="true">';
  const BORIS_IMG = '<img class="proj-img" src="boris-icon.svg" alt="" aria-hidden="true">';
  const FENTSEX_IMG = '<img class="proj-img" src="fentsex-logo.svg" alt="" aria-hidden="true">';

  const PROJECTS = [
    {
      title: 'GigaQuoter',
      desc: 'Discord bot for quoting messages',
      url: 'https://discord.com/oauth2/authorize?client_id=1579620604003225750&permissions=8&integration_type=0&scope=bot',
      icon: GIGA_IMG,
      cat: 'Discord',
      langs: ['TypeScript', 'Node.js'],
    },
    {
      title: 'fentsex.com',
      desc: 'X links that embed with videos and photos in chat',
      url: 'https://fentsex.com',
      icon: FENTSEX_IMG,
      cat: 'Web',
      langs: ['HTML', 'CSS', 'JavaScript'],
    },
    {
      title: 'M3E New Page',
      desc: 'A quiet new-tab page with a clock and shortcuts',
      url: 'https://m3e.fent.rip',
      icon: M3E_IMG,
      cat: 'Web',
      langs: ['HTML', 'CSS', 'JavaScript'],
    },
    {
      title: 'TrogSMP',
      desc: 'Minecraft SMP run for YouTuber Troglodyte',
      url: 'https://trog.fenstic.com/',
      icon: TROG_IMG,
      cat: 'Minecraft',
      langs: ['Java'],
    },
    {
      title: 'fent',
      desc: 'A Discord bot for profiles, rep, duels and badges',
      url: 'https://fent.rip',
      icon: FENT_SVG,
      cat: 'Discord',
      langs: ['TypeScript', 'JavaScript', 'Node.js'],
    },
    {
      title: 'boris.plus',
      desc: 'Previous personal website with source code and dotfiles',
      url: 'https://boris.plus',
      icon: BORIS_IMG,
      cat: 'Web',
      langs: ['HTML', 'CSS', 'JavaScript'],
    },
    {
      title: 'Copy!',
      desc: 'Visual feedback for keyboard shortcuts on Windows',
      url: 'https://apps.microsoft.com/detail/xp8k4j7b5tj8zb',
      icon: COPY_IMG,
      cat: 'Windows',
      langs: ['C#', '.NET'],
    },
  ];

  const grid = document.getElementById('projGrid');

  function splitRows(count) {
    if (count <= 3) return [count];
    if (count <= 8) {
      const top = Math.ceil(count / 2);
      return [top, count - top];
    }
    const per = Math.ceil(count / 3);
    const r1 = per;
    const r2 = Math.min(per, count - r1);
    const r3 = count - r1 - r2;
    return [r1, r2, r3].filter(Boolean);
  }

  function renderProjects() {
    if (!grid) return;
    const icons = (window.Site && Site.ICONS) || {};
    const items = PROJECTS;
    const rowSizes = splitRows(items.length);
    const totalRows = rowSizes.length;

    grid.classList.toggle('single-row', totalRows === 1);

    const frag = document.createDocumentFragment();
    let idx = 0;

    rowSizes.forEach((size, row) => {
      const span = Math.round(12 / size);
      const isLastRow = row === totalRows - 1;

      for (let col = 0; col < size; col++) {
        const p = items[idx];
        const li = document.createElement('li');
        li.className = 'p2-cell';
        li.style.setProperty('--i', idx);
        li.style.setProperty('--span', String(span));

        const isLastCol = col === size - 1;
        if (isLastCol) li.classList.add('end-col');
        if (isLastRow) li.classList.add('end-row');

        const tl = row === 0 && col === 0 ? 20 : 0;
        const tr = row === 0 && isLastCol ? 20 : 0;
        const br = isLastRow && isLastCol ? 20 : 0;
        const bl = isLastRow && col === 0 ? 20 : 0;

        const langHtml = (p.langs || []).map(l => {
          const svg = icons[l.toLowerCase()] || '';
          return `<span class="p2-tag" title="${l}">${svg}<span>${l}</span></span>`;
        }).join('');

        const a = document.createElement('a');
        a.className = 'p2-cell-link';
        a.href = p.url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.dataset.pad = '3';
        a.dataset.corners = `${tl} ${tr} ${br} ${bl}`;
        a.innerHTML = `<span class="p2-cell-top"><span class="p2-cell-title">${p.icon || ''}${p.title}</span><iconify-icon class="p2-arr" icon="ph:arrow-up-right-bold" width="16" height="16" aria-hidden="true"></iconify-icon></span><span class="p2-cell-desc">${p.desc}</span><span class="p2-cell-foot"><span class="p2-cell-cat">${p.cat}</span><span class="p2-cell-langs">${langHtml}</span></span>`;

        li.append(a);
        frag.append(li);
        idx++;
      }
    });

    grid.replaceChildren(frag);
  }

  renderProjects();

  const ORDER = ['home', 'projects', 'mods'];
  const triggers = [...document.querySelectorAll('[data-tab]')];
  const dots = [...document.querySelectorAll('.page-dot')];
  const views = [...document.querySelectorAll('.view')];
  let current = 'home';
  let locked = false;

  function setTab(name, animate = true) {
    if (!ORDER.includes(name)) return;
    if (name === current && animate) return;
    if (animate && locked) return;

    const prev = current;
    const prevIdx = ORDER.indexOf(prev);
    const nextIdx = ORDER.indexOf(name);
    const dir = nextIdx >= prevIdx ? 1 : -1;
    current = name;

    if (animate) {
      locked = true;
      setTimeout(() => { locked = false; }, 920);
    }

    dots.forEach(d => {
      const on = d.dataset.tab === name;
      d.classList.toggle('active', on);
      if (on) d.setAttribute('aria-current', 'page');
      else d.removeAttribute('aria-current');
    });

    views.forEach(v => {
      const vIdx = ORDER.indexOf(v.dataset.view);
      const isNext = v.dataset.view === name;
      const isPrev = v.dataset.view === prev;
      v.classList.remove('exiting', 'before', 'after');
      if (isNext) {
        v.classList.add('active');
        v.setAttribute('aria-hidden', 'false');
      } else {
        v.classList.remove('active');
        v.classList.add(vIdx < nextIdx ? 'before' : 'after');
        v.setAttribute('aria-hidden', 'true');
        if (animate && isPrev) {
          v.classList.add('exiting');
          setTimeout(() => v.classList.remove('exiting'), 900);
        }
      }
    });

    if (animate && window.Site && Site.triggerWarp) {
      Site.triggerWarp(dir);
    }

    const nextUrl = name === 'home' ? location.pathname + location.search : `#${name}`;
    history.replaceState(null, '', nextUrl);

    if (animate && innerWidth <= 920) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    if (window.Site && Site.refreshCursor) {
      Site.refreshCursor();
      setTimeout(() => Site.refreshCursor(), 380);
    }
  }

  function step(delta) {
    const idx = ORDER.indexOf(current);
    const next = ORDER[idx + delta];
    if (next) setTab(next, true);
  }

  triggers.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.blur();
      setTab(btn.dataset.tab, true);
    });
  });

  addEventListener('wheel', e => {
    if (locked || innerWidth <= 920) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 18) return;
    step(d > 0 ? 1 : -1);
  }, { passive: true });

  let touchX = 0, touchY = 0;
  addEventListener('touchstart', e => {
    if (e.touches[0]) {
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }
  }, { passive: true });
  addEventListener('touchend', e => {
    if (locked || !e.changedTouches[0]) return;
    const dx = touchX - e.changedTouches[0].clientX;
    const dy = touchY - e.changedTouches[0].clientY;
    if (innerWidth <= 920) {
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        step(dx > 0 ? 1 : -1);
      }
      return;
    }
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (d > 48) step(1);
    else if (d < -48) step(-1);
  }, { passive: true });

  addEventListener('keydown', e => {
    if (locked) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
      step(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      step(-1);
    } else if (e.key === 'Escape' && current !== 'home') {
      setTab('home', true);
    }
  });

  const initial = location.hash.slice(1);
  setTab(ORDER.includes(initial) ? initial : 'home', false);
})();
