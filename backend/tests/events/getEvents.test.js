require('../setup/testEnv');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');
const {
  SEVEN_DAYS_MS,
  createTestUser,
  seedEvent,
} = require('../helpers/eventTestHelpers');
const { generateToken } = require('../../src/utils/jwt');

const FIXED_NOW = new Date('2026-06-15T12:00:00.000Z').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

describe('GET /api/events (User View Events)', () => {
  let userToken;
  let normalUserRecord;

  beforeAll(async () => {
    jest.useFakeTimers({
      now: FIXED_NOW,
      doNotFake: [
        'nextTick',
        'setImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
        'hrtime',
        'performance',
      ],
    });
    await connectTestDB();
  });

  beforeEach(async () => {
    jest.setSystemTime(FIXED_NOW);
    const normalUser = await createTestUser();
    normalUserRecord = normalUser.user;
    userToken = normalUser.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    jest.useRealTimers();
    await disconnectTestDB();
  });

  const seedLifecycleEvents = async () => {
    const upcoming = await seedEvent({
      eventCode: 'UPCOMING-1',
      name: 'Upcoming Concert',
      startDateTime: new Date(FIXED_NOW + 2 * DAY_MS),
      endDateTime: new Date(FIXED_NOW + 2 * DAY_MS + 3 * 60 * 60 * 1000),
    });

    const ongoing = await seedEvent({
      eventCode: 'ONGOING-1',
      name: 'Ongoing Conference',
      startDateTime: new Date(FIXED_NOW - 60 * 60 * 1000),
      endDateTime: new Date(FIXED_NOW + 2 * 60 * 60 * 1000),
    });

    const recentPast = await seedEvent({
      eventCode: 'PAST-1',
      name: 'Recent Past Theatre',
      startDateTime: new Date(FIXED_NOW - 3 * DAY_MS),
      endDateTime: new Date(FIXED_NOW - 2 * DAY_MS),
    });

    const expired = await seedEvent({
      eventCode: 'EXPIRED-1',
      name: 'Expired Old Event',
      startDateTime: new Date(FIXED_NOW - 10 * DAY_MS),
      endDateTime: new Date(FIXED_NOW - 9 * DAY_MS),
      expiresAt: new Date(FIXED_NOW - 9 * DAY_MS + SEVEN_DAYS_MS),
    });

    return { upcoming, ongoing, recentPast, expired };
  };

  it('U01: authenticated user retrieves upcoming events successfully', async () => {
    const { upcoming } = await seedLifecycleEvents();

    const res = await request(app)
      .get('/api/events?status=upcoming')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.events)).toBe(true);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).toContain(upcoming.eventCode);
    expect(codes).not.toContain('PAST-1');
    expect(codes).not.toContain('EXPIRED-1');
  });

  it('U02: default event listing returns future (upcoming) events', async () => {
    const { upcoming } = await seedLifecycleEvents();

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).toEqual([upcoming.eventCode]);
  });

  it('U03: explicit status=upcoming returns upcoming events', async () => {
    const { upcoming } = await seedLifecycleEvents();

    const res = await request(app)
      .get('/api/events?status=upcoming')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).toEqual([upcoming.eventCode]);
  });

  it('U04: status=past returns non-expired events whose endDateTime has passed', async () => {
    const { recentPast } = await seedLifecycleEvents();

    const res = await request(app)
      .get('/api/events?status=past')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).toEqual([recentPast.eventCode]);
  });

  it('U05: status=all returns upcoming, ongoing, and past events that have not expired', async () => {
    const { upcoming, ongoing, recentPast } = await seedLifecycleEvents();

    const res = await request(app)
      .get('/api/events?status=all')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).toEqual(
      expect.arrayContaining([
        upcoming.eventCode,
        ongoing.eventCode,
        recentPast.eventCode,
      ])
    );
    expect(codes).not.toContain('EXPIRED-1');
  });

  it('U06: excludes events older than the 7-day retention period across all listings', async () => {
    await seedLifecycleEvents();

    for (const query of ['', '?status=upcoming', '?status=past', '?status=all']) {
      const res = await request(app)
        .get(`/api/events${query}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const codes = res.body.events.map((e) => e.eventCode);
      expect(codes).not.toContain('EXPIRED-1');
    }
  });

  it('U07: returns an empty array when no matching events exist', async () => {
    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('U08: response contains required event fields', async () => {
    await seedEvent({ eventCode: 'FIELDS-1' });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);

    const event = res.body.events[0];
    expect(event.id || event._id).toBeDefined();
    expect(event).toEqual(
      expect.objectContaining({
        eventCode: 'FIELDS-1',
        name: expect.any(String),
        venue: expect.any(String),
        category: expect.any(String),
        startDateTime: expect.anything(),
        endDateTime: expect.anything(),
        ticketPrice: expect.any(Number),
        totalSeats: expect.any(Number),
        availableSeats: expect.any(Number),
      })
    );
  });

  it('U09: derives event status from date values rather than stored Boolean fields', async () => {
    const event = await seedEvent({
      eventCode: 'DERIVED-1',
      startDateTime: new Date(FIXED_NOW + 2 * DAY_MS),
      endDateTime: new Date(FIXED_NOW + 2 * DAY_MS + 3 * 60 * 60 * 1000),
    });

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: event._id });
    expect(stored.isUpcoming).toBeUndefined();
    expect(stored.isPast).toBeUndefined();

    // Advance clock past endDateTime (within 7-day retention) and issue a fresh token for the new clock time
    jest.setSystemTime(FIXED_NOW + 4 * DAY_MS);
    const freshToken = generateToken({
      sub: normalUserRecord._id.toString(),
      role: normalUserRecord.role,
    });

    const upcomingRes = await request(app)
      .get('/api/events?status=upcoming')
      .set('Authorization', `Bearer ${freshToken}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.events.map((e) => e.eventCode)).not.toContain(
      'DERIVED-1'
    );

    const pastRes = await request(app)
      .get('/api/events?status=past')
      .set('Authorization', `Bearer ${freshToken}`);
    expect(pastRes.status).toBe(200);
    expect(pastRes.body.events.map((e) => e.eventCode)).toContain('DERIVED-1');
  });

  it('U10: returns 401 when an unauthenticated user attempts to view events', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });
});
