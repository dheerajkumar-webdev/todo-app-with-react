const pad = (n) => String(n).padStart(2, '0');
export const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toStr(new Date());
export const offset = (n) => { if (n == null || n === '') return ''; const d = new Date(); d.setDate(d.getDate() + n); return toStr(d); };
export const fmt = (s) => s ? new Date(s + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'No date';
export const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
// Demo-only hash, same as the original app. NOT secure.
export const hash = (s) => { let h = 5381; const str = 'tf-demo:' + s; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return h.toString(16); };
export const strong = (p) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
export const progress = (list) => list.length ? Math.round(list.filter((t) => t.status === 'completed').length / list.length * 100) : 0;
const rank = { high: 0, medium: 1, low: 2 };
export const sortTasks = (list, by = 'due') => [...list].sort((a, b) =>
  (a.status === 'completed') - (b.status === 'completed') ||
  (by === 'priority' ? rank[a.priority] - rank[b.priority] : by === 'title' ? a.title.localeCompare(b.title) : by === 'newest' ? (b.createdAt || '').localeCompare(a.createdAt || '') : 0) ||
  (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || rank[a.priority] - rank[b.priority]);
