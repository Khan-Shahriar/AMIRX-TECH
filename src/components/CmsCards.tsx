import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, RefreshCw } from 'lucide-react';
import { BorderGlow } from './BorderGlow';
import type { CmsArticle, CmsProduct } from '../lib/api/types';
import { formatArticleDate, formatCmsPrice } from '../lib/cmsHelpers';

export const CmsErrorNotice: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="status"
    className="mx-auto mb-8 flex max-w-2xl items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900"
  >
    <span>{message}</span>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
      >
        <RefreshCw className="h-3 w-3" />
        Retry
      </button>
    )}
  </div>
);

export const CmsProductCard: React.FC<{ product: CmsProduct }> = ({
  product,
}) => {
  const plans = product.plans ?? [];
  const basePriceLabel = formatCmsPrice(
    product.priceCents,
    product.currency,
    product.isRecurring ? 'recurring' : null
  );

  return (
    <BorderGlow borderRadius={24} contentClassName="flex h-full flex-col p-7">
      {product.division?.name && (
        <span className="eyebrow-badge text-blue-600">
          {product.division.name}
        </span>
      )}
      <h3 className="mt-2 font-display text-xl font-bold text-slate-900">
        {product.name}
      </h3>
      <p className="mt-1 text-sm font-medium text-blue-700">
        {product.subtitle}
      </p>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
        {product.description}
      </p>

      <div className="mt-6 border-t border-slate-200/70 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {product.isRecurring ? 'Subscription' : 'Base License'}
          </span>
          <span className="font-display text-lg font-bold text-slate-900">
            {basePriceLabel}
          </span>
        </div>

        {plans.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
            {plans.map((plan) => (
              <li
                key={plan.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white/70 px-3 py-1.5"
              >
                <span className="font-medium text-slate-800">
                  {plan.name} · {plan.maxDevices}{' '}
                  {plan.maxDevices === 1 ? 'device' : 'devices'}
                </span>
                <span className="font-semibold text-blue-700">
                  {formatCmsPrice(plan.priceCents, plan.currency, plan.interval)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BorderGlow>
  );
};

export const CmsArticleCard: React.FC<{ article: CmsArticle }> = ({
  article,
}) => {
  const formattedDate = formatArticleDate(article.publishedAt);
  const articleHref = `/insights/${encodeURIComponent(article.slug)}`;

  return (
    <BorderGlow borderRadius={24} contentClassName="flex h-full flex-col p-7">
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow-badge text-cyan-700">{article.category}</span>
        {formattedDate && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formattedDate}
          </span>
        )}
      </div>

      <h3 className="mt-3 font-display text-xl font-bold text-slate-900">
        {article.title}
      </h3>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
        {article.excerpt}
      </p>

      <div className="mt-6">
        <Link
          to={articleHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
        >
          Read Article
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </BorderGlow>
  );
};
