import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Mail, Sparkles } from 'lucide-react';
import { LiquidGlassArtwork } from '../components/LiquidGlassArtwork';

interface FinalCtaSectionProps {
  onStartProject: () => void;
  onContactUs: () => void;
}

export const FinalCtaSection: React.FC<FinalCtaSectionProps> = ({
  onStartProject,
  onContactUs,
}) => {
  return (
    <section
      id="cta"
      className="relative overflow-hidden bg-gradient-to-b from-[#EFF6FF] via-[#E8F2FF] to-[#F2F7FF] py-24 sm:py-32"
    >
      {/* Ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-violet-400/18 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-96 w-96 rounded-full bg-cyan-400/18 blur-[110px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="liquid-glass overflow-hidden rounded-[2.5rem] p-8 sm:p-12 lg:p-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy & Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/85 px-4 py-1.5 text-xs font-semibold tracking-wider text-blue-700 uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Ready When You Are
              </span>

              <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                Let&apos;s Build Something{' '}
                <span className="text-gradient-amrix">Extraordinary.</span>
              </h2>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Turn your ideas into practical software products, intelligent
                automation, and connected technology experiences designed around
                real life with AMRIX Tech.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartProject}
                  className="inline-flex items-center gap-2.5 rounded-full bg-gradient-amrix px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.02] hover:shadow-xl"
                >
                  Start a Project
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onContactUs}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-7 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition-all hover:border-blue-300 hover:text-blue-700"
                >
                  <Mail className="h-4 w-4 text-blue-600" />
                  Contact Us
                </button>
              </div>
            </motion.div>

            {/* Right Liquid Glass 3D Artwork */}
            <div className="lg:col-span-5">
              <LiquidGlassArtwork variant="cta" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
