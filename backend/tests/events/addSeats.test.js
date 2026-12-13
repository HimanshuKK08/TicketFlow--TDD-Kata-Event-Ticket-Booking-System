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

describe('POST /api/events/:id/add-seats (Admin Add Seats)', () => {
  let adminToken;
  let adminUser;
  let userToken;
  let bookedEvent;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdmin();
    adminUser = admin.user;
    adminToken = admin.token;

    const normalUser = await createTestUser();
    userToken = normalUser.token;

    bookedEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 500,
      availableSeats: 350, // 150 booked
    });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('1. admin successfully adds seats to an existing event (200)', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('event');
  });

  it('2. increases totalSeats correctly', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.totalSeats).toBe(550);
  });

  it('3. increases availableSeats correctly', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.availableSeats).toBe(400);
  });

  it('4. preserves existing booked seats unchanged', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    const bookedSeats =
      res.body.event.totalSeats - res.body.event.availableSeats;
    expect(bookedSeats).toBe(150);
  });

  it('5. adding seats multiple times accumulates capacity and availability accurately', async () => {
    const first = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(first.status).toBe(200);

    const second = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(second.status).toBe(200);
    expect(second.body.event.totalSeats).toBe(575);
    expect(second.body.event.availableSeats).toBe(425);
    expect(
      second.body.event.totalSeats - second.body.event.availableSeats
    ).toBe(150);
  });

  it('6. adds seats to an event with no bookings correctly', async () => {
    const unbookedEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 200,
      availableSeats: 200,
    });

    const res = await request(app)
      .post(`/api/events/${unbookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.totalSeats).toBe(250);
    expect(res.body.event.availableSeats).toBe(250);
  });

  it('7. returns 400 when seats field is missing', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('8. returns 400 when seats is zero', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 0 });

    expect(res.status).toBe(400);
  });

  it('9. returns 400 when seats is negative', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -10 });

    expect(res.status).toBe(400);
  });

  it('10. returns 400 for decimal seat quantities', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 12.5 });

    expect(res.status).toBe(400);
  });

  it('11. returns 400 for string or null seat values', async () => {
    const stringRes = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: '50' });
    expect(stringRes.status).toBe(400);

    const nullRes = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: null });
    expect(nullRes.status).toBe(400);
  });

  it('12. returns 400 for an invalid event ID', async () => {
    const res = await request(app)
      .post('/api/events/not-a-valid-id/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(400);
  });

  it('13. returns 404 for a non-existent event', async () => {
    const nonExistentId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .post(`/api/events/${nonExistentId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(404);
  });

  it('14. returns 403 when a normal user attempts to add seats', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(403);
  });

  it('15. returns 401 when an unauthenticated request attempts to add seats', async () => {
    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .send({ seats: 50 });

    expect(res.status).toBe(401);
  });

  it('16. prevents unexpected request fields from manipulating inventory', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .post(`/api/events/${bookedEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        seats: 50,
        totalSeats: 9999,
        availableSeats: 9999,
        createdBy: fakeId,
      });

    expect(res.status).toBe(200);
    expect(res.body.event.totalSeats).toBe(550);
    expect(res.body.event.availableSeats).toBe(400);
    expect(res.body.event.createdBy).toBe(adminUser._id.toString());
  });
});
