import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Building2, MapPin, Phone, ShieldCheck, User } from 'lucide-react';
import { customerApi } from '../services/api';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    customerApi
      .getProfile()
      .then((data) => active && setProfile(data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">{error}</div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500">Registered Mahadev Transport customer details</p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{profile.fullName}</h2>
              <p className="text-sm font-semibold text-amber-700">
                Customer ID: {profile.customerCode}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <ShieldCheck className="w-4 h-4" /> {profile.isActive ? 'Active Account' : 'Inactive'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl bg-slate-50 p-4 flex items-center gap-3">
            <Phone className="w-5 h-5 text-slate-500" />
            <div>
              <div className="text-xs text-slate-500">Mobile Number</div>
              <div className="font-semibold text-slate-900">{profile.mobileNumber}</div>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 flex items-center gap-3">
            <MapPin className="w-5 h-5 text-slate-500" />
            <div>
              <div className="text-xs text-slate-500">City</div>
              <div className="font-semibold text-slate-900">{profile.city}</div>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 flex items-center gap-3">
            <Building2 className="w-5 h-5 text-slate-500" />
            <div>
              <div className="text-xs text-slate-500">Business Name</div>
              <div className="font-semibold text-slate-900">{profile.businessName || '—'}</div>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 flex items-center gap-3">
            <Award className="w-5 h-5 text-amber-600" />
            <div>
              <div className="text-xs text-slate-500">Active Stamp Card (Cycle #{profile.cycleNumber})</div>
              <div className="font-bold text-slate-900">
                {profile.stampCount} / {profile.targetStamps} Stamps
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/dashboard/book-transport"
            className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Book Transport
          </Link>
          <Link
            to="/dashboard/bookings"
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            My Bookings
          </Link>
          <Link
            to="/dashboard/stamp-card"
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Stamp Card
          </Link>
        </div>
      </div>
    </div>
  );
}
