import { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Loader2, Dumbbell } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onSuccess, locked = false }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({ name: '', email: '', password: '' });
    setError('');
  }, [isOpen, isRegister]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL}${endpoint}`, form);
      localStorage.setItem('elitefit_token', data.token);
      localStorage.setItem('elitefit_user', JSON.stringify(data.user));
      setForm({ name: '', email: '', password: '' });
      onSuccess(data.user, data.token);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-[#1F2833] w-full max-w-md rounded-2xl border border-[#66FCF1]/35 p-6 relative shadow-[0_0_40px_rgba(0,0,0,0.65)]">
        {!locked && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2 mb-3">
          <div className="p-2 rounded-xl bg-[#66FCF1]/15 text-[#66FCF1]">
            <Dumbbell className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-white tracking-wide">
            EliteFit <span className="text-[#66FCF1]">AI</span>
          </span>
        </div>

        <h2 className="text-xl font-bold text-white mb-1">
          {isRegister ? 'Create EliteFit Account' : 'Welcome Back'}
        </h2>
        <p className="text-xs text-gray-400 mb-5">
          {isRegister
            ? 'Unlock AI workout plans, meal scanning, and daily macro tracking.'
            : 'Sign in to access your AI personal trainer and saved routines.'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5">
          {isRegister && (
            <div>
              <label className="block text-xs text-gray-300 mb-1">Full Name</label>
              <input
                type="text"
                name="elitefit_name"
                autoComplete="off"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your name"
                className="w-full bg-[#1a1c24] text-white p-3 rounded-xl border border-gray-700 focus:border-[#66FCF1] outline-none text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-300 mb-1">Email Address</label>
            <input
              type="email"
              name="elitefit_email"
              autoComplete="off"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full bg-[#1a1c24] text-white p-3 rounded-xl border border-gray-700 focus:border-[#66FCF1] outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1">Password</label>
            <input
              type="password"
              name="elitefit_password"
              autoComplete="new-password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full bg-[#1a1c24] text-white p-3 rounded-xl border border-gray-700 focus:border-[#66FCF1] outline-none text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-extrabold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(102,252,241,0.25)] cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-4">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-[#66FCF1] font-semibold underline cursor-pointer"
          >
            {isRegister ? 'Sign In' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
}