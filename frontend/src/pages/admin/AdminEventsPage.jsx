import { useCallback, useEffect, useMemo, useState } from 'react';
import { deleteEvent, getEvents } from '../../services/eventService';
import { Alert } from '../../components/common/Alert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EventFormModal } from '../../components/events/EventFormModal';
import { AddSeatsModal } from '../../components/events/AddSeatsModal';
import { formatDateTime, getEventStatus } from '../../utils/formatters';
import { formatCategoryLabel, formatPrice } from '../../utils/eventLogic';

export function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [tableSearch, setTableSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [addingSeatsEvent, setAddingSeatsEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getEvents('all');
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const summary = useMemo(() => {
    let upcoming = 0;
    let seatsAvailable = 0;
    let soldOut = 0;
    for (const evt of events) {
      if (getEventStatus(evt) === 'upcoming') upcoming += 1;
      seatsAvailable += Number(evt.availableSeats) || 0;
      if ((Number(evt.availableSeats) || 0) <= 0) soldOut += 1;
    }
    return { upcoming, seatsAvailable, soldOut };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (evt) =>
        evt.name?.toLowerCase().includes(q) ||
        evt.eventCode?.toLowerCase().includes(q) ||
        evt.venue?.toLowerCase().includes(q) ||
        evt.category?.toLowerCase().includes(q)
    );
  }, [events, tableSearch]);

  const handleSaved = (savedEvent, wasEdit) => {
    setShowCreateModal(false);
    setEditingEvent(null);
    setSuccessMessage(
      wasEdit
        ? `Event "${savedEvent.name}" (${savedEvent.eventCode}) updated.`
        : `Event "${savedEvent.name}" created with Event ID: ${savedEvent.eventCode}`
    );
    loadEvents();
  };

  const handleSeatsAdded = (updatedEvent, added) => {
    setAddingSeatsEvent(null);
    setSuccessMessage(
      `Added ${added} seats to "${updatedEvent.name}" (available: ${updatedEvent.availableSeats} / ${updatedEvent.totalSeats}).`
    );
    loadEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    setError('');
    try {
      await deleteEvent(deletingEvent.id);
      setSuccessMessage(`Event "${deletingEvent.name}" deleted.`);
      setDeletingEvent(null);
      await loadEvents();
    } catch (err) {
      setError(err.message || 'Failed to delete event.');
      setDeletingEvent(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full px-4 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-bold font-display text-indigo-brand">
          Manage Events
        </h1>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 text-sm font-semibold bg-rose-brand text-white rounded-xl hover:bg-rose-brand/90"
        >
          + Create Event
        </button>
      </div>

      {/* Summary Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-indigo-brand/15 rounded-xl p-4">
          <p className="text-xs font-medium text-indigo-brand/60 uppercase">
            Upcoming Events
          </p>
          <p className="mt-1 text-2xl font-bold font-display text-indigo-brand tabular-nums">
            {summary.upcoming}
          </p>
        </div>
        <div className="bg-surface border border-indigo-brand/15 rounded-xl p-4">
          <p className="text-xs font-medium text-indigo-brand/60 uppercase">
            Seats Available
          </p>
          <p className="mt-1 text-2xl font-bold font-display text-indigo-brand tabular-nums">
            {summary.seatsAvailable}
          </p>
        </div>
        <div className="bg-surface border border-indigo-brand/15 rounded-xl p-4">
          <p className="text-xs font-medium text-indigo-brand/60 uppercase">
            Sold-out Events
          </p>
          <p className="mt-1 text-2xl font-bold font-display text-rose-brand tabular-nums">
            {summary.soldOut}
          </p>
        </div>
      </div>

      <Alert
        type="success"
        message={successMessage}
        onClose={() => setSuccessMessage('')}
      />
      <Alert type="error" message={error} onClose={() => setError('')} />

      {/* Table Search */}
      <div className="flex items-center justify-between gap-3">
        <input
          type="search"
          aria-label="Filter admin events"
          value={tableSearch}
          onChange={(e) => setTableSearch(e.target.value)}
          placeholder="Filter by name, Event ID, venue, or category..."
          className="w-full sm:max-w-sm px-4 py-2 bg-surface border border-indigo-brand/20 rounded-xl text-sm"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading events..." />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title="No events found"
          description="Create an event or adjust your table filter."
        />
      ) : (
        <>
          {/* Desktop Dense Table */}
          <div className="hidden md:block bg-surface border border-indigo-brand/15 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="sticky top-0 bg-base border-b border-indigo-brand/15 text-xs uppercase text-indigo-brand/70">
                <tr>
                  <th className="px-4 py-3">Event ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Start</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-brand/10">
                {filteredEvents.map((evt) => {
                  const pct =
                    evt.totalSeats > 0
                      ? Math.max(
                          0,
                          Math.min(100, (evt.availableSeats / evt.totalSeats) * 100)
                        )
                      : 0;
                  return (
                    <tr key={evt.id} className="hover:bg-base/70">
                      <td className="px-4 py-3 font-mono text-xs text-indigo-brand/80">
                        {evt.eventCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-brand">
                        {evt.name}
                      </td>
                      <td className="px-4 py-3 text-indigo-brand/80">
                        {evt.venue}
                      </td>
                      <td className="px-4 py-3">
                        {formatCategoryLabel(evt.category)}
                      </td>
                      <td className="px-4 py-3 text-indigo-brand/80">
                        {formatDateTime(evt.startDateTime)}
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums">
                        {formatPrice(evt.ticketPrice)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <div className="w-28 space-y-1">
                          <span className="text-xs font-medium">
                            {evt.availableSeats} / {evt.totalSeats}
                          </span>
                          <div className="w-full h-1.5 rounded-full bg-indigo-brand/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-brand"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize text-xs font-semibold">
                        {getEventStatus(evt)}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setAddingSeatsEvent(evt)}
                          className="px-2.5 py-1 text-xs font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-lg hover:bg-indigo-brand/5"
                        >
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(evt)}
                          className="px-2.5 py-1 text-xs font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-lg hover:bg-indigo-brand/5"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEvent(evt)}
                          className="px-2.5 py-1 text-xs font-semibold text-rose-brand bg-surface border border-rose-brand/40 rounded-lg hover:bg-rose-brand/5"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-3">
            {filteredEvents.map((evt) => (
              <div
                key={evt.id}
                className="bg-surface border border-indigo-brand/15 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-indigo-brand/60">
                      {evt.eventCode}
                    </span>
                    <h3 className="text-base font-bold font-display text-indigo-brand">
                      {evt.name}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded-full bg-base border border-indigo-brand/15">
                    {getEventStatus(evt)}
                  </span>
                </div>
                <p className="text-xs text-indigo-brand/75">
                  {evt.venue} &middot; {formatCategoryLabel(evt.category)} &middot;{' '}
                  {formatDateTime(evt.startDateTime)}
                </p>
                <div className="flex items-center justify-between text-sm font-medium tabular-nums">
                  <span>{formatPrice(evt.ticketPrice)}</span>
                  <span>
                    {evt.availableSeats} / {evt.totalSeats} seats
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAddingSeatsEvent(evt)}
                    className="flex-1 py-1.5 text-xs font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-lg"
                  >
                    Add Seats
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingEvent(evt)}
                    className="flex-1 py-1.5 text-xs font-medium text-indigo-brand bg-base border border-indigo-brand/20 rounded-lg"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingEvent(evt)}
                    className="flex-1 py-1.5 text-xs font-semibold text-rose-brand border border-rose-brand/40 rounded-lg"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {(showCreateModal || editingEvent) && (
        <EventFormModal
          event={editingEvent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingEvent(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {addingSeatsEvent && (
        <AddSeatsModal
          event={addingSeatsEvent}
          onClose={() => setAddingSeatsEvent(null)}
          onAdded={handleSeatsAdded}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingEvent)}
        title="Delete Event"
        message={
          deletingEvent
            ? `Are you sure you want to delete "${deletingEvent.name}" (${deletingEvent.eventCode})?`
            : ''
        }
        confirmLabel="Delete Event"
        loading={deleting}
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingEvent(null)}
      />
    </div>
  );
}
