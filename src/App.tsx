import { lazy, Suspense, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ProjectInquiryModal } from './components/ProjectInquiryModal';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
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

// Lazy-loaded secondary public, portal, and admin routes.
const AboutPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.AboutPage }))
);
const DivisionsPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.DivisionsPage }))
);
const ServicesPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.ServicesPage }))
);
const ProductsPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.ProductsPage }))
);
const InsightsPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.InsightsPage }))
);
const InsightArticlePage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.InsightArticlePage }))
);
const ContactPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.ContactPage }))
);
const FaqsPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.FaqsPage }))
);
const LegalPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.LegalPage }))
);
const LoginPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const VerifyEmailPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.VerifyEmailPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const PortalPage = lazy(() =>
  import('./pages/PortalPage').then((m) => ({ default: m.PortalPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function HomepageView() {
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
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center bg-[#F8FBFF] text-sm text-slate-500">
                Loading…
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomepageView />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/divisions" element={<DivisionsPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="/insights/:slug" element={<InsightArticlePage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faqs" element={<FaqsPage />} />
              <Route path="/privacy" element={<LegalPage kind="privacy" />} />
              <Route path="/terms" element={<LegalPage kind="terms" />} />
              <Route path="/cookies" element={<LegalPage kind="cookies" />} />
              <Route path="/refund-policy" element={<LegalPage kind="refund" />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/portal/*"
                element={
                  <ProtectedRoute>
                    <PortalPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute
                    allowedRoles={[
                      'support-staff',
                      'project-manager',
                      'content-manager',
                      'administrator',
                      'super-administrator',
                    ]}
                  >
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
