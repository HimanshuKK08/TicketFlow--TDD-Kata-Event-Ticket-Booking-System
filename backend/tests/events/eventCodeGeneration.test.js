require('../setup/testEnv');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');
const {
  createTestAdmin,
  buildEventPayload,
} = require('../helpers/eventTestHelpers');

const EVENT_CODE_REGEX = /^[A-Za-z0-9]{6}$/;

describe('Automatic Event ID (eventCode) Generation', () => {
  let adminToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdmin();
    adminToken = admin.token;
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  const payloadWithoutCode = (overrides = {}) => {
    const { eventCode: _omitted, ...rest } = buildEventPayload(overrides);
    return rest;
  };

  it('creates an event without providing eventCode and generates a 6-char alphanumeric ID', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode());

    expect(res.status).toBe(201);
    expect(res.body.event.eventCode).toBeDefined();
    expect(res.body.event.eventCode).toHaveLength(6);
    expect(res.body.event.eventCode).toMatch(EVENT_CODE_REGEX);
  });

  it('generates different eventCodes for two different events', async () => {
    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode({ name: 'Event One' }));

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode({ name: 'Event Two' }));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.event.eventCode).not.toBe(second.body.event.eventCode);
  });

  it('ignores client-supplied eventCode and generates a server-controlled ID', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ eventCode: 'CUSTOM' }));

    expect(res.status).toBe(201);
    expect(res.body.event.eventCode).not.toBe('CUSTOM');
    expect(res.body.event.eventCode).toMatch(EVENT_CODE_REGEX);
  });

  it('persists the generated eventCode in MongoDB and returns it in the response', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode());

    expect(res.status).toBe(201);
    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.event.id) });

    expect(stored).not.toBeNull();
    expect(stored.eventCode).toBe(res.body.event.eventCode);
    expect(stored.eventCode).toMatch(EVENT_CODE_REGEX);
  });

  it('still validates required fields when eventCode is omitted', async () => {
    const { name: _omitted, ...invalidPayload } = payloadWithoutCode();
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(invalidPayload);

    expect(res.status).toBe(400);
  });

  it('retains existing eventCode when updating an event and does not regenerate or allow modifying it', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode());
    expect(createRes.status).toBe(201);

    const originalCode = createRes.body.event.eventCode;
    const eventId = createRes.body.event.id;

    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Name', eventCode: 'NEW999' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.name).toBe('Updated Name');
    expect(updateRes.body.event.eventCode).toBe(originalCode);
  });

  it('enforces eventCode uniqueness at the database schema level', () => {
    const indexes = Event.schema.indexes();
    const uniquePath = Event.schema.path('eventCode')?.options?.unique;
    const hasUniqueIndex =
      Boolean(uniquePath) ||
      indexes.some(([fields, opts]) => fields.eventCode === 1 && opts.unique);

    expect(hasUniqueIndex).toBe(true);
  });

  it('retries with a new eventCode if a duplicate key collision occurs on insert', async () => {
    const originalCreate = Event.create.bind(Event);
    let attempts = 0;

    jest.spyOn(Event, 'create').mockImplementation((doc) => {
      attempts += 1;
      if (attempts === 1) {
        const dupError = new Error('E11000 duplicate key error');
        dupError.code = 11000;
        return Promise.reject(dupError);
      }
      return originalCreate(doc);
    });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode());

    expect(attempts).toBe(2);
    expect(res.status).toBe(201);
    expect(res.body.event.eventCode).toMatch(EVENT_CODE_REGEX);
  });

  it('fails gracefully if eventCode generation repeatedly collides without creating a duplicate', async () => {
    const dupError = new Error('E11000 duplicate key error');
    dupError.code = 11000;
    jest.spyOn(Event, 'create').mockRejectedValue(dupError);

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payloadWithoutCode());

    expect(res.status).toBeGreaterThanOrEqual(400);
    const count = await mongoose.connection.db
      .collection('events')
      .countDocuments({});
    expect(count).toBe(0);
  });
});
