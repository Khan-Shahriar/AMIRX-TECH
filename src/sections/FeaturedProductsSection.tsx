import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Layers } from 'lucide-react';
import { BorderGlow } from '../components/BorderGlow';
import { CmsErrorNotice, CmsProductCard } from '../components/CmsCards';
import { useCmsResource } from '../hooks/useCmsResource';
import { cmsApi } from '../lib/api/cmsApi';
import type { CmsProduct } from '../lib/api/types';

const EMPTY_PRODUCTS: CmsProduct[] = [];

export const FeaturedProductsSection: React.FC = () => {
  const loadProducts = useCallback(
    (signal: AbortSignal) => cmsApi.listProducts({ signal }),
    []
  );
  const {
    data: products,
    loading,
    error,
    reload,
  } = useCmsResource<CmsProduct[]>(loadProducts, EMPTY_PRODUCTS);

  return (
    <section
      id="products"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F6FAFF] to-[#F1F7FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="eyebrow-badge text-cyan-600">
              AMRIX PRODUCTS
            </span>
            <h2 className="mt-3 font-display text-slate-900">
              Proprietary software{' '}
              <span className="text-gradient-amrix">built for everyday life.</span>
            </h2>
            <p className="section-intro mt-4 text-base leading-relaxed sm:text-lg">
              Alongside custom development, we build and publish our own
              commercial apps for productivity, automation, and intelligent
              living.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-10">
            <CmsErrorNotice message={error} onRetry={reload} />
          </div>
        )}

        {loading ? (
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="liquid-glass h-64 animate-pulse rounded-3xl p-7"
              />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <CmsProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          /* Friendly Empty State */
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
                Launching Soon — Our First Software Lineup
              </h3>
              <p className="section-intro mx-auto mt-3 text-base leading-relaxed">
                Our flagship commercial products are currently in development.
                Check back soon as we prepare to unveil our first releases.
              </p>
            </BorderGlow>
          </motion.div>
        )}
      </div>
    </section>
  );
};
