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
  const b = D.banner || { image: D.hero?.image || 'uploads/samples/banner.svg', year: D.hero?.year || '2026', noise: 'medium' };
  const pad = n => String(n).padStart(2, '0');

  /* ---- 左側 ---- */
  document.title = `${p.name || 'Commission'} | Commission`;
  $('#avatar').src = assetUrl(p.avatar || 'uploads/samples/avatar.svg');
  $('#pName').textContent = p.name || '';
  $('#pSub').textContent = p.nameSub || '';
  $('#pRole').textContent = p.role || '';
  const st = $('#pStatus');
  st.classList.add(p.status || 'open');
  st.lastElementChild.textContent = p.statusText || '';
  if (!p.statusText) st.hidden = true;

  $('#socials').innerHTML = (D.socials || []).map(s =>
    `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${socialIcon(s.type)}<span>${esc(s.label)}</span></a></li>`).join('');
  $('#notices').innerHTML = (D.notices || []).map(n => `<li>${esc(n)}</li>`).join('');

  /* ---- 頂部 / 橫幅 ---- */
  const year = b.year || new Date().getFullYear();
  const brand = `${(p.name || '').toUpperCase()}'S\nCOMMISSION\n${year}`;
  $('#brand').textContent = brand;
  $('#brandTag').textContent = brand;
  $('#footName').textContent = p.name || '';
  $('#footYear').textContent = year;

  const bannerEl = $('#banner');
  const noiseLevel = b.noise || 'medium';
  bannerEl.dataset.noise = noiseLevel;
  if (b.image) $('#bannerImg').src = assetUrl(b.image);
  else bannerEl.hidden = true;

  /* ---- 類電視機動態雪花雜訊 ---- */
  function startTvNoise() {
    if (noiseLevel === 'off' || bannerEl.hidden) return;
    const cv = $('#tvNoise');
    const ctx = cv.getContext('2d', { alpha: true });
    if (!ctx) return;
    const W = 280, H = 120;
    cv.width = W; cv.height = H;
    const img = ctx.createImageData(W, H);
    const buf = new Uint32Array(img.data.buffer);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function drawFrame() {
      const len = buf.length;
      for (let i = 0; i < len; i++) {
        const v = (Math.random() * 255) | 0;
        // 微微偏冷灰藍調的電視雪花（貼合 #404F68 色系）
        buf[i] = (210 << 24) | (Math.min(255, v + 12) << 16) | (v << 8) | Math.max(0, v - 6);
      }
      ctx.putImageData(img, 0, 0);
      // 偶爾加入 1~2 條水平訊號雜訊帶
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
    const interval = noiseLevel === 'high' ? 45 : 65; // ~15-22fps 復古感且省電
    function tick(t) {
      if (t - last >= interval) { last = t; drawFrame(); }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  startTvNoise();

  /* ---- 委託項目 ---- */
  const C = D.commissions || [];
  $('#menuGrid').innerHTML = C.map((c, i) => `
    <article class="m-card" tabindex="0" data-i="${i}">
      <div class="m-thumb">
        <span class="m-num">${pad(i + 1)}</span>
        <img src="${esc(assetUrl(c.cover))}" alt="${esc(c.title)}" loading="lazy" />
        <span class="m-more">VIEW MORE</span>
      </div>
      <div class="m-name">${esc(c.en || c.title)}</div>
      ${c.en ? `<div class="m-zh">${esc(c.title)}</div>` : ''}
      <div class="m-price">${esc(c.price)}</div>
    </article>`).join('');

  const modal = $('#cModal');
  function openC(i) {
    const c = C[i]; if (!c) return;
    const ex = c.examples || [];
    $('#cmBody').innerHTML = `
      <div class="cm-cover"><img src="${esc(assetUrl(c.cover))}" alt="" /><span class="m-num">${pad(i + 1)}</span></div>
      <div class="cm-info">
        <h3>${esc(c.en || c.title)}</h3>${c.en ? `<div class="zh">${esc(c.title)}</div>` : ''}
        <div class="cm-price">${esc(c.price)}</div>
        <p class="cm-desc">${esc(c.desc)}</p>
        ${(c.details || []).length ? `<ul class="cm-details">${c.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
        ${ex.length ? `<div class="cm-ex-title">EXAMPLES 範例</div><div class="cm-ex">${ex.map((u, k) => `<div data-k="${k}"><img src="${esc(assetUrl(u))}" loading="lazy" alt="" /></div>`).join('')}</div>` : ''}
      </div>`;
    $('#cmBody').querySelectorAll('.cm-ex div').forEach(el => el.onclick = () =>
      openLB(ex.map(u => ({ image: u, title: c.title })), +el.dataset.k));
    modal.hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeC() { modal.hidden = true; document.body.style.overflow = ''; }
  $('#menuGrid').addEventListener('click', e => { const c = e.target.closest('.m-card'); if (c) openC(+c.dataset.i); });
  $('#menuGrid').addEventListener('keydown', e => { if (e.key === 'Enter') { const c = e.target.closest('.m-card'); if (c) openC(+c.dataset.i); } });
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeC(); });

  /* ---- 作品牆 ---- */
  const W = D.works || [];
  const catName = id => (C.find(c => c.id === id) || {}).title || '';
  const usedCats = C.filter(c => W.some(w => w.category === c.id));
  let current = 'all', shown = [];
  $('#filters').innerHTML = `<button class="on" data-c="all">全部 ALL</button>` +
    usedCats.map(c => `<button data-c="${esc(c.id)}">${esc(c.title)}</button>`).join('');
  function renderGallery() {
    shown = current === 'all' ? W : W.filter(w => w.category === current);
    $('#gallery').innerHTML = shown.map((w, i) => `
      <div class="g-item" data-i="${i}" style="animation-delay:${Math.min(i, 12) * 50}ms">
        <img src="${esc(assetUrl(w.image))}" alt="${esc(w.title)}" loading="lazy" />
        <div class="g-cap"><b>${esc(w.title)}</b>${esc(catName(w.category))}${w.date ? ' · ' + esc(w.date) : ''}</div>
      </div>`).join('');
    $('#galleryEmpty').hidden = shown.length > 0;
  }
  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    current = b.dataset.c;
    $('#filters').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    renderGallery();
  });
  $('#gallery').addEventListener('click', e => { const g = e.target.closest('.g-item'); if (g) openLB(shown, +g.dataset.i); });
  renderGallery();

  /* ---- 燈箱 ---- */
  const lb = $('#lightbox'); let L = [], li = 0;
  function showLB() {
    const w = L[li]; $('#lbImg').src = assetUrl(w.image);
    $('#lbCap').textContent = [w.title, [catName(w.category), w.date].filter(Boolean).join(' · '), w.desc].filter(Boolean).join('\n');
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
})();
