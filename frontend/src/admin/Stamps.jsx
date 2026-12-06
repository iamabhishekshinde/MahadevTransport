import { useEffect, useState } from 'react';
import { Award, RotateCcw } from 'lucide-react';
import { adminApi } from '../services/api';

export default function Stamps() {
  const [stamps, setStamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [reversing, setReversing] = useState(null);
  const [reason, setReason] = useState('');
  const [newBookingStatus, setNewBookingStatus] = useState('Pending');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getStamps();
      setStamps(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleReverse = async (e) => {
    e.preventDefault();
    if (!reversing) return;
    setError('');
    setFeedback('');
    try {
      const res = await adminApi.reverseStamp(reversing.stampId, {
        reason,
        newBookingStatus,
      });
      setFeedback(res.message);
      setReversing(null);
      setReason('');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Loyalty Stamps</h1>
        <p className="text-sm text-slate-500">
          All awarded loyalty stamps, linked bookings, and audited admin corrections
        </p>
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

      {reversing && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            Reverse Stamp #{reversing.stampId} — {reversing.bookingNumber} ({reversing.customerName})
          </h2>
          <form onSubmit={handleReverse} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Correction reason (recorded in audit log)..."
              className="sm:col-span-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={newBookingStatus}
                onChange={(e) => setNewBookingStatus(e.target.value)}
                className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Pending">Revert to Pending</option>
                <option value="Cancelled">Mark Cancelled</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setReversing(null)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading stamps...</div>
        ) : stamps.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No loyalty stamps have been awarded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Stamp ID</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Cycle</th>
                  <th className="px-5 py-3.5">Booking #</th>
                  <th className="px-5 py-3.5">Earned Date</th>
                  <th className="px-5 py-3.5">Awarded By</th>
                  <th className="px-5 py-3.5 text-right">Correction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stamps.map((s) => (
                  <tr key={s.stampId} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-bold text-amber-700">
                      <span className="inline-flex items-center gap-1">
                        <Award className="w-4 h-4" /> #{s.stampId}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {s.customerName}{' '}
                        <span className="text-xs text-amber-700">({s.customerCode})</span>
                      </div>
                      <div className="text-xs text-slate-500">{s.customerMobile}</div>
                    </td>
                    <td className="px-5 py-3.5">Cycle #{s.cycleNumber}</td>
                    <td className="px-5 py-3.5 font-medium">
                      {s.bookingNumber} (₹{Number(s.bookingAmount).toLocaleString('en-IN')})
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {new Date(s.earnedDate).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{s.awardedByAdminName}</td>
                    <td className="px-5 py-3.5 text-right">
                      {s.canReverse ? (
                        <button
                          onClick={() => setReversing(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reverse
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Locked (Redeemed)</span>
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
