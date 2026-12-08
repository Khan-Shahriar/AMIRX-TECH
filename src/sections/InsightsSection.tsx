import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';
import { INSIGHT_CATEGORIES, type InsightCategory } from '../data/homepage';

export const InsightsSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] =
    useState<InsightCategory>('All');

  const categoryLabel =
    selectedCategory === 'All' ? 'any category' : selectedCategory;

  return (
    <section
      id="insights"
      className="relative bg-gradient-to-b from-white via-[#F6FAFF] to-[#EFF6FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="eyebrow-badge text-cyan-600">
              Insights
            </span>
            <h2 className="mt-3 font-display text-slate-900">
              Latest news &amp;{' '}
              <span className="text-gradient-amrix">insights.</span>
            </h2>
          </div>

          <a
            href="#insights"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-2 text-[15px] font-semibold text-blue-700 transition-colors hover:text-violet-700"
          >
            View All Insights
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Filter Chips */}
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
                className={`rounded-full px-4 py-2 text-[15px] font-medium transition-all ${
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

        {/* Friendly Empty State */}
        <motion.div
          key={selectedCategory}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="liquid-glass mx-auto mt-12 max-w-2xl rounded-[2rem] p-8 text-center sm:p-12"
        >
          <div className="liquid-glass-orb mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-blue-700">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="mt-5 font-display text-2xl font-bold text-slate-900">
            No articles in {categoryLabel} yet
          </h3>
          <p className="section-intro mx-auto mt-3 text-base leading-relaxed">
            Announcements, product updates and stories will appear here once
            published.
          </p>
        </motion.div>
      </div>
    </section>
  );
};
