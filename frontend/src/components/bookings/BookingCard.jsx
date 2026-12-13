import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function BookingCard({ booking, onCancelRequest }) {
  const snapshot = booking.eventSnapshot || {};
  const isConfirmed = booking.status === 'confirmed';
  const eventHasStarted =
    snapshot.startDateTime &&
    new Date(snapshot.startDateTime).getTime() <= Date.now();
  const canCancel = isConfirmed && !eventHasStarted;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-gray-900">
            {snapshot.name || 'Event'}
          </h3>
          <span
            className={`px-2 py-0.5 text-xs font-medium rounded border capitalize ${
              isConfirmed
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-gray-100 text-gray-600 border-gray-200'
            }`}
          >
            {booking.status}
          </span>
        </div>

        <p className="text-sm text-gray-600">
          {snapshot.venue || '—'} &middot;{' '}
          <span className="capitalize">{snapshot.category || '—'}</span>
        </p>
        <p className="text-sm text-gray-600">
          Event Date: {formatDateTime(snapshot.startDateTime)}
        </p>
        <p className="text-sm text-gray-700">
          Tickets: <strong>{booking.tickets}</strong> &times;{' '}
          {formatCurrency(booking.pricePerTicket)} ={' '}
          <strong>{formatCurrency(booking.totalAmount)}</strong>
        </p>
        <p className="text-xs text-gray-500">
          Booked on: {formatDateTime(booking.bookedAt)}
        </p>
      </div>

      {canCancel && (
        <div>
          <button
            type="button"
            onClick={() => onCancelRequest(booking)}
            className="px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100"
          >
            Cancel Booking
          </button>
        </div>
      )}
    </div>
  );
}
