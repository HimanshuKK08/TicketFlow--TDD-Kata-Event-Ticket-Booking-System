import { useState } from 'react';
import { addEventSeats } from '../../services/eventService';
import { Alert } from '../common/Alert';

export function AddSeatsModal({ event, onClose, onAdded }) {
  const [seats, setSeats] = useState(10);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError('Seats to add must be a positive whole number.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await addEventSeats(event.id, parsed);
      onAdded(result.event, parsed);
    } catch (err) {
      setError(err.message || 'Failed to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-brand/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-surface border border-indigo-brand/15 rounded-2xl p-6 shadow-xl">
        <h2 className="text-lg font-bold font-display text-indigo-brand">
          Add Seats — {event.name}
        </h2>
        <p className="mt-1 text-sm text-indigo-brand/70 tabular-nums">
          Current capacity: {event.availableSeats} available /{' '}
          {event.totalSeats} total
        </p>

        <div className="mt-3">
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="add-seats-input"
              className="block text-sm font-medium text-indigo-brand mb-1"
            >
              Additional Seats
            </label>
            <input
              id="add-seats-input"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm tabular-nums"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-xl hover:bg-indigo-brand/5 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-brand rounded-xl hover:bg-indigo-brand/90 disabled:opacity-50"
            >
              {submitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
