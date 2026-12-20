import React, { useEffect, useState } from 'react';
import { api, session, SessionUser } from '../services/api';

interface Props {
  onAuthenticated: (user: SessionUser) => void;
}

type Step =
  | 'loading'        // checking whether any account exists yet
  | 'setup'          // no accounts exist at all: create the first admin
  | 'email'          // normal flow: ask for email first
  | 'password'       // email is registered and already has a password
  | 'createPassword'; // email is registered but has no password yet (first sign-in)

export function AuthGate({ onAuthenticated }: Props) {
  const [step, setStep] = useState<Step>('loading');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [slowStart, setSlowStart] = useState(false);

  // Ask the server whether any account exists yet. The hosted server can be
  // slow to wake up (or hang on its first request), so give each attempt a
  // time limit, retry, and fall back to the sign-in form rather than leaving
  // the page empty.
  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;
    const slowTimer = setTimeout(() => setSlowStart(true), 2500);

    const check = async (attempt: number): Promise<void> => {
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 8000);
      try {
        const status = await api.getAuthStatus(controller.signal);
        if (!cancelled) setStep(status.setupComplete ? 'email' : 'setup');
      } catch {
        if (cancelled) return;
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 800));
          if (!cancelled) return check(attempt + 1);
          return;
        }
        setStep('email');
      } finally {
        clearTimeout(timeout);
      }
    };

    check(1).finally(() => clearTimeout(slowTimer));
    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
      controller?.abort();
    };
  }, []);

  const resetToEmailStep = () => {
    setStep('email');
    setPassword('');
    setConfirmPassword('');
    setError('');
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api.setupFirstAdmin({ name, email, password });
      session.set(result.token, result.user);
      onAuthenticated(result.user);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api.checkEmail(email);
      if (!result.exists) {
        setError('No account found with that email. Ask your admin to add you.');
      } else if (result.hasPassword) {
        setStep('password');
      } else {
        setStep('createPassword');
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api.login(email, password);
      session.set(result.token, result.user);
      onAuthenticated(result.user);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const result = await api.setPassword(email, password);
      session.set(result.token, result.user);
      onAuthenticated(result.user);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 text-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-amber-500 rounded-full animate-spin" aria-hidden="true" />
        <p className="mt-4 text-sm font-medium text-slate-600" role="status">Connecting…</p>
        {slowStart && (
          <p className="mt-1 text-xs text-slate-500">The server is waking up. This can take a few seconds.</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h1 className="text-lg font-semibold text-slate-900 mb-1">Gas Safety Certificates</h1>
        <p className="text-sm text-slate-500 mb-5">
          {step === 'setup' && 'Create the first admin account'}
          {step === 'email' && 'Sign in to your account'}
          {step === 'password' && 'Enter your password'}
          {step === 'createPassword' && "It's your first time signing in — choose a password"}
        </p>

        {/* No accounts exist yet: bootstrap the first admin, same as before */}
        {step === 'setup' && (
          <form onSubmit={handleSetupSubmit} className="space-y-3">
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Please wait…' : 'Create admin account'}
            </button>
          </form>
        )}

        {/* Step 1: just the email */}
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Checking…' : 'Continue'}
            </button>
          </form>
        )}

        {/* Step 2a: account already has a password — normal sign-in */}
        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <p className="text-xs text-slate-500 -mt-1">{email}</p>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}

        {/* Step 2b: account exists but has no password yet — first-time setup */}
        {step === 'createPassword' && (
          <form onSubmit={handleCreatePasswordSubmit} className="space-y-3">
            <p className="text-xs text-slate-500 -mt-1">{email}</p>
            <input
              type="password"
              placeholder="Choose a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoFocus
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Saving…' : 'Create password & sign in'}
            </button>
          </form>
        )}

        {(step === 'password' || step === 'createPassword') && (
          <button onClick={resetToEmailStep} className="mt-4 text-xs text-slate-500 underline">
            Use a different email
          </button>
        )}
      </div>
    </div>
  );
}
