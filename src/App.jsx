import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FiGrid, FiList, FiSun, FiClock, FiCheckCircle, FiFolder, FiCalendar, FiSettings, FiMenu, FiMoon, FiPlus, FiSidebar, FiUsers } from 'react-icons/fi';
import { Ctx, useAuth, useWorkspace, useLocalStorage } from './context/AppContext';
import { Modal, Loader } from './components/ui';
import { TaskForm } from './components/tasks';
import Auth from './pages/Auth';
import { Dashboard, TaskPage, Projects, ProjectDetails, Calendar, Settings } from './pages/Views';
import { AdminHome, Users } from './pages/Admin';
import { uid } from './utils/helpers';

const nav = [['/', 'Dashboard', FiGrid], ['/tasks', 'All tasks', FiList], ['/today', 'Today', FiSun], ['/upcoming', 'Upcoming', FiClock], ['/completed', 'Completed', FiCheckCircle], ['/projects', 'Projects', FiFolder], ['/calendar', 'Calendar', FiCalendar], ['/settings', 'Settings', FiSettings]];

export default function App() {
  const auth = useAuth();
  const [toast, setToast] = useState(null);
  const [prefs, setPrefs] = useLocalStorage('todoapp_preferences', { theme: 'light', sidebarCollapsed: false });
  const [booting, setBooting] = useState(true);
  const notify = (text, type = 'ok', undo) => setToast({ text, type, undo });

  useEffect(() => { const t = setTimeout(() => setBooting(false), 500); return () => clearTimeout(t); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { document.documentElement.dataset.theme = prefs.theme === 'system' ? (mq.matches ? 'dark' : 'light') : prefs.theme; };
    apply(); mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [prefs.theme]);

  if (booting) return <Loader text="Starting Todo App" />;
  return (
    <>
      {auth.user ? <Workspace key={auth.user.id} {...{ auth, notify, prefs, setPrefs }} /> : (
        <Routes>
          <Route path="/login" element={<Auth key="l" mode="login" {...{ auth, notify }} />} />
          <Route path="/signup" element={<Auth key="s" mode="signup" {...{ auth, notify }} />} />
          <Route path="/forgot-password" element={<Auth key="f" mode="forgot" {...{ auth, notify }} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}
      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}{toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Undo</button>}</div>}
    </>
  );
}

function Workspace({ auth, notify, prefs, setPrefs }) {
  const data = useWorkspace(auth.user.id);
  const { pathname } = useLocation();
  const go = useNavigate();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => { setDrawer(false); window.scrollTo(0, 0); }, [pathname]);

  if (data.error) return <div className="center"><p>{data.error}</p><button className="btn" onClick={() => data.seed(false)}>Try again</button></div>;
  if (!data.ready) return <Loader />;

  const { setTasks, setProjects } = data;
  const upsert = (item) => (list) => list.some((x) => x.id === item.id) ? list.map((x) => x.id === item.id ? item : x) : [...list, item];
  const value = {
    ...data, auth, user: auth.user, notify, query,
    theme: prefs.theme, setTheme: (theme) => setPrefs({ ...prefs, theme }),
    editTask: setEditing, askConfirm: setConfirm,
    saveTask(t) { setTasks(upsert({ status: 'todo', createdAt: new Date().toISOString(), ...t, id: t.id || uid('t') })); notify(t.id ? 'Task saved' : 'Task added'); },
    toggleTask(id) { setTasks((l) => l.map((t) => t.id === id ? { ...t, status: t.status === 'completed' ? 'todo' : 'completed', completedAt: t.status === 'completed' ? '' : new Date().toISOString() } : t)); },
    deleteTask(task) { setConfirm({ text: `Delete “${task.title}”?`, run: () => { setTasks((l) => l.filter((t) => t.id !== task.id)); notify('Task deleted', 'ok', () => setTasks(upsert(task))); } }); },
    saveProject(p) { setProjects(upsert(p)); notify('Project saved'); },
    deleteProject(p, done) { setConfirm({ text: `Delete “${p.name}”? Its tasks are kept without a project.`, run: () => { done(); setProjects((l) => l.filter((x) => x.id !== p.id)); setTasks((l) => l.map((t) => t.projectId === p.id ? { ...t, projectId: '' } : t)); notify('Project deleted'); } }); },
  };
  const admin = auth.user.role === 'admin';
  const links = admin ? [['/', 'Overview', FiGrid], ['/users', 'Users', FiUsers], ['/settings', 'Settings', FiSettings]] : nav;
  const title = links.find(([to]) => to === pathname)?.[1] || 'Project';

  return (
    <Ctx.Provider value={value}>
      <div className={`app ${admin ? 'is-admin ' : ''}${prefs.sidebarCollapsed ? 'mini-side' : ''}`}>
        <nav className={`side ${drawer ? 'open' : ''}`}>
          <div className="brand"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" /><span>{admin ? 'Admin Panel' : 'Todo App'}</span></div>
          {links.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} title={label}><Icon /><span>{label}</span></NavLink>)}
          <button className="icon collapse" aria-label="Collapse sidebar" onClick={() => setPrefs({ ...prefs, sidebarCollapsed: !prefs.sidebarCollapsed })}><FiSidebar /></button>
        </nav>
        {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
        <main>
          <header>
            <button className="icon menu" aria-label="Open menu" onClick={() => setDrawer(true)}><FiMenu /></button>
            <h1>{title}</h1>
            <input className="search" type="search" placeholder="Search" aria-label="Search" value={query} onChange={(e) => { setQuery(e.target.value); if (['/', '/settings'].includes(pathname)) go(admin ? '/users' : '/tasks'); }} />
            <button className="icon" aria-label="Toggle theme" onClick={() => value.setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')}>{prefs.theme === 'dark' ? <FiSun /> : <FiMoon />}</button>
            {admin && <span className="badge">Administrator</span>}
            <NavLink className="avatar" to="/settings" aria-label="Profile">{auth.user.name[0]}</NavLink>
            {!admin && <button className="btn new" onClick={() => setEditing({})}><FiPlus /><span>New task</span></button>}
          </header>
          <div className="page" key={pathname}>{admin ? (
          <Routes>
            <Route path="/" element={<AdminHome />} />
            <Route path="/users" element={<Users />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (<Routes>
            <Route path="/" element={<Dashboard />} />
            {[['tasks', 'all'], ['today', 'today'], ['upcoming', 'upcoming'], ['completed', 'completed']].map(([p, v]) => <Route key={p} path={p} element={<TaskPage view={v} />} />)}
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>)}</div>
        </main>
      </div>
      {editing && <TaskForm task={editing} onClose={() => setEditing(null)} />}
      {confirm && <Modal title="Are you sure?" onClose={() => setConfirm(null)}><p>{confirm.text}</p><div className="row"><button className="btn soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn danger" onClick={() => { confirm.run(); setConfirm(null); }}>Confirm</button></div></Modal>}
    </Ctx.Provider>
  );
}
