import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BookTicketsModal } from '../components/events/BookTicketsModal';

describe('BookTicketsModal — Quantity Stepper & Limits', () => {
  const sampleEvent = {
    id: 'evt-1',
    eventCode: 'Ab12Cd',
    name: 'Jazz Night',
    description: 'Smooth jazz evening',
    venue: 'Blue Hall',
    category: 'concert',
    startDateTime: '2027-08-20T18:00:00.000Z',
    endDateTime: '2027-08-20T21:00:00.000Z',
    ticketPrice: 250,
    totalSeats: 100,
    availableSeats: 3,
  };

  it('displays Event code, readable quantity, Max available label, and updates total on + / -', () => {
    render(
      <BookTicketsModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />
    );

    expect(screen.getByText(/event code:\s*Ab12Cd/i)).toBeInTheDocument();
    expect(screen.getByText(/max 3 available/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/number of tickets/i);
    expect(input).toHaveValue(1);
    expect(input).toHaveClass('text-indigo-brand');

    const decBtn = screen.getByRole('button', { name: /decrease tickets/i });
    const incBtn = screen.getByRole('button', { name: /increase tickets/i });

    expect(decBtn).toBeDisabled();
    expect(incBtn).not.toBeDisabled();

    fireEvent.click(incBtn);
    expect(input).toHaveValue(2);
    expect(screen.getByText('₹500')).toBeInTheDocument();

    fireEvent.click(incBtn);
    expect(input).toHaveValue(3);
    expect(screen.getByText('₹750')).toBeInTheDocument();
    expect(incBtn).toBeDisabled();

    fireEvent.click(decBtn);
    expect(input).toHaveValue(2);
    expect(incBtn).not.toBeDisabled();
  });

  it('only accepts whole numbers within 1..availableSeats when typing', () => {
    render(
      <BookTicketsModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/number of tickets/i);

    // Exceeds availableSeats (3) -> ignored/clamped
    fireEvent.change(input, { target: { value: '10' } });
    expect(input).toHaveValue(3);

    // Decimal -> ignored
    fireEvent.change(input, { target: { value: '1.5' } });
    expect(input).toHaveValue(3);
  });
});
