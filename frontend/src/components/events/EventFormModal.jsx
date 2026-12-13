import { useState } from 'react';
import {
  EVENT_CATEGORIES,
  createEvent,
  updateEvent,
} from '../../services/eventService';
import { Alert } from '../common/Alert';
import { toDateTimeLocalValue } from '../../utils/formatters';

export function EventFormModal({ event, onClose, onSaved }) {
  const isEditing = Boolean(event);
  const isInitialCustomCategory =
    Boolean(event?.category) && !EVENT_CATEGORIES.includes(event.category);

  const [form, setForm] = useState({
    name: event?.name || '',
    description: event?.description || '',
    venue: event?.venue || '',
    category: isInitialCustomCategory
      ? 'Others'
      : event?.category || EVENT_CATEGORIES[0],
    customCategory: isInitialCustomCategory ? event.category : '',
    startDateTime: event ? toDateTimeLocalValue(event.startDateTime) : '',
    endDateTime: event ? toDateTimeLocalValue(event.endDateTime) : '',
    ticketPrice: event?.ticketPrice ?? '',
    totalSeats: event?.totalSeats ?? '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => {
      if (field === 'category' && value !== 'Others') {
        return { ...prev, category: value, customCategory: '' };
      }
      return { ...prev, [field]: value };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const ticketPrice = Number(form.ticketPrice);
    const totalSeats = Number(form.totalSeats);
    const resolvedCategory =
      form.category === 'Others' ? form.customCategory.trim() : form.category;

    if (!resolvedCategory) {
      setError('Please enter a custom category.');
      return;
    }

    if (!form.startDateTime || !form.endDateTime) {
      setError('Start and end date/time are required.');
      return;
    }

    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }

    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      setError('Total seats must be a positive whole number.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      category: resolvedCategory,
      startDateTime: new Date(form.startDateTime).toISOString(),
      endDateTime: new Date(form.endDateTime).toISOString(),
      ticketPrice,
      totalSeats,
    };

    setSubmitting(true);
    try {
      const result = isEditing
        ? await updateEvent(event.id, payload)
        : await createEvent(payload);
      onSaved(result.event, isEditing);
    } catch (err) {
      setError(err.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-white border border-gray-200 rounded-lg p-6 shadow-lg my-8">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? 'Edit Event' : 'Create New Event'}
          </h2>
          {isEditing && event?.eventCode && (
            <span className="px-2.5 py-0.5 text-xs font-mono bg-gray-100 text-gray-700 border border-gray-200 rounded">
              Event ID: {event.eventCode}
            </span>
          )}
        </div>

        <div className="mt-3">
          <Alert type="error" message={error} onClose={() => setError('')} />
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="event-category"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Category
            </label>
            <select
              id="event-category"
              value={form.category}
              onChange={(e) => handleChange('category', e.target.value)}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm bg-white"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="Others">Others</option>
            </select>
          </div>

          {form.category === 'Others' && (
            <div>
              <label
                htmlFor="custom-category"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Enter custom category
              </label>
              <input
                id="custom-category"
                type="text"
                required
                maxLength={100}
                value={form.customCategory}
                onChange={(e) => handleChange('customCategory', e.target.value)}
                placeholder="e.g., Standup Comedy, Workshop"
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="event-name"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Rock Concert 2027"
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="event-venue"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => handleChange('venue', e.target.value)}
              placeholder="Pune Arena"
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="event-description"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Description (Optional)
            </label>
            <textarea
              id="event-description"
              rows={2}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="event-start"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Start Date & Time
              </label>
              <input
                id="event-start"
                type="datetime-local"
                required
                value={form.startDateTime}
                onChange={(e) => handleChange('startDateTime', e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="event-end"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                End Date & Time
              </label>
              <input
                id="event-end"
                type="datetime-local"
                required
                value={form.endDateTime}
                onChange={(e) => handleChange('endDateTime', e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="event-price"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Ticket Price (₹)
              </label>
              <input
                id="event-price"
                type="number"
                min={0}
                step="any"
                required
                value={form.ticketPrice}
                onChange={(e) => handleChange('ticketPrice', e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="event-seats"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Total Seats
              </label>
              <input
                id="event-seats"
                type="number"
                min={1}
                step={1}
                required
                value={form.totalSeats}
                onChange={(e) => handleChange('totalSeats', e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-3">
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
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
