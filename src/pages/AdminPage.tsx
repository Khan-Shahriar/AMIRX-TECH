import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/authContextValue';
import {
  platformApi,
  type AdminOverviewStats,
  type AdminUserRecord,
  type AuditLogRecord,
  type InquiryRecord,
  type ProjectSummary,
  type SupportTicketSummary,
} from '../lib/platformApi';

type AdminTab =
  | 'overview'
  | 'inquiries'
  | 'projects'
  | 'tickets'
  | 'users'
  | 'audit';

export const AdminPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    Promise.allSettled([
      platformApi.getAdminOverview(),
      platformApi.listAllInquiries(),
      platformApi.listAllProjects(),
      platformApi.listAllTickets(),
      platformApi.listAllUsers(),
      platformApi.listAuditLogs(),
    ]).then(([sRes, iRes, pRes, tRes, uRes, aRes]) => {
      const failures: string[] = [];
      if (sRes.status === 'fulfilled') setStats(sRes.value.data);
      else failures.push('overview');
      if (iRes.status === 'fulfilled') setInquiries(iRes.value.data);
      else failures.push('inquiries');
      if (pRes.status === 'fulfilled') setProjects(pRes.value.data);
      else failures.push('projects');
      if (tRes.status === 'fulfilled') setTickets(tRes.value.data);
      else failures.push('tickets');
      if (uRes.status === 'fulfilled') setUsers(uRes.value.data);
      else failures.push('users');
      if (aRes.status === 'fulfilled') setAuditLogs(aRes.value.data);
      else failures.push('audit logs');
      if (failures.length > 0) {
        setApiError(`Unable to load ${failures.join(', ')} from the backend API.`);
      }
    });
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
          Platform Operations
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Signed in as {user?.email} ({user?.roles.join(', ')}).
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Overview'],
              ['inquiries', 'Inquiries'],
              ['projects', 'Projects'],
              ['tickets', 'Support Tickets'],
              ['users', 'Users'],
              ['audit', 'Audit Logs'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                tab === id
                  ? 'bg-gradient-amrix text-white'
                  : 'liquid-glass-subtle text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {apiError && (
            <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {apiError}
            </div>
          )}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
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
          )}

          {tab === 'inquiries' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-3">
              {inquiries.length === 0 ? (
                <p className="text-sm text-slate-600">No inquiries found.</p>
              ) : (
                inquiries.map((inq) => (
                  <div key={inq.id} className="rounded-2xl bg-white/80 p-4 text-sm">
                    <div className="flex justify-between font-semibold">
                      <span>{inq.name} ({inq.email})</span>
                      <span className="text-blue-700">{inq.status}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{inq.summary}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'projects' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-3">
              {projects.length === 0 ? (
                <p className="text-sm text-slate-600">No projects found.</p>
              ) : (
                projects.map((p) => (
                  <div key={p.id} className="flex justify-between rounded-2xl bg-white/80 p-4 text-sm">
                    <span className="font-semibold">{p.title}</span>
                    <span className="text-blue-700">{p.status} · {p.progress}%</span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'tickets' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-3">
              {tickets.length === 0 ? (
                <p className="text-sm text-slate-600">No tickets found.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="flex justify-between rounded-2xl bg-white/80 p-4 text-sm">
                    <span className="font-semibold">{t.subject}</span>
                    <span className="text-blue-700">{t.status}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-3">
              {users.length === 0 ? (
                <p className="text-sm text-slate-600">No users returned.</p>
              ) : (
                users.map((u) => (
                  <div key={u.id} className="flex justify-between rounded-2xl bg-white/80 p-4 text-sm">
                    <span>{u.profile?.fullName ?? u.email} ({u.email})</span>
                    <span className="text-xs font-semibold text-blue-700">
                      {u.roles.map((r) => r.role.slug).join(', ')}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'audit' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-2">
              {auditLogs.length === 0 ? (
                <p className="text-sm text-slate-600">No audit logs found.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="flex justify-between rounded-xl bg-white/80 p-3 text-xs">
                    <span className="font-semibold">{log.action}</span>
                    <span className="text-slate-500">{log.targetType}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
