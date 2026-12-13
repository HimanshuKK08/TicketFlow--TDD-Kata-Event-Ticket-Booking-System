const crypto = require('crypto');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const User = require('../models/User');

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const SEVEN_DAYS_MS = 7 * DAY_MS;

/**
 * Build 12 realistic, varied sample events with dates relative to `now`.
 * @param {import('mongoose').Types.ObjectId} createdBy
 * @param {number} [now]
 */
const buildSampleEvents = (createdBy, now = Date.now()) => {
  const specs = [
    {
      eventCode: 'SMPL01',
      name: 'Midnight Indie & Synth Live',
      description:
        'An electric open-air evening featuring indie-pop bands and analog synth sets under the stars.',
      venue: 'Phoenix Marketcity Amphitheatre, Pune',
      category: 'concert',
      offsetHours: 14,
      durationHours: 4,
      ticketPrice: 999,
      totalSeats: 500,
      availableSeats: 65,
    },
    {
      eventCode: 'SMPL02',
      name: 'Premier League Derby: City vs United',
      description:
        'High-stakes floodlit derby match with live stadium fan zones and halftime entertainment.',
      venue: 'Shree Shiv Chhatrapati Sports Complex, Balewadi',
      category: 'sports',
      offsetHours: 36,
      durationHours: 3,
      ticketPrice: 1499,
      totalSeats: 1000,
      availableSeats: 120,
    },
    {
      eventCode: 'SMPL03',
      name: 'Full-Stack & AI Systems Summit 2027',
      description:
        'Keynotes, architecture deep dives, and live engineering demos from distributed systems builders.',
      venue: 'JW Marriott Convention Hall, Pune',
      category: 'conference',
      offsetHours: 72,
      durationHours: 8,
      ticketPrice: 2499,
      totalSeats: 300,
      availableSeats: 210,
    },
    {
      eventCode: 'SMPL04',
      name: 'The Glass Menagerie — Stage Revival',
      description:
        'Acclaimed contemporary staging of Tennessee Williams’s classic drama with live chamber score.',
      venue: 'Bal Gandharva Rang Mandir, Pune',
      category: 'theatre',
      offsetHours: 96,
      durationHours: 2.5,
      ticketPrice: 650,
      totalSeats: 250,
      availableSeats: 40,
    },
    {
      eventCode: 'SMPL05',
      name: 'Hands-On Ceramic & Wheel Throwing',
      description:
        'Beginner-friendly studio session covering clay preparation, wheel centering, and glazing.',
      venue: 'Kala Ghoda Craft Studio, Koregaon Park',
      category: 'Workshop',
      offsetHours: 120,
      durationHours: 3,
      ticketPrice: 0,
      totalSeats: 40,
      availableSeats: 14,
    },
    {
      eventCode: 'SMPL06',
      name: 'Acoustic Unplugged: Monsoon Sessions',
      description:
        'Intimate candlelit acoustic performances by three emerging singer-songwriters.',
      venue: 'High Spirits Courtyard, Pune',
      category: 'concert',
      offsetHours: 144,
      durationHours: 3,
      ticketPrice: 799,
      totalSeats: 200,
      availableSeats: 18,
    },
    {
      eventCode: 'SMPL07',
      name: 'Late Night Standup Showcase',
      description:
        'Five touring comics testing brand-new hour-long material in an intimate comedy room.',
      venue: 'The Laughing Club, Baner',
      category: 'Standup Comedy',
      offsetHours: 168,
      durationHours: 2,
      ticketPrice: 499,
      totalSeats: 120,
      availableSeats: 0,
    },
    {
      eventCode: 'SMPL08',
      name: 'National Badminton Open Finals',
      description:
        'Men’s and women’s singles championship finals featuring top-seeded national shuttlers.',
      venue: 'PDBA Indoor Arena, Pune',
      category: 'sports',
      offsetHours: 216,
      durationHours: 5,
      ticketPrice: 599,
      totalSeats: 400,
      availableSeats: 275,
    },
    {
      eventCode: 'SMPL09',
      name: 'Cloud Native & DevSecOps Conference',
      description:
        'Practical tracks on Kubernetes security, observability, and zero-downtime deployments.',
      venue: 'Westin Grand Ballroom, Koregaon Park',
      category: 'conference',
      offsetHours: 288,
      durationHours: 7,
      ticketPrice: 1999,
      totalSeats: 350,
      availableSeats: 290,
    },
    {
      eventCode: 'SMPL10',
      name: 'Symphonic Film Scores Live',
      description:
        'A 45-piece orchestra performing iconic cinema themes with synchronized stage lighting.',
      venue: 'Royal Opera House, Mumbai',
      category: 'concert',
      offsetHours: 360,
      durationHours: 2.5,
      ticketPrice: 1750,
      totalSeats: 600,
      availableSeats: 180,
    },
    {
      eventCode: 'SMPL11',
      name: 'Improvisational Theatre Night',
      description:
        'Unscripted scenes, audience prompts, and rapid-fire musical improv on one stage.',
      venue: 'Prithvi Theatre, Juhu',
      category: 'theatre',
      offsetHours: 432,
      durationHours: 2,
      ticketPrice: 550,
      totalSeats: 180,
      availableSeats: 95,
    },
    {
      eventCode: 'SMPL12',
      name: 'Clean Code & TDD Kata Workshop',
      description:
        'Pair-programming bootcamp focused on Red-Green-Refactor workflows and modular design.',
      venue: '91springboard Hub, Viman Nagar',
      category: 'Workshop',
      offsetHours: 504,
      durationHours: 4,
      ticketPrice: 299,
      totalSeats: 60,
      availableSeats: 42,
    },
  ];

  return specs.map((spec) => {
    const startDateTime = new Date(now + spec.offsetHours * HOUR_MS);
    const endDateTime = new Date(
      startDateTime.getTime() + spec.durationHours * HOUR_MS
    );

    return {
      eventCode: spec.eventCode,
      name: spec.name,
      description: spec.description,
      venue: spec.venue,
      category: spec.category,
      startDateTime,
      endDateTime,
      ticketPrice: spec.ticketPrice,
      totalSeats: spec.totalSeats,
      availableSeats: spec.availableSeats,
      createdBy,
      expiresAt: new Date(endDateTime.getTime() + SEVEN_DAYS_MS),
    };
  });
};

const findOrCreateSeedAdmin = async () => {
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    return existingAdmin;
  }

  return User.create({
    name: 'Demo Organizer',
    email: 'demo-organizer@ticketflow.local',
    password: crypto.randomBytes(24).toString('hex'),
    role: 'admin',
  });
};

/**
 * Automatically seed sample events when the events collection is empty.
 * Idempotent and skipped in production or when DISABLE_SAMPLE_SEED=true.
 */
const seedSampleEvents = async () => {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.DISABLE_SAMPLE_SEED === 'true'
  ) {
    return { seeded: false, reason: 'disabled' };
  }

  if (mongoose.connection.readyState !== 1) {
    return { seeded: false, reason: 'db-not-connected' };
  }

  const existingCount = await Event.countDocuments();
  if (existingCount > 0) {
    return { seeded: false, reason: 'events-already-exist', count: 0 };
  }

  const admin = await findOrCreateSeedAdmin();
  const sampleEvents = buildSampleEvents(admin._id);
  const inserted = await Event.insertMany(sampleEvents);

  console.log(`Seeded ${inserted.length} sample events.`);
  return { seeded: true, count: inserted.length };
};

module.exports = {
  seedSampleEvents,
  buildSampleEvents,
};
