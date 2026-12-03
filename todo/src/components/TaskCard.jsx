import { StatusBadge } from './common.jsx';

const dueDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export function TaskCard({ task, onEdit, onDelete }) {
  const dueDate = task.dueDate && dueDateFormatter.format(new Date(task.dueDate));
  return (
    <article className="task-card">
      <div className="task-card-top">
        <div>
          <h3>{task.title}</h3>
          {dueDate && <p className="due-date">Due <time dateTime={task.dueDate}>{dueDate}</time></p>}
        </div>
        <StatusBadge status={task.status} />
      </div>
      {task.description && <p className="task-description">{task.description}</p>}
      <footer className="task-actions">
        <button type="button" className="button secondary" onClick={onEdit} aria-label={`Edit ${task.title}`}>Edit</button>
        <button type="button" className="text-button remove" onClick={onDelete} aria-label={`Delete ${task.title}`}>Delete</button>
      </footer>
    </article>
  );
}
