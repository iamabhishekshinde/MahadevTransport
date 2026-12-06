import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi, customerApi } from '../services/api';

export default function QrScanHandler() {
  const { token } = useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading || !user || !token) return;

    if (user.role === 'Admin') {
      adminApi
        .lookupCustomerByQr(token)
        .then((customer) => navigate(`/admin/customers/${customer.customerId}`, { replace: true }))
        .catch((err) => setError(err.message || 'Customer QR not found.'));
    } else if (user.role === 'Customer') {
      customerApi
        .verifyQrOwnership(token)
        .then(() => navigate('/dashboard/stamp-card', { replace: true }))
        .catch(() =>
          setError(
            'This QR code does not belong to your signed-in account. Please sign in with the matching customer mobile number.'
          )
        );
    }
  }, [user, loading, token, navigate]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(`/c/${token}`)}`}
        replace
      />
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white border border-rose-200 p-6 text-center shadow-sm">
          <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">QR Verification</h2>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
      Opening loyalty card...
    </div>
  );
}
