require('../setup/testEnv');
const request = require('supertest');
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

const FIXED_NOW = new Date('2026-06-15T12:00:00.000Z').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

describe('GET /api/events/search (User Search & Filter Events)', () => {
  let userToken;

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
    const normalUser = await createTestUser();
    userToken = normalUser.token;

    await seedEvent({
      eventCode: 'SRC-1',
      name: 'Jazz Night Live',
      venue: 'Blue Note Hall',
      category: 'concert',
      startDateTime: new Date('2026-07-01T19:00:00.000Z'),
      endDateTime: new Date('2026-07-01T22:00:00.000Z'),
      ticketPrice: 50,
    });

    await seedEvent({
      eventCode: 'SRC-2',
      name: 'Tech Summit 2026',
      venue: 'Convention Center',
      category: 'conference',
      startDateTime: new Date('2026-07-10T09:00:00.000Z'),
      endDateTime: new Date('2026-07-10T17:00:00.000Z'),
      ticketPrice: 150,
    });

    await seedEvent({
      eventCode: 'SRC-3',
      name: 'Championship Finals',
      venue: 'National Stadium',
      category: 'sports',
      startDateTime: new Date('2026-07-20T18:00:00.000Z'),
      endDateTime: new Date('2026-07-20T21:00:00.000Z'),
      ticketPrice: 100,
    });

    // Expired event that matches "Jazz" to ensure expired events are excluded
    await seedEvent({
      eventCode: 'SRC-EXP',
      name: 'Jazz Night Expired',
      venue: 'Blue Note Hall',
      category: 'concert',
      startDateTime: new Date(FIXED_NOW - 10 * DAY_MS),
      endDateTime: new Date(FIXED_NOW - 9 * DAY_MS),
      expiresAt: new Date(FIXED_NOW - 9 * DAY_MS + SEVEN_DAYS_MS),
      ticketPrice: 40,
    });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    jest.useRealTimers();
    await disconnectTestDB();
  });

  it('U11: searches by exact event name', async () => {
    const res = await request(app)
      .get('/api/events/search?name=Tech%20Summit%202026')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-2']);
  });

  it('U12: searches by partial event name', async () => {
    const res = await request(app)
      .get('/api/events/search?name=Summit')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-2']);
  });

  it('U13: searches by venue', async () => {
    const res = await request(app)
      .get('/api/events/search?venue=National%20Stadium')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-3']);
  });

  it('U14: searches by category', async () => {
    const res = await request(app)
      .get('/api/events/search?category=sports')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-3']);
  });

  it('U15: performs case-insensitive event name search', async () => {
    const res = await request(app)
      .get('/api/events/search?name=jazz%20night')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-1']);
  });

  it('U16: performs case-insensitive venue search', async () => {
    const res = await request(app)
      .get('/api/events/search?venue=convention%20center')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-2']);
  });

  it('U17: searches by date range using startDate and endDate against startDateTime', async () => {
    const res = await request(app)
      .get(
        '/api/events/search?startDate=2026-07-05T00:00:00.000Z&endDate=2026-07-15T23:59:59.999Z'
      )
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-2']);
  });

  it('U18: searches by price range using minPrice and maxPrice', async () => {
    const res = await request(app)
      .get('/api/events/search?minPrice=60&maxPrice=120')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-3']);
  });

  it('U19: combines name, venue, category, date range, and price range filters with AND semantics', async () => {
    const res = await request(app)
      .get(
        '/api/events/search?name=Jazz&venue=Blue%20Note&category=concert&startDate=2026-06-30T00:00:00.000Z&endDate=2026-07-02T00:00:00.000Z&minPrice=20&maxPrice=80'
      )
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(['SRC-1']);
  });

  it('U20: returns an empty array when no events match search criteria', async () => {
    const res = await request(app)
      .get('/api/events/search?name=NonExistentShow')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('U21: returns 400 for invalid date parameters', async () => {
    const res = await request(app)
      .get('/api/events/search?startDate=not-a-date')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
  });

  it('U22: returns 400 when startDate is greater than endDate', async () => {
    const res = await request(app)
      .get(
        '/api/events/search?startDate=2026-07-20T00:00:00.000Z&endDate=2026-07-01T00:00:00.000Z'
      )
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
  });

  it('U23: returns 400 for negative price parameters', async () => {
    const res = await request(app)
      .get('/api/events/search?minPrice=-10')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
  });

  it('U24: returns 400 when minPrice is greater than maxPrice', async () => {
    const res = await request(app)
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
  });

  it('U25: excludes expired events from search results', async () => {
    const res = await request(app)
      .get('/api/events/search?name=Jazz')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).toContain('SRC-1');
    expect(codes).not.toContain('SRC-EXP');
  });

  it('U26: returns 401 for unauthenticated search request', async () => {
    const res = await request(app).get('/api/events/search?name=Jazz');

    expect(res.status).toBe(401);
  });
});
