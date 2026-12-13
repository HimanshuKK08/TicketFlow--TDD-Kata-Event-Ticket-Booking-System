const mongoose = require('mongoose');
const User = require('../../src/models/User');
const { generateToken } = require('../../src/utils/jwt');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

let userCounter = 0;
let eventCounter = 0;

/**
 * Create a test user in MongoDB and return { user, token }.
 * @param {object} [overrides]
 */
const createTestUser = async (overrides = {}) => {
  userCounter += 1;
  const user = await User.create({
    name: overrides.name || `Test User ${userCounter}`,
    email: overrides.email || `user${userCounter}@example.com`,
    password: overrides.password || 'Password123!',
    role: overrides.role || 'user',
  });

  const token = generateToken({
    sub: user._id.toString(),
    role: user.role,
  });

  return { user, token };
};

/**
 * Create an admin user in MongoDB and return { user, token }.
 * @param {object} [overrides]
 */
const createTestAdmin = (overrides = {}) =>
  createTestUser({
    name: 'Admin User',
    ...overrides,
    role: 'admin',
  });

/**
 * Build a valid event creation payload with future dates relative to now.
 * @param {object} [overrides]
 */
const buildEventPayload = (overrides = {}) => {
  eventCounter += 1;
  const base = Date.now();
  const startDateTime = new Date(base + 24 * 60 * 60 * 1000);
  const endDateTime = new Date(base + 27 * 60 * 60 * 1000);

  return {
    eventCode: `EVT-${1000 + eventCounter}`,
    name: `Summer Rock Concert ${eventCounter}`,
    description: 'An exciting live concert event.',
    venue: 'Grand Arena',
    category: 'concert',
    startDateTime: startDateTime.toISOString(),
    endDateTime: endDateTime.toISOString(),
    ticketPrice: 75,
    totalSeats: 500,
    ...overrides,
  };
};

/**
 * Seed an event document directly into the MongoDB events collection.
 * Used for update, listing, search, and retention tests without requiring Event model.
 * @param {object} [overrides]
 */
const seedEvent = async (overrides = {}) => {
  eventCounter += 1;
  const now = Date.now();
  const startDateTime = overrides.startDateTime
    ? new Date(overrides.startDateTime)
    : new Date(now + 24 * 60 * 60 * 1000);
  const endDateTime = overrides.endDateTime
    ? new Date(overrides.endDateTime)
    : new Date(startDateTime.getTime() + 3 * 60 * 60 * 1000);
  const totalSeats = overrides.totalSeats !== undefined ? overrides.totalSeats : 500;
  const availableSeats =
    overrides.availableSeats !== undefined ? overrides.availableSeats : totalSeats;
  const expiresAt = overrides.expiresAt
    ? new Date(overrides.expiresAt)
    : new Date(endDateTime.getTime() + SEVEN_DAYS_MS);

  const doc = {
    _id: new mongoose.Types.ObjectId(),
    eventCode: overrides.eventCode || `SEED-${1000 + eventCounter}`,
    name: overrides.name || `Seeded Event ${eventCounter}`,
    description: overrides.description ?? 'Seeded event description',
    venue: overrides.venue || 'Main Stadium',
    category: overrides.category || 'concert',
    startDateTime,
    endDateTime,
    ticketPrice: overrides.ticketPrice !== undefined ? overrides.ticketPrice : 50,
    totalSeats,
    availableSeats,
    createdBy: overrides.createdBy || new mongoose.Types.ObjectId(),
    expiresAt,
    createdAt: new Date(now),
    updatedAt: new Date(now),
  };

  await mongoose.connection.db.collection('events').insertOne(doc);
  return doc;
};

module.exports = {
  SEVEN_DAYS_MS,
  createTestUser,
  createTestAdmin,
  buildEventPayload,
  seedEvent,
};
