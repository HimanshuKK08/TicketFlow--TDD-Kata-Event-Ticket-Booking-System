const { verifyToken } = require('../utils/jwt');

const unauthorized = (res, message) =>
  res.status(401).json({
    status: 'error',
    message,
  });

/**
 * Express middleware that authenticates requests using a Bearer JWT.
 * Attaches `{ id, role }` to `req.user` on success.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return unauthorized(res, 'Authentication required');
  }

  try {
    const decoded = verifyToken(token);
    const id = decoded.sub || decoded.id;
    if (!id) {
      return unauthorized(res, 'Invalid token payload');
    }

    req.user = {
      id,
      role: decoded.role,
    };

    return next();
  } catch {
    return unauthorized(res, 'Invalid or expired token');
  }
};

module.exports = authenticate;
