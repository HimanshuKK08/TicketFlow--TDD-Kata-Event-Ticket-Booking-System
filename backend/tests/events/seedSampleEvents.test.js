require('../setup/testEnv');
const Event = require('../../src/models/Event');
const User = require('../../src/models/User');
const { seedSampleEvents } = require('../../src/utils/seedSampleEvents');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');
const { createTestAdmin, seedEvent } = require('../helpers/eventTestHelpers');

describe('Automatic Sample Event Seeding', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalDisableFlag = process.env.DISABLE_SAMPLE_SEED;

  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalDisableFlag === undefined) {
      delete process.env.DISABLE_SAMPLE_SEED;
    } else {
      process.env.DISABLE_SAMPLE_SEED = originalDisableFlag;
    }
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('seeds 12 realistic upcoming events when the events collection is empty', async () => {
    const result = await seedSampleEvents();

    expect(result.seeded).toBe(true);
    expect(result.count).toBe(12);

    const events = await Event.find({});
    expect(events).toHaveLength(12);

    const now = Date.now();
    const categories = new Set(events.map((e) => e.category));
    expect(categories.size).toBeGreaterThanOrEqual(5);

    for (const event of events) {
      expect(event.startDateTime.getTime()).toBeGreaterThan(now);
      expect(event.endDateTime.getTime()).toBeGreaterThan(
        event.startDateTime.getTime()
      );
      expect(event.createdBy).toBeDefined();
      const creator = await User.findById(event.createdBy);
      expect(creator).not.toBeNull();
    }
  });

  it('reuses an existing admin user as createdBy when one already exists', async () => {
    const { user: existingAdmin } = await createTestAdmin({
      email: 'existing-admin@example.com',
    });

    const result = await seedSampleEvents();
    expect(result.seeded).toBe(true);

    const events = await Event.find({});
    for (const event of events) {
      expect(event.createdBy.toString()).toBe(existingAdmin._id.toString());
    }
  });

  it('is idempotent and does not insert duplicates on repeated runs', async () => {
    const first = await seedSampleEvents();
    expect(first.seeded).toBe(true);
    expect(first.count).toBe(12);

    const second = await seedSampleEvents();
    expect(second.seeded).toBe(false);
    expect(await Event.countDocuments()).toBe(12);
  });

  it('preserves existing user-created events without overwriting or adding sample events', async () => {
    await seedEvent({ name: 'Custom User Event', eventCode: 'USR001' });

    const result = await seedSampleEvents();
    expect(result.seeded).toBe(false);

    const events = await Event.find({});
    expect(events).toHaveLength(1);
    expect(events[0].name).toBe('Custom User Event');
  });

  it('skips seeding in production or when DISABLE_SAMPLE_SEED=true', async () => {
    process.env.NODE_ENV = 'production';
    const prodResult = await seedSampleEvents();
    expect(prodResult.seeded).toBe(false);
    expect(await Event.countDocuments()).toBe(0);

    process.env.NODE_ENV = 'development';
    process.env.DISABLE_SAMPLE_SEED = 'true';
    const disabledResult = await seedSampleEvents();
    expect(disabledResult.seeded).toBe(false);
    expect(await Event.countDocuments()).toBe(0);
  });
});
