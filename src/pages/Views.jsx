import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight, FiPlus } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { today, toStr, fmt, progress, sortTasks, uid, hash, strong } from '../utils/helpers';
import { Modal, Field, Bar, Empty } from '../components/ui';
import { TaskList, FilteredTasks } from '../components/tasks';

export function Dashboard() {
  const { tasks, projects, user } = useApp();
  const open = tasks.filter((t) => t.status !== 'completed');
  const due = tasks.filter((t) => t.dueDate === today());
  const pct = progress(tasks);
  return (
    <>
      <section className="hero">
        <div><h2>Hello, {user.name.split(' ')[0]}</h2><p>{open.filter((t) => t.dueDate === today()).length} tasks left for today.</p></div>
        <div className="ring" style={{ '--p': pct }}><span>{pct}%</span></div>
        <dl>{[['Total', tasks.length], ['Completed', tasks.length - open.length], ['Pending', open.length], ['Due today', due.length]].map(([l, n]) => <div key={l}><dt>{l}</dt><dd>{n}</dd></div>)}</dl>
      </section>
      <div className="split">
        <section className="panel"><h3>Today</h3><TaskList tasks={sortTasks(due)} empty="Nothing due today" /></section>
        <div>
          <section className="panel"><h3>Deadlines, including overdue</h3><TaskList tasks={sortTasks(open.filter((t) => t.dueDate && t.dueDate !== today())).slice(0, 4)} empty="No deadlines" /></section>
          <section className="panel"><h3>Projects</h3>{projects.map((p) => <Link className="mini" key={p.id} to={`/projects/${p.id}`}>{p.name}<Bar color={p.color} value={progress(tasks.filter((t) => t.projectId === p.id))} /></Link>)}</section>
        </div>
      </div>
    </>
  );
}

export function TaskPage({ view }) {
  const { tasks } = useApp();
  const filter = {
    all: () => true,
    today: (t) => t.dueDate === today(),
    upcoming: (t) => t.dueDate > today() && t.status !== 'completed',
    completed: (t) => t.status === 'completed',
  }[view];
  return <FilteredTasks key={view} tasks={tasks.filter(filter)} />;
}

function ProjectForm({ project, onClose }) {
  const { saveProject } = useApp();
  const [f, setF] = useState({ name: '', description: '', color: '#5b3fe0', deadline: '', ...project });
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const submit = (e) => { e.preventDefault(); if (!f.name.trim()) return; saveProject({ ...f, id: f.id || uid('p') }); onClose(); };
  return (
    <Modal title={f.id ? 'Edit project' : 'New project'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Name"><input required {...bind('name')} /></Field>
        <Field label="Description"><textarea {...bind('description')} /></Field>
        <div className="two"><Field label="Color"><input type="color" {...bind('color')} /></Field><Field label="Deadline"><input type="date" {...bind('deadline')} /></Field></div>
        <button className="btn">Save project</button>
      </form>
    </Modal>
  );
}

export function Projects() {
  const { projects, tasks, query } = useApp();
  const [adding, setAdding] = useState(false);
  const list = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <button className="btn soft" onClick={() => setAdding(true)}><FiPlus /> New project</button>
      <div className="grid">{list.map((p) => {
        const own = tasks.filter((t) => t.projectId === p.id);
        return <Link key={p.id} to={`/projects/${p.id}`} className="panel project" style={{ '--c': p.color }}>
          <h3>{p.name}</h3><p>{p.description}</p><Bar value={progress(own)} color={p.color} />
          <small>{progress(own)}% of {own.length} tasks done. Deadline: {fmt(p.deadline)}</small>
        </Link>;
      })}</div>
      {!list.length && <Empty title="No projects found" hint="Create a project to group related tasks." />}
      {adding && <ProjectForm onClose={() => setAdding(false)} />}
    </>
  );
}

