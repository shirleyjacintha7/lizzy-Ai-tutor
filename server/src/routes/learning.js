import { Router } from 'express';
import multer from 'multer';
import { Goal, Material, Topic } from '../models.js';
import { extractFromBuffer, extractFromLink } from '../services/document.service.js';
import { generateRoadmap } from '../services/roadmap.service.js';
import { aiLimiter } from '../middleware/limits.js';
import { HttpError, wrap, str, num, isId } from '../utils.js';

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 5 } });
export const activeGoal = (userId) => Goal.findOne({ user: userId, active: true }).sort('-createdAt');
const needGoal = async (req) => { const g = await activeGoal(req.user._id); if (!g) throw new HttpError(400, 'Set up your learning goal first.', 'NO_GOAL'); return g; };

r.get('/goal', wrap(async (req, res) => res.json({ goal: await activeGoal(req.user._id) })));

r.post('/goal', wrap(async (req, res) => {
  const b = req.body;
  const subject = str(b.subject, 160);
  if (!subject) throw new HttpError(400, 'Tell us what you want to learn.');
  if (!b.type) throw new HttpError(400, 'Choose a goal type.');
  const targetDate = b.targetDate ? new Date(b.targetDate) : null;
  if (targetDate && (isNaN(targetDate) || targetDate < new Date(Date.now() - 864e5))) throw new HttpError(400, 'Choose a target date in the future.');
  await Goal.updateMany({ user: req.user._id }, { active: false });
  const goal = await Goal.create({
    user: req.user._id, type: str(b.type, 60), subject, examName: str(b.examName, 160), title: str(b.examName, 160) || subject,
    currentLevel: str(b.currentLevel, 40), targetLevel: str(b.targetLevel, 40), targetDate, dailyMinutes: num(b.dailyMinutes, 15, 600, 60),
    preferences: (Array.isArray(b.preferences) ? b.preferences : []).map((p) => str(p, 60)).slice(0, 8), difficultTopics: str(b.difficultTopics, 600), experience: str(b.experience, 800),
    language: str(b.language, 30) || 'English',
  });
  req.user.onboarded = true; await req.user.save();
  res.status(201).json({ goal });
}));

r.get('/materials', wrap(async (req, res) => { const g = await activeGoal(req.user._id); res.json({ materials: g ? await Material.find({ goal: g._id }).sort('-createdAt').select('-text').lean() : [] }); }));

r.post('/materials', aiLimiter, wrap(async (req, res) => {
  const g = await needGoal(req); const kind = str(req.body.kind, 20);
  let text, title, source;
  if (kind === 'link') { source = str(req.body.url, 500); text = await extractFromLink(source); title = str(req.body.title, 120) || 'Linked document'; }
  else if (['text', 'syllabus', 'topics', 'subject'].includes(kind)) { text = str(req.body.text, 60000); if (text.length < 3) throw new HttpError(400, 'Add some text first.'); title = str(req.body.title, 120) || (kind === 'subject' ? text.slice(0, 60) : 'Pasted ' + kind); }
  else throw new HttpError(400, 'Unknown material type.');
  const m = await Material.create({ user: req.user._id, goal: g._id, kind, title, text, source });
  res.status(201).json({ material: { _id: m._id, kind, title, createdAt: m.createdAt } });
}));

r.post('/materials/upload', upload.array('files', 5), wrap(async (req, res) => {
  const g = await needGoal(req);
  if (!req.files?.length) throw new HttpError(400, 'Choose at least one file.');
  const out = [];
  for (const f of req.files) {
    const text = await extractFromBuffer(f.buffer, f.originalname, f.mimetype);
    const m = await Material.create({ user: req.user._id, goal: g._id, kind: 'file', title: f.originalname.slice(0, 120), text, source: f.originalname });
    out.push({ _id: m._id, kind: 'file', title: m.title, createdAt: m.createdAt });
  }
  res.status(201).json({ materials: out });
}));

r.delete('/materials/:id', wrap(async (req, res) => { if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.'); await Material.deleteOne({ _id: req.params.id, user: req.user._id }); res.json({ ok: true }); }));

r.post('/roadmap/generate', aiLimiter, wrap(async (req, res) => {
  const g = await needGoal(req);
  const topics = await generateRoadmap(req.user, g);
  res.status(201).json({ count: topics.length });
}));

r.get('/roadmap', wrap(async (req, res) => {
  const g = await activeGoal(req.user._id);
  const topics = g ? await Topic.find({ goal: g._id }).sort('order').lean() : [];
  const done = new Set(topics.filter((t) => t.mastery >= 60).map((t) => t.name));
  topics.forEach((t) => { t.ready = t.prerequisites.every((p) => done.has(p)); });
  const chapters = [...new Set(topics.map((t) => t.chapter))].map((name) => {
    const ts = topics.filter((t) => t.chapter === name);
    return { name, topics: ts, progress: Math.round(ts.reduce((s, t) => s + t.mastery, 0) / ts.length), complete: ts.every((t) => t.status === 'mastered') };
  });
  res.json({ goal: g, chapters });
}));

r.post('/topics', wrap(async (req, res) => {
  const g = await needGoal(req); const name = str(req.body.name, 160);
  if (!name) throw new HttpError(400, 'Enter a topic name.');
  const last = await Topic.findOne({ goal: g._id }).sort('-order');
  const t = await Topic.create({ user: req.user._id, goal: g._id, name, description: str(req.body.description, 600), chapter: str(req.body.chapter, 120) || 'My topics',
    difficulty: num(req.body.difficulty, 1, 5, 3), importance: num(req.body.importance, 1, 5, 3), estMinutes: num(req.body.estMinutes, 10, 180, 45), order: (last?.order ?? -1) + 1 });
  res.status(201).json({ topic: t });
}));

r.get('/topics/:id', wrap(async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.');
  const t = await Topic.findOne({ _id: req.params.id, user: req.user._id });
  if (!t) throw new HttpError(404, 'Topic not found.');
  res.json({ topic: t });
}));

r.delete('/topics/:id', wrap(async (req, res) => { if (!isId(req.params.id)) throw new HttpError(400, 'Invalid id.'); await Topic.deleteOne({ _id: req.params.id, user: req.user._id }); res.json({ ok: true }); }));

export default r;
