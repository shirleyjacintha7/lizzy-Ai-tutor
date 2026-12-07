import rateLimit from 'express-rate-limit';
// Per-user limit on anything that calls the paid AI API, so one account cannot burn the quota.
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => String(req.user?._id || req.ip),
  message: { error: 'You are going a little fast. Give Lizzy a minute and try again.' },
});
