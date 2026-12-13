import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../../services/bookingService';
import { Alert } from '../../components/common/Alert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BookingCard } from '../../components/bookings/BookingCard';
import { FarewellModal } from '../../components/bookings/FarewellModal';

export function MyBookingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [showFarewell, setShowFarewell] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    const now = Date.now();
    return bookings.filter((booking) => {
      if (activeTab === 'cancelled') {
        return booking.status === 'cancelled';
      }
      if (booking.status !== 'confirmed') return false;
      const startMs = new Date(
        booking.eventSnapshot?.startDateTime || 0
      ).getTime();
      if (activeTab === 'upcoming') {
        return startMs > now;
      }
      return startMs <= now;
    });
  }, [bookings, activeTab]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setCancelling(true);
    setError('');
    try {
      await cancelBooking(bookingToCancel.id);
      setBookingToCancel(null);
      await loadBookings();
      setShowFarewell(true);
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
      setBookingToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="w-full px-4 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-bold font-display text-indigo-brand">
          My Bookings
        </h1>

        <div className="inline-flex rounded-xl border border-indigo-brand/15 bg-surface p-1">
          {[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-indigo-brand text-white'
                  : 'text-indigo-brand/75 hover:text-indigo-brand'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          title={`No ${activeTab} bookings`}
          description="Browse upcoming events to book your next experience."
          action={
            <Link
              to="/events"
              className="inline-block px-5 py-2.5 text-sm font-semibold bg-rose-brand text-white rounded-xl hover:bg-rose-brand/90"
            >
              Browse events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancelRequest={(b) => setBookingToCancel(b)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        title="Cancel this booking?"
        message={
          bookingToCancel
            ? `Are you sure you want to cancel your booking for "${
                bookingToCancel.eventSnapshot?.name || 'this event'
              }" (${bookingToCancel.tickets} ${
                bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'
              })?`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        loading={cancelling}
        danger
        onConfirm={handleConfirmCancel}
        onCancel={() => setBookingToCancel(null)}
      />

      <FarewellModal
        isOpen={showFarewell}
        onFindAnother={() => {
          setShowFarewell(false);
          navigate('/events');
        }}
        onClose={() => setShowFarewell(false)}
      />
    </div>
  );
}
