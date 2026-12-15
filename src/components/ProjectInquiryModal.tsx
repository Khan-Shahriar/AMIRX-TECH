import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Send, Sparkles, X } from 'lucide-react';
import { isApiConfigured } from '../config/env';
import { DIVISIONS, type DivisionId } from '../data/homepage';
import { platformApi } from '../lib/platformApi';

interface ProjectInquiryModalProps {
  isOpen: boolean;
  initialMode?: 'project' | 'contact';
  initialDivisionId?: DivisionId;
  initialService?: string;
  onClose: () => void;
}

interface InquiryDialogBodyProps {
  initialMode: 'project' | 'contact';
  initialDivisionId?: DivisionId;
  initialService?: string;
  onClose: () => void;
}

const InquiryDialogBody: React.FC<InquiryDialogBodyProps> = ({
  initialMode,
  initialDivisionId,
  initialService,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [division, setDivision] = useState<DivisionId>(
    initialDivisionId ?? DIVISIONS[0].id
  );
  const [summary, setSummary] = useState(
    initialService ? `I’m interested in ${initialService}. ` : ''
  );
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [storedLive, setStoredLive] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    nameInputRef.current?.focus();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!isApiConfigured()) {
      setStoredLive(false);
      setSubmitted(true);
      return;
    }

    setSubmitting(true);
    try {
      await platformApi.submitInquiry({
        name,
        email,
        divisionSlug: initialMode === 'project' ? division : undefined,
        serviceTitle: initialService,
        summary,
      });
      setStoredLive(true);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit inquiry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-inquiry-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/25 backdrop-blur-sm"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="liquid-glass relative z-10 w-full max-w-lg rounded-3xl p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-slate-500 transition-colors hover:bg-blue-50 hover:text-slate-900"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {!submitted ? (
          <>
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                {initialMode === 'project' ? 'Request a Quote' : 'Contact Us'}
              </span>
              <h2
                id="project-inquiry-title"
                className="mt-3 font-display text-2xl font-bold text-slate-900"
              >
                {initialMode === 'project'
                  ? 'Tell Us About Your Project'
                  : 'How Can We Help?'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {initialMode === 'project'
                  ? 'Share what you’d like to build, and our team will follow up with next steps and an estimate.'
                  : 'Have a question about our divisions, products, or support? Send us a message and we’ll respond promptly.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="inquiry-name"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600"
                >
                  Your Name
                </label>
                <input
                  ref={nameInputRef}
                  id="inquiry-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/85 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="inquiry-email"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600"
                >
                  Email Address
                </label>
                <input
                  id="inquiry-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/85 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {initialMode === 'project' && (
                <div>
                  <label
                    htmlFor="inquiry-division"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600"
                  >
                    Primary Division
                  </label>
                  <select
                    id="inquiry-division"
                    value={division}
                    onChange={(e) => setDivision(e.target.value as DivisionId)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/85 px-4 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="inquiry-summary"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600"
                >
                  {initialMode === 'project' ? 'Project Overview' : 'Your Message'}
                </label>
                <textarea
                  id="inquiry-summary"
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder={
                    initialMode === 'project'
                      ? 'Tell us about your goals, timeline, or idea...'
                      : 'How can we help you?'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/85 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {submitError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-amrix px-6 py-3 text-[15px] font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:shadow-blue-600/30 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting
                  ? 'Sending…'
                  : isApiConfigured()
                    ? initialMode === 'project'
                      ? 'Submit Inquiry'
                      : 'Send Message'
                    : initialMode === 'project'
                      ? 'Submit Project Inquiry'
                      : 'Send Message'}
              </button>
            </form>
          </>
        ) : (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold text-slate-900">
              {storedLive
                ? 'Inquiry Received'
                : initialMode === 'project'
                  ? 'Inquiry Preview'
                  : 'Message Preview'}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {storedLive
                ? `Thank you, ${name || 'there'}. Your inquiry has been received by AMRIX Tech.`
                : `Thank you, ${name || 'there'}. This is a preview only—your details have not been sent or stored. The form must be connected to the AMRIX Tech backend before live submissions can be accepted.`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Return to Homepage
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export const ProjectInquiryModal: React.FC<ProjectInquiryModalProps> = ({
  isOpen,
  initialMode = 'project',
  initialDivisionId,
  initialService,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <InquiryDialogBody
          key={`${initialMode}-${initialDivisionId ?? 'default'}-${initialService ?? 'none'}`}
          initialMode={initialMode}
          initialDivisionId={initialDivisionId}
          initialService={initialService}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
};
