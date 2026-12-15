export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a, b) => Math.round((day(b) - day(a)) / 864e5);
export const today = () => iso(new Date());
export const fmt = (s, o = { day: 'numeric', month: 'short' }) => day(s).toLocaleDateString('de-DE', o);
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const arDigits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };

const P = {
  start: '<path d="M4 20V11c0-4.5 4-7 8-8 4 1 8 3.500 8 8v9M4 20h16M12 9v11M8 13v3M16 13v3"/>',
  guide: '<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>',
  reise: '<circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="6" r="2.500"/><path d="M8.500 18H15a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h6.500"/>',
  arabisch: '<path d="M4 9c0 5 3.500 7 8 7s8-2 8-7M12 20.500v.01"/>',
  liste: '<path d="m4 6 1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6.500h8M12 12.500h8M12 18.500h8"/>',
  heart: '<path d="M12 20C6 15.500 3.500 12.500 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 3.500-2.500 6.500-8.500 11z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="m14 5-7 7 7 7"/>', next: '<path d="m10 5 7 7-7 7"/>',
  sound: '<path d="M5 10v4h3l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', gear: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
  flame: '<path d="M12 21c-4 0-7-2.800-7-6.500C5 10 9.500 8.500 9.500 3c4 1.800 5.500 5 5.500 8 1-.6 1.600-1.600 1.800-2.800C18.500 10 19 12 19 14.500 19 18.200 16 21 12 21z"/>',
  note: '<path d="M9 18V5.500L19 3.500V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
  bed: '<path d="M3 19V6M3 15h18v4M21 15v-2.500A3.500 3.500 0 0 0 17.500 9H11v6"/><circle cx="7" cy="11.500" r="1.800"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3A4 4 0 0 0 13.400 5.700L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.600 5.700L12 17"/>',
  edit: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/>',
  wadi: '<path d="M3 5l5 6-2 4M21 4l-6 7 2 4M3 18c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0"/>',
  wueste: '<path d="M2 18c4 0 5-7 9-7s5 7 11 7M14 13.500c1.500-1.500 3-2 4.500-2"/><circle cx="18" cy="6" r="2"/>',
  berge: '<path d="m2 19 7-12 4 7 2.500-4L22 19z"/>', meer: '<path d="M3 9c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M3 15c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0"/>',
  stadt: '<path d="M4 20V9h5v11M9 20V5l5-2v17M14 20v-9h6v9M3 20h18"/>', kultur: '<path d="M5 20v-8a7 7 0 0 1 14 0v8M12 5V2.500M3 20h18M10 20v-4a2 2 0 0 1 4 0v4"/>',
  essen: '<path d="M4 12h16a8 8 0 0 1-16 0zM9 8c0-2 1.500-2 1.500-4M14 8c0-2 1.500-2 1.500-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
  moon: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17.300 11 3.500 3.500 0 0 1 17 18z"/>',
  rain: '<path d="M7 14a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17.300 7 3.500 3.500 0 0 1 17 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>'
};
export const icon = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
