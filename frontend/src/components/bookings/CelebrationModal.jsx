import { useEffect, useRef } from 'react';
import { formatPrice } from '../../utils/eventLogic';

const CONFETTI_PIECES = [
  { tx: '-64px', ty: '-52px', rot: '140deg', color: 'bg-rose-brand' },
  { tx: '68px', ty: '-48px', rot: '-120deg', color: 'bg-indigo-brand' },
  { tx: '-42px', ty: '-74px', rot: '90deg', color: 'bg-base border border-indigo-brand/30' },
  { tx: '40px', ty: '-78px', rot: '-90deg', color: 'bg-rose-brand' },
  { tx: '-76px', ty: '-12px', rot: '200deg', color: 'bg-indigo-brand' },
  { tx: '78px', ty: '-14px', rot: '-180deg', color: 'bg-rose-brand' },
  { tx: '-20px', ty: '-84px', rot: '60deg', color: 'bg-indigo-brand' },
  { tx: '18px', ty: '-82px', rot: '-60deg', color: 'bg-base border border-rose-brand' },
];

export function CelebrationModal({
  booking,
  eventName,
  onViewBookings,
  onKeepExploring,
}) {
  const primaryRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!booking) return undefined;
    primaryRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onKeepExploring();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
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
  }, [booking, onKeepExploring]);

  if (!booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-brand/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Booking confirmed"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md bg-surface rounded-2xl border border-indigo-brand/15 p-8 text-center shadow-2xl"
      >
        {/* Rose circle + self-drawing tick + 3-colour confetti */}
        <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              style={{
                '--tx': piece.tx,
                '--ty': piece.ty,
                '--rot': piece.rot,
              }}
              className={`absolute w-2.5 h-2.5 rounded-sm animate-confetti ${piece.color}`}
            />
          ))}
          <div className="relative z-10 w-16 h-16 rounded-full bg-rose-brand flex items-center justify-center text-white shadow-md">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-8 h-8"
            >
              <path d="M5 13l4 4L19 7" className="animate-draw-tick" />
            </svg>
          </div>
        </div>

        <h2 className="mt-5 text-2xl font-bold font-display text-indigo-brand">
          You&apos;re in! 🎉 We&apos;ll be happy to have you.
        </h2>

        <div className="mt-4 p-4 rounded-xl bg-base border border-indigo-brand/10 text-sm space-y-1 text-indigo-brand">
          <p className="font-semibold">
            {eventName || booking.eventSnapshot?.name}
          </p>
          <p className="tabular-nums text-indigo-brand/80">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} &middot;{' '}
            <strong className="text-indigo-brand">
              {formatPrice(booking.totalAmount)}
            </strong>
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            ref={primaryRef}
            type="button"
            onClick={onViewBookings}
            className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-xl bg-rose-brand text-white hover:bg-rose-brand/90"
          >
            View my bookings
          </button>
          <button
            type="button"
            onClick={onKeepExploring}
            className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-xl bg-base text-indigo-brand border border-indigo-brand/20 hover:bg-indigo-brand/5"
          >
            Keep exploring
          </button>
        </div>
      </div>
    </div>
  );
}
