import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  CalendarCheck,
  MessageSquare,
  Bell,
  CreditCard,
  Settings,
  UserCheck,
  Users,
  Wallet,
  Star,
  FolderKanban,
  Sliders,
  Menu,
  X,
  LogOut,
  Briefcase,
  AlertTriangle,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getAvatarFallback } from '../utils/format';

const NAV_BY_ROLE = {
  seeker: [
    { label: 'Dashboard', to: '/seeker/dashboard', icon: LayoutDashboard },
    { label: 'Find Workers', to: '/workers', icon: Search },
    { label: 'My Bookings', to: '/seeker/bookings', icon: CalendarCheck },
    { label: 'Payments', to: '/payments', icon: CreditCard },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Profile Settings', to: '/settings', icon: Settings },
  ],
  worker: [
    { label: 'Dashboard', to: '/worker/dashboard', icon: LayoutDashboard },
    { label: 'Bookings', to: '/worker/bookings', icon: CalendarCheck },
    { label: 'My Profile & Services', to: '/worker/profile', icon: Briefcase },
    { label: 'Earnings', to: '/worker/earnings', icon: Wallet },
    { label: 'Reviews', to: '/worker/reviews', icon: Star },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Account Settings', to: '/settings', icon: Settings },
  ],
  admin: [
    { label: 'Analytics', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Workers', to: '/admin/workers', icon: UserCheck },
    { label: 'Bookings & Disputes', to: '/admin/bookings', icon: CalendarCheck },
    { label: 'Payments', to: '/admin/payments', icon: CreditCard },
    { label: 'Categories', to: '/admin/categories', icon: FolderKanban },
    { label: 'Reviews', to: '/admin/reviews', icon: Star },
    { label: 'Settings', to: '/admin/settings', icon: Sliders },
    { label: 'Notifications', to: '/notifications', icon: Bell },
  ],
};

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const { unreadNotifications } = useSocket();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.seeker;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo size="sm" />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Pill */}
      <div className="px-4 pt-4">
        <div className="rounded-xl bg-gradient-to-r from-blue-50 to-violet-50 px-3 py-2 text-xs font-semibold capitalize text-blue-700 ring-1 ring-blue-100">
          {user?.role} Workspace
        </div>
      </div>

      <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {navItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {label}
                </span>
                {to === '/notifications' && unreadNotifications > 0 && (
                  <span
                    className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                      isActive ? 'bg-white text-blue-700' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {unreadNotifications}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom User Card */}
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
          <img
            src={user?.avatar_url || getAvatarFallback(user?.full_name)}
            alt={user?.full_name}
            className="h-9 w-9 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-bold text-slate-900">{user?.full_name}</p>
            <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-64 bg-white shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h1>
              {subtitle && <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {actions}
            <Link
              to="/notifications"
              className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Email verification notice */}
        {user && !user.is_email_verified && (
          <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 sm:mx-6 lg:mx-8">
            <span className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Please verify your email address ({user.email}) to unlock full account security.
            </span>
            <Link to={`/verify-email?email=${encodeURIComponent(user.email)}`} className="font-bold underline">
              Verify Now
            </Link>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
