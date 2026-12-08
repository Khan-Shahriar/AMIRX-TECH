import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Sparkles,
} from 'lucide-react';

interface TestimonialsSectionProps {
  onStartProject: () => void;
}

/**
 * Designed as an interactive carousel with a genuine empty state:
 * Per specification, no customer identities, testimonials, or ratings are invented.
 */
export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({
  onStartProject,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = [
    {
      label: 'Verified Customer Feedback',
      title: 'Real Customer Stories Coming Soon',
      body: 'We publish only genuine, verified feedback from AMRIX Tech customers and project partners. As published reviews become available, they will appear in this interactive carousel.',
    },
    {
      label: 'Quality & Transparency',
      title: 'Zero Fabricated Reviews',
      body: 'Trust starts with honesty. Every testimonial displayed here will come directly from real users of AMRIX Tech software products and custom solutions.',
    },
  ];

  const prev = () =>
    setActiveSlide((s) => (s - 1 + slides.length) % slides.length);
  const next = () => setActiveSlide((s) => (s + 1) % slides.length);

  return (
    <section
      id="testimonials"
      className="relative overflow-hidden bg-gradient-to-b from-[#F2F7FF] to-white py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
          <div>
            <span className="text-xs font-bold tracking-[0.18em] text-blue-600 uppercase">
              Customer Testimonials
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Voices From Our Community
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous testimonial slide"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:text-blue-700"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial slide"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:text-blue-700"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Carousel stage with subtle adjacent preview cards */}
        <div className="relative mt-12 flex items-center justify-center gap-6">
          {/* Left adjacent ghost card (desktop) */}
          <div
            aria-hidden="true"
            className="hidden lg:block w-52 shrink-0 rounded-[1.75rem] border border-blue-100/60 bg-white/45 p-6 opacity-50 blur-[0.5px]"
          >
            <div className="h-3 w-20 rounded-full bg-blue-100" />
            <div className="mt-4 h-3 w-full rounded-full bg-slate-200/70" />
            <div className="mt-2 h-3 w-3/4 rounded-full bg-slate-200/70" />
          </div>

          {/* Prominent Center Card */}
          <motion.div
            key={activeSlide}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="liquid-glass w-full max-w-2xl rounded-[2rem] p-8 text-center sm:p-12"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <MessageSquareQuote className="h-7 w-7" />
            </div>

            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-blue-50/90 px-3.5 py-1 text-xs font-semibold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              {slides[activeSlide].label}
            </span>

            <h3 className="mt-4 font-display text-2xl font-bold text-slate-900">
              {slides[activeSlide].title}
            </h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {slides[activeSlide].body}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartProject}
                className="rounded-full bg-gradient-amrix px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02]"
              >
                Start a Project With Us
              </button>
            </div>
          </motion.div>

          {/* Right adjacent ghost card (desktop) */}
          <div
            aria-hidden="true"
            className="hidden lg:block w-52 shrink-0 rounded-[1.75rem] border border-blue-100/60 bg-white/45 p-6 opacity-50 blur-[0.5px]"
          >
            <div className="h-3 w-20 rounded-full bg-violet-100" />
            <div className="mt-4 h-3 w-full rounded-full bg-slate-200/70" />
            <div className="mt-2 h-3 w-2/3 rounded-full bg-slate-200/70" />
          </div>
        </div>
      </div>
    </section>
  );
};
