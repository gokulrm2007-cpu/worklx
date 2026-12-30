import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo dark />
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Hire Trusted Skilled Workers. WORKLX connects households and businesses with
              admin-verified electricians, plumbers, technicians, and everyday pros.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/30">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified Professionals Marketplace
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/workers" className="hover:text-white">Find Workers</Link></li>
              <li><a href="/home#services" className="hover:text-white">Popular Services</a></li>
              <li><a href="/home#how-it-works" className="hover:text-white">How It Works</a></li>
              <li><Link to="/register/worker" className="hover:text-white">Become a Worker</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Account Access</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/login/seeker" className="hover:text-white">Seeker Login</Link></li>
              <li><Link to="/login/worker" className="hover:text-white">Worker Login</Link></li>
              <li><Link to="/login/admin" className="hover:text-white">Admin Portal</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white">Forgot Password</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-blue-400" /> support@worklx.com
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-blue-400" /> +91 80 4123 9900
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" /> Indiranagar, Bengaluru, India
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} WORKLX Marketplace. All rights reserved.</p>
          <p>Built with React, Express, Socket.io & MySQL</p>
        </div>
      </div>
    </footer>
  );
}
