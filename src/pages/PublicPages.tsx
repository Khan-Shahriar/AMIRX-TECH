import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, ChevronDown, Send } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { BorderGlow } from '../components/BorderGlow';
import {
  CmsArticleCard,
  CmsErrorNotice,
  CmsProductCard,
} from '../components/CmsCards';
import { isApiConfigured } from '../config/env';
import { DIVISIONS, WHY_CHOOSE_ITEMS } from '../data/homepage';
import { useCmsResource } from '../hooks/useCmsResource';
import { cmsApi } from '../lib/api/cmsApi';
import type { CmsArticle, CmsDivision, CmsFaq, CmsProduct, CmsService } from '../lib/api/types';
import {
  applyDocumentMeta,
  clearCmsCache,
  findArticleBySlug,
  formatArticleDate,
  groupFaqsByCategory,
  loadSharedCms,
  sortBySortOrder,
  splitArticleParagraphs,
  STATIC_CMS_DIVISIONS,
  STATIC_CMS_SERVICES,
} from '../lib/cmsHelpers';
import { platformApi } from '../lib/platformApi';

const EMPTY_PRODUCTS: CmsProduct[] = [];
const EMPTY_ARTICLES: CmsArticle[] = [];
const EMPTY_FAQS: CmsFaq[] = [];

const PublicPageShell: React.FC<{
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ eyebrow, title, subtitle, children }) => (
  <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
    <header className="border-b border-blue-100/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="AMRIX Tech Home">
          <BrandMark />
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium text-slate-700">
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-blue-700">
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <Link to="/divisions" className="hidden sm:inline hover:text-blue-700">
            Divisions
          </Link>
          <Link to="/services" className="hidden sm:inline hover:text-blue-700">
            Services
          </Link>
          <Link to="/contact" className="hidden sm:inline hover:text-blue-700">
            Contact
          </Link>
          <Link to="/portal" className="rounded-full bg-gradient-amrix px-4 py-2 text-white">
            Customer Portal
          </Link>
        </nav>
      </div>
    </header>

    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <span className="eyebrow-badge text-blue-600">{eyebrow}</span>
      <h1 className="mt-3 font-display text-slate-900">{title}</h1>
      <p className="section-intro mt-4 text-base text-slate-600 sm:text-lg">
        {subtitle}
      </p>
      <div className="mt-12">{children}</div>
    </main>
  </div>
);

export const AboutPage: React.FC = () => (
  <PublicPageShell
    eyebrow="About AMRIX Tech"
    title="Technology That Fits Your Life."
    subtitle="We build software that is useful, accessible and meaningful to the people who use it every day."
  >
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {WHY_CHOOSE_ITEMS.map((item) => (
        <BorderGlow key={item.id} borderRadius={24} contentClassName="p-7">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {item.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {item.description}
          </p>
        </BorderGlow>
      ))}
    </div>
  </PublicPageShell>
);

export const DivisionsPage: React.FC = () => {
  const loadDivisions = useCallback(
    (signal: AbortSignal) =>
      loadSharedCms('divisions', () => cmsApi.listDivisions({ signal })),
    []
  );
  const {
    data: rawDivisions,
    loading,
    error,
    reload,
  } = useCmsResource<CmsDivision[]>(loadDivisions, STATIC_CMS_DIVISIONS);
  const divisions = sortBySortOrder(rawDivisions);

  return (
    <PublicPageShell
      eyebrow="Our Divisions"
      title="Five divisions. One ecosystem."
      subtitle="Web & mobile, personal software, automation, smart home and AI. Each stands alone and works better together."
    >
      {error && (
        <CmsErrorNotice
          message={error}
          onRetry={() => {
            clearCmsCache('divisions');
            reload();
          }}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="liquid-glass h-56 animate-pulse rounded-3xl p-8"
            />
          ))}
        </div>
      ) : divisions.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {divisions.map((div) => {
            const staticMatch = DIVISIONS.find((d) => d.id === div.slug);
            return (
              <BorderGlow
                key={div.id}
                borderRadius={24}
                contentClassName="p-8"
              >
                <span className="eyebrow-badge text-blue-600">{div.slug}</span>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {div.name}
                </h2>
                <p className="mt-2 text-sm font-medium text-blue-700">
                  {div.tagline}
                </p>
                {div.description && div.description !== div.tagline && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {div.description}
                  </p>
                )}
                {staticMatch && (
                  <ul className="mt-5 space-y-2">
                    {staticMatch.capabilities.map((cap) => (
                      <li
                        key={cap}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <Check className="h-4 w-4 text-blue-600" />
                        {cap}
                      </li>
                    ))}
                  </ul>
                )}
              </BorderGlow>
            );
          })}
        </div>
      ) : (
        <div className="liquid-glass max-w-2xl rounded-3xl p-10">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            No divisions published yet
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Company divisions managed through the AMRIX Tech CMS will appear
            here.
          </p>
        </div>
      )}
    </PublicPageShell>
  );
};

