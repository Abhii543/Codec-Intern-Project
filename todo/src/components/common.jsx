export const statuses = {
  pending: { label: 'Pending', symbol: '○' },
  'in-progress': { label: 'In progress', symbol: '◐' },
  completed: { label: 'Completed', symbol: '✓' },
};

export function Brand() {
  return <a href="/" className="brand"><span className="brand-mark" aria-hidden="true">✓</span> Task Desk</a>;
}

export function ErrorNotice({ message }) {
  return message && <p className="error" role="alert">{message}</p>;
}

export function StatusBadge({ status }) {
  const { symbol, label } = statuses[status];
  return <span className={`status-badge ${status}`}><span aria-hidden="true">{symbol}</span> {label}</span>;
}

export function StatusSelect({ value, onChange }) {
  return (
    <select name="status" value={value} onChange={event => onChange(event.target.value)}>
      {Object.entries(statuses).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
    </select>
  );
}
