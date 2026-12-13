import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Send } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { BorderGlow } from '../components/BorderGlow';
import { isApiConfigured } from '../config/env';
import { DIVISIONS, SERVICES_SHOWCASE, WHY_CHOOSE_ITEMS } from '../data/homepage';
import { platformApi } from '../lib/platformApi';

const PublicPageShell: React.FC<{
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ eyebrow, title, subtitle, children }) => (
  <div className="min-h-screen bg-[#F8FBFF] text-slate-900">
    <header className="border-b border-blue-100/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="AMRIX Tech Home">
          <BrandMark />
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium text-slate-700">
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-blue-700">
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <Link to="/divisions" className="hidden sm:inline hover:text-blue-700">
            Divisions
          </Link>
          <Link to="/services" className="hidden sm:inline hover:text-blue-700">
            Services
          </Link>
          <Link to="/contact" className="hidden sm:inline hover:text-blue-700">
            Contact
          </Link>
          <Link to="/portal" className="rounded-full bg-gradient-amrix px-4 py-2 text-white">
            Customer Portal
          </Link>
        </nav>
      </div>
    </header>

    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <span className="eyebrow-badge text-blue-600">{eyebrow}</span>
      <h1 className="mt-3 font-display text-slate-900">{title}</h1>
      <p className="section-intro mt-4 text-base text-slate-600 sm:text-lg">
        {subtitle}
      </p>
      <div className="mt-12">{children}</div>
    </main>
  </div>
);

export const AboutPage: React.FC = () => (
  <PublicPageShell
    eyebrow="About AMRIX Tech"
    title="Technology That Fits Your Life."
    subtitle="We build software that is useful, accessible and meaningful to the people who use it every day."
  >
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {WHY_CHOOSE_ITEMS.map((item) => (
        <BorderGlow key={item.id} borderRadius={24} contentClassName="p-7">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {item.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {item.description}
          </p>
        </BorderGlow>
      ))}
    </div>
  </PublicPageShell>
);

export const DivisionsPage: React.FC = () => (
  <PublicPageShell
    eyebrow="Our Divisions"
    title="Five divisions. One ecosystem."
    subtitle="Web & mobile, personal software, automation, smart home and AI. Each stands alone and works better together."
  >
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {DIVISIONS.map((div) => (
        <BorderGlow key={div.id} borderRadius={24} contentClassName="p-8">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {div.name}
          </h2>
          <p className="mt-2 text-sm font-medium text-blue-700">{div.tagline}</p>
          <ul className="mt-5 space-y-2">
            {div.capabilities.map((cap) => (
              <li key={cap} className="flex items-center gap-2 text-sm text-slate-700">
                <Check className="h-4 w-4 text-blue-600" />
                {cap}
              </li>
            ))}
          </ul>
        </BorderGlow>
      ))}
    </div>
  </PublicPageShell>
);

export const ServicesPage: React.FC = () => (
  <PublicPageShell
    eyebrow="Services"
    title="Services built around you."
    subtitle="Starting points drawn from our five divisions. The final catalogue is confirmed with each customer."
  >
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {SERVICES_SHOWCASE.map((service) => (
        <BorderGlow key={service.id} borderRadius={24} contentClassName="p-7">
          <span className="eyebrow-badge text-blue-600">
            {service.divisionLabel}
          </span>
          <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
            {service.title}
          </h2>
          <p className="mt-2 text-sm text-slate-600">{service.description}</p>
        </BorderGlow>
      ))}
    </div>
  </PublicPageShell>
);

export const ProductsPage: React.FC = () => (
  <PublicPageShell
    eyebrow="Products"
    title="Our own software products."
    subtitle="Real product details and screenshots will appear here once they are ready to publish."
  >
    <div className="liquid-glass max-w-2xl rounded-3xl p-10">
      <h2 className="font-display text-2xl font-bold text-slate-900">
        Products are being prepared
      </h2>
      <p className="mt-3 text-sm text-slate-600">
        Commercial software releases, pricing plans, and downloadable packages
        will be published through the AMRIX Tech CMS.
      </p>
    </div>
  </PublicPageShell>
);

export const InsightsPage: React.FC = () => (
  <PublicPageShell
    eyebrow="Insights"
    title="Latest news & insights."
    subtitle="Announcements, product updates and stories will appear here once published."
  >
    <div className="liquid-glass max-w-2xl rounded-3xl p-10">
      <h2 className="font-display text-2xl font-bold text-slate-900">
        No articles published yet
      </h2>
      <p className="mt-3 text-sm text-slate-600">
        Articles managed from the Administrative Dashboard will appear here.
      </p>
    </div>
  </PublicPageShell>
);

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [summary, setSummary] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isApiConfigured()) {
      setStatusMessage(
        'Preview mode: backend API (VITE_API_BASE_URL) is not connected yet.'
      );
      return;
    }
    try {
      await platformApi.submitInquiry({ name, email, summary });
      setStatusMessage('Thank you. Your message has been received.');
      setName('');
      setEmail('');
      setSummary('');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Failed to send message.'
      );
    }
  };

  return (
    <PublicPageShell
      eyebrow="Contact"
      title="Get in touch with AMRIX Tech."
      subtitle="Share your inquiry or project requirements with our team."
    >
      <div className="liquid-glass max-w-2xl rounded-3xl p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm"
          />
          <textarea
            rows={4}
            required
            placeholder="How can we help?"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-sm font-semibold text-white"
          >
            <Send className="h-4 w-4" />
            {isApiConfigured() ? 'Send Message' : 'Preview Message'}
          </button>
          {statusMessage && (
            <p className="text-sm font-medium text-blue-700">{statusMessage}</p>
          )}
        </form>
      </div>
    </PublicPageShell>
  );
};

export const FaqsPage: React.FC = () => (
  <PublicPageShell
    eyebrow="Resources"
    title="Frequently Asked Questions"
    subtitle="Published FAQs managed through the AMRIX Tech CMS will appear here."
  >
    <div className="liquid-glass max-w-2xl rounded-3xl p-8 text-sm text-slate-600">
      No FAQs have been published yet.
    </div>
  </PublicPageShell>
);

const LEGAL_TITLES: Record<'privacy' | 'terms' | 'cookies' | 'refund', string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
  cookies: 'Cookie Policy',
  refund: 'Refund Policy',
};

export const LegalPage: React.FC<{
  kind: 'privacy' | 'terms' | 'cookies' | 'refund';
}> = ({ kind }) => (
  <PublicPageShell
    eyebrow="Legal"
    title={LEGAL_TITLES[kind]}
    subtitle="Official AMRIX Tech policy document placeholder pending legal review."
  >
    <div className="liquid-glass max-w-3xl rounded-3xl p-8 text-sm leading-relaxed text-slate-600">
      This page is prepared for official AMRIX Tech{' '}
      {LEGAL_TITLES[kind].toLowerCase()} documentation prior to live commercial
      operations.
    </div>
  </PublicPageShell>
);
