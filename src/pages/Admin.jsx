import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Modal, Field, Empty, Bar } from '../components/ui';
import { progress, strong, hash, fmt } from '../utils/helpers';

const tasksOf = (id) => { try { return JSON.parse(localStorage.getItem(id === 'U-1001' ? 'todoapp_tasks' : `todoapp_tasks_${id}`)) || []; } catch { return []; } };
const when = (iso) => iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';
const members = (users) => users.filter((u) => u.role !== 'admin');

export function AdminHome() {
  const { auth } = useApp();
  const rows = members(auth.users).map((u) => ({ ...u, tasks: tasksOf(u.id) }));
  const all = rows.flatMap((u) => u.tasks);
  const stats = [['Users', rows.length], ['Active', rows.filter((u) => !u.blocked).length], ['Blocked', rows.filter((u) => u.blocked).length], ['All tasks', all.length]];
  return (
    <>
      <div className="stats">{stats.map(([l, n]) => <section className="panel" key={l}><small>{l}</small><strong>{n}</strong></section>)}</div>
      <section className="panel"><h3>Completion across all users: {progress(all)}%</h3><Bar value={progress(all)} /></section>
      <section className="panel">
        <div className="row between"><h3>Recent logins</h3><Link to="/users">Manage users</Link></div>
        {[...rows].sort((a, b) => (b.lastLogin || '').localeCompare(a.lastLogin || '')).slice(0, 5).map((u) => <div className="row between" key={u.id}><span>{u.name}</span><small>{when(u.lastLogin)}</small></div>)}
      </section>
    </>
  );
}

function UserForm({ user, onClose }) {
  const { auth, notify } = useApp();
  const [f, setF] = useState({ name: '', email: '', pass: '' });
  const [error, setError] = useState('');
  const field = (k, label, type) => <Field label={label}><input type={type} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>;
  const submit = (e) => {
    e.preventDefault();
    if (!user && auth.find(f.email)) return setError('This email is already registered.');
    if (!strong(f.pass)) return setError('Password needs 8+ characters with a letter and a number.');
    if (user) auth.update(user.id, { passHash: hash(f.pass) }); else auth.addUser(f.name, f.email, f.pass);
    notify(user ? 'Password changed' : 'User added'); onClose();
  };
  return (
    <Modal title={user ? `New password for ${user.name}` : 'Add user'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {!user && field('name', 'Name', 'text')}
        {!user && field('email', 'Email', 'email')}
        {field('pass', 'Password', 'password')}
        {error && <small className="err">{error}</small>}
        <button className="btn">Save</button>
      </form>
    </Modal>
  );
}

export function Users() {
  const { auth, query, askConfirm, notify } = useApp();
  const [status, setStatus] = useState('all');
  const [modal, setModal] = useState(null);
  const list = members(auth.users).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()) && (status === 'all' || !!u.blocked === (status === 'blocked')));
  const view = modal?.view;
  return (
    <>
      <div className="row between">
        <select className="short" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All users</option><option value="active">Active</option><option value="blocked">Blocked</option></select>
        <button className="btn" onClick={() => setModal({ add: true })}>Add user</button>
      </div>
      <ul className="list">{list.map((u) => (
        <li className="task member" key={u.id}>
          <span className="avatar">{u.name[0]}</span>
          <div className="grow"><strong>{u.name}</strong><p>{u.email}</p>
            <div className="tags"><span className={u.blocked ? 'err' : ''}>{u.blocked ? 'Blocked' : 'Active'}</span><span>{tasksOf(u.id).length} tasks</span><span>Joined {u.registeredAt ? fmt(u.registeredAt) : 'at setup'}</span><span>Last login: {when(u.lastLogin)}</span></div></div>
          <div className="row">
            <button className="btn soft" onClick={() => setModal({ view: u })}>View</button>
            <button className="btn soft" onClick={() => setModal({ reset: u })}>Password</button>
            <button className="btn soft" onClick={() => { auth.update(u.id, { blocked: !u.blocked }); notify(u.blocked ? 'User unblocked' : 'User blocked'); }}>{u.blocked ? 'Unblock' : 'Block'}</button>
            {u.id !== 'U-1001' && <button className="btn danger" onClick={() => askConfirm({ text: `Delete ${u.name} and all their data?`, run: () => { auth.remove(u.id); notify('User deleted'); } })}>Delete</button>}
          </div>
        </li>
      ))}</ul>
      {!list.length && <Empty title="No users found" hint="Change the search or filter." />}
      {(modal?.add || modal?.reset) && <UserForm user={modal.reset} onClose={() => setModal(null)} />}
      {view && <Modal title={`${view.name}’s tasks`} onClose={() => setModal(null)}>
        <p>{progress(tasksOf(view.id))}% completed</p><Bar value={progress(tasksOf(view.id))} />
        {tasksOf(view.id).map((t) => <div className="row between" key={t.id}><span>{t.title}</span><small>{t.status === 'completed' ? 'Completed' : 'Pending'}</small></div>)}
        {!tasksOf(view.id).length && <Empty title="No tasks yet" />}
      </Modal>}
    </>
  );
}
