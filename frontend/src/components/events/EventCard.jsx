import {
  formatCategoryLabel,
  formatPrice,
  getBookButtonState,
  getCalendarTileParts,
  getCategoryVisuals,
  getSeatBarInfo,
} from '../../utils/eventLogic';
import { CategoryIcon } from './CategoryIcon';

export function EventCard({ event, onBook, index = 0 }) {
  const { disabled, label } = getBookButtonState(event);
  const { bookedPct, label: seatLabel, isFillingFast } = getSeatBarInfo(event);
  const { gradientStyle, patternClass } = getCategoryVisuals(event.category);
  const { day, month, weekdayTime } = getCalendarTileParts(event.startDateTime);
  const staggerDelay = index < 8 ? `${index * 45}ms` : '0ms';

  return (
    <article
      style={{ animationDelay: staggerDelay }}
      className="group animate-card-rise bg-surface border border-indigo-brand/15 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
    >
      {/* Fixed-Height Gradient Top */}
      <div
        style={{ backgroundImage: gradientStyle }}
        className="relative h-[150px] p-5 text-white flex flex-col justify-between overflow-hidden"
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none ${patternClass}`}
        />

        {/* Large Faded Category Icon in Bottom-Right */}
        <CategoryIcon
          category={event.category}
          className="w-24 h-24 text-white/15 absolute -right-3 -bottom-3 pointer-events-none group-hover:rotate-6 transition-transform duration-300"
        />

        <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white/95 drop-shadow-sm">
            <CategoryIcon category={event.category} className="w-3.5 h-3.5" />
            {formatCategoryLabel(event.category)}
          </span>
        </div>

        <h3 className="relative z-10 text-xl font-bold leading-snug font-display line-clamp-2 text-white drop-shadow-sm pr-8">
          {event.name}
        </h3>
      </div>

      {/* Body with Overlapping Calendar Tile */}
      <div className="relative px-5 pt-3 pb-4 flex-1 flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 text-sm text-indigo-brand/80 min-w-0">
            <p className="font-semibold text-indigo-brand">{weekdayTime}</p>
            <p className="inline-flex items-center gap-1.5 text-indigo-brand/75 truncate max-w-full">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="w-3.5 h-3.5 text-rose-brand shrink-0"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span className="truncate">{event.venue}</span>
            </p>
          </div>

          {/* White Calendar Tile Overlapping Gradient & Body */}
          <div className="-mt-8 relative z-10 shrink-0 w-12 rounded-xl bg-white border border-indigo-brand/15 shadow-md py-1.5 text-center">
            <p className="text-lg font-extrabold font-display leading-none text-indigo-brand tabular-nums">
              {day}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-brand mt-0.5">
              {month}
            </p>
          </div>
        </div>

        <p className="text-2xl font-extrabold font-display text-indigo-brand tabular-nums">
          {formatPrice(event.ticketPrice)}
        </p>
      </div>

      {/* Perforated Divider with Two Visible Side Notches */}
      <div className="relative flex items-center bg-surface">
        <span
          aria-hidden="true"
          className="w-5 h-5 rounded-full bg-base border-r border-indigo-brand/15 -ml-2.5 shrink-0"
        />
        <div className="w-full border-t-2 border-dashed border-indigo-brand/15" />
        <span
          aria-hidden="true"
          className="w-5 h-5 rounded-full bg-base border-l border-indigo-brand/15 -mr-2.5 shrink-0"
        />
      </div>

      {/* Ticket Stub Footer: Seats Booked Bar + CTA */}
      <div className="p-5 pt-3 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
            <span
              className={
                seatLabel === 'Sold out' || isFillingFast
                  ? 'text-rose-brand'
                  : 'text-indigo-brand/75'
              }
            >
              {seatLabel}
            </span>
            {isFillingFast && (
              <span className="text-rose-brand">Filling fast</span>
            )}
          </div>
          <div className="w-full h-1.5 bg-indigo-brand/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-rose-brand transition-all duration-300"
              style={{ width: `${bookedPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onBook(event)}
          disabled={disabled}
          className="w-full py-2.5 px-4 text-sm font-semibold rounded-xl bg-rose-brand text-white hover:bg-rose-brand/90 active:scale-[0.98] disabled:bg-indigo-brand/10 disabled:text-indigo-brand/45 disabled:cursor-not-allowed transition-all duration-150"
        >
          {label}
        </button>
      </div>
    </article>
  );
}
