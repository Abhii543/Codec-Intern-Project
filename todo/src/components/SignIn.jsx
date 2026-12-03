import { useState } from 'react';
import { api } from '../api.js';
import { Brand, ErrorNotice } from './common.jsx';

export function SignIn({ onSignIn }) {
  const [register, setRegister] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    setError('');
    try {
      const { user } = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body });
      onSignIn(user);
    } catch (failure) {
      setError(failure.message);
      setSending(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-intro">
        <Brand />
        <div className="auth-intro-copy">
          <h1>Make room for what matters.</h1>
          <p>Keep your tasks, deadlines, and progress in one place.</p>
        </div>
        <div className="auth-art" aria-hidden="true"><span>✓</span><span>✓</span><span>○</span></div>
      </section>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-panel-inner">
          <h2 id="auth-title">{register ? 'Create your workspace' : 'Sign in to your workspace'}</h2>
          <form key={register ? 'register' : 'login'} onSubmit={submit}>
            {register && <label>Name <input name="name" autoComplete="name" maxLength={80} required /></label>}
            <label>Email <input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                minLength={register ? 10 : undefined}
                maxLength={128}
                aria-describedby={register ? 'password-hint' : undefined}
                required
              />
              {register && <small id="password-hint">Use at least 10 characters.</small>}
            </label>
            <ErrorNotice message={error} />
            <button className="button primary auth-submit" disabled={sending}>
              {sending ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <button
            type="button"
            className="text-button"
            disabled={sending}
            onClick={() => {
              setRegister(value => !value);
              setError('');
            }}
          >
            {register ? 'Already have an account? Sign in' : 'New to Task Desk? Create an account'}
          </button>
        </div>
      </section>
    </main>
  );
}
