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
  createTestAdmin,
  buildEventPayload,
  seedEvent,
} = require('../helpers/eventTestHelpers');

const FIXED_NOW = new Date('2026-06-15T12:00:00.000Z').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

describe('Event 7-Day Retention & Expiry Rules', () => {
  let adminToken;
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
    const admin = await createTestAdmin();
    adminToken = admin.token;

    const normalUser = await createTestUser();
    userToken = normalUser.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    jest.useRealTimers();
    await disconnectTestDB();
  });

  it('R01: newly created event receives expiresAt equal to endDateTime + 7 days', async () => {
    const payload = buildEventPayload({
      startDateTime: new Date(FIXED_NOW + DAY_MS).toISOString(),
      endDateTime: new Date(FIXED_NOW + DAY_MS + 4 * 60 * 60 * 1000).toISOString(),
    });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.event.id) });

    expect(stored).not.toBeNull();
    expect(new Date(stored.expiresAt).getTime()).toBe(
      new Date(payload.endDateTime).getTime() + SEVEN_DAYS_MS
    );
  });

  it('R02: event ending less than 7 days ago remains visible in past events', async () => {
    const recentPastEnd = new Date(FIXED_NOW - 6 * DAY_MS);
    await seedEvent({
      eventCode: 'RET-VISIBLE',
      startDateTime: new Date(FIXED_NOW - 6 * DAY_MS - 3 * 60 * 60 * 1000),
      endDateTime: recentPastEnd,
      expiresAt: new Date(recentPastEnd.getTime() + SEVEN_DAYS_MS),
    });

    const res = await request(app)
      .get('/api/events?status=past')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toContain('RET-VISIBLE');
  });

  it('R03: event ending more than 7 days ago has expiresAt in the past (expired)', async () => {
    const oldEnd = new Date(FIXED_NOW - 8 * DAY_MS);
    const expiredEvent = await seedEvent({
      eventCode: 'RET-EXPIRED',
      startDateTime: new Date(FIXED_NOW - 8 * DAY_MS - 3 * 60 * 60 * 1000),
      endDateTime: oldEnd,
      expiresAt: new Date(oldEnd.getTime() + SEVEN_DAYS_MS),
    });

    expect(new Date(expiredEvent.expiresAt).getTime()).toBeLessThan(FIXED_NOW);
  });

  it('R04: expired event is excluded from event listing even if still in database', async () => {
    const oldEnd = new Date(FIXED_NOW - 8 * DAY_MS);
    await seedEvent({
      eventCode: 'RET-LIST-EXPIRED',
      startDateTime: new Date(FIXED_NOW - 8 * DAY_MS - 3 * 60 * 60 * 1000),
      endDateTime: oldEnd,
      expiresAt: new Date(oldEnd.getTime() + SEVEN_DAYS_MS),
    });

    const res = await request(app)
      .get('/api/events?status=all')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).not.toContain(
      'RET-LIST-EXPIRED'
    );
  });

  it('R05: expired event is excluded from event search even if still in database', async () => {
    const oldEnd = new Date(FIXED_NOW - 8 * DAY_MS);
    await seedEvent({
      eventCode: 'RET-SEARCH-EXPIRED',
      name: 'Retention Search Target',
      startDateTime: new Date(FIXED_NOW - 8 * DAY_MS - 3 * 60 * 60 * 1000),
      endDateTime: oldEnd,
      expiresAt: new Date(oldEnd.getTime() + SEVEN_DAYS_MS),
    });

    const res = await request(app)
      .get('/api/events/search?name=Retention%20Search%20Target')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).not.toContain(
      'RET-SEARCH-EXPIRED'
    );
  });

  it('R06: Event model defines a TTL index on expiresAt for automatic cleanup eligibility', async () => {
    const Event = require('../../src/models/Event');
    const indexes = Event.schema.indexes();
    const ttlIndex = indexes.find(
      ([fields, options]) => fields.expiresAt === 1 && options.expireAfterSeconds === 0
    );

    expect(ttlIndex).toBeDefined();
  });
});
