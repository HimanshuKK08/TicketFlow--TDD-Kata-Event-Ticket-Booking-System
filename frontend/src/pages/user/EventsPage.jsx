import { useCallback, useEffect, useState } from 'react';
import {
  EVENT_CATEGORIES,
  getEvents,
  searchEvents,
} from '../../services/eventService';
import { Alert } from '../../components/common/Alert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { EventCard } from '../../components/events/EventCard';
import { BookTicketsModal } from '../../components/events/BookTicketsModal';
import { formatCurrency } from '../../utils/formatters';

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const hasActiveFilters = (filters) =>
  Object.values(filters).some((val) => String(val).trim() !== '');

export function EventsPage() {
  const [statusFilter, setStatusFilter] = useState('upcoming');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const fetchEventsList = useCallback(async (activeStatus, activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const data = hasActiveFilters(activeFilters)
        ? await searchEvents(activeFilters)
        : await getEvents(activeStatus);
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEventsList(statusFilter, filters);
    }, 250);
    return () => clearTimeout(timer);
  }, [statusFilter, filters, fetchEventsList]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setStatusFilter('upcoming');
  };

  const handleBookingSuccess = (booking) => {
    setSelectedEvent(null);
    setSuccessMessage(
      `Booking confirmed (${booking.tickets} ticket${
        booking.tickets > 1 ? 's' : ''
      }, total ${formatCurrency(booking.totalAmount)}).`
    );
    fetchEventsList(statusFilter, filters);
  };

  const isSearching = hasActiveFilters(filters);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-gray-900">Events</h1>

        <div className="flex items-center gap-2">
          {['upcoming', 'past', 'all'].map((status) => (
            <button
              key={status}
              type="button"
              disabled={isSearching}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-sm font-medium rounded capitalize border ${
                !isSearching && statusFilter === status
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              } disabled:opacity-50`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Filters */}
      <section className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="filter-name"
              className="block text-xs font-medium text-gray-600 mb-1"
            >
              Event Name
            </label>
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => handleFilterChange('name', e.target.value)}
              placeholder="Search name..."
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="filter-venue"
              className="block text-xs font-medium text-gray-600 mb-1"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue}
              onChange={(e) => handleFilterChange('venue', e.target.value)}
              placeholder="Search venue..."
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-medium text-gray-600 mb-1"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm bg-white"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-minPrice"
                className="block text-xs font-medium text-gray-600 mb-1"
              >
                Min Price
              </label>
              <input
                id="filter-minPrice"
                type="number"
                min={0}
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                placeholder="0"
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="filter-maxPrice"
                className="block text-xs font-medium text-gray-600 mb-1"
              >
                Max Price
              </label>
              <input
                id="filter-maxPrice"
                type="number"
                min={0}
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                placeholder="Any"
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-startDate"
              className="block text-xs font-medium text-gray-600 mb-1"
            >
              Start Date From
            </label>
            <input
              id="filter-startDate"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="filter-endDate"
              className="block text-xs font-medium text-gray-600 mb-1"
            >
              Start Date To
            </label>
            <input
              id="filter-endDate"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-4 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </section>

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
          description={
            isSearching
              ? 'Try adjusting or clearing your search filters.'
              : 'There are currently no events in this view.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={(evt) => setSelectedEvent(evt)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBookingSuccess}
        />
      )}
    </div>
  );
}
