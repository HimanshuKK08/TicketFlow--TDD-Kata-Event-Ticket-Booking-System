import { formatDateTime } from '../../utils/formatters';
import {
  formatCategoryLabel,
  formatPrice,
  getCancelEligibility,
} from '../../utils/eventLogic';
import { CategoryIcon } from '../events/CategoryIcon';

export function BookingCard({ booking, onCancelRequest }) {
  const snapshot = booking.eventSnapshot || {};
  const hasSnapshot = Boolean(snapshot.name);
  const isConfirmed = booking.status === 'confirmed';
  const canCancel = getCancelEligibility(booking);

  return (
    <article className="bg-surface border border-indigo-brand/15 rounded-2xl overflow-hidden flex flex-col sm:flex-row shadow-sm">
      {/* Left Ticket Body */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            {hasSnapshot ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-brand">
                  <CategoryIcon
                    category={snapshot.category}
                    className="w-3.5 h-3.5"
                  />
                  {formatCategoryLabel(snapshot.category)}
                </span>
                <h3 className="mt-1 text-xl font-bold font-display text-indigo-brand">
                  {snapshot.name}
                </h3>
              </>
            ) : (
              <h3 className="text-lg font-bold font-display text-indigo-brand/70">
                Event no longer available
              </h3>
            )}
          </div>
        </div>

        <div className="text-sm text-indigo-brand/75 space-y-1">
          <p>{snapshot.venue || 'Venue unavailable'}</p>
          <p className="font-medium text-indigo-brand">
            {formatDateTime(snapshot.startDateTime)}
          </p>
        </div>
      </div>

      {/* Horizontal Perforation on Mobile / Vertical Perforation on Desktop */}
      <div className="relative flex sm:flex-col items-center justify-center bg-surface">
        <span
          aria-hidden="true"
          className="w-4 h-4 rounded-full bg-base border border-indigo-brand/15 -ml-2 sm:ml-0 sm:-mt-2 shrink-0"
        />
        <div className="w-full h-0 sm:w-0 sm:h-full border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-indigo-brand/15" />
        <span
          aria-hidden="true"
          className="w-4 h-4 rounded-full bg-base border border-indigo-brand/15 -mr-2 sm:mr-0 sm:-mb-2 shrink-0"
        />
      </div>

      {/* Right Stub */}
      <div className="sm:w-64 p-5 sm:p-6 bg-indigo-brand/[0.02] flex flex-col justify-between gap-4">
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border capitalize ${
                isConfirmed
                  ? 'bg-indigo-brand text-white border-indigo-brand'
                  : 'bg-rose-brand/10 text-rose-brand border-rose-brand/30'
              }`}
            >
              {booking.status}
            </span>
            <span className="text-xs font-medium text-indigo-brand/70 tabular-nums">
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </span>
          </div>

          <div className="pt-1 flex items-baseline justify-between">
            <span className="text-xs text-indigo-brand/60">Total paid</span>
            <span className="text-lg font-bold text-indigo-brand tabular-nums">
              {formatPrice(booking.totalAmount)}
            </span>
          </div>

          <p className="text-xs text-indigo-brand/60">
            Booked {formatDateTime(booking.bookedAt)}
          </p>
        </div>

        {canCancel && (
          <button
            type="button"
            onClick={() => onCancelRequest(booking)}
            className="w-full py-2 px-3 text-xs font-semibold text-rose-brand bg-surface border border-rose-brand/40 rounded-xl hover:bg-rose-brand/5"
          >
            Cancel booking
          </button>
        )}
      </div>
    </article>
  );
}
