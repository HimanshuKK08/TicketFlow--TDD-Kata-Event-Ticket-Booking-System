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
const { generateToken } = require('../../src/utils/jwt');

const FIXED_NOW = new Date('2026-06-15T12:00:00.000Z').getTime();
const HOUR_MS = 60 * 60 * 1000;

describe('PATCH /api/bookings/:id/cancel (Booking Cancellation)', () => {
  let userOneToken;
  let userOne;
  let userTwoToken;
  let userTwo;
  let adminToken;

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

    const u1 = await createTestUser({ email: 'cancel1@example.com' });
    userOne = u1.user;
    userOneToken = u1.token;

    const u2 = await createTestUser({ email: 'cancel2@example.com' });
    userTwo = u2.user;
    userTwoToken = u2.token;

    const admin = await createTestAdmin();
    adminToken = admin.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    jest.useRealTimers();
    await disconnectTestDB();
  });

  const bookForUser = async (token, eventId, tickets = 2) => {
    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets });
    expect(res.status).toBe(201);
    return res.body.booking;
  };

  describe('Authentication & Ownership', () => {
    it('returns 401 when an unauthenticated user attempts to cancel a booking', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      const res = await request(app).patch(
        `/api/bookings/${booking.id}/cancel`
      );

      expect(res.status).toBe(401);
    });

    it('allows an authenticated user to cancel their own eligible booking', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
        totalSeats: 100,
        availableSeats: 100,
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message');
      expect(res.body.booking).toMatchObject({
        id: booking.id,
        status: 'cancelled',
        tickets: 2,
      });
    });

    it('returns 404 when a user attempts to cancel another users booking', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ userId: userOne._id.toString() });

      expect(res.status).toBe(404);

      const stored = await mongoose.connection.db
        .collection('bookings')
        .findOne({ _id: new mongoose.Types.ObjectId(booking.id) });
      expect(stored.status).toBe('confirmed');
    });
  });

  describe('Booking ID & Existence', () => {
    it('returns 400 for an invalid MongoDB booking ID', async () => {
      const res = await request(app)
        .patch('/api/bookings/not-a-valid-id/cancel')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(400);
    });

    it('returns 404 for a non-existent booking ID', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const res = await request(app)
        .patch(`/api/bookings/${nonExistentId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(404);
    });

    it('handles cancellation safely when referenced Event has been deleted without partial changes', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      await request(app)
        .delete(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect([404, 409]).toContain(res.status);

      const stored = await mongoose.connection.db
        .collection('bookings')
        .findOne({ _id: new mongoose.Types.ObjectId(booking.id) });
      expect(stored.status).toBe('confirmed');
    });
  });

  describe('Booking Status & Repeated Cancellation', () => {
    it('returns 409 Conflict when attempting to cancel an already-cancelled booking and does not restore seats again', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
        totalSeats: 50,
        availableSeats: 50,
      });
      const booking = await bookForUser(userOneToken, event._id, 5);

      const firstCancel = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(secondCancel.status).toBe(409);

      const updatedEvent = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: event._id });
      expect(updatedEvent.availableSeats).toBe(50);
    });
  });

  describe('Cancellation Deadline Rules', () => {
    it('rejects cancellation when event startDateTime has already passed (409)', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 2 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 5 * HOUR_MS),
        totalSeats: 50,
        availableSeats: 50,
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      // Advance clock past startDateTime and issue a fresh token
      jest.setSystemTime(FIXED_NOW + 3 * HOUR_MS);
      const freshToken = generateToken({
        sub: userOne._id.toString(),
        role: userOne.role,
      });

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.status).toBe(409);

      const stored = await mongoose.connection.db
        .collection('bookings')
        .findOne({ _id: new mongoose.Types.ObjectId(booking.id) });
      expect(stored.status).toBe('confirmed');
    });

    it('rejects cancellation when event starts at the exact current time (409)', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 2 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 5 * HOUR_MS),
        totalSeats: 50,
        availableSeats: 50,
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      // Advance clock to exact startDateTime
      jest.setSystemTime(FIXED_NOW + 2 * HOUR_MS);
      const freshToken = generateToken({
        sub: userOne._id.toString(),
        role: userOne.role,
      });

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.status).toBe(409);
    });

    it('uses actual Event.startDateTime rather than eventSnapshot.startDateTime for deadline check', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 4 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 8 * HOUR_MS),
        totalSeats: 50,
        availableSeats: 50,
      });
      const booking = await bookForUser(userOneToken, event._id, 2);

      // Admin reschedules event to a closer future time, then clock moves past new startDateTime
      // while original snapshot startDateTime is still in the future
      const closerStart = new Date(FIXED_NOW + 1 * HOUR_MS).toISOString();
      const closerEnd = new Date(FIXED_NOW + 3 * HOUR_MS).toISOString();
      const updateRes = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ startDateTime: closerStart, endDateTime: closerEnd });
      expect(updateRes.status).toBe(200);

      jest.setSystemTime(FIXED_NOW + 2 * HOUR_MS);
      const freshToken = generateToken({
        sub: userOne._id.toString(),
        role: userOne.role,
      });

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.status).toBe(409);
    });
  });

  describe('Inventory Restoration & Booking History Integration', () => {
    it('restores 1 seat for 1-ticket booking and keeps totalSeats and other events unchanged', async () => {
      const event = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
        totalSeats: 50,
        availableSeats: 50,
      });
      const otherEvent = await seedEvent({
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
        totalSeats: 30,
        availableSeats: 20,
      });

      const booking = await bookForUser(userOneToken, event._id, 1);

      const res = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);

      const updatedEvent = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: event._id });
      const unchangedOther = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: otherEvent._id });

      expect(updatedEvent.availableSeats).toBe(50);
      expect(updatedEvent.totalSeats).toBe(50);
      expect(unchangedOther.availableSeats).toBe(20);
    });

    it('restores multiple tickets, keeps booking record & snapshot intact, and reflects cancelled status in GET /api/bookings/me', async () => {
      const event = await seedEvent({
        name: 'Symphony Gala',
        venue: 'Grand Theater',
        ticketPrice: 120,
        startDateTime: new Date(FIXED_NOW + 24 * HOUR_MS),
        endDateTime: new Date(FIXED_NOW + 27 * HOUR_MS),
        totalSeats: 100,
        availableSeats: 40,
      });

      const booking = await bookForUser(userOneToken, event._id, 4);

      const cancelRes = await request(app)
        .patch(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(cancelRes.status).toBe(200);

      const updatedEvent = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: event._id });
      expect(updatedEvent.availableSeats).toBe(40);
      expect(updatedEvent.totalSeats).toBe(100);
      expect(updatedEvent.availableSeats).toBeLessThanOrEqual(
        updatedEvent.totalSeats
      );

      const historyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.bookings).toHaveLength(1);
      expect(historyRes.body.bookings[0]).toMatchObject({
        id: booking.id,
        status: 'cancelled',
        tickets: 4,
        pricePerTicket: 120,
        totalAmount: 480,
        eventSnapshot: {
          name: 'Symphony Gala',
          venue: 'Grand Theater',
          ticketPrice: 120,
        },
      });
    });
  });
});
