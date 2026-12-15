import React, { useCallback } from 'react';
import { BookOpen } from 'lucide-react';
import { BorderGlow } from '../components/BorderGlow';
import { CmsArticleCard, CmsErrorNotice } from '../components/CmsCards';
import { useCmsResource } from '../hooks/useCmsResource';
import { cmsApi } from '../lib/api/cmsApi';
import type { CmsArticle } from '../lib/api/types';

const EMPTY_ARTICLES: CmsArticle[] = [];

export const InsightsSection: React.FC = () => {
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
    <section
      id="insights"
      className="relative bg-gradient-to-b from-white via-[#F6FAFF] to-[#EFF6FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="eyebrow-badge text-cyan-600">INSIGHTS &amp; UPDATES</span>
            <h2 className="mt-3 font-display text-slate-900">
              Engineering notes, product news,{' '}
              <span className="text-gradient-amrix">and tech guides.</span>
            </h2>
          </div>
        </div>

        {error && (
          <div className="mt-10">
            <CmsErrorNotice message={error} onRetry={reload} />
          </div>
        )}

        {loading ? (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="liquid-glass h-56 animate-pulse rounded-3xl p-7"
              />
            ))}
          </div>
        ) : articles.length > 0 ? (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <CmsArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <BorderGlow
            borderRadius={24}
            className="mx-auto mt-12 max-w-2xl"
            contentClassName="px-6 py-8 text-center sm:px-10"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-slate-900">
              First articles publishing soon.
            </h3>
            <p className="section-intro mx-auto mt-2 text-sm leading-relaxed">
              We’re preparing product updates, automation guides, and
              behind-the-scenes engineering stories. Check back soon.
            </p>
          </BorderGlow>
        )}
      </div>
    </section>
  );
};
