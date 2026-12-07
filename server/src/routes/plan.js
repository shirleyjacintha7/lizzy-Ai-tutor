import { Router } from 'express';
import { Task, Topic, Assessment, Activity } from '../models.js';
import { buildPlan, rescheduleIfMissed } from '../services/scheduler.service.js';
import { studentProfile } from '../services/analytics.service.js';
import { avatarConfig } from '../services/avatar.service.js';
import { voiceDefaults } from '../services/voice.service.js';
import { activeGoal } from './learning.js';
import { HttpError, wrap, isId, day, addDays } from '../utils.js';

const r = Router();
const needGoal = async (req) => { const g = await activeGoal(req.user._id); if (!g) throw new HttpError(400, 'Set up your learning goal first.', 'NO_GOAL'); return g; };

r.get('/plan', wrap(async (req, res) => {
  const g = await needGoal(req);
  const rescheduled = await rescheduleIfMissed(req.user, g);
  const tasks = await Task.find({ user: req.user._id, goal: g._id, date: { $gte: addDays(day(), -7) } }).sort('date createdAt').populate('topic', 'name').lean();
  res.json({ tasks, rescheduled, today: day() });
}));

r.post('/plan/generate', wrap(async (req, res) => {
  const g = await needGoal(req);
  if (!(await Topic.countDocuments({ goal: g._id }))) throw new HttpError(400, 'Create your roadmap before planning.');
  res.json(await buildPlan(req.user, g));
}));

r.patch('/plan/tasks/:id', wrap(async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.');
  const t = await Task.findOne({ _id: req.params.id, user: req.user._id }); if (!t) throw new HttpError(404, 'Task not found.');
  const done = !!req.body.done;
  if (done !== t.done) {
    t.done = done; t.doneAt = done ? new Date() : undefined; await t.save();
    if (done) await Activity.create({ user: req.user._id, date: day(), type: t.type, minutes: t.minutes, topic: t.topic, topicName: t.title.replace(/^[^:]+:\s*/, '') });
    else await Activity.deleteOne({ user: req.user._id, date: day(), type: t.type, topic: t.topic, minutes: t.minutes });
  }
  res.json({ task: t });
}));

r.get('/dashboard', wrap(async (req, res) => {
  const g = await activeGoal(req.user._id);
  if (!g) return res.json({ goal: null });
  const rescheduled = await rescheduleIfMissed(req.user, g);
  const [topics, today, recent, profile, upcoming] = await Promise.all([
    Topic.find({ goal: g._id }).sort('order').lean(),
    Task.find({ user: req.user._id, goal: g._id, date: day() }).populate('topic', 'name').lean(),
    Assessment.find({ user: req.user._id, goal: g._id, status: 'submitted' }).sort('-submittedAt').limit(4).select('title score submittedAt').lean(),
    studentProfile(req.user, g),
    Topic.find({ goal: g._id, nextRevision: { $lte: new Date(Date.now() + 3 * 864e5) }, mastery: { $gt: 0 } }).sort('nextRevision').limit(4).select('name nextRevision mastery').lean(),
  ]);
  const mastered = topics.filter((t) => t.status === 'mastered').length;
  const overall = topics.length ? Math.round(topics.reduce((s, t) => s + t.mastery, 0) / topics.length) : 0;
  const done = new Set(topics.filter((t) => t.mastery >= 60).map((t) => t.name));
  const next = topics.find((t) => t.status === 'learning' || t.status === 'practicing') || topics.find((t) => t.status === 'not_started' && t.prerequisites.every((p) => done.has(p))) || topics.find((t) => t.status !== 'mastered');
  const chapters = [...new Set(topics.map((t) => t.chapter))].map((name) => { const ts = topics.filter((t) => t.chapter === name); return { name, complete: ts.every((t) => t.status === 'mastered'), progress: Math.round(ts.reduce((s, t) => s + t.mastery, 0) / ts.length) }; });
  const daysLeft = g.targetDate ? Math.max(0, Math.ceil((new Date(g.targetDate) - new Date()) / 864e5)) : null;
  res.json({ goal: g, rescheduled, today, overall, mastered, total: topics.length, daysLeft, nextLesson: next, mastery: topics.filter((t) => t.mastery > 0).sort((a, b) => b.mastery - a.mastery).slice(0, 8).map((t) => ({ name: t.name, mastery: t.mastery })), upcoming, recent, profile, chapters, hasPlan: today.length > 0 || (await Task.countDocuments({ goal: g._id, done: false })) > 0 });
}));

r.get('/profile', wrap(async (req, res) => { const g = await activeGoal(req.user._id); res.json({ profile: await studentProfile(req.user, g), goal: g }); }));
r.get('/avatar/config', (_req, res) => res.json({ avatar: avatarConfig(), voice: voiceDefaults }));

export default r;
