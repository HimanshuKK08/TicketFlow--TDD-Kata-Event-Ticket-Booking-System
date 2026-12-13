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

describe('POST /api/events/:id/book (Book Tickets)', () => {
  let userToken;
  let userRecord;
  let adminToken;
  let upcomingEvent;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const { user, token } = await createTestUser();
    userRecord = user;
    userToken = token;

    const admin = await createTestAdmin();
    adminToken = admin.token;

    upcomingEvent = await seedEvent({
      name: 'Rock Festival',
      venue: 'City Arena',
      category: 'concert',
      ticketPrice: 75,
      totalSeats: 100,
      availableSeats: 50,
    });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('Authentication', () => {
    it('returns 401 when an unauthenticated user attempts to book', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .send({ tickets: 2 });

      expect(res.status).toBe(401);
    });

    it('allows an authenticated user to book tickets and associates booking with that user', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('booking');
      expect(res.body.booking.user.toString()).toBe(userRecord._id.toString());
    });
  });

  describe('Event Validation', () => {
    it('returns 400 for an invalid event ID', async () => {
      const res = await request(app)
        .post('/api/events/not-a-valid-id/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
    });

    it('returns 404 for a non-existent event', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/events/${nonExistentId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(404);
    });

    it('rejects booking for an event that has already started', async () => {
      const ongoingEvent = await seedEvent({
        startDateTime: new Date(Date.now() - 60 * 60 * 1000),
        endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
        totalSeats: 50,
        availableSeats: 50,
      });

      const res = await request(app)
        .post(`/api/events/${ongoingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
    });

    it('rejects booking for an event that has already ended', async () => {
      const pastEvent = await seedEvent({
        startDateTime: new Date(Date.now() - 48 * 60 * 60 * 1000),
        endDateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
        totalSeats: 50,
        availableSeats: 50,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
    });

    it('rejects booking when event has zero available seats', async () => {
      const soldOutEvent = await seedEvent({
        totalSeats: 50,
        availableSeats: 0,
      });

      const res = await request(app)
        .post(`/api/events/${soldOutEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect([400, 409]).toContain(res.status);
    });

    it('rejects booking when requested tickets exceed available seats', async () => {
      const lowSeatEvent = await seedEvent({
        totalSeats: 50,
        availableSeats: 3,
      });

      const res = await request(app)
        .post(`/api/events/${lowSeatEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      expect([400, 409]).toContain(res.status);
    });
  });

  describe('Ticket Validation', () => {
    it('returns 400 when tickets field is missing', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('returns 400 when tickets is zero', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 0 });

      expect(res.status).toBe(400);
    });

    it('returns 400 when tickets is negative', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: -2 });

      expect(res.status).toBe(400);
    });

    it('returns 400 when tickets is a decimal', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1.5 });

      expect(res.status).toBe(400);
    });

    it('returns 400 when tickets is a string', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: '2' });

      expect(res.status).toBe(400);
    });

    it('returns 400 when tickets is null', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: null });

      expect(res.status).toBe(400);
    });

    it('accepts minimum valid ticket count of 1', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.booking.tickets).toBe(1);
    });

    it('accepts booking when requested tickets exactly equal availableSeats', async () => {
      const exactEvent = await seedEvent({
        totalSeats: 10,
        availableSeats: 5,
      });

      const res = await request(app)
        .post(`/api/events/${exactEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(201);

      const updatedEvent = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: exactEvent._id });
      expect(updatedEvent.availableSeats).toBe(0);
    });
  });

  describe('Inventory Updates', () => {
    it('decreases availableSeats by requested tickets while keeping totalSeats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      expect(res.status).toBe(201);

      const updatedEvent = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: upcomingEvent._id });
      expect(updatedEvent.availableSeats).toBe(46);
      expect(updatedEvent.totalSeats).toBe(100);
    });

    it('does not affect other events when booking', async () => {
      const otherEvent = await seedEvent({
        totalSeats: 80,
        availableSeats: 80,
      });

      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });
      expect(res.status).toBe(201);

      const unchangedOther = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: otherEvent._id });
      expect(unchangedOther.availableSeats).toBe(80);
    });

    it('repeated successful bookings cumulatively decrease availableSeats and never go negative', async () => {
      const first = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 20 });
      expect(first.status).toBe(201);

      const second = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 30 });
      expect(second.status).toBe(201);

      const third = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect([400, 409]).toContain(third.status);

      const updatedEvent = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: upcomingEvent._id });
      expect(updatedEvent.availableSeats).toBe(0);
    });
  });

  describe('Booking Record & Event Snapshot', () => {
    it('stores complete booking details, pricing, status, bookedAt, and eventSnapshot', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      const { booking } = res.body;

      expect(booking).toMatchObject({
        user: userRecord._id.toString(),
        event: upcomingEvent._id.toString(),
        tickets: 3,
        pricePerTicket: 75,
        totalAmount: 225,
        status: 'confirmed',
        eventSnapshot: {
          name: upcomingEvent.name,
          venue: upcomingEvent.venue,
          category: upcomingEvent.category,
          ticketPrice: upcomingEvent.ticketPrice,
        },
      });
      expect(booking.bookedAt).toBeDefined();
      expect(
        new Date(booking.eventSnapshot.startDateTime).toISOString()
      ).toBe(upcomingEvent.startDateTime.toISOString());
      expect(
        new Date(booking.eventSnapshot.endDateTime).toISOString()
      ).toBe(upcomingEvent.endDateTime.toISOString());

      const stored = await mongoose.connection.db
        .collection('bookings')
        .findOne({ _id: new mongoose.Types.ObjectId(booking.id || booking._id) });
      expect(stored).not.toBeNull();
      expect(stored.status).toBe('confirmed');
      expect(stored.totalAmount).toBe(225);
    });

    it('preserves booking snapshot and totalAmount unchanged if original Event is edited later', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const bookingId = bookRes.body.booking.id || bookRes.body.booking._id;

      // Admin updates event name, venue, and ticketPrice
      const updateRes = await request(app)
        .put(`/api/events/${upcomingEvent._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Renamed Festival',
          venue: 'New Mega Stadium',
          ticketPrice: 200,
        });
      expect(updateRes.status).toBe(200);

      const stored = await mongoose.connection.db
        .collection('bookings')
        .findOne({ _id: new mongoose.Types.ObjectId(bookingId) });

      expect(stored.pricePerTicket).toBe(75);
      expect(stored.totalAmount).toBe(150);
      expect(stored.eventSnapshot.name).toBe('Rock Festival');
      expect(stored.eventSnapshot.venue).toBe('City Arena');
      expect(stored.eventSnapshot.ticketPrice).toBe(75);
    });
  });
});
