import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, MapPin, Package, Send, Truck } from 'lucide-react';
import { customerApi } from '../services/api';

export default function BookTransport() {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    pickupLocation: '',
    dropLocation: '',
    loadDescription: '',
    approximateQuantity: '',
    preferredBookingDate: todayStr,
    additionalInstructions: '',
  });

  useEffect(() => {
    let active = true;
    customerApi
      .getProfile()
      .then((data) => active && setProfile(data))
      .catch((err) => active && setError(err.message || 'Unable to load customer profile.'))
      .finally(() => active && setLoadingProfile(false));
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await customerApi.submitBooking({
        pickupLocation: form.pickupLocation,
        dropLocation: form.dropLocation,
        loadDescription: form.loadDescription,
        approximateQuantity: form.approximateQuantity || null,
        preferredBookingDate: form.preferredBookingDate,
        additionalInstructions: form.additionalInstructions || null,
      });
      setConfirmation(created);
      setForm({
        pickupLocation: '',
        dropLocation: '',
        loadDescription: '',
        approximateQuantity: '',
        preferredBookingDate: todayStr,
        additionalInstructions: '',
      });
    } catch (err) {
      setError(err.message || 'Failed to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-600" /> Book Transport
          </h1>
          <p className="text-sm text-slate-500">
            Submit a transport booking request. Earn 1 loyalty stamp once completed and verified by Mahadev Transport.
          </p>
        </div>
        <Link
          to="/dashboard/bookings"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ClipboardList className="w-4 h-4" /> My Bookings
        </Link>
      </div>

      {confirmation && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-6 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-emerald-950">
                Booking Request Submitted!
              </h2>
              <p className="text-sm text-emerald-800 mt-0.5">
                Your Booking ID is{' '}
                <span className="font-black text-emerald-950">{confirmation.bookingNumber}</span>.
                Status: <span className="font-bold">Pending Admin Approval</span>.
              </p>
              <div className="mt-2 text-xs text-emerald-700">
                Route: {confirmation.pickupLocation} → {confirmation.dropLocation} • Preferred Date:{' '}
                {new Date(confirmation.preferredBookingDate).toLocaleDateString('en-IN')}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/dashboard/bookings"
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              View in My Bookings
            </Link>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
            >
              Book Another Transport
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500">Customer Name</label>
              <input
                type="text"
                readOnly
                value={profile?.fullName || ''}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500">
                Registered Mobile Number
              </label>
              <input
                type="text"
                readOnly
                value={profile?.mobileNumber || ''}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Pickup Location <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="pickupLocation"
                  required
                  value={form.pickupLocation}
                  onChange={handleChange}
                  placeholder="e.g. Chakan MIDC, Pune"
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Drop Location <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="dropLocation"
                  required
                  value={form.dropLocation}
                  onChange={handleChange}
                  placeholder="e.g. Bhiwandi Hub, Mumbai"
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Transport / Load Description <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Package className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                name="loadDescription"
                required
                value={form.loadDescription}
                onChange={handleChange}
                placeholder="e.g. Hardware boxes, steel pipes, FMCG cartons"
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Approximate Weight or Quantity <span className="text-xs text-slate-400">(Optional)</span>
              </label>
              <input
                type="text"
                name="approximateQuantity"
                value={form.approximateQuantity}
                onChange={handleChange}
                placeholder="e.g. 2.5 Tons / 40 Boxes"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preferred Booking Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                name="preferredBookingDate"
                required
                value={form.preferredBookingDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Additional Instructions <span className="text-xs text-slate-400">(Optional)</span>
            </label>
            <textarea
              name="additionalInstructions"
              rows={3}
              value={form.additionalInstructions}
              onChange={handleChange}
              placeholder="Any loading timing, contact person, or special handling instructions..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting Booking Request...' : 'Submit Booking Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
