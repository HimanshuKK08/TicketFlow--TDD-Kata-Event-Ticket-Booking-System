import { describe, expect, it } from 'vitest';
import {
  calculateDemandScore,
  formatCountdown,
  getInDemandBadges,
  getInDemandEvents,
} from '../utils/demandScore';

describe('demandScore & In-Demand Carousel Selection (TDD)', () => {
  const NOW = new Date('2026-07-01T12:00:00.000Z').getTime();
  const DAY = 24 * 60 * 60 * 1000;
  const HOUR = 60 * 60 * 1000;

  it('computes demand score using 0.6*(1 - avail/total) + 0.4*max(0, 1 - days/14)', () => {
    const score = calculateDemandScore(
      {
        startDateTime: new Date(NOW + 7 * DAY).toISOString(),
        totalSeats: 100,
        availableSeats: 50,
      },
      NOW
    );
    // 0.6 * 0.5 + 0.4 * (1 - 7/14) = 0.3 + 0.2 = 0.5
    expect(score).toBeCloseTo(0.5, 5);
  });

  it('handles totalSeats = 0 safely without NaN or Infinity', () => {
    const score = calculateDemandScore(
      {
        startDateTime: new Date(NOW + 2 * DAY).toISOString(),
        totalSeats: 0,
        availableSeats: 0,
      },
      NOW
    );
    expect(Number.isFinite(score)).toBe(true);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('excludes started and sold-out events, sorts highest first, and caps at 5', () => {
    const events = [
      // Started -> excluded
      {
        id: 'started',
        startDateTime: new Date(NOW - HOUR).toISOString(),
        totalSeats: 100,
        availableSeats: 10,
      },
      // Sold out -> excluded
      {
        id: 'soldout',
        startDateTime: new Date(NOW + DAY).toISOString(),
        totalSeats: 100,
        availableSeats: 0,
      },
      // totalSeats 0 -> excluded
      {
        id: 'zero-cap',
        startDateTime: new Date(NOW + DAY).toISOString(),
        totalSeats: 0,
        availableSeats: 0,
      },
      // 6 eligible events
      ...Array.from({ length: 6 }, (_, i) => ({
        id: `evt-${i}`,
        startDateTime: new Date(NOW + (i + 1) * DAY).toISOString(),
        totalSeats: 100,
        availableSeats: (i + 1) * 10, // evt-0 has 90% booked + soonest -> highest score
      })),
    ];

    const selected = getInDemandEvents(events, NOW);
    expect(selected).toHaveLength(5);
    expect(selected.map((e) => e.id)).toEqual([
      'evt-0',
      'evt-1',
      'evt-2',
      'evt-3',
      'evt-4',
    ]);
  });

  it('returns "Filling fast" (>=75% booked) and "Starts soon" (<=48h) badges', () => {
    expect(
      getInDemandBadges(
        {
          startDateTime: new Date(NOW + 10 * HOUR).toISOString(),
          totalSeats: 100,
          availableSeats: 25,
        },
        NOW
      )
    ).toEqual(['Filling fast', 'Starts soon']);

    expect(
      getInDemandBadges(
        {
          startDateTime: new Date(NOW + 5 * DAY).toISOString(),
          totalSeats: 100,
          availableSeats: 30,
        },
        NOW
      )
    ).toEqual([]);
  });

  it('formats countdown cleanly in days or hours', () => {
    expect(
      formatCountdown(new Date(NOW + 3 * DAY).toISOString(), NOW)
    ).toBe('in 3 days');
    expect(
      formatCountdown(new Date(NOW + 5 * HOUR).toISOString(), NOW)
    ).toBe('in 5 hours');
  });
});
