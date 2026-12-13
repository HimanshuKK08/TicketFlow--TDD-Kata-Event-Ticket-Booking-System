import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../../services/bookingService';
import { Alert } from '../../components/common/Alert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BookingCard } from '../../components/bookings/BookingCard';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setCancelling(true);
    setError('');
    try {
      const result = await cancelBooking(bookingToCancel.id);
      setSuccessMessage(result.message || 'Booking cancelled successfully.');
      setBookingToCancel(null);
      await loadBookings();
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
      setBookingToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">My Bookings</h1>

      <Alert
        type="success"
        message={successMessage}
        onClose={() => setSuccessMessage('')}
      />
      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Browse upcoming events to book your first tickets."
          action={
            <Link
              to="/events"
              className="inline-block px-4 py-2 text-sm font-medium bg-gray-900 text-white rounded hover:bg-gray-800"
            >
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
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
        title="Cancel Booking"
        message={
          bookingToCancel
            ? `Are you sure you want to cancel your booking for "${
                bookingToCancel.eventSnapshot?.name || 'this event'
              }" (${bookingToCancel.tickets} ticket${
                bookingToCancel.tickets > 1 ? 's' : ''
              })?`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        loading={cancelling}
        danger
        onConfirm={handleConfirmCancel}
        onCancel={() => setBookingToCancel(null)}
      />
    </div>
  );
}
