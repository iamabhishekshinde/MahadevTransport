import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { customerApi } from '../services/api';
import QRCode from '../components/QRCode';

export default function MyQRCode() {
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    customerApi
      .getQr()
      .then((res) => active && setQrData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <div className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">{error}</div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My QR Code</h1>
        <p className="text-sm text-slate-500">
          Your permanent QR code for all Mahadev Transport bookings.
        </p>
      </div>

      <QRCode qrData={qrData} />

      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex gap-3 text-sm text-amber-900">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          Show this QR code to Mahadev Transport staff when booking or verifying delivery. The same
          permanent QR code is used across all 10 bookings and future reward cycles.
        </div>
      </div>
    </div>
  );
}
