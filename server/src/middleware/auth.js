import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models.js';
import { HttpError, wrap } from '../utils.js';

export const signToken = (user) => jwt.sign({ id: user._id }, config.jwtSecret, { expiresIn: '7d' });
export const requireAuth = wrap(async (req, _res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) throw new HttpError(401, 'Please sign in to continue.');
  let payload;
  try { payload = jwt.verify(h.slice(7), config.jwtSecret); } catch { throw new HttpError(401, 'Your session expired. Please sign in again.'); }
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'Account not found.');
  req.user = user; next();
});
export const errorHandler = (err, _req, res, _next) => {
  if (err.name === 'MulterError') err = new HttpError(400, err.message);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && !err.status ? 'Something went wrong on our side. Please try again.' : err.message, code: err.code });
};
