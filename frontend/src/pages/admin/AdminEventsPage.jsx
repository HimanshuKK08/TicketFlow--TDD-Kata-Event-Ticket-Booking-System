import { useCallback, useEffect, useState } from 'react';
import { deleteEvent, getEvents } from '../../services/eventService';
import { Alert } from '../../components/common/Alert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EventFormModal } from '../../components/events/EventFormModal';
import { AddSeatsModal } from '../../components/events/AddSeatsModal';
import {
  formatCurrency,
  formatDateTime,
  getEventStatus,
} from '../../utils/formatters';

export function AdminEventsPage() {
  const [events, setEvents] = useState([]);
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">
          Admin — Manage Events
        </h1>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 text-sm font-medium bg-gray-900 text-white rounded hover:bg-gray-800"
        >
          + Create Event
        </button>
      </div>

      <Alert
        type="success"
        message={successMessage}
        onClose={() => setSuccessMessage('')}
      />
      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading events..." />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events found"
          description="Create your first event to get started."
        />
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats (Avail / Total)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">
                    {evt.eventCode}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {evt.name}
                  </td>
                  <td className="px-4 py-3">{evt.venue}</td>
                  <td className="px-4 py-3 capitalize">{evt.category}</td>
                  <td className="px-4 py-3">
                    {formatDateTime(evt.startDateTime)}
                  </td>
                  <td className="px-4 py-3">
                    {formatCurrency(evt.ticketPrice)}
                  </td>
                  <td className="px-4 py-3">
                    {evt.availableSeats} / {evt.totalSeats}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {getEventStatus(evt)}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setAddingSeatsEvent(evt)}
                      className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                    >
                      Add Seats
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingEvent(evt)}
                      className="px-2.5 py-1 text-xs font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded hover:bg-gray-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingEvent(evt)}
                      className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
