import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Gift,
  KeyRound,
  ShieldPlus,
  Users,
} from 'lucide-react';
import { adminApi } from '../services/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [resets, setResets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [adminMsg, setAdminMsg] = useState('');
  const [adminErr, setAdminErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [dash, resetList] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getPasswordResets(),
      ]);
      setData(dash);
      setResets(resetList.filter((r) => r.status === 'Pending'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setAdminErr('');
    setAdminMsg('');
    try {
      await adminApi.createAdmin(adminForm);
      setAdminMsg(`Admin account '${adminForm.username}' created successfully.`);
      setAdminForm({ username: '', email: '', password: '', confirmPassword: '' });
    } catch (err) {
      setAdminErr(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">{error}</div>
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Customers',
      value: data.totalCustomers,
      icon: Users,
      color: 'bg-sky-100 text-sky-700',
      to: '/admin/customers',
    },
    {
      label: 'Total Bookings',
      value: data.totalBookings,
      sub: `${data.completedBookings} completed`,
      icon: ClipboardList,
      color: 'bg-indigo-100 text-indigo-700',
      to: '/admin/bookings',
    },
    {
      label: 'Stamps Awarded',
      value: data.totalStamps,
      icon: Award,
      color: 'bg-amber-100 text-amber-700',
      to: '/admin/stamps',
    },
    {
      label: 'Available Rewards',
      value: data.availableRewards,
      sub: '₹500 ready to collect',
      icon: Gift,
      color: 'bg-emerald-100 text-emerald-700',
      to: '/admin/rewards',
    },
    {
      label: 'Redeemed Rewards',
      value: data.redeemedRewards,
      icon: CheckCircle2,
      color: 'bg-slate-200 text-slate-700',
      to: '/admin/rewards',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Overview of Mahadev Transport customers, bookings, loyalty stamps & ₹500 rewards
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddAdmin(!showAddAdmin)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ShieldPlus className="w-4 h-4 text-amber-600" /> Add Admin Account
          </button>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            + New Booking / Verify
          </Link>
        </div>
      </div>

      {showAddAdmin && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Create Authorized Admin Account
          </h2>
          {adminErr && (
            <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {adminErr}
            </div>
          )}
          {adminMsg && (
            <div className="mb-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700">
              {adminMsg}
            </div>
          )}
          <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Username"
              value={adminForm.username}
              onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={adminForm.email}
              onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (min 8 chars)"
              value={adminForm.password}
              onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="password"
                required
                minLength={8}
                placeholder="Confirm"
                value={adminForm.confirmPassword}
                onChange={(e) => setAdminForm({ ...adminForm, confirmPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              to={s.to}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-amber-400 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{s.label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-black text-slate-900">{s.value}</div>
              {s.sub && <div className="mt-1 text-xs text-slate-500">{s.sub}</div>}
            </Link>
          );
        })}
      </div>

      {resets.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900 mb-3">
            <KeyRound className="w-4 h-4" /> Pending Admin-Assisted Password Reset Requests (
            {resets.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {resets.map((r) => (
              <div
                key={r.requestId}
                className="flex items-center justify-between rounded-xl bg-white border border-amber-200 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {r.customerName} ({r.customerCode})
                  </div>
                  <div className="text-xs text-slate-500">
                    Mobile: {r.mobileNumber} • Requested{' '}
                    {new Date(r.requestedAt).toLocaleString('en-IN')}
                  </div>
                </div>
                <Link
                  to={`/admin/customers/${r.customerId}`}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Reset Password
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
            <Link to="/admin/bookings" className="text-xs font-semibold text-amber-700">
              View all →
            </Link>
          </div>
          {data.recentBookings.length === 0 ? (
            <p className="text-sm text-slate-500">No bookings created yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentBookings.map((b) => (
                <div
                  key={b.bookingId}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {b.bookingNumber} • {b.customerName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {b.customerCode} • ₹{Number(b.amount).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      b.bookingStatus === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : b.bookingStatus === 'Cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {b.bookingStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Recent Audit Trail</h2>
          {data.recentAuditLogs.length === 0 ? (
            <p className="text-sm text-slate-500">No audit entries yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {data.recentAuditLogs.map((log) => (
                <div
                  key={log.auditLogId}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{log.action}</span>
                    <span className="text-slate-400">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{log.details}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
