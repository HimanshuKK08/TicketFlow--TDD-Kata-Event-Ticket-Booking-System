import { useState } from 'react';
import { bookEventTickets } from '../../services/bookingService';
import { Alert } from '../common/Alert';
import { formatCurrency } from '../../utils/formatters';

export function BookTicketsModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const parsedTickets = Number(tickets);
  const isValidCount =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.availableSeats;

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
      onBooked(result.booking);
    } catch (err) {
      setError(err.message || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-lg p-6 shadow-lg">
        <h2 className="text-lg font-semibold text-gray-900">
          Book Tickets — {event.name}
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Price: {formatCurrency(event.ticketPrice)} per ticket &middot;{' '}
          {event.availableSeats} seats available
        </p>

        <div className="mt-3">
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="book-ticket-count"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Number of Tickets
            </label>
            <input
              id="book-ticket-count"
              type="number"
              min={1}
              max={event.availableSeats}
              step={1}
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
            />
          </div>

          <div className="flex justify-between text-sm font-medium text-gray-900 bg-gray-50 p-3 rounded border border-gray-200">
            <span>Estimated Total</span>
            <span>
              {isValidCount
                ? formatCurrency(parsedTickets * event.ticketPrice)
                : '—'}
            </span>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded hover:bg-gray-800 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
