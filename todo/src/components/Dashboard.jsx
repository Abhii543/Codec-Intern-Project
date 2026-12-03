import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Brand, ErrorNotice, statuses } from './common.jsx';
import { TaskCard } from './TaskCard.jsx';
import { TaskDialog } from './TaskDialog.jsx';

const emptyCounts = { pending: 0, 'in-progress': 0, completed: 0 };
const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

function Filters({ selected, onSelect, counts }) {
  return (
    <div className="status-filters" role="group" aria-label="Filter by task status">
      {Object.entries(statuses).map(([key, { label, symbol }]) => (
        <button className={`filter-card ${key}`} type="button" key={key} onClick={() => onSelect(key)} aria-pressed={selected === key}>
          <span className="filter-symbol" aria-hidden="true">{symbol}</span>
          <span className="filter-label">{label}</span>
          <span className="filter-count">{counts[key]}</span>
        </button>
      ))}
    </div>
  );
}

function Pagination({ pagination, onPage }) {
  const { page, pages, total } = pagination;
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Task pages">
      <button className="button secondary" type="button" onClick={() => onPage(page - 1)} disabled={page <= 1}>Previous</button>
      <span>Page {page} of {pages} · {total} tasks</span>
      <button className="button secondary" type="button" onClick={() => onPage(page + 1)} disabled={page >= pages}>Next</button>
    </nav>
  );
}

export function Dashboard({ user, onSignOut }) {
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [signOutError, setSignOutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ page, sort });
    if (filter) query.set('status', filter);
    setLoading(true);
    setLoadError('');
    api(`/tasks?${query}`, { signal: controller.signal })
      .then(next => {
        if (controller.signal.aborted) return;
        const last = Math.max(next.pagination.pages, 1);
        if (page > last) {
          setPage(last);
          return;
        }
        setResult(next);
        setLoading(false);
      })
      .catch(failure => {
        if (controller.signal.aborted) return;
        if (failure.status === 401) onSignOut();
        else setLoadError(failure.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [filter, page, sort, revision, onSignOut]);

  function chooseFilter(status) {
    setFilter(status === filter ? '' : status);
    setPage(1);
  }

  async function confirm(body) {
    const { mode, task } = dialog;
    const method = { create: 'POST', edit: 'PATCH', delete: 'DELETE' }[mode];
    try {
      await api(task ? `/tasks/${task.id}` : '/tasks', { method, body });
    } catch (failure) {
      if (failure.status === 401) onSignOut();
      throw failure;
    }
    if (mode === 'create') {
      setFilter('');
      setSort('newest');
      setPage(1);
    }
    setRevision(value => value + 1);
  }

  async function signOut() {
    setSignOutError('');
    setSigningOut(true);
    try {
      await api('/auth/logout', { method: 'POST' });
      onSignOut();
    } catch (failure) {
      setSignOutError(failure.message);
      setSigningOut(false);
    }
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <Brand />
        <nav className="workspace-nav" aria-label="Workspace">
          <a href="#tasks" aria-current="page"><span aria-hidden="true">☷</span> My tasks</a>
        </nav>
        <div className="account">
          <span className="avatar" aria-hidden="true">{Array.from(user.name)[0]?.toUpperCase()}</span>
          <div><strong>{user.name}</strong><small>{user.email}</small></div>
        </div>
        <button className="text-button signout" type="button" onClick={signOut} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </aside>
      <main className="workspace-main">
        <ErrorNotice message={signOutError} />
        <header className="workspace-header">
          <div>
            <p className="today">{dateFormat.format(new Date())}</p>
            <h1>My tasks</h1>
            <p>Plan your work and keep track of what’s done.</p>
          </div>
          <button className="button primary" onClick={() => setDialog({ mode: 'create' })} type="button">
            <span aria-hidden="true">＋</span> New task
          </button>
        </header>
        <Filters selected={filter} onSelect={chooseFilter} counts={result?.counts || emptyCounts} />
        <section id="tasks" className="task-list" aria-labelledby="tasks-title">
          <div className="list-header">
            <div>
              <h2 id="tasks-title">{filter ? statuses[filter].label : 'All tasks'}</h2>
              {filter && <button className="text-button" type="button" onClick={() => chooseFilter('')}>Clear filter</button>}
            </div>
            <label className="sort-label">
              Sort by
              <select value={sort} onChange={event => {
                setSort(event.target.value);
                setPage(1);
              }}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">Title A–Z</option>
              </select>
            </label>
          </div>
          {loading && <p className="empty" role="status">Loading tasks…</p>}
          {loadError && (
            <div className="empty">
              <ErrorNotice message={loadError} />
              <button type="button" className="button secondary" onClick={() => setRevision(value => value + 1)}>Try again</button>
            </div>
          )}
          {!loading && !loadError && result?.tasks.length > 0 && (
            <>
              <div className="task-grid">
                {result.tasks.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={() => setDialog({ mode: 'edit', task })}
                    onDelete={() => setDialog({ mode: 'delete', task })}
                  />
                ))}
              </div>
              <Pagination pagination={result.pagination} onPage={setPage} />
            </>
          )}
          {!loading && !loadError && result?.tasks.length === 0 && (
            <div className="empty">
              <span className="empty-symbol" aria-hidden="true">✓</span>
              <h3>{filter ? 'No tasks match this status' : 'Your list is empty'}</h3>
              <p>{filter ? 'Clear the filter to see your other tasks.' : 'Add a task to start planning your work.'}</p>
              <button
                className="button secondary"
                type="button"
                onClick={filter ? () => chooseFilter('') : () => setDialog({ mode: 'create' })}
              >
                {filter ? 'View all tasks' : 'Add a task'}
              </button>
            </div>
          )}
        </section>
      </main>
      {dialog && <TaskDialog {...dialog} onClose={() => setDialog(null)} onConfirm={confirm} />}
    </div>
  );
}
