import { Router } from 'express';
import { ChatMessage, Topic, Flashcard, Session, Activity } from '../models.js';
import { tutorReply, makeFlashcards } from '../services/tutor.service.js';
import { activeGoal } from './learning.js';
import { aiLimiter } from '../middleware/limits.js';
import { HttpError, wrap, str, num, isId, day } from '../utils.js';

const r = Router();
const loadTopic = async (req) => {
  if (!isId(req.params.topicId)) throw new HttpError(400, 'Invalid topic.');
  const topic = await Topic.findOne({ _id: req.params.topicId, user: req.user._id });
  if (!topic) throw new HttpError(404, 'Topic not found.');
  return topic;
};

r.get('/:topicId/history', wrap(async (req, res) => {
  const topic = await loadTopic(req);
  res.json({ topic, messages: await ChatMessage.find({ user: req.user._id, topic: topic._id }).sort('createdAt').limit(100) });
}));

r.post('/:topicId/message', aiLimiter, wrap(async (req, res) => {
  const topic = await loadTopic(req); const goal = await activeGoal(req.user._id);
  const action = str(req.body.action, 20); const message = str(req.body.message, 2000);
  if (!message && !action) throw new HttpError(400, 'Type a message or choose an action.');
  if (action === 'flashcards') {
    const cards = await makeFlashcards({ user: req.user, topic });
    return res.json({ reply: `I made ${cards.length} flashcards for ${topic.name}. Find them below.`, expression: 'smile', flashcards: cards });
  }
  if (topic.status === 'not_started') { topic.status = 'learning'; }
  topic.lastStudied = new Date(); await topic.save();
  res.json(await tutorReply({ user: req.user, goal, topic, action, message }));
}));

r.delete('/:topicId/history', wrap(async (req, res) => { const t = await loadTopic(req); await ChatMessage.deleteMany({ user: req.user._id, topic: t._id }); res.json({ ok: true }); }));

r.post('/:topicId/ping', wrap(async (req, res) => {
  const t = await loadTopic(req); const sec = num(req.body.seconds, 1, 120, 60);
  await Session.findOneAndUpdate({ user: req.user._id, topic: t._id, date: day() }, { $inc: { seconds: sec } }, { upsert: true });
  await Activity.findOneAndUpdate({ user: req.user._id, date: day(), type: 'study', topic: t._id }, { $inc: { minutes: sec / 60 }, $set: { topicName: t.name } }, { upsert: true });
  res.json({ ok: true });
}));

r.get('/:topicId/flashcards', wrap(async (req, res) => { const t = await loadTopic(req); res.json({ flashcards: await Flashcard.find({ user: req.user._id, topic: t._id }).sort('-createdAt').limit(40) }); }));

r.post('/flashcards/:id/review', wrap(async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.');
  const c = await Flashcard.findOne({ _id: req.params.id, user: req.user._id }); if (!c) throw new HttpError(404, 'Card not found.');
  c.interval = req.body.knew ? Math.min(60, c.interval * 2) : 1; c.due = new Date(Date.now() + c.interval * 864e5); await c.save();
  res.json({ flashcard: c });
}));

export default r;
