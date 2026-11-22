'use client';

import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Send, Lock, ShieldCheck } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { ContactMethods } from '@/components/home/ContactMethods';

const SUCCESS_MODAL_MS = 5000;
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true',
  );
}

export default function ContactSection() {
  const t = useTranslations('Contact');
  const locale = useLocale();
  const [messageLength, setMessageLength] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<'idle' | 'success' | 'error' | 'turnstile'>('idle');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successRunId, setSuccessRunId] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<{
    name: string;
    email: string;
    subject: string;
    message: string;
    token: string;
    honeypot: string;
    elapsedMs: number;
  } | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const mountedAtRef = useRef(Date.now());
  const sectionRef = useRef<HTMLElement | null>(null);
  const previewDialogRef = useRef<HTMLDivElement | null>(null);
  const successDialogRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedElementRef = useRef<HTMLElement | null>(null);
  const [shouldLoadTurnstile, setShouldLoadTurnstile] = useState(false);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadTurnstile(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.onTurnstileSuccess = (token: string) => {
      setTurnstileToken(token);
      setSubmitState('idle');
    };
    window.onTurnstileExpired = () => {
      setTurnstileToken('');
      setSubmitState('turnstile');
    };
    window.onTurnstileError = () => {
      setTurnstileToken('');
      setSubmitState('turnstile');
    };

    return () => {
      delete window.onTurnstileSuccess;
      delete window.onTurnstileExpired;
      delete window.onTurnstileError;
    };
  }, []);

  useEffect(() => {
    if (submitState === 'success') {
      setSuccessRunId((prev) => prev + 1);
      setShowSuccessModal(true);
    }
  }, [submitState]);

  useEffect(() => {
    if (!showSuccessModal) return;
    const timerId = window.setTimeout(() => {
      setShowSuccessModal(false);
      setSubmitState('idle');
    }, SUCCESS_MODAL_MS);
    return () => window.clearTimeout(timerId);
  }, [showSuccessModal]);

  useEffect(() => {
    const dialog = isPreviewOpen ? previewDialogRef.current : showSuccessModal ? successDialogRef.current : null;
    if (!dialog) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    lastFocusedElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';

    const focusableElements = getFocusableElements(dialog);
    (focusableElements[0] ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isPreviewOpen && !isSubmitting) {
          event.preventDefault();
          setIsPreviewOpen(false);
        } else if (showSuccessModal) {
          event.preventDefault();
          setShowSuccessModal(false);
          setSubmitState('idle');
        }
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const currentFocusable = getFocusableElements(dialog);
      if (currentFocusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = currentFocusable[0];
      const last = currentFocusable[currentFocusable.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      lastFocusedElementRef.current?.focus();
      lastFocusedElementRef.current = null;
    };
  }, [isPreviewOpen, isSubmitting, showSuccessModal]);

  const closeSuccessModal = () => {
    setShowSuccessModal(false);
    setSubmitState('idle');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isPreviewOpen) return;

    setSubmitState('idle');

    const form = event.currentTarget;
    formRef.current = form;
    const formData = new FormData(form);
    const honeypot = String(formData.get('_gotcha') ?? '').trim();
    const elapsedMs = Date.now() - mountedAtRef.current;
    const name = String(formData.get('name') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const subject = String(formData.get('subject') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();
    const token = String(formData.get('cf-turnstile-response') ?? turnstileToken ?? '').trim();

    if (!name || !subject || !message) {
      setSubmitState('error');
      return;
    }

    if (!turnstileSiteKey || !token) {
      setSubmitState('turnstile');
      return;
    }

    setPendingPayload({ name, email, subject, message, token, honeypot, elapsedMs });
    setIsPreviewOpen(true);
  };

  const confirmSubmit = async () => {
    if (!pendingPayload) return;

    // Honeypot tripped — pretend it worked without actually sending anything.
    if (pendingPayload.honeypot) {
      formRef.current?.reset();
      setMessageLength(0);
      window.turnstile?.reset();
      setTurnstileToken('');
      setSubmitState('success');
      setIsPreviewOpen(false);
      setPendingPayload(null);
      return;
    }

    setIsSubmitting(true);
    setSubmitState('idle');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: pendingPayload.name,
          email: pendingPayload.email,
          subject: pendingPayload.subject,
          message: pendingPayload.message,
          token: pendingPayload.token,
          locale,
        }),
      });

      const result = await response.json().catch(() => null);

      if (response.ok && result?.ok) {
        formRef.current?.reset();
        setMessageLength(0);
        window.turnstile?.reset();
        setTurnstileToken('');
        setSubmitState('success');
        setIsPreviewOpen(false);
        setPendingPayload(null);
      } else {
        // A Turnstile token is single-use, so a fresh check is needed
        // before the next attempt.
        window.turnstile?.reset();
        setTurnstileToken('');
        setIsPreviewOpen(false);
        setSubmitState(result?.error === 'turnstile' ? 'turnstile' : 'error');
      }
    } catch {
      window.turnstile?.reset();
      setTurnstileToken('');
      setIsPreviewOpen(false);
      setSubmitState('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" ref={sectionRef} className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {turnstileSiteKey && shouldLoadTurnstile ? (
          <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
        ) : null}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
          <div className="flex flex-col">
            <ScrollReveal delay={0.1}>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2 sm:mb-3">{t('heading')}</h2>
              <p className="text-sm text-muted-foreground mb-5 sm:mb-6">{t('description')}</p>
            </ScrollReveal>

            <ContactMethods className="lg:grid-cols-1" thirdMethod="email" />

            {/* small print at the bottom of the column: where the form goes */}
            <ul className="mt-6 space-y-1.5 text-[12px] text-muted-foreground lg:mt-auto">
              <li className="flex items-center gap-2"><Lock aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.5} />{t('privateNote')}</li>
              <li className="flex items-center gap-2"><ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.5} />{t('spamNote')}</li>
            </ul>
          </div>

          <div id="contact-form" className="bento-card bento-card--static scroll-mt-24 p-5 sm:p-8">
            <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
              <input
                type="text"
                name="_gotcha"
                maxLength={200}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
                    {t('name')}
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    maxLength={80}
                    placeholder={t('namePlaceholder')}
                    autoComplete="name"
                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm outline-none transition-[border-color,background-color,box-shadow] focus:border-border-hover focus:bg-transparent focus:ring-4 focus:ring-foreground/[0.06] placeholder:text-muted-foreground/40"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
                    {t('email')}
                    <span className="ml-1 text-muted-foreground/60">({t('optional')})</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    maxLength={320}
                    placeholder={t('emailPlaceholder')}
                    autoComplete="email"
                    inputMode="email"
                    spellCheck={false}
                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm outline-none transition-[border-color,background-color,box-shadow] focus:border-border-hover focus:bg-transparent focus:ring-4 focus:ring-foreground/[0.06] placeholder:text-muted-foreground/40"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
                  {t('subject')}
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  maxLength={160}
                  placeholder={t('subjectPlaceholder')}
                  autoComplete="off"
                  className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm outline-none transition-[border-color,background-color,box-shadow] focus:border-border-hover focus:bg-transparent focus:ring-4 focus:ring-foreground/[0.06] placeholder:text-muted-foreground/40"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
                  {t('message')}
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={5}
                  maxLength={5000}
                  placeholder={t('messagePlaceholder')}
                  autoComplete="off"
                  className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm outline-none transition-[border-color,background-color,box-shadow] focus:border-border-hover focus:bg-transparent focus:ring-4 focus:ring-foreground/[0.06] resize-none placeholder:text-muted-foreground/40"
                  onChange={(event) => setMessageLength(event.target.value.length)}
                />
                <p className="mt-1.5 text-right text-[11px] font-mono tabular-nums text-muted-foreground/70">{messageLength} / 5000</p>
              </div>

              {turnstileSiteKey && shouldLoadTurnstile ? (
                <div
                  className="cf-turnstile"
                  data-sitekey={turnstileSiteKey}
                  data-callback="onTurnstileSuccess"
                  data-expired-callback="onTurnstileExpired"
                  data-error-callback="onTurnstileError"
                />
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting || !turnstileSiteKey || !shouldLoadTurnstile}
                className="btn-primary w-full mt-2 flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
                {isSubmitting ? t('sending') : t('preview')}
              </button>
              <div aria-live="polite" className="min-h-6">
                {submitState === 'turnstile' && <p className="text-sm text-amber-500">{t('turnstileRequired')}</p>}
                {submitState === 'error' && <p className="text-sm text-red-500">{t('error')}</p>}
              </div>
            </form>
          </div>
        </div>

        {isPreviewOpen && pendingPayload ? (
          <div
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center px-4"
            onClick={(event) => {
              if (event.target === event.currentTarget && !isSubmitting) {
                setIsPreviewOpen(false);
              }
            }}
          >
            <div
              ref={previewDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="contact-preview-title"
              aria-describedby="contact-preview-description"
              tabIndex={-1}
              className="w-full max-w-lg max-h-[calc(100svh-2rem)] overflow-y-auto rounded-xl border border-border bg-card p-5 sm:p-6 shadow-2xl"
            >
              <h3 id="contact-preview-title" className="text-lg font-semibold tracking-tight mb-4">{t('previewTitle')}</h3>
              <p id="contact-preview-description" className="text-xs font-mono text-muted-foreground mb-4">{t('previewDescription')}</p>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('name')}</p>
                  <p>{pendingPayload.name}</p>
                </div>
                {pendingPayload.email ? (
                  <div>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('email')}</p>
                    <p>{pendingPayload.email}</p>
                  </div>
                ) : null}
                <div>
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('subject')}</p>
                  <p>{pendingPayload.subject}</p>
                </div>
                <div>
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('message')}</p>
                  <p className="whitespace-pre-wrap leading-relaxed">{pendingPayload.message}</p>
                </div>
              </div>
              <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button type="button" className="btn-outline" onClick={() => setIsPreviewOpen(false)} disabled={isSubmitting}>
                  {t('backToEdit')}
                </button>
                <button type="button" className="btn-primary" onClick={confirmSubmit} disabled={isSubmitting}>
                  {isSubmitting ? t('sending') : t('confirmSend')}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {showSuccessModal ? (
          <div
            className="fixed inset-0 z-60 bg-background/75 backdrop-blur-xs flex items-center justify-center px-4"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                closeSuccessModal();
              }
            }}
          >
            <div
              ref={successDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="contact-success-title"
              aria-describedby="contact-success-description"
              tabIndex={-1}
              className="w-full max-w-sm max-h-[calc(100svh-2rem)] overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-2xl contact-success-modal"
            >
              <div className="mx-auto mb-4 h-14 w-14 rounded-full border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center contact-success-icon">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" strokeWidth={1.6} />
              </div>
              <h3 id="contact-success-title" className="text-lg font-semibold tracking-tight text-center">{t('successTitle')}</h3>
              <p id="contact-success-description" className="mt-2 text-sm text-muted-foreground text-center">{t('success')}</p>
              <p className="mt-1 text-[11px] font-mono text-muted-foreground text-center">{t('successAutoClose')}</p>

              <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                  key={successRunId}
                  className="h-full success-countdown-bar"
                  style={{ animationDuration: `${SUCCESS_MODAL_MS}ms` }}
                />
              </div>

              <button type="button" className="btn-outline w-full mt-4" onClick={closeSuccessModal}>
                {t('close')}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
