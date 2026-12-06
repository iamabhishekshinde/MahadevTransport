import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Award, Gift, QrCode, ShieldCheck, Truck } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Register from './customer/Register';
import Login from './customer/Login';
import CustomerDashboard from './customer/Dashboard';
import BookTransport from './customer/BookTransport';
import MyStampCard from './customer/MyStampCard';
import MyQRCode from './customer/MyQRCode';
import BookingHistory from './customer/BookingHistory';
import Profile from './customer/Profile';
import QrScanHandler from './customer/QrScanHandler';

import AdminLogin from './admin/AdminLogin';
import AdminDashboard from './admin/Dashboard';
import Customers from './admin/Customers';
import CustomerDetails from './admin/CustomerDetails';
import Bookings from './admin/Bookings';
import Stamps from './admin/Stamps';
import Rewards from './admin/Rewards';

function LandingPage() {
  const { user, loading } = useAuth();

  if (!loading && user?.role === 'Admin') {
    return <Navigate to="/admin" replace />;
  }
  if (!loading && user?.role === 'Customer') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-8 sm:p-12 shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 border border-amber-400/30 px-3.5 py-1 text-xs font-bold text-amber-300">
          <Truck className="w-4 h-4" /> Mahadev Transport Loyalty Program
        </div>
        <h1 className="mt-4 text-3xl sm:text-5xl font-black tracking-tight">
          Complete 10 Bookings, Earn ₹500 Reward
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl">
          Register once to receive your permanent unique QR code. Earn 1 digital stamp on every
          verified completed transport booking and unlock a ₹500 reward on your 10th stamp.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/register"
            className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 shadow"
          >
            Register as Customer
          </Link>
          <Link
            to="/login"
            className="rounded-xl bg-white/10 border border-white/20 px-6 py-3 text-sm font-bold text-white hover:bg-white/20"
          >
            Customer Login
          </Link>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950/60 border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:text-white"
          >
            <ShieldCheck className="w-4 h-4 text-amber-400" /> Admin Portal
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <QrCode className="w-8 h-8 text-sky-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">1. Permanent Unique QR</h2>
          <p className="mt-1 text-sm text-slate-600">
            Get a personal QR code immediately upon registration — use the same QR for every booking.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <Award className="w-8 h-8 text-amber-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">2. Verified Booking Stamps</h2>
          <p className="mt-1 text-sm text-slate-600">
            Each verified completed transport booking automatically awards 1 digital stamp.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <Gift className="w-8 h-8 text-emerald-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">3. ₹500 Reward & New Cycle</h2>
          <p className="mt-1 text-sm text-slate-600">
            Collect your ₹500 gift at 10 stamps and seamlessly begin your next 10-stamp card.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/c/:token" element={<QrScanHandler />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute role="Customer">
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/book-transport"
                element={
                  <ProtectedRoute role="Customer">
                    <BookTransport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/stamp-card"
                element={
                  <ProtectedRoute role="Customer">
                    <MyStampCard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/qr-code"
                element={
                  <ProtectedRoute role="Customer">
                    <MyQRCode />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/bookings"
                element={
                  <ProtectedRoute role="Customer">
                    <BookingHistory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/profile"
                element={
                  <ProtectedRoute role="Customer">
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="Admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedRoute role="Admin">
                    <Customers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers/:id"
                element={
                  <ProtectedRoute role="Admin">
                    <CustomerDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <ProtectedRoute role="Admin">
                    <Bookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/stamps"
                element={
                  <ProtectedRoute role="Admin">
                    <Stamps />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/rewards"
                element={
                  <ProtectedRoute role="Admin">
                    <Rewards />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
