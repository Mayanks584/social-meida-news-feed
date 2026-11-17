import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Rss, AlertCircle } from 'lucide-react';
import { Button } from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emailOrUsername.trim() || !password) return;

    setIsLoading(true);
    setError(null);

    try {
      const payload = emailOrUsername.includes('@')
        ? { email: emailOrUsername.trim(), password }
        : { username: emailOrUsername.trim(), password };

      await login(payload);
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to sign in. Please verify your credentials and backend server.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border border-neutral-800 bg-neutral-950/80 p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-100">
            <Rss className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-neutral-100">Sign in to NewsFeed</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Stay up to date with topics and discussions
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Email or Username
            </label>
            <input
              type="text"
              required
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              placeholder="e.g. ishu or user@domain.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-700"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            className="w-full mt-2 font-semibold"
          >
            Sign In
          </Button>
        </form>

        <p className="text-xs text-neutral-500 text-center mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-neutral-200 underline font-medium">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}

