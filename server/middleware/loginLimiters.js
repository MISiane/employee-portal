const rateLimit = require('express-rate-limit');

// Staff often sign in from the same hotel Wi-Fi, so they share one IP address.
// A single limit per IP would let a few typos lock everybody out. Instead we limit
//  - each (IP + email) pair tightly: someone guessing one account is stopped fast
//  - each IP generously: it still stops a script that tries many accounts
// Successful logins are not counted.
const ipKey = typeof rateLimit.ipKeyGenerator === 'function' ? rateLimit.ipKeyGenerator : (ip) => ip;

const emailOf = (req) => {
  const email = req.body && typeof req.body.email === 'string' ? req.body.email : '';
  return email.trim().toLowerCase().slice(0, 254);
};

const tooMany = {
  error: 'Too many failed sign-in attempts. Please wait a few minutes and try again, or ask the Admin office to reset your password.',
};

const loginPerAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
  keyGenerator: (req) => `${ipKey(req.ip)}|${emailOf(req)}`,
});

const loginPerIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
  keyGenerator: (req) => ipKey(req.ip),
});

// Reset requests: a few per hour per email and per IP, so the Admin office is not flooded
const resetMessage = { error: 'Too many requests. Please wait a while, or contact the Admin office directly.' };
const resetRequestLimiters = [
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: resetMessage,
    keyGenerator: (req) => `${ipKey(req.ip)}|${emailOf(req)}`,
  }),
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: resetMessage,
    keyGenerator: (req) => ipKey(req.ip),
  }),
];

module.exports = { loginPerAccountLimiter, loginPerIpLimiter, resetRequestLimiters };
