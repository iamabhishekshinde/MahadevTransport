import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, CreditCard, Gift, PlusCircle, QrCode, ShieldCheck } from 'lucide-react';
import { customerApi } from '../services/api';
import { RewardUnlockedModal } from '../components/StampCard';

export default function CustomerDashboard() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRewardPopup, setShowRewardPopup] = useState(false);

  useEffect(() => {
    let active = true;
    customerApi
      .getProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        if (data.rewardStatus === 'Unlocked' && data.stampCount >= data.targetStamps) {
          setShowRewardPopup(true);
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="h-40 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">{error}</div>
      </div>
    );
  }

  const isUnlocked = profile.rewardStatus === 'Unlocked';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <RewardUnlockedModal open={showRewardPopup} onClose={() => setShowRewardPopup(false)} />

      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Active Customer Profile
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold">{profile.fullName}</h1>
            <p className="mt-1 text-sm text-slate-300">
              Customer ID: <span className="font-bold text-amber-400">{profile.customerCode}</span>
              {profile.businessName ? ` • ${profile.businessName}` : ''} • {profile.city}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3 text-right">
            <div className="text-xs text-slate-300">Mobile Number</div>
            <div className="text-sm font-bold tracking-wide">{profile.maskedMobile}</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white/10 p-4">
            <div className="text-xs text-slate-300">Total Stamps (Cycle #{profile.cycleNumber})</div>
            <div className="mt-1 text-2xl font-black text-amber-400">
              {profile.stampCount} / {profile.targetStamps}
            </div>
          </div>

          <div className="rounded-xl bg-white/10 p-4">
            <div className="text-xs text-slate-300">Reward Status</div>
            <div className="mt-1 text-lg font-bold">
              {isUnlocked ? (
                <span className="text-emerald-400">₹500 Reward Unlocked!</span>
              ) : (
                <span>Not unlocked</span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white/10 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-300">Next Milestone</div>
              <div className="mt-1 text-sm font-semibold">
                {isUnlocked
                  ? 'Collect ₹500 at office'
                  : `${profile.targetStamps - profile.stampCount} more verified bookings`}
              </div>
            </div>
            <Gift className={`w-7 h-7 ${isUnlocked ? 'text-emerald-400' : 'text-amber-400'}`} />
          </div>
        </div>
      </div>

      {isUnlocked && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-emerald-900">
                REWARD UNLOCKED — ₹500 Gift Available to Collect!
              </div>
              <div className="text-xs text-emerald-700">
                You completed 10 / 10 booking stamps. Please collect your ₹500 reward from Mahadev Transport.
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowRewardPopup(true)}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            View Reward Card
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Link
          to="/dashboard/book-transport"
          className="group rounded-2xl bg-amber-50 border-2 border-amber-300 p-6 shadow-sm hover:border-amber-500 hover:shadow-md transition-all"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center">
            <PlusCircle className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-amber-800">
            Book Transport
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Submit a new transport booking request for pickup and delivery.
          </p>
        </Link>

        <Link
          to="/dashboard/bookings"
          className="group rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:border-amber-400 hover:shadow-md transition-all"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-amber-700">
            My Bookings
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track booking approvals, admin remarks, and awarded stamps.
          </p>
        </Link>

        <Link
          to="/dashboard/stamp-card"
          className="group rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:border-amber-400 hover:shadow-md transition-all"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-amber-700">
            My Stamp Card
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            View all 10 stamp slots, reward progress, and previous cycles.
          </p>
        </Link>

        <Link
          to="/dashboard/qr-code"
          className="group rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:border-amber-400 hover:shadow-md transition-all"
        >
          <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-amber-700">
            My QR Code
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Show your permanent QR code at Mahadev Transport for bookings.
          </p>
        </Link>
      </div>
    </div>
  );
}
