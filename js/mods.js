(() => {
  const MODS = [
    {
      slug: 'lumen-lyrics',
      name: 'Lumen Lyrics',
      tagline: 'Floating lyrics, cover art, and Windows Spotify controls.',
      desc: 'Floating lyrics, cover art, and Windows Spotify controls.',
      icon: 'images/lumen-icon.png',
      tags: ['Fabric', 'Client', '26.3'],
      status: 'v1.0.0',
      downloadUrl: 'lumen-lyrics/lumen-lyrics-1.0.0.jar',
      sourceUrl: '',
    },
    {
      slug: 'the-ultimate-poop-mod',
      name: 'The Ultimate Poop Mod',
      tagline: 'Eat poop to beat the Poop Boss in the Poop Dimension.',
      desc: 'Eat poop to power up, enter the Poop Dimension, and take down the Poop Boss.',
      icon: 'images/poop-mod-icon.png',
      pixel: true,
      tags: ['Fabric', '1.21.1', 'Boss'],
      status: 'Minecraft mod',
      downloadUrl: 'https://www.youtube.com/watch?v=swWIejLTwuM',
      sourceUrl: '',
    },
    {
      slug: 'trogsmp',
      name: 'Trog SMP 2.0',
      tagline: 'Server-side core mod for Trog SMP 2.0.',
      desc: 'Economy, shop, auction house, stocks, clans, quests, jobs, casino, cosmetics and more.',
      icon: 'images/trogcoin.png',
      pixel: true,
      tags: ['Fabric', 'Server', '26.3'],
      status: 'v2.10.0',
      downloadUrl: 'https://trog.fenstic.com/',
      sourceUrl: '',
    },
  ];

  const root = document.documentElement.dataset.root || '';
  const asset = p => (root ? `${root}${p}` : p);

  const grid = document.getElementById('modsGrid');
  if (grid) {
    const cols = Math.min(3, MODS.length);
    const rows = Math.ceil(MODS.length / cols);
    grid.style.setProperty('--cols', String(cols));
    grid.classList.toggle('multi', MODS.length > 1);

    const icons = (window.Site && Site.ICONS) || {};
    const javaSvg = icons.java || '';
    const frag = document.createDocumentFragment();

    MODS.forEach((m, i) => {
      const li = document.createElement('li');
      li.className = 'mod-card';

      const row = Math.floor(i / cols);
      const col = i % cols;
      const isLastRow = row === rows - 1;
      const isLastCol = col === cols - 1 || i === MODS.length - 1;
      if (isLastCol) li.classList.add('end-col');
      if (isLastRow) li.classList.add('end-row');

      const tl = row === 0 && col === 0 ? 21 : 0;
      const tr = row === 0 && col === cols - 1 ? 21 : 0;
      const br = isLastRow && col === cols - 1 ? 21 : 0;
      const bl = isLastRow && col === 0 ? 21 : 0;

      const pillsHtml = (m.tags || []).map((t, ti) => `<span class="mod-pill" data-mod="${m.slug}" data-tag-i="${ti}">${t}</span>`).join('');
      const iconCls = m.pixel ? 'mod-card-icon pixel' : 'mod-card-icon';

      const a = document.createElement('a');
      a.className = 'mod-card-link';
      a.href = root ? `${m.slug}/` : `mods/${m.slug}/`;
      a.dataset.pad = '3';
      a.dataset.corners = `${tl} ${tr} ${br} ${bl}`;
      a.innerHTML = `<div class="mod-card-head"><div class="mod-card-id"><img class="${iconCls}" src="${asset(m.icon)}" alt="${m.name}"><div class="mod-card-meta"><span class="mod-card-title">${m.name}</span><span class="mod-card-sub" data-mod-status="${m.slug}">${m.status}</span></div></div><iconify-icon class="p2-arr" icon="ph:arrow-right-bold" width="18" height="18" aria-hidden="true"></iconify-icon></div><span class="mod-card-desc">${m.desc}</span><div class="mod-card-foot"><div class="mod-pills">${pillsHtml}</div><span class="p2-tag" title="Java">${javaSvg}<span>Java</span></span></div>`;

      li.append(a);
      frag.append(li);
    });

    grid.replaceChildren(frag);
    if (window.Site && Site.refreshCursor) Site.refreshCursor();
  }

  const lumenStage = document.getElementById('lumenStage');
  if (lumenStage) {
    const WORDS_URL = 'https://lyricsplus.binimum.org/v2/lyrics/get?title=POWER&artist=Kanye%20West&duration=292';
    const LRCLIB_ID = 773132;
    const YT_ID = 'k8JflBNovLE';
    const DURATION_MS = 292093;

    const viewport = document.getElementById('lumenViewport');
    const track = document.getElementById('lumenTrack');
    const playBtn = document.getElementById('lumenPlayBtn');
    const toggleBtn = document.getElementById('lumenToggle');

    let rows = [];
    let started = false;
    let playing = false;
    let posMs = 0;
    let activeIdx = 0;

    let trackY = 0;
    let targetY = 0;
    let yInit = false;

    let ytPlayer = null;
    let ytReady = false;
    let ytFailed = false;
    let pendingPlay = false;

    const parseLrcFallback = lrc => {
      const rawLines = [];
      for (const raw of (lrc || '').split('\n')) {
        const m = raw.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
        if (!m) continue;
        const text = m[3].trim();
        if (!text) continue;
        const t = (parseInt(m[1], 10) * 60 + parseFloat(m[2])) * 1000;
        rawLines.push({ t, text });
      }
      rawLines.sort((a, b) => a.t - b.t);
      return rawLines.map((line, i) => {
        const nextT = rawLines[i + 1] ? rawLines[i + 1].t : line.t + 3600;
        const dur = Math.max(1200, Math.min((nextT - line.t) * 0.9, 4600));
        const tokens = line.text.split(/\s+/).filter(Boolean);
        const weights = tokens.map(w => w.length + 1.4);
        const sumW = weights.reduce((a, b) => a + b, 0) || 1;
        let acc = 0;
        const words = tokens.map((word, wi) => {
          const startMs = line.t + (acc / sumW) * dur;
          acc += weights[wi];
          const endMs = line.t + (acc / sumW) * dur;
          return { text: word, space: wi < tokens.length - 1, startMs, endMs };
        });
        return { t: line.t, endMs: line.t + dur, words };
      });
    };

    const parseWordSync = data => {
      if (!data || !Array.isArray(data.lyrics) || !data.lyrics.length) return [];
      const out = [];
      for (const line of data.lyrics) {
        const syls = Array.isArray(line.syllabus) ? line.syllabus : [];
        if (!syls.length) continue;
        const words = [];
        for (let i = 0; i < syls.length; i++) {
          const s = syls[i];
          const raw = s.text || '';
          const clean = raw.trim();
          if (!clean) continue;
          const startMs = Number(s.time) || 0;
          const dur = Math.max(70, Number(s.duration) || 180);
          words.push({
            text: clean,
            space: /\s$/.test(raw) && i < syls.length - 1,
            startMs,
            endMs: startMs + dur,
          });
        }
        if (!words.length) continue;
        const t = Number(line.time) || words[0].startMs;
        const endMs = Math.max(t + (Number(line.duration) || 0), words[words.length - 1].endMs);
        out.push({ t, endMs, words });
      }
      return out.sort((a, b) => a.t - b.t);
    };

    function computeTargetY(idx) {
      if (!viewport || !rows[idx]) return 0;
      const el = rows[idx].el;
      const center = el.offsetTop + el.offsetHeight * 0.5;
      return viewport.clientHeight * 0.5 - center;
    }

    function applyRowStates(idx) {
      for (let i = 0; i < rows.length; i++) {
        const d = i - idx;
        const st = d === 0 ? 'active' : d === -1 ? 'prev' : d === 1 ? 'next' : 'far';
        rows[i].el.dataset.state = st;
        if (i < idx) {
          for (const w of rows[i].words) {
            if (w.p !== 1) {
              w.p = 1;
              w.el.style.setProperty('--p', '1');
            }
          }
        } else if (i > idx) {
          for (const w of rows[i].words) {
            if (w.p !== 0) {
              w.p = 0;
              w.el.style.setProperty('--p', '0');
            }
          }
        }
      }
      targetY = computeTargetY(idx);
      if (!yInit && track) {
        trackY = targetY;
        track.style.transform = `translate3d(0, ${trackY.toFixed(2)}px, 0)`;
        yInit = true;
      }
    }

    function buildRows(parsedLines) {
      if (!track || !parsedLines.length) return;
      const frag = document.createDocumentFragment();

      rows = parsedLines.map(line => {
        const div = document.createElement('div');
        div.className = 'll-row';
        const words = line.words.map(w => {
          const span = document.createElement('span');
          span.className = w.space ? 'll-w sp' : 'll-w';
          span.textContent = w.text;
          div.append(span);
          return { el: span, startMs: w.startMs, endMs: w.endMs, p: 0 };
        });
        frag.append(div);
        return { el: div, t: line.t, endMs: line.endMs, words };
      });

      track.replaceChildren(frag);
      yInit = false;

      const teaserIdx = rows.findIndex(r => r.words.length >= 6);
      const initIdx = started ? activeRowFor(posMs) : (teaserIdx >= 0 ? teaserIdx : 0);
      activeIdx = initIdx;
      applyRowStates(initIdx);
      if (!started && rows[initIdx]) {
        rows[initIdx].words.forEach((w, wi) => {
          const p = wi < 3 ? 1 : wi === 3 ? 0.5 : 0;
          w.p = p;
          w.el.style.setProperty('--p', String(p));
        });
      }
    }

    addEventListener('resize', () => {
      if (rows.length) targetY = computeTargetY(activeIdx);
    }, { passive: true });

    function activeRowFor(ms) {
      let idx = 0;
      for (let i = 0; i < rows.length; i++) {
        const lead = i > 0 && ms >= rows[i - 1].endMs - 60 ? 110 : 0;
        if (ms >= rows[i].t - lead) idx = i;
        else break;
      }
      return idx;
    }

    function updateToggleUi() {
      if (!toggleBtn) return;
      toggleBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      toggleBtn.innerHTML = playing
        ? '<iconify-icon icon="ph:pause-fill" width="11" height="11" aria-hidden="true"></iconify-icon><span>Pause</span>'
        : '<iconify-icon icon="ph:play-fill" width="11" height="11" aria-hidden="true"></iconify-icon><span>Play</span>';
    }

    function beginPlayback() {
      started = true;
      playing = true;
      posMs = 0;
      lumenStage.classList.remove('locked');
      if (toggleBtn) toggleBtn.hidden = false;
      updateToggleUi();

      if (rows.length) {
        activeIdx = 0;
        applyRowStates(0);
      }

      if (ytReady && ytPlayer && !ytFailed) {
        try {
          ytPlayer.seekTo(0, true);
          ytPlayer.setVolume(85);
          ytPlayer.playVideo();
        } catch {}
      } else if (!ytFailed) {
        pendingPlay = true;
      }

      if (window.Site && Site.refreshCursor) Site.refreshCursor();
    }

    function initYouTube() {
      const host = document.getElementById('ytAudioHost');
      if (!host) return;

      const mount = () => {
        if (!window.YT || !YT.Player || ytPlayer) return;
        ytPlayer = new YT.Player('ytAudioHost', {
          videoId: YT_ID,
          width: 200,
          height: 200,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            rel: 0,
            origin: location.origin,
          },
          events: {
            onReady: () => {
              ytReady = true;
              if (pendingPlay && started && playing) {
                pendingPlay = false;
                try {
                  ytPlayer.seekTo(posMs / 1000, true);
                  ytPlayer.setVolume(85);
                  ytPlayer.playVideo();
                } catch {}
              }
            },
            onStateChange: e => {
              if (e.data === YT.PlayerState.ENDED && started) {
                posMs = 0;
                try {
                  ytPlayer.seekTo(0, true);
                  ytPlayer.playVideo();
                } catch {}
              }
            },
            onError: () => {
              ytFailed = true;
              pendingPlay = false;
            },
          },
        });
      };

      if (window.YT && YT.Player) {
        mount();
      } else {
        const prevCb = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (typeof prevCb === 'function') prevCb();
          mount();
        };
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.onerror = () => { ytFailed = true; };
        document.head.append(s);
      }
    }

    initYouTube();

    if (playBtn) {
      playBtn.addEventListener('click', beginPlayback);
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (!started) return;
        playing = !playing;
        updateToggleUi();
        if (ytReady && ytPlayer && !ytFailed) {
          try {
            if (playing) ytPlayer.playVideo();
            else ytPlayer.pauseVideo();
          } catch {}
        }
      });
    }

    Site.lumenStep = (now, dt) => {
      if (!rows.length) return;

      if (started && playing) {
        let ytPlaying = false;
        if (ytReady && ytPlayer && !ytFailed && typeof ytPlayer.getPlayerState === 'function') {
          try {
            const st = ytPlayer.getPlayerState();
            if (st === YT.PlayerState.PLAYING) {
              ytPlaying = true;
              posMs += dt * 1000;
              const ytMs = ytPlayer.getCurrentTime() * 1000;
              const diff = ytMs - posMs;
              if (Math.abs(diff) > 220) posMs = ytMs;
              else posMs += diff * 0.22;
            } else if (st === YT.PlayerState.BUFFERING) {
              ytPlaying = true;
            }
          } catch {}
        }

        if (!ytPlaying) {
          posMs += dt * 1000;
          if (posMs >= DURATION_MS) posMs = 0;
        }

        const idx = activeRowFor(posMs);
        if (idx !== activeIdx) {
          activeIdx = idx;
          applyRowStates(idx);
        }

        const row = rows[activeIdx];
        if (row) {
          for (let i = 0; i < row.words.length; i++) {
            const w = row.words[i];
            const span = Math.max(60, w.endMs - w.startMs);
            const wp = Math.max(0, Math.min(1, (posMs - w.startMs) / span));
            if (Math.abs(wp - w.p) > 0.004) {
              w.p = wp;
              w.el.style.setProperty('--p', wp.toFixed(3));
            }
          }
        }
      }

      if (track && yInit) {
        const dy = targetY - trackY;
        if (Math.abs(dy) > 0.05) {
          const k = 1 - Math.exp(-9.5 * dt);
          trackY += dy * k;
          track.style.transform = `translate3d(0, ${trackY.toFixed(2)}px, 0)`;
        }
      }
    };

    fetch(WORDS_URL)
      .then(r => r.json())
      .then(j => {
        const parsed = parseWordSync(j);
        if (parsed.length) buildRows(parsed);
        else throw new Error('empty');
      })
      .catch(() => {
        fetch(`https://lrclib.net/api/get/${LRCLIB_ID}`)
          .then(r => r.json())
          .then(j => {
            const parsed = parseLrcFallback(j?.syncedLyrics);
            if (parsed.length) buildRows(parsed);
          })
          .catch(() => {});
      });
  }

  const issueForm = document.getElementById('issueForm');
  if (issueForm) {
    const modPillsWrap = document.getElementById('issueModPills');
    const typePills = [...issueForm.querySelectorAll('[data-issue-type]')];
    const mcInput = document.getElementById('issueMc');
    const loaderInput = document.getElementById('issueLoader');
    const titleInput = document.getElementById('issueTitle');
    const contactInput = document.getElementById('issueContact');
    const bodyInput = document.getElementById('issueBody');
    const hpInput = document.getElementById('issueHp');
    const submitBtn = document.getElementById('issueSubmit');
    const copyBtn = document.getElementById('issueCopy');
    const clearBtn = document.getElementById('issueClear');
    const statusEl = document.getElementById('issueStatus');

    const params = new URLSearchParams(location.search);
    const wantedSlug = params.get('mod');

    let selectedMod = MODS.find(m => m.slug === wantedSlug)?.name || MODS[0].name;
    let selectedType = 'Bug';
    let sending = false;

    const setStatus = (msg, kind = '') => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = 'issue-status' + (kind ? ` ${kind}` : '');
    };

    if (modPillsWrap) {
      const options = [...MODS.map(m => ({ name: m.name, icon: asset(m.icon), pixel: !!m.pixel })), { name: 'Other', icon: '', pixel: false }];
      const frag = document.createDocumentFragment();
      options.forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'issue-pill' + (opt.name === selectedMod ? ' active' : '');
        btn.dataset.pad = '4';
        btn.dataset.radius = '18';
        btn.innerHTML = `${opt.icon ? `<img${opt.pixel ? ' class="pixel"' : ''} src="${opt.icon}" alt="">` : ''}<span>${opt.name}</span>`;
        btn.addEventListener('click', () => {
          selectedMod = opt.name;
          modPillsWrap.querySelectorAll('.issue-pill').forEach(b => b.classList.toggle('active', b === btn));
        });
        frag.append(btn);
      });
      modPillsWrap.replaceChildren(frag);
    }

    typePills.forEach(btn => {
      btn.addEventListener('click', () => {
        selectedType = btn.dataset.issueType;
        typePills.forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    issueForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending) return;

      const title = (titleInput?.value || '').trim();
      const body = (bodyInput?.value || '').trim();
      if (!title) {
        setStatus('Add a short summary first.', 'err');
        titleInput?.focus();
        return;
      }
      if (!body) {
        setStatus('Add details about the issue.', 'err');
        bodyInput?.focus();
        return;
      }

      sending = true;
      setStatus('');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<iconify-icon icon="ph:spinner-bold" width="14" height="14" aria-hidden="true"></iconify-icon><span>Sending...</span>';
      }

      try {
        const res = await fetch('/api/issue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mod: selectedMod,
            type: selectedType,
            mc: (mcInput?.value || '').trim(),
            loader: (loaderInput?.value || '').trim(),
            contact: (contactInput?.value || '').trim(),
            title,
            body,
            website: hpInput?.value || '',
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Could not send report.');
        }

        if (titleInput) titleInput.value = '';
        if (bodyInput) bodyInput.value = '';
        setStatus('Report sent.', 'ok');
      } catch (err) {
        setStatus(err.message || 'Could not send report.', 'err');
      } finally {
        sending = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<iconify-icon icon="ph:paper-plane-tilt-bold" width="14" height="14" aria-hidden="true"></iconify-icon><span>Submit report</span>';
        }
      }
    });

    if (copyBtn) {
      let resetTimer = 0;
      copyBtn.addEventListener('click', () => {
        const title = (titleInput?.value || '').trim() || 'Untitled issue';
        const mc = (mcInput?.value || '').trim() || 'Not specified';
        const loader = (loaderInput?.value || '').trim() || 'Not specified';
        const contact = (contactInput?.value || '').trim();
        const body = (bodyInput?.value || '').trim() || 'No details provided.';

        const lines = [
          `**Mod:** ${selectedMod}`,
          `**Type:** ${selectedType}`,
          `**Minecraft:** ${mc}`,
          `**Loader / Mod version:** ${loader}`,
        ];
        if (contact) lines.push(`**Contact:** ${contact}`);
        lines.push(`**Summary:** ${title}`, '', body);

        navigator.clipboard.writeText(lines.join('\n')).then(() => {
          clearTimeout(resetTimer);
          copyBtn.innerHTML = '<iconify-icon icon="ph:check-bold" width="14" height="14" aria-hidden="true"></iconify-icon><span>Copied</span>';
          resetTimer = setTimeout(() => {
            copyBtn.innerHTML = '<iconify-icon icon="ph:copy-bold" width="14" height="14" aria-hidden="true"></iconify-icon><span>Copy</span>';
          }, 2400);
        }).catch(() => {});
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (mcInput) mcInput.value = '';
        if (loaderInput) loaderInput.value = '';
        if (titleInput) titleInput.value = '';
        if (contactInput) contactInput.value = '';
        if (bodyInput) bodyInput.value = '';
        setStatus('');
      });
    }

    if (window.Site && Site.refreshCursor) Site.refreshCursor();
  }

  const trogStatusEl = document.querySelector('[data-mod-status="trogsmp"]');
  const trogMcTagEl = document.querySelector('[data-mod="trogsmp"][data-tag-i="2"]');
  const trogVerEl = document.getElementById('trogModVer');
  const trogMcEl = document.getElementById('trogMcVer');

  if (trogStatusEl || trogVerEl || trogMcEl) {
    const primaryUrl = location.protocol === 'https:'
      ? 'https://trog.fenstic.com/proxy/api/v1/server'
      : 'http://server.troglodytemc.net:25580/api/v1/server';
    const fallbackUrl = location.protocol === 'https:'
      ? ''
      : 'https://trog.fenstic.com/proxy/api/v1/server';

    const applyTrogInfo = data => {
      if (!data) return;
      if (data.modVersion) {
        if (trogStatusEl) trogStatusEl.textContent = `v${data.modVersion}`;
        if (trogVerEl) trogVerEl.textContent = data.modVersion;
      }
      if (data.minecraft) {
        if (trogMcTagEl) trogMcTagEl.textContent = data.minecraft;
        if (trogMcEl) trogMcEl.textContent = `${data.minecraft} · Fabric`;
      }
    };

    fetch(primaryUrl)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(applyTrogInfo)
      .catch(() => {
        if (!fallbackUrl) return;
        fetch(fallbackUrl)
          .then(r => { if (!r.ok) throw new Error(); return r.json(); })
          .then(applyTrogInfo)
          .catch(() => {});
      });
  }
})();
