require('../setup/testEnv');
const request = require('supertest');
const mongoose = require('mongoose');

jest.mock(
  '../../src/services/imageStorageService',
  () => ({
    uploadImage: jest.fn(),
    deleteImage: jest.fn(),
  }),
  { virtual: true }
);

const imageStorageService = require('../../src/services/imageStorageService');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');
const {
  createTestAdmin,
  createTestUser,
  buildEventPayload,
  seedEvent,
} = require('../helpers/eventTestHelpers');

// Valid magic-byte image buffers
const JPEG_BUFFER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const PNG_BUFFER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP_BUFFER = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);
const FAKE_TEXT_BUFFER = Buffer.from('not-actually-an-image-payload');

describe('Event Image Upload, Replacement, Removal & Cleanup (RED)', () => {
  let adminToken;
  let userToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const admin = await createTestAdmin();
    adminToken = admin.token;
    const user = await createTestUser();
    userToken = user.token;

    imageStorageService.uploadImage.mockResolvedValue({
      url: 'https://res.cloudinary.com/demo/image/upload/v1/events/test-img.jpg',
      publicId: 'events/test-img',
    });
    imageStorageService.deleteImage.mockResolvedValue({ result: 'ok' });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  const attachEventFields = (req, overrides = {}) => {
    const payload = buildEventPayload(overrides);
    return req
      .field('name', payload.name)
      .field('description', payload.description)
      .field('venue', payload.venue)
      .field('category', payload.category)
      .field('startDateTime', payload.startDateTime)
      .field('endDateTime', payload.endDateTime)
      .field('ticketPrice', String(payload.ticketPrice))
      .field('totalSeats', String(payload.totalSeats));
  };

  describe('POST /api/events (Create with & without image)', () => {
    it('admin creates an event with a valid JPEG upload via multipart/form-data', async () => {
      const res = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'poster.jpg',
        contentType: 'image/jpeg',
      });

      expect(res.status).toBe(201);
      expect(imageStorageService.uploadImage).toHaveBeenCalledTimes(1);
      expect(res.body.event.imageUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/v1/events/test-img.jpg'
      );
      expect(res.body.event.isDefaultImage).toBe(false);

      const stored = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: new mongoose.Types.ObjectId(res.body.event.id) });
      expect(stored.image).toEqual({
        url: 'https://res.cloudinary.com/demo/image/upload/v1/events/test-img.jpg',
        publicId: 'events/test-img',
      });
    });

    it('accepts PNG and WebP image uploads', async () => {
      const pngRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', PNG_BUFFER, {
        filename: 'poster.png',
        contentType: 'image/png',
      });
      expect(pngRes.status).toBe(201);

      const webpRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', WEBP_BUFFER, {
        filename: 'poster.webp',
        contentType: 'image/webp',
      });
      expect(webpRes.status).toBe(201);
    });

    it('creates an event without an image (JSON) and returns a category default image', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ category: 'conference' }));

      expect(res.status).toBe(201);
      expect(imageStorageService.uploadImage).not.toHaveBeenCalled();
      expect(typeof res.body.event.imageUrl).toBe('string');
      expect(res.body.event.imageUrl.length).toBeGreaterThan(0);
      expect(res.body.event.isDefaultImage).toBe(true);
    });

    it('rejects non-image payload even when MIME type claims image/jpeg (magic-byte check)', async () => {
      const res = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', FAKE_TEXT_BUFFER, {
        filename: 'fake.jpg',
        contentType: 'image/jpeg',
      });

      expect(res.status).toBe(400);
      expect(imageStorageService.uploadImage).not.toHaveBeenCalled();
    });

    it('rejects oversized images (> 5 MB)', async () => {
      const oversized = Buffer.concat([
        JPEG_BUFFER,
        Buffer.alloc(5 * 1024 * 1024 + 1024),
      ]);

      const res = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', oversized, {
        filename: 'huge.jpg',
        contentType: 'image/jpeg',
      });

      expect([400, 413]).toContain(res.status);
      expect(imageStorageService.uploadImage).not.toHaveBeenCalled();
    });

    it('rejects unexpected file field names', async () => {
      const res = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('wrongField', JPEG_BUFFER, {
        filename: 'poster.jpg',
        contentType: 'image/jpeg',
      });

      expect(res.status).toBe(400);
    });

    it('rejects image upload from normal user (403) and unauthenticated user (401)', async () => {
      const userRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'poster.jpg',
        contentType: 'image/jpeg',
      });
      expect(userRes.status).toBe(403);

      const unauthRes = await attachEventFields(
        request(app).post('/api/events')
      ).attach('image', JPEG_BUFFER, {
        filename: 'poster.jpg',
        contentType: 'image/jpeg',
      });
      expect(unauthRes.status).toBe(401);
      expect(imageStorageService.uploadImage).not.toHaveBeenCalled();
    });
  });

  describe('PUT /api/events/:id (Replace & Remove Image)', () => {
    it('replaces existing uploaded image, persists new metadata, and deletes old Cloudinary asset after DB succeeds', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'old.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;
      const originalCode = createRes.body.event.eventCode;

      imageStorageService.uploadImage.mockResolvedValueOnce({
        url: 'https://res.cloudinary.com/demo/image/upload/v2/events/new-img.png',
        publicId: 'events/new-img',
      });

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .field('name', 'Updated With New Image')
        .attach('image', PNG_BUFFER, {
          filename: 'new.png',
          contentType: 'image/png',
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.event.eventCode).toBe(originalCode);
      expect(updateRes.body.event.imageUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/v2/events/new-img.png'
      );
      expect(updateRes.body.event.isDefaultImage).toBe(false);
      expect(imageStorageService.deleteImage).toHaveBeenCalledWith('events/test-img');
    });

    it('keeps old image metadata when new upload fails', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'old.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      imageStorageService.uploadImage.mockRejectedValueOnce(
        new Error('Cloudinary upload failed')
      );

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('image', PNG_BUFFER, {
          filename: 'new.png',
          contentType: 'image/png',
        });

      expect(updateRes.status).toBeGreaterThanOrEqual(500);
      expect(imageStorageService.deleteImage).not.toHaveBeenCalled();

      const stored = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: new mongoose.Types.ObjectId(eventId) });
      expect(stored.image.publicId).toBe('events/test-img');
    });

    it('cleans up newly uploaded Cloudinary asset if DB update fails after upload', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'old.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      imageStorageService.uploadImage.mockResolvedValueOnce({
        url: 'https://res.cloudinary.com/demo/image/upload/v2/events/orphan.png',
        publicId: 'events/orphan',
      });
      jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockRejectedValueOnce(new Error('DB write error'));

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('image', PNG_BUFFER, {
          filename: 'new.png',
          contentType: 'image/png',
        });

      expect(updateRes.status).toBeGreaterThanOrEqual(500);
      expect(imageStorageService.deleteImage).toHaveBeenCalledWith('events/orphan');
      expect(imageStorageService.deleteImage).not.toHaveBeenCalledWith('events/test-img');
    });

    it('preserves existing uploaded image when updating other fields without an image', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'keep.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Renamed Event' });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.event.imageUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/v1/events/test-img.jpg'
      );
      expect(updateRes.body.event.isDefaultImage).toBe(false);
    });

    it('removes uploaded image when removeImage=true, clears DB metadata, deletes Cloudinary asset, and returns default', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'remove-me.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const removeRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ removeImage: true });

      expect(removeRes.status).toBe(200);
      expect(removeRes.body.event.isDefaultImage).toBe(true);
      expect(typeof removeRes.body.event.imageUrl).toBe('string');
      expect(imageStorageService.deleteImage).toHaveBeenCalledWith('events/test-img');

      const stored = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: new mongoose.Types.ObjectId(eventId) });
      expect(stored.image).toBeUndefined();
    });

    it('rejects invalid removeImage value with 400 and handles removing when no image exists safely', async () => {
      const event = await seedEvent({ category: 'theatre' });

      const invalidRes = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ removeImage: 'maybe' });
      expect(invalidRes.status).toBe(400);

      const safeRes = await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ removeImage: true });
      expect(safeRes.status).toBe(200);
      expect(safeRes.body.event.isDefaultImage).toBe(true);
      expect(imageStorageService.deleteImage).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/events & GET /api/events/search (Resolved Images)', () => {
    it('returns uploaded imageUrl when present and category default for legacy events without image field', async () => {
      await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`),
        { name: 'Uploaded Concert', category: 'concert' }
      ).attach('image', JPEG_BUFFER, {
        filename: 'concert.jpg',
        contentType: 'image/jpeg',
      });

      await seedEvent({ name: 'Legacy Sports Event', category: 'sports' });

      const listRes = await request(app)
        .get('/api/events?status=upcoming')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.status).toBe(200);

      const uploaded = listRes.body.events.find(
        (e) => e.name === 'Uploaded Concert'
      );
      const legacy = listRes.body.events.find(
        (e) => e.name === 'Legacy Sports Event'
      );

      expect(uploaded.isDefaultImage).toBe(false);
      expect(uploaded.imageUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/v1/events/test-img.jpg'
      );
      expect(legacy.isDefaultImage).toBe(true);
      expect(typeof legacy.imageUrl).toBe('string');

      const searchRes = await request(app)
        .get('/api/events/search?name=Legacy')
        .set('Authorization', `Bearer ${userToken}`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.events[0].isDefaultImage).toBe(true);
      expect(typeof searchRes.body.events[0].imageUrl).toBe('string');
    });
  });

  describe('DELETE /api/events/:id (Cloudinary Cleanup)', () => {
    it('deletes Cloudinary asset when deleting an event with an uploaded image', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'delete-me.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);

      const delRes = await request(app)
        .delete(`/api/events/${createRes.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);
      expect(imageStorageService.deleteImage).toHaveBeenCalledWith('events/test-img');
    });

    it('succeeds cleanly even if Cloudinary deletion fails during event deletion', async () => {
      const createRes = await attachEventFields(
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
      ).attach('image', JPEG_BUFFER, {
        filename: 'outage.jpg',
        contentType: 'image/jpeg',
      });
      expect(createRes.status).toBe(201);

      imageStorageService.deleteImage.mockRejectedValueOnce(
        new Error('Cloudinary outage')
      );

      const delRes = await request(app)
        .delete(`/api/events/${createRes.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);
      const stored = await mongoose.connection.db
        .collection('events')
        .findOne({ _id: new mongoose.Types.ObjectId(createRes.body.event.id) });
      expect(stored).toBeNull();
    });
  });
});
