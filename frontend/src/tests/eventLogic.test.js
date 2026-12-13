import { describe, expect, it } from 'vitest';
import {
  formatCategoryLabel,
  formatPrice,
  getBookButtonState,
  getCalendarTileParts,
  getCancelEligibility,
  getCategoryVisuals,
  getSeatBarInfo,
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

  describe('getSeatBarInfo', () => {
    it('returns exact unrounded bookedPct and "booked · left" label for 1000 total and 4 available', () => {
      const info = getSeatBarInfo({ totalSeats: 1000, availableSeats: 4 });
      expect(info.bookedPct).toBe(99.6);
      expect(info.label).toBe('996 booked · 4 left');
      expect(info.isFillingFast).toBe(true);
    });

    it('computes bookedPct = 0 when unbooked and "0 booked · 500 left"', () => {
      const info = getSeatBarInfo({ totalSeats: 500, availableSeats: 500 });
      expect(info.bookedPct).toBe(0);
      expect(info.label).toBe('0 booked · 500 left');
      expect(info.isFillingFast).toBe(false);
    });

    it('marks isFillingFast=true when 75% or more is booked', () => {
      const info = getSeatBarInfo({ totalSeats: 100, availableSeats: 25 });
      expect(info.bookedPct).toBe(75);
      expect(info.label).toBe('75 booked · 25 left');
      expect(info.isFillingFast).toBe(true);
    });

    it('returns "Sold out" and 100% when availableSeats is 0', () => {
      const info = getSeatBarInfo({ totalSeats: 1000, availableSeats: 0 });
      expect(info.bookedPct).toBe(100);
      expect(info.label).toBe('Sold out');
      expect(info.isFillingFast).toBe(false);
    });
  });

  describe('getCategoryVisuals & getCalendarTileParts', () => {
    it('returns distinct pattern classes for concert, sports, conference, theatre, and workshop', () => {
      const patterns = new Set([
        getCategoryVisuals('concert').patternClass,
        getCategoryVisuals('sports').patternClass,
        getCategoryVisuals('conference').patternClass,
        getCategoryVisuals('theatre').patternClass,
        getCategoryVisuals('WorkShop').patternClass,
      ]);
      expect(patterns.size).toBe(5);
    });

    it('extracts day number and short month for the calendar tile', () => {
      const parts = getCalendarTileParts('2026-08-20T18:00:00.000Z');
      expect(parts.day).toMatch(/^\d{1,2}$/);
      expect(parts.month).toMatch(/^[A-Za-z]{3}$/);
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
