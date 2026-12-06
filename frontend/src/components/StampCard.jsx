import { CheckCircle2, Gift, Sparkles, Stamp } from 'lucide-react';

export function RewardUnlockedModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl border-2 border-amber-300 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around">
          {['bg-amber-400', 'bg-emerald-400', 'bg-rose-400', 'bg-sky-400', 'bg-amber-500'].map(
            (color, idx) => (
              <span
                key={idx}
                className={`confetti-dot w-2.5 h-2.5 rounded-full ${color}`}
                style={{ animationDelay: `${idx * 0.25}s` }}
              />
            )
          )}
        </div>

        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
          <Gift className="h-9 w-9" />
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
          <Sparkles className="h-3.5 w-3.5" /> Reward Unlocked
        </span>

        <h2 className="mt-3 text-2xl font-extrabold text-slate-900">Congratulations!</h2>
        <p className="mt-1 text-sm font-semibold text-emerald-700">10 / 10 Stamps Completed</p>

        <div className="my-5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-4">
          <div className="text-3xl font-black text-amber-600">₹500 Reward</div>
          <p className="mt-2 text-sm text-slate-700">
            Congratulations! You have successfully completed all 10 booking stamps. Please collect
            your ₹500 reward from Mahadev Transport.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Available to Collect
        </span>

        <div className="mt-6">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StampCard({ card }) {
  if (!card) return null;

  const target = card.targetStamps || 10;
  const slots = Array.from({ length: target }, (_, i) => i + 1);
  const percentage = Math.min(100, Math.round((card.stampCount / target) * 100));
  const isUnlocked = card.rewardStatus === 'Unlocked';
  const isRedeemed = card.rewardStatus === 'Redeemed';

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Cycle #{card.cycleNumber} • ₹500 Loyalty Reward Card
            </div>
            <div className="mt-1 text-2xl font-bold">
              {card.stampCount} / {target} Stamps
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isUnlocked
                ? 'bg-emerald-500 text-white'
                : isRedeemed
                ? 'bg-slate-600 text-slate-100'
                : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
            }`}
          >
            {isUnlocked ? (
              <>
                <Gift className="w-3.5 h-3.5" /> ₹500 Reward Unlocked
              </>
            ) : isRedeemed ? (
              'Reward Redeemed'
            ) : (
              `${target - card.stampCount} more to ₹500 reward`
            )}
          </span>
        </div>

        <div className="mt-4 h-2.5 w-full rounded-full bg-slate-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isUnlocked ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {slots.map((slotNum) => {
            const stamp = card.stamps?.find((s) => s.stampNumber === slotNum) || card.stamps?.[slotNum - 1];
            const earned = slotNum <= card.stampCount;
            const isTenth = slotNum === target;

            return (
              <div
                key={slotNum}
                className={`relative flex flex-col items-center justify-center rounded-xl border-2 p-3 min-h-[96px] transition-all ${
                  earned
                    ? isTenth
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm'
                      : 'border-amber-500 bg-amber-50 text-amber-900 shadow-sm'
                    : isTenth
                    ? 'border-dashed border-emerald-300 bg-emerald-50/30 text-emerald-600'
                    : 'border-dashed border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <span className="absolute top-1.5 left-2 text-[10px] font-bold opacity-70">
                  #{slotNum}
                </span>
                {earned ? (
                  <>
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        isTenth ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {isTenth ? <Gift className="w-5 h-5" /> : <Stamp className="w-5 h-5" />}
                    </div>
                    <span className="mt-1.5 text-[11px] font-bold">
                      {stamp?.bookingNumber || 'Verified'}
                    </span>
                  </>
                ) : (
                  <>
                    {isTenth ? (
                      <>
                        <Gift className="w-6 h-6 opacity-75" />
                        <span className="mt-1 text-[11px] font-bold">₹500 Gift</span>
                      </>
                    ) : (
                      <>
                        <div className="w-8 h-8 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-xs font-semibold">
                          {slotNum}
                        </div>
                        <span className="mt-1 text-[11px]">Pending</span>
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
