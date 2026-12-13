import React from 'react';
import { motion } from 'framer-motion';
import { Layers } from 'lucide-react';
import { BorderGlow } from '../components/BorderGlow';

export const FeaturedProductsSection: React.FC = () => {
  return (
    <section
      id="products"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F6FAFF] to-[#F1F7FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="eyebrow-badge text-cyan-600">
              Featured Products
            </span>
            <h2 className="mt-3 font-display text-slate-900">
              Our own{' '}
              <span className="text-gradient-amrix">software products.</span>
            </h2>
            <p className="section-intro mt-4 text-base leading-relaxed sm:text-lg">
              Discover software designed to make everyday tasks easier,
              improve productivity, and bring intelligent technology into daily life.
            </p>
          </div>

        </div>

        {/* Friendly Empty State */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="mx-auto mt-14 max-w-3xl"
        >
          <BorderGlow
            borderRadius={32}
            className="w-full"
            contentClassName="p-10 text-center sm:p-14"
          >
            <div className="liquid-glass-orb mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-blue-600">
              <Layers className="h-7 w-7" />
            </div>
            <h3 className="mt-6 font-display text-2xl font-bold text-slate-900">
              Our software catalogue is in preparation
            </h3>
            <p className="section-intro mx-auto mt-3 text-base leading-relaxed">
              Product information will appear here when it is ready to share. No products are available to browse just yet.
            </p>
          </BorderGlow>
        </motion.div>
      </div>
    </section>
  );
};
