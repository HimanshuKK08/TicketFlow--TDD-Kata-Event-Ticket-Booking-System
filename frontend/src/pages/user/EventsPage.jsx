import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EVENT_CATEGORIES,
  getEvents,
  searchEvents,
} from '../../services/eventService';
import { useEventSearch } from '../../context/SearchContext';
import { formatCategoryLabel } from '../../utils/eventLogic';
import { Alert } from '../../components/common/Alert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { EventCard } from '../../components/events/EventCard';
import { CategoryIcon } from '../../components/events/CategoryIcon';
import { InDemandCarousel } from '../../components/events/InDemandCarousel';
import { BookTicketsModal } from '../../components/events/BookTicketsModal';
import { CelebrationModal } from '../../components/bookings/CelebrationModal';

const INITIAL_ADVANCED_FILTERS = {
  venue: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsPage() {
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery, scrollTrigger } = useEventSearch();

  const [statusFilter, setStatusFilter] = useState('upcoming');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState(
    INITIAL_ADVANCED_FILTERS
  );
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  const [unfilteredUpcoming, setUnfilteredUpcoming] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [celebrationState, setCelebrationState] = useState(null);
  const resultsRef = useRef(null);

  const fetchCarouselEvents = useCallback(async () => {
    try {
      const data = await getEvents('upcoming');
      setUnfilteredUpcoming(data.events || []);
    } catch {
      // Main list surfaces API errors; carousel degrades quietly
    }
  }, []);

  const combinedSearchFilters = useMemo(
    () => ({
      name: searchQuery,
      category: selectedCategory,
      ...advancedFilters,
    }),
    [searchQuery, selectedCategory, advancedFilters]
  );

  const isSearching = useMemo(
    () =>
      Object.values(combinedSearchFilters).some(
        (val) => String(val).trim() !== ''
      ),
    [combinedSearchFilters]
  );

  const fetchEventsList = useCallback(
    async (activeStatus, activeFilters, searching) => {
      setLoading(true);
      setError('');
      try {
        const data = searching
          ? await searchEvents(activeFilters)
          : await getEvents(activeStatus);
        setEvents(data.events || []);
      } catch (err) {
        setError(err.message || 'Failed to load events.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchCarouselEvents();
  }, [fetchCarouselEvents]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEventsList(statusFilter, combinedSearchFilters, isSearching);
    }, 200);
    return () => clearTimeout(timer);
  }, [statusFilter, combinedSearchFilters, isSearching, fetchEventsList]);

  useEffect(() => {
    if (scrollTrigger > 0) {
      resultsRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    }
  }, [scrollTrigger]);

  // Build category chips from unfiltered upcoming events + predefined list
  const categoryOptions = useMemo(() => {
    const seen = new Map();
    for (const cat of EVENT_CATEGORIES) {
      seen.set(cat.toLowerCase(), cat);
    }
    for (const evt of unfilteredUpcoming) {
      if (evt.category) {
        const key = String(evt.category).trim().toLowerCase();
        if (key && !seen.has(key)) {
          seen.set(key, String(evt.category).trim());
        }
      }
    }
    return Array.from(seen.values());
  }, [unfilteredUpcoming]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (searchQuery.trim()) {
      chips.push({
        key: 'name',
        label: `Name: ${searchQuery.trim()}`,
        clear: () => setSearchQuery(''),
      });
    }
    if (selectedCategory) {
      chips.push({
        key: 'category',
        label: `Category: ${formatCategoryLabel(selectedCategory)}`,
        clear: () => setSelectedCategory(''),
      });
    }
    if (advancedFilters.venue.trim()) {
      chips.push({
        key: 'venue',
        label: `Venue: ${advancedFilters.venue.trim()}`,
        clear: () =>
          setAdvancedFilters((prev) => ({ ...prev, venue: '' })),
      });
    }
    if (advancedFilters.minPrice !== '') {
      chips.push({
        key: 'minPrice',
        label: `Min: ₹${advancedFilters.minPrice}`,
        clear: () =>
          setAdvancedFilters((prev) => ({ ...prev, minPrice: '' })),
      });
    }
    if (advancedFilters.maxPrice !== '') {
      chips.push({
        key: 'maxPrice',
        label: `Max: ₹${advancedFilters.maxPrice}`,
        clear: () =>
          setAdvancedFilters((prev) => ({ ...prev, maxPrice: '' })),
      });
    }
    if (advancedFilters.startDate) {
      chips.push({
        key: 'startDate',
        label: `From: ${advancedFilters.startDate}`,
        clear: () =>
          setAdvancedFilters((prev) => ({ ...prev, startDate: '' })),
      });
    }
    if (advancedFilters.endDate) {
      chips.push({
        key: 'endDate',
        label: `To: ${advancedFilters.endDate}`,
        clear: () =>
          setAdvancedFilters((prev) => ({ ...prev, endDate: '' })),
      });
    }
    return chips;
  }, [searchQuery, selectedCategory, advancedFilters, setSearchQuery]);

  const handleClearAll = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setAdvancedFilters(INITIAL_ADVANCED_FILTERS);
    setStatusFilter('upcoming');
  };

  const handleBookingSuccess = (booking, bookedEvent) => {
    setSelectedEvent(null);
    setCelebrationState({ booking, eventName: bookedEvent.name });
    fetchCarouselEvents();
    fetchEventsList(statusFilter, combinedSearchFilters, isSearching);
  };

  const resultsHeading = selectedCategory
    ? `${formatCategoryLabel(selectedCategory)} events`
    : isSearching
      ? 'Matching events'
      : `${
          statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)
        } events`;

  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top_left,_rgba(33,28,78,0.06),_transparent_50%),radial-gradient(ellipse_at_top_right,_rgba(214,51,108,0.07),_transparent_50%)]">
      {/* 1. In-demand Carousel */}
      <InDemandCarousel
        events={unfilteredUpcoming}
        onBook={(evt) => setSelectedEvent(evt)}
      />

      <div
        ref={resultsRef}
        id="events-results"
        className="w-full px-4 lg:px-8 py-6 space-y-6"
      >
        {/* 2. Tidy Filter Toolbar */}
        <section
          aria-label="Event filters"
          className="bg-surface border border-indigo-brand/15 rounded-2xl p-4 space-y-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Category Chips with Icons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border active:scale-95 transition-all ${
                  selectedCategory === ''
                    ? 'bg-rose-brand text-white border-rose-brand'
                    : 'bg-base text-indigo-brand border-indigo-brand/15 hover:bg-indigo-brand/5'
                }`}
              >
                All categories
              </button>
              {categoryOptions.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border active:scale-95 transition-all ${
                    selectedCategory === cat
                      ? 'bg-rose-brand text-white border-rose-brand'
                      : 'bg-base text-indigo-brand border-indigo-brand/15 hover:bg-indigo-brand/5'
                  }`}
                >
                  <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                  {formatCategoryLabel(cat)}
                </button>
              ))}
            </div>

            {/* Segmented Time Toggle + Filters Button */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-indigo-brand/15 bg-base p-0.5">
                {['upcoming', 'past', 'all'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={isSearching}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-colors ${
                      !isSearching && statusFilter === status
                        ? 'bg-indigo-brand text-white'
                        : 'text-indigo-brand/75 hover:text-indigo-brand'
                    } disabled:opacity-45`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-expanded={showFiltersPanel}
                onClick={() => setShowFiltersPanel((prev) => !prev)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border active:scale-95 transition-all ${
                  showFiltersPanel
                    ? 'bg-indigo-brand text-white border-indigo-brand'
                    : 'bg-surface text-indigo-brand border-indigo-brand/20 hover:bg-base'
                }`}
              >
                Filters
              </button>
            </div>
          </div>

          {/* Expandable Venue / Price / Date Range Panel (closed by default) */}
          {showFiltersPanel && (
            <div className="pt-3 border-t border-indigo-brand/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 animate-fade-in">
              <div>
                <label
                  htmlFor="filter-venue"
                  className="block text-xs font-medium text-indigo-brand/70 mb-1"
                >
                  Venue
                </label>
                <input
                  id="filter-venue"
                  type="text"
                  value={advancedFilters.venue}
                  onChange={(e) =>
                    setAdvancedFilters((prev) => ({
                      ...prev,
                      venue: e.target.value,
                    }))
                  }
                  placeholder="Search venue..."
                  className="w-full px-3 py-1.5 border border-indigo-brand/20 rounded-lg text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-minPrice"
                  className="block text-xs font-medium text-indigo-brand/70 mb-1"
                >
                  Min Price (₹)
                </label>
                <input
                  id="filter-minPrice"
                  type="number"
                  min={0}
                  value={advancedFilters.minPrice}
                  onChange={(e) =>
                    setAdvancedFilters((prev) => ({
                      ...prev,
                      minPrice: e.target.value,
                    }))
                  }
                  placeholder="0"
                  className="w-full px-3 py-1.5 border border-indigo-brand/20 rounded-lg text-sm tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-maxPrice"
                  className="block text-xs font-medium text-indigo-brand/70 mb-1"
                >
                  Max Price (₹)
                </label>
                <input
                  id="filter-maxPrice"
                  type="number"
                  min={0}
                  value={advancedFilters.maxPrice}
                  onChange={(e) =>
                    setAdvancedFilters((prev) => ({
                      ...prev,
                      maxPrice: e.target.value,
                    }))
                  }
                  placeholder="Any"
                  className="w-full px-3 py-1.5 border border-indigo-brand/20 rounded-lg text-sm tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-startDate"
                  className="block text-xs font-medium text-indigo-brand/70 mb-1"
                >
                  Start Date From
                </label>
                <input
                  id="filter-startDate"
                  type="date"
                  value={advancedFilters.startDate}
                  onChange={(e) =>
                    setAdvancedFilters((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-1.5 border border-indigo-brand/20 rounded-lg text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-endDate"
                  className="block text-xs font-medium text-indigo-brand/70 mb-1"
                >
                  Start Date To
                </label>
                <input
                  id="filter-endDate"
                  type="date"
                  value={advancedFilters.endDate}
                  onChange={(e) =>
                    setAdvancedFilters((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-1.5 border border-indigo-brand/20 rounded-lg text-sm"
                />
              </div>
            </div>
          )}

          {/* Active Filter Chips */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-indigo-brand/10 text-indigo-brand hover:bg-indigo-brand/15"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true">✕</span>
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-semibold text-rose-brand underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}
        </section>

        <Alert type="error" message={error} onClose={() => setError('')} />

        {/* Result Count Heading */}
        {!loading && (
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl md:text-2xl font-bold font-display text-indigo-brand tabular-nums">
              {resultsHeading} &middot; {events.length}
            </h2>
          </div>
        )}

        {/* 3. Event Grid */}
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
            action={
              isSearching && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-brand text-white hover:bg-indigo-brand/90"
                >
                  Clear all filters
                </button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {events.map((event, idx) => (
              <EventCard
                key={event.id}
                event={event}
                index={idx}
                onBook={(evt) => setSelectedEvent(evt)}
              />
            ))}
          </div>
        )}
      </div>

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBookingSuccess}
        />
      )}

      {celebrationState && (
        <CelebrationModal
          booking={celebrationState.booking}
          eventName={celebrationState.eventName}
          onViewBookings={() => {
            setCelebrationState(null);
            navigate('/bookings/me');
          }}
          onKeepExploring={() => setCelebrationState(null)}
        />
      )}
    </div>
  );
}
