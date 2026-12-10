import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/authContextValue';
import {
  platformApi,
  type LicenseSummary,
  type ProjectSummary,
  type SupportTicketSummary,
} from '../lib/platformApi';

type PortalTab = 'overview' | 'projects' | 'licenses' | 'support';

export const PortalPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<PortalTab>('overview');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [licenses, setLicenses] = useState<LicenseSummary[]>([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      platformApi.listMyProjects(),
      platformApi.listMyTickets(),
      platformApi.listMyLicenses(),
    ]).then(([pRes, tRes, lRes]) => {
      if (!active) return;
      if (pRes.status === 'fulfilled') setProjects(pRes.value.data);
      if (tRes.status === 'fulfilled') setTickets(tRes.value.data);
      if (lRes.status === 'fulfilled') setLicenses(lRes.value.data);
    });
    return () => {
      active = false;
    };
  }, []);

  const isAdmin =
    user?.roles.includes('administrator') ||
    user?.roles.includes('super-administrator');

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
      <header className="border-b border-blue-100/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="AMRIX Tech Home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-700"
              >
                Admin Dashboard
              </Link>
            )}
            <span className="hidden sm:inline text-sm font-medium text-slate-600">
              {user?.fullName}
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="lg:col-span-3 space-y-2">
          {[
            { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'projects', label: 'My Projects', icon: FolderKanban },
            { id: 'licenses', label: 'Licenses & Downloads', icon: KeyRound },
            { id: 'support', label: 'Support Center', icon: LifeBuoy },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as PortalTab)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gradient-amrix text-white shadow-md shadow-blue-600/20'
                    : 'liquid-glass-subtle text-slate-700 hover:text-blue-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="liquid-glass rounded-3xl p-6">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Active Projects
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                  {projects.length}
                </p>
              </div>
              <div className="liquid-glass rounded-3xl p-6">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Software Licenses
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                  {licenses.length}
                </p>
              </div>
              <div className="liquid-glass rounded-3xl p-6">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Support Tickets
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                  {tickets.length}
                </p>
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                My Projects
              </h2>
              {projects.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  No active projects yet.
                </p>
              ) : (
                <div className="mt-6 space-y-4">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-blue-100 bg-white/80 p-5"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {p.title}
                        </h3>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {p.status} · {p.progress}%
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{p.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'licenses' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Licenses &amp; Downloads
              </h2>
              {licenses.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  No software licenses on your account yet.
                </p>
              ) : (
                <div className="mt-6 space-y-3">
                  {licenses.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white/80 p-4"
                    >
                      <div>
                        <p className="font-display font-bold text-slate-900">
                          {l.product.name}
                        </p>
                        <p className="text-xs text-slate-500">{l.licenseKey}</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        {l.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'support' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Support Center
              </h2>
              {tickets.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  No support tickets opened yet.
                </p>
              ) : (
                <div className="mt-6 space-y-3">
                  {tickets.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white/80 p-4"
                    >
                      <div>
                        <p className="font-display font-bold text-slate-900">
                          {t.subject}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.category} · {t.priority}
                        </p>
                      </div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
