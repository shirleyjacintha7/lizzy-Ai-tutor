import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { User } from '../models.js';
import { config } from '../config.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { sendMail, emailEnabled } from '../services/email.service.js';
import { HttpError, wrap, str, emailOk } from '../utils.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } });
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, onboarded: u.onboarded, prefs: u.prefs, verified: u.verified });
const strongEnough = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 100;

async function sendVerify(user) {
  const token = crypto.randomBytes(32).toString('hex');
  user.verifyHash = hash(token); await user.save();
  const link = `${config.clientUrl}/verify/${token}`;
  await sendMail({ to: user.email, subject: 'Verify your email', text: 'Welcome. Confirm your email to start learning.', link });
  return !emailEnabled && !config.prod ? link : undefined;
}

r.post('/signup', limiter, wrap(async (req, res) => {
  const name = str(req.body.name, 80), email = str(req.body.email, 160).toLowerCase(), { password } = req.body;
  if (name.length < 2) throw new HttpError(400, 'Enter your name.');
  if (!emailOk(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (!strongEnough(password)) throw new HttpError(400, 'Use a password with at least 8 characters.');
  if (await User.findOne({ email })) throw new HttpError(409, 'An account with this email already exists. Try signing in.');
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), verified: !config.requireVerify });
  if (!config.requireVerify) return res.status(201).json({ token: signToken(user), user: publicUser(user) });
  const devLink = await sendVerify(user);
  res.status(201).json({ message: 'Check your inbox to verify your email.', devLink });
}));

r.post('/verify', limiter, wrap(async (req, res) => {
  const user = await User.findOne({ verifyHash: hash(str(req.body.token, 200)) });
  if (!user) throw new HttpError(400, 'This verification link is invalid or already used.');
  user.verified = true; user.verifyHash = undefined; await user.save();
  res.json({ token: signToken(user), user: publicUser(user) });
}));

r.post('/resend', limiter, wrap(async (req, res) => {
  const user = await User.findOne({ email: str(req.body.email, 160).toLowerCase() });
  const devLink = user && !user.verified ? await sendVerify(user) : undefined;
  res.json({ message: 'If that account needs verification, a new link is on its way.', devLink });
}));

r.post('/login', limiter, wrap(async (req, res) => {
  const user = await User.findOne({ email: str(req.body.email, 160).toLowerCase() });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password))) throw new HttpError(401, 'Email or password is incorrect.');
  if (!user.verified) throw new HttpError(403, 'Verify your email before signing in.', 'UNVERIFIED');
  res.json({ token: signToken(user), user: publicUser(user) });
}));

r.post('/forgot', limiter, wrap(async (req, res) => {
  const user = await User.findOne({ email: str(req.body.email, 160).toLowerCase() });
  let devLink;
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetHash = hash(token); user.resetExpires = new Date(Date.now() + 3600e3); await user.save();
    const link = `${config.clientUrl}/reset/${token}`;
    await sendMail({ to: user.email, subject: 'Reset your password', text: 'Use this link within one hour to choose a new password.', link });
    if (!emailEnabled && !config.prod) devLink = link;
  }
  res.json({ message: 'If an account exists for that email, a reset link is on its way.', devLink });
}));

r.post('/reset', limiter, wrap(async (req, res) => {
  if (!strongEnough(req.body.password)) throw new HttpError(400, 'Use a password with at least 8 characters.');
  const user = await User.findOne({ resetHash: hash(str(req.body.token, 200)), resetExpires: { $gt: new Date() } });
  if (!user) throw new HttpError(400, 'This reset link is invalid or expired. Request a new one.');
  user.password = await bcrypt.hash(req.body.password, 12); user.resetHash = undefined; user.resetExpires = undefined; await user.save();
  res.json({ message: 'Password updated. You can sign in now.' });
}));

r.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

r.patch('/me', requireAuth, wrap(async (req, res) => {
  const u = req.user, b = req.body;
  if (b.name !== undefined) { if (str(b.name, 80).length < 2) throw new HttpError(400, 'Enter your name.'); u.name = str(b.name, 80); }
  if (b.prefs) {
    const p = b.prefs;
    if (p.voiceURI !== undefined) u.prefs.voiceURI = str(p.voiceURI, 300);
    if (p.rate !== undefined) u.prefs.rate = Math.min(1.6, Math.max(0.6, Number(p.rate) || 1));
    if (p.lang !== undefined) u.prefs.lang = str(p.lang, 12);
    if (p.voiceOn !== undefined) u.prefs.voiceOn = !!p.voiceOn;
    if (['light', 'dark'].includes(p.theme)) u.prefs.theme = p.theme;
  }
  await u.save(); res.json({ user: publicUser(u) });
}));

r.post('/me/password', requireAuth, limiter, wrap(async (req, res) => {
  if (!(await bcrypt.compare(String(req.body.current || ''), req.user.password))) throw new HttpError(400, 'Your current password is incorrect.');
  if (!strongEnough(req.body.next)) throw new HttpError(400, 'Use a new password with at least 8 characters.');
  req.user.password = await bcrypt.hash(req.body.next, 12); await req.user.save();
  res.json({ message: 'Password changed.' });
}));

export default r;