export function ProjectDetails() {
  const { id } = useParams();
  const go = useNavigate();
  const { projects, tasks, editTask, deleteProject } = useApp();
  const [editing, setEditing] = useState(false);
  const p = projects.find((x) => x.id === id);
  if (!p) return <Empty title="Project not found" hint={<Link to="/projects">Back to projects</Link>} />;
  const own = tasks.filter((t) => t.projectId === id);
  return (
    <>
      <section className="panel project" style={{ '--c': p.color }}>
        <h2>{p.name}</h2><p>{p.description}</p><Bar value={progress(own)} color={p.color} />
        <small>{progress(own)}% complete. Deadline: {fmt(p.deadline)}</small>
        <div className="row">
          <button className="btn" onClick={() => editTask({ projectId: id })}>Add task</button>
          <button className="btn soft" onClick={() => setEditing(true)}>Edit project</button>
          <button className="btn soft" onClick={() => deleteProject(p, () => go('/projects'))}>Delete project</button>
        </div>
      </section>
      <FilteredTasks tasks={own} />
      {editing && <ProjectForm project={p} onClose={() => setEditing(false)} />}
    </>
  );
}

export function Calendar() {
  const { tasks, saveTask, editTask, query } = useApp();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [day, setDay] = useState(today());
  const y = month.getFullYear(), m = month.getMonth();
  const shown = tasks.filter((t) => t.title.toLowerCase().includes(query.toLowerCase()));
  const drop = (e, date) => { e.preventDefault(); const t = tasks.find((x) => x.id === e.dataTransfer.getData('text')); if (t) saveTask({ ...t, dueDate: date }); };
  return (
    <>
      <section className="panel">
        <div className="row between">
          <button className="icon" aria-label="Previous month" onClick={() => setMonth(new Date(y, m - 1, 1))}><FiChevronLeft /></button>
          <h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <button className="icon" aria-label="Next month" onClick={() => setMonth(new Date(y, m + 1, 1))}><FiChevronRight /></button>
        </div>
        <div className="cal">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <small key={d}>{d}</small>)}
          {Array.from({ length: (month.getDay() + 6) % 7 }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
            const date = toStr(new Date(y, m, i + 1));
            return <button key={date} className={`day ${date === day ? 'sel' : ''} ${date === today() ? 'now' : ''}`} onClick={() => setDay(date)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, date)}>
              {i + 1}
              {shown.filter((t) => t.dueDate === date).map((t) => <em key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData('text', t.id)} className={t.status === 'completed' ? 'done' : ''}>{t.title}</em>)}
            </button>;
          })}
        </div>
      </section>
      <section className="panel">
        <div className="row between"><h3>{fmt(day)}</h3><button className="btn soft" onClick={() => editTask({ dueDate: day })}>Add task</button></div>
        <TaskList tasks={shown.filter((t) => t.dueDate === day)} empty="Nothing scheduled" />
      </section>
    </>
  );
}

export function Settings() {
  const { user, auth, theme, setTheme, notify } = useApp();
  const [name, setName] = useState(user.name);
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const profile = (e) => { e.preventDefault(); if (name.trim().length < 2) return notify('Name needs 2 or more characters.', 'error'); auth.update(user.id, { name: name.trim() }); notify('Profile saved'); };
  const password = (e) => {
    e.preventDefault();
    if (user.passHash !== hash(old)) return notify('Current password is wrong.', 'error');
    if (!strong(next)) return notify('Use 8+ characters with a letter and a number.', 'error');
    auth.update(user.id, { passHash: hash(next) }); setOld(''); setNext(''); notify('Password changed');
  };
  return (
    <div className="narrow">
      <form className="panel form" onSubmit={profile}><h3>Profile</h3><Field label="Name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Email"><input value={user.email} disabled /></Field><button className="btn">Save profile</button></form>
      {user.passHash && <form className="panel form" onSubmit={password}><h3>Password</h3><Field label="Current password"><input type="password" value={old} onChange={(e) => setOld(e.target.value)} /></Field><Field label="New password"><input type="password" value={next} onChange={(e) => setNext(e.target.value)} /></Field><button className="btn">Change password</button></form>}
      <section className="panel"><h3>Appearance</h3><select aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value)}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></section>
      <section className="panel row"><button className="btn soft" onClick={auth.logout}>Log out</button></section>
    </div>
  );
}
