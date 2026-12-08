import React from 'react';
import { motion } from 'framer-motion';
import {
  Code2,
  Compass,
  PenTool,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { DEVELOPMENT_PROCESS } from '../data/homepage';

const PROCESS_ICONS = [Compass, PenTool, Code2, ShieldCheck, Rocket];

export const DevelopmentProcessSection: React.FC = () => {
  return (
    <section
      id="process"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F7FAFF] to-[#F2F7FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold tracking-[0.18em] text-violet-600 uppercase">
            Our Development Process
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Five Connected Stages From{' '}
            <span className="text-gradient-amrix">Vision to Launch</span>
          </h2>
        </div>

        {/* Desktop Horizontal Timeline / Mobile Vertical Sequence */}
        <div className="relative mt-16">
          {/* Animated connecting line (Desktop) */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            style={{ transformOrigin: 'left center' }}
            aria-hidden="true"
            className="hidden lg:block absolute left-10 right-10 top-10 h-0.5 bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 opacity-50"
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            {DEVELOPMENT_PROCESS.map((stage, idx) => {
              const Icon = PROCESS_ICONS[idx % PROCESS_ICONS.length];
              return (
                <motion.div
                  key={stage.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.1 }}
                  className="relative flex flex-row items-start gap-4 lg:flex-col lg:items-stretch"
                >
                  {/* Stage Icon Node */}
                  <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white shadow-md shadow-blue-500/10 border border-blue-100 lg:h-20 lg:w-20">
                    <Icon className="h-6 w-6 text-blue-600 lg:h-7 lg:w-7" />
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-amrix text-[10px] font-bold text-white shadow-xs">
                      {stage.step}
                    </span>
                  </div>

                  {/* Stage Content Card */}
                  <div className="liquid-glass-subtle flex-1 rounded-2xl p-5 lg:mt-6">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {stage.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
