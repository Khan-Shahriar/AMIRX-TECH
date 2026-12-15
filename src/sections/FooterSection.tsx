import React from 'react';
import { BrandMark } from '../components/BrandMark';
import { DIVISIONS, type DivisionId } from '../data/homepage';

interface FooterSectionProps {
  onSelectDivision: (id: DivisionId) => void;
  onContactUs: () => void;
}

const CURRENT_YEAR = new Date().getFullYear();

export const FooterSection: React.FC<FooterSectionProps> = ({
  onSelectDivision,
  onContactUs,
}) => {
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
            <BrandMark
              showTagline
              imgClassName="h-7 w-auto select-none object-contain sm:h-8"
            />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-600">
              Custom software, personal apps, automation, smart home, and
              AI—engineered for everyday life.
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
          <div className="lg:col-span-4">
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
        </div>

        <div className="mt-10 border-t border-slate-200/70 pt-8 text-center text-xs text-slate-500 sm:text-left">
          <p>© {CURRENT_YEAR} AMRIX Tech. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
