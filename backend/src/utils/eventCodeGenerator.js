const crypto = require('crypto');

const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const EVENT_CODE_LENGTH = 6;

/**
 * Generate a cryptographically random 6-character alphanumeric eventCode.
 * @returns {string}
 */
const generateEventCode = () => {
  let code = '';
  for (let i = 0; i < EVENT_CODE_LENGTH; i += 1) {
    code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return code;
};

module.exports = {
  generateEventCode,
  EVENT_CODE_LENGTH,
};
