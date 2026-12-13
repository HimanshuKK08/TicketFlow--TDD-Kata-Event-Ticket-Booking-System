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
  createTestAdmin,
  createTestUser,
  buildEventPayload,
} = require('../helpers/eventTestHelpers');

describe('Custom Event Categories & "Others" Support', () => {
  let adminToken;
  let userToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdmin();
    adminToken = admin.token;

    const user = await createTestUser();
    userToken = user.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('continues to support existing predefined categories', async () => {
    for (const category of ['concert', 'conference', 'sports', 'theatre']) {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ category }));

      expect(res.status).toBe(201);
      expect(res.body.event.category).toBe(category);
    }
  });

  it('allows creating an event with a valid custom category and stores the custom name', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ category: 'workshop' }));

    expect(res.status).toBe(201);
    expect(res.body.event.category).toBe('workshop');

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.event.id) });
    expect(stored.category).toBe('workshop');
  });

  it('does not save literal "Others" when customCategory is supplied', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildEventPayload({
          category: 'Others',
          customCategory: 'Comedy Show',
        })
      );

    expect(res.status).toBe(201);
    expect(res.body.event.category).toBe('Comedy Show');
    expect(res.body.event.category).not.toBe('Others');
  });

  it('rejects "Others" when no custom category is provided (400)', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ category: 'Others' }));

    expect(res.status).toBe(400);
  });

  it('rejects empty or whitespace-only custom category values (400)', async () => {
    const emptyRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ category: '   ' }));
    expect(emptyRes.status).toBe(400);

    const othersWhitespaceRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        buildEventPayload({ category: 'Others', customCategory: '   ' })
      );
    expect(othersWhitespaceRes.status).toBe(400);
  });

  it('trims leading and trailing whitespace from custom categories', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ category: '  Art Exhibition  ' }));

    expect(res.status).toBe(201);
    expect(res.body.event.category).toBe('Art Exhibition');
  });

  it('supports updating an existing event to a custom category', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ category: 'concert' }));
    expect(createRes.status).toBe(201);

    const updateRes = await request(app)
      .put(`/api/events/${createRes.body.event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ category: 'Standup Comedy' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.category).toBe('Standup Comedy');
  });

  it('allows searching and filtering events by custom category', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ name: 'Pottery Class', category: 'workshop' }));
    expect(createRes.status).toBe(201);

    const searchRes = await request(app)
      .get('/api/events/search?category=workshop')
      .set('Authorization', `Bearer ${userToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);
    expect(searchRes.body.events[0].category).toBe('workshop');
  });
});
