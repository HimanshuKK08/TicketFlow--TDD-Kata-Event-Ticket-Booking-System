require('../setup/testEnv');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');
const { createTestUser, seedEvent } = require('../helpers/eventTestHelpers');

describe('Booking Cancellation Transaction Integrity & Concurrency', () => {
  let userToken;
  let targetEvent;
  let confirmedBooking;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const { token } = await createTestUser();
    userToken = token;

    targetEvent = await seedEvent({
      totalSeats: 100,
      availableSeats: 50,
      ticketPrice: 60,
    });

    const bookRes = await request(app)
      .post(`/api/events/${targetEvent._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);
    confirmedBooking = bookRes.body.booking;
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('commits both Booking.status="cancelled" and Event.availableSeats restoration when transaction succeeds', async () => {
    const res = await request(app)
      .patch(`/api/bookings/${confirmedBooking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);

    const updatedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const updatedBooking = await mongoose.connection.db
      .collection('bookings')
      .findOne({ _id: new mongoose.Types.ObjectId(confirmedBooking.id) });

    expect(updatedBooking.status).toBe('cancelled');
    expect(updatedEvent.availableSeats).toBe(50);
  });

  it('rolls back Booking.status to "confirmed" if Event inventory restoration fails inside the transaction', async () => {
    jest
      .spyOn(Event, 'findOneAndUpdate')
      .mockRejectedValueOnce(new Error('Simulated Event restoration failure'));

    const res = await request(app)
      .patch(`/api/bookings/${confirmedBooking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBeGreaterThanOrEqual(400);

    const unchangedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const unchangedBooking = await mongoose.connection.db
      .collection('bookings')
      .findOne({ _id: new mongoose.Types.ObjectId(confirmedBooking.id) });

    expect(unchangedBooking.status).toBe('confirmed');
    expect(unchangedEvent.availableSeats).toBe(46);
  });

  it('leaves Event.availableSeats unchanged if Booking status update fails inside the transaction', async () => {
    jest
      .spyOn(Booking, 'findOneAndUpdate')
      .mockRejectedValueOnce(new Error('Simulated Booking update failure'));

    const res = await request(app)
      .patch(`/api/bookings/${confirmedBooking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBeGreaterThanOrEqual(400);

    const unchangedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const unchangedBooking = await mongoose.connection.db
      .collection('bookings')
      .findOne({ _id: new mongoose.Types.ObjectId(confirmedBooking.id) });

    expect(unchangedBooking.status).toBe('confirmed');
    expect(unchangedEvent.availableSeats).toBe(46);
  });

  it('prevents duplicate seat restoration under simultaneous cancellation attempts', async () => {
    const responses = await Promise.all([
      request(app)
        .patch(`/api/bookings/${confirmedBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`),
      request(app)
        .patch(`/api/bookings/${confirmedBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`),
    ]);

    const successes = responses.filter((r) => r.status === 200);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(1);

    const finalEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: targetEvent._id });
    const finalBooking = await mongoose.connection.db
      .collection('bookings')
      .findOne({ _id: new mongoose.Types.ObjectId(confirmedBooking.id) });

    expect(finalBooking.status).toBe('cancelled');
    expect(finalEvent.availableSeats).toBe(50);
    expect(finalEvent.availableSeats).toBeLessThanOrEqual(finalEvent.totalSeats);
  });
});
