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
  seedEvent,
} = require('../helpers/eventTestHelpers');

describe('PUT /api/events/:id (Admin Update Event)', () => {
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

    seededEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 500,
      availableSeats: 500,
    });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('A24: admin successfully updates event name', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Event Name' });

    expect(res.status).toBe(200);
    expect(res.body.event.name).toBe('Updated Event Name');
  });

  it('A25: admin successfully updates event description', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated detailed description' });

    expect(res.status).toBe(200);
    expect(res.body.event.description).toBe('Updated detailed description');
  });

  it('A26: admin successfully updates venue', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venue: 'Olympic Stadium' });

    expect(res.status).toBe(200);
    expect(res.body.event.venue).toBe('Olympic Stadium');
  });

  it('A27: admin successfully updates category', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ category: 'conference' });

    expect(res.status).toBe(200);
    expect(res.body.event.category).toBe('conference');
  });

  it('A28: admin successfully updates ticket price', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 120 });

    expect(res.status).toBe(200);
    expect(res.body.event.ticketPrice).toBe(120);
  });

  it('A29: admin successfully updates startDateTime and endDateTime with valid values', async () => {
    const newStart = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const newEnd = new Date(Date.now() + 76 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startDateTime: newStart, endDateTime: newEnd });

    expect(res.status).toBe(200);
    expect(new Date(res.body.event.startDateTime).toISOString()).toBe(newStart);
    expect(new Date(res.body.event.endDateTime).toISOString()).toBe(newEnd);
  });

  it('A30: returns 400 when attempting to update startDateTime to the past', async () => {
    const pastStart = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startDateTime: pastStart });

    expect(res.status).toBe(400);
  });

  it('A31: returns 400 when attempting to set endDateTime earlier than startDateTime', async () => {
    const newStart = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const newEnd = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startDateTime: newStart, endDateTime: newEnd });

    expect(res.status).toBe(400);
  });

  it('A32: returns 400 when attempting to update totalSeats to a negative number', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: -20 });

    expect(res.status).toBe(400);
  });

  it('A33: returns 400 when attempting to update totalSeats to zero', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 0 });

    expect(res.status).toBe(400);
  });

  it('A34: returns 400 when updating with an invalid MongoDB ObjectId', async () => {
    const res = await request(app)
      .put('/api/events/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Should Fail' });

    expect(res.status).toBe(400);
  });

  it('A35: returns 404 when updating an event that does not exist', async () => {
    const nonExistentId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .put(`/api/events/${nonExistentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Does Not Exist' });

    expect(res.status).toBe(404);
  });

  it('A36: retains original eventCode and ignores attempts to change eventCode', async () => {
    const otherEvent = await seedEvent({ eventCode: 'EXISTING-CODE' });

    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: otherEvent.eventCode });

    expect(res.status).toBe(200);
    expect(res.body.event.eventCode).toBe(seededEvent.eventCode);
  });

  it('A37: returns 403 when a normal user attempts to update an event', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Unauthorized Update' });

    expect(res.status).toBe(403);
  });

  it('A38: returns 401 when an unauthenticated user attempts to update an event', async () => {
    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .send({ name: 'Unauthenticated Update' });

    expect(res.status).toBe(401);
  });

  it('A39: prevents modifying createdBy or other server-controlled fields', async () => {
    const fakeCreatorId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Safe Update', createdBy: fakeCreatorId });

    expect(res.status).toBe(200);

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: seededEvent._id });

    expect(stored.createdBy.toString()).toBe(adminUser._id.toString());
  });

  it('A40: updating endDateTime recalculates expiresAt', async () => {
    const newStart = new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString();
    const newEnd = new Date(Date.now() + 100 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .put(`/api/events/${seededEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startDateTime: newStart, endDateTime: newEnd });

    expect(res.status).toBe(200);

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: seededEvent._id });

    const expectedExpiry = new Date(newEnd).getTime() + SEVEN_DAYS_MS;
    expect(new Date(stored.expiresAt).getTime()).toBe(expectedExpiry);
  });

  it('A41: increases availableSeats by difference when totalSeats increases (500 -> 600 with 150 booked => 450 available)', async () => {
    const bookedEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 500,
      availableSeats: 350, // 150 booked
    });

    const res = await request(app)
      .put(`/api/events/${bookedEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 600 });

    expect(res.status).toBe(200);
    expect(res.body.event.totalSeats).toBe(600);
    expect(res.body.event.availableSeats).toBe(450);
  });

  it('A42: decreases availableSeats by difference when totalSeats decreases (500 -> 200 with 150 booked => 50 available)', async () => {
    const bookedEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 500,
      availableSeats: 350, // 150 booked
    });

    const res = await request(app)
      .put(`/api/events/${bookedEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 200 });

    expect(res.status).toBe(200);
    expect(res.body.event.totalSeats).toBe(200);
    expect(res.body.event.availableSeats).toBe(50);
  });

  it('A43: returns 400 when attempting to reduce totalSeats below bookedSeats', async () => {
    const bookedEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 500,
      availableSeats: 350, // 150 booked
    });

    const res = await request(app)
      .put(`/api/events/${bookedEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 100 });

    expect(res.status).toBe(400);
  });

  it('A44: prevents direct modification of availableSeats through admin update request', async () => {
    const bookedEvent = await seedEvent({
      createdBy: adminUser._id,
      totalSeats: 500,
      availableSeats: 350,
    });

    const res = await request(app)
      .put(`/api/events/${bookedEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ availableSeats: 500 });

    if (res.status === 200) {
      expect(res.body.event.availableSeats).toBe(350);
    } else {
      expect(res.status).toBe(400);
    }

    const stored = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: bookedEvent._id });
    expect(stored.availableSeats).toBe(350);
  });
});
