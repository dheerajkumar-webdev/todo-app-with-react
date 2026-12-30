import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { hash, offset, uid, today } from '../utils/helpers';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const DEMO = 'U-1001';
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };

export function useLocalStorage(key, initial) {
  const [value, set] = useState(() => read(key, initial));
  useEffect(() => { if (value !== null) try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ } }, [key, value]);
  return [value, set];
}

export function useAuth() {
  const [users, setUsers] = useLocalStorage('todoapp_users', [{ id: DEMO, name: 'Todo User', email: 'demo@todoapp.com', passHash: hash('Demo@123') }, { id: 'U-ADMIN', name: 'Admin', email: 'admin@todoapp.com', passHash: hash('Admin@123'), role: 'admin' }]);
  const [session, setSession] = useLocalStorage('todoapp_current_user', {});
  const [temp, setTemp] = useState(() => { try { return sessionStorage.getItem('todoapp_temp'); } catch { return null; } });
  const find = (email) => users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  const patchUser = (id, patch) => setUsers((list) => list.map((u) => u.id === id ? { ...u, ...patch } : u));
  const start = (id, remember = true) => {
    setSession(id && remember ? { id } : {});
    setTemp(remember ? null : id);
    try { if (id && !remember) sessionStorage.setItem('todoapp_temp', id); else sessionStorage.removeItem('todoapp_temp'); } catch { /* blocked */ }
    if (id) patchUser(id, { lastLogin: new Date().toISOString() });
  };
  const create = (data) => { const u = { id: uid('U'), registeredAt: today(), ...data }; setUsers((list) => [...list, u]); return u; };
  return {
    users, find,
    user: users.find((u) => u.id === (session.id || temp) && !u.blocked),
    login(email, pass, remember) { const u = find(email); if (!u || u.passHash !== hash(pass)) return false; if (u.blocked) return 'blocked'; start(u.id, remember); return true; },
    signup(name, email, pass) { const u = create({ name: name.trim(), email: email.trim(), passHash: hash(pass) }); start(u.id); },
    addUser(name, email, pass) { create({ name: name.trim(), email: email.trim(), passHash: hash(pass) }); },
    social(provider) { const email = `${provider.toLowerCase()}.user@todoapp.com`; const u = find(email) || create({ name: `${provider} User`, email, passHash: '' }); if (u.blocked) return false; start(u.id); return true; },
    update: patchUser,
    remove(id) { setUsers((list) => list.filter((u) => u.id !== id)); ['tasks', 'projects', 'categories'].forEach((n) => localStorage.removeItem(`todoapp_${n}_${id}`)); },
    logout() { start(null); },
  };
}

export function useWorkspace(userId) {
  const key = (n) => `todoapp_${n}` + (userId === DEMO ? '' : `_${userId}`);
  const [tasks, setTasks] = useLocalStorage(key('tasks'), null);
  const [projects, setProjects] = useLocalStorage(key('projects'), null);
  const [categories, setCategories] = useLocalStorage(key('categories'), null);
  const [error, setError] = useState('');
  const ready = tasks !== null && projects !== null && categories !== null;

  const seed = useCallback(async (force) => {
    setError('');
    try {
      const [t, p, c] = await Promise.all(['tasks', 'projects', 'categories'].map(async (n) => {
        const res = await fetch(`${import.meta.env.BASE_URL}data/${n}.json`);
        if (!res.ok) throw new Error(`Could not load ${n}.json`);
        return res.json();
      }));
      const demo = userId === DEMO;
      const keep = (next) => (old) => (!force && old !== null ? old : next);
      setTasks(keep(demo ? t.map(({ project, dueOffset, completedOffset, ...x }) => ({ ...x, projectId: project || '', dueDate: offset(dueOffset), status: x.status === 'completed' ? 'completed' : 'todo', createdAt: new Date().toISOString() })) : []));
      setProjects(keep(demo ? p.map(({ deadlineOffset, ...x }) => ({ ...x, deadline: offset(deadlineOffset) })) : []));
      setCategories(keep(c));
    } catch (e) { setError(e.message); }
  }, [userId, setTasks, setProjects, setCategories]);

  useEffect(() => { if (!ready) seed(false); }, [ready, seed]);
  return { tasks, setTasks, projects, setProjects, categories, ready, error, seed };
}
