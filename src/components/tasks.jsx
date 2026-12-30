import { useState } from 'react';
import { FiCheck, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { fmt, today, sortTasks } from '../utils/helpers';
import { Modal, Field, Empty } from './ui';

export function TaskForm({ task, onClose }) {
  const { projects, categories, saveTask } = useApp();
  const [f, setF] = useState({ title: '', description: '', priority: 'medium', dueDate: '', category: categories[0]?.id || '', projectId: '', ...task });
  const [error, setError] = useState('');
  const bind = (k) => ({ value: f[k] || '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim()) return setError('Enter a task title.');
    saveTask({ ...f, title: f.title.trim() }); onClose();
  };
  return (
    <Modal title={f.id ? 'Edit task' : 'New task'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <Field label="Title"><input {...bind('title')} maxLength="120" /></Field>
        {error && <small className="err">{error}</small>}
        <Field label="Description (optional)"><textarea rows="3" {...bind('description')} /></Field>
        <div className="two">
          <Field label="Priority"><select {...bind('priority')}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
          <Field label="Due date"><input type="date" {...bind('dueDate')} /></Field>
          <Field label="Category"><select {...bind('category')}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Project"><select {...bind('projectId')}><option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        </div>
        <button className="btn">{f.id ? 'Save changes' : 'Add task'}</button>
      </form>
    </Modal>
  );
}

export function TaskCard({ task }) {
  const { projects, categories, toggleTask, deleteTask, editTask } = useApp();
  const cat = categories.find((c) => c.id === task.category);
  const project = projects.find((p) => p.id === task.projectId);
  const done = task.status === 'completed';
  return (
    <li className={`task ${task.priority} ${done ? 'done' : ''}`}>
      <button className="check" onClick={() => toggleTask(task.id)} aria-label={done ? 'Mark as pending' : 'Mark as completed'}>{done && <FiCheck />}</button>
      <div className="grow">
        <strong>{task.title}</strong>
        {task.description && <p>{task.description}</p>}
        <div className="tags">
          <span className={!done && task.dueDate && task.dueDate < today() ? 'err' : ''}>{fmt(task.dueDate)}</span>
          <span className="pri">{task.priority}</span>
          {cat && <span><b style={{ background: cat.color }} />{cat.name}</span>}
          {project && <span><b style={{ background: project.color }} />{project.name}</span>}
        </div>
      </div>
      <button className="icon" onClick={() => editTask(task)} aria-label="Edit task"><FiEdit2 /></button>
      <button className="icon" onClick={() => deleteTask(task)} aria-label="Delete task"><FiTrash2 /></button>
    </li>
  );
}

export const TaskList = ({ tasks, empty = 'No tasks here', hint = 'Use New task to add one.' }) =>
  tasks.length ? <ul className="list">{tasks.map((t) => <TaskCard key={t.id} task={t} />)}</ul> : <Empty title={empty} hint={hint} />;

export function FilteredTasks({ tasks }) {
  const { projects, query } = useApp();
  const [f, setF] = useState({ status: '', priority: '', projectId: '', due: '', sort: 'due' });
  const [page, setPage] = useState(1);
  const bind = (k) => ({ value: f[k], onChange: (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); } });
  const select = (k, label, options) => <select aria-label={label} {...bind(k)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  const q = query.toLowerCase();
  const list = sortTasks(tasks.filter((t) =>
    `${t.title} ${t.description}`.toLowerCase().includes(q) &&
    ['status', 'priority', 'projectId'].every((k) => !f[k] || t[k] === f[k]) &&
    (!f.due || t.dueDate === f.due)), f.sort);
  const pages = Math.max(1, Math.ceil(list.length / 10));
  const now = Math.min(page, pages);
  return (
    <>
      <div className="filters">
        {select('status', 'Status', [['', 'Any status'], ['todo', 'Pending'], ['completed', 'Completed']])}
        {select('priority', 'Priority', [['', 'Any priority'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']])}
        {select('projectId', 'Project', [['', 'Any project'], ...projects.map((p) => [p.id, p.name])])}
        <input type="date" aria-label="Due date" {...bind('due')} />
        {select('sort', 'Sort by', [['due', 'Sort: due date'], ['priority', 'Sort: priority'], ['title', 'Sort: title'], ['newest', 'Sort: newest']])}
      </div>
      <TaskList tasks={list.slice((now - 1) * 10, now * 10)} empty="No matching tasks" hint="Change the search or filters, or add a task." />
      {pages > 1 && <div className="row center-x">
        <button className="btn soft" disabled={now === 1} onClick={() => setPage(now - 1)}>Previous</button>
        <span>Page {now} of {pages}</span>
        <button className="btn soft" disabled={now === pages} onClick={() => setPage(now + 1)}>Next</button>
      </div>}
    </>
  );
}
