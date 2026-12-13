import { useEffect, useRef, useState } from 'react';
import { bookEventTickets } from '../../services/bookingService';
import { Alert } from '../common/Alert';
import { formatDateTime } from '../../utils/formatters';
import { formatCategoryLabel, formatPrice } from '../../utils/eventLogic';

export function BookTicketsModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const panelRef = useRef(null);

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

  const parsedTickets = Number(tickets);
  const isValidCount =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.availableSeats;

  const decrement = () =>
    setTickets((prev) => Math.max(1, Number(prev) - 1 || 1));
  const increment = () =>
    setTickets((prev) =>
      Math.min(event.availableSeats, (Number(prev) || 0) + 1)
    );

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
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-indigo-brand/50"
      role="dialog"
      aria-modal="true"
      aria-label={`Book tickets for ${event.name}`}
    >
      <div
        ref={panelRef}
        className="w-full md:max-w-md bg-surface text-indigo-brand rounded-t-2xl md:rounded-none md:rounded-l-2xl border-t md:border-l border-indigo-brand/15 p-6 shadow-2xl flex flex-col justify-between max-h-[90vh] md:max-h-screen overflow-y-auto"
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-mono text-indigo-brand/60">
                Event ID: {event.eventCode}
              </span>
              <h2 className="text-2xl font-bold font-display text-indigo-brand mt-0.5">
                {event.name}
              </h2>
              <p className="text-xs font-medium text-rose-brand mt-1">
                {formatCategoryLabel(event.category)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close booking panel"
              className="px-2.5 py-1 text-sm font-medium text-indigo-brand/70 hover:text-indigo-brand rounded-lg border border-indigo-brand/15"
            >
              ✕
            </button>
          </div>

          {event.description && (
            <p className="mt-4 text-sm text-indigo-brand/80">
              {event.description}
            </p>
          )}

          <dl className="mt-4 p-4 rounded-xl bg-base border border-indigo-brand/10 space-y-2 text-sm">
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
            <div className="flex justify-between gap-2">
              <dt className="text-indigo-brand/60">Available seats</dt>
              <dd className="font-semibold tabular-nums">
                {event.availableSeats} / {event.totalSeats}
              </dd>
            </div>
          </dl>

          <div className="mt-4">
            <Alert type="error" message={error} onClose={() => setError('')} />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                className="w-10 h-10 rounded-xl border border-indigo-brand/20 bg-base text-indigo-brand font-bold text-lg hover:bg-indigo-brand/5 disabled:opacity-40"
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
                onChange={(e) => setTickets(e.target.value)}
                className="flex-1 text-center px-3 py-2 border border-indigo-brand/20 rounded-xl text-base font-bold tabular-nums"
              />
              <button
                type="button"
                onClick={increment}
                disabled={submitting || parsedTickets >= event.availableSeats}
                aria-label="Increase tickets"
                className="w-10 h-10 rounded-xl border border-indigo-brand/20 bg-base text-indigo-brand font-bold text-lg hover:bg-indigo-brand/5 disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex justify-between items-center text-base font-bold text-indigo-brand bg-base p-4 rounded-xl border border-indigo-brand/15">
            <span>Total</span>
            <span className="tabular-nums text-xl">
              {isValidCount
                ? formatPrice(parsedTickets * event.ticketPrice)
                : '—'}
            </span>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-3 text-sm font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-xl hover:bg-indigo-brand/5 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-rose-brand rounded-xl hover:bg-rose-brand/90 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
