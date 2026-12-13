import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/apiClient';

const futureStart = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
const futureEnd = new Date(Date.now() + 52 * 60 * 60 * 1000).toISOString();

const sampleEvent = {
  id: 'evt-1',
  eventCode: 'EVT-101',
  name: 'Indie Music Night',
  description: 'Live indie bands',
  venue: 'Pune Arena',
  category: 'concert',
  startDateTime: futureStart,
  endDateTime: futureEnd,
  ticketPrice: 500,
  totalSeats: 100,
  availableSeats: 20,
};

const renderApp = (initialEntries, role = 'user') => {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-jwt');
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ id: 'u1', name: 'Tester', role })
  );

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('Events, Booking, Cancellation, and Admin Flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('displays events, books tickets via POST /api/events/:id/book, and shows CelebrationModal', async () => {
    global.fetch = vi.fn().mockImplementation((url, options) => {
      if (url.includes('/events/evt-1/book') && options?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            booking: {
              id: 'bkg-1',
              tickets: 2,
              pricePerTicket: 500,
              totalAmount: 1000,
              status: 'confirmed',
            },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ events: [sampleEvent] }),
      });
    });

    renderApp(['/events']);

    expect(
      (await screen.findAllByText('Indie Music Night')).length
    ).toBeGreaterThan(0);
    fireEvent.click(
      screen.getAllByRole('button', { name: /book tickets/i })[0]
    );

    const ticketInput = screen.getByLabelText(/number of tickets/i);
    fireEvent.change(ticketInput, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/you're in!/i)).toBeInTheDocument();
  });

  it('displays booking snapshot history, cancels via PATCH, and shows FarewellModal', async () => {
    let cancelled = false;

    global.fetch = vi.fn().mockImplementation((url, options) => {
      if (url.includes('/bookings/bkg-1/cancel') && options?.method === 'PATCH') {
        cancelled = true;
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            message: 'Booking cancelled successfully',
            booking: { id: 'bkg-1', status: 'cancelled', tickets: 2 },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          bookings: [
            {
              id: 'bkg-1',
              tickets: 2,
              pricePerTicket: 500,
              totalAmount: 1000,
              status: cancelled ? 'cancelled' : 'confirmed',
              bookedAt: new Date().toISOString(),
              eventSnapshot: {
                name: 'Snapshot Concert',
                venue: 'Old Hall',
                category: 'concert',
                startDateTime: futureStart,
                endDateTime: futureEnd,
                ticketPrice: 500,
              },
            },
          ],
        }),
      });
    });

    renderApp(['/bookings/me']);

    expect(await screen.findByText('Snapshot Concert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /yes, cancel booking/i })
    );

    expect(
      await screen.findByText(/we'll miss you there/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^close$/i }));

    fireEvent.click(screen.getByRole('button', { name: /^cancelled$/i }));
    await waitFor(() => {
      expect(screen.getByText('cancelled')).toBeInTheDocument();
    });
  });

  it('allows admin to add seats to an existing event', async () => {
    global.fetch = vi.fn().mockImplementation((url, options) => {
      if (
        url.includes('/events/evt-1/add-seats') &&
        options?.method === 'POST'
      ) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            event: { ...sampleEvent, totalSeats: 150, availableSeats: 70 },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ events: [sampleEvent] }),
      });
    });

    renderApp(['/admin/events'], 'admin');

    expect(
      (await screen.findAllByText('Indie Music Night')).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: /add seats/i })[0]);

    fireEvent.change(screen.getByLabelText(/additional seats/i), {
      target: { value: '50' },
    });
    const submitButtons = screen.getAllByRole('button', { name: /add seats/i });
    fireEvent.click(submitButtons[submitButtons.length - 1]);

    expect(
      await screen.findByText(/added 50 seats to "indie music night"/i)
    ).toBeInTheDocument();
  });
});
