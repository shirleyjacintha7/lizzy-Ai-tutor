import { Router } from 'express';
import { Assessment, Topic } from '../models.js';
import { createAssessment, gradeAssessment, publicAssessment } from '../services/assessment.service.js';
import { activeGoal } from './learning.js';
import { aiLimiter } from '../middleware/limits.js';
import { HttpError, wrap, num, isId } from '../utils.js';

const r = Router();

r.get('/', wrap(async (req, res) => res.json({ assessments: await Assessment.find({ user: req.user._id }).sort('-createdAt').limit(30).select('title kind status score createdAt submittedAt timed').lean() })));

r.post('/', aiLimiter, wrap(async (req, res) => {
  const goal = await activeGoal(req.user._id); if (!goal) throw new HttpError(400, 'Set up your learning goal first.');
  const kind = ['quiz', 'mastery', 'mock'].includes(req.body.kind) ? req.body.kind : 'quiz';
  let topic = null;
  if (kind !== 'mock') {
    if (!isId(req.body.topicId)) throw new HttpError(400, 'Choose a topic.');
    topic = await Topic.findOne({ _id: req.body.topicId, user: req.user._id }); if (!topic) throw new HttpError(404, 'Topic not found.');
  }
  const a = await createAssessment({ user: req.user, goal, topic, kind, count: num(req.body.count, 3, kind === 'mock' ? 30 : 15, kind === 'mock' ? 15 : 6), types: req.body.types, timed: !!req.body.timed || kind === 'mock', minutes: req.body.minutes });
  res.status(201).json({ assessment: publicAssessment(a) });
}));

r.get('/:id', wrap(async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.');
  const a = await Assessment.findOne({ _id: req.params.id, user: req.user._id }); if (!a) throw new HttpError(404, 'Test not found.');
  res.json({ assessment: publicAssessment(a) });
}));

r.post('/:id/submit', aiLimiter, wrap(async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.');
  const a = await Assessment.findOne({ _id: req.params.id, user: req.user._id }); if (!a) throw new HttpError(404, 'Test not found.');
  if (a.status === 'submitted') throw new HttpError(409, 'This test was already submitted.');
  const answers = Array.isArray(req.body.answers) ? req.body.answers.slice(0, a.questions.length) : [];
  while (answers.length < a.questions.length) answers.push('');
  await gradeAssessment({ a, user: req.user, answers, seconds: req.body.seconds, confidence: req.body.confidence });
  res.json({ assessment: publicAssessment(a) });
}));

export default r;
