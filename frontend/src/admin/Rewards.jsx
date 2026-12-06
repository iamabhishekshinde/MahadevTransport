import { useEffect, useState } from 'react';
import { CheckCircle2, Gift } from 'lucide-react';
import { adminApi } from '../services/api';

export default function Rewards() {
  const [rewards, setRewards] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = async (st = filter) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getRewards(st);
      setRewards(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRedeem = async (reward) => {
    setError('');
    setFeedback('');
    try {
      await adminApi.redeemReward(reward.rewardId);
      setFeedback(
        `Redeemed ₹${reward.rewardAmount} reward for ${reward.customerName} (${reward.customerCode}). A new 10-stamp card cycle has been created!`
      );
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">₹500 Rewards</h1>
          <p className="text-sm text-slate-500">
            Customers who completed 10/10 stamps. Mark rewards as redeemed to start their next cycle.
          </p>
        </div>

        <div className="flex gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {['All', 'Available', 'Redeemed'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setFilter(st);
                load(st);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                filter === st ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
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

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading rewards...</div>
        ) : rewards.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No rewards found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Cycle</th>
                  <th className="px-5 py-3.5">Reward</th>
                  <th className="px-5 py-3.5">Unlocked Date</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rewards.map((r) => (
                  <tr key={r.rewardId} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {r.customerName}{' '}
                        <span className="text-xs text-amber-700">({r.customerCode})</span>
                      </div>
                      <div className="text-xs text-slate-500">{r.customerMobile}</div>
                    </td>
                    <td className="px-5 py-3.5">Cycle #{r.cycleNumber}</td>
                    <td className="px-5 py-3.5 font-extrabold text-emerald-700">
                      ₹{Number(r.rewardAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {new Date(r.unlockedDate).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      {r.rewardStatus === 'Available' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                          <Gift className="w-3.5 h-3.5" /> Available to Collect
                        </span>
                      ) : (
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Redeemed
                          </span>
                          {r.redeemedDate && (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {new Date(r.redeemedDate).toLocaleDateString('en-IN')} by{' '}
                              {r.redeemedByAdminName || 'Admin'}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {r.rewardStatus === 'Available' ? (
                        <button
                          onClick={() => handleRedeem(r)}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Mark ₹500 Redeemed
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Completed</span>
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
