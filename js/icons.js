// 社群圖示（前後台共用）
window.SOCIAL_TYPES = {
  threads: {
    name: 'Threads',
    svg: '<path d="M16.9 11.4c-.1-2.8-1.8-4.5-4.6-4.5-2.1 0-3.7 1.1-4.3 2.7l1.7.7c.4-1 1.3-1.6 2.6-1.6 1.6 0 2.6.9 2.7 2.4-.9-.3-1.9-.4-2.9-.3-2.6.2-4.3 1.5-4.2 3.5.1 1.9 1.6 3.2 3.8 3.2 2.4 0 4.3-1.5 4.8-3.9 1.1.7 1.7 1.7 1.7 3 0 2.5-2.1 4.1-5.4 4.1-3.8 0-6.5-2.5-6.5-6.6s2.8-6.8 6.8-6.8c3.3 0 5.6 1.7 6.3 4.3l1.8-.5C19.5 6.8 16.5 4.5 12.1 4.5 7 4.5 3.5 8.1 3.5 13.1c0 5.1 3.5 8.4 8.3 8.4 4.3 0 7.2-2.4 7.2-5.9 0-2-1-3.5-2.1-4.2zm-4.9 4.4c-1.2 0-2-.6-2-1.5 0-1 .9-1.6 2.4-1.7.9-.1 1.8.1 2.5.4-.3 1.7-1.4 2.8-2.9 2.8z" fill="currentColor"/>'
  },
  x: { name: 'X / Twitter', svg: '<path d="M4 4l16 16M20 4L4 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
  instagram: { name: 'Instagram', svg: '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor"/>' },
  facebook: { name: 'Facebook', svg: '<path d="M14 21v-7.5h2.6l.4-3H14V8.7c0-.9.3-1.5 1.5-1.5H17V4.5c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.2H8.5v3H11V21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' },
  pixiv: { name: 'Pixiv', svg: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 17V8h3a3 3 0 010 6h-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
  plurk: { name: 'Plurk', svg: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 16.5v-9h2.8a2.6 2.6 0 010 5.2H9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
  youtube: { name: 'YouTube', svg: '<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>' },
  discord: { name: 'Discord', svg: '<path d="M7 6.5c1.5-.7 3-1 5-1s3.5.3 5 1c1.5 2.3 2.3 5 2.2 8.3-1.4 1.2-2.9 2-4.4 2.4l-.9-1.6M7 6.5C5.5 8.8 4.7 11.5 4.8 14.8c1.4 1.2 2.9 2 4.4 2.4l.9-1.6M8 14.5c2.6 1.3 5.4 1.3 8 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="11.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="11.5" r="1.2" fill="currentColor"/>' },
  email: { name: 'Email', svg: '<rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 6.5L12 13l8.5-6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' },
  website: { name: '網站 / 其他', svg: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z" fill="none" stroke="currentColor" stroke-width="1.5"/>' },
};
window.socialIcon = t => `<svg viewBox="0 0 24 24" aria-hidden="true">${(SOCIAL_TYPES[t] || SOCIAL_TYPES.website).svg}</svg>`;
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.assetUrl = p => {
  if (!p) return '';
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  return p.replace(/^\/+/, '');
};
