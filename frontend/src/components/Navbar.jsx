import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  ClipboardList,
  CreditCard,
  Gift,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    const wasAdmin = user?.role === 'Admin';
    await logout();
    navigate(wasAdmin ? '/admin/login' : '/login');
  };

  const customerLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: Home, end: true },
    { to: '/dashboard/book-transport', label: 'Book Transport', icon: PlusCircle },
    { to: '/dashboard/bookings', label: 'My Bookings', icon: ClipboardList },
    { to: '/dashboard/stamp-card', label: 'My Stamp Card', icon: CreditCard },
    { to: '/dashboard/qr-code', label: 'My QR Code', icon: QrCode },
    { to: '/dashboard/profile', label: 'Profile', icon: User },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
    { to: '/admin/stamps', label: 'Loyalty Stamps', icon: Award },
    { to: '/admin/rewards', label: 'Rewards', icon: Gift },
  ];

  const links = user?.role === 'Admin' ? adminLinks : user?.role === 'Customer' ? customerLinks : [];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-amber-500 text-slate-950 shadow-sm'
        : 'text-slate-200 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link
            to={user?.role === 'Admin' ? '/admin' : user?.role === 'Customer' ? '/dashboard' : '/'}
            className="flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-bold tracking-tight leading-none">
                MAHADEV TRANSPORT
              </div>
              <div className="text-[11px] text-amber-400 font-medium flex items-center gap-1 mt-0.5">
                {user?.role === 'Admin' ? (
                  <>
                    <ShieldCheck className="w-3 h-3" /> Admin Portal
                  </>
                ) : (
                  'Digital Loyalty System'
                )}
              </div>
            </div>
          </Link>

          {user && (
            <>
              <nav className="hidden md:flex items-center gap-1.5">
                {links.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="ml-2 flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-950/60 hover:text-rose-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </nav>

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </>
          )}

          {!user && (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Customer Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>

      {user && mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 py-3 space-y-1">
          <div className="px-3 py-2 mb-2 rounded-lg bg-slate-800/70 text-xs text-slate-300">
            Signed in as <span className="font-semibold text-white">{user.fullName}</span>
            {user.customerCode && <span className="ml-2 text-amber-400">({user.customerCode})</span>}
          </div>
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <button
            onClick={() => {
              setMobileOpen(false);
              handleLogout();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-950/60"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </header>
  );
}
