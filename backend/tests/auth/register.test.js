require('../setup/testEnv');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const app = require('../../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');

describe('POST /api/auth/register', () => {
  const validUser = {
    name: 'Alice Smith',
    email: 'alice@example.com',
    password: 'Password123!',
  };

  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('registers a user successfully with valid name, email, and password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      role: 'user',
    });
    expect(res.body.user.id || res.body.user._id).toBeDefined();
  });

  it('rejects registration when email already exists', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/register').send(validUser);

    expect([400, 409]).toContain(res.status);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects registration with a missing name', async () => {
    const { name, ...payload } = validUser;
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects registration with a missing email', async () => {
    const { email, ...payload } = validUser;
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects registration with a missing password', async () => {
    const { password, ...payload } = validUser;
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects registration with an invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects registration with a weak/invalid password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: '123' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('normalizes email to lowercase and trims whitespace', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: '  ALICE.Smith@Example.COM  ' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('alice.smith@example.com');
  });

  it('stores password as a bcrypt hash and not plaintext', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);

    const storedUser = await mongoose.connection.db
      .collection('users')
      .findOne({ email: validUser.email });

    expect(storedUser).not.toBeNull();
    expect(storedUser.password).toBeDefined();
    expect(storedUser.password).not.toBe(validUser.password);
    expect(storedUser.password).toMatch(/^\$2[aby]\$\d{2}\$/);
  });

  it('stores a password hash verifiable with bcrypt.compare()', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);

    const storedUser = await mongoose.connection.db
      .collection('users')
      .findOne({ email: validUser.email });

    expect(storedUser).not.toBeNull();
    const isMatch = await bcrypt.compare(validUser.password, storedUser.password);
    expect(isMatch).toBe(true);
  });

  it('does not expose password or password hash in the registration response', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain(validUser.password);
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$\d{2}\$/);
  });

  it('prevents privilege escalation when role "admin" is submitted during public registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    if (res.status === 201) {
      expect(res.body.user.role).toBe('user');
      const storedUser = await mongoose.connection.db
        .collection('users')
        .findOne({ email: validUser.email });
      expect(storedUser.role).toBe('user');
    } else {
      expect([400, 403]).toContain(res.status);
    }
  });
});
