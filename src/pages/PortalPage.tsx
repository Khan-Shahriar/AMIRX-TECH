import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Receipt,
  Settings,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/authContextValue';
import {
  platformApi,
  type InquiryRecord,
  type LicenseSummary,
  type OrderSummary,
  type ProjectSummary,
  type SessionRecord,
  type SupportTicketSummary,
} from '../lib/platformApi';

type PortalTab =
  | 'overview'
  | 'inquiries'
  | 'projects'
  | 'licenses'
  | 'orders'
  | 'support'
  | 'settings';

export const PortalPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<PortalTab>('overview');
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [licenses, setLicenses] = useState<LicenseSummary[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [apiError, setApiError] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('General');
  const [ticketMessage, setTicketMessage] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadPortalData = () => {
    Promise.allSettled([
      platformApi.listMyInquiries(),
      platformApi.listMyProjects(),
      platformApi.listMyTickets(),
      platformApi.listMyLicenses(),
      platformApi.listMyOrders(),
      platformApi.listSessions(),
    ]).then(([iRes, pRes, tRes, lRes, oRes, sRes]) => {
      const failures: string[] = [];
      if (iRes.status === 'fulfilled') setInquiries(iRes.value.data);
      else failures.push('inquiries');
      if (pRes.status === 'fulfilled') setProjects(pRes.value.data);
      else failures.push('projects');
      if (tRes.status === 'fulfilled') setTickets(tRes.value.data);
      else failures.push('tickets');
      if (lRes.status === 'fulfilled') setLicenses(lRes.value.data);
      else failures.push('licenses');
      if (oRes.status === 'fulfilled') setOrders(oRes.value.data);
      else failures.push('orders');
      if (sRes.status === 'fulfilled') setSessions(sRes.value.data);
      else failures.push('sessions');
      if (failures.length > 0) {
        setApiError(
          `Unable to load ${failures.join(', ')} from the backend API.`
        );
      } else {
        setApiError('');
      }
    });
  };

  useEffect(() => {
    loadPortalData();
  }, []);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      await platformApi.createTicket({
        subject: ticketSubject,
        category: ticketCategory,
        priority: 'MEDIUM',
        message: ticketMessage,
      });
      setTicketSubject('');
      setTicketMessage('');
      setFeedback('Support ticket created.');
      loadPortalData();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to create ticket.'
      );
    }
  };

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
            { id: 'inquiries', label: 'Inquiries & Quotes', icon: FileText },
            { id: 'projects', label: 'My Projects', icon: FolderKanban },
            { id: 'licenses', label: 'Licenses & Downloads', icon: KeyRound },
            { id: 'orders', label: 'Orders & Invoices', icon: Receipt },
            { id: 'support', label: 'Support Center', icon: LifeBuoy },
            { id: 'settings', label: 'Account & Sessions', icon: Settings },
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
          {apiError && (
            <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {apiError}
            </div>
          )}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-4">
              {[
                { label: 'Inquiries', value: inquiries.length },
                { label: 'Active Projects', value: projects.length },
                { label: 'Licenses', value: licenses.length },
                { label: 'Support Tickets', value: tickets.length },
              ].map((stat) => (
                <div key={stat.label} className="liquid-glass rounded-3xl p-6">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Inquiries &amp; Quotations
              </h2>
              {inquiries.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  No project inquiries submitted under your account yet.
                </p>
              ) : (
                <div className="mt-6 space-y-4">
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-2xl border border-blue-100 bg-white/80 p-5"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-display font-bold text-slate-900">
                          {inq.serviceTitle || inq.divisionSlug || 'Project Inquiry'}
                        </p>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {inq.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{inq.summary}</p>
                      {inq.quotations.map((q) => (
                        <div
                          key={q.id}
                          className="mt-3 flex items-center justify-between rounded-xl bg-blue-50/70 p-3 text-xs"
                        >
                          <span>
                            Quote: ${(q.amountCents / 100).toFixed(2)} {q.currency} ({q.status})
                          </span>
                          {q.status === 'SENT' && (
                            <button
                              type="button"
                              onClick={() =>
                                void platformApi
                                  .acceptQuotation(q.id)
                                  .then(() => loadPortalData())
                              }
                              className="rounded-full bg-blue-600 px-3 py-1 font-semibold text-white"
                            >
                              Accept Quotation
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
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

          {tab === 'orders' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Orders &amp; Invoices
              </h2>
              {orders.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">No orders yet.</p>
              ) : (
                <div className="mt-6 space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white/80 p-4 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          ${(o.totalCents / 100).toFixed(2)} {o.currency}
                        </p>
                        <p className="text-xs text-slate-500">
                          {o.invoice?.invoiceNumber ?? o.id}
                        </p>
                      </div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {o.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-8">
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Open Support Ticket
                </h2>
                <form onSubmit={handleCreateTicket} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Subject"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  >
                    <option value="General">General</option>
                    <option value="Technical">Technical</option>
                    <option value="Billing">Billing</option>
                  </select>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe your issue..."
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-gradient-amrix px-5 py-2 text-sm font-semibold text-white"
                  >
                    Submit Ticket
                  </button>
                  {feedback && (
                    <p className="text-xs font-medium text-blue-700">
                      {feedback}
                    </p>
                  )}
                </form>
              </div>

              <div className="liquid-glass rounded-3xl p-8">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  My Tickets
                </h3>
                {tickets.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">
                    No support tickets opened yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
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
            </div>
          )}

          {tab === 'settings' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Active Sessions
              </h2>
              {sessions.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  No active sessions returned by the API.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white/80 p-4 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {s.userAgent || 'Browser Session'}
                        </p>
                        <p className="text-slate-500">
                          IP: {s.ipAddress || 'unknown'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void platformApi
                            .revokeSession(s.id)
                            .then(() => loadPortalData())
                        }
                        className="rounded-full border border-rose-200 px-3 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Revoke
                      </button>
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
