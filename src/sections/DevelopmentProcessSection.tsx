import React from 'react';
import { DEVELOPMENT_PROCESS } from '../data/homepage';
import { ProcessPipeline } from '../components/ProcessPipeline';

export const DevelopmentProcessSection: React.FC = () => {
  return (
    <section
      id="process"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F7FAFF] to-[#F2F7FF] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow-badge text-violet-600">
            HOW WE WORK
          </span>
          <h2 className="mt-3 font-display text-slate-900">
            From first conversation{' '}
            <span className="text-gradient-amrix">to long-term support.</span>
          </h2>
        </div>

        {/* Interactive Pipeline Workflow Graph */}
        <div className="relative mt-14">
          <ProcessPipeline stages={DEVELOPMENT_PROCESS} />
        </div>
      </div>
    </section>
  );
};
