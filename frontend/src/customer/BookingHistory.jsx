import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  PlusCircle,
  ThumbsUp,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { customerApi } from '../services/api';

const statusConfig = {
  Pending: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    meaning: 'Waiting for admin review',
    icon: Clock,
  },
  Approved: {
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    meaning: 'Booking accepted',
    icon: ThumbsUp,
  },
  'In Progress': {
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    meaning: 'Transport service in progress',
    icon: Truck,
  },
  Completed: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    meaning: 'Transport completed',
    icon: CheckCircle2,
  },
  Rejected: {
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    meaning: 'Booking rejected',
    icon: Ban,
  },
  Cancelled: {
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
    meaning: 'Booking cancelled',
    icon: XCircle,
  },
};

export default function BookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    let active = true;
    customerApi
      .getBookings()
      .then((res) => active && setBookings(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const openDetails = async (bookingId) => {
    try {
      const detail = await customerApi.getBookingById(bookingId);
      setSelectedBooking(detail);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="h-48 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-500">
            Track your transport booking requests, admin remarks, and awarded loyalty stamps.
          </p>
        </div>
        <Link
          to="/dashboard/book-transport"
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <PlusCircle className="w-4 h-4" /> Book Transport
        </Link>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">{error}</div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <p className="text-slate-500">You have not submitted any transport bookings yet.</p>
          <Link
            to="/dashboard/book-transport"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            <PlusCircle className="w-4 h-4" /> Submit First Booking
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Booking ID & Date</th>
                  <th className="px-5 py-3.5">Pickup → Drop</th>
                  <th className="px-5 py-3.5">Load Description</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Admin Remarks</th>
                  <th className="px-5 py-3.5">Loyalty Stamp</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => {
                  const cfg = statusConfig[b.bookingStatus] || statusConfig.Pending;
                  const Icon = cfg.icon;
                  return (
                    <tr key={b.bookingId} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{b.bookingNumber}</div>
                        <div className="text-xs text-slate-500">
                          {new Date(b.preferredBookingDate || b.bookingDate).toLocaleDateString('en-IN')}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        <div className="font-medium">
                          {b.pickupLocation || b.origin || '—'} → {b.dropLocation || b.destination || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <div>{b.loadDescription || 'Transport Booking'}</div>
                        {b.approximateQuantity && (
                          <div className="text-xs text-slate-400">{b.approximateQuantity}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${cfg.badge}`}
                        >
                          <Icon className="w-3.5 h-3.5" /> {b.bookingStatus}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5">{cfg.meaning}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 max-w-[200px]">
                        {b.adminRemarks ? (
                          <span>{b.adminRemarks}</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {b.hasStamp ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" /> Stamp Awarded
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {b.bookingStatus === 'Cancelled' || b.bookingStatus === 'Rejected'
                              ? 'Not eligible'
                              : 'Pending verification'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => openDetails(b.bookingId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Booking {selectedBooking.bookingNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Submitted {new Date(selectedBooking.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Pickup Location</div>
                <div className="font-semibold text-slate-900">
                  {selectedBooking.pickupLocation || '—'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Drop Location</div>
                <div className="font-semibold text-slate-900">
                  {selectedBooking.dropLocation || '—'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Load Description</div>
                <div className="font-semibold text-slate-900">
                  {selectedBooking.loadDescription || '—'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Approx. Weight / Qty</div>
                <div className="font-semibold text-slate-900">
                  {selectedBooking.approximateQuantity || '—'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Preferred Date</div>
                <div className="font-semibold text-slate-900">
                  {new Date(selectedBooking.preferredBookingDate).toLocaleDateString('en-IN')}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Status</div>
                <div className="font-bold text-slate-900">{selectedBooking.bookingStatus}</div>
              </div>
            </div>

            {selectedBooking.additionalInstructions && (
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <div className="text-xs text-slate-500">Additional Instructions</div>
                <div className="text-slate-700 mt-0.5">{selectedBooking.additionalInstructions}</div>
              </div>
            )}

            {selectedBooking.adminRemarks && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm">
                <div className="text-xs font-bold text-amber-800">Admin Remarks</div>
                <div className="text-amber-950 mt-0.5">{selectedBooking.adminRemarks}</div>
              </div>
            )}

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
              {selectedBooking.hasStamp
                ? `Loyalty Stamp Awarded on ${new Date(selectedBooking.stampEarnedDate).toLocaleString('en-IN')}`
                : 'No loyalty stamp awarded yet. Stamps are awarded after completion and admin verification.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
