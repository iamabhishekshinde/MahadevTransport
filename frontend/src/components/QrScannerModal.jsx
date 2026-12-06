import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, X } from 'lucide-react';
import { adminApi } from '../services/api';

export default function QrScannerModal({ open, onClose, onCustomerFound }) {
  const [manualInput, setManualInput] = useState('');
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore stop errors if camera was not running
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setError('');
      setManualInput('');
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  const lookupByQrValue = async (value) => {
    if (!value?.trim()) return;
    setError('');
    setSearching(true);
    try {
      const customer = await adminApi.lookupCustomerByQr(value.trim());
      await stopCamera();
      onCustomerFound(customer);
      onClose();
    } catch (err) {
      setError(err.message || 'No customer found for that QR code.');
    } finally {
      setSearching(false);
    }
  };

  const startCamera = async () => {
    setError('');
    try {
      const scanner = new Html5Qrcode('admin-qr-reader');
      scannerRef.current = scanner;
      setCameraActive(true);
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          lookupByQrValue(decodedText);
        },
        () => {}
      );
    } catch {
      setCameraActive(false);
      setError('Camera unavailable or permission denied. Paste the QR URL or token below instead.');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <QrCode className="w-5 h-5 text-amber-600" /> Scan Customer QR Code
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center">
          <div id="admin-qr-reader" className={cameraActive ? 'w-full overflow-hidden rounded-lg' : 'hidden'} />
          {!cameraActive && (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Camera className="w-4 h-4" /> Start Camera Scanner
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupByQrValue(manualInput);
          }}
          className="mt-4 space-y-3"
        >
          <label className="block text-xs font-semibold text-slate-700">
            Or paste scanned QR URL / token
          </label>
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="https://mahadevtransport.in/c/..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching || !manualInput.trim()}
            className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
          >
            {searching ? 'Identifying Customer...' : 'Identify Customer'}
          </button>
        </form>
      </div>
    </div>
  );
}
