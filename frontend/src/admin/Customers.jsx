import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QrCode, Search, UserCheck, UserX } from 'lucide-react';
import { adminApi } from '../services/api';
import QrScannerModal from '../components/QrScannerModal';

export default function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadCustomers = async (term = '') => {
    setLoading(true);
    setError('');
    try {
      const list = await adminApi.getCustomers(term);
      setCustomers(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadCustomers(search);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onCustomerFound={(c) => navigate(`/admin/customers/${c.customerId}`)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500">
            Search customers by name, mobile number, code, or scan their permanent QR code
          </p>
        </div>
        <button
          onClick={() => setScannerOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
        >
          <QrCode className="w-4 h-4 text-amber-400" /> Scan Customer QR
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by full name, mobile number, customer ID (e.g. MT1001), or city..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-700">{error}</div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading customers...</div>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No customers found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Customer ID</th>
                  <th className="px-5 py-3.5">Name & Business</th>
                  <th className="px-5 py-3.5">Mobile</th>
                  <th className="px-5 py-3.5">City</th>
                  <th className="px-5 py-3.5">Stamp Progress</th>
                  <th className="px-5 py-3.5">Bookings</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.customerId} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-bold text-amber-700">{c.customerCode}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{c.fullName}</div>
                      {c.businessName && (
                        <div className="text-xs text-slate-500">{c.businessName}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium">{c.mobileNumber}</td>
                    <td className="px-5 py-3.5 text-slate-600">{c.city}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-900">
                        {c.CurrentStampCount ?? c.currentStampCount} / {c.targetStamps}
                      </span>
                      {c.availableRewardsCount > 0 && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                          ₹500 Ready
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">{c.totalBookings}</td>
                    <td className="px-5 py-3.5">
                      {c.isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <UserCheck className="w-3.5 h-3.5" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                          <UserX className="w-3.5 h-3.5" /> Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/admin/customers/${c.customerId}`}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Manage
                      </Link>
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
