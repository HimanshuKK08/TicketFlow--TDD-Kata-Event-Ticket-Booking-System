import { useEffect, useRef } from 'react';

export function FarewellModal({ isOpen, onFindAnother, onClose }) {
  const buttonRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    buttonRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll('button');
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-brand/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Booking cancelled"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md bg-surface rounded-2xl border border-indigo-brand/15 p-8 text-center shadow-2xl"
      >
        <div
          aria-hidden="true"
          className="mx-auto w-16 h-16 rounded-full bg-indigo-brand text-white flex items-center justify-center text-3xl"
        >
          😢
        </div>

        <h2 className="mt-5 text-2xl font-bold font-display text-indigo-brand">
          We&apos;ll miss you there. Your seats have been released.
        </h2>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            ref={buttonRef}
            type="button"
            onClick={onFindAnother}
            className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-xl bg-indigo-brand text-white hover:bg-indigo-brand/90"
          >
            Find another event
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 text-sm font-semibold rounded-xl bg-base text-indigo-brand border border-indigo-brand/20 hover:bg-indigo-brand/5"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