export const ServicesPage: React.FC = () => {
  const loadServices = useCallback(
    (signal: AbortSignal) =>
      loadSharedCms('services', () => cmsApi.listServices({ signal })),
    []
  );
  const {
    data: rawServices,
    loading,
    error,
    reload,
  } = useCmsResource<CmsService[]>(loadServices, STATIC_CMS_SERVICES);
  const services = sortBySortOrder(rawServices);

  return (
    <PublicPageShell
      eyebrow="Services"
      title="Services built around you."
      subtitle="Starting points drawn from our five divisions. The final catalogue is confirmed with each customer."
    >
      {error && (
        <CmsErrorNotice
          message={error}
          onRetry={() => {
            clearCmsCache('services');
            reload();
          }}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="liquid-glass h-52 animate-pulse rounded-3xl p-7"
            />
          ))}
        </div>
      ) : services.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <BorderGlow
              key={service.id}
              borderRadius={24}
              contentClassName="p-7"
            >
              {service.division?.name && (
                <span className="eyebrow-badge text-blue-600">
                  {service.division.name}
                </span>
              )}
              <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
                {service.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600">{service.summary}</p>
            </BorderGlow>
          ))}
        </div>
      ) : (
        <div className="liquid-glass max-w-2xl rounded-3xl p-10">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            No services published yet
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Published services from the AMRIX Tech CMS will appear here.
          </p>
        </div>
      )}
    </PublicPageShell>
  );
};

export const ProductsPage: React.FC = () => {
  const loadProducts = useCallback(
    (signal: AbortSignal) => cmsApi.listProducts({ signal }),
    []
  );
  const {
    data: products,
    loading,
    error,
    reload,
  } = useCmsResource<CmsProduct[]>(loadProducts, EMPTY_PRODUCTS);

  return (
    <PublicPageShell
      eyebrow="Products"
      title="Our own software products."
      subtitle="Software products, subscription plans, and releases published through the AMRIX Tech CMS."
    >
      {error && <CmsErrorNotice message={error} onRetry={reload} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="liquid-glass h-64 animate-pulse rounded-3xl p-7"
            />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <CmsProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="liquid-glass max-w-2xl rounded-3xl p-10">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Products are being prepared
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Commercial software releases, pricing plans, and downloadable
            packages will be published through the AMRIX Tech CMS.
          </p>
        </div>
      )}
    </PublicPageShell>
  );
};

export const InsightsPage: React.FC = () => {
  const loadArticles = useCallback(
    (signal: AbortSignal) => cmsApi.listArticles({ signal }),
    []
  );
  const {
    data: articles,
    loading,
    error,
    reload,
  } = useCmsResource<CmsArticle[]>(loadArticles, EMPTY_ARTICLES);

  return (
    <PublicPageShell
      eyebrow="Insights"
      title="Latest news & insights."
      subtitle="Announcements, product updates and stories published through the AMRIX Tech CMS."
    >
      {error && <CmsErrorNotice message={error} onRetry={reload} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="liquid-glass h-56 animate-pulse rounded-3xl p-7"
            />
          ))}
        </div>
      ) : articles.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <CmsArticleCard key={article.id} article={article} />
          ))}
        </div>
      ) : (
        <div className="liquid-glass max-w-2xl rounded-3xl p-10">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            No articles published yet
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Articles managed from the Administrative Dashboard will appear here.
          </p>
        </div>
      )}
    </PublicPageShell>
  );
};

