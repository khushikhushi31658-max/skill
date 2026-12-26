import React, { useState } from 'react';
import { Eye, EyeOff, Landmark, Lock, User } from 'lucide-react';
import { DEFAULT_ADMIN } from '../data/seedData';
import { AdminUser } from '../types/landRecords';
import { sha256Hex } from '../utils/cryptoAndExport';

interface LoginViewProps {
  onLoginSuccess: (admin: AdminUser) => void;
}

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const digest = await sha256Hex(password);
      if (cleanUser === DEFAULT_ADMIN.username && digest === DEFAULT_ADMIN.passwordHash) {
        onLoginSuccess(DEFAULT_ADMIN);
      } else {
        setError('Invalid credentials. Use username "admin" and password "admin123" for the preview.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-12">
      {/* Left Civic Panel */}
      <div className="hidden flex-col justify-between bg-[#0B192C] px-12 py-12 text-slate-100 lg:col-span-5 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0F2744] text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              Land Records Registry
            </span>
          </div>

          <h1 className="mt-14 max-w-md text-3xl font-semibold leading-tight tracking-tight text-white [text-wrap:balance]">
            Digital Cadastral &amp; Ownership Management
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Interactive desktop preview and Java + Swing + JDBC + MySQL project workbench for registering landowners, maintaining survey plots, executing atomic ownership transfers, and exporting audit reports.
          </p>
        </div>

        <div className="border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p className="font-medium text-slate-200">Mandatory Project Architecture</p>
          <p className="mt-1">Java 17+ · Java Swing · JDBC · MySQL · Maven · Layered DAO/Service/UI</p>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex min-h-screen items-center justify-center px-6 py-12 lg:col-span-7">
        <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F2744] text-white">
              <Landmark className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-semibold text-slate-900">
              Land Records Registry
            </span>
          </div>

          <h2 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900 lg:mt-0">
            Administrator Sign In
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Authenticate with SHA-256 password verification to access the registry dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label htmlFor="login-username" className="block text-sm font-medium text-slate-800">
                Username
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 transition-colors focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  placeholder="Enter administrator username"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-800">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 transition-colors focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#0F2744] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B365D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2744] disabled:opacity-60"
            >
              {submitting ? 'Verifying hash...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            <div>
              Preview credentials: <span className="font-mono font-medium text-slate-900">admin</span>
              <span className="mx-1.5" aria-hidden="true">/</span>
              <span className="font-mono font-medium text-slate-900">admin123</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsername('admin');
                setPassword('admin123');
                setError('');
              }}
              className="whitespace-nowrap font-medium text-[#0F2744] hover:underline"
            >
              Fill credentials
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
