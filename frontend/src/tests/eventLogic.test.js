import { describe, expect, it } from 'vitest';
import {
  formatCategoryLabel,
  formatPrice,
  getBookButtonState,
  getCancelEligibility,
  isLowSeats,
} from '../utils/eventLogic';

describe('eventLogic (TDD)', () => {
  const NOW = new Date('2026-07-01T12:00:00.000Z').getTime();
  const HOUR = 60 * 60 * 1000;

  describe('getBookButtonState', () => {
    it('returns enabled "Book tickets" for upcoming event with seats', () => {
      const state = getBookButtonState(
        {
          startDateTime: new Date(NOW + 2 * HOUR).toISOString(),
          endDateTime: new Date(NOW + 5 * HOUR).toISOString(),
          totalSeats: 100,
          availableSeats: 20,
        },
        NOW
      );
      expect(state).toEqual({ disabled: false, label: 'Book tickets' });
    });

    it('returns disabled "Sold out" when availableSeats is 0', () => {
      const state = getBookButtonState(
        {
          startDateTime: new Date(NOW + 2 * HOUR).toISOString(),
          endDateTime: new Date(NOW + 5 * HOUR).toISOString(),
          totalSeats: 100,
          availableSeats: 0,
        },
        NOW
      );
      expect(state).toEqual({ disabled: true, label: 'Sold out' });
    });

    it('returns disabled "Started" when event is ongoing', () => {
      const state = getBookButtonState(
        {
          startDateTime: new Date(NOW - HOUR).toISOString(),
          endDateTime: new Date(NOW + HOUR).toISOString(),
          totalSeats: 100,
          availableSeats: 20,
        },
        NOW
      );
      expect(state).toEqual({ disabled: true, label: 'Started' });
    });

    it('returns disabled "Ended" when event has ended', () => {
      const state = getBookButtonState(
        {
          startDateTime: new Date(NOW - 4 * HOUR).toISOString(),
          endDateTime: new Date(NOW - HOUR).toISOString(),
          totalSeats: 100,
          availableSeats: 20,
        },
        NOW
      );
      expect(state).toEqual({ disabled: true, label: 'Ended' });
    });
  });

  describe('isLowSeats', () => {
    it('returns true when 10% or fewer seats remain and > 0', () => {
      expect(isLowSeats({ totalSeats: 100, availableSeats: 10 })).toBe(true);
      expect(isLowSeats({ totalSeats: 100, availableSeats: 1 })).toBe(true);
    });

    it('returns false when > 10% remain, sold out, or totalSeats is 0', () => {
      expect(isLowSeats({ totalSeats: 100, availableSeats: 11 })).toBe(false);
      expect(isLowSeats({ totalSeats: 100, availableSeats: 0 })).toBe(false);
      expect(isLowSeats({ totalSeats: 0, availableSeats: 0 })).toBe(false);
    });
  });

  describe('formatCategoryLabel & formatPrice', () => {
    it('normalizes "WorkShop" to "Workshop" and capitalizes predefined categories', () => {
      expect(formatCategoryLabel('WorkShop')).toBe('Workshop');
      expect(formatCategoryLabel('concert')).toBe('Concert');
      expect(formatCategoryLabel('Standup Comedy')).toBe('Standup Comedy');
    });

    it('shows "Free" for 0 and currency string for positive prices', () => {
      expect(formatPrice(0)).toBe('Free');
      expect(formatPrice(500)).toBe('₹500');
    });
  });

  describe('getCancelEligibility', () => {
    it('returns true only for confirmed bookings before event startDateTime', () => {
      expect(
        getCancelEligibility(
          {
            status: 'confirmed',
            eventSnapshot: { startDateTime: new Date(NOW + HOUR).toISOString() },
          },
          NOW
        )
      ).toBe(true);

      expect(
        getCancelEligibility(
          {
            status: 'cancelled',
            eventSnapshot: { startDateTime: new Date(NOW + HOUR).toISOString() },
          },
          NOW
        )
      ).toBe(false);

      expect(
        getCancelEligibility(
          {
            status: 'confirmed',
            eventSnapshot: { startDateTime: new Date(NOW - HOUR).toISOString() },
          },
          NOW
        )
      ).toBe(false);
    });
  });
});
