import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Alert } from '../../components/common/Alert';

export function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const infoMessage = location.state?.message || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    try {
      await login({ email: email.trim(), password });
      const redirectTo = location.state?.from?.pathname || '/events';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-56px)] grid grid-cols-1 lg:grid-cols-2">
      {/* Indigo Showcase Side */}
      <div className="bg-indigo-brand text-white p-8 lg:p-16 flex flex-col justify-center relative overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-10 -bottom-10 w-64 h-40 rounded-2xl border-2 border-dashed border-white/20 rotate-12"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute right-12 bottom-10 w-56 h-36 rounded-2xl bg-rose-brand/20 border border-rose-brand/40 -rotate-6"
        />

        <div className="relative z-10 max-w-md space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-brand text-xs font-semibold">
            Live Experiences
          </span>
          <h1 className="text-3xl lg:text-5xl font-extrabold font-display leading-tight">
            Your next unforgettable night starts here.
          </h1>
          <p className="text-white/80 text-sm lg:text-base">
            Sign in to browse upcoming concerts, conferences, sports, and
            theatre shows — and manage your tickets in one place.
          </p>
        </div>
      </div>

      {/* White Form Side */}
      <div className="bg-surface flex items-center justify-center p-6 lg:p-16">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold font-display text-indigo-brand">
              Login
            </h2>
            <p className="mt-1 text-sm text-indigo-brand/65">
              Enter your credentials to access your account.
            </p>
          </div>

          <div className="space-y-3">
            <Alert type="success" message={infoMessage} />
            <Alert type="error" message={error} onClose={() => setError('')} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-indigo-brand mb-1"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-indigo-brand/20 rounded-xl text-sm"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-indigo-brand mb-1"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-indigo-brand/20 rounded-xl text-sm"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 disabled:opacity-50"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="text-sm text-indigo-brand/70 text-center">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="text-rose-brand font-semibold underline"
            >
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
