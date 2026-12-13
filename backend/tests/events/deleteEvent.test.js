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
  createTestUser,
  createTestAdmin,
  seedEvent,
} = require('../helpers/eventTestHelpers');

describe('DELETE /api/events/:id (Admin Delete Event)', () => {
  let adminToken;
  let adminUser;
  let userToken;
  let seededEvent;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdmin();
    adminUser = admin.user;
    adminToken = admin.token;

    const normalUser = await createTestUser();
    userToken = normalUser.token;

    seededEvent = await seedEvent({ createdBy: adminUser._id });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('A45: admin successfully deletes an existing event', async () => {
    const res = await request(app)
      .delete(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect([200, 204]).toContain(res.status);

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: seededEvent._id });
    expect(stored).toBeNull();
  });

  it('A46: returns 404 when attempting to delete an event that does not exist', async () => {
    const nonExistentId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .delete(`/api/events/${nonExistentId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });

  it('A47: returns 400 when deleting with an invalid ObjectId', async () => {
    const res = await request(app)
      .delete('/api/events/invalid-object-id')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
  });

  it('A48: returns 403 when a normal user attempts to delete an event', async () => {
    const res = await request(app)
      .delete(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
  });

  it('A49: returns 401 when an unauthenticated user attempts to delete an event', async () => {
    const res = await request(app).delete(`/api/events/${seededEvent._id}`);

    expect(res.status).toBe(401);
  });
});
