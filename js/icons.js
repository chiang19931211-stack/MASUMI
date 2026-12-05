// 社群圖示（前後台共用）
window.SOCIAL_TYPES = {
  threads: {
    name: 'Threads',
    svg: '<path d="M16.5 11.4c-.1-2.9-1.9-4.7-4.8-4.7-2.2 0-3.9 1.1-4.5 2.8l1.9.8c.4-1.1 1.4-1.7 2.7-1.7 1.6 0 2.6.9 2.7 2.4-.9-.3-1.9-.4-3-.3-2.7.2-4.5 1.6-4.4 3.7.1 2 1.7 3.4 4 3.4 2.5 0 4.5-1.6 5-4 1.1.7 1.7 1.8 1.7 3.1 0 2.6-2.2 4.3-5.6 4.3-4 0-6.8-2.6-6.8-6.9S8.3 7.3 12.5 7.3c3.4 0 5.8 1.8 6.5 4.5l2-.6C20.1 7.6 17 5.2 12.4 5.2 7.1 5.2 3.4 9 3.4 14.2c0 5.3 3.7 8.8 8.7 8.8 4.5 0 7.5-2.5 7.5-6.2 0-2.1-1-3.7-2.2-4.4zm-5.1 4.5c-1.3 0-2.1-.6-2.1-1.5 0-1 .9-1.6 2.5-1.7.9-.1 1.8.1 2.5.4-.3 1.7-1.4 2.8-2.9 2.8z" fill="currentColor" transform="translate(0 -1.5)"/>'
  },
  x: {
    name: 'X / Twitter',
    svg: '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor"/>'
  },
  instagram: { name: 'Instagram', svg: '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/>' },
  facebook: { name: 'Facebook', svg: '<path d="M14 21v-7.5h2.6l.4-3H14V8.7c0-.9.3-1.5 1.5-1.5H17V4.5c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.2H8.5v3H11V21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' },
  pixiv: { name: 'Pixiv', svg: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 17V8h3a3 3 0 010 6h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  plurk: { name: 'Plurk', svg: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 16.5v-9h2.8a2.6 2.6 0 010 5.2H9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
  youtube: { name: 'YouTube', svg: '<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>' },
  discord: {
    name: 'Discord',
    svg: '<path d="M20.317 4.37a19.79 19.79 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.74 19.74 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.11 13.11 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.3 12.3 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.84 19.84 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" fill="currentColor"/>'
  },
  email: {
    name: 'Email',
    svg: '<path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14h-2V9.2L12 13 6 9.2V18H4V6h1.2L12 10.25 18.8 6H20v12z" fill="currentColor"/>'
  },
  website: { name: '網站 / 其他', svg: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
};
window.socialIcon = t => `<svg viewBox="0 0 24 24" aria-hidden="true">${(SOCIAL_TYPES[t] || SOCIAL_TYPES.website).svg}</svg>`;
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.assetUrl = p => {
  if (!p) return '';
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  return p.replace(/^\/+/, '');
};
// 安全文字格式化（逐行解析、防跨行錯位）：支援 **粗體**、[orange/red/slate/muted] 與 [#HEX] 顏色
window.formatRichText = s => {
  const map = { orange: '#FF4D1A', red: '#D93838', slate: '#404F68', muted: '#8A929C' };
  let raw = String(s ?? '');
  // 若顏色標籤跨越多行，拆成逐行套用以免被逐行解析中斷
  raw = raw.replace(/\[(orange|red|slate|muted)\]([\s\S]*?)\[\/\1\]/g, (_, c, body) =>
    body.split('\n').map(l => (l ? `[${c}]${l}[/${c}]` : '')).join('\n'));
  raw = raw.replace(/\[(#[0-9a-fA-F]{3,6})\]([\s\S]*?)\[\/#\]/g, (_, c, body) =>
    body.split('\n').map(l => (l ? `[${c}]${l}[/#]` : '')).join('\n'));
  return raw.split('\n').map(line => {
    let out = esc(line);
    // 合併誤按產生的連續多組星號（如 **** → **）
    out = out.replace(/\*{4,}/g, '**');
    // 先處理顏色標籤（支援巢狀，最多跑兩輪）
    for (let k = 0; k < 2; k++) {
      out = out.replace(/\[(orange|red|slate|muted)\]([^\n]*?)\[\/\1\]/g, (_, c, t) => `<span style="color:${map[c]}">${t}</span>`);
      out = out.replace(/\[(#[0-9a-fA-F]{3,6})\]([^\n]*?)\[\/#\]/g, (_, c, t) => `<span style="color:${c}">${t}</span>`);
    }
    // 再處理行內粗體（不跨行、不吞空字串）
    out = out.replace(/\*\*([^\n]+?)\*\*/g, '<strong>$1</strong>');
    return out;
  }).join('\n');
};
