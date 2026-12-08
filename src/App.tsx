import { lazy, Suspense, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Header } from './components/Header';
import { ProjectInquiryModal } from './components/ProjectInquiryModal';
import { type DivisionId } from './data/homepage';
import { HeroSection } from './sections/HeroSection';
import { CompanyIntroSection } from './sections/CompanyIntroSection';
import { DivisionsEcosystemSection } from './sections/DivisionsEcosystemSection';
import { ServicesShowcaseSection } from './sections/ServicesShowcaseSection';
import { FeaturedProductsSection } from './sections/FeaturedProductsSection';
import { WhyChooseSection } from './sections/WhyChooseSection';
import { DevelopmentProcessSection } from './sections/DevelopmentProcessSection';
import { TestimonialsSection } from './sections/TestimonialsSection';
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
  const pinnedSectionRef = useRef<HTMLElement | null>(null);

  const openProjectModal = () => {
    setModalMode('project');
    setModalOpen(true);
  };

  const openContactModal = () => {
    setModalMode('contact');
    setModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
        <Header
          onOpenProjectModal={openProjectModal}
          onSelectDivision={setSelectedDivisionId}
        />

        <main>
          {/* Single continuous global artwork across Hero and pinned Company Introduction */}
          <Suspense fallback={null}>
            <GlobalScrollArtwork pinnedSectionRef={pinnedSectionRef} />
          </Suspense>

          {/* 1. Hero Section */}
          <HeroSection />

          {/* 2. Company Introduction (Pinned 4-stage scroll story) */}
          <CompanyIntroSection ref={pinnedSectionRef} />

          {/* 3. Five Divisions — Interactive Ecosystem */}
          <DivisionsEcosystemSection
            selectedDivisionId={selectedDivisionId}
            onSelectDivision={setSelectedDivisionId}
            onExploreDivision={openProjectModal}
          />

          {/* 4. Services Showcase */}
          <ServicesShowcaseSection onExploreService={openProjectModal} />

          {/* 5. Featured Products */}
          <FeaturedProductsSection onViewProduct={openProjectModal} />

          {/* 6. Why Choose AMRIX Tech? */}
          <WhyChooseSection />

          {/* 7. Our Development Process */}
          <DevelopmentProcessSection />

          {/* 8. Customer Testimonials */}
          <TestimonialsSection onStartProject={openProjectModal} />

          {/* 9. Latest News & Insights */}
          <InsightsSection />

          {/* 10. Final Call to Action */}
          <FinalCtaSection
            onStartProject={openProjectModal}
            onContactUs={openContactModal}
          />
        </main>

        {/* 11. Interactive Footer */}
        <FooterSection
          onSelectDivision={setSelectedDivisionId}
          onContactUs={openContactModal}
        />

        <ProjectInquiryModal
          isOpen={modalOpen}
          initialMode={modalMode}
          onClose={() => setModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
