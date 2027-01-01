/**
 * 個人委託網站 - 本機開發/預覽伺服器（零外部依賴，只需 Node.js）
 * 啟動：node server.js   → 前台 http://localhost:3000   後台 http://localhost:3000/admin
 * 預設後台密碼：admin123（登入後請至「設定」修改）
 *
 * 註：若部署到 GitHub Pages，不需要啟動此檔案，前後台皆以純靜態 + GitHub API 運作。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const UP = path.join(ROOT, 'uploads');
const SAMPLES = path.join(UP, 'samples');
const DATA_DIR = path.join(ROOT, 'data');
const DATA = path.join(DATA_DIR, 'data.json');
const CONF = path.join(DATA_DIR, 'config.json');
const MAX_BODY = 40 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
};
const IMG_EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
const BLOCKED = new Set(['server.js', '啟動網站.bat', 'data/config.json', 'data/data.json.bak']);

function hashPw(pw, salt) { return crypto.scryptSync(pw, salt, 64).toString('hex'); }

function placeholderSvg(label, a, b, w = 600, h = 800) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<circle cx="${w * 0.62}" cy="${h * 0.42}" r="${Math.min(w, h) * 0.26}" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="2"/>
<ellipse cx="${w / 2}" cy="${h * 0.5}" rx="${w * 0.45}" ry="${h * 0.12}" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="1.5" transform="rotate(-18 ${w / 2} ${h / 2})"/>
<text x="50%" y="${h * 0.88}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(w / 16)}" letter-spacing="4" fill="#ffffff" fill-opacity=".8">${label}</text>
</svg>`;
}

function seed() {
  [DATA_DIR, UP, SAMPLES].forEach(d => fs.mkdirSync(d, { recursive: true }));
  if (!fs.existsSync(CONF)) {
    const salt = crypto.randomBytes(16).toString('hex');
    fs.writeFileSync(CONF, JSON.stringify({ salt, hash: hashPw('admin123', salt) }, null, 2));
  }
  if (fs.existsSync(DATA)) return;
  const pal = [['#404F68', '#777777'], ['#4A4A4A', '#C4C4C4'], ['#333333', '#404F68'], ['#777777', '#C4C4C4'], ['#404F68', '#333333']];
  const names = ['HEADSHOT', 'HALF BODY', 'FULL BODY', 'CHIBI', 'ILLUSTRATION'];
  names.forEach((n, i) => fs.writeFileSync(path.join(SAMPLES, `c${i + 1}.svg`), placeholderSvg(n, pal[i][0], pal[i][1])));
  for (let i = 1; i <= 10; i++) {
    const p = pal[i % 5]; const tall = i % 3 !== 0;
    fs.writeFileSync(path.join(SAMPLES, `w${i}.svg`), placeholderSvg(`WORK ${String(i).padStart(2, '0')}`, p[0], p[1], 600, tall ? 800 : 480));
  }
  fs.writeFileSync(path.join(SAMPLES, 'avatar.svg'), placeholderSvg('', '#404F68', '#C4C4C4', 400, 400));

  const cat = ['headshot', 'halfbody', 'fullbody', 'chibi', 'illust'];
  const data = {
    profile: {
      name: 'YOUR NAME', nameSub: '你的名字', role: 'Illustrator / 插畫家',
      avatar: 'uploads/samples/avatar.svg', status: 'open', statusText: '委託開放中',
    },
    banner: {
      image: 'uploads/samples/banner.svg',
      year: '2026',
      noise: 'medium',
    },
    socials: [
      { type: 'threads', label: '@your_id', url: 'https://www.threads.net/' },
      { type: 'x', label: '@your_id', url: 'https://x.com/' },
      { type: 'instagram', label: 'your_id', url: 'https://instagram.com/' },
      { type: 'pixiv', label: 'your pixiv', url: 'https://www.pixiv.net/' },
      { type: 'email', label: 'you@example.com', url: 'mailto:you@example.com' },
    ],
    notices: [
      '委託前請先詳閱所有須知，下單即視為同意。',
      '採先付款後開工，可分期（50% 訂金 + 50% 尾款）。',
      '草稿階段可免費修改 2 次，線稿後僅接受小幅調整。',
      '完成作品可能用於個人作品集展示，如需保密請事先告知。',
      '禁止將作品用於 AI 訓練、轉售或未經授權的商業用途。',
    ],
    commissions: [
      { id: cat[0], title: '大頭貼', en: 'HEADSHOT', price: 'NT$ 800 起', cover: 'uploads/samples/c1.svg', desc: '胸口以上的角色頭像，適合社群頭貼使用。', details: ['尺寸 2000×2000 px', '簡單背景', '工期約 7–14 天'], examples: ['uploads/samples/w1.svg', 'uploads/samples/w2.svg'] },
      { id: cat[1], title: '半身', en: 'HALF BODY', price: 'NT$ 1,500 起', cover: 'uploads/samples/c2.svg', desc: '腰部以上半身構圖，可含簡單動作與表情。', details: ['尺寸 A4 300dpi', '單色/漸層背景', '工期約 14–21 天'], examples: ['uploads/samples/w3.svg'] },
      { id: cat[2], title: '全身', en: 'FULL BODY', price: 'NT$ 2,500 起', cover: 'uploads/samples/c3.svg', desc: '完整全身立繪，適合角色設定與展示。', details: ['尺寸 A4 300dpi', '透明/簡單背景', '工期約 21–30 天'], examples: ['uploads/samples/w4.svg', 'uploads/samples/w5.svg'] },
      { id: cat[3], title: 'Q 版', en: 'CHIBI', price: 'NT$ 600 起', cover: 'uploads/samples/c4.svg', desc: '可愛 Q 版角色，適合貼圖、周邊製作。', details: ['尺寸 1500×1500 px', '透明背景', '工期約 7 天'], examples: ['uploads/samples/w6.svg'] },
      { id: cat[4], title: '插圖', en: 'ILLUSTRATION', price: 'NT$ 5,000 起', cover: 'uploads/samples/c5.svg', desc: '含完整場景背景的一張插畫，可多人。', details: ['尺寸依需求', '完整背景', '工期約 30–45 天'], examples: ['uploads/samples/w7.svg'] },
    ],
    works: Array.from({ length: 10 }, (_, i) => ({
      id: 'w' + (i + 1), title: `Work ${String(i + 1).padStart(2, '0')}`, category: cat[i % 5],
      image: `uploads/samples/w${i + 1}.svg`, date: `2026-${String((i % 12) + 1).padStart(2, '0')}`, desc: '',
    })),
  };
  fs.writeFileSync(DATA, JSON.stringify(data, null, 2));
}

const tokens = new Map();
function auth(req) {
  const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const exp = tokens.get(t);
  if (!exp) return false;
  if (Date.now() > exp) { tokens.delete(t); return false; }
  return true;
}
function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(new Error('檔案過大')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('格式錯誤')); } });
    req.on('error', reject);
  });
}
function serveFile(res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    const ext = path.extname(file).toLowerCase();
    const hdr = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size };
    if (['.json', '.html', '.js', '.css'].includes(ext)) hdr['Cache-Control'] = 'no-store';
    res.writeHead(200, hdr);
    fs.createReadStream(file).pipe(res);
  });
}
function safeJoin(base, p) {
  const f = path.normalize(path.join(base, p));
  return f.startsWith(base) ? f : null;
}
function cleanupUploads(dataStr) {
  try {
    for (const f of fs.readdirSync(UP)) {
      const full = path.join(UP, f);
      if (fs.statSync(full).isFile() && !dataStr.includes('uploads/' + f)) fs.unlinkSync(full);
    }
  } catch (e) { console.error('cleanup', e.message); }
}

async function api(req, res, url) {
  const m = req.method;
  try {
    if (url === '/api/data' && m === 'GET') {
      return send(res, 200, JSON.parse(fs.readFileSync(DATA, 'utf8')));
    }
    if (url === '/api/login' && m === 'POST') {
      const { password } = await readBody(req);
      const c = JSON.parse(fs.readFileSync(CONF, 'utf8'));
      if (typeof password !== 'string' || hashPw(password, c.salt) !== c.hash) {
        await new Promise(r => setTimeout(r, 600));
        return send(res, 401, { error: '密碼錯誤' });
      }
      const t = crypto.randomBytes(24).toString('hex');
      tokens.set(t, Date.now() + 12 * 3600 * 1000);
      return send(res, 200, { token: t });
    }
    if (!auth(req)) return send(res, 401, { error: '未登入或登入已過期' });

    if (url === '/api/check' && m === 'GET') return send(res, 200, { ok: true });
    if (url === '/api/data' && m === 'PUT') {
      const body = await readBody(req);
      if (!body || !body.profile || !Array.isArray(body.commissions) || !Array.isArray(body.works)) return send(res, 400, { error: '資料格式錯誤' });
      // 若舊分頁送來已被優化轉檔的 .png 路徑，自動對應至現存的 .jpg / .webp，避免誤刪圖片
      const str = JSON.stringify(body, null, 2).replace(/uploads\/[a-zA-Z0-9_-]+\.png/g, m => {
        if (fs.existsSync(path.join(ROOT, m))) return m;
        for (const ext of ['.jpg', '.webp']) {
          const alt = m.replace(/\.png$/i, ext);
          if (fs.existsSync(path.join(ROOT, alt))) return alt;
        }
        return m;
      });
      if (fs.existsSync(DATA)) fs.writeFileSync(DATA + '.bak', fs.readFileSync(DATA));
      fs.writeFileSync(DATA, str);
      cleanupUploads(str);
      return send(res, 200, { ok: true });
    }
    if (url === '/api/upload' && m === 'POST') {
      const { data } = await readBody(req);
      const mt = /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/s.exec(data || '');
      if (!mt) return send(res, 400, { error: '只接受 PNG / JPG / WEBP / GIF' });
      const name = Date.now() + '-' + crypto.randomBytes(4).toString('hex') + IMG_EXT[mt[1]];
      fs.writeFileSync(path.join(UP, name), Buffer.from(mt[2], 'base64'));
      return send(res, 200, { url: 'uploads/' + name });
    }
    if (url === '/api/password' && m === 'POST') {
      const { oldPassword, newPassword } = await readBody(req);
      const c = JSON.parse(fs.readFileSync(CONF, 'utf8'));
      if (hashPw(String(oldPassword || ''), c.salt) !== c.hash) return send(res, 400, { error: '舊密碼錯誤' });
      if (!newPassword || String(newPassword).length < 6) return send(res, 400, { error: '新密碼至少 6 碼' });
      const salt = crypto.randomBytes(16).toString('hex');
      fs.writeFileSync(CONF, JSON.stringify({ salt, hash: hashPw(String(newPassword), salt) }, null, 2));
      tokens.clear();
      return send(res, 200, { ok: true });
    }
    if (url === '/api/publish' && m === 'POST') {
      const runGit = args => new Promise((resolve, reject) => {
        execFile('git', args, { cwd: ROOT, windowsHide: true }, (err, stdout, stderr) => {
          if (err) reject(new Error((stderr || stdout || err.message).trim()));
          else resolve((stdout || '').trim());
        });
      });
      await runGit(['add', '-A']);
      const diff = await runGit(['status', '--porcelain']);
      if (diff) {
        await runGit(['commit', '-m', 'Update works and site data']);
      }
      await runGit(['push', 'origin', 'main']);
      return send(res, 200, { ok: true, changed: Boolean(diff) });
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}

seed();
http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/api/')) return api(req, res, url);
  let p = url === '/' ? 'index.html' : (url === '/admin' || url === '/admin/') ? 'admin.html' : url.replace(/^\/+/, '');
  if (p.startsWith('.') || p.includes('/.') || BLOCKED.has(p)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }
  const f = safeJoin(ROOT, p);
  return f ? serveFile(res, f) : send(res, 403, { error: 'forbidden' });
}).listen(PORT, () => {
  console.log(`\n  ✦ 委託網站已啟動`);
  console.log(`  前台：http://localhost:${PORT}`);
  console.log(`  後台：http://localhost:${PORT}/admin.html   （預設密碼 admin123）\n`);
});
