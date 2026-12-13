import {
  formatCurrency,
  formatDateTime,
  getEventStatus,
} from '../../utils/formatters';

const STATUS_BADGE = {
  upcoming: 'bg-blue-50 text-blue-700 border-blue-200',
  ongoing: 'bg-amber-50 text-amber-700 border-amber-200',
  past: 'bg-gray-100 text-gray-600 border-gray-200',
};

export function EventCard({ event, onBook }) {
  const status = getEventStatus(event);
  const isSoldOut = event.availableSeats <= 0;
  const isBookable = status === 'upcoming' && !isSoldOut;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-mono text-gray-500">
              {event.eventCode}
            </span>
            <h3 className="text-lg font-semibold text-gray-900">
              {event.name}
            </h3>
          </div>
          <span
            className={`px-2 py-0.5 text-xs font-medium border rounded capitalize ${
              STATUS_BADGE[status] || STATUS_BADGE.upcoming
            }`}
          >
            {status}
          </span>
        </div>

        {event.description && (
          <p className="mt-2 text-sm text-gray-600">{event.description}</p>
        )}

        <dl className="mt-4 space-y-1 text-sm text-gray-700">
          <div className="flex justify-between">
            <dt className="text-gray-500">Category</dt>
            <dd className="capitalize font-medium">{event.category}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Venue</dt>
            <dd className="font-medium">{event.venue}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Starts</dt>
            <dd>{formatDateTime(event.startDateTime)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Ends</dt>
            <dd>{formatDateTime(event.endDateTime)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Ticket Price</dt>
            <dd className="font-semibold">{formatCurrency(event.ticketPrice)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Seats Available</dt>
            <dd className="font-medium">
              {event.availableSeats} / {event.totalSeats}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5">
        <button
          type="button"
          onClick={() => onBook(event)}
          disabled={!isBookable}
          className="w-full py-2 px-4 text-sm font-medium rounded bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed"
        >
          {isSoldOut
            ? 'Sold Out'
            : status !== 'upcoming'
              ? 'Booking Closed'
              : 'Book Tickets'}
        </button>
      </div>
    </div>
  );
}
