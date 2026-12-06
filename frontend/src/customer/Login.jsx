import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, LogIn, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';

  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [forgotMobile, setForgotMobile] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({
        identifier: mobileNumber,
        password,
        portal: 'Customer',
      });
      navigate(redirectTo.startsWith('/') ? redirectTo : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotMessage('');
    setForgotLoading(true);
    try {
      const res = await authApi.forgotPassword(forgotMobile);
      setForgotMessage(res.message);
    } catch (err) {
      setForgotError(err.message || 'Could not submit reset request.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-sm">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Customer Login</h1>
              <p className="text-sm text-slate-500">View your QR code, stamp card & bookings</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(!showForgot);
                    setForgotMobile(mobileNumber);
                  }}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-600 cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New customer?{' '}
            <Link to="/register" className="font-semibold text-amber-700 hover:text-amber-600">
              Register here
            </Link>
          </p>
        </div>

        {showForgot && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <KeyRound className="w-4 h-4 text-amber-700" /> Forgot Password (Admin-Assisted)
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Enter your registered mobile number to submit a reset request. Mahadev Transport admin
              will reset your password.
            </p>
            {forgotError && (
              <div className="mt-2 text-xs text-rose-700 font-medium">{forgotError}</div>
            )}
            {forgotMessage && (
              <div className="mt-2 rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-800">
                {forgotMessage}
              </div>
            )}
            <form onSubmit={handleForgotSubmit} className="mt-3 flex gap-2">
              <input
                type="tel"
                required
                value={forgotMobile}
                onChange={(e) => setForgotMobile(e.target.value)}
                placeholder="10-digit mobile"
                className="flex-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={forgotLoading}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                {forgotLoading ? 'Sending...' : 'Request Reset'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
