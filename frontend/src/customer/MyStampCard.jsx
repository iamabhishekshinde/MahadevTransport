import { useEffect, useState } from 'react';
import { Award, Gift, History } from 'lucide-react';
import { customerApi } from '../services/api';
import StampCard, { RewardUnlockedModal } from '../components/StampCard';

export default function MyStampCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    let active = true;
    customerApi
      .getLoyaltyCard()
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.availableReward) {
          setShowModal(true);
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
        <div className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <RewardUnlockedModal open={showModal} onClose={() => setShowModal(false)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Stamp Card</h1>
          <p className="text-sm text-slate-500">
            {data.fullName} ({data.customerCode}) • 1 verified completed booking = 1 stamp
          </p>
        </div>
        {data.availableReward && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Gift className="w-4 h-4" /> ₹500 Reward Available
          </button>
        )}
      </div>

      <StampCard card={data.activeCard} />

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900 mb-4">
          <Award className="w-5 h-5 text-amber-600" /> Stamps Earned on Current Card
        </div>
        {data.activeCard.stamps.length === 0 ? (
          <p className="text-sm text-slate-500">
            No stamps earned on this card yet. Complete your first verified transport booking to earn Stamp #1!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Stamp</th>
                  <th className="py-2 pr-4">Booking #</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Earned Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.activeCard.stamps.map((s) => (
                  <tr key={s.stampId}>
                    <td className="py-2.5 pr-4 font-bold text-amber-700">#{s.stampNumber}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{s.bookingNumber}</td>
                    <td className="py-2.5 pr-4">₹{Number(s.bookingAmount).toLocaleString('en-IN')}</td>
                    <td className="py-2.5 text-slate-500">
                      {new Date(s.earnedDate).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(data.rewardHistory.length > 0 || data.pastCards.length > 0) && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 mb-4">
            <History className="w-5 h-5 text-slate-600" /> Past Cycles & Rewards History
          </div>
          <div className="space-y-3">
            {data.rewardHistory.map((r) => (
              <div
                key={r.rewardId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Cycle #{r.cycleNumber} • ₹{Number(r.rewardAmount).toLocaleString('en-IN')} Reward
                  </div>
                  <div className="text-xs text-slate-500">
                    Unlocked {new Date(r.unlockedDate).toLocaleDateString('en-IN')}
                    {r.redeemedDate
                      ? ` • Redeemed ${new Date(r.redeemedDate).toLocaleDateString('en-IN')}`
                      : ''}
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    r.rewardStatus === 'Redeemed'
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {r.rewardStatus === 'Available' ? 'Available to Collect' : 'Redeemed'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
