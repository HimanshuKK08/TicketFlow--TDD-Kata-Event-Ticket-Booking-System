require('../setup/testEnv');
const mongoose = require('mongoose');
const Event = require('../../src/models/Event');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');

const loadDefaultImageHelper = () => {
  try {
    return require('../../src/utils/defaultEventImage');
  } catch {
    return null;
  }
};

describe('Event Image Schema & Category Default Images (RED)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  const baseEventData = () => ({
    eventCode: `IMG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    name: 'Test Image Event',
    venue: 'Main Hall',
    category: 'concert',
    startDateTime: new Date(Date.now() + 48 * 60 * 60 * 1000),
    endDateTime: new Date(Date.now() + 52 * 60 * 60 * 1000),
    ticketPrice: 100,
    totalSeats: 50,
    availableSeats: 50,
    createdBy: new mongoose.Types.ObjectId(),
    expiresAt: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
  });

  describe('Event Model Image Metadata', () => {
    it('supports optional image metadata with url and publicId', async () => {
      const event = await Event.create({
        ...baseEventData(),
        image: {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/events/abc.jpg',
          publicId: 'events/abc',
        },
      });

      expect(event.image).toBeDefined();
      expect(event.image.url).toBe(
        'https://res.cloudinary.com/demo/image/upload/v1/events/abc.jpg'
      );
      expect(event.image.publicId).toBe('events/abc');
      expect(event.eventCode).toBeDefined();
      expect(event._id).toBeDefined();
    });

    it('allows saving an event without an uploaded image', async () => {
      const event = await Event.create(baseEventData());
      expect(event._id).toBeDefined();
      expect(event.image?.url).toBeUndefined();
    });

    it('rejects invalid image metadata (e.g., url without publicId or invalid url format)', async () => {
      await expect(
        Event.create({
          ...baseEventData(),
          image: {
            url: 'not-a-valid-url',
            publicId: '',
          },
        })
      ).rejects.toThrow();
    });
  });

  describe('Category-Based Default Image Resolution', () => {
    it('returns distinct default image URLs for configured predefined categories', () => {
      const helper = loadDefaultImageHelper();
      expect(helper).not.toBeNull();

      const concertUrl = helper.getDefaultEventImage('concert');
      const conferenceUrl = helper.getDefaultEventImage('conference');
      const sportsUrl = helper.getDefaultEventImage('sports');
      const theatreUrl = helper.getDefaultEventImage('theatre');

      expect(typeof concertUrl).toBe('string');
      expect(concertUrl.length).toBeGreaterThan(0);
      expect(new Set([concertUrl, conferenceUrl, sportsUrl, theatreUrl]).size).toBeGreaterThan(1);
    });

    it('returns a safe generic fallback URL for unknown or custom categories', () => {
      const helper = loadDefaultImageHelper();
      expect(helper).not.toBeNull();

      const customUrl = helper.getDefaultEventImage('Standup Comedy');
      const emptyUrl = helper.getDefaultEventImage('');

      expect(typeof customUrl).toBe('string');
      expect(customUrl.length).toBeGreaterThan(0);
      expect(typeof emptyUrl).toBe('string');
      expect(emptyUrl.length).toBeGreaterThan(0);
    });

    it('resolves uploaded image over category default and marks isDefaultImage=false', () => {
      const helper = loadDefaultImageHelper();
      expect(helper).not.toBeNull();

      const resolved = helper.resolveEventImage({
        category: 'concert',
        image: {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/events/uploaded.png',
          publicId: 'events/uploaded',
        },
      });

      expect(resolved).toEqual({
        imageUrl:
          'https://res.cloudinary.com/demo/image/upload/v1/events/uploaded.png',
        isDefaultImage: false,
      });
    });

    it('resolves category default when image metadata is absent and marks isDefaultImage=true', () => {
      const helper = loadDefaultImageHelper();
      expect(helper).not.toBeNull();

      const resolved = helper.resolveEventImage({
        category: 'sports',
      });

      expect(resolved.imageUrl).toBe(helper.getDefaultEventImage('sports'));
      expect(resolved.isDefaultImage).toBe(true);
    });
  });
});
