/**
 * Role-based authorization middleware.
 * Requires `authenticate` middleware to have populated `req.user`.
 * @param {...string} allowedRoles
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      status: 'error',
      message: 'Forbidden: insufficient permissions',
    });
  }

  return next();
};

module.exports = authorize;
