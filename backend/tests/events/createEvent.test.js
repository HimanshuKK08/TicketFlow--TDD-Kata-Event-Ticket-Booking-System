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
} = require('../helpers/eventTestHelpers');

describe('POST /api/events (Admin Create Event)', () => {
  let adminToken;
  let adminUser;
  let userToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdmin();
    adminUser = admin.user;
    adminToken = admin.token;

    const normalUser = await createTestUser();
    userToken = normalUser.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('A01: admin successfully creates an event with valid information (201)', async () => {
    const payload = buildEventPayload();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('event');
    expect(res.body.event).toMatchObject({
      name: payload.name,
      venue: payload.venue,
      category: payload.category,
      ticketPrice: payload.ticketPrice,
      totalSeats: payload.totalSeats,
      availableSeats: payload.totalSeats,
    });
    expect(res.body.event.eventCode).toMatch(/^[A-Za-z0-9]{6}$/);
    expect(res.body.event.id || res.body.event._id).toBeDefined();
  });

  it('A02: returns 400 when event name is missing', async () => {
    const { name, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A03: auto-generates a 6-character alphanumeric eventCode when omitted', async () => {
    const { eventCode, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.event.eventCode).toMatch(/^[A-Za-z0-9]{6}$/);
  });

  it('A04: returns 400 when venue is missing', async () => {
    const { venue, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A05: returns 400 when category is missing', async () => {
    const { category, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A06: returns 400 when startDateTime is missing', async () => {
    const { startDateTime, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A07: returns 400 when endDateTime is missing', async () => {
    const { endDateTime, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A08: returns 400 when ticketPrice is missing', async () => {
    const { ticketPrice, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A09: returns 400 when totalSeats is missing', async () => {
    const { totalSeats, ...payload } = buildEventPayload();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A10: returns 400 when startDateTime is in the past', async () => {
    const pastStart = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ startDateTime: pastStart, endDateTime: futureEnd }));

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A11: returns 400 when endDateTime is earlier than startDateTime', async () => {
    const start = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const end = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ startDateTime: start, endDateTime: end }));

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A12: returns 400 for negative totalSeats', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ totalSeats: -10 }));

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A13: returns 400 for zero totalSeats', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ totalSeats: 0 }));

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A14: returns 400 for empty or whitespace-only category', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ category: '   ' }));

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A15: returns 400 for negative ticketPrice', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ ticketPrice: -5 }));

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A16: returns 400 for invalid field data types', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildEventPayload({
          ticketPrice: 'not-a-number',
          totalSeats: 'five-hundred',
          startDateTime: 'invalid-date',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('A17: generates unique eventCodes across multiple created events', async () => {
    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload());
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload());
    expect(second.status).toBe(201);
    expect(first.body.event.eventCode).not.toBe(second.body.event.eventCode);
  });

  it('A18: sets availableSeats equal to totalSeats on creation', async () => {
    const payload = buildEventPayload({ totalSeats: 320 });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.event.availableSeats).toBe(320);
    expect(res.body.event.totalSeats).toBe(320);
  });

  it('A19: returns 403 when a normal user attempts to create an event', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(buildEventPayload());

    expect(res.status).toBe(403);
  });

  it('A20: returns 401 when an unauthenticated user attempts to create an event', async () => {
    const res = await request(app)
      .post('/api/events')
      .send(buildEventPayload());

    expect(res.status).toBe(401);
  });

  it('A21: ignores/prevents manipulation of createdBy and availableSeats in request body', async () => {
    const fakeAdminId = new mongoose.Types.ObjectId().toString();
    const payload = buildEventPayload({
      totalSeats: 100,
      availableSeats: 999,
      createdBy: fakeAdminId,
      role: 'superadmin',
    });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.event.availableSeats).toBe(100);

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.event.id) });

    expect(stored).not.toBeNull();
    expect(stored.availableSeats).toBe(100);
    expect(stored.createdBy.toString()).toBe(adminUser._id.toString());
  });

  it('A22: calculates expiresAt as endDateTime + 7 days', async () => {
    const payload = buildEventPayload();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.event.id) });

    expect(stored).not.toBeNull();
    const expectedExpiry =
      new Date(payload.endDateTime).getTime() + SEVEN_DAYS_MS;
    expect(new Date(stored.expiresAt).getTime()).toBe(expectedExpiry);
  });

  it('A23: response does not expose unnecessary internal fields like __v', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload());

    expect(res.status).toBe(201);
    expect(res.body.event.__v).toBeUndefined();
  });
});
