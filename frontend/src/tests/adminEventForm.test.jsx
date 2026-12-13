import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EventFormModal } from '../components/events/EventFormModal';

describe('Admin EventFormModal — Auto Event ID & Custom Categories', () => {
  const futureStart = '2027-08-20T18:00';
  const futureEnd = '2027-08-20T22:00';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not render an editable Event Code / Event ID input on create form and submits without one', async () => {
    const onSaved = vi.fn();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        event: {
          id: 'evt-1',
          eventCode: 'Ab12Xy',
          name: 'Tech Meetup',
          category: 'conference',
        },
      }),
    });

    render(<EventFormModal onClose={vi.fn()} onSaved={onSaved} />);

    expect(screen.queryByLabelText(/event code/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Tech Meetup' },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), {
      target: { value: 'Hub' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: futureStart },
    });
    fireEvent.change(screen.getByLabelText(/end date/i), {
      target: { value: futureEnd },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), {
      target: { value: '100' },
    });
    fireEvent.change(screen.getByLabelText(/total seats/i), {
      target: { value: '50' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [, options] = global.fetch.mock.calls[0];
    const sentBody = JSON.parse(options.body);
    expect(sentBody.eventCode).toBeUndefined();
  });

  it('displays existing Event ID as read-only on edit form and does not allow modifying it', () => {
    const existingEvent = {
      id: 'evt-1',
      eventCode: 'Xy9Ab2',
      name: 'Existing Show',
      venue: 'Hall',
      category: 'concert',
      startDateTime: '2027-08-20T18:00:00.000Z',
      endDateTime: '2027-08-20T22:00:00.000Z',
      ticketPrice: 200,
      totalSeats: 100,
    };

    render(
      <EventFormModal
        event={existingEvent}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText(/Xy9Ab2/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/event code/i)).not.toBeInTheDocument();
  });

  it('shows Others option, reveals custom category input when selected, and submits actual custom name', async () => {
    const onSaved = vi.fn();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        event: {
          id: 'evt-2',
          eventCode: 'K9mPq2',
          name: 'Pottery Workshop',
          category: 'Workshop',
        },
      }),
    });

    render(<EventFormModal onClose={vi.fn()} onSaved={onSaved} />);

    const categorySelect = screen.getByLabelText(/^category$/i);
    expect(
      screen.getByRole('option', { name: /others/i })
    ).toBeInTheDocument();

    // Hidden initially
    expect(
      screen.queryByLabelText(/custom category/i)
    ).not.toBeInTheDocument();

    // Select Others -> input appears
    fireEvent.change(categorySelect, { target: { value: 'Others' } });
    const customInput = screen.getByLabelText(/custom category/i);
    expect(customInput).toBeInTheDocument();
    expect(customInput).toBeRequired();

    fireEvent.change(customInput, { target: { value: 'Workshop' } });
    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Pottery Workshop' },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), {
      target: { value: 'Studio A' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: futureStart },
    });
    fireEvent.change(screen.getByLabelText(/end date/i), {
      target: { value: futureEnd },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), {
      target: { value: '300' },
    });
    fireEvent.change(screen.getByLabelText(/total seats/i), {
      target: { value: '25' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [, options] = global.fetch.mock.calls[0];
    const sentBody = JSON.parse(options.body);
    expect(sentBody.category).toBe('Workshop');
    expect(sentBody.category).not.toBe('Others');
  });

  it('hides custom category input and avoids stale custom category when switching back to predefined category', async () => {
    const onSaved = vi.fn();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        event: {
          id: 'evt-3',
          eventCode: 'Z1x2C3',
          name: 'Rock Night',
          category: 'concert',
        },
      }),
    });

    render(<EventFormModal onClose={vi.fn()} onSaved={onSaved} />);

    const categorySelect = screen.getByLabelText(/^category$/i);
    fireEvent.change(categorySelect, { target: { value: 'Others' } });
    fireEvent.change(screen.getByLabelText(/custom category/i), {
      target: { value: 'Stale Custom' },
    });

    // Switch back to predefined category
    fireEvent.change(categorySelect, { target: { value: 'concert' } });
    expect(
      screen.queryByLabelText(/custom category/i)
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Rock Night' },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), {
      target: { value: 'Arena' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: futureStart },
    });
    fireEvent.change(screen.getByLabelText(/end date/i), {
      target: { value: futureEnd },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), {
      target: { value: '150' },
    });
    fireEvent.change(screen.getByLabelText(/total seats/i), {
      target: { value: '100' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [, options] = global.fetch.mock.calls[0];
    const sentBody = JSON.parse(options.body);
    expect(sentBody.category).toBe('concert');
  });
});
