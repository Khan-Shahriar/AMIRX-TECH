import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import {
  INSIGHTS_ARTICLES,
  INSIGHT_CATEGORIES,
  type InsightCategory,
} from '../data/homepage';

export const InsightsSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] =
    useState<InsightCategory>('All');

  const filteredArticles =
    selectedCategory === 'All'
      ? INSIGHTS_ARTICLES
      : INSIGHTS_ARTICLES.filter((a) => a.category === selectedCategory);

  return (
    <section
      id="insights"
      className="relative bg-gradient-to-b from-white via-[#F6FAFF] to-[#EFF6FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold tracking-[0.18em] text-cyan-600 uppercase">
              Latest News &amp; Insights
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Perspectives on Software,{' '}
              <span className="text-gradient-amrix">Automation &amp; AI</span>
            </h2>
          </div>

          <a
            href="#insights"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 transition-colors hover:text-violet-700"
          >
            View All Insights
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="mt-8 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter insights by category"
        >
          {INSIGHT_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'bg-gradient-amrix text-white shadow-md shadow-blue-600/20'
                    : 'liquid-glass-subtle text-slate-700 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Interactive News Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {filteredArticles.map((article, idx) => (
            <motion.article
              key={article.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="liquid-glass group flex flex-col overflow-hidden rounded-[1.75rem] transition-shadow hover:shadow-[0_22px_50px_-16px_rgba(37,99,235,0.16)]"
            >
              {/* Thumbnail with subtle zoom on hover */}
              <div className="relative h-44 overflow-hidden bg-gradient-to-br from-blue-50 via-cyan-50 to-violet-100">
                <div
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  style={{
                    background:
                      article.accent === 'blue'
                        ? 'radial-gradient(circle at 30% 30%, rgba(37,99,235,0.28), rgba(6,182,212,0.18), rgba(255,255,255,0.8))'
                        : article.accent === 'cyan'
                        ? 'radial-gradient(circle at 70% 30%, rgba(6,182,212,0.32), rgba(37,99,235,0.16), rgba(255,255,255,0.8))'
                        : 'radial-gradient(circle at 40% 60%, rgba(124,58,237,0.28), rgba(56,189,248,0.18), rgba(255,255,255,0.8))',
                  }}
                >
                  <div className="flex h-full w-full items-center justify-center">
                    <div className="liquid-glass-orb flex h-16 w-16 items-center justify-center rounded-2xl">
                      <BookOpen className="h-6 w-6 text-blue-700" />
                    </div>
                  </div>
                </div>
                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-blue-700 backdrop-blur-md">
                  {article.category}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{article.date}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {article.readingTime}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold leading-snug text-slate-900 group-hover:text-blue-700 transition-colors">
                    {article.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {article.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200/60">
                  <a
                    href={`#insight-${article.id}`}
                    onClick={(e) => e.preventDefault()}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-violet-700"
                  >
                    Read Article
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};
