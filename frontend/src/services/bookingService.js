import { apiRequest } from './apiClient';

export const bookEventTickets = (eventId, tickets) =>
  apiRequest(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });

export const getMyBookings = () => apiRequest('/bookings/me');

export const cancelBooking = (bookingId) =>
  apiRequest(`/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
  });
