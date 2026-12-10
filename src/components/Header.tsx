import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Cpu,
  Globe,
  Home,
  Laptop,
  LogIn,
  LogOut,
  Menu,
  Settings,
  User,
  UserPlus,
  Workflow,
  X,
  LayoutDashboard,
  FolderKanban,
  Package,
  LifeBuoy,
  ExternalLink,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { DIVISIONS, type DivisionId } from '../data/homepage';

interface HeaderProps {
  onOpenProjectModal: () => void;
  onSelectDivision?: (id: DivisionId) => void;
}

const DIVISION_ICONS: Record<DivisionId, React.ReactNode> = {
  'web-mobile': <Globe className="h-4 w-4 text-blue-600" />,
  'personal-software': <Laptop className="h-4 w-4 text-cyan-600" />,
  automation: <Workflow className="h-4 w-4 text-violet-600" />,
  'smart-home': <Home className="h-4 w-4 text-cyan-600" />,
  'ai-intelligent': <Cpu className="h-4 w-4 text-violet-600" />,
};

export const Header: React.FC<HeaderProps> = ({
  onOpenProjectModal,
  onSelectDivision,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [divisionsOpen, setDivisionsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDivisionsOpen, setMobileDivisionsOpen] = useState(false);
  // Reflects actual authentication status (defaults to unauthenticated public visitor)
  const [isAuthenticated] = useState(false);

  const divisionsRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (divisionsRef.current && !divisionsRef.current.contains(e.target as Node)) {
        setDivisionsOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDivisionsOpen(false);
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleDivisionClick = (id: DivisionId) => {
    setDivisionsOpen(false);
    setMobileMenuOpen(false);
    onSelectDivision?.(id);
    const el = document.getElementById('divisions');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/75 backdrop-blur-xl border-b border-blue-100/80 shadow-[0_8px_30px_rgba(37,99,235,0.06)]'
          : 'bg-white/35 backdrop-blur-md border-b border-white/40'
      }`}
    >
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: AMRIX Tech Logo */}
        <a
          href="#hero"
          aria-label="AMRIX Tech Home"
          className="rounded-lg transition-opacity hover:opacity-90"
        >
          <BrandMark />
        </a>

        {/* Center: Main Navigation (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1"
        >
          <a
            href="#hero"
            className="rounded-full px-3.5 py-2 text-[15px] font-medium text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
          >
            Home
          </a>
          <a
            href="#about"
            className="rounded-full px-3.5 py-2 text-[15px] font-medium text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
          >
            About
          </a>

          {/* Divisions Simple Dropdown */}
          <div
            ref={divisionsRef}
            className="relative"
            onMouseEnter={() => setDivisionsOpen(true)}
            onMouseLeave={() => setDivisionsOpen(false)}
          >
            <button
              type="button"
              aria-expanded={divisionsOpen}
              aria-haspopup="menu"
              onClick={() => setDivisionsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[15px] font-medium text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
            >
              Divisions
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  divisionsOpen ? 'rotate-180 text-blue-600' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {divisionsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  role="menu"
                  aria-label="AMRIX Tech Five Divisions"
                  className="liquid-glass absolute left-1/2 top-full mt-2 w-80 -translate-x-1/2 rounded-2xl p-2"
                >
                  {DIVISIONS.map((div) => (
                    <button
                      key={div.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleDivisionClick(div.id)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-blue-50/80"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/90 shadow-xs border border-blue-100/70">
                        {DIVISION_ICONS[div.id]}
                      </span>
                      <span className="text-sm font-medium text-slate-800">
                        {div.name}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <a
            href="#services"
            className="rounded-full px-3.5 py-2 text-[15px] font-medium text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
          >
            Services
          </a>
          <a
            href="#products"
            className="rounded-full px-3.5 py-2 text-[15px] font-medium text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
          >
            Products
          </a>
          <a
            href="#insights"
            className="rounded-full px-3.5 py-2 text-[15px] font-medium text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
          >
            Insights
          </a>
        </nav>

        {/* Right: Account Dropdown + Start a Project CTA */}
        <div className="flex items-center gap-2.5">
          {/* Account / Profile Icon */}
          <div ref={accountRef} className="relative">
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              onClick={() => setAccountOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-700 shadow-xs transition-all hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700"
            >
              <User className="h-4.5 w-4.5" />
            </button>

            <AnimatePresence>
              {accountOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  role="menu"
                  aria-label="Account options"
                  className="liquid-glass absolute right-0 top-full mt-2 w-56 rounded-2xl p-2"
                >
                  {!isAuthenticated ? (
                    <>
                      <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Portal Preview (Coming Soon)
                      </div>
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        role="menuitem"
                        className="flex w-full cursor-not-allowed items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-400"
                      >
                        <span className="flex items-center gap-2.5">
                          <LogIn className="h-4 w-4 text-blue-400" />
                          Sign In
                        </span>
                        <span className="text-[11px] text-slate-400">Preview</span>
                      </button>
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        role="menuitem"
                        className="flex w-full cursor-not-allowed items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-400"
                      >
                        <span className="flex items-center gap-2.5">
                          <UserPlus className="h-4 w-4 text-cyan-400" />
                          Create Account
                        </span>
                        <span className="text-[11px] text-slate-400">Preview</span>
                      </button>
                      <div className="my-1 h-px bg-slate-200/70" />
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        role="menuitem"
                        className="flex w-full cursor-not-allowed items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-400"
                      >
                        <span>Customer Portal</span>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-300" />
                      </button>
                    </>
                  ) : (
                    <>
                      <a href="#dashboard" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/80">
                        <LayoutDashboard className="h-4 w-4 text-blue-600" /> My Dashboard
                      </a>
                      <a href="#my-projects" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/80">
                        <FolderKanban className="h-4 w-4 text-cyan-600" /> My Projects
                      </a>
                      <a href="#my-products" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/80">
                        <Package className="h-4 w-4 text-violet-600" /> My Products
                      </a>
                      <a href="#support" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/80">
                        <LifeBuoy className="h-4 w-4 text-blue-600" /> Support Center
                      </a>
                      <a href="#settings" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50/80">
                        <Settings className="h-4 w-4 text-slate-500" /> Account Settings
                      </a>
                      <div className="my-1 h-px bg-slate-200/70" />
                      <button type="button" role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50/80">
                        <LogOut className="h-4 w-4" /> Sign Out
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Primary Header CTA */}
          <button
            type="button"
            onClick={onOpenProjectModal}
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-gradient-amrix px-5 py-2.5 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98]"
          >
            Start a Project
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-700 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-blue-100/70 bg-white/95 backdrop-blur-2xl lg:hidden"
          >
            <nav aria-label="Mobile Navigation" className="mx-auto max-w-7xl space-y-1 px-4 py-4">
              {[
                { label: 'Home', href: '#hero' },
                { label: 'About', href: '#about' },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-slate-800 hover:bg-blue-50/70"
                >
                  {item.label}
                </a>
              ))}

              {/* Mobile Divisions Accordion */}
              <div>
                <button
                  type="button"
                  aria-expanded={mobileDivisionsOpen}
                  onClick={() => setMobileDivisionsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-slate-800 hover:bg-blue-50/70"
                >
                  <span>Divisions</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      mobileDivisionsOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {mobileDivisionsOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden pl-3 pr-1 pt-1 space-y-1"
                    >
                      {DIVISIONS.map((div) => (
                        <button
                          key={div.id}
                          type="button"
                          onClick={() => handleDivisionClick(div.id)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-blue-50/70"
                        >
                          {DIVISION_ICONS[div.id]}
                          <span>{div.name}</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {[
                { label: 'Services', href: '#services' },
                { label: 'Products', href: '#products' },
                { label: 'Insights', href: '#insights' },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-slate-800 hover:bg-blue-50/70"
                >
                  {item.label}
                </a>
              ))}

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenProjectModal();
                  }}
                  className="w-full rounded-full bg-gradient-amrix px-5 py-3 text-center text-[15px] font-semibold text-white shadow-md shadow-blue-600/20"
                >
                  Start a Project
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
