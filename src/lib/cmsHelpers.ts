import {
  DIVISIONS,
  SERVICES_SHOWCASE,
  type Division,
  type DivisionId,
  type ServiceShowcaseItem,
} from '../data/homepage';
import type { CmsArticle, CmsDivision, CmsFaq, CmsService } from './api/types';

/**
 * Formats a price in minor units (cents) into a human-readable currency string.
 * Optionally appends a billing interval (e.g. "month", "year").
 */
export function formatCmsPrice(
  priceCents: number,
  currency: string,
  interval?: string | null
): string {
  const safeCurrency = (currency || 'USD').trim().toUpperCase();
  const majorAmount = priceCents / 100;

  let formatted: string;
  try {
    formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency,
    }).format(majorAmount);
  } catch {
    formatted = `${safeCurrency} ${majorAmount.toFixed(2)}`;
  }

  const trimmedInterval = interval?.trim();
  return trimmedInterval ? `${formatted} / ${trimmedInterval}` : formatted;
}

/**
 * Formats an optional ISO publication timestamp, returning `null` if missing or invalid.
 */
export function formatArticleDate(publishedAt: string | null): string | null {
  if (!publishedAt) return null;
  const parsed = new Date(publishedAt);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

/**
 * Resolves an article by slug from the loaded published articles collection.
 */
export function findArticleBySlug(
  articles: readonly CmsArticle[],
  slug: string | undefined
): CmsArticle | null {
  const normalized = slug?.trim();
  if (!normalized) return null;
  return articles.find((article) => article.slug === normalized) ?? null;
}

/**
 * Splits plain-text article body into paragraphs on blank lines for safe JSX rendering.
 */
export function splitArticleParagraphs(body: string): string[] {
  if (!body) return [];
  return body
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export interface FaqCategoryGroup {
  category: string;
  items: CmsFaq[];
}

/**
 * Sorts FAQs by `sortOrder` and groups them by category, defaulting empty
 * or missing categories to `"General"`.
 */
export function groupFaqsByCategory(
  faqs: readonly CmsFaq[]
): FaqCategoryGroup[] {
  const sorted = [...faqs].sort((a, b) => a.sortOrder - b.sortOrder);
  const groups = new Map<string, CmsFaq[]>();

  for (const faq of sorted) {
    const category = faq.category?.trim() || 'General';
    const existing = groups.get(category);
    if (existing) {
      existing.push(faq);
    } else {
      groups.set(category, [faq]);
    }
  }

  return Array.from(groups.entries()).map(([category, items]) => ({
    category,
    items,
  }));
}

/**
 * Updates `document.title` and `<meta name="description">`, returning a cleanup
 * function that restores the previous values.
 */
export function applyDocumentMeta(
  title: string,
  description?: string
): () => void {
  if (typeof document === 'undefined') return () => {};
  const previousTitle = document.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  const previousDesc = metaDesc?.getAttribute('content') ?? null;

  document.title = title;
  if (metaDesc && description) {
    metaDesc.setAttribute('content', description);
  }

  return () => {
    document.title = previousTitle;
    if (metaDesc && previousDesc !== null) {
      metaDesc.setAttribute('content', previousDesc);
    }
  };
}

// ---------------------------------------------------------------------------
// Divisions & Services Mapping + Shared Request Deduplication
// ---------------------------------------------------------------------------

const DIVISION_IDS: ReadonlySet<string> = new Set<DivisionId>([
  'web-mobile',
  'personal-software',
  'automation',
  'smart-home',
  'ai-intelligent',
]);

export function isKnownDivisionId(slug: string): slug is DivisionId {
  return DIVISION_IDS.has(slug);
}

export function sortBySortOrder<T extends { sortOrder: number }>(
  items: readonly T[]
): T[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
}

export interface DivisionPresentation extends Division {
  slug: string;
  sortOrder: number;
}

export const STATIC_CMS_DIVISIONS: CmsDivision[] = DIVISIONS.map((div, idx) => ({
  id: div.id,
  slug: div.id,
  name: div.name,
  tagline: div.tagline,
  description: div.fullDescription,
  sortOrder: idx,
  createdAt: '',
  updatedAt: '',
}));

export const STATIC_CMS_SERVICES: CmsService[] = SERVICES_SHOWCASE.map(
  (svc, idx) => ({
    id: svc.id,
    divisionId: svc.divisionId,
    slug: svc.id,
    title: svc.title,
    summary: svc.description,
    status: 'PUBLISHED',
    sortOrder: idx,
    createdAt: '',
    updatedAt: '',
    division: {
      id: svc.divisionId,
      slug: svc.divisionId,
      name: svc.divisionLabel,
      tagline: '',
      description: '',
      sortOrder: idx,
      createdAt: '',
      updatedAt: '',
    },
  })
);

/**
 * Maps backend `CmsDivision[]` into `DivisionPresentation[]` while preserving
 * interactive node metadata for known division slugs.
 * Returns `[]` when the backend returns an empty array.
 */
export function mapCmsDivisionsToPresentation(
  divisions: readonly CmsDivision[]
): DivisionPresentation[] {
  const sorted = sortBySortOrder(divisions);
  return sorted.map((item, idx) => {
    const fallbackTemplate =
      DIVISIONS.find((d) => d.id === item.slug) ??
      DIVISIONS[idx % DIVISIONS.length];
    const resolvedId: DivisionId = isKnownDivisionId(item.slug)
      ? item.slug
      : fallbackTemplate.id;

    return {
      ...fallbackTemplate,
      id: resolvedId,
      slug: item.slug,
      name: item.name,
      tagline: item.tagline,
      shortDescription: item.tagline || item.description,
      fullDescription: item.description,
      sortOrder: item.sortOrder,
    };
  });
}

/**
 * Maps backend `CmsService[]` into `ServiceShowcaseItem[]` sorted by `sortOrder`.
 * Returns `[]` when the backend returns an empty array.
 */
export function mapCmsServicesToPresentation(
  services: readonly CmsService[]
): ServiceShowcaseItem[] {
  const sorted = sortBySortOrder(services);
  return sorted.map((item, idx) => {
    const matchedStatic = SERVICES_SHOWCASE.find((s) => s.id === item.slug);
    const defaultRole: ServiceShowcaseItem['layoutRole'] =
      idx === 0 ? 'featured' : idx === 5 ? 'wide' : 'compact';
    const divSlug = item.division?.slug ?? '';
    const resolvedDivisionId: DivisionId = isKnownDivisionId(divSlug)
      ? divSlug
      : (matchedStatic?.divisionId ?? 'web-mobile');

    return {
      id: item.slug || item.id,
      title: item.title,
      description: item.summary,
      divisionId: resolvedDivisionId,
      divisionLabel: item.division?.name ?? 'AMRIX Tech',
      layoutRole: matchedStatic?.layoutRole ?? defaultRole,
      highlights: matchedStatic?.highlights ?? [],
    };
  });
}

const cmsSharedValues = new Map<string, unknown>();
const cmsInFlight = new Map<string, Promise<unknown>>();

/**
 * Deduplicates concurrent requests and caches resolved CMS collections by key
 * so homepage sections and public subpages avoid duplicate network calls.
 */
export async function loadSharedCms<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<T> {
  if (cmsSharedValues.has(key)) {
    return cmsSharedValues.get(key) as T;
  }
  const existing = cmsInFlight.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fetcher()
    .then((result) => {
      cmsSharedValues.set(key, result);
      return result;
    })
    .finally(() => {
      cmsInFlight.delete(key);
    });

  cmsInFlight.set(key, promise);
  return promise;
}

export function clearCmsCache(key?: string): void {
  if (key) {
    cmsSharedValues.delete(key);
    cmsInFlight.delete(key);
  } else {
    cmsSharedValues.clear();
    cmsInFlight.clear();
  }
}
