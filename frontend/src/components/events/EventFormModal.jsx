import { useState } from 'react';
import {
  EVENT_CATEGORIES,
  createEvent,
  updateEvent,
} from '../../services/eventService';
import { Alert } from '../common/Alert';
import { EventCard } from './EventCard';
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

  const resolvedCategory =
    form.category === 'Others' ? form.customCategory.trim() : form.category;

  const previewEvent = {
    id: event?.id || 'preview',
    eventCode: event?.eventCode || 'AUTO6X',
    name: form.name.trim() || 'Event title preview',
    description: form.description.trim(),
    venue: form.venue.trim() || 'Venue name',
    category: resolvedCategory || 'concert',
    startDateTime: form.startDateTime
      ? new Date(form.startDateTime).toISOString()
      : new Date(Date.now() + 86400000).toISOString(),
    endDateTime: form.endDateTime
      ? new Date(form.endDateTime).toISOString()
      : new Date(Date.now() + 90000000).toISOString(),
    ticketPrice: form.ticketPrice === '' ? 0 : Number(form.ticketPrice),
    totalSeats: form.totalSeats === '' ? 100 : Number(form.totalSeats),
    availableSeats:
      event?.availableSeats ??
      (form.totalSeats === '' ? 100 : Number(form.totalSeats)),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const ticketPrice = Number(form.ticketPrice);
    const totalSeats = Number(form.totalSeats);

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
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-indigo-brand/50"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full md:max-w-4xl bg-surface text-indigo-brand rounded-t-2xl md:rounded-none md:rounded-l-2xl border-t md:border-l border-indigo-brand/15 p-6 shadow-2xl max-h-[92vh] md:max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-indigo-brand/10">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold font-display text-indigo-brand">
              {isEditing ? 'Edit Event' : 'Create New Event'}
            </h2>
            {isEditing && event?.eventCode && (
              <span className="px-2.5 py-0.5 text-xs font-mono bg-base text-indigo-brand border border-indigo-brand/15 rounded">
                Event ID: {event.eventCode}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close form panel"
            className="px-2.5 py-1 text-sm font-medium text-indigo-brand/70 hover:text-indigo-brand rounded-lg border border-indigo-brand/15"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-3">
            <Alert type="error" message={error} onClose={() => setError('')} />

            <div>
              <label
                htmlFor="event-category"
                className="block text-xs font-semibold text-indigo-brand/80 mb-1"
              >
                Category
              </label>
              <select
                id="event-category"
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm bg-surface"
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
                  className="block text-xs font-semibold text-indigo-brand/80 mb-1"
                >
                  Enter custom category
                </label>
                <input
                  id="custom-category"
                  type="text"
                  required
                  maxLength={100}
                  value={form.customCategory}
                  onChange={(e) =>
                    handleChange('customCategory', e.target.value)
                  }
                  placeholder="e.g., Standup Comedy, Workshop"
                  className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="event-name"
                className="block text-xs font-semibold text-indigo-brand/80 mb-1"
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
                className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="event-venue"
                className="block text-xs font-semibold text-indigo-brand/80 mb-1"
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
                className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="event-description"
                className="block text-xs font-semibold text-indigo-brand/80 mb-1"
              >
                Description (Optional)
              </label>
              <textarea
                id="event-description"
                rows={2}
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="event-start"
                  className="block text-xs font-semibold text-indigo-brand/80 mb-1"
                >
                  Start Date & Time
                </label>
                <input
                  id="event-start"
                  type="datetime-local"
                  required
                  value={form.startDateTime}
                  onChange={(e) =>
                    handleChange('startDateTime', e.target.value)
                  }
                  className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="event-end"
                  className="block text-xs font-semibold text-indigo-brand/80 mb-1"
                >
                  End Date & Time
                </label>
                <input
                  id="event-end"
                  type="datetime-local"
                  required
                  value={form.endDateTime}
                  onChange={(e) => handleChange('endDateTime', e.target.value)}
                  className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="event-price"
                  className="block text-xs font-semibold text-indigo-brand/80 mb-1"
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
                  className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="event-seats"
                  className="block text-xs font-semibold text-indigo-brand/80 mb-1"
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
                  className="w-full px-3 py-2 border border-indigo-brand/20 rounded-xl text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-3">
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
                className="px-5 py-2 text-sm font-semibold text-white bg-rose-brand rounded-xl hover:bg-rose-brand/90 disabled:opacity-50"
              >
                {submitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Event'}
              </button>
            </div>
          </form>

          {/* Live Ticket Card Preview */}
          <div className="lg:col-span-2 hidden sm:block">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-brand/60 mb-2">
              Live Card Preview
            </p>
            <div className="pointer-events-none">
              <EventCard event={previewEvent} onBook={() => {}} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
