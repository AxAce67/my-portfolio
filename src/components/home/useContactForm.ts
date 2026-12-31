import { useLocale } from '@/hooks/useLocale';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useTurnstile } from './useTurnstile';

export type SubmitState = 'idle' | 'success' | 'error' | 'turnstile';

export function useContactForm() {
  const locale = useLocale();
  const [messageLength, setMessageLength] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<{
    name: string;
    email: string;
    subject: string;
    message: string;
    token: string;
    honeypot: string;
  } | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const { sectionRef, turnstileSiteKey, shouldLoadTurnstile, turnstileToken, resetTurnstile } =
    useTurnstile(setSubmitState);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isPreviewOpen) return;

    setSubmitState('idle');

    const form = event.currentTarget;
    formRef.current = form;
    const formData = new FormData(form);
    const honeypot = String(formData.get('_gotcha') ?? '').trim();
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

    setPendingPayload({ name, email, subject, message, token, honeypot });
    setIsPreviewOpen(true);
  };

  async function confirmSubmit() {
    if (!pendingPayload || isSubmitting) return;
    const { honeypot, ...fields } = pendingPayload;
    setIsSubmitting(true);
    try {
      // A filled honeypot shows the success UI without sending anything.
      if (!honeypot) {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...fields, locale }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.ok) {
          setSubmitState(result?.error === 'turnstile' ? 'turnstile' : 'error');
          return;
        }
      }
      formRef.current?.reset();
      setMessageLength(0);
      setSubmitState('success');
    } catch {
      setSubmitState('error');
    } finally {
      setIsSubmitting(false);
      setIsPreviewOpen(false);
      setPendingPayload(null);
      resetTurnstile();
    }
  }

  return {
    formRef, sectionRef, messageLength, setMessageLength, isSubmitting, submitState, setSubmitState,
    isPreviewOpen, setIsPreviewOpen, pendingPayload, handleSubmit, confirmSubmit,
    turnstileSiteKey, shouldLoadTurnstile,
  };
}
