import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  KeyRound,
  PlusCircle,
  Power,
} from 'lucide-react';
import { adminApi } from '../services/api';
import StampCard from '../components/StampCard';
import QRCode from '../components/QRCode';

export default function CustomerDetails() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [bookingForm, setBookingForm] = useState({
    amount: '',
    origin: '',
    destination: '',
    notes: '',
  });
  const [resetForm, setResetForm] = useState({ newPassword: '', confirmPassword: '' });
  const [showReset, setShowReset] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getCustomerById(id);
      setDetail(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      await adminApi.createBooking({
        customerId: Number(id),
        amount: Number(bookingForm.amount),
        origin: bookingForm.origin,
        destination: bookingForm.destination,
        notes: bookingForm.notes,
      });
      setBookingForm({ amount: '', origin: '', destination: '', notes: '' });
      setFeedback('Booking created! Click "Verify & Award Stamp" once delivery & payment are confirmed.');
      await loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyBooking = async (bookingId) => {
    setFeedback('');
    setError('');
    try {
      const res = await adminApi.verifyBooking(bookingId, { customerId: Number(id) });
      setFeedback(
        `${res.message} (Previous progress: ${res.previousStampCount}/${res.targetStamps} → New progress: ${res.newStampCount}/${res.targetStamps})`
      );
      await loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBookingWorkflowAction = async (bookingId, action) => {
    setFeedback('');
    setError('');
    try {
      if (action === 'approve') {
        await adminApi.approveBooking(bookingId, {});
        setFeedback('Booking approved.');
      } else if (action === 'reject') {
        await adminApi.rejectBooking(bookingId, {});
        setFeedback('Booking rejected.');
      } else {
        await adminApi.updateBookingStatus(bookingId, { status: action });
        setFeedback(`Booking status updated to ${action}.`);
      }
      await loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRedeemReward = async (rewardId) => {
    setFeedback('');
    setError('');
    try {
      await adminApi.redeemReward(rewardId);
      setFeedback('₹500 reward marked as Redeemed! A fresh 10-stamp card cycle has been started.');
      await loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleActive = async () => {
    setError('');
    try {
      await adminApi.toggleCustomerActive(id);
      await loadDetail();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await adminApi.resetCustomerPassword(id, resetForm);
      setFeedback(res.message);
      setResetForm({ newPassword: '', confirmPassword: '' });
      setShowReset(false);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">
          {error || 'Customer not found.'}
        </div>
      </div>
    );
  }

  const { profile, qr, activeCard, bookings, rewards } = detail;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/customers"
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {profile.fullName}{' '}
              <span className="text-amber-600 font-black">({profile.customerCode})</span>
            </h1>
            <p className="text-sm text-slate-500">
              Mobile: {profile.mobileNumber} • {profile.city}
              {profile.businessName ? ` • ${profile.businessName}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowReset(!showReset)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-amber-600" /> Reset Password
          </button>
          <button
            onClick={handleToggleActive}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
              profile.isActive
                ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Power className="w-4 h-4" />
            {profile.isActive ? 'Disable Account' : 'Enable Account'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      {showReset && (
        <form
          onSubmit={handleResetPassword}
          className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={resetForm.newPassword}
              onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
              className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs font-bold text-slate-700 mb-1">Confirm Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={resetForm.confirmPassword}
              onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
              className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Save New Password
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <StampCard card={activeCard} />

          {rewards.some((r) => r.rewardStatus === 'Available') && (
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-5 space-y-3">
              <div className="flex items-center gap-2 text-base font-extrabold text-emerald-900">
                <Gift className="w-5 h-5 text-emerald-600" /> ₹500 Reward Eligible for Redemption
              </div>
              {rewards
                .filter((r) => r.rewardStatus === 'Available')
                .map((r) => (
                  <div
                    key={r.rewardId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-emerald-200 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Cycle #{r.cycleNumber} • ₹{Number(r.rewardAmount).toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs text-slate-500">
                        Unlocked on {new Date(r.unlockedDate).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRedeemReward(r.rewardId)}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Mark ₹500 Redeemed & Start Next Cycle
                    </button>
                  </div>
                ))}
            </div>
          )}

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-amber-600" /> Quick Create Booking
            </h2>
            <form onSubmit={handleCreateBooking} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={bookingForm.amount}
                onChange={(e) => setBookingForm({ ...bookingForm, amount: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Origin"
                value={bookingForm.origin}
                onChange={(e) => setBookingForm({ ...bookingForm, origin: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Destination"
                value={bookingForm.destination}
                onChange={(e) => setBookingForm({ ...bookingForm, destination: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                Create Booking
              </button>
            </form>
          </div>
        </div>

        <div>
          <QRCode qrData={qr} />
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900">
          Customer Bookings ({bookings.length})
        </div>
        {bookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No bookings recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Booking #</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Route</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.bookingId}>
                    <td className="px-5 py-3 font-bold text-slate-900">{b.bookingNumber}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {new Date(b.bookingDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {b.pickupLocation || b.origin || b.dropLocation || b.destination
                        ? `${b.pickupLocation || b.origin || '—'} → ${b.dropLocation || b.destination || '—'}`
                        : '—'}
                    </td>
                    <td className="px-5 py-3 font-semibold">
                      ₹{Number(b.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          b.bookingStatus === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : b.bookingStatus === 'Rejected' || b.bookingStatus === 'Cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : b.bookingStatus === 'In Progress'
                            ? 'bg-sky-100 text-sky-800'
                            : b.bookingStatus === 'Approved'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {b.bookingStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {b.bookingStatus === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleBookingWorkflowAction(b.bookingId, 'approve')}
                            className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleBookingWorkflowAction(b.bookingId, 'reject')}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {b.bookingStatus === 'Approved' && (
                        <button
                          onClick={() => handleBookingWorkflowAction(b.bookingId, 'In Progress')}
                          className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                        >
                          In Progress
                        </button>
                      )}
                      {(b.bookingStatus === 'Approved' || b.bookingStatus === 'In Progress') && (
                        <button
                          onClick={() => handleBookingWorkflowAction(b.bookingId, 'Completed')}
                          className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {b.bookingStatus === 'Completed' && !b.hasStamp && (
                        <button
                          onClick={() => handleVerifyBooking(b.bookingId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verify & Award Stamp
                        </button>
                      )}
                      {b.hasStamp && (
                        <span className="text-xs font-bold text-emerald-700">Stamp Awarded ✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
