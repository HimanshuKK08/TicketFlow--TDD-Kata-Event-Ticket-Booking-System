const User = require('../models/User');
const AppError = require('../utils/AppError');
const { generateToken } = require('../utils/jwt');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const requireNonEmptyString = (value, label) => {
  if (!value || typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, `${label} is required`);
  }
  return value;
};

const normalizeEmail = (email) => requireNonEmptyString(email, 'Email').trim().toLowerCase();

const formatUserResponse = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

/**
 * Register a new user with role fixed to 'user'.
 * @param {{ name?: string, email?: string, password?: string }} input
 */
const register = async ({ name, email, password }) => {
  const validName = requireNonEmptyString(name, 'Name').trim();
  const normalizedEmail = normalizeEmail(email);

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError(400, 'Please provide a valid email address');
  }

  if (!password || typeof password !== 'string') {
    throw new AppError(400, 'Password is required');
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      400,
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`
    );
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError(409, 'Email is already registered');
  }

  try {
    const user = await User.create({
      name: validName,
      email: normalizedEmail,
      password,
      role: 'user',
    });

    return { user: formatUserResponse(user) };
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(409, 'Email is already registered');
    }
    throw error;
  }
};

/**
 * Authenticate a user by email and password and issue a JWT.
 * @param {{ email?: string, password?: string }} input
 */
const login = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!password || typeof password !== 'string') {
    throw new AppError(400, 'Password is required');
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = generateToken({
    sub: user._id.toString(),
    role: user.role,
  });

  return {
    token,
    user: formatUserResponse(user),
  };
};

module.exports = {
  register,
  login,
};
