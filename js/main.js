(async function () {
  const $ = s => document.querySelector(s);
  let D;
  try {
    const r = await fetch('data/data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    D = await r.json();
  } catch {
    document.body.insertAdjacentHTML('beforeend', '<p style="padding:40px">資料載入失敗，請稍後重新整理。</p>');
    return;
  }

  const p = D.profile || {};
  const b = D.banner || { image: 'uploads/samples/banner.svg', noise: 'medium' };
  const pad = n => String(n).padStart(2, '0');

  const showToast = msg => {
    const t = $('#copyToast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 2200);
  };

  /* ---- 個人資料 & 橘色直條帶文字 ---- */
  const brandEn = (p.name || 'CHIANG').toUpperCase();
  document.title = `${p.nameSub || brandEn} | Commission`;
  $('#avatar').src = assetUrl(p.avatar || 'uploads/samples/avatar.svg');
  $('#pSub').textContent = p.nameSub || p.name || '';
  $('#pName').textContent = p.name || '';
  $('#pRole').textContent = p.role || '';
  $('#ribBrand').textContent = `${brandEn}' S`;
  $('#ribCopy').textContent = `COPYRIGHT BY ${brandEn}`;

  /* ---- 圓形社群按鈕 ---- */
  $('#socials').innerHTML = (D.socials || []).map(s => {
    const title = `${(SOCIAL_TYPES[s.type]?.name || '')}${s.label ? ' · ' + s.label : ''}`;
    let href = (s.url || '').trim();
    if (s.type === 'email') {
      const addr = (href.replace(/^mailto:/i, '') || (s.label || '')).trim();
      if (addr && !/^https?:/i.test(addr)) {
        href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(addr)}&su=${encodeURIComponent('【委託詢問】')}`;
      }
    }
    if (href) {
      return `<li><a href="${esc(href)}" target="_blank" rel="noopener" title="${esc(title)}" aria-label="${esc(title)}">${socialIcon(s.type)}</a></li>`;
    }
    return `<li><button type="button" data-copy="${esc(s.label || '')}" data-name="${esc(SOCIAL_TYPES[s.type]?.name || '帳號')}" title="${esc(title)}（點擊複製）" aria-label="${esc(title)}">${socialIcon(s.type)}</button></li>`;
  }).join('');

  $('#socials').addEventListener('click', e => {
    const btn = e.target.closest('button[data-copy]');
    if (!btn) return;
    const val = btn.dataset.copy;
    if (!val) return;
    navigator.clipboard?.writeText(val).then(
      () => showToast(`已複製 ${btn.dataset.name}：${val}`),
      () => showToast(`${btn.dataset.name}：${val}`)
    );
  });

  /* ---- 委託注意事項 / 流程與付款方式 ---- */
  const notices = D.notices || [];
  $('#notices').innerHTML = notices.length
    ? notices.map(n => `<li>${formatRichText(n)}</li>`).join('')
    : '<li class="info-empty">尚未填寫委託注意事項</li>';

  const processList = D.process || [];
  $('#processList').innerHTML = processList.length
    ? processList.map(n => `<li>${formatRichText(n)}</li>`).join('')
    : '<li class="info-empty">請至後台「流程與付款方式」填寫內容</li>';

  /* ---- 首頁橫幅＋類電視機雜訊閃爍 ---- */
  const bannerEl = $('#banner');
  const noiseLevel = b.noise || 'medium';
  bannerEl.dataset.noise = noiseLevel;
  if (b.image) {
    const bi = $('#bannerImg');
    const bPos = b.pos || '50% 50%';
    bi.src = assetUrl(b.image);
    bi.style.objectPosition = bPos;
    bi.style.transformOrigin = bPos;
    bi.style.scale = String(Number(b.scale || 1));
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

  /* ---- 第二頁：委託項目卡片（數字與英文反白） ---- */
  const C = D.commissions || [];
  $('#menuGrid').innerHTML = C.map((c, i) => {
    const cPos = c.coverPos || '50% 50%';
    const cScale = Number(c.coverScale || 1);
    return `
    <article class="c-card" tabindex="0" data-i="${i}">
      <img src="${esc(assetUrl(c.cover))}" alt="${esc(c.title)}" loading="lazy" style="object-position:${esc(cPos)};transform-origin:${esc(cPos)};scale:${cScale}" />
      <span class="c-num">${pad(i + 1)}</span>
      <div class="c-foot">
        <div class="c-title">${esc(c.title)}</div>
        ${c.price ? `<div class="c-price">${esc(c.price)}</div>` : ''}
        <span class="c-more">VIEW MORE</span>
      </div>
    </article>`;
  }).join('');

  /* ---- 詳情 Modal ---- */
  const modal = $('#cModal');
  function openC(i) {
    const c = C[i]; if (!c) return;
    const ex = c.examples || [];
    const mPos = c.modalPos || c.coverPos || '50% 50%';
    const mScale = Number(c.modalScale || c.coverScale || 1);
    $('#cmBody').innerHTML = `
      <div class="cm-cover">
        <img src="${esc(assetUrl(c.cover))}" alt="" style="object-position:${esc(mPos)};transform-origin:${esc(mPos)};scale:${mScale}" />
        <span class="c-num">${pad(i + 1)}</span>
      </div>
      <div class="cm-info">
        <h3>${esc(c.title)}</h3>
        ${c.en ? `<div class="en">${esc(c.en)}</div>` : ''}
        ${c.price ? `<div class="cm-price">${esc(c.price)}</div>` : ''}
        <p class="cm-desc">${formatRichText(c.desc)}</p>
        ${(c.details || []).length ? `<ul class="cm-details">${c.details.map(d => `<li>${formatRichText(d)}</li>`).join('')}</ul>` : ''}
        ${ex.length ? `<div class="cm-ex-title">EXAMPLES 範例</div><div class="cm-ex">${ex.map((u, k) => `<div data-k="${k}"><img src="${esc(assetUrl(u))}" loading="lazy" alt="" /></div>`).join('')}</div>` : ''}
      </div>`;
    $('#cmBody').querySelectorAll('.cm-ex div').forEach(el => el.onclick = () =>
      openLB(ex.map(u => ({ image: u, title: c.title })), +el.dataset.k));
    modal.hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeC() { modal.hidden = true; document.body.style.overflow = ''; }
  $('#menuGrid').addEventListener('click', e => { const c = e.target.closest('.c-card'); if (c) openC(+c.dataset.i); });
  $('#menuGrid').addEventListener('keydown', e => { if (e.key === 'Enter') { const c = e.target.closest('.c-card'); if (c) openC(+c.dataset.i); } });
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeC(); });

  /* ---- 燈箱 ---- */
  const lb = $('#lightbox'); let L = [], li = 0;
  function showLB() {
    const w = L[li]; $('#lbImg').src = assetUrl(w.image);
    $('#lbCap').textContent = w.title || '';
    lb.querySelectorAll('.nav').forEach(n => n.hidden = L.length < 2);
  }
  function openLB(list, i) { L = list; li = i; showLB(); lb.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeLB() { lb.hidden = true; if (modal.hidden) document.body.style.overflow = ''; }
  const step = d => { li = (li + d + L.length) % L.length; showLB(); };
  lb.addEventListener('click', e => {
    const a = e.target.closest('[data-lb]')?.dataset.lb;
    if (a === 'close' || e.target === lb) closeLB(); else if (a === 'prev') step(-1); else if (a === 'next') step(1);
  });
  document.addEventListener('keydown', e => {
    if (!lb.hidden) { if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }
    else if (!modal.hidden && e.key === 'Escape') closeC();
  });

  /* ---- 手機版英文副標自動等比縮放，與中文大標齊頭齊尾（不撐開排版寬度以免推跑左側 icon） ---- */
  function fitMobileSubtitles() {
    const isMob = window.innerWidth <= 860;
    document.querySelectorAll('.info-titles').forEach(box => {
      const h2 = box.querySelector('h2');
      const sp = box.querySelector('span');
      if (!h2 || !sp) return;
      box.style.width = '';
      sp.style.transform = '';
      sp.style.marginBottom = '';
      if (!isMob) return;
      const wH = h2.getBoundingClientRect().width;
      const wS = sp.scrollWidth;
      if (wH > 0 && wS > 0) {
        const s = wH / wS;
        box.style.width = `${wH}px`;
        sp.style.transform = `scale(${s.toFixed(4)})`;
        sp.style.marginBottom = `${-((1 - s) * sp.offsetHeight)}px`;
      }
    });
  }
  fitMobileSubtitles();
  window.addEventListener('resize', fitMobileSubtitles);
  document.fonts?.ready.then(fitMobileSubtitles);
})();
