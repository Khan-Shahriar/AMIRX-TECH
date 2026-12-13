import React from 'react';
import { BookOpen } from 'lucide-react';
import { BorderGlow } from '../components/BorderGlow';

export const InsightsSection: React.FC = () => {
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
        </div>

        <BorderGlow
          borderRadius={24}
          className="mx-auto mt-12 max-w-2xl"
          contentClassName="px-6 py-8 text-center sm:px-10"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="mt-5 font-display text-xl font-bold text-slate-900">
            New insights are on the way
          </h3>
          <p className="section-intro mx-auto mt-2 text-sm leading-relaxed">
            There are no published articles yet. Check back for future AMRIX Tech updates and technology insights.
          </p>
        </BorderGlow>
      </div>
    </section>
  );
};
