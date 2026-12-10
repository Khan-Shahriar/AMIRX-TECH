import { lazy, Suspense, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ProjectInquiryModal } from './components/ProjectInquiryModal';
import { type DivisionId, type ServiceShowcaseItem } from './data/homepage';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { HeroSection } from './sections/HeroSection';
import { CompanyIntroSection } from './sections/CompanyIntroSection';
import { DivisionsEcosystemSection } from './sections/DivisionsEcosystemSection';
import { ServicesShowcaseSection } from './sections/ServicesShowcaseSection';
import { FeaturedProductsSection } from './sections/FeaturedProductsSection';
import { WhyChooseSection } from './sections/WhyChooseSection';
import { DevelopmentProcessSection } from './sections/DevelopmentProcessSection';
import { InsightsSection } from './sections/InsightsSection';
import { FinalCtaSection } from './sections/FinalCtaSection';
import { FooterSection } from './sections/FooterSection';

// three.js is loaded on demand so the initial page bundle stays small.
const GlobalScrollArtwork = lazy(() =>
  import('./components/GlobalScrollArtwork').then((m) => ({
    default: m.GlobalScrollArtwork,
  }))
);

export function App() {
  const [selectedDivisionId, setSelectedDivisionId] =
    useState<DivisionId | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'project' | 'contact'>('project');
  const [initialDivisionId, setInitialDivisionId] = useState<DivisionId | undefined>();
  const [initialService, setInitialService] = useState<string | undefined>();
  const pinnedSectionRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const openProjectModal = () => {
    setModalMode('project');
    setInitialDivisionId(undefined);
    setInitialService(undefined);
    setModalOpen(true);
  };

  const openServiceInquiry = (service: ServiceShowcaseItem) => {
    setModalMode('project');
    setInitialDivisionId(service.divisionId);
    setInitialService(service.title);
    setModalOpen(true);
  };

  const openContactModal = () => {
    setModalMode('contact');
    setInitialDivisionId(undefined);
    setInitialService(undefined);
    setModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-blue-700 focus:shadow-lg"
        >
          Skip to main content
        </a>

        <Header
          onOpenProjectModal={openProjectModal}
          onSelectDivision={setSelectedDivisionId}
        />

        <main id="main-content">
          {/* Single continuous global artwork across Hero and pinned Company Introduction */}
          {!reducedMotion && (
            <ErrorBoundary fallback={null}>
              <Suspense fallback={null}>
                <GlobalScrollArtwork pinnedSectionRef={pinnedSectionRef} />
              </Suspense>
            </ErrorBoundary>
          )}

          {/* 1. Hero Section */}
          <HeroSection />

          {/* 2. Company Introduction (Pinned 4-stage scroll story) */}
          <CompanyIntroSection ref={pinnedSectionRef} />

          {/* 3. Five Divisions — Interactive Ecosystem */}
          <DivisionsEcosystemSection
            selectedDivisionId={selectedDivisionId}
            onSelectDivision={setSelectedDivisionId}
          />

          {/* 4. Services Showcase */}
          <ServicesShowcaseSection onExploreService={openServiceInquiry} />

          {/* 5. Featured Products */}
          <FeaturedProductsSection />

          {/* 6. Why Choose AMRIX Tech? */}
          <WhyChooseSection />

          {/* 7. Our Development Process */}
          <DevelopmentProcessSection />

          {/* 8. Latest News & Insights */}
          <InsightsSection />

          {/* 9. Final Call to Action */}
          <FinalCtaSection
            onStartProject={openProjectModal}
            onContactUs={openContactModal}
          />
        </main>

        {/* 10. Interactive Footer */}
        <FooterSection
          onSelectDivision={setSelectedDivisionId}
          onContactUs={openContactModal}
        />

        <ProjectInquiryModal
          isOpen={modalOpen}
          initialMode={modalMode}
          initialDivisionId={initialDivisionId}
          initialService={initialService}
          onClose={() => setModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
