import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';

export function Settings() {
  const { user, logout } = useAuth();

  return (
    <div className="w-full">
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md px-4 py-3.5 border-b border-neutral-800">
        <h1 className="text-lg font-bold text-neutral-100">Settings</h1>
      </div>

      <div className="p-4 sm:p-6 space-y-6 max-w-3xl">
        {/* Account Info */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-neutral-300">Account</h2>
          <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-950/60 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-neutral-800/60">
              <span className="text-neutral-500">Username</span>
              <span className="text-neutral-200 font-mono">@{user?.username || 'Guest'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-neutral-800/60">
              <span className="text-neutral-500">Email</span>
              <span className="text-neutral-200">{user?.email || 'Not signed in'}</span>
            </div>
          </div>
        </section>

        {/* API Backend Info */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-neutral-300">Backend Configuration</h2>
          <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-950/60 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-neutral-500">API Base URL</span>
              <span className="text-neutral-200 font-mono">
                {import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'}
              </span>
            </div>
          </div>
        </section>

        {user && (
          <Button variant="danger" size="md" onClick={logout} className="w-full">
            Log Out
          </Button>
        )}
      </div>
    </div>
  );
}

