import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Menu,
  X,
  MessageSquare,
  LayoutDashboard,
  LogOut,
  Settings,
  CheckCheck,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth, getRoleDashboardPath } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatTimeAgo, getAvatarFallback } from '../utils/format';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { notifications, unreadNotifications, markNotificationRead, markAllRead } = useSocket();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setProfileOpen(false);
    navigate('/');
  };

  const navLinks = [
    { label: 'Home', to: '/home' },
    { label: 'Find Workers', to: '/workers' },
    { label: 'Services', to: '/home#services' },
    { label: 'How It Works', to: '/home#how-it-works' },
    { label: 'About Us', to: '/home#about' },
    { label: 'Contact', to: '/home#contact' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/home" className="shrink-0">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {navLinks.map((link) =>
            link.to.includes('#') ? (
              <a
                key={link.label}
                href={link.to}
                className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
              >
                {link.label}
              </a>
            ) : (
              <Link
                key={link.label}
                to={link.to}
                className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
              >
                {link.label}
              </Link>
            )
          )}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="btn-secondary !py-2">
                Login
              </Link>
              <Link to="/register" className="btn-primary !py-2">
                Register
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/messages"
                className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
                title="Messages"
              >
                <MessageSquare className="h-5 w-5" />
              </Link>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="card absolute right-0 mt-2 w-80 overflow-hidden shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                      {unreadNotifications > 0 && (
                        <button
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                              !n.is_read ? 'bg-blue-50/50' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                              <span className="shrink-0 text-[10px] text-slate-400">
                                {formatTimeAgo(n.created_at)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block border-t border-slate-100 bg-slate-50 py-2.5 text-center text-xs font-semibold text-blue-600 hover:bg-slate-100"
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 pr-3 transition hover:border-blue-300"
                >
                  <img
                    src={user?.avatar_url || getAvatarFallback(user?.full_name)}
                    alt={user?.full_name}
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                  <div className="text-left leading-tight">
                    <p className="max-w-[110px] truncate text-xs font-semibold text-slate-800">
                      {user?.full_name}
                    </p>
                    <p className="text-[10px] font-medium capitalize text-blue-600">{user?.role}</p>
                  </div>
                </button>
                {profileOpen && (
                  <div className="card absolute right-0 mt-2 w-52 overflow-hidden py-1 shadow-xl">
                    <Link
                      to={getRoleDashboardPath(user?.role)}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="h-4 w-4 text-blue-600" /> Dashboard
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-4 w-4 text-slate-500" /> Account Settings
                    </Link>
                    <hr className="my-1 border-slate-100" />
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) =>
              link.to.includes('#') ? (
                <a
                  key={link.label}
                  href={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {link.label}
                </Link>
              )
            )}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {!isAuthenticated ? (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Register
                </Link>
              </>
            ) : (
              <>
                <Link
                  to={getRoleDashboardPath(user?.role)}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Go to Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-secondary w-full text-rose-600">
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
