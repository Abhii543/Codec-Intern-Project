import { useEffect, useRef, useState } from 'react';
import { ErrorNotice, StatusSelect } from './common.jsx';

export function TaskDialog({ task, mode, onClose, onConfirm }) {
  const dialog = useRef(null);
  const [status, setStatus] = useState(task?.status || 'pending');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const deleting = mode === 'delete';
  const title = deleting ? 'Delete task?' : mode === 'edit' ? 'Edit task' : 'New task';

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const body = deleting ? undefined : Object.fromEntries(new FormData(event.currentTarget));
    if (body && !body.dueDate) body.dueDate = null;
    setWorking(true);
    setError('');
    try {
      await onConfirm(body);
      onClose();
    } catch (failure) {
      setError(failure.message);
      setWorking(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="task-dialog"
      aria-labelledby="dialog-title"
      onCancel={event => {
        event.preventDefault();
        if (!working) onClose();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog-header">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-button" type="button" aria-label="Close" onClick={onClose} disabled={working}>×</button>
        </div>
        {deleting
          ? <p>“{task.title}” will be permanently removed from your workspace.</p>
          : <>
            <label>Title <input name="title" defaultValue={task?.title} maxLength={120} required autoFocus /></label>
            <label>Description <textarea name="description" defaultValue={task?.description} maxLength={2000} rows={3} /></label>
            <div className="dialog-columns">
              <label>Status <StatusSelect value={status} onChange={setStatus} /></label>
              <label>Due date <input type="date" name="dueDate" defaultValue={task?.dueDate || ''} /></label>
            </div>
          </>}
        <ErrorNotice message={error} />
        <footer className="dialog-actions">
          <button className="button secondary" type="button" onClick={onClose} disabled={working} autoFocus={deleting}>Cancel</button>
          <button className={`button ${deleting ? 'danger' : 'primary'}`} disabled={working}>
            {working ? 'Please wait…' : deleting ? 'Delete task' : 'Save task'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
