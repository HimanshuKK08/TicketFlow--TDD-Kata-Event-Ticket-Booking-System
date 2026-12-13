import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Alert } from '../../components/common/Alert';

export function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password) {
      setError('Name, email, and password are required.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/login', {
        replace: true,
        state: { message: 'Registration successful. Please log in.' },
      });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-56px)] grid grid-cols-1 lg:grid-cols-2">
      {/* Indigo Showcase Side */}
      <div className="bg-indigo-brand text-white p-8 lg:p-16 flex flex-col justify-center relative overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-8 -bottom-8 w-64 h-40 rounded-2xl border-2 border-dashed border-white/20 -rotate-12"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute right-14 bottom-12 w-56 h-36 rounded-2xl bg-rose-brand/20 border border-rose-brand/40 rotate-6"
        />

        <div className="relative z-10 max-w-md space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-brand text-xs font-semibold">
            Join TicketFlow
          </span>
          <h1 className="text-3xl lg:text-5xl font-extrabold font-display leading-tight">
            Create your account in seconds.
          </h1>
          <p className="text-white/80 text-sm lg:text-base">
            Book seats instantaneously, keep your ticket history, and cancel
            anytime before showtime.
          </p>
        </div>
      </div>

      {/* White Form Side */}
      <div className="bg-surface flex items-center justify-center p-6 lg:p-16">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold font-display text-indigo-brand">
              Create Account
            </h2>
            <p className="mt-1 text-sm text-indigo-brand/65">
              Fill in your details to get started.
            </p>
          </div>

          <Alert type="error" message={error} onClose={() => setError('')} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="block text-sm font-medium text-indigo-brand mb-1"
              >
                Name
              </label>
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-indigo-brand/20 rounded-xl text-sm"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-medium text-indigo-brand mb-1"
              >
                Email
              </label>
              <input
                id="register-email"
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
                htmlFor="register-password"
                className="block text-sm font-medium text-indigo-brand mb-1"
              >
                Password
              </label>
              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full px-3.5 py-2.5 border border-indigo-brand/20 rounded-xl text-sm"
                placeholder="Minimum 8 characters"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Register'}
            </button>
          </form>

          <p className="text-sm text-indigo-brand/70 text-center">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-rose-brand font-semibold underline"
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
