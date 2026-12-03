import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api.js';
import { Dashboard } from './components/Dashboard.jsx';
import { SignIn } from './components/SignIn.jsx';
import { ErrorNotice } from './components/common.jsx';
import './styles.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const signOut = useCallback(() => setUser(null), []);

  useEffect(() => {
    const controller = new AbortController();
    api('/auth/session', { signal: controller.signal }).then(({ user }) => {
      if (!controller.signal.aborted) setUser(user);
    }).catch(failure => {
      if (!controller.signal.aborted && failure.status !== 401) setError(failure.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  if (loading) return <main className="initial-state"><p role="status">Opening Task Desk…</p></main>;
  if (error) {
    return (
      <main className="initial-state">
        <ErrorNotice message={error} />
        <button className="button primary" type="button" onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }
  return user ? <Dashboard user={user} onSignOut={signOut} /> : <SignIn onSignIn={setUser} />;
}

createRoot(document.getElementById('root')).render(<App />);
