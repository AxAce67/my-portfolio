'use client';

import { useTranslations } from '@/hooks/useTranslations';
import { CheckCircle2, Send } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { contactLimits } from '@/lib/contact';
import { ContactMethods } from '@/components/home/ContactMethods';
import { useContactForm } from './useContactForm';
import { SUCCESS_MODAL_MS, useContactDialogs } from './useContactDialogs';

export default function ContactSection() {
  const t = useTranslations('Contact');
  const {
    formRef, sectionRef, messageLength, setMessageLength, isSubmitting, submitState, setSubmitState,
    isPreviewOpen, setIsPreviewOpen, pendingPayload, handleSubmit, confirmSubmit,
    turnstileSiteKey, shouldLoadTurnstile,
  } = useContactForm();
  const { previewDialogRef, successDialogRef, showSuccessModal, closeSuccessModal } =
    useContactDialogs(isPreviewOpen, setIsPreviewOpen, isSubmitting, submitState, setSubmitState);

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
                    maxLength={contactLimits.name}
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
                    maxLength={contactLimits.email}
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
                  maxLength={contactLimits.subject}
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
                  maxLength={contactLimits.message}
                  placeholder={t('messagePlaceholder')}
                  autoComplete="off"
                  className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm outline-none transition-[border-color,background-color,box-shadow] focus:border-border-hover focus:bg-transparent focus:ring-4 focus:ring-foreground/[0.06] resize-none placeholder:text-muted-foreground/40"
                  onChange={(event) => setMessageLength(event.target.value.length)}
                />
                <p className="mt-1.5 text-right text-[11px] font-mono tabular-nums text-muted-foreground/70">{messageLength} / {contactLimits.message}</p>
              </div>

              {/* keep the 73px slot from the start so the lazily loaded widget never pushes the page */}
              {turnstileSiteKey ? (
                <div className="min-h-[73px]">
                  {shouldLoadTurnstile ? (
                    <div
                      className="cf-turnstile"
                      data-sitekey={turnstileSiteKey}
                      data-callback="onTurnstileSuccess"
                      data-expired-callback="onTurnstileExpired"
                      data-error-callback="onTurnstileError"
                    />
                  ) : null}
                </div>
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
