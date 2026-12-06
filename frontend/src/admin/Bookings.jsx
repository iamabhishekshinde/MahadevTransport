import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Eye,
  PlusCircle,
  QrCode,
  Search,
  ThumbsDown,
  ThumbsUp,
  Truck,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import QrScannerModal from '../components/QrScannerModal';

const statusBadge = {
  Pending: 'bg-amber-100 text-amber-800',
  Approved: 'bg-indigo-100 text-indigo-800',
  'In Progress': 'bg-sky-100 text-sky-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
  Cancelled: 'bg-slate-200 text-slate-700',
};

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [detailBooking, setDetailBooking] = useState(null);
  const [actionModal, setActionModal] = useState(null); // { type: 'approve'|'reject'|'complete'|'verify', booking }
  const [modalRemarks, setModalRemarks] = useState('');
  const [modalAmount, setModalAmount] = useState('');
  const [modalEligible, setModalEligible] = useState(true);

  const [form, setForm] = useState({
    customerId: '',
    bookingNumber: '',
    amount: '',
    pickupLocation: '',
    dropLocation: '',
    loadDescription: '',
    approximateQuantity: '',
    preferredBookingDate: new Date().toISOString().split('T')[0],
    additionalInstructions: '',
    initialStatus: 'Approved',
  });

  const loadBookings = async (
    st = statusFilter,
    q = search,
    fd = fromDate,
    td = toDate
  ) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getBookings({
        status: st,
        search: q,
        fromDate: fd,
        toDate: td,
      });
      setBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
    adminApi.getCustomers().then(setCustomers).catch(() => {});
  }, []);

  const openActionModal = (type, booking) => {
    setActionModal({ type, booking });
    setModalRemarks(booking.adminRemarks || '');
    setModalAmount(booking.amount ? String(booking.amount) : '');
    setModalEligible(booking.isEligibleForStamp !== false);
  };

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    const { type, booking } = actionModal;
    setError('');
    setFeedback('');
    try {
      const parsedAmount = modalAmount !== '' ? Number(modalAmount) : undefined;
      if (type === 'approve') {
        await adminApi.approveBooking(booking.bookingId, {
          adminRemarks: modalRemarks || null,
          amount: parsedAmount,
        });
        setFeedback(`Booking ${booking.bookingNumber} approved.`);
      } else if (type === 'reject') {
        await adminApi.rejectBooking(booking.bookingId, {
          adminRemarks: modalRemarks || null,
        });
        setFeedback(`Booking ${booking.bookingNumber} rejected.`);
      } else if (type === 'complete') {
        await adminApi.updateBookingStatus(booking.bookingId, {
          status: 'Completed',
          adminRemarks: modalRemarks || null,
          amount: parsedAmount,
          isEligibleForStamp: modalEligible,
        });
        setFeedback(
          `Booking ${booking.bookingNumber} marked Completed. Click "Verify & Award Stamp" to verify payment/delivery and award a stamp.`
        );
      } else if (type === 'verify') {
        const res = await adminApi.verifyBooking(booking.bookingId, {
          customerId: booking.customerId,
          amount: parsedAmount,
          adminRemarks: modalRemarks || null,
        });
        setFeedback(
          `${res.message} (Previous progress: ${res.previousStampCount}/${res.targetStamps} → New progress: ${res.newStampCount}/${res.targetStamps})`
        );
      }
      setActionModal(null);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const created = await adminApi.createBooking({
        customerId: Number(form.customerId),
        bookingNumber: form.bookingNumber || null,
        amount: form.amount ? Number(form.amount) : 0,
        pickupLocation: form.pickupLocation || null,
        dropLocation: form.dropLocation || null,
        loadDescription: form.loadDescription || null,
        approximateQuantity: form.approximateQuantity || null,
        preferredBookingDate: form.preferredBookingDate || null,
        additionalInstructions: form.additionalInstructions || null,
        initialStatus: form.initialStatus,
      });
      setFeedback(`Booking ${created.bookingNumber} created for ${created.customerName}.`);
      setForm({
        customerId: '',
        bookingNumber: '',
        amount: '',
        pickupLocation: '',
        dropLocation: '',
        loadDescription: '',
        approximateQuantity: '',
        preferredBookingDate: new Date().toISOString().split('T')[0],
        additionalInstructions: '',
        initialStatus: 'Approved',
      });
      setSelectedCustomer(null);
      setShowCreate(false);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleQuickStatus = async (bookingId, newStatus) => {
    setError('');
    setFeedback('');
    try {
      await adminApi.updateBookingStatus(bookingId, { status: newStatus });
      setFeedback(`Booking status updated to ${newStatus}.`);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const openDetails = async (bookingId) => {
    try {
      const detail = await adminApi.getBookingById(bookingId);
      setDetailBooking(detail);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleQrFound = (customer) => {
    setSelectedCustomer(customer);
    setForm((prev) => ({ ...prev, customerId: String(customer.customerId) }));
    setShowCreate(true);
    setSearch(customer.customerCode);
    loadBookings(statusFilter, customer.customerCode, fromDate, toDate);
  };

  const pendingCount = bookings.filter((b) => b.bookingStatus === 'Pending').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onCustomerFound={handleQrFound}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Booking Management</h1>
          <p className="text-sm text-slate-500">
            Review pending customer booking requests, manage transport progress, and verify completed bookings for loyalty stamps.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-amber-400" /> Scan Customer QR
          </button>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> New Booking
          </button>
        </div>
      </div>

      {pendingCount > 0 && statusFilter !== 'Pending' && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-amber-900">
          <span>
            <strong>{pendingCount}</strong> booking request{pendingCount > 1 ? 's are' : ' is'}{' '}
            waiting for admin approval.
          </span>
          <button
            onClick={() => {
              setStatusFilter('Pending');
              loadBookings('Pending', search, fromDate, toDate);
            }}
            className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            View Pending Queue
          </button>
        </div>
      )}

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

      {showCreate && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Create Transport Booking</h2>
          {selectedCustomer && (
            <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
              QR Identified: <strong>{selectedCustomer.fullName}</strong> (
              {selectedCustomer.customerCode}) • Current stamps:{' '}
              <strong>
                {selectedCustomer.currentStampCount}/{selectedCustomer.targetStamps}
              </strong>
            </div>
          )}
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Customer <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.customerCode} — {c.fullName} ({c.mobileNumber}) [{c.currentStampCount}/
                    {c.targetStamps}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pickup Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.pickupLocation}
                onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                placeholder="e.g. Pune"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Drop Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.dropLocation}
                onChange={(e) => setForm({ ...form, dropLocation: e.target.value })}
                placeholder="e.g. Mumbai"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Load Description <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.loadDescription}
                onChange={(e) => setForm({ ...form, loadDescription: e.target.value })}
                placeholder="e.g. Industrial goods"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Preferred Date
              </label>
              <input
                type="date"
                value={form.preferredBookingDate}
                onChange={(e) => setForm({ ...form, preferredBookingDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="e.g. 4500"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Approx. Weight / Qty
              </label>
              <input
                type="text"
                value={form.approximateQuantity}
                onChange={(e) => setForm({ ...form, approximateQuantity: e.target.value })}
                placeholder="e.g. 2 Tons"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Booking # <span className="text-slate-400">(Auto if blank)</span>
              </label>
              <input
                type="text"
                value={form.bookingNumber}
                onChange={(e) => setForm({ ...form, bookingNumber: e.target.value })}
                placeholder="Auto-generated"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Initial Status</label>
              <select
                value={form.initialStatus}
                onChange={(e) => setForm({ ...form, initialStatus: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="In Progress">In Progress</option>
              </select>
            </div>

            <div className="sm:col-span-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                Save Booking
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1 w-fit">
          {['All', 'Pending', 'Approved', 'In Progress', 'Completed', 'Rejected', 'Cancelled'].map(
            (st) => (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  loadBookings(st, search, fromDate, toDate);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadBookings(statusFilter, search, fromDate, toDate);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Booking ID, customer name, mobile number, or location..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From Date"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To Date"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Apply Filters
          </button>
          {(search || fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFromDate('');
                setToDate('');
                loadBookings(statusFilter, '', '', '');
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No bookings match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Booking ID & Date</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Route & Load</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.bookingId} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">{b.bookingNumber}</div>
                      <div className="text-xs text-slate-500">
                        Pref: {new Date(b.preferredBookingDate || b.bookingDate).toLocaleDateString('en-IN')}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {b.customerName}{' '}
                        <span className="text-xs text-amber-700">({b.customerCode})</span>
                      </div>
                      <div className="text-xs text-slate-500">{b.customerMobile}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <div className="font-medium text-slate-800">
                        {b.pickupLocation || b.origin || '—'} → {b.dropLocation || b.destination || '—'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.loadDescription || 'Standard'}
                        {b.approximateQuantity ? ` • ${b.approximateQuantity}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">
                      {b.amount > 0 ? `₹${Number(b.amount).toLocaleString('en-IN')}` : 'TBD'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          statusBadge[b.bookingStatus] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {b.bookingStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => openDetails(b.bookingId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Details
                      </button>

                      {b.bookingStatus === 'Pending' && (
                        <>
                          <button
                            onClick={() => openActionModal('approve', b)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => openActionModal('reject', b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}

                      {b.bookingStatus === 'Approved' && (
                        <>
                          <button
                            onClick={() => handleQuickStatus(b.bookingId, 'In Progress')}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" /> Mark In Progress
                          </button>
                          <button
                            onClick={() => openActionModal('complete', b)}
                            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
                          >
                            Mark Completed
                          </button>
                          <button
                            onClick={() => handleQuickStatus(b.bookingId, 'Cancelled')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" /> Cancel
                          </button>
                        </>
                      )}

                      {b.bookingStatus === 'In Progress' && (
                        <>
                          <button
                            onClick={() => openActionModal('complete', b)}
                            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
                          >
                            Mark Completed
                          </button>
                          <button
                            onClick={() => handleQuickStatus(b.bookingId, 'Cancelled')}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {b.bookingStatus === 'Completed' && !b.hasStamp && (
                        <button
                          onClick={() => openActionModal('verify', b)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verify & Award Stamp
                        </button>
                      )}

                      {b.hasStamp && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Stamp Awarded
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {actionModal.type === 'approve' && 'Approve Booking Request'}
                {actionModal.type === 'reject' && 'Reject Booking Request'}
                {actionModal.type === 'complete' && 'Mark Booking Completed'}
                {actionModal.type === 'verify' && 'Verify & Award Loyalty Stamp'}
              </h2>
              <button
                onClick={() => setActionModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
              <div>
                <strong>Booking:</strong> {actionModal.booking.bookingNumber} (
                {actionModal.booking.customerName})
              </div>
              <div>
                <strong>Route:</strong> {actionModal.booking.pickupLocation || '—'} →{' '}
                {actionModal.booking.dropLocation || '—'}
              </div>
              <div>
                <strong>Load:</strong> {actionModal.booking.loadDescription || '—'}
              </div>
            </div>

            <form onSubmit={handleActionSubmit} className="space-y-3">
              {actionModal.type !== 'reject' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Transport Fare / Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={modalAmount}
                    onChange={(e) => setModalAmount(e.target.value)}
                    placeholder="Enter amount (optional)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              {actionModal.type === 'complete' && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={modalEligible}
                    onChange={(e) => setModalEligible(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Eligible for Loyalty Stamp (delivery & payment eligible)
                </label>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Admin Remarks
                </label>
                <textarea
                  rows={3}
                  value={modalRemarks}
                  onChange={(e) => setModalRemarks(e.target.value)}
                  placeholder="Optional remarks visible to the customer..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer ${
                    actionModal.type === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : actionModal.type === 'verify'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  {actionModal.type === 'approve' && 'Confirm Approval'}
                  {actionModal.type === 'reject' && 'Confirm Rejection'}
                  {actionModal.type === 'complete' && 'Save Completed'}
                  {actionModal.type === 'verify' && 'Verify & Award 1 Stamp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {detailBooking.bookingNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  {detailBooking.customerName} ({detailBooking.customerCode}) •{' '}
                  {detailBooking.customerMobile}
                </p>
              </div>
              <button
                onClick={() => setDetailBooking(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Pickup Location</div>
                <div className="font-semibold">{detailBooking.pickupLocation || '—'}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Drop Location</div>
                <div className="font-semibold">{detailBooking.dropLocation || '—'}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Load Description</div>
                <div className="font-semibold">{detailBooking.loadDescription || '—'}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Approx. Weight / Qty</div>
                <div className="font-semibold">{detailBooking.approximateQuantity || '—'}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Preferred Date</div>
                <div className="font-semibold">
                  {new Date(detailBooking.preferredBookingDate).toLocaleDateString('en-IN')}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Status / Amount</div>
                <div className="font-bold">
                  {detailBooking.bookingStatus} • ₹
                  {Number(detailBooking.amount).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {detailBooking.additionalInstructions && (
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <div className="text-xs text-slate-500">Additional Instructions</div>
                <div className="text-slate-800 mt-0.5">{detailBooking.additionalInstructions}</div>
              </div>
            )}

            {detailBooking.adminRemarks && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm">
                <div className="text-xs font-bold text-amber-800">Admin Remarks</div>
                <div className="text-amber-950 mt-0.5">{detailBooking.adminRemarks}</div>
              </div>
            )}

            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 flex justify-between">
              <span>
                Stamp Eligibility:{' '}
                <strong>{detailBooking.isEligibleForStamp ? 'Eligible' : 'Not Eligible'}</strong>
              </span>
              <span>
                Stamp Status:{' '}
                <strong>{detailBooking.hasStamp ? 'Awarded ✓' : 'Not Awarded'}</strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
