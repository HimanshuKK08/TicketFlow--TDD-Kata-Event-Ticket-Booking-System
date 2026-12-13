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
const { createTestUser, seedEvent } = require('../helpers/eventTestHelpers');

const loadBookingModel = () => {
  try {
    return require('../../src/models/Booking');
  } catch {
    return null;
  }
};

describe('Booking Transaction Integrity & Concurrency', () => {
  let userToken;
  let targetEvent;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const { token } = await createTestUser();
    userToken = token;

    targetEvent = await seedEvent({
      totalSeats: 100,
      availableSeats: 10,
      ticketPrice: 50,
    });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('persists both inventory decrement and booking creation when transaction succeeds', async () => {
    const res = await request(app)
      .post(`/api/events/${targetEvent._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });

    expect(res.status).toBe(201);

    const updatedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const bookingsCount = await mongoose.connection.db
      .collection('bookings')
      .countDocuments({ event: targetEvent._id });

    expect(updatedEvent.availableSeats).toBe(6);
    expect(bookingsCount).toBe(1);
  });

  it('rolls back Event.availableSeats if Booking creation fails inside the transaction', async () => {
    const Booking = loadBookingModel();
    expect(Booking).not.toBeNull();

    jest
      .spyOn(Booking, 'create')
      .mockRejectedValueOnce(new Error('Simulated Booking write failure'));

    const res = await request(app)
      .post(`/api/events/${targetEvent._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });

    expect(res.status).toBeGreaterThanOrEqual(400);

    const unchangedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const bookingsCount = await mongoose.connection.db
      .collection('bookings')
      .countDocuments({ event: targetEvent._id });

    expect(unchangedEvent.availableSeats).toBe(10);
    expect(bookingsCount).toBe(0);
  });

  it('creates no Booking document if Event inventory update fails', async () => {
    jest
      .spyOn(Event, 'findOneAndUpdate')
      .mockRejectedValueOnce(new Error('Simulated Event inventory failure'));

    const res = await request(app)
      .post(`/api/events/${targetEvent._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });

    expect(res.status).toBeGreaterThanOrEqual(400);

    const unchangedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const bookingsCount = await mongoose.connection.db
      .collection('bookings')
      .countDocuments({ event: targetEvent._id });

    expect(unchangedEvent.availableSeats).toBe(10);
    expect(bookingsCount).toBe(0);
  });

  it('does not alter inventory or create booking when insufficient seats remain', async () => {
    const res = await request(app)
      .post(`/api/events/${targetEvent._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 11 });

    expect([400, 409]).toContain(res.status);

    const unchangedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const bookingsCount = await mongoose.connection.db
      .collection('bookings')
      .countDocuments({ event: targetEvent._id });

    expect(unchangedEvent.availableSeats).toBe(10);
    expect(bookingsCount).toBe(0);
  });

  it('prevents overselling and negative availableSeats under concurrent booking requests', async () => {
    const scarceEvent = await seedEvent({
      totalSeats: 5,
      availableSeats: 5,
      ticketPrice: 50,
    });

    // 5 concurrent requests for 2 tickets each (total requested = 10, available = 5)
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/events/${scarceEvent._id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const failures = responses.filter((r) => r.status !== 201);

    expect(successes.length).toBeLessThanOrEqual(2);
    expect(successes.length).toBeGreaterThanOrEqual(1);
    expect(failures.length).toBe(5 - successes.length);

    const finalEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: scarceEvent._id });
    const bookings = await mongoose.connection.db
      .collection('bookings')
      .find({ event: scarceEvent._id })
      .toArray();

    const totalBookedTickets = bookings.reduce((sum, b) => sum + b.tickets, 0);

    expect(finalEvent.availableSeats).toBeGreaterThanOrEqual(0);
    expect(finalEvent.availableSeats + totalBookedTickets).toBe(5);
  });
});
