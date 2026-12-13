import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_STORAGE_KEY } from '../services/apiClient';
import { loginUser, registerUser } from '../services/authService';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getEvents,
  searchEvents,
  updateEvent,
} from '../services/eventService';
import {
  bookEventTickets,
  cancelBooking,
  getMyBookings,
} from '../services/bookingService';

describe('API Service Layer', () => {
  beforeEach(() => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-test-token');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({}),
    });
  });

  it('calls POST /api/auth/register and POST /api/auth/login with expected payloads', async () => {
    await registerUser({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!',
        }),
      })
    );

    await loginUser({
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'alice@example.com',
          password: 'Password123!',
        }),
      })
    );
  });

  it('attaches Bearer token and builds correct event query URLs', async () => {
    await getEvents('past');
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/events?status=past',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-test-token',
        }),
      })
    );

    await searchEvents({
      name: 'Rock',
      venue: 'Arena',
      category: 'concert',
      minPrice: '50',
      maxPrice: '200',
    });

    const [searchUrl] = global.fetch.mock.calls[1];
    expect(searchUrl).toContain('/api/events/search?');
    expect(searchUrl).toContain('name=Rock');
    expect(searchUrl).toContain('venue=Arena');
    expect(searchUrl).toContain('category=concert');
    expect(searchUrl).toContain('minPrice=50');
    expect(searchUrl).toContain('maxPrice=200');
  });

  it('calls admin event endpoints with exact methods and payloads', async () => {
    await createEvent({ eventCode: 'EVT-1', name: 'Test' });
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/events',
      expect.objectContaining({ method: 'POST' })
    );

    await updateEvent('evt-123', { name: 'Updated' });
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/events/evt-123',
      expect.objectContaining({ method: 'PUT' })
    );

    await addEventSeats('evt-123', 25);
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/events/evt-123/add-seats',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ seats: 25 }),
      })
    );

    await deleteEvent('evt-123');
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/events/evt-123',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('calls booking and PATCH cancellation endpoints accurately', async () => {
    await bookEventTickets('evt-123', 3);
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/events/evt-123/book',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 3 }),
      })
    );

    await getMyBookings();
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/bookings/me',
      expect.objectContaining({ method: 'GET' })
    );

    await cancelBooking('bkg-456');
    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/bookings/bkg-456/cancel',
      expect.objectContaining({ method: 'PATCH' })
    );
  });
});
