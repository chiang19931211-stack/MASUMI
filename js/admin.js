(function () {
  const $ = s => document.querySelector(s);
  const panel = $('#panel');
  const isLocalHost = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);

  let mode = isLocalHost ? 'local' : 'github'; // 'local' | 'github'
  let token = sessionStorage.getItem('adm_token') || '';
  let ghCfg = null; // { repo, branch, token, dataSha }
  let S = null;
  let tab = 'profile';
  let dirty = false;
  let workFilter = 'all';
  let queueFilter = 'all';
  const previewMap = new Map(); // path -> dataURL（讓 GitHub 模式下剛上傳的圖立即預覽）

  /* ---------- 工具 ---------- */
  const toast = (msg, bad) => { const t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(t._t); t._t = setTimeout(() => t.className = 'toast', 2800); };
  const setDirty = v => { dirty = v; $('#dirty').hidden = !v; };
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const get = path => path.split('.').reduce((o, k) => o?.[k], S);
  const set = (path, val) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], S)[last] = val; };
  const imgSrc = p => previewMap.get(p) || assetUrl(p);
  const pad = n => String(n).padStart(2, '0');

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromBase64Utf8(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- 後端通訊（本機 API / GitHub Contents API） ---------- */
  async function localApi(url, opt = {}) {
    const r = await fetch(url, { ...opt, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opt.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && url !== '/api/login') { showLogin(); throw new Error(j.error || '請重新登入'); }
    if (!r.ok) throw new Error(j.error || '發生錯誤');
    return j;
  }

  async function ghApi(path, opt = {}) {
    const r = await fetch('https://api.github.com' + path, {
      ...opt,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + ghCfg.token,
        'Content-Type': 'application/json',
        ...(opt.headers || {}),
      },
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || `GitHub API 錯誤 (${r.status})`);
    return j;
  }

  function readFile(file) {
    return new Promise((res, rej) => {
      if (file.size > 20 * 1024 * 1024) return rej(new Error(`「${file.name}」超過 20MB`));
      const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  /* 上傳前自動壓縮為輕量高畫質 WebP（保留透明背景、長邊上限 1800px），加速網站載入 */
  async function optimizeForWeb(file, maxDim = 1800, quality = 0.86) {
    const rawUrl = await readFile(file);
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type) || file.size < 350 * 1024) return rawUrl;
    try {
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = rawUrl;
      });
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const nw = Math.max(1, Math.round(w * scale));
      const nh = Math.max(1, Math.round(h * scale));
      const cv = document.createElement('canvas');
      cv.width = nw;
      cv.height = nh;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, nw, nh);
      let out = cv.toDataURL('image/webp', quality);
      if (!out.startsWith('data:image/webp')) out = cv.toDataURL('image/jpeg', quality);
      return out.length < rawUrl.length ? out : rawUrl;
    } catch {
      return rawUrl;
    }
  }

  async function uploadDataUrl(dataUrl) {
    const mt = /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/s.exec(dataUrl || '');
    if (!mt) throw new Error('只接受 PNG / JPG / WEBP / GIF');
    const extMap = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
    if (mode === 'local') {
      const res = await localApi('/api/upload', { method: 'POST', body: JSON.stringify({ data: dataUrl }) });
      previewMap.set(res.url, dataUrl);
      return res.url;
    }
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extMap[mt[1]]}`;
    const rel = `uploads/${name}`;
    await ghApi(`/repos/${ghCfg.repo}/contents/${rel}`, {
      method: 'PUT',
      body: JSON.stringify({ message: `upload ${name}`, content: mt[2], branch: ghCfg.branch }),
    });
    previewMap.set(rel, dataUrl);
    return rel;
  }

  async function uploadFile(file) {
    return uploadDataUrl(await optimizeForWeb(file));
  }

  function pickFiles(multiple) {
    return new Promise(res => {
      const fp = $('#filePicker'); fp.multiple = !!multiple; fp.value = '';
      fp.onchange = () => res([...fp.files]); fp.click();
    });
  }

  async function uploadMany(files) {
    const urls = [];
    for (let i = 0; i < files.length; i++) {
      toast(`上傳中 ${i + 1} / ${files.length}…`);
      try { urls.push(await uploadFile(files[i])); } catch (e) { toast(e.message, true); }
    }
    if (urls.length) toast(`已上傳 ${urls.length} 張，記得按「儲存變更」`);
    return urls;
  }

  /* ---------- 頭貼圓形裁切器 ---------- */
  const cropModal = $('#cropModal');
  const cropCanvas = $('#cropCanvas');
  const cropCtx = cropCanvas.getContext('2d');
  const cropZoom = $('#cropZoom');
  const cropZoomVal = $('#cropZoomVal');
  const CROP_SIZE = 300;
  const RING_MARGIN = 16;
  const CROP_DIAM = CROP_SIZE - RING_MARGIN * 2; // 268px

  let cropImg = null;
  let cropScale = 1;
  let cropBaseScale = 1;
  let cropX = 0, cropY = 0;
  let dragging = false, dragStartX = 0, dragStartY = 0, originX = 0, originY = 0;

  function clampCrop() {
    if (!cropImg) return;
    const drawW = cropImg.naturalWidth * cropBaseScale * cropScale;
    const drawH = cropImg.naturalHeight * cropBaseScale * cropScale;
    const maxX = Math.max(0, (drawW - CROP_DIAM) / 2);
    const maxY = Math.max(0, (drawH - CROP_DIAM) / 2);
    cropX = Math.max(-maxX, Math.min(maxX, cropX));
    cropY = Math.max(-maxY, Math.min(maxY, cropY));
  }

  function drawCrop() {
    if (!cropImg) return;
    clampCrop();
    cropCtx.clearRect(0, 0, CROP_SIZE, CROP_SIZE);
    cropCtx.fillStyle = '#222';
    cropCtx.fillRect(0, 0, CROP_SIZE, CROP_SIZE);
    const drawW = cropImg.naturalWidth * cropBaseScale * cropScale;
    const drawH = cropImg.naturalHeight * cropBaseScale * cropScale;
    const dx = CROP_SIZE / 2 - drawW / 2 + cropX;
    const dy = CROP_SIZE / 2 - drawH / 2 + cropY;
    cropCtx.drawImage(cropImg, dx, dy, drawW, drawH);
  }

  function openCropper(src) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cropImg = img;
      cropBaseScale = Math.max(CROP_DIAM / img.naturalWidth, CROP_DIAM / img.naturalHeight);
      cropScale = 1; cropX = 0; cropY = 0;
      cropZoom.value = '1';
      cropZoomVal.textContent = '100%';
      cropModal.hidden = false;
      drawCrop();
    };
    img.onerror = () => toast('無法載入圖片進行裁切，請重新選擇圖片檔', true);
    img.src = src;
  }

  function closeCropper() { cropModal.hidden = true; cropImg = null; }

  const stage = $('#cropStage');
  stage.addEventListener('pointerdown', e => {
    dragging = true;
    stage.setPointerCapture(e.pointerId);
    dragStartX = e.clientX; dragStartY = e.clientY;
    originX = cropX; originY = cropY;
  });
  stage.addEventListener('pointermove', e => {
    if (!dragging) return;
    cropX = originX + (e.clientX - dragStartX);
    cropY = originY + (e.clientY - dragStartY);
    drawCrop();
  });
  stage.addEventListener('pointerup', () => { dragging = false; });
  stage.addEventListener('pointercancel', () => { dragging = false; });
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const next = Math.max(1, Math.min(3, cropScale + (e.deltaY < 0 ? 0.08 : -0.08)));
    cropScale = next;
    cropZoom.value = String(next.toFixed(2));
    cropZoomVal.textContent = Math.round(next * 100) + '%';
    drawCrop();
  }, { passive: false });

  cropZoom.addEventListener('input', () => {
    cropScale = parseFloat(cropZoom.value);
    cropZoomVal.textContent = Math.round(cropScale * 100) + '%';
    drawCrop();
  });
  $('#cropReset').onclick = () => {
    cropScale = 1; cropX = 0; cropY = 0;
    cropZoom.value = '1'; cropZoomVal.textContent = '100%';
    drawCrop();
  };
  cropModal.addEventListener('click', e => { if (e.target.closest('[data-crop-close]')) closeCropper(); });

  $('#cropApply').onclick = async () => {
    if (!cropImg) return;
    const btn = $('#cropApply');
    btn.disabled = true;
    try {
      const OUT = 512;
      const out = document.createElement('canvas');
      out.width = OUT; out.height = OUT;
      const octx = out.getContext('2d');
      const ratio = OUT / CROP_DIAM;
      const drawW = cropImg.naturalWidth * cropBaseScale * cropScale * ratio;
      const drawH = cropImg.naturalHeight * cropBaseScale * cropScale * ratio;
      const dx = OUT / 2 - drawW / 2 + cropX * ratio;
      const dy = OUT / 2 - drawH / 2 + cropY * ratio;
      octx.drawImage(cropImg, dx, dy, drawW, drawH);
      const dataUrl = out.toDataURL('image/png');
      toast('上傳裁切後的頭貼中…');
      const url = await uploadDataUrl(dataUrl);
      S.profile.avatar = url;
      setDirty(true);
      closeCropper();
      render();
      toast('頭貼已更新，記得按「儲存變更」');
    } catch (err) {
      toast(err.message, true);
    }
    btn.disabled = false;
  };

  /* ---------- 欄位產生器 ---------- */
  const fmtBar = () => `<div class="fmt-bar">
    <button type="button" class="fmt-btn" data-fmt="bold" title="粗體"><b>B 粗體</b></button>
    <button type="button" class="fmt-btn" data-fmt="orange" title="亮橘色"><span class="fmt-dot" style="background:#FF4D1A"></span>亮橘</button>
    <button type="button" class="fmt-btn" data-fmt="red" title="警示紅"><span class="fmt-dot" style="background:#D93838"></span>紅</button>
    <button type="button" class="fmt-btn" data-fmt="slate" title="灰藍色"><span class="fmt-dot" style="background:#404F68"></span>灰藍</button>
    <button type="button" class="fmt-btn" data-fmt="muted" title="淡灰色"><span class="fmt-dot" style="background:#8A929C"></span>淡灰</button>
    <input type="color" class="fmt-color" value="#FF4D1A" title="選擇自訂顏色" />
    <button type="button" class="fmt-btn" data-fmt="custom" title="套用自訂顏色">套用自訂色</button>
  </div>`;
  const richArea = (path, ph = '') => `<div class="fmt-wrap">${fmtBar()}<textarea data-path="${path}" placeholder="${esc(ph)}">${esc(get(path))}</textarea></div>`;
  const field = (label, path, type = 'text', ph = '') => `<div class="field"><label>${label}</label>${type === 'textarea'
      ? `<textarea data-path="${path}" placeholder="${esc(ph)}">${esc(get(path))}</textarea>`
      : type === 'rich' ? richArea(path, ph)
      : `<input type="text" data-path="${path}" value="${esc(get(path))}" placeholder="${esc(ph)}" />`}</div>`;
  const linesField = (label, path, ph = '') => `<div class="field"><label>${label}</label><textarea data-lines="${path}" placeholder="${esc(ph)}">${esc((get(path) || []).join('\n'))}</textarea></div>`;
  const imgField = (label, path, cls = '') => `<div class="field"><label>${label}</label><div class="img-field">
      <div class="img-prev ${cls}" style="background-image:url('${esc(imgSrc(get(path)))}')"></div>
      <div style="display:grid;gap:8px"><button class="btn ghost sm" data-img="${path}">上傳 / 更換圖片</button>
      ${get(path) ? `<button class="btn danger sm" data-clear="${path}">移除</button>` : ''}</div></div></div>`;
  const avatarField = () => `<div class="field"><label>頭貼（可上傳並拖曳調整裁切範圍）</label><div class="img-field">
      <div class="img-prev round" style="background-image:url('${esc(imgSrc(S.profile.avatar))}')"></div>
      <div style="display:grid;gap:8px">
        <button class="btn primary sm" data-act="crop-upload">上傳並裁切頭貼</button>
        ${S.profile.avatar ? `<button class="btn ghost sm" data-act="crop-current">調整目前頭貼範圍</button>` : ''}
        ${S.profile.avatar ? `<button class="btn danger sm" data-clear="profile.avatar">移除</button>` : ''}
      </div></div></div>`;
  const ops = (list, i, len) => `<div class="ops">
      <button class="btn ghost sm" data-act="up" data-list="${list}" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="上移">↑</button>
      <button class="btn ghost sm" data-act="down" data-list="${list}" data-i="${i}" ${i === len - 1 ? 'disabled' : ''} title="下移">↓</button>
      <button class="btn danger sm" data-act="del" data-list="${list}" data-i="${i}" title="刪除">✕</button></div>`;

  /* ---------- 各分頁 ---------- */
  const TABS = {
    profile: ['個人資料', () => `
      <div class="card"><h3>左側個人資訊</h3>
        ${avatarField()}
        <div class="grid2">
          ${field('名稱（英文 / 主要）', 'profile.name')}
          ${field('副名稱（中文）', 'profile.nameSub')}
          ${field('身分 / 簡介', 'profile.role', 'text', 'Illustrator / 插畫家')}
          <div class="field"><label>委託狀態</label><select data-path="profile.status">
            ${[['open', '開放中（綠）'], ['waitlist', '排單中（黃）'], ['closed', '暫停接單（紅）']].map(([v, t]) => `<option value="${v}" ${S.profile.status === v ? 'selected' : ''}>${t}</option>`).join('')}
          </select></div>
          ${field('狀態文字（留空則不顯示）', 'profile.statusText', 'text', '委託開放中')}
        </div>
      </div>`],

    banner: ['首頁橫幅', () => {
      const bPos = S.banner.pos || '50% 50%';
      const bScale = Number(S.banner.scale || 1);
      return `
      <div class="card"><h3>首頁大型橫幅圖</h3>
        <p class="hint">左側可自由拖曳與放大縮放（滑桿或滾輪），右側會即時預覽 V2 前台實際呈現效果。</p>
        <div class="banner-editor">
          <div class="pos-wrap">
            <label style="font-size:12.5px;color:var(--granite);font-weight:500">1. 拖曳位置與縮放橫幅</label>
            <div class="pos-stage banner-ratio" data-banner-pos="1">
              ${S.banner.image ? `<img src="${esc(imgSrc(S.banner.image))}" alt="" style="object-position:${esc(bPos)};transform-origin:${esc(bPos)};scale:${bScale}" />` : ''}
              <span class="pos-badge">${S.banner.image ? `拖曳 / 滾輪縮放 · ${esc(bPos)} · ${Math.round(bScale * 100)}%` : '尚未上傳橫幅圖'}</span>
            </div>
            ${S.banner.image ? `<div class="pos-zoom"><span>縮放</span><input type="range" min="1" max="2.5" step="0.02" value="${bScale}" data-zoom-banner="1" /><span class="zoom-val">${Math.round(bScale * 100)}%</span></div>` : ''}
            <div class="pos-actions">
              <button type="button" class="btn ghost sm" data-img="banner.image">上傳 / 更換圖片</button>
              ${S.banner.image ? `<button type="button" class="btn ghost sm" data-act="banner-pos-reset">重設</button>` : ''}
              ${S.banner.image ? `<button type="button" class="btn danger sm" data-clear="banner.image">移除</button>` : ''}
            </div>
          </div>
          <div class="live-preview-box">
            <label>2. 前台實際呈現即時預覽（V2 CD 播放器版）</label>
            <div class="v2-mini" aria-hidden="true">
              <div class="v2-mini-banner">
                ${S.banner.image ? `<img id="v2MiniBannerImg" src="${esc(imgSrc(S.banner.image))}" alt="" style="object-position:${esc(bPos)};transform-origin:${esc(bPos)};scale:${bScale}" />` : ''}
              </div>
              <div class="v2-mini-cd"></div>
              <div class="v2-mini-dock"></div>
              <div class="v2-mini-ribbon"></div>
            </div>
            <p class="hint" style="margin:0">拖曳或放大左側圖片時，這裡會即時同步顯示 CD 與亮橘條壓過後的實際構圖。</p>
          </div>
        </div>
        <div class="grid2">
          <div class="field"><label>電視機雜訊效果</label><select data-path="banner.noise">
            ${[['off', '關閉'], ['low', '輕微'], ['medium', '標準（推薦）'], ['high', '強烈']].map(([v, t]) => `<option value="${v}" ${(S.banner.noise || 'medium') === v ? 'selected' : ''}>${t}</option>`).join('')}
          </select></div>
          ${field('年份（顯示於品牌標記與頁尾）', 'banner.year', 'text', '2026')}
        </div>
      </div>`;
    }],

    socials: ['社群連結', () => `
      <div class="card"><h3>社群連結 <button class="btn ghost sm" data-act="add-social">＋ 新增</button></h3>
        <p class="hint">支援 Threads、X、Instagram、Facebook、Pixiv、Plurk、YouTube、Discord、Email、網站。Email 請填 mailto:you@example.com</p>
        ${S.socials.map((s, i) => `<div class="row">
          <div class="ico">${socialIcon(s.type)}<select data-path="socials.${i}.type" data-rerender>
            ${Object.entries(SOCIAL_TYPES).map(([k, v]) => `<option value="${k}" ${s.type === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></div>
          <input type="text" data-path="socials.${i}.label" value="${esc(s.label)}" placeholder="顯示文字" />
          <input type="text" data-path="socials.${i}.url" value="${esc(s.url)}" placeholder="https://..." />
          ${ops('socials', i, S.socials.length)}</div>`).join('') || '<div class="empty-tip">尚無連結</div>'}
      </div>`],

    notices: ['委託注意事項', () => `
      <div class="card"><h3>委託注意事項（首頁左下白框） <button class="btn ghost sm" data-act="add-notice">＋ 新增一條</button></h3>
        <p class="hint">選取文字後點擊上方「B 粗體」或顏色按鈕即可強調重點；每條皆可換行。</p>
        ${S.notices.map((n, i) => `<div class="notice-row"><span class="n">${pad(i + 1)}</span>
          ${richArea(`notices.${i}`)}${ops('notices', i, S.notices.length)}</div>`).join('') || '<div class="empty-tip">尚無注意事項</div>'}
      </div>`],

    process: ['流程與付款方式', () => `
      <div class="card"><h3>流程與付款方式（首頁右下白框） <button class="btn ghost sm" data-act="add-process">＋ 新增一條</button></h3>
        <p class="hint">選取文字後點擊上方「B 粗體」或顏色按鈕即可強調重點；會顯示在首頁「流程與付款方式」白框中。</p>
        ${(S.process || []).map((n, i) => `<div class="notice-row"><span class="n">${pad(i + 1)}</span>
          ${richArea(`process.${i}`)}${ops('process', i, S.process.length)}</div>`).join('') || '<div class="empty-tip">尚無流程與付款方式，點「＋ 新增一條」開始填寫</div>'}
      </div>`],

    queue: ['排單進度', () => {
      const Q = S.queue || [];
      const PAYS = ['未付', '已付訂', '全額', '已結清'];
      const STATS = ['未開始', '進行中', '完成'];
      const STAGES = ['', '草圖', '線稿+底色', '上色', '完稿', '交稿'];
      const payCls = v => v === '已結清' ? 'pay-paid' : v === '全額' ? 'pay-full' : v === '已付訂' ? 'pay-dep' : 'pay-unpaid';
      const stCls = v => v === '完成' ? 'st-done' : v === '進行中' ? 'st-doing' : 'st-todo';
      const stgCls = v => v === '草圖' ? 'stg-sketch' : v === '線稿+底色' ? 'stg-line' : v === '上色' ? 'stg-color' : v === '完稿' ? 'stg-finish' : v === '交稿' ? 'stg-deliver' : 'stg-empty';
      const rows = Q.map((q, i) => ({ q, i })).filter(x => queueFilter === 'all' || (x.q.status || '未開始') === queueFilter);
      return `
      <div class="q-toolbar">
        <button type="button" class="btn primary" data-act="add-queue">＋ 新增一筆排單</button>
        <span style="margin-left:auto;color:var(--granite)">篩選進度：</span>
        <select id="queueFilter">
          <option value="all" ${queueFilter === 'all' ? 'selected' : ''}>全部（${Q.length}）</option>
          ${STATS.map(s => `<option value="${s}" ${queueFilter === s ? 'selected' : ''}>${s}（${Q.filter(x => (x.status || '未開始') === s).length}）</option>`).join('')}
        </select>
      </div>
      <p class="hint">前台只會公開顯示 <b>排單順序、委託人、進度、付款狀態</b> 四欄；其餘「委託項目、總額、訂金費用、備註需求」僅供你於後台管理備忘，不會出現在前台。</p>
      <div class="q-sheet-wrap">
        <table class="q-sheet">
          <thead>
            <tr>
              <th style="text-align:center">順序</th>
              <th style="min-width:130px">委託人</th>
              <th style="min-width:180px">委託項目（後台）</th>
              <th>付款</th>
              <th style="text-align:right">總額</th>
              <th style="text-align:right">訂金費用</th>
              <th>進度狀態</th>
              <th>進度階段</th>
              <th style="min-width:180px">備註需求（後台）</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(({ q, i }) => `<tr>
              <td class="q-num">#${pad(i + 1)}</td>
              <td><input type="text" data-path="queue.${i}.client" value="${esc(q.client)}" placeholder="委託人姓名" /></td>
              <td><input type="text" data-path="queue.${i}.item" value="${esc(q.item)}" placeholder="例：雙人半身彩稿" /></td>
              <td><select class="tag-sel ${payCls(q.payment)}" data-path="queue.${i}.payment" data-rerender>
                ${PAYS.map(v => `<option value="${v}" ${(q.payment || '未付') === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select></td>
              <td><input type="text" class="num-col" data-path="queue.${i}.total" value="${esc(q.total)}" placeholder="0" /></td>
              <td><input type="text" class="num-col" data-path="queue.${i}.deposit" value="${esc(q.deposit)}" placeholder="0" /></td>
              <td><select class="tag-sel ${stCls(q.status)}" data-path="queue.${i}.status" data-rerender>
                ${STATS.map(v => `<option value="${v}" ${(q.status || '未開始') === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select></td>
              <td><select class="tag-sel ${stgCls(q.stage)}" data-path="queue.${i}.stage" data-rerender>
                ${STAGES.map(v => `<option value="${v}" ${(q.stage || '') === v ? 'selected' : ''}>${v || '—'}</option>`).join('')}
              </select></td>
              <td><input type="text" data-path="queue.${i}.note" value="${esc(q.note)}" placeholder="截稿日 / 備註" /></td>
              <td>${ops('queue', i, Q.length)}</td>
            </tr>`).join('') || '<tr><td colspan="10" class="empty-tip" style="color:#8a9099">尚無排單資料，點擊「＋ 新增一筆排單」開始建立</td></tr>'}
          </tbody>
        </table>
      </div>`;
    }],

    commissions: ['委託項目', () => `
      <p class="hint" style="margin:0 0 16px">每個項目會以「01、02…」編號卡片呈現，點開可看詳細說明與範例圖。可直接拖曳左側預覽圖來調整「卡片封面」與「點開側欄」的圖片位置。</p>
      ${S.commissions.map((c, i) => {
        const pt = c._posTab === 'modal' ? 'modal' : 'cover';
        const curPos = pt === 'modal' ? (c.modalPos || c.coverPos || '50% 50%') : (c.coverPos || '50% 50%');
        const curScale = Number(pt === 'modal' ? (c.modalScale || c.coverScale || 1) : (c.coverScale || 1));
        const sKey = pt === 'modal' ? 'modalScale' : 'coverScale';
        return `<details class="item" ${c._open ? 'open' : ''} data-open="${i}">
        <summary><span class="num">${pad(i + 1)}</span><span class="thumb" style="background-image:url('${esc(imgSrc(c.cover))}');background-position:${esc(c.coverPos || '50% 50%')}"></span>
          <span class="t">${esc(c.title) || '(未命名)'}<small>${esc(c.en)} · ${esc(c.price)}</small></span>${ops('commissions', i, S.commissions.length)}</summary>
        <div class="body">
          <div class="pos-wrap">
            <label style="font-size:12.5px;color:var(--granite);font-weight:500">封面與側欄（可拖曳與縮放）</label>
            <div class="pos-tabs">
              <button type="button" class="${pt === 'cover' ? 'on' : ''}" data-act="pos-tab" data-i="${i}" data-pt="cover">卡片封面</button>
              <button type="button" class="${pt === 'modal' ? 'on' : ''}" data-act="pos-tab" data-i="${i}" data-pt="modal">點開側欄</button>
            </div>
            <div class="pos-stage ${pt === 'modal' ? 'modal-ratio' : ''}" data-pos-i="${i}" data-pos-key="${pt === 'modal' ? 'modalPos' : 'coverPos'}" data-scale-key="${sKey}">
              ${c.cover ? `<img src="${esc(imgSrc(c.cover))}" alt="" style="object-position:${esc(curPos)};transform-origin:${esc(curPos)};scale:${curScale}" />` : ''}
              ${c.cover && pt === 'cover' ? `<span class="pos-overlay-play">PLAY</span>` : ''}
              <span class="pos-badge">${c.cover ? `${esc(curPos)} · ${Math.round(curScale * 100)}%` : '尚未上傳圖片'}</span>
            </div>
            ${c.cover ? `<div class="pos-zoom"><span>縮放</span><input type="range" min="1" max="2.5" step="0.02" value="${curScale}" data-zoom-i="${i}" data-scale-key="${sKey}" /><span class="zoom-val">${Math.round(curScale * 100)}%</span></div>` : ''}
            <div class="pos-actions">
              <button type="button" class="btn ghost sm" data-img="commissions.${i}.cover">上傳 / 更換圖片</button>
              ${c.cover ? `<button type="button" class="btn ghost sm" data-act="pos-reset" data-i="${i}" data-pt="${pt}">重設</button>` : ''}
              ${c.cover ? `<button type="button" class="btn danger sm" data-clear="commissions.${i}.cover">移除</button>` : ''}
            </div>
          </div>
          <div>
            <div class="grid2">${field('中文名稱', `commissions.${i}.title`)}${field('英文名稱', `commissions.${i}.en`)}</div>
            ${field('價格', `commissions.${i}.price`, 'text', 'NT$ 1,000 起')}
            ${field('說明（可選取文字套用粗體或顏色）', `commissions.${i}.desc`, 'rich')}
            ${linesField('規格細項（一行一項）', `commissions.${i}.details`, '尺寸 A4 300dpi\n工期約 14 天')}
            <div class="field"><label>範例圖（${(c.examples || []).length} 張）</label><div class="ex-grid">
              ${(c.examples || []).map((u, k) => `<div class="ex" style="background-image:url('${esc(imgSrc(u))}')"><button class="del" data-act="del-ex" data-i="${i}" data-k="${k}">✕</button></div>`).join('')}
              <button class="ex-add" data-act="add-ex" data-i="${i}">＋ 上傳範例<br>(可多選)</button></div></div>
          </div>
        </div></details>`;
      }).join('')}
      <button class="btn primary" data-act="add-commission">＋ 新增委託項目</button>`],

    settings: ['設定', () => mode === 'local' ? `
      <div class="card"><h3>修改本機後台密碼</h3>
        <div class="grid2" style="max-width:560px">
          <div class="field"><label>舊密碼</label><input type="password" id="oldPw" /></div>
          <div class="field"><label>新密碼（至少 6 碼）</label><input type="password" id="newPw" /></div>
        </div>
        <button class="btn primary" data-act="change-pw">更新密碼</button>
      </div>
      <div class="card"><h3>小提示</h3><p class="hint" style="margin:0">
        • 所有修改需按右上「儲存變更」（或 Ctrl+S）才會生效。<br>
        • 若網站已部署到 GitHub Pages，請於正式網址打開 <code>admin.html</code> 並以 GitHub Token 登入編輯。</p></div>` : `
      <div class="card"><h3>目前連線資訊（GitHub 模式）</h3>
        <p class="hint" style="margin:0">
          • 倉庫：<b>${esc(ghCfg.repo)}</b>（分支：<code>${esc(ghCfg.branch)}</code>）<br>
          • 按下「儲存變更」後，資料會直接提交至 GitHub，GitHub Pages 通常會在 30–60 秒內完成更新。<br>
          • 若要更換或撤銷權限，請至 GitHub → Settings → Developer settings → Personal access tokens 管理。
        </p>
      </div>`],
  };

  function render() {
    panel.querySelectorAll('details[data-open]').forEach(d => { const c = S.commissions[+d.dataset.open]; if (c) c._open = d.open; });
    const y = window.scrollY;
    $('#tabTitle').textContent = TABS[tab][0];
    panel.classList.toggle('wide-panel', tab === 'queue');
    panel.innerHTML = TABS[tab][1]();
    document.querySelectorAll('.nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    window.scrollTo(0, y);
  }

  /* ---------- 事件 ---------- */
  function applyStageVisual(wrap, pos, scale, isBanner) {
    const img = wrap.querySelector('.pos-stage img');
    if (img) {
      img.style.objectPosition = pos;
      img.style.transformOrigin = pos;
      img.style.scale = String(scale);
    }
    const badge = wrap.querySelector('.pos-badge');
    if (badge) badge.textContent = isBanner ? `拖曳 / 滾輪縮放 · ${pos} · ${Math.round(scale * 100)}%` : `${pos} · ${Math.round(scale * 100)}%`;
    const zVal = wrap.querySelector('.zoom-val');
    if (zVal) zVal.textContent = Math.round(scale * 100) + '%';
    const range = wrap.querySelector('input[type="range"]');
    if (range) range.value = String(scale);
    if (isBanner) {
      const mini = $('#v2MiniBannerImg');
      if (mini) {
        mini.style.objectPosition = pos;
        mini.style.transformOrigin = pos;
        mini.style.scale = String(scale);
      }
    }
  }

  panel.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.zoomBanner) {
      const s = Math.max(1, Math.min(2.5, parseFloat(el.value) || 1));
      S.banner.scale = Number(s.toFixed(2));
      applyStageVisual(el.closest('.pos-wrap'), S.banner.pos || '50% 50%', S.banner.scale, true);
      setDirty(true);
      return;
    }
    if (el.dataset.zoomI !== undefined) {
      const i = +el.dataset.zoomI, sKey = el.dataset.scaleKey;
      const pKey = sKey === 'modalScale' ? 'modalPos' : 'coverPos';
      const s = Math.max(1, Math.min(2.5, parseFloat(el.value) || 1));
      S.commissions[i][sKey] = Number(s.toFixed(2));
      const pos = S.commissions[i][pKey] || S.commissions[i].coverPos || '50% 50%';
      applyStageVisual(el.closest('.pos-wrap'), pos, S.commissions[i][sKey], false);
      setDirty(true);
      return;
    }
    if (el.dataset.path) { set(el.dataset.path, el.value); setDirty(true); }
    else if (el.dataset.lines) { set(el.dataset.lines, el.value.split('\n').map(s => s.trim()).filter(Boolean)); setDirty(true); }
  });
  panel.addEventListener('change', e => {
    if (e.target.dataset.rerender !== undefined) render();
    if (e.target.id === 'workFilter') { workFilter = e.target.value; render(); }
    if (e.target.id === 'queueFilter') { queueFilter = e.target.value; render(); }
  });

  panel.addEventListener('click', async e => {
    const fmt = e.target.closest('[data-fmt]');
    if (fmt) {
      const wrap = fmt.closest('.fmt-wrap');
      const ta = wrap?.querySelector('textarea');
      if (!ta) return;
      const start = ta.selectionStart, end = ta.selectionEnd;
      const sel = ta.value.slice(start, end) || '強調文字';
      const type = fmt.dataset.fmt;
      let open = '', close = '';
      if (type === 'bold') { open = '**'; close = '**'; }
      else if (type === 'custom') {
        const hex = wrap.querySelector('.fmt-color')?.value || '#FF4D1A';
        open = `[${hex}]`; close = '[/#]';
      } else { open = `[${type}]`; close = `[/${type}]`; }
      ta.value = ta.value.slice(0, start) + open + sel + close + ta.value.slice(end);
      set(ta.dataset.path, ta.value);
      setDirty(true);
      ta.focus();
      ta.setSelectionRange(start + open.length, start + open.length + sel.length);
      return;
    }
    const el = e.target.closest('[data-act],[data-img],[data-clear]');
    if (!el) return;
    if (el.closest('summary')) e.preventDefault();
    if (el.dataset.img) {
      e.preventDefault();
      const [f] = await pickFiles(false); if (!f) return;
      const [u] = await uploadMany([f]); if (u) { set(el.dataset.img, u); setDirty(true); render(); }
      return;
    }
    if (el.dataset.clear) { e.preventDefault(); set(el.dataset.clear, ''); setDirty(true); render(); return; }

    const act = el.dataset.act, i = +el.dataset.i, list = el.dataset.list && get(el.dataset.list);
    switch (act) {
      case 'crop-upload': {
        const [f] = await pickFiles(false); if (!f) return;
        try { openCropper(await readFile(f)); } catch (err) { toast(err.message, true); }
        return;
      }
      case 'crop-current': {
        if (S.profile.avatar) openCropper(imgSrc(S.profile.avatar));
        return;
      }
      case 'banner-pos-reset': {
        S.banner.pos = '50% 50%';
        S.banner.scale = 1;
        break;
      }
      case 'pos-tab': {
        S.commissions[i]._posTab = el.dataset.pt;
        S.commissions[i]._open = true;
        render(); return;
      }
      case 'pos-reset': {
        const key = el.dataset.pt === 'modal' ? 'modalPos' : 'coverPos';
        const sKey = el.dataset.pt === 'modal' ? 'modalScale' : 'coverScale';
        S.commissions[i][key] = '50% 50%';
        S.commissions[i][sKey] = 1;
        S.commissions[i]._open = true;
        break;
      }
      case 'up': [list[i - 1], list[i]] = [list[i], list[i - 1]]; break;
      case 'down': [list[i + 1], list[i]] = [list[i], list[i + 1]]; break;
      case 'del': {
        if (!confirm('確定刪除？')) return;
        list.splice(i, 1); break;
      }
      case 'add-social': S.socials.push({ type: 'threads', label: '', url: '' }); break;
      case 'add-notice': S.notices.push(''); break;
      case 'add-process': (S.process ||= []).push(''); break;
      case 'add-queue': (S.queue ||= []).push({ id: uid('q'), client: '', item: '', payment: '未付', total: '', deposit: '', status: '未開始', stage: '', note: '' }); break;
      case 'add-commission': S.commissions.push({ id: uid('c'), title: '新委託項目', en: 'NEW', price: 'NT$ ', cover: '', coverPos: '50% 50%', desc: '', details: [], examples: [], _open: true }); break;
      case 'del-ex': S.commissions[i].examples.splice(+el.dataset.k, 1); break;
      case 'add-ex': {
        const urls = await uploadMany(await pickFiles(true)); if (!urls.length) return;
        (S.commissions[i].examples ||= []).push(...urls); S.commissions[i]._open = true; break;
      }
      case 'change-pw': {
        try {
          await localApi('/api/password', { method: 'POST', body: JSON.stringify({ oldPassword: $('#oldPw').value, newPassword: $('#newPw').value }) });
          toast('密碼已更新，請重新登入'); setTimeout(showLogin, 1200);
        } catch (err) { toast(err.message, true); }
        return;
      }
      default: return;
    }
    setDirty(true); render();
  });

  /* ---------- 封面 / 側欄圖片拖曳調整位置 ---------- */
  let posDrag = null;
  function parsePos(str) {
    const m = String(str || '50% 50%').match(/(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [50, 50];
  }
  panel.addEventListener('pointerdown', e => {
    const st = e.target.closest('.pos-stage');
    if (!st) return;
    if (st.dataset.bannerPos) {
      if (!S.banner.image) return;
      const [sx, sy] = parsePos(S.banner.pos || '50% 50%');
      posDrag = { st, isBanner: true, startX: e.clientX, startY: e.clientY, sx, sy, w: st.clientWidth || 400, h: st.clientHeight || 225 };
      st.setPointerCapture(e.pointerId);
      return;
    }
    const i = +st.dataset.posI, key = st.dataset.posKey, c = S.commissions[i];
    if (!c || !c.cover) return;
    const [sx, sy] = parsePos(c[key] || c.coverPos || '50% 50%');
    posDrag = { st, i, key, startX: e.clientX, startY: e.clientY, sx, sy, w: st.clientWidth || 200, h: st.clientHeight || 260 };
    st.setPointerCapture(e.pointerId);
  });
  panel.addEventListener('pointermove', e => {
    if (!posDrag) return;
    const dx = ((e.clientX - posDrag.startX) / posDrag.w) * 100;
    const dy = ((e.clientY - posDrag.startY) / posDrag.h) * 100;
    const nx = Math.max(0, Math.min(100, Math.round(posDrag.sx - dx)));
    const ny = Math.max(0, Math.min(100, Math.round(posDrag.sy - dy)));
    const val = `${nx}% ${ny}%`;
    const wrap = posDrag.st.closest('.pos-wrap');
    if (posDrag.isBanner) {
      S.banner.pos = val;
      applyStageVisual(wrap, val, Number(S.banner.scale || 1), true);
    } else {
      S.commissions[posDrag.i][posDrag.key] = val;
      const sKey = posDrag.key === 'modalPos' ? 'modalScale' : 'coverScale';
      const sc = Number(S.commissions[posDrag.i][sKey] || S.commissions[posDrag.i].coverScale || 1);
      applyStageVisual(wrap, val, sc, false);
      if (posDrag.key === 'coverPos') {
        const thumb = posDrag.st.closest('details.item')?.querySelector('summary .thumb');
        if (thumb) thumb.style.backgroundPosition = val;
      }
    }
    setDirty(true);
  });
  panel.addEventListener('pointerup', () => { posDrag = null; });
  panel.addEventListener('pointercancel', () => { posDrag = null; });
  panel.addEventListener('wheel', e => {
    const st = e.target.closest('.pos-stage');
    if (!st) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    const wrap = st.closest('.pos-wrap');
    if (st.dataset.bannerPos) {
      if (!S.banner.image) return;
      const next = Math.max(1, Math.min(2.5, Number(S.banner.scale || 1) + step));
      S.banner.scale = Number(next.toFixed(2));
      applyStageVisual(wrap, S.banner.pos || '50% 50%', S.banner.scale, true);
    } else {
      const i = +st.dataset.posI, sKey = st.dataset.scaleKey, pKey = st.dataset.posKey;
      const c = S.commissions[i];
      if (!c || !c.cover) return;
      const cur = Number(c[sKey] || c.coverScale || 1);
      const next = Math.max(1, Math.min(2.5, cur + step));
      c[sKey] = Number(next.toFixed(2));
      applyStageVisual(wrap, c[pKey] || c.coverPos || '50% 50%', c[sKey], false);
    }
    setDirty(true);
  }, { passive: false });

  document.querySelectorAll('.nav [data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; window.scrollTo(0, 0); render(); });

  $('#saveBtn').onclick = async () => {
    const btn = $('#saveBtn'); btn.disabled = true;
    try {
      const clean = JSON.parse(JSON.stringify(S, (k, v) => (k === '_open' || k === '_posTab') ? undefined : v));
      if (mode === 'local') {
        await localApi('/api/data', { method: 'PUT', body: JSON.stringify(clean) });
        setDirty(false);
        toast('✓ 本機已儲存，正在同步到 GitHub 線上網站…');
        try {
          await localApi('/api/publish', { method: 'POST' });
          toast('✓ 已同步到線上網站！約 30–60 秒後自動更新');
        } catch (pubErr) {
          toast('本機已儲存，但同步 GitHub 失敗：' + pubErr.message, true);
        }
      } else {
        const content = toBase64Utf8(JSON.stringify(clean, null, 2) + '\n');
        const res = await ghApi(`/repos/${ghCfg.repo}/contents/data/data.json`, {
          method: 'PUT',
          body: JSON.stringify({ message: 'update site data', content, sha: ghCfg.dataSha, branch: ghCfg.branch }),
        });
        ghCfg.dataSha = res.content.sha;
        setDirty(false); toast('✓ 已儲存至 GitHub，約 30–60 秒後網站自動更新');
      }
    } catch (e) { toast(e.message, true); }
    btn.disabled = false;
  };
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); $('#saveBtn').click(); }
    if (e.key === 'Escape' && !cropModal.hidden) closeCropper();
  });
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- 登入模式切換 & 初始化 ---------- */
  function setModeUI(m) {
    mode = m;
    $('#loginErr').textContent = '';
    $('#modeTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    $('#ghForm').hidden = m !== 'github';
    $('#localForm').hidden = m !== 'local';
  }
  $('#modeTabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (b) setModeUI(b.dataset.mode);
  });

  // 自動推測 GitHub Pages 網址對應的 owner/repo
  function guessGhRepo() {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
    if (!m) return '';
    const owner = m[1];
    const seg = location.pathname.split('/').filter(Boolean)[0];
    if (!seg || seg.endsWith('.html')) return `${owner}/${owner}.github.io`;
    return `${owner}/${seg}`;
  }

  function showLogin() {
    token = ''; ghCfg = null;
    sessionStorage.removeItem('adm_token');
    sessionStorage.removeItem('adm_gh');
    localStorage.removeItem('adm_gh');
    $('#app').hidden = true; $('#login').hidden = false;
  }

  function normalizeData(d) {
    d.profile ||= {};
    d.banner ||= { image: d.hero?.image || 'uploads/samples/banner.svg', year: d.hero?.year || '2026', noise: 'medium' };
    delete d.hero;
    d.socials ||= []; d.notices ||= []; d.process ||= []; d.queue ||= []; d.commissions ||= []; d.works ||= [];
    return d;
  }

  async function enterLocal() {
    S = normalizeData(await (await fetch('/api/data', { cache: 'no-store' })).json());
    $('#modeBadge').textContent = '本機模式';
    $('#login').hidden = true; $('#app').hidden = false; setDirty(false); render();
  }

  async function enterGithub(cfg) {
    ghCfg = cfg;
    const f = await ghApi(`/repos/${ghCfg.repo}/contents/data/data.json?ref=${encodeURIComponent(ghCfg.branch)}`);
    ghCfg.dataSha = f.sha;
    S = normalizeData(JSON.parse(fromBase64Utf8(f.content)));
    $('#modeBadge').textContent = 'GitHub：' + ghCfg.repo.split('/')[1];
    $('#login').hidden = true; $('#app').hidden = false; setDirty(false); render();
  }

  $('#localForm').onsubmit = async e => {
    e.preventDefault(); $('#loginErr').textContent = '';
    try {
      const r = await localApi('/api/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) });
      token = r.token; sessionStorage.setItem('adm_token', token); $('#pw').value = '';
      await enterLocal();
    } catch (err) { $('#loginErr').textContent = err.message; }
  };

  $('#ghForm').onsubmit = async e => {
    e.preventDefault(); $('#loginErr').textContent = '';
    const btn = $('#ghSubmit'); btn.disabled = true;
    try {
      const cfg = {
        repo: $('#ghRepo').value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$|\/+$/g, ''),
        branch: $('#ghBranch').value.trim() || 'main',
        token: $('#ghToken').value.trim(),
      };
      if (!/^[^/]+\/[^/]+$/.test(cfg.repo)) throw new Error('倉庫格式請填 owner/repo');
      await enterGithub(cfg);
      const store = $('#ghRemember').checked ? localStorage : sessionStorage;
      store.setItem('adm_gh', JSON.stringify(cfg));
    } catch (err) {
      ghCfg = null;
      $('#loginErr').textContent = err.message;
    }
    btn.disabled = false;
  };

  $('#logout').onclick = () => { if (dirty && !confirm('尚有未儲存的變更，確定登出？')) return; setDirty(false); showLogin(); };

  // 啟動初始化
  setModeUI(mode);
  const guessed = guessGhRepo();
  if (guessed) $('#ghRepo').value = guessed;

  const savedGh = localStorage.getItem('adm_gh') || sessionStorage.getItem('adm_gh');
  if (savedGh) {
    try {
      const cfg = JSON.parse(savedGh);
      setModeUI('github');
      enterGithub(cfg).catch(() => showLogin());
      return;
    } catch {}
  }
  if (isLocalHost && token) {
    localApi('/api/check').then(enterLocal).catch(() => showLogin());
  }
})();
