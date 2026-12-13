require('../setup/testEnv');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
} = require('../setup/testDb');

/**
 * Load the authentication middleware when implemented.
 * Returns null during the RED phase if the module does not yet exist.
 */
const loadAuthMiddleware = () => {
  try {
    return require('../../src/middleware/auth');
  } catch {
    return null;
  }
};

describe('JWT Generation & Verification', () => {
  const testUser = {
    name: 'JWT User',
    email: 'jwt.user@example.com',
    password: 'Password123!',
  };

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(testUser);
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('generates a valid JWT signed with the environment secret containing user id, role, and expiry', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.split('.')).toHaveLength(3);

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.id || decoded.userId || decoded.sub).toBeDefined();
    expect(decoded.role).toBe('user');
    expect(decoded.exp).toBeDefined();
    expect(decoded.exp).toBeGreaterThan(decoded.iat);

    expect(() => jwt.verify(res.body.token, 'wrong-secret')).toThrow();
    expect(JSON.stringify(res.body)).not.toContain(process.env.JWT_SECRET);
  });
});

describe('Authentication Middleware', () => {
  let testApp;
  let authMiddleware;

  beforeAll(() => {
    authMiddleware = loadAuthMiddleware();
    testApp = express();
    testApp.use(express.json());

    if (authMiddleware) {
      testApp.get('/test-protected', authMiddleware, (req, res) => {
        res.status(200).json({ user: req.user });
      });
    }
  });

  it('allows access to a protected route with a valid Bearer JWT and attaches user identity to req.user', async () => {
    expect(authMiddleware).toEqual(expect.any(Function));

    const token = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(testApp)
      .get('/test-protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: '507f1f77bcf86cd799439011',
      role: 'user',
    });
  });

  it('rejects access without an Authorization header', async () => {
    expect(authMiddleware).toEqual(expect.any(Function));

    const res = await request(testApp).get('/test-protected');

    expect(res.status).toBe(401);
  });

  it('rejects access when Authorization header does not use Bearer token format', async () => {
    expect(authMiddleware).toEqual(expect.any(Function));

    const token = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(testApp)
      .get('/test-protected')
      .set('Authorization', token);

    expect(res.status).toBe(401);
  });

  it('rejects access with a malformed JWT', async () => {
    expect(authMiddleware).toEqual(expect.any(Function));

    const res = await request(testApp)
      .get('/test-protected')
      .set('Authorization', 'Bearer not.a.valid.jwt');

    expect(res.status).toBe(401);
  });

  it('rejects access with an invalid JWT signed with a different secret', async () => {
    expect(authMiddleware).toEqual(expect.any(Function));

    const invalidToken = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'user' },
      'different-secret',
      { expiresIn: '1h' }
    );

    const res = await request(testApp)
      .get('/test-protected')
      .set('Authorization', `Bearer ${invalidToken}`);

    expect(res.status).toBe(401);
  });

  it('rejects access with an expired JWT', async () => {
    expect(authMiddleware).toEqual(expect.any(Function));

    const expiredToken = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const res = await request(testApp)
      .get('/test-protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
  });
});
