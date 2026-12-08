import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  Sliders,
  Sparkles,
  Sun,
  Workflow,
} from 'lucide-react';
import { FEATURED_PRODUCTS, type ProductShowcaseItem } from '../data/homepage';

interface FeaturedProductsSectionProps {
  onViewProduct: () => void;
}

const ProductInterfaceMockup: React.FC<{
  type: ProductShowcaseItem['mockupType'];
}> = ({ type }) => {
  if (type === 'workspace') {
    return (
      <div className="relative overflow-hidden rounded-[1.75rem] border border-blue-100/90 bg-gradient-to-br from-white via-[#F5F9FF] to-[#EFF6FF] p-5 shadow-2xl shadow-blue-900/10 sm:p-7">
        {/* Top window bar */}
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          </div>
          <div className="rounded-full bg-white/90 px-4 py-1 text-[11px] font-medium text-slate-500 border border-slate-200/80">
            Personal Workspace — Focus View
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
        </div>

        {/* Workspace body */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="space-y-2.5 sm:col-span-4">
            <div className="rounded-2xl bg-white/90 p-3.5 border border-blue-100 shadow-xs">
              <div className="text-[11px] font-semibold text-blue-600">Today</div>
              <div className="mt-1 h-2.5 w-3/4 rounded-full bg-slate-200" />
              <div className="mt-2 h-2 w-1/2 rounded-full bg-slate-100" />
            </div>
            <div className="rounded-2xl bg-white/70 p-3.5 border border-slate-200/60">
              <div className="text-[11px] font-semibold text-slate-500">Notes</div>
              <div className="mt-1.5 h-2 w-4/5 rounded-full bg-slate-200/80" />
            </div>
            <div className="rounded-2xl bg-white/70 p-3.5 border border-slate-200/60">
              <div className="text-[11px] font-semibold text-slate-500">Sync Status</div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Local-first active
              </div>
            </div>
          </div>

          <div className="sm:col-span-8 rounded-2xl bg-white/95 p-5 border border-blue-100/80 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-slate-800">
                Daily Priority Canvas
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700">
                ⌘K Command
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {[0.88, 0.72, 0.64].map((w, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <span className="h-4 w-4 rounded-md border border-blue-300 bg-blue-50" />
                  <div
                    className="h-2.5 rounded-full bg-slate-300/80"
                    style={{ width: `${w * 100}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating UI badge */}
        <motion.div
          animate={{ y: [-4, 4, -4] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className="liquid-glass mt-4 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700"
        >
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          Distraction-free adaptive layout
        </motion.div>
      </div>
    );
  }

  if (type === 'automation') {
    return (
      <div className="relative overflow-hidden rounded-[1.75rem] border border-violet-100/90 bg-gradient-to-br from-white via-[#F7F5FF] to-[#EFF6FF] p-5 shadow-2xl shadow-violet-900/10 sm:p-7">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
          <span className="font-display text-xs font-bold text-slate-700">
            Visual Automation Studio
          </span>
          <span className="rounded-full bg-violet-50 px-3 py-1 text-[11px] font-semibold text-violet-700">
            Flow Canvas
          </span>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
          {/* Trigger node */}
          <div className="liquid-glass w-full sm:w-44 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
              <Workflow className="h-4 w-4" />
              Trigger
            </div>
            <p className="mt-1.5 text-[11px] text-slate-600">
              Event or schedule condition met
            </p>
          </div>

          <div className="h-6 w-0.5 bg-gradient-to-b from-blue-400 to-violet-400 sm:h-0.5 sm:w-12 sm:bg-gradient-to-r" />

          {/* Intelligence node */}
          <div className="liquid-glass w-full sm:w-44 rounded-2xl p-4 ring-1 ring-violet-300/70">
            <div className="flex items-center gap-2 text-xs font-bold text-violet-700">
              <Cpu className="h-4 w-4" />
              Process
            </div>
            <p className="mt-1.5 text-[11px] text-slate-600">
              Transform &amp; route contextually
            </p>
          </div>

          <div className="h-6 w-0.5 bg-gradient-to-b from-violet-400 to-cyan-400 sm:h-0.5 sm:w-12 sm:bg-gradient-to-r" />

          {/* Action node */}
          <div className="liquid-glass w-full sm:w-44 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
              <CheckCircle2 className="h-4 w-4" />
              Action
            </div>
            <p className="mt-1.5 text-[11px] text-slate-600">
              Sync across connected apps
            </p>
          </div>
        </div>

        <motion.div
          animate={{ y: [4, -4, 4] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="liquid-glass mt-6 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700"
        >
          <Sliders className="h-3.5 w-3.5 text-violet-600" />
          Transparent execution logs &amp; instant pause
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-cyan-100/90 bg-gradient-to-br from-white via-[#F0FDFF] to-[#EFF6FF] p-5 shadow-2xl shadow-cyan-900/10 sm:p-7">
      <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
        <span className="font-display text-xs font-bold text-slate-700">
          Connected Living Interface
        </span>
        <span className="rounded-full bg-cyan-50 px-3 py-1 text-[11px] font-semibold text-cyan-700">
          Ambient Control
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3.5">
        <div className="rounded-2xl bg-white/90 p-4 border border-cyan-100 shadow-xs">
          <div className="flex items-center justify-between">
            <Sun className="h-5 w-5 text-amber-500" />
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-3 font-display text-sm font-bold text-slate-900">
            Morning Scene
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Natural light &amp; climate balance
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 p-4 border border-cyan-100 shadow-xs">
          <div className="flex items-center justify-between">
            <Layers className="h-5 w-5 text-cyan-600" />
            <span className="text-[11px] font-semibold text-cyan-700">Active</span>
          </div>
          <div className="mt-3 font-display text-sm font-bold text-slate-900">
            Living Spaces
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Unified cross-device state
          </div>
        </div>
      </div>

      <motion.div
        animate={{ y: [-3, 4, -3] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="liquid-glass mt-5 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700"
      >
        <span className="h-2 w-2 rounded-full bg-cyan-500" />
        Calm ambient coordination across rooms
      </motion.div>
    </div>
  );
};

export const FeaturedProductsSection: React.FC<
  FeaturedProductsSectionProps
> = ({ onViewProduct }) => {
  return (
    <section
      id="products"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F6FAFF] to-[#F1F7FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-bold tracking-[0.18em] text-cyan-600 uppercase">
              Featured Products
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Software Experiences Built Under{' '}
              <span className="text-gradient-amrix">AMRIX Tech</span>
            </h2>
          </div>
          <a
            href="#products"
            onClick={(e) => {
              e.preventDefault();
              onViewProduct();
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 transition-colors hover:text-violet-700"
          >
            Explore All Products
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Vertical Scroll Story Presentations */}
        <div className="mt-16 space-y-24 sm:space-y-32">
          {FEATURED_PRODUCTS.map((product, idx) => {
            const isReversed = idx % 2 === 1;
            return (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 34 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
              >
                {/* Product Identity & Capabilities */}
                <div
                  className={`lg:col-span-5 ${
                    isReversed ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <span className="inline-flex rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1 text-xs font-semibold text-blue-700 shadow-xs">
                    {product.divisionLabel}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                    {product.name}
                  </h3>
                  <p className="mt-2 text-base font-medium text-blue-700">
                    {product.subtitle}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {product.description}
                  </p>

                  <ul className="mt-6 space-y-3">
                    {product.capabilities.map((cap) => (
                      <li
                        key={cap}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-cyan-600" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8">
                    <button
                      type="button"
                      onClick={onViewProduct}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02]"
                    >
                      View Product
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Large Software Interface Preview */}
                <div
                  className={`lg:col-span-7 ${
                    isReversed ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <ProductInterfaceMockup type={product.mockupType} />
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
