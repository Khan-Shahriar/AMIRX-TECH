import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/authContextValue';
import { platformApi, type AdminOverviewStats } from '../lib/platformApi';

export const AdminPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);

  useEffect(() => {
    let active = true;
    platformApi
      .getAdminOverview()
      .then((res) => {
        if (active) setStats(res.data);
      })
      .catch(() => {
        if (active) setStats(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
      <header className="border-b border-blue-100/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="AMRIX Tech Home">
              <BrandMark />
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Dashboard
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/portal"
              className="text-sm font-medium text-slate-600 hover:text-blue-700"
            >
              Customer Portal
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold text-slate-900">
          Platform Operations Overview
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Signed in as {user?.email} ({user?.roles.join(', ')}).
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Users', value: stats?.users ?? 0 },
            { label: 'Inquiries', value: stats?.inquiries ?? 0 },
            { label: 'Projects', value: stats?.projects ?? 0 },
            { label: 'Orders', value: stats?.orders ?? 0 },
            { label: 'Support Tickets', value: stats?.tickets ?? 0 },
          ].map((card) => (
            <div key={card.label} className="liquid-glass rounded-3xl p-6">
              <p className="text-xs font-semibold uppercase text-slate-500">
                {card.label}
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {card.value}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
