require('../setup/testEnv');
const request = require('supertest');
const app = require('../../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');

describe('POST /api/auth/login', () => {
  const registeredUser = {
    name: 'John Doe',
    email: 'john.doe@example.com',
    password: 'Password123!',
  };

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(registeredUser);
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('logs in successfully with correct email and password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: registeredUser.email,
      password: registeredUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toMatchObject({
      email: registeredUser.email,
      role: 'user',
    });
  });

  it('rejects login with an incorrect password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: registeredUser.email,
      password: 'WrongPassword123!',
    });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects login with an email that does not exist', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nonexistent@example.com',
      password: registeredUser.password,
    });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects login with a missing email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      password: registeredUser.password,
    });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('rejects login with a missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: registeredUser.email,
    });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('logs in successfully using email with different casing', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'JOHN.DOE@EXAMPLE.COM',
      password: registeredUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(registeredUser.email);
  });

  it('does not expose password or password hash in the login response', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: registeredUser.email,
      password: registeredUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain(registeredUser.password);
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$\d{2}\$/);
  });

  it('returns consistent status and error message for invalid credentials', async () => {
    const wrongPasswordRes = await request(app).post('/api/auth/login').send({
      email: registeredUser.email,
      password: 'WrongPassword123!',
    });

    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'unknown@example.com',
      password: registeredUser.password,
    });

    expect(wrongPasswordRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(wrongPasswordRes.body.message).toBe(unknownEmailRes.body.message);
  });
});
