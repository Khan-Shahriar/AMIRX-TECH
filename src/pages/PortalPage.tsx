import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Download,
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
import { authApi } from '../lib/api/authApi';
import { portalApi } from '../lib/api/portalApi';
import type {
  InquiryRecord,
  LicenseSummary,
  NotificationRecord,
  OrderSummary,
  ProjectSummary,
  SessionRecord,
  SignedDownloadUrl,
  SubscriptionSummary,
  SupportTicketSummary,
} from '../lib/api/types';
import { formatCmsPrice } from '../lib/cmsHelpers';

type PortalTab =
  | 'overview'
  | 'inquiries'
  | 'projects'
  | 'licenses'
  | 'orders'
  | 'support'
  | 'notifications'
  | 'settings';

export const PortalPage: React.FC = () => {
  const { user, logout, refresh } = useAuth();
  const [tab, setTab] = useState<PortalTab>('overview');
  const [loadingData, setLoadingData] = useState(true);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [licenses, setLicenses] = useState<LicenseSummary[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionSummary[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [apiError, setApiError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Support state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('General');
  const [ticketPriority, setTicketPriority] = useState('MEDIUM');
  const [ticketMessage, setTicketMessage] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);

  // Action busy guards
  const [busyQuotationId, setBusyQuotationId] = useState<string | null>(null);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [busyReleaseId, setBusyReleaseId] = useState<string | null>(null);
  const [signedDownload, setSignedDownload] = useState<SignedDownloadUrl | null>(
    null
  );
  const [busyNotificationId, setBusyNotificationId] = useState<string | null>(
    null
  );

  // License activation state
  const [activateKey, setActivateKey] = useState('');
  const [deviceHash, setDeviceHash] = useState('');
  const [deviceLabel, setDeviceLabel] = useState('');
  const [activatingLicense, setActivatingLicense] = useState(false);

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const loadPortalData = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    const keys = [
      'inquiries',
      'projects',
      'tickets',
      'licenses',
      'orders',
      'subscriptions',
      'notifications',
      'sessions',
    ] as const;

    void Promise.allSettled([
      portalApi.listMyInquiries({ signal }),
      portalApi.listMyProjects({ signal }),
      portalApi.listMyTickets({ signal }),
      portalApi.listMyLicenses({ signal }),
      portalApi.listMyOrders({ signal }),
      portalApi.listMySubscriptions({ signal }),
      portalApi.listNotifications({ signal }),
      authApi.listSessions({ signal }),
    ]).then((results) => {
      if (signal.aborted) return;
      const failures = keys.filter((_, idx) => results[idx].status === 'rejected');

      const [iRes, pRes, tRes, lRes, oRes, subRes, nRes, sRes] = results;
      if (iRes.status === 'fulfilled') setInquiries(iRes.value);
      if (pRes.status === 'fulfilled') setProjects(pRes.value);
      if (tRes.status === 'fulfilled') setTickets(tRes.value);
      if (lRes.status === 'fulfilled') setLicenses(lRes.value);
      if (oRes.status === 'fulfilled') setOrders(oRes.value);
      if (subRes.status === 'fulfilled') setSubscriptions(subRes.value);
      if (nRes.status === 'fulfilled') setNotifications(nRes.value);
      if (sRes.status === 'fulfilled') setSessions(sRes.value);

      if (failures.length > 0) {
        setApiError(
          `Unable to load ${failures.join(', ')} from the backend API.`
        );
      } else {
        setApiError('');
      }
      setLoadingData(false);
    });
  }, []);

  useEffect(() => {
    loadPortalData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadPortalData]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingTicket) return;
    setCreatingTicket(true);
    setApiError('');
    setFeedback('');
    try {
      await portalApi.createTicket({
        subject: ticketSubject,
        category: ticketCategory,
        priority: ticketPriority,
        message: ticketMessage,
      });
      setTicketSubject('');
      setTicketMessage('');
      setFeedback('Support ticket created.');
      loadPortalData();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to create ticket.'
      );
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleReplyTicket = async (ticketId: string) => {
    const body = (replyDrafts[ticketId] ?? '').trim();
    if (!body || busyTicketId === ticketId) return;
    setBusyTicketId(ticketId);
    setApiError('');
    setFeedback('');
    try {
      await portalApi.addTicketMessage(ticketId, body);
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      setFeedback('Reply posted.');
      loadPortalData();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to send reply.'
      );
    } finally {
      setBusyTicketId(null);
    }
  };

  const handleAcceptQuotation = async (quotationId: string) => {
    if (busyQuotationId === quotationId) return;
    setBusyQuotationId(quotationId);
    setApiError('');
    setFeedback('');
    try {
      await portalApi.acceptQuotation(quotationId);
      setFeedback('Quotation accepted.');
      loadPortalData();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to accept quotation.'
      );
    } finally {
      setBusyQuotationId(null);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    if (busySessionId === sessionId) return;
    setBusySessionId(sessionId);
    setApiError('');
    setFeedback('');
    try {
      await authApi.revokeSession(sessionId);
      setFeedback('Session revoked.');
      loadPortalData();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to revoke session.'
      );
    } finally {
      setBusySessionId(null);
    }
  };

  const handleActivateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activatingLicense) return;
    setActivatingLicense(true);
    setApiError('');
    setFeedback('');
    try {
      await portalApi.activateLicense({
        licenseKey: activateKey.trim(),
        deviceHash: deviceHash.trim(),
        deviceLabel: deviceLabel.trim(),
      });
      setActivateKey('');
      setDeviceHash('');
      setDeviceLabel('');
      setFeedback('Device activated on license.');
      loadPortalData();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to activate device.'
      );
    } finally {
      setActivatingLicense(false);
    }
  };

  const handleGetSignedDownload = async (releaseId: string) => {
    if (busyReleaseId === releaseId) return;
    setBusyReleaseId(releaseId);
    setApiError('');
    setFeedback('');
    try {
      const tokenInfo = await portalApi.getSignedDownloadUrl(releaseId);
      setSignedDownload(tokenInfo);
      setFeedback(
        `Signed download token issued for v${tokenInfo.version} (valid ~5 minutes).`
      );
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to authorize download.'
      );
    } finally {
      setBusyReleaseId(null);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (busyNotificationId === id) return;
    setBusyNotificationId(id);
    setApiError('');
    try {
      await portalApi.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, readAt: new Date().toISOString() } : n
        )
      );
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to mark notification read.'
      );
    } finally {
      setBusyNotificationId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setApiError('');
    setFeedback('');
    try {
      await authApi.updateProfile({
        fullName: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        company: company.trim() || undefined,
        country: country.trim() || undefined,
      });
      await refresh();
      setFeedback('Profile updated.');
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.readAt).length;
  const isStaffOrAdmin = user?.roles.some((r) =>
    [
      'support-staff',
      'project-manager',
      'content-manager',
      'administrator',
      'super-administrator',
    ].includes(r)
  );

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
      <header className="border-b border-blue-100/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="AMRIX Tech Home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3">
            {isStaffOrAdmin && (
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
          {(
            [
              { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'inquiries', label: 'Inquiries & Quotes', icon: FileText },
              { id: 'projects', label: 'My Projects', icon: FolderKanban },
              { id: 'licenses', label: 'Licenses & Downloads', icon: KeyRound },
              { id: 'orders', label: 'Orders & Invoices', icon: Receipt },
              { id: 'support', label: 'Support Center', icon: LifeBuoy },
              {
                id: 'notifications',
                label:
                  unreadCount > 0
                    ? `Notifications (${unreadCount})`
                    : 'Notifications',
                icon: Bell,
              },
              { id: 'settings', label: 'Account & Sessions', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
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
          {feedback && (
            <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              {feedback}
            </div>
          )}

          {loadingData && (
            <div className="mb-6 rounded-2xl border border-blue-100 bg-white/80 px-4 py-3 text-xs text-slate-500">
              Loading your portal data…
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Account Overview
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {user?.fullName}
                </h1>
                <p className="text-sm text-slate-600">{user?.email}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: 'Inquiries', value: inquiries.length, target: 'inquiries' as PortalTab },
                  { label: 'Projects', value: projects.length, target: 'projects' as PortalTab },
                  { label: 'Orders', value: orders.length, target: 'orders' as PortalTab },
                  { label: 'Subscriptions', value: subscriptions.length, target: 'orders' as PortalTab },
                  { label: 'Licenses', value: licenses.length, target: 'licenses' as PortalTab },
                  { label: 'Unread Alerts', value: unreadCount, target: 'notifications' as PortalTab },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setTab(stat.target)}
                    className="liquid-glass rounded-3xl p-5 text-left transition-transform hover:-translate-y-0.5"
                  >
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      {stat.label}
                    </p>
                    <p className="mt-2 font-display text-2xl font-bold text-slate-900">
                      {stat.value}
                    </p>
                  </button>
                ))}
              </div>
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
                      <div className="flex items-center justify-between gap-2">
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
                          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50/70 p-3 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-900">
                              Quote: {formatCmsPrice(q.amountCents, q.currency)} ({q.status})
                            </span>
                            {q.scopeNotes && (
                              <p className="mt-1 text-slate-600">{q.scopeNotes}</p>
                            )}
                          </div>
                          {q.status === 'SENT' && (
                            <button
                              type="button"
                              disabled={busyQuotationId === q.id}
                              onClick={() => void handleAcceptQuotation(q.id)}
                              className="rounded-full bg-blue-600 px-3 py-1 font-semibold text-white disabled:opacity-50"
                            >
                              {busyQuotationId === q.id
                                ? 'Accepting…'
                                : 'Accept Quotation'}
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
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {p.title}
                        </h3>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {p.status} · {p.progress}%
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{p.summary}</p>
                      {p.milestones && p.milestones.length > 0 && (
                        <div className="mt-4 border-t border-slate-200/70 pt-3">
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Milestones
                          </p>
                          <ul className="mt-2 space-y-1 text-xs text-slate-700">
                            {p.milestones.map((m) => (
                              <li key={m.id} className="flex justify-between">
                                <span>{m.title}</span>
                                <span className="font-semibold text-blue-700">
                                  {m.status}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {p.updates && p.updates.length > 0 && (
                        <div className="mt-4 border-t border-slate-200/70 pt-3">
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Recent Updates
                          </p>
                          <ul className="mt-2 space-y-2 text-xs text-slate-700">
                            {p.updates.map((u) => (
                              <li key={u.id}>
                                <span className="font-semibold">{u.title}:</span>{' '}
                                {u.message}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'licenses' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-8">
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Licenses &amp; Downloads
                </h2>

                {signedDownload && (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                    <p className="font-semibold">
                      Authorized Release v{signedDownload.version} (
                      {signedDownload.platform ?? 'package'})
                    </p>
                    <p className="mt-1 break-all font-mono">
                      Token: {signedDownload.signedToken}
                    </p>
                  </div>
                )}

                {licenses.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">
                    No software licenses on your account yet.
                  </p>
                ) : (
                  <div className="mt-6 space-y-4">
                    {licenses.map((l) => (
                      <div
                        key={l.id}
                        className="rounded-2xl border border-blue-100 bg-white/80 p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-display font-bold text-slate-900">
                              {l.product.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              Key: {l.licenseKey} · Activations:{' '}
                              {l.activations?.length ?? 0}/{l.maxActivations}
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            {l.status}
                          </span>
                        </div>
                        {l.product.releases && l.product.releases.length > 0 && (
                          <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-3">
                            {l.product.releases.map((rel) => (
                              <div
                                key={rel.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-medium text-slate-700">
                                  v{rel.version} ({rel.platform})
                                </span>
                                <button
                                  type="button"
                                  disabled={busyReleaseId === rel.id}
                                  onClick={() =>
                                    void handleGetSignedDownload(rel.id)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 font-semibold text-white disabled:opacity-50"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  {busyReleaseId === rel.id
                                    ? 'Authorizing…'
                                    : 'Get Download Token'}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="liquid-glass rounded-3xl p-8">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Activate a Device
                </h3>
                <form
                  onSubmit={handleActivateLicense}
                  className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="License key"
                    value={activateKey}
                    onChange={(e) => setActivateKey(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Device identifier"
                    value={deviceHash}
                    onChange={(e) => setDeviceHash(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Device label (e.g. Work Laptop)"
                    value={deviceLabel}
                    onChange={(e) => setDeviceLabel(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={activatingLicense}
                    className="sm:col-span-3 rounded-full bg-gradient-amrix px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {activatingLicense ? 'Activating…' : 'Activate Device'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Orders &amp; Invoices
                  </h2>
                  <Link
                    to="/products"
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Browse Software Catalog →
                  </Link>
                </div>
                {orders.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">No orders yet.</p>
                ) : (
                  <div className="mt-6 space-y-3">
                    {orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white/80 p-4 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {formatCmsPrice(o.totalCents, o.currency)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {o.invoice
                              ? `Invoice ${o.invoice.invoiceNumber}`
                              : `Order ${o.id}`}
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

              <div className="liquid-glass rounded-3xl p-8">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Subscriptions
                </h3>
                {subscriptions.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">
                    No active subscriptions yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {subscriptions.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white/80 p-4 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {sub.plan?.product?.name ?? 'Subscription'} ·{' '}
                            {sub.plan?.name ?? ''}
                          </p>
                          {sub.plan && (
                            <p className="text-xs text-slate-500">
                              {formatCmsPrice(
                                sub.plan.priceCents,
                                sub.plan.currency,
                                sub.plan.interval
                              )}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {sub.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
                    minLength={3}
                    placeholder="Subject"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                    >
                      <option value="General">General</option>
                      <option value="Technical">Technical</option>
                      <option value="Billing">Billing</option>
                    </select>
                    <select
                      value={ticketPriority}
                      onChange={(e) => setTicketPriority(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                    >
                      <option value="LOW">Low Priority</option>
                      <option value="MEDIUM">Medium Priority</option>
                      <option value="HIGH">High Priority</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    placeholder="Describe your issue..."
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={creatingTicket}
                    className="rounded-full bg-gradient-amrix px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {creatingTicket ? 'Submitting…' : 'Submit Ticket'}
                  </button>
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
                  <div className="mt-4 space-y-4">
                    {tickets.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-2xl border border-blue-100 bg-white/80 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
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
                        {t.messages && t.messages.length > 0 && (
                          <ul className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3 text-xs text-slate-700">
                            {t.messages.map((m) => (
                              <li key={m.id} className="rounded-lg bg-slate-50 px-3 py-2">
                                {m.body}
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            placeholder="Write a reply…"
                            value={replyDrafts[t.id] ?? ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [t.id]: e.target.value,
                              }))
                            }
                            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={
                              busyTicketId === t.id ||
                              !(replyDrafts[t.id] ?? '').trim()
                            }
                            onClick={() => void handleReplyTicket(t.id)}
                            className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            {busyTicketId === t.id ? 'Sending…' : 'Reply'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="liquid-glass rounded-3xl p-8">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Notifications
              </h2>
              {notifications.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  No notifications yet.
                </p>
              ) : (
                <div className="mt-6 space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white/80 p-4"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-slate-900">
                          {n.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                      </div>
                      {n.readAt ? (
                        <span className="text-xs font-medium text-slate-400">
                          Read
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyNotificationId === n.id}
                          onClick={() => void handleMarkNotificationRead(n.id)}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 disabled:opacity-50"
                        >
                          {busyNotificationId === n.id
                            ? 'Updating…'
                            : 'Mark as read'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-8">
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Profile Settings
                </h2>
                <form
                  onSubmit={handleSaveProfile}
                  className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    placeholder="Full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="sm:col-span-2 rounded-full bg-gradient-amrix px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {savingProfile ? 'Saving…' : 'Save Profile'}
                  </button>
                </form>
              </div>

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
                          disabled={busySessionId === s.id}
                          onClick={() => void handleRevokeSession(s.id)}
                          className="rounded-full border border-rose-200 px-3 py-1 font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          {busySessionId === s.id ? 'Revoking…' : 'Revoke'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
