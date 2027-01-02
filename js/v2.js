(async function () {
  const $ = s => document.querySelector(s);
  let D;
  try {
    const r = await fetch('data/data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    D = await r.json();
  } catch {
    document.body.insertAdjacentHTML('beforeend', '<p style="padding:40px;color:#fff">資料載入失敗，請稍後重新整理。</p>');
    return;
  }

  const p = D.profile || {};
  const b = D.banner || { image: 'uploads/samples/banner.svg', noise: 'medium', year: '2026' };
  const pad = n => String(n).padStart(2, '0');
  const I18N = window.SITE_I18N;
  const qpLang = new URLSearchParams(location.search).get('lang');
  let curLang = ['zh', 'ja', 'en'].includes(qpLang)
    ? qpLang
    : (['zh', 'ja', 'en'].includes(localStorage.getItem('site_lang')) ? localStorage.getItem('site_lang') : 'zh');
  const ui = () => I18N ? I18N.getUI(curLang) : null;

  const showToast = msg => {
    const t = $('#copyToast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 2200);
  };

  /* ---- 個人資料 & 委託狀態 & 橘色直條帶 ---- */
  const brandEn = (p.name || 'CHIANG').toUpperCase();
  $('#avatar').src = assetUrl(p.avatar || 'uploads/samples/avatar.svg');
  $('#pSub').textContent = p.nameSub || p.name || '';
  $('#pName').textContent = brandEn;
  const stEl = $('#pStatus');
  const stCode = p.status || 'open';
  const stDefault = { open: 'OPEN', waitlist: 'WAIT', closed: 'CLOSE' }[stCode] || 'OPEN';
  stEl.classList.add(stCode);
  $('#ribBrand').textContent = `${brandEn}'S`;
  $('#ribCopy').textContent = `© COPYRIGHT BY ${brandEn}`;
  $('#ribYear').textContent = b.year || new Date().getFullYear();

  /* ---- 頂部 LINK 與手機版頭像下方的圓形社群按鈕 ---- */
  function renderSocials() {
    const t = ui();
    const mailSubj = t?.mailSubj || '【委託詢問】';
    const socialsHTML = (D.socials || []).map(s => {
      const title = `${(SOCIAL_TYPES[s.type]?.name || '')}${s.label ? ' · ' + s.label : ''}`;
      let href = (s.url || '').trim();
      if (s.type === 'email') {
        const addr = (href.replace(/^mailto:/i, '') || (s.label || '')).trim();
        if (addr && !/^https?:/i.test(addr)) {
          href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(addr)}&su=${encodeURIComponent(mailSubj)}`;
        }
      }
      if (href) {
        return `<li><a href="${esc(href)}" target="_blank" rel="noopener" title="${esc(title)}" aria-label="${esc(title)}">${socialIcon(s.type)}</a></li>`;
      }
      return `<li><button type="button" data-copy="${esc(s.label || '')}" data-name="${esc(SOCIAL_TYPES[s.type]?.name || 'ID')}" title="${esc(title)}" aria-label="${esc(title)}">${socialIcon(s.type)}</button></li>`;
    }).join('');
    ['#socials', '#socialsDock'].forEach(sel => {
      const ul = $(sel);
      if (ul) ul.innerHTML = socialsHTML;
    });
  }
  ['#socials', '#socialsDock'].forEach(sel => {
    const ul = $(sel);
    if (!ul) return;
    ul.addEventListener('click', e => {
      const btn = e.target.closest('button[data-copy]');
      if (!btn || !btn.dataset.copy) return;
      const t = ui();
      navigator.clipboard?.writeText(btn.dataset.copy).then(
        () => showToast(t?.copied ? t.copied(btn.dataset.name, btn.dataset.copy) : `已複製 ${btn.dataset.name}：${btn.dataset.copy}`),
        () => showToast(`${btn.dataset.name}：${btn.dataset.copy}`)
      );
    });
  });

  /* ---- 左側螢幕選單：委託注意事項 / 流程與付款方式 / 委託排單進度 ---- */
  const drawer = $('#infoDrawer');
  const drawerTag = $('#drawerTag');
  const drawerTitle = $('#drawerTitle');
  const drawerBody = $('#drawerBody');
  let openKey = null;

  function renderQueueTable() {
    const t = ui();
    const list = D.queue || [];
    if (!list.length) return `<p style="color:#8a9099;font-size:15px">${esc(t?.drawer?.queue?.empty || '目前尚無排單紀錄。')}</p>`;
    const stCls = s => s === '完成' ? 'q-st-done' : s === '進行中' ? 'q-st-doing' : 'q-st-todo';
    const stageCls = s => s === '草圖' ? 's-sketch' : s === '線稿+底色' ? 's-line' : s === '上色' ? 's-color' : s === '完稿' ? 's-finish' : '';
    const payCls = s => s === '已結清' ? 'q-pay-paid' : s === '全額' ? 'q-pay-full' : s === '已付訂' ? 'q-pay-dep' : 'q-pay-unpaid';
    const cols = t?.queueCols || ['順序', '委託人', '進度', '付款狀態'];
    const trSt = s => (t?.qStatus && t.qStatus[s]) || s || '未開始';
    const trStage = s => (t?.qStage && t.qStage[s]) || s;
    const trPay = s => (t?.qPay && t.qPay[s]) || s || '未付';
    return `<table class="q-table">
      <thead><tr>${cols.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>
        ${list.map((q, i) => `<tr>
          <td class="q-ord">#${pad(i + 1)}</td>
          <td class="q-client">${esc(q.client || '—')}</td>
          <td><span class="q-badges">
            <span class="q-pill ${stCls(q.status)}"><i class="q-dot"></i>${esc(trSt(q.status || '未開始'))}</span>
            ${q.stage ? `<span class="q-stage ${stageCls(q.stage)}">${esc(trStage(q.stage))}</span>` : ''}
          </span></td>
          <td><span class="q-pill ${payCls(q.payment)}">${esc(trPay(q.payment || '未付'))}</span></td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  }

  function setDockActive(key) {
    document.querySelectorAll('.dock-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.info === key);
    });
  }

  function renderDrawerContent(key) {
    const t = ui();
    const dCfg = t?.drawer?.[key];
    if (!dCfg) return;
    drawerTag.textContent = dCfg.tag;
    drawerTitle.textContent = dCfg.title;
    if (key === 'queue') {
      drawerBody.innerHTML = renderQueueTable();
    } else {
      const items = key === 'notices'
        ? (I18N ? I18N.getNotices(D.notices, curLang) : (D.notices || []))
        : (I18N ? I18N.getProcess(D.process, curLang) : (D.process || []));
      drawerBody.innerHTML = `<ol class="drawer-list">${items.length
        ? items.map(n => `<li>${formatRichText(n)}</li>`).join('')
        : `<li style="color:#9ea4ab">${esc(dCfg.empty)}</li>`}</ol>`;
    }
  }

  function showDrawer(key) {
    setDockActive(key);
    if (openKey === key && !drawer.hidden) {
      drawer.hidden = true;
      openKey = null;
      return;
    }
    openKey = key;
    renderDrawerContent(key);
    drawer.hidden = false;
    syncBannerToDock();
  }

  document.querySelectorAll('.dock-btn').forEach(btn => {
    btn.addEventListener('click', () => showDrawer(btn.dataset.info));
  });
  $('#drawerClose').addEventListener('click', () => {
    drawer.hidden = true;
    openKey = null;
  });

  /* ---- CD 右側橫幅＋電視機雜訊閃爍＋自訂裁切位置與縮放 ---- */
  const bannerEl = $('#banner');
  const noiseLevel = b.noise || 'medium';
  bannerEl.dataset.noise = noiseLevel;
  if (b.image) {
    const img = $('#bannerImg');
    const bPos = b.pos || '50% 50%';
    img.src = assetUrl(b.image);
    img.style.objectPosition = bPos;
    img.style.transformOrigin = bPos;
    img.style.scale = String(Number(b.scale || 1));
  }

  function startTvNoise() {
    if (noiseLevel === 'off') return;
    const cv = $('#tvNoise');
    const ctx = cv.getContext('2d', { alpha: true });
    if (!ctx) return;
    const W = 280, H = 150;
    cv.width = W; cv.height = H;
    const img = ctx.createImageData(W, H);
    const buf = new Uint32Array(img.data.buffer);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function drawFrame() {
      const len = buf.length;
      for (let i = 0; i < len; i++) {
        const v = (Math.random() * 255) | 0;
        buf[i] = (210 << 24) | (Math.min(255, v + 12) << 16) | (v << 8) | Math.max(0, v - 6);
      }
      ctx.putImageData(img, 0, 0);
      if (Math.random() < 0.28) {
        const y = (Math.random() * H) | 0;
        const h = 1 + ((Math.random() * 3) | 0);
        ctx.fillStyle = `rgba(235, 240, 250, ${0.18 + Math.random() * 0.25})`;
        ctx.fillRect(0, y, W, h);
      }
    }
    drawFrame();
    if (reduce) return;
    let last = 0;
    const interval = noiseLevel === 'high' ? 45 : 65;
    function tick(t) {
      if (t - last >= interval) { last = t; drawFrame(); }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  startTvNoise();

  /* ---- 第二頁：曲目風格委託卡片＋隨游標移動的橘色進度條 ---- */
  const C = D.commissions || [];
  const grid = $('#menuGrid');
  const playerTrack = document.querySelector('.player-track');
  const playerFill = $('#playerFill');
  const playerKnob = $('#playerKnob');
  let activeTrackIdx = 0;

  function moveProgressTo(idx) {
    const items = grid.querySelectorAll('.t-item');
    const target = items[idx];
    if (!target || !playerTrack) return;
    activeTrackIdx = idx;
    items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
    const trRect = playerTrack.getBoundingClientRect();
    const itRect = target.getBoundingClientRect();
    if (!trRect.width) return;
    const centerPx = (itRect.left + itRect.width / 2) - trRect.left;
    const pct = Math.max(0, Math.min(100, (centerPx / trRect.width) * 100));
    playerFill.style.width = `${pct.toFixed(2)}%`;
    playerKnob.style.left = `${pct.toFixed(2)}%`;
  }

  function renderMenuGrid() {
    grid.innerHTML = C.map((raw, i) => {
      const c = I18N ? I18N.getComm(raw, curLang) : raw;
      const cPos = c.coverPos || '50% 50%';
      const cScale = Number(c.coverScale || 1);
      return `
      <article class="t-item" tabindex="0" data-i="${i}">
        <div class="t-label"><i class="t-dot" aria-hidden="true"></i><span>${esc(c.title)}</span></div>
        <div class="t-card">
          <img src="${esc(assetUrl(c.cover))}" alt="${esc(c.title)}" loading="lazy" style="object-position:${esc(cPos)};transform-origin:${esc(cPos)};scale:${cScale}" />
          <span class="t-play">PLAY</span>
        </div>
        <div class="t-track-price">
          <span class="trk-tag">TRK ${pad(i + 1)}</span>
          <span>${esc(c.price || '—')}</span>
        </div>
      </article>`;
    }).join('');
    grid.querySelectorAll('.t-item').forEach((el, idx) => {
      el.addEventListener('mouseenter', () => moveProgressTo(idx));
      el.addEventListener('focus', () => moveProgressTo(idx));
    });
    requestAnimationFrame(() => moveProgressTo(activeTrackIdx));
  }
  window.addEventListener('resize', () => moveProgressTo(activeTrackIdx));

  /* ---- 大型透明玻璃音樂播放介面（詳情 Modal：支援放大縮放＋自由拖曳＋3.5秒自動輪播） ---- */
  const modal = $('#cModal');
  const PLAY_SVG = '<path d="M6.5 4.8a1.3 1.3 0 012-.1l11.2 7.2a1.3 1.3 0 010 2.2L8.5 21.3a1.3 1.3 0 01-2-1.1V4.8z"/>';
  const PAUSE_SVG = '<rect x="5" y="4" width="5" height="16" rx="1.4"/><rect x="14" y="4" width="5" height="16" rx="1.4"/>';
  let mpList = [], mpIdx = 0, mpTimer = null;
  let mpZoomVal = 1, mpPanX = 0, mpPanY = 0, mpDragging = false, mpStartX = 0, mpStartY = 0, mpOrigX = 0, mpOrigY = 0;

  function applyMpTransform() {
    const st = $('#mpStage');
    const img = $('#mpMainImg');
    const zoom = $('#mpZoom');
    if (!st || !img) return;
    if (mpZoomVal <= 1) {
      mpZoomVal = 1; mpPanX = 0; mpPanY = 0;
    } else {
      const maxX = (st.clientWidth * (mpZoomVal - 1)) / 2;
      const maxY = (st.clientHeight * (mpZoomVal - 1)) / 2;
      mpPanX = Math.max(-maxX, Math.min(maxX, mpPanX));
      mpPanY = Math.max(-maxY, Math.min(maxY, mpPanY));
    }
    img.style.transform = `translate3d(${mpPanX.toFixed(1)}px, ${mpPanY.toFixed(1)}px, 0) scale(${mpZoomVal.toFixed(3)})`;
    st.classList.toggle('zoomed', mpZoomVal > 1);
    if (zoom) zoom.value = String(mpZoomVal.toFixed(2));
  }

  function stopMpPlay() {
    if (mpTimer) { clearInterval(mpTimer); mpTimer = null; }
    const ico = $('#mpPlayIcon');
    if (ico) ico.innerHTML = PLAY_SVG;
    const btn = $('#cmBody').querySelector('[data-mp="toggle"]');
    if (btn) btn.classList.remove('playing');
  }
  function updateMpStage() {
    const img = $('#mpMainImg');
    const cnt = $('#mpCounter');
    const fill = $('#mpFill');
    if (!img || !mpList.length) return;
    img.src = assetUrl(mpList[mpIdx]);
    mpZoomVal = 1; mpPanX = 0; mpPanY = 0;
    applyMpTransform();
    if (cnt) cnt.textContent = `${pad(mpIdx + 1)} / ${pad(mpList.length)}`;
    if (fill) fill.style.width = `${(((mpIdx + 1) / mpList.length) * 100).toFixed(1)}%`;
    $('#cmBody').querySelectorAll('.mp-thumb').forEach((b, k) => b.classList.toggle('on', k === mpIdx));
  }
  function stepMp(d) {
    if (!mpList.length) return;
    mpIdx = (mpIdx + d + mpList.length) % mpList.length;
    updateMpStage();
  }

  function openC(i) {
    const rawC = C[i]; if (!rawC) return;
    const c = I18N ? I18N.getComm(rawC, curLang) : rawC;
    const t = ui();
    stopMpPlay();
    mpList = (c.examples && c.examples.length) ? c.examples : (c.cover ? [c.cover] : []);
    mpIdx = 0;
    const aPos = c.coverPos || '50% 50%';
    const aScale = Number(c.coverScale || 1);

    $('#cmBody').innerHTML = `
      <div class="mp-left">
        <div class="mp-stage" id="mpStage" title="滾輪或下方滑桿縮放，放大後可自由拖曳">
          <img id="mpMainImg" src="${esc(assetUrl(mpList[0] || ''))}" alt="${esc(c.title)}" />
        </div>
        <div class="mp-bar-meta">
          <span>${esc(brandEn)}'S COMMISSION</span>
          <span id="mpCounter">01 / ${pad(mpList.length || 1)}</span>
        </div>
        <div class="mp-progress" id="mpProgress" title="點擊切換範例">
          <div class="mp-progress-fill" id="mpFill"></div>
        </div>
        <div class="mp-controls">
          <div class="mp-transport">
            <button type="button" class="lb-btn" data-mp="prev" ${mpList.length < 2 ? 'disabled' : ''} aria-label="上一張" title="上一張">
              <svg viewBox="0 0 28 20" fill="currentColor"><path d="M13.6 3.2a1.2 1.2 0 00-1.9-.98L2.6 9.02a1.2 1.2 0 000 1.96l9.1 6.8a1.2 1.2 0 001.9-.98V3.2zm12.8 0a1.2 1.2 0 00-1.9-.98l-9.1 6.8a1.2 1.2 0 000 1.96l9.1 6.8a1.2 1.2 0 001.9-.98V3.2z"/></svg>
            </button>
            <button type="button" class="lb-btn lb-play" data-mp="toggle" ${mpList.length < 2 ? 'disabled' : ''} aria-label="自動播放 / 暫停" title="自動播放（每 2 秒換一張）">
              <svg id="mpPlayIcon" viewBox="0 0 24 24" fill="currentColor">${PLAY_SVG}</svg>
            </button>
            <button type="button" class="lb-btn" data-mp="next" ${mpList.length < 2 ? 'disabled' : ''} aria-label="下一張" title="下一張">
              <svg viewBox="0 0 28 20" fill="currentColor"><path d="M1.6 3.2a1.2 1.2 0 011.9-.98l9.1 6.8a1.2 1.2 0 010 1.96l-9.1 6.8a1.2 1.2 0 01-1.9-.98V3.2zm12.8 0a1.2 1.2 0 011.9-.98l9.1 6.8a1.2 1.2 0 010 1.96l-9.1 6.8a1.2 1.2 0 01-1.9-.98V3.2z"/></svg>
            </button>
          </div>
        </div>
        <div class="lb-volume">
          <svg class="vol-ico" viewBox="0 0 24 24" fill="currentColor"><path d="M5 9v6h4l5 4V5L9 9H5z"/></svg>
          <input type="range" id="mpZoom" min="1" max="2.5" step="0.02" value="1" title="縮放範例圖（放大後可拖曳）" aria-label="縮放範例圖" />
          <svg class="vol-ico" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 00-2.5-4.03v8.05A4.5 4.5 0 0016.5 12zM14 3.23v2.06a7 7 0 010 13.42v2.06a9 9 0 000-17.54z"/></svg>
        </div>
        ${mpList.length > 1 ? `<div class="mp-thumbs">${mpList.map((u, k) => `<button type="button" class="mp-thumb ${k === 0 ? 'on' : ''}" data-mp-k="${k}"><img src="${esc(assetUrl(u))}" loading="lazy" alt="" /></button>`).join('')}</div>` : ''}
      </div>

      <div class="mp-right">
        <div class="mp-album-head">
          ${c.cover ? `<div class="mp-album-art"><img src="${esc(assetUrl(c.cover))}" alt="" style="object-position:${esc(aPos)};transform-origin:${esc(aPos)};scale:${aScale}" /></div>` : ''}
          <div class="mp-album-meta">
            <div class="mp-track-tag">TRACK ${pad(i + 1)} // COMMISSION</div>
            <h3>${esc(c.title)}</h3>
            ${c.en ? `<div class="en">${esc(c.en)}</div>` : ''}
            ${c.price ? `<div class="mp-price">${esc(c.price)}</div>` : ''}
          </div>
        </div>
        <p class="mp-desc">${formatRichText(c.desc)}</p>
        ${(c.details || []).length ? `<ul class="mp-details">${c.details.map(d => `<li>${formatRichText(d)}</li>`).join('')}</ul>` : ''}
        ${t?.modalNote ? `<p class="mp-rate-note">${esc(t.modalNote)}</p>` : ''}
      </div>`;

    updateMpStage();

    // 圖片放大縮放＋自由拖曳（不跳出第二層燈箱）
    const st = $('#mpStage');
    st?.addEventListener('pointerdown', e => {
      if (mpZoomVal <= 1) return;
      stopMpPlay();
      mpDragging = true;
      st.setPointerCapture(e.pointerId);
      mpStartX = e.clientX; mpStartY = e.clientY;
      mpOrigX = mpPanX; mpOrigY = mpPanY;
    });
    st?.addEventListener('pointermove', e => {
      if (!mpDragging) return;
      mpPanX = mpOrigX + (e.clientX - mpStartX);
      mpPanY = mpOrigY + (e.clientY - mpStartY);
      applyMpTransform();
    });
    st?.addEventListener('pointerup', () => { mpDragging = false; });
    st?.addEventListener('pointercancel', () => { mpDragging = false; });
    st?.addEventListener('wheel', e => {
      e.preventDefault();
      stopMpPlay();
      mpZoomVal = Math.max(1, Math.min(2.5, mpZoomVal + (e.deltaY < 0 ? 0.14 : -0.14)));
      applyMpTransform();
    }, { passive: false });
    st?.addEventListener('dblclick', () => {
      stopMpPlay();
      mpZoomVal = mpZoomVal > 1.05 ? 1 : 1.75;
      mpPanX = 0; mpPanY = 0;
      applyMpTransform();
    });

    $('#mpProgress')?.addEventListener('click', e => {
      if (mpList.length < 2) return;
      stopMpPlay();
      const r = e.currentTarget.getBoundingClientRect();
      mpIdx = Math.floor(Math.max(0, Math.min(0.9999, (e.clientX - r.left) / r.width)) * mpList.length);
      updateMpStage();
    });
    $('#mpZoom')?.addEventListener('input', e => {
      stopMpPlay();
      mpZoomVal = Math.max(1, Math.min(2.5, parseFloat(e.target.value) || 1));
      applyMpTransform();
    });
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeC() {
    stopMpPlay();
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  $('#cmBody').addEventListener('click', e => {
    const th = e.target.closest('[data-mp-k]');
    if (th) { stopMpPlay(); mpIdx = +th.dataset.mpK; updateMpStage(); return; }
    const act = e.target.closest('[data-mp]')?.dataset.mp;
    if (act === 'prev') { stopMpPlay(); stepMp(-1); }
    else if (act === 'next') { stopMpPlay(); stepMp(1); }
    else if (act === 'fit') { $('#mpMainImg')?.classList.toggle('cover-fit'); }
    else if (act === 'toggle' && mpList.length > 1) {
      if (mpTimer) stopMpPlay();
      else {
        const ico = $('#mpPlayIcon');
        if (ico) ico.innerHTML = PAUSE_SVG;
        e.target.closest('[data-mp]')?.classList.add('playing');
        mpTimer = setInterval(() => stepMp(1), 2000);
      }
    }
  });
  grid.addEventListener('click', e => { const c = e.target.closest('.t-item'); if (c) openC(+c.dataset.i); });
  grid.addEventListener('keydown', e => { if (e.key === 'Enter') { const c = e.target.closest('.t-item'); if (c) openC(+c.dataset.i); } });
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeC(); });

  /* ---- 音樂播放器風格獨立大圖燈箱 ---- */
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  const lbCounter = $('#lbCounter');
  const lbProgress = $('#lbProgress');
  const lbFill = $('#lbProgressFill');
  const lbPlayIcon = $('#lbPlayIcon');
  const lbZoom = $('#lbZoom');

  let L = [], li = 0, playTimer = null;

  function stopAutoPlay() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    if (lbPlayIcon) lbPlayIcon.innerHTML = PLAY_SVG;
  }
  function toggleAutoPlay() {
    if (L.length < 2) return;
    if (playTimer) {
      stopAutoPlay();
    } else {
      if (lbPlayIcon) lbPlayIcon.innerHTML = PAUSE_SVG;
      playTimer = setInterval(() => step(1), 3000);
    }
  }
  function showLB() {
    const w = L[li];
    lbImg.src = assetUrl(w.image);
    lbImg.style.scale = '1';
    if (lbZoom) lbZoom.value = '1';
    lbCap.textContent = w.title || 'COMMISSION';
    lbCounter.textContent = `${pad(li + 1)} / ${pad(L.length)}`;
    const pct = L.length ? ((li + 1) / L.length) * 100 : 100;
    lbFill.style.width = `${pct.toFixed(1)}%`;
    lb.querySelectorAll('[data-lb="prev"],[data-lb="next"]').forEach(n => n.disabled = L.length < 2);
  }
  function openLB(list, i) {
    L = list; li = i;
    stopAutoPlay();
    lbImg.classList.remove('cover-fit');
    showLB();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLB() {
    stopAutoPlay();
    lb.hidden = true;
    if (modal.hidden) document.body.style.overflow = '';
  }
  const step = d => { li = (li + d + L.length) % L.length; showLB(); };

  lb.addEventListener('click', e => {
    const a = e.target.closest('[data-lb]')?.dataset.lb;
    if (a === 'close') closeLB();
    else if (a === 'prev') { stopAutoPlay(); step(-1); }
    else if (a === 'next') { stopAutoPlay(); step(1); }
    else if (a === 'toggle') toggleAutoPlay();
    else if (a === 'fit') lbImg.classList.toggle('cover-fit');
  });
  lbProgress?.addEventListener('click', e => {
    if (L.length < 2) return;
    const r = lbProgress.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.9999, (e.clientX - r.left) / r.width));
    li = Math.floor(ratio * L.length);
    showLB();
  });
  lbZoom?.addEventListener('input', () => {
    lbImg.style.scale = lbZoom.value;
  });
  document.addEventListener('keydown', e => {
    if (!lb.hidden) { if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }
    else if (!modal.hidden) {
      if (e.key === 'Escape') closeC();
      if (e.key === 'ArrowLeft') { stopMpPlay(); stepMp(-1); }
      if (e.key === 'ArrowRight') { stopMpPlay(); stepMp(1); }
    }
    else if (!drawer.hidden && e.key === 'Escape') { drawer.hidden = true; openKey = null; }
  });
  /* ---- 動態鎖定橫幅、資訊彈窗與 CD／播放器精準對齊（適用任何桌機解析度與視窗比例） ---- */
  function syncBannerToDock() {
    const page1 = document.querySelector('.page-1');
    const dock = document.querySelector('.dock-body');
    const cd = document.querySelector('.cd-wrap');
    const ribbon = document.querySelector('.orange-ribbon');
    const banner = $('#banner');
    const topBand = document.querySelector('.top-band');
    if (!page1 || !dock || !cd || !banner) return;
    if (window.innerWidth <= 960) {
      banner.style.top = '';
      banner.style.bottom = '';
      banner.style.height = '';
      banner.style.left = '';
      drawer.style.top = '';
      drawer.style.left = '';
      drawer.style.width = '';
      drawer.style.height = '';
      if (topBand) topBand.style.height = '';
      return;
    }
    const pR = page1.getBoundingClientRect();
    const dR = dock.getBoundingClientRect();
    const cR = cd.getBoundingClientRect();
    const rR = ribbon ? ribbon.getBoundingClientRect() : { left: pR.right - 104 };
    // 橫幅上下緣完全齊平播放器主機身，左緣精準藏在 CD 圓心稍右側
    const topPx = dR.top - pR.top;
    const leftPx = (cR.left - pR.left) + cR.width * 0.52;
    banner.style.top = `${topPx.toFixed(1)}px`;
    banner.style.height = `${dR.height.toFixed(1)}px`;
    banner.style.bottom = 'auto';
    banner.style.left = `${leftPx.toFixed(1)}px`;
    if (topBand) topBand.style.height = `${Math.max(88, topPx).toFixed(1)}px`;

    // 資訊框水平置中於「CD 最右緣」與「橘條最左緣」之間，垂直居中於橫幅內（永不超出橘條）
    const safeLeft = (cR.right - pR.left) + 20;
    const safeRight = (rR.left - pR.left) - 20;
    const rawW = safeRight - safeLeft;
    const boxW = rawW >= 260 ? Math.min(rawW, 880) : Math.max(260, safeRight - 360);
    const boxLeft = rawW >= 260 ? safeLeft + (rawW - boxW) / 2 : Math.max(20, safeRight - boxW);
    const padY = 18;
    drawer.style.left = `${boxLeft.toFixed(1)}px`;
    drawer.style.width = `${boxW.toFixed(1)}px`;
    drawer.style.top = `${(topPx + padY).toFixed(1)}px`;
    drawer.style.height = `${Math.max(260, dR.height - padY * 2).toFixed(1)}px`;
  }
  /* ---- 語系切換（中文 / 日本語 JPY / English USD） ---- */
  function applyLang(lang) {
    curLang = ['zh', 'ja', 'en'].includes(lang) ? lang : 'zh';
    try { localStorage.setItem('site_lang', curLang); } catch {}
    document.documentElement.lang = curLang === 'ja' ? 'ja' : curLang === 'en' ? 'en' : 'zh-Hant';
    const t = ui();
    document.title = `${p.nameSub || brandEn} | ${t?.pageTitle || 'Commission'}`;
    $('#pRole').textContent = (curLang === 'zh' ? p.role : (t?.role || p.role)) || '';
    $('#pStatusText').textContent = curLang === 'zh' ? (p.statusText || stDefault) : stDefault;
    stEl.title = (t?.statusMap && t.statusMap[stCode]) || p.statusText || '';
    if ($('#menuNoticesTxt') && t) $('#menuNoticesTxt').textContent = t.menuNotices;
    if ($('#menuProcessTxt') && t) $('#menuProcessTxt').textContent = t.menuProcess;
    if ($('#menuQueueTxt') && t) $('#menuQueueTxt').textContent = t.menuQueue;
    if ($('#commZh') && t) $('#commZh').textContent = t.commZh;
    if ($('#scrollDownHint') && t) $('#scrollDownHint').textContent = t.scrollDown;
    if ($('#scrollTopHint') && t) $('#scrollTopHint').textContent = t.scrollTop;
    document.querySelectorAll('.lang-btn[data-lang]').forEach(btn => {
      btn.classList.toggle('on', btn.dataset.lang === curLang);
    });
    renderSocials();
    renderMenuGrid();
    if (openKey && !drawer.hidden) renderDrawerContent(openKey);
    syncBannerToDock();
  }

  document.querySelectorAll('.lang-btn[data-lang]').forEach(btn => {
    btn.addEventListener('click', () => applyLang(btn.dataset.lang));
  });

  applyLang(curLang);
  window.addEventListener('resize', syncBannerToDock);
  document.fonts?.ready.then(syncBannerToDock);
})();
