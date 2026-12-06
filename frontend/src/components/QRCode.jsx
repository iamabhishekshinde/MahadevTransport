import { Download, QrCode as QrIcon } from 'lucide-react';

export default function QRCode({ qrData }) {
  if (!qrData) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = qrData.qrImageBase64;
    link.download = `${qrData.customerCode || 'customer'}-mahadev-qr.png`;
    link.click();
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 flex flex-col items-center text-center">
      <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
        <QrIcon className="w-3.5 h-3.5" /> Unique Customer QR Code
      </div>

      <h3 className="mt-3 text-lg font-bold text-slate-900">{qrData.fullName}</h3>
      <p className="text-sm font-semibold text-slate-500">Customer ID: {qrData.customerCode}</p>

      <div className="mt-5 p-4 rounded-2xl bg-white border-2 border-slate-200 shadow-inner">
        <img
          src={qrData.qrImageBase64}
          alt={`QR Code for ${qrData.customerCode}`}
          className="w-56 h-56 object-contain"
        />
      </div>

      <p className="mt-4 text-xs text-slate-500 max-w-xs break-all">
        {qrData.qrUrl}
      </p>

      <button
        onClick={handleDownload}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
      >
        <Download className="w-4 h-4" /> Download QR Image
      </button>
    </div>
  );
}