export const InsightArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const loadArticles = useCallback(
    (signal: AbortSignal) => cmsApi.listArticles({ signal }),
    []
  );
  const {
    data: articles,
    loading,
    error,
    reload,
  } = useCmsResource<CmsArticle[]>(loadArticles, EMPTY_ARTICLES);

  const article = findArticleBySlug(articles, slug);
  const formattedDate = article
    ? formatArticleDate(article.publishedAt)
    : null;
  const paragraphs = article ? splitArticleParagraphs(article.body) : [];

  useEffect(() => {
    if (article) {
      return applyDocumentMeta(
        `${article.title} — AMRIX Tech Insights`,
        article.excerpt
      );
    }
    if (!loading) {
      return applyDocumentMeta('Article Not Found — AMRIX Tech Insights');
    }
    return undefined;
  }, [article, loading]);

  return (
    <PublicPageShell
      eyebrow={article ? article.category : 'Insights'}
      title={article ? article.title : loading ? 'Loading article…' : 'Article not found'}
      subtitle={
        article
          ? article.excerpt
          : loading
            ? 'Retrieving article details from the AMRIX Tech CMS.'
            : 'The requested article could not be found or is no longer published.'
      }
    >
      <div className="mb-8">
        <Link
          to="/insights"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Insights
        </Link>
      </div>

      {error && <CmsErrorNotice message={error} onRetry={reload} />}

      {loading ? (
        <div className="liquid-glass h-64 max-w-3xl animate-pulse rounded-3xl p-8" />
      ) : article ? (
        <article className="liquid-glass max-w-3xl rounded-3xl p-8 sm:p-10">
          {formattedDate && (
            <div className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <time dateTime={article.publishedAt ?? undefined}>
                {formattedDate}
              </time>
            </div>
          )}

          <div className="space-y-4 text-base leading-relaxed text-slate-700">
            {paragraphs.length > 0 ? (
              paragraphs.map((paragraph, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))
            ) : (
              <p className="whitespace-pre-line">{article.body}</p>
            )}
          </div>
        </article>
      ) : (
        <div className="liquid-glass max-w-2xl rounded-3xl p-8 text-sm text-slate-600">
          Return to the{' '}
          <Link to="/insights" className="font-semibold text-blue-700 underline">
            Insights listing
          </Link>{' '}
          to browse published articles.
        </div>
      )}
    </PublicPageShell>
  );
};

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [summary, setSummary] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isApiConfigured()) {
      setStatusMessage(
        'Preview mode: backend API (VITE_API_BASE_URL) is not connected yet.'
      );
      return;
    }
    try {
      await platformApi.submitInquiry({ name, email, summary });
      setStatusMessage('Thank you. Your message has been received.');
      setName('');
      setEmail('');
      setSummary('');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Failed to send message.'
      );
    }
  };

  return (
    <PublicPageShell
      eyebrow="Contact"
      title="Get in touch with AMRIX Tech."
      subtitle="Share your inquiry or project requirements with our team."
    >
      <div className="liquid-glass max-w-2xl rounded-3xl p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm"
          />
          <textarea
            rows={4}
            required
            placeholder="How can we help?"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-sm font-semibold text-white"
          >
            <Send className="h-4 w-4" />
            {isApiConfigured() ? 'Send Message' : 'Preview Message'}
          </button>
          {statusMessage && (
            <p className="text-sm font-medium text-blue-700">{statusMessage}</p>
          )}
        </form>
      </div>
    </PublicPageShell>
  );
};

export const FaqsPage: React.FC = () => {
  const loadFaqs = useCallback(
    (signal: AbortSignal) => cmsApi.listFaqs({ signal }),
    []
  );
  const {
    data: faqs,
    loading,
    error,
    reload,
  } = useCmsResource<CmsFaq[]>(loadFaqs, EMPTY_FAQS);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const toggleFaq = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const groups = groupFaqsByCategory(faqs);

  return (
    <PublicPageShell
      eyebrow="Resources"
      title="Frequently Asked Questions"
      subtitle="Published FAQs managed through the AMRIX Tech CMS will appear here."
    >
      {error && <CmsErrorNotice message={error} onRetry={reload} />}

      {loading ? (
        <div className="max-w-3xl space-y-4">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="liquid-glass h-20 animate-pulse rounded-2xl p-6"
            />
          ))}
        </div>
      ) : groups.length > 0 ? (
        <div className="max-w-3xl space-y-10">
          {groups.map((group) => (
            <section key={group.category} aria-label={group.category}>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {group.category}
              </h2>
              <div className="mt-4 space-y-3">
                {group.items.map((faq) => {
                  const isOpen = Boolean(openIds[faq.id]);
                  const triggerId = `faq-trigger-${faq.id}`;
                  const panelId = `faq-panel-${faq.id}`;

                  return (
                    <div
                      key={faq.id}
                      className="liquid-glass overflow-hidden rounded-2xl"
                    >
                      <h3>
                        <button
                          id={triggerId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleFaq(faq.id)}
                          className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-semibold text-slate-900 transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                        >
                          <span>{faq.question}</span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                              isOpen ? 'rotate-180 text-blue-600' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        hidden={!isOpen}
                        className="border-t border-slate-200/70 px-6 py-4 text-sm leading-relaxed text-slate-600 whitespace-pre-line"
                      >
                        {faq.answer}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="liquid-glass max-w-2xl rounded-3xl p-8 text-sm text-slate-600">
          No FAQs have been published yet.
        </div>
      )}
    </PublicPageShell>
  );
};

const LEGAL_TITLES: Record<'privacy' | 'terms' | 'cookies' | 'refund', string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
  cookies: 'Cookie Policy',
  refund: 'Refund Policy',
};

export const LegalPage: React.FC<{
  kind: 'privacy' | 'terms' | 'cookies' | 'refund';
}> = ({ kind }) => (
  <PublicPageShell
    eyebrow="Legal"
    title={LEGAL_TITLES[kind]}
    subtitle="Official AMRIX Tech policy document placeholder pending legal review."
  >
    <div className="liquid-glass max-w-3xl rounded-3xl p-8 text-sm leading-relaxed text-slate-600">
      This page is prepared for official AMRIX Tech{' '}
      {LEGAL_TITLES[kind].toLowerCase()} documentation prior to live commercial
      operations.
    </div>
  </PublicPageShell>
);
