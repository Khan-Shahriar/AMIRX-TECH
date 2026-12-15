import React from 'react';
import { motion } from 'framer-motion';
import {
  Cpu,
  HeartHandshake,
  Link2,
  Rocket,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { WHY_CHOOSE_ITEMS } from '../data/homepage';
import { BorderGlow } from '../components/BorderGlow';

const WHY_ICONS: Record<string, React.ReactNode> = {
  'human-centered': <UserCheck className="h-6 w-6 text-blue-600" />,
  'innovation-first': <Rocket className="h-6 w-6 text-cyan-600" />,
  'intelligent-automation': <Cpu className="h-6 w-6 text-violet-600" />,
  'connected-experiences': <Link2 className="h-6 w-6 text-blue-600" />,
  'scalable-solutions': <TrendingUp className="h-6 w-6 text-cyan-600" />,
  'customer-focused': <HeartHandshake className="h-6 w-6 text-violet-600" />,
};

export const WhyChooseSection: React.FC = () => {
  return (
    <section
      id="why-amrix"
      className="relative bg-gradient-to-b from-[#F1F7FF] to-white py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow-badge text-blue-600">
            WHY AMRIX TECH
          </span>
          <h2 className="mt-3 font-display text-slate-900">
            Built for real people,{' '}
            <span className="text-gradient-amrix">engineered for the future.</span>
          </h2>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_CHOOSE_ITEMS.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              whileHover={{ y: -4 }}
              className="group flex"
            >
              <BorderGlow
                borderRadius={28}
                className="w-full transition-shadow hover:shadow-[0_22px_50px_-16px_rgba(37,99,235,0.16)]"
                contentClassName="flex flex-1 flex-col p-7"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br from-blue-400/15 to-violet-400/15 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
                />

                {/* Custom 3D-styled glass icon container */}
                <div className="liquid-glass-orb flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105">
                  {WHY_ICONS[item.id]}
                </div>

                <h3 className="mt-6 font-display text-xl font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {item.description}
                </p>
              </BorderGlow>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
