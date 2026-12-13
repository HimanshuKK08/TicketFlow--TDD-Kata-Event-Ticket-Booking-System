import { formatDateTime } from '../../utils/formatters';
import {
  formatCategoryLabel,
  formatPrice,
  getBookButtonState,
  isLowSeats,
} from '../../utils/eventLogic';
import { CategoryIcon } from './CategoryIcon';

export function EventCard({ event, onBook }) {
  const { disabled, label } = getBookButtonState(event);
  const lowSeats = isLowSeats(event);
  const pctAvailable =
    event.totalSeats > 0
      ? Math.max(0, Math.min(100, (event.availableSeats / event.totalSeats) * 100))
      : 0;

  return (
    <article className="bg-surface border border-indigo-brand/15 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm">
      {/* Indigo Card Top */}
      <div className="bg-indigo-brand text-white p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-white/80">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CategoryIcon category={event.category} className="w-4 h-4 text-rose-brand" />
            {formatCategoryLabel(event.category)}
          </span>
          {lowSeats && (
            <span className="px-2 py-0.5 rounded-full bg-rose-brand text-white font-semibold tabular-nums">
              Only {event.availableSeats} left
            </span>
          )}
        </div>
        <h3 className="mt-2 text-xl font-bold leading-snug font-display line-clamp-2">
          {event.name}
        </h3>
      </div>

      {/* Perforated Divider with Two Side Notches */}
      <div className="relative flex items-center bg-surface">
        <span
          aria-hidden="true"
          className="w-4 h-4 rounded-full bg-base border-r border-indigo-brand/15 -ml-2 shrink-0"
        />
        <div className="w-full border-t-2 border-dashed border-indigo-brand/15" />
        <span
          aria-hidden="true"
          className="w-4 h-4 rounded-full bg-base border-l border-indigo-brand/15 -mr-2 shrink-0"
        />
      </div>

      {/* Ticket Stub Body */}
      <div className="p-5 pt-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2 text-sm text-indigo-brand/80">
          <p className="font-medium text-indigo-brand">
            {formatDateTime(event.startDateTime)}
          </p>
          <p className="truncate">{event.venue}</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-indigo-brand tabular-nums">
              {formatPrice(event.ticketPrice)}
            </span>
            <span className="text-xs font-medium text-indigo-brand/70 tabular-nums">
              {event.availableSeats} / {event.totalSeats} seats
            </span>
          </div>

          <div className="w-full h-1.5 bg-indigo-brand/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                lowSeats ? 'bg-rose-brand' : 'bg-indigo-brand'
              }`}
              style={{ width: `${pctAvailable}%` }}
            />
          </div>

          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={disabled}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-xl bg-rose-brand text-white hover:bg-rose-brand/90 disabled:bg-indigo-brand/10 disabled:text-indigo-brand/45 disabled:cursor-not-allowed transition-colors"
          >
            {label}
          </button>
        </div>
      </div>
    </article>
  );
}
