import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { DIVISIONS, type DivisionId } from '../data/homepage';

interface FooterSectionProps {
  onSelectDivision: (id: DivisionId) => void;
  onContactUs: () => void;
}

export const FooterSection: React.FC<FooterSectionProps> = ({
  onSelectDivision,
  onContactUs,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  const scrollToDivisions = (id: DivisionId) => {
    onSelectDivision(id);
    document.getElementById('divisions')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="relative overflow-hidden border-t border-blue-100/80 bg-gradient-to-b from-[#F2F7FF] via-white to-[#F8FBFF] pt-20 pb-12">
      {/* Subtle animated digital background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 h-80 w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-300/15 via-cyan-300/15 to-violet-300/15 blur-3xl animate-breathe-glow"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Block */}
          <div className="lg:col-span-4">
            <BrandMark showTagline />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-600">
              Software, automation, smart home and AI, designed around people.
            </p>
          </div>

          {/* Company Navigation */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold tracking-wide text-slate-900 uppercase">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <a href="#about" className="transition-colors hover:text-blue-700">
                  About Us
                </a>
              </li>
              <li>
                <a href="#divisions" className="transition-colors hover:text-blue-700">
                  Our Divisions
                </a>
              </li>
              <li>
                <a href="#products" className="transition-colors hover:text-blue-700">
                  Our Products
                </a>
              </li>
              <li>
                <a href="#insights" className="transition-colors hover:text-blue-700">
                  Insights
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onContactUs}
                  className="transition-colors hover:text-blue-700"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Five Divisions */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold tracking-wide text-slate-900 uppercase">
              Divisions
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              {DIVISIONS.map((div) => (
                <li key={div.id}>
                  <button
                    type="button"
                    onClick={() => scrollToDivisions(div.id)}
                    className="text-left transition-colors hover:text-blue-700"
                  >
                    {div.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Customers */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold tracking-wide text-slate-900 uppercase">
              Customers
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              {[
                'Customer Portal',
                'Support Center',
                'FAQs',
                'Privacy Policy',
                'Terms & Conditions',
              ].map((item) => (
                <li key={item}>
                  <a
                    href={`#${item.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    onClick={(e) => e.preventDefault()}
                    className="transition-colors hover:text-blue-700"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Newsletter */}
        <div className="liquid-glass-subtle mt-14 grid grid-cols-1 items-center gap-8 rounded-[1.75rem] p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h3 className="font-display text-lg font-bold text-slate-900">
              AMRIX Tech
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Technology That Fits Your Life.
            </p>
          </div>

          <div className="lg:col-span-7">
            {!subscribed ? (
              <form
                onSubmit={handleSubscribe}
                className="flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="flex-1 rounded-full border border-slate-200/90 bg-white/95 px-5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02]"
                >
                  Subscribe
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2.5 rounded-2xl bg-blue-50/90 px-5 py-3.5 text-sm font-medium text-blue-800">
                <CheckCircle2 className="h-5 w-5 text-blue-600" />
                <span>Subscribed.</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200/70 pt-8 text-center text-xs text-slate-500 sm:text-left">
          <p>© AMRIX Tech. Official social links and contact details will be added here.</p>
        </div>
      </div>
    </footer>
  );
};
