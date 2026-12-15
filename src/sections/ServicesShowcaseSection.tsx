import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Cpu,
  Globe,
  Home,
  Laptop,
  Layers,
  Workflow,
} from 'lucide-react';
import { SERVICES_SHOWCASE, type ServiceShowcaseItem } from '../data/homepage';
import { BorderGlow } from '../components/BorderGlow';
import { CmsErrorNotice } from '../components/CmsCards';
import { useCmsResource } from '../hooks/useCmsResource';
import { cmsApi } from '../lib/api/cmsApi';
import {
  clearCmsCache,
  loadSharedCms,
  mapCmsServicesToPresentation,
} from '../lib/cmsHelpers';

interface ServicesShowcaseSectionProps {
  onExploreService: (service: ServiceShowcaseItem) => void;
}

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  'custom-digital-platforms': <Globe className="h-6 w-6 text-blue-600" />,
  'personal-desktop-suites': <Laptop className="h-5 w-5 text-cyan-600" />,
  'workflow-automation': <Workflow className="h-5 w-5 text-violet-600" />,
  'smart-living-interfaces': <Home className="h-5 w-5 text-cyan-600" />,
  'applied-ai-systems': <Cpu className="h-5 w-5 text-violet-600" />,
  'unified-ecosystem-architecture': <Layers className="h-6 w-6 text-blue-600" />,
};

export const ServicesShowcaseSection: React.FC<ServicesShowcaseSectionProps> = ({
  onExploreService,
}) => {
  const loadServices = useCallback(
    async (signal: AbortSignal) =>
      mapCmsServicesToPresentation(
        await loadSharedCms('services', () => cmsApi.listServices({ signal }))
      ),
    []
  );
  const {
    data: services,
    loading,
    error,
    reload,
  } = useCmsResource<ServiceShowcaseItem[]>(loadServices, SERVICES_SHOWCASE);

  const featured = services.find((s) => s.layoutRole === 'featured');
  const compacts = services.filter((s) => s.layoutRole === 'compact');
  const wide = services.find((s) => s.layoutRole === 'wide');

  const renderCard = (
    service: ServiceShowcaseItem,
    extraClasses: string,
    delay: number
  ) => {
    const isFeatured = service.layoutRole === 'featured';
    const isWide = service.layoutRole === 'wide';

    return (
      <motion.article
        key={service.id}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, delay }}
        whileHover={{ y: -4 }}
        className={`group flex ${extraClasses}`}
      >
        <BorderGlow
          borderRadius={28}
          className="w-full transition-shadow hover:shadow-[0_24px_55px_-16px_rgba(37,99,235,0.18)]"
          contentClassName="flex flex-1 flex-col justify-between p-6 sm:p-8"
        >
          {/* Subtle hover accent glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gradient-to-br from-blue-400/15 via-cyan-300/10 to-violet-400/15 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
          />

        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm border border-blue-100/90 transition-transform duration-300 group-hover:scale-105">
              {SERVICE_ICONS[service.id] ?? <Layers className="h-5 w-5 text-blue-600" />}
            </div>
            <span className="font-display rounded-full bg-blue-50/90 px-3 py-1 text-xs font-semibold text-blue-700">
              {service.divisionLabel}
            </span>
          </div>

          <h3
            className={`mt-6 font-display font-bold text-slate-900 ${
              isFeatured
                ? 'text-2xl sm:text-[26px]'
                : isWide
                ? 'text-xl sm:text-2xl'
                : 'text-[19px] sm:text-xl'
            }`}
          >
            {service.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            {service.description}
          </p>

          {service.highlights.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {service.highlights.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-200/80 bg-white/75 px-3 py-1 text-xs font-medium text-slate-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-7 pt-4 border-t border-slate-200/60">
          <button
            type="button"
            onClick={() => onExploreService(service)}
            className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-blue-700 transition-colors hover:text-violet-700"
          >
            Discuss This Service
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
        </BorderGlow>
      </motion.article>
    );
  };

  return (
    <section
      id="services"
      className="relative bg-gradient-to-b from-[#F8FBFF] to-white py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="eyebrow-badge text-blue-600">
              Services Showcase
            </span>
            <h2 className="mt-3 font-display text-slate-900">
              Services built{' '}
              <span className="text-gradient-amrix">around you.</span>
            </h2>
          </div>
          <p className="section-intro text-sm leading-relaxed sm:text-base">
            Explore practical software and technology solutions designed around your goals, challenges, and everyday needs.
          </p>
        </div>

        {error && (
          <div className="mt-8">
            <CmsErrorNotice
              message={error}
              onRetry={() => {
                clearCmsCache('services');
                reload();
              }}
            />
          </div>
        )}

        {loading ? (
          <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="liquid-glass h-64 animate-pulse rounded-3xl lg:col-span-6" />
            <div className="liquid-glass h-64 animate-pulse rounded-3xl lg:col-span-6" />
          </div>
        ) : services.length === 0 ? (
          <div className="mt-12">
            <BorderGlow borderRadius={28} contentClassName="p-10 text-center">
              <p className="text-sm text-slate-600">
                No published services are currently available.
              </p>
            </BorderGlow>
          </div>
        ) : (
          /* Asymmetric Editorial Composition: 1 Large Featured + 4 Smaller + 1 Medium-Wide = 6 Cards */
          <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Large Featured Card */}
            {featured &&
              renderCard(featured, 'lg:col-span-6 lg:row-span-2', 0.05)}

            {/* Four Smaller Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-6">
              {compacts.map((service, idx) =>
                renderCard(service, '', 0.1 + idx * 0.06)
              )}
            </div>

            {/* Medium-Wide Card */}
            {wide && renderCard(wide, 'lg:col-span-12', 0.3)}
          </div>
        )}
      </div>
    </section>
  );
};
