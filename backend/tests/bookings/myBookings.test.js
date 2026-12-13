require('../setup/testEnv');
const request = require('supertest');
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

describe('GET /api/bookings/me (View My Bookings)', () => {
  let userOneToken;
  let userOne;
  let userTwoToken;
  let userTwo;
  let adminToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const u1 = await createTestUser({ email: 'buyer1@example.com' });
    userOne = u1.user;
    userOneToken = u1.token;

    const u2 = await createTestUser({ email: 'buyer2@example.com' });
    userTwo = u2.user;
    userTwoToken = u2.token;

    const admin = await createTestAdmin();
    adminToken = admin.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('returns 401 when an unauthenticated user requests bookings', async () => {
    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });

  it('returns an empty array when user has no bookings', async () => {
    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });

  it('returns only bookings belonging to the authenticated user and excludes other users bookings', async () => {
    const eventA = await seedEvent({ name: 'Event Alpha', ticketPrice: 50 });
    const eventB = await seedEvent({ name: 'Event Beta', ticketPrice: 100 });

    const b1 = await request(app)
      .post(`/api/events/${eventA._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 });
    expect(b1.status).toBe(201);

    const b2 = await request(app)
      .post(`/api/events/${eventB._id}/book`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ tickets: 1 });
    expect(b2.status).toBe(201);

    const res = await request(app)
      .get(`/api/bookings/me?userId=${userTwo._id}`)
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].user.toString()).toBe(userOne._id.toString());
    expect(res.body.bookings[0].eventSnapshot.name).toBe('Event Alpha');
  });

  it('returns multiple bookings with complete booking details and eventSnapshot', async () => {
    const event1 = await seedEvent({
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'concert',
      ticketPrice: 60,
    });
    const event2 = await seedEvent({
      name: 'Tech Conf',
      venue: 'Expo Center',
      category: 'conference',
      ticketPrice: 120,
    });

    expect(
      (
        await request(app)
          .post(`/api/events/${event1._id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: 2 })
      ).status
    ).toBe(201);

    expect(
      (
        await request(app)
          .post(`/api/events/${event2._id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: 1 })
      ).status
    ).toBe(201);

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(2);
    for (const booking of res.body.bookings) {
      expect(booking.id || booking._id).toBeDefined();
      expect(booking.tickets).toEqual(expect.any(Number));
      expect(booking.pricePerTicket).toEqual(expect.any(Number));
      expect(booking.totalAmount).toEqual(expect.any(Number));
      expect(booking.status).toBe('confirmed');
      expect(booking.bookedAt).toBeDefined();
      expect(booking.eventSnapshot).toEqual(
        expect.objectContaining({
          name: expect.any(String),
          venue: expect.any(String),
          category: expect.any(String),
          ticketPrice: expect.any(Number),
        })
      );
    }
  });

  it('preserves historical booking price, totalAmount, and snapshot even after event is updated or deleted', async () => {
    const event = await seedEvent({
      name: 'Original Show',
      venue: 'Original Hall',
      ticketPrice: 80,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);

    // Update event then delete it
    await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Changed Show', ticketPrice: 150 });

    await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0]).toMatchObject({
      tickets: 3,
      pricePerTicket: 80,
      totalAmount: 240,
      eventSnapshot: {
        name: 'Original Show',
        venue: 'Original Hall',
        ticketPrice: 80,
      },
    });
  });
});
