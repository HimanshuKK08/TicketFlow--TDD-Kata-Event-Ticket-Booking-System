import { useEffect, useState } from 'react';
import { bookEventTickets } from '../../services/bookingService';
import { Alert } from '../common/Alert';
import { formatDateTime } from '../../utils/formatters';
import {
  formatCategoryLabel,
  formatPrice,
  getCategoryVisuals,
} from '../../utils/eventLogic';
import { CategoryIcon } from './CategoryIcon';

export function BookTicketsModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!event) return undefined;
    setTickets(1);
    setError('');

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, submitting, onClose]);

  if (!event) return null;

  const maxSeats = Math.max(1, Number(event.availableSeats) || 1);
  const parsedTickets = Number(tickets);
  const isValidCount =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.availableSeats;

  const { gradientStyle, patternClass } = getCategoryVisuals(event.category);

  const decrement = () =>
    setTickets((prev) => Math.max(1, (Number(prev) || 1) - 1));

  const increment = () =>
    setTickets((prev) => Math.min(maxSeats, (Number(prev) || 1) + 1));

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (!/^\d+$/.test(raw)) return;
    const next = Number(raw);
    if (next < 1) {
      setTickets(1);
    } else if (next > maxSeats) {
      setTickets(maxSeats);
    } else {
      setTickets(next);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setError('Please enter a positive whole number of tickets.');
      return;
    }

    if (parsedTickets > event.availableSeats) {
      setError(`Only ${event.availableSeats} seats are available.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await bookEventTickets(event.id, parsedTickets);
      onBooked(result.booking, event);
    } catch (err) {
      setError(err.message || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-stretch md:justify-end bg-indigo-brand/55 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Book tickets for ${event.name}`}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full md:max-w-md bg-surface text-indigo-brand rounded-t-2xl md:rounded-none md:rounded-l-2xl shadow-2xl flex flex-col max-h-[92vh] md:h-full md:max-h-full overflow-hidden animate-slide-in-right"
      >
        {/* Fixed Gradient Header */}
        <div
          style={{ backgroundImage: gradientStyle }}
          className="relative p-6 text-white shrink-0 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none ${patternClass}`}
          />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90">
                <CategoryIcon category={event.category} className="w-3.5 h-3.5" />
                {formatCategoryLabel(event.category)}
              </span>
              <h2 className="text-2xl font-bold font-display text-white mt-1 leading-tight">
                {event.name}
              </h2>
              {event.description && (
                <p className="mt-2 text-xs text-white/85 line-clamp-2">
                  {event.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close booking panel"
              className="w-8 h-8 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center text-sm shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Body: Details, Stepper, Total */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <dl className="p-4 rounded-xl bg-base border border-indigo-brand/10 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-indigo-brand/60">Event code</dt>
              <dd className="font-mono font-semibold text-indigo-brand">
                Event code: {event.eventCode}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-indigo-brand/60">Venue</dt>
              <dd className="font-medium text-right">{event.venue}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-indigo-brand/60">Starts</dt>
              <dd className="text-right">
                {formatDateTime(event.startDateTime)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-indigo-brand/60">Ends</dt>
              <dd className="text-right">
                {formatDateTime(event.endDateTime)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-indigo-brand/60">Price per ticket</dt>
              <dd className="font-semibold tabular-nums">
                {formatPrice(event.ticketPrice)}
              </dd>
            </div>
          </dl>

          <div>
            <label
              htmlFor="book-ticket-count"
              className="block text-sm font-semibold text-indigo-brand mb-2"
            >
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={decrement}
                disabled={submitting || parsedTickets <= 1}
                aria-label="Decrease tickets"
                className="w-11 h-11 rounded-xl border border-indigo-brand/20 bg-base text-indigo-brand font-bold text-xl hover:bg-indigo-brand/5 active:scale-95 disabled:opacity-40 transition-all"
              >
                −
              </button>
              <input
                id="book-ticket-count"
                type="number"
                min={1}
                max={event.availableSeats}
                step={1}
                value={tickets}
                onChange={handleInputChange}
                className="flex-1 text-center px-3 py-2 border border-indigo-brand/20 rounded-xl bg-base text-indigo-brand text-[28px] font-bold leading-none tabular-nums"
              />
              <button
                type="button"
                onClick={increment}
                disabled={submitting || parsedTickets >= event.availableSeats}
                aria-label="Increase tickets"
                className="w-11 h-11 rounded-xl border border-indigo-brand/20 bg-base text-indigo-brand font-bold text-xl hover:bg-indigo-brand/5 active:scale-95 disabled:opacity-40 transition-all"
              >
                +
              </button>
            </div>
            <p className="mt-1.5 text-xs font-medium text-indigo-brand/65 text-center tabular-nums">
              Max {event.availableSeats} available
            </p>
          </div>

          <div className="flex justify-between items-center text-base font-bold text-indigo-brand bg-base p-4 rounded-xl border border-indigo-brand/15">
            <span>Total</span>
            <span
              key={parsedTickets}
              className="tabular-nums text-2xl font-display text-indigo-brand animate-total-pop"
            >
              {isValidCount
                ? formatPrice(parsedTickets * event.ticketPrice)
                : '—'}
            </span>
          </div>

          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>

        {/* Fixed Footer Actions */}
        <div className="p-5 border-t border-indigo-brand/10 bg-surface shrink-0 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-3 text-sm font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-xl hover:bg-indigo-brand/5 active:scale-[0.98] disabled:opacity-50 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-rose-brand rounded-xl hover:bg-rose-brand/90 active:scale-[0.98] disabled:opacity-50 transition-all"
          >
            {submitting ? 'Booking...' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </div>
  );
}
