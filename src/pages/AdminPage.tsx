import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/authContextValue';
import {
  getAuthorizedAdminTabs,
  hasAdminTabAccess,
  type AdminTab,
} from '../lib/adminRbac';
import { adminApi } from '../lib/api/adminApi';
import { cmsApi } from '../lib/api/cmsApi';
import type {
  AdminOverviewStats,
  AdminUserRecord,
  AuditLogRecord,
  CmsArticle,
  CmsDivision,
  CmsProduct,
  InquiryRecord,
  OrderSummary,
  ProjectSummary,
  SupportTicketSummary,
} from '../lib/api/types';
import { formatCmsPrice } from '../lib/cmsHelpers';

export const AdminPage: React.FC = () => {
  const { user, logout } = useAuth();
  const authorizedTabs = useMemo(
    () => getAuthorizedAdminTabs(user?.roles),
    [user?.roles]
  );
  const [selectedTab, setSelectedTab] = useState<AdminTab>('overview');
  const activeTab: AdminTab | null = useMemo(() => {
    if (authorizedTabs.length === 0) return null;
    if (authorizedTabs.some((item) => item.id === selectedTab)) {
      return selectedTab;
    }
    return authorizedTabs[0].id;
  }, [authorizedTabs, selectedTab]);

  const isAdminOrSuper = Boolean(
    user?.roles.includes('administrator') ||
      user?.roles.includes('super-administrator')
  );
  const isSuperAdmin = Boolean(user?.roles.includes('super-administrator'));

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [products, setProducts] = useState<CmsProduct[]>([]);
  const [divisions, setDivisions] = useState<CmsDivision[]>([]);
  const [apiError, setApiError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Search & filter state
  const [userSearch, setUserSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  // Action states
  const [busyId, setBusyId] = useState<string | null>(null);
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<string, { dollars: string; scopeNotes: string }>
  >({});
  const [projectUpdateDrafts, setProjectUpdateDrafts] = useState<
    Record<string, { title: string; message: string }>
  >({});
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState<
    Record<string, string>
  >({});
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});

  // Release form state
  const [relProductId, setRelProductId] = useState('');
  const [relVersion, setRelVersion] = useState('');
  const [relPlatform, setRelPlatform] = useState('windows');
  const [relNotes, setRelNotes] = useState('');
  const [relStorageKey, setRelStorageKey] = useState('');

  // CMS Article form state
  const [artSlug, setArtSlug] = useState('');
  const [artCategory, setArtCategory] = useState('Announcements');
  const [artTitle, setArtTitle] = useState('');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artBody, setArtBody] = useState('');
  const [publishArticleId, setPublishArticleId] = useState('');

  // CMS Product form state
  const [prodDivisionId, setProdDivisionId] = useState('');
  const [prodSlug, setProdSlug] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodSubtitle, setProdSubtitle] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodPriceDollars, setProdPriceDollars] = useState('0');

  const abortRef = useRef<AbortController | null>(null);

  const loadAdminData = useCallback(() => {
    const roles = user?.roles;
    if (!roles || roles.length === 0) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    const tasks: { key: string; promise: Promise<unknown> }[] = [];

    if (hasAdminTabAccess(roles, 'overview')) {
      tasks.push({
        key: 'overview',
        promise: adminApi.getOverview({ signal }).then((d) => {
          if (!signal.aborted) setStats(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'inquiries')) {
      tasks.push({
        key: 'inquiries',
        promise: adminApi.listAllInquiries({ signal }).then((d) => {
          if (!signal.aborted) setInquiries(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'projects')) {
      tasks.push({
        key: 'projects',
        promise: adminApi.listAllProjects({ signal }).then((d) => {
          if (!signal.aborted) setProjects(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'tickets')) {
      tasks.push({
        key: 'tickets',
        promise: adminApi.listAllTickets({ signal }).then((d) => {
          if (!signal.aborted) setTickets(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'commerce')) {
      tasks.push({
        key: 'orders',
        promise: adminApi.listAllOrders({ signal }).then((d) => {
          if (!signal.aborted) setOrders(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'cms')) {
      tasks.push({
        key: 'articles',
        promise: cmsApi.listArticles({ signal }).then((d) => {
          if (!signal.aborted) setArticles(d);
        }),
      });
      tasks.push({
        key: 'products',
        promise: cmsApi.listProducts({ signal }).then((d) => {
          if (!signal.aborted) setProducts(d);
        }),
      });
      tasks.push({
        key: 'divisions',
        promise: cmsApi.listDivisions({ signal }).then((d) => {
          if (!signal.aborted) setDivisions(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'users')) {
      tasks.push({
        key: 'users',
        promise: adminApi.listAllUsers({ signal }).then((d) => {
          if (!signal.aborted) setUsers(d);
        }),
      });
    }
    if (hasAdminTabAccess(roles, 'audit')) {
      tasks.push({
        key: 'audit logs',
        promise: adminApi.listAuditLogs({ signal }).then((d) => {
          if (!signal.aborted) setAuditLogs(d);
        }),
      });
    }

    if (tasks.length === 0) return;

    void Promise.allSettled(tasks.map((t) => t.promise)).then((results) => {
      if (signal.aborted) return;
      const failures = tasks
        .filter((_, idx) => results[idx]?.status === 'rejected')
        .map((t) => t.key);
      if (failures.length > 0) {
        setApiError(
          `Unable to load ${failures.join(', ')} from the backend API.`
        );
      } else {
        setApiError('');
      }
    });
  }, [user?.roles]);

  useEffect(() => {
    loadAdminData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadAdminData]);

  const runAction = async (
    id: string,
    fn: () => Promise<unknown>,
    successMessage: string
  ) => {
    if (busyId === id) return;
    setBusyId(id);
    setApiError('');
    setFeedback('');
    try {
      await fn();
      setFeedback(successMessage);
      loadAdminData();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      (u.profile?.fullName ?? '').toLowerCase().includes(q)
    );
  });

  const filteredAuditLogs = auditLogs.filter((log) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      log.action.toLowerCase().includes(q) ||
      log.targetType.toLowerCase().includes(q)
    );
  });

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

        {authorizedTabs.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {authorizedTabs.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedTab(id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  activeTab === id
                    ? 'bg-gradient-amrix text-white'
                    : 'liquid-glass-subtle text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-8">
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

          {authorizedTabs.length === 0 && (
            <div className="liquid-glass rounded-3xl p-8 text-sm text-slate-600">
              Your current role ({user?.roles.join(', ') || 'none'}) does not
              have access to operations tabs on this view.
            </div>
          )}

          {activeTab === 'overview' && (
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

          {activeTab === 'inquiries' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-4">
              {inquiries.length === 0 ? (
                <p className="text-sm text-slate-600">No inquiries found.</p>
              ) : (
                inquiries.map((inq) => {
                  const draft = quoteDrafts[inq.id] ?? {
                    dollars: '',
                    scopeNotes: '',
                  };
                  return (
                    <div
                      key={inq.id}
                      className="rounded-2xl bg-white/80 p-5 text-sm"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {inq.name} ({inq.email})
                        </span>
                        <span className="text-blue-700">{inq.status}</span>
                      </div>
                      <p className="mt-1 text-slate-600">{inq.summary}</p>
                      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          placeholder="Quote (USD)"
                          value={draft.dollars}
                          onChange={(e) =>
                            setQuoteDrafts((prev) => ({
                              ...prev,
                              [inq.id]: { ...draft, dollars: e.target.value },
                            }))
                          }
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Scope notes"
                          value={draft.scopeNotes}
                          onChange={(e) =>
                            setQuoteDrafts((prev) => ({
                              ...prev,
                              [inq.id]: { ...draft, scopeNotes: e.target.value },
                            }))
                          }
                          className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={
                            busyId === `quote-${inq.id}` ||
                            !draft.dollars ||
                            !draft.scopeNotes.trim()
                          }
                          onClick={() =>
                            void runAction(
                              `quote-${inq.id}`,
                              async () => {
                                const cents = Math.round(
                                  Number(draft.dollars) * 100
                                );
                                await adminApi.createQuotation(
                                  inq.id,
                                  cents,
                                  draft.scopeNotes.trim()
                                );
                                setQuoteDrafts((prev) => ({
                                  ...prev,
                                  [inq.id]: { dollars: '', scopeNotes: '' },
                                }));
                              },
                              'Quotation created and sent.'
                            )
                          }
                          className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Send Quote
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-4">
              {projects.length === 0 ? (
                <p className="text-sm text-slate-600">No projects found.</p>
              ) : (
                projects.map((p) => {
                  const updateDraft = projectUpdateDrafts[p.id] ?? {
                    title: '',
                    message: '',
                  };
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-white/80 p-5 text-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{p.title}</span>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Status for ${p.title}`}
                            value={p.status}
                            disabled={busyId === `proj-status-${p.id}`}
                            onChange={(e) =>
                              void runAction(
                                `proj-status-${p.id}`,
                                () =>
                                  adminApi.updateProject(p.id, {
                                    status: e.target.value,
                                  }),
                                'Project status updated.'
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                          >
                            {[
                              'DISCOVERY',
                              'PLANNING',
                              'IN_PROGRESS',
                              'TESTING',
                              'LAUNCHED',
                              'ON_HOLD',
                            ].map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <span className="text-xs font-semibold text-blue-700">
                            {p.progress}%
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          placeholder="Update title"
                          value={updateDraft.title}
                          onChange={(e) =>
                            setProjectUpdateDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...updateDraft, title: e.target.value },
                            }))
                          }
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Progress note"
                          value={updateDraft.message}
                          onChange={(e) =>
                            setProjectUpdateDrafts((prev) => ({
                              ...prev,
                              [p.id]: {
                                ...updateDraft,
                                message: e.target.value,
                              },
                            }))
                          }
                          className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={
                            busyId === `proj-upd-${p.id}` ||
                            !updateDraft.title.trim() ||
                            !updateDraft.message.trim()
                          }
                          onClick={() =>
                            void runAction(
                              `proj-upd-${p.id}`,
                              async () => {
                                await adminApi.addProjectUpdate(p.id, {
                                  title: updateDraft.title.trim(),
                                  message: updateDraft.message.trim(),
                                });
                                setProjectUpdateDrafts((prev) => ({
                                  ...prev,
                                  [p.id]: { title: '', message: '' },
                                }));
                              },
                              'Project update posted.'
                            )
                          }
                          className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Post Update
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'tickets' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-4">
              {tickets.length === 0 ? (
                <p className="text-sm text-slate-600">No tickets found.</p>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-white/80 p-5 text-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        {t.subject} ({t.category})
                      </span>
                      <select
                        aria-label={`Status for ${t.subject}`}
                        value={t.status}
                        disabled={busyId === `tkt-st-${t.id}`}
                        onChange={(e) =>
                          void runAction(
                            `tkt-st-${t.id}`,
                            () =>
                              adminApi.updateTicketStatus(t.id, e.target.value),
                            'Ticket status updated.'
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                      >
                        {[
                          'OPEN',
                          'IN_PROGRESS',
                          'WAITING_CUSTOMER',
                          'RESOLVED',
                          'CLOSED',
                        ].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Staff reply…"
                        value={ticketReplyDrafts[t.id] ?? ''}
                        onChange={(e) =>
                          setTicketReplyDrafts((prev) => ({
                            ...prev,
                            [t.id]: e.target.value,
                          }))
                        }
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={
                          busyId === `tkt-rep-${t.id}` ||
                          !(ticketReplyDrafts[t.id] ?? '').trim()
                        }
                        onClick={() =>
                          void runAction(
                            `tkt-rep-${t.id}`,
                            async () => {
                              await adminApi.replyTicket(
                                t.id,
                                (ticketReplyDrafts[t.id] ?? '').trim()
                              );
                              setTicketReplyDrafts((prev) => ({
                                ...prev,
                                [t.id]: '',
                              }));
                            },
                            'Reply sent.'
                          )
                        }
                        className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'commerce' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-8 space-y-3">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  All Orders
                </h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-600">No orders found.</p>
                ) : (
                  orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded-2xl bg-white/80 p-4 text-sm"
                    >
                      <span>
                        {o.invoice?.invoiceNumber ?? o.id} ·{' '}
                        {formatCmsPrice(o.totalCents, o.currency)}
                      </span>
                      <span className="font-semibold text-blue-700">
                        {o.status}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="liquid-glass rounded-3xl p-8">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Publish Software Release Metadata
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runAction(
                      'create-release',
                      async () => {
                        await adminApi.createRelease({
                          productId: relProductId.trim(),
                          version: relVersion.trim(),
                          platform: relPlatform.trim(),
                          releaseNotes: relNotes.trim(),
                          storageKey: relStorageKey.trim(),
                        });
                        setRelVersion('');
                        setRelNotes('');
                        setRelStorageKey('');
                      },
                      'Software release created.'
                    );
                  }}
                  className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Product ID"
                    value={relProductId}
                    onChange={(e) => setRelProductId(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Version (e.g. 1.0.0)"
                    value={relVersion}
                    onChange={(e) => setRelVersion(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Platform (e.g. windows, macos)"
                    value={relPlatform}
                    onChange={(e) => setRelPlatform(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Private storage key"
                    value={relStorageKey}
                    onChange={(e) => setRelStorageKey(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Release notes"
                    value={relNotes}
                    onChange={(e) => setRelNotes(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={busyId === 'create-release'}
                    className="sm:col-span-2 rounded-full bg-gradient-amrix py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Create Release
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'cms' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-3xl p-8">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Create Article ({articles.length} published)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runAction(
                      'create-article',
                      async () => {
                        await cmsApi.createArticle({
                          slug: artSlug.trim(),
                          category: artCategory.trim(),
                          title: artTitle.trim(),
                          excerpt: artExcerpt.trim(),
                          body: artBody.trim(),
                        });
                        setArtSlug('');
                        setArtTitle('');
                        setArtExcerpt('');
                        setArtBody('');
                      },
                      'Article draft created.'
                    );
                  }}
                  className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Slug (e.g. product-launch)"
                    value={artSlug}
                    onChange={(e) => setArtSlug(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Category"
                    value={artCategory}
                    onChange={(e) => setArtCategory(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Title"
                    value={artTitle}
                    onChange={(e) => setArtTitle(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Excerpt"
                    value={artExcerpt}
                    onChange={(e) => setArtExcerpt(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Article body"
                    value={artBody}
                    onChange={(e) => setArtBody(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={busyId === 'create-article'}
                    className="sm:col-span-2 rounded-full bg-gradient-amrix py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Create Article Draft
                  </button>
                </form>

                <div className="mt-6 flex gap-2 border-t border-slate-200/70 pt-4">
                  <input
                    type="text"
                    placeholder="Draft Article ID to publish"
                    value={publishArticleId}
                    onChange={(e) => setPublishArticleId(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={
                      busyId === 'publish-article' || !publishArticleId.trim()
                    }
                    onClick={() =>
                      void runAction(
                        'publish-article',
                        async () => {
                          await cmsApi.publishArticle(publishArticleId.trim());
                          setPublishArticleId('');
                        },
                        'Article published.'
                      )
                    }
                    className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Publish Article
                  </button>
                </div>
              </div>

              {isAdminOrSuper && (
                <div className="liquid-glass rounded-3xl p-8">
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Create Draft Product ({products.length} published)
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runAction(
                        'create-product',
                        async () => {
                          await cmsApi.createProduct({
                            divisionId: prodDivisionId,
                            slug: prodSlug.trim(),
                            name: prodName.trim(),
                            subtitle: prodSubtitle.trim(),
                            description: prodDescription.trim(),
                            priceCents: Math.round(
                              Number(prodPriceDollars) * 100
                            ),
                          });
                          setProdSlug('');
                          setProdName('');
                          setProdSubtitle('');
                          setProdDescription('');
                        },
                        'Draft product created.'
                      );
                    }}
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <select
                      required
                      value={prodDivisionId}
                      onChange={(e) => setProdDivisionId(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select Division…</option>
                      {divisions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Product slug"
                      value={prodSlug}
                      onChange={(e) => setProdSlug(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Product name"
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      placeholder="Price (USD)"
                      value={prodPriceDollars}
                      onChange={(e) => setProdPriceDollars(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Subtitle"
                      value={prodSubtitle}
                      onChange={(e) => setProdSubtitle(e.target.value)}
                      className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={2}
                      required
                      placeholder="Description"
                      value={prodDescription}
                      onChange={(e) => setProdDescription(e.target.value)}
                      className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={busyId === 'create-product'}
                      className="sm:col-span-2 rounded-full bg-gradient-amrix py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Create Draft Product
                    </button>
                  </form>
                </div>
              )}

              <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900">
                Divisions, Services, and FAQs admin CRUD endpoints are not yet
                implemented in the backend CMS controller.
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-4">
              <input
                type="search"
                placeholder="Search users by name or email…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
              />
              {filteredUsers.length === 0 ? (
                <p className="text-sm text-slate-600">No users returned.</p>
              ) : (
                filteredUsers.map((u) => {
                  const nextStatus =
                    u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
                  return (
                    <div
                      key={u.id}
                      className="rounded-2xl bg-white/80 p-4 text-sm space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          {u.profile?.fullName ?? u.email} ({u.email}) ·{' '}
                          <span className="font-semibold text-blue-700">
                            {u.status}
                          </span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600">
                            {u.roles.map((r) => r.role.slug).join(', ')}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === `usr-st-${u.id}`}
                            onClick={() => {
                              if (
                                nextStatus === 'SUSPENDED' &&
                                !window.confirm(`Suspend user ${u.email}?`)
                              ) {
                                return;
                              }
                              void runAction(
                                `usr-st-${u.id}`,
                                () =>
                                  adminApi.updateUserStatus(u.id, nextStatus),
                                `User status set to ${nextStatus}.`
                              );
                            }}
                            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold hover:bg-slate-50"
                          >
                            {nextStatus === 'SUSPENDED'
                              ? 'Suspend'
                              : 'Activate'}
                          </button>
                        </div>
                      </div>
                      {isSuperAdmin && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Role slugs (comma-separated, e.g. customer,support-staff)"
                            value={
                              roleDrafts[u.id] ??
                              u.roles.map((r) => r.role.slug).join(', ')
                            }
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [u.id]: e.target.value,
                              }))
                            }
                            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyId === `usr-role-${u.id}`}
                            onClick={() => {
                              const slugs = (
                                roleDrafts[u.id] ??
                                u.roles.map((r) => r.role.slug).join(',')
                              )
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean);
                              if (
                                slugs.length === 0 ||
                                !window.confirm(
                                  `Assign roles [${slugs.join(', ')}] to ${u.email}?`
                                )
                              ) {
                                return;
                              }
                              void runAction(
                                `usr-role-${u.id}`,
                                () => adminApi.updateUserRoles(u.id, slugs),
                                'User roles updated.'
                              );
                            }}
                            className="rounded-full bg-violet-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Update Roles
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="liquid-glass rounded-3xl p-8 space-y-3">
              <input
                type="search"
                placeholder="Filter audit logs by action or target…"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
              />
              {filteredAuditLogs.length === 0 ? (
                <p className="text-sm text-slate-600">No audit logs found.</p>
              ) : (
                filteredAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex justify-between rounded-xl bg-white/80 p-3 text-xs"
                  >
                    <span className="font-semibold">{log.action}</span>
                    <span className="text-slate-500">
                      {log.targetType}
                      {log.targetId ? ` (${log.targetId})` : ''}
                    </span>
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
