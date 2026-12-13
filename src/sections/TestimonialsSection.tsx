import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquareQuote } from 'lucide-react';
import { BorderGlow } from '../components/BorderGlow';

interface TestimonialsSectionProps {
  onStartProject?: () => void;
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = () => {
  return (
    <section
      id="testimonials"
      className="relative overflow-hidden bg-gradient-to-b from-[#F2F7FF] to-white py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow-badge text-blue-600">
            Customer Testimonials
          </span>
          <h2 className="mt-3 font-display text-slate-900">
            What customers <span className="text-gradient-amrix">say.</span>
          </h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="mx-auto mt-12 max-w-2xl"
        >
          <BorderGlow borderRadius={32} contentClassName="p-8 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <MessageSquareQuote className="h-7 w-7" />
            </div>

            <h3 className="mt-5 font-display text-2xl font-bold text-slate-900">
              No reviews yet
            </h3>
            <p className="section-intro mx-auto mt-3 text-base leading-relaxed">
              We only publish genuine customer feedback. Stories from our first
              projects will appear here.
            </p>
          </BorderGlow>
        </motion.div>
      </div>
    </section>
  );
};
