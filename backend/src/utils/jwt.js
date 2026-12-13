const jwt = require('jsonwebtoken');

/**
 * Retrieve the JWT secret from environment variables, failing safely if missing.
 * @returns {string}
 */
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

/**
 * Sign a JWT for an authenticated user.
 * @param {{ sub: string, role: string }} payload
 * @returns {string}
 */
const generateToken = (payload) => {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Verify a JWT using the configured environment secret.
 * @param {string} token
 * @returns {import('jsonwebtoken').JwtPayload}
 */
const verifyToken = (token) => {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
};

module.exports = {
  generateToken,
  verifyToken,
};
