import { json } from './ai.service.js';
import { Topic, Material, Subject, Roadmap } from '../models.js';
import { num, str } from '../utils.js';

// A regenerated roadmap must not wipe the student's record: topics with the same name keep their progress.
const keep = (o) => (o ? { mastery: o.mastery, status: o.status, results: o.results, nextRevision: o.nextRevision, revisionCount: o.revisionCount, lastStudied: o.lastStudied } : {});

export async function generateRoadmap(user, goal) {
  const mats = await Material.find({ goal: goal._id }).sort('createdAt');
  const source = mats.length ? mats.map((m) => `### ${m.title} (${m.kind})\n${m.text}`).join('\n\n').slice(0, 30000) : `Subject: ${goal.subject}`;
  const data = await json({
    system: 'You are a curriculum designer. Build a structured syllabus from the student material. Only use topics supported by the material or clearly required by the stated subject and goal.',
    prompt: `Goal: ${goal.title} (${goal.type}); subject: ${goal.subject}; exam/project: ${goal.examName || 'n/a'}; current level: ${goal.currentLevel}; target level: ${goal.targetLevel}; known difficult areas: ${goal.difficultTopics || 'none'}.
Material:\n${source}

Return {"summary": string, "chapters":[{"name": string, "topics":[{"name": string, "description": string (1-2 sentences), "difficulty": 1-5, "importance": 1-5, "prerequisites": [exact names of earlier topics], "objectives": [2-4 learning objectives], "estMinutes": 15-120}]}]}
Order chapters and topics in a sensible learning order. At most 12 chapters and 60 topics in total.`,
    maxTokens: 8000,
  });
  const chapters = Array.isArray(data.chapters) ? data.chapters : [];
  if (!chapters.length) throw new Error('empty roadmap');
  const old = new Map((await Topic.find({ goal: goal._id }).lean()).map((t) => [t.name.trim().toLowerCase(), t]));
  await Topic.deleteMany({ goal: goal._id });
  await Subject.findOneAndUpdate({ goal: goal._id }, { user: user._id, goal: goal._id, name: goal.subject }, { upsert: true });
  const docs = []; let order = 0;
  for (const ch of chapters) for (const t of ch.topics || []) {
    if (docs.length >= 60 || !t.name) continue;
    docs.push({ user: user._id, goal: goal._id, chapter: str(ch.name, 120) || 'General', name: str(t.name, 160), description: str(t.description, 600),
      difficulty: num(t.difficulty, 1, 5, 3), importance: num(t.importance, 1, 5, 3), prerequisites: (t.prerequisites || []).map((p) => str(p, 160)).slice(0, 6),
      objectives: (t.objectives || []).map((p) => str(p, 200)).slice(0, 5), estMinutes: num(t.estMinutes, 10, 180, 45), order: order++,
      ...keep(old.get(str(t.name, 160).toLowerCase())) });
  }
  await Roadmap.findOneAndUpdate({ goal: goal._id }, { user: user._id, goal: goal._id, summary: str(data.summary, 800), chapters: chapters.map((c) => str(c.name, 120)) }, { upsert: true });
  return Topic.insertMany(docs);
}
