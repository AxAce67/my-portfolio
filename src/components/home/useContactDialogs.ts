import { useEffect, useRef, useState } from 'react';
import type { SubmitState } from './useContactForm';

export const SUCCESS_MODAL_MS = 5000;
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

export function useContactDialogs(
  isPreviewOpen: boolean,
  setIsPreviewOpen: (open: boolean) => void,
  isSubmitting: boolean,
  submitState: SubmitState,
  setSubmitState: (state: SubmitState) => void,
) {
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const previewDialogRef = useRef<HTMLDivElement | null>(null);
  const successDialogRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (submitState === 'success') {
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
  }, [showSuccessModal, setSubmitState]);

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
  }, [isPreviewOpen, isSubmitting, showSuccessModal, setSubmitState, setIsPreviewOpen]);

  const closeSuccessModal = () => {
    setShowSuccessModal(false);
    setSubmitState('idle');
  };

  return { previewDialogRef, successDialogRef, showSuccessModal, closeSuccessModal };
}
