import { json } from './ai.service.js';
import { Assessment, Topic, Mistake, Activity } from '../models.js';
import { day, num } from '../utils.js';

const TYPES = ['mcq', 'truefalse', 'short', 'problem', 'coding'];

export async function createAssessment({ user, goal, topic, kind, count, types, timed, minutes }) {
  const useTypes = (types || []).filter((t) => TYPES.includes(t));
  if (!useTypes.length) useTypes.push('mcq', 'truefalse', 'short');
  let scope, title;
  if (kind === 'mock') {
    const topics = await Topic.find({ goal: goal._id }).sort('-importance order').limit(15);
    if (!topics.length) throw Object.assign(new Error('Generate a roadmap first.'), { status: 400 });
    scope = topics.map((t) => `${t.name}: ${t.description}`).join('\n'); title = `Mock exam: ${goal.title}`;
  } else { scope = `${topic.name}: ${topic.description}\nObjectives: ${(topic.objectives || []).join('; ')}`; title = `${kind === 'mastery' ? 'Mastery check' : 'Quiz'}: ${topic.name}`; }
  const data = await json({
    system: 'You write fair, accurate exam questions that test understanding, not trivia. Each question must have one unambiguous correct answer.',
    prompt: `Subject: ${goal.subject}. Student level: ${goal.currentLevel}. Scope:\n${scope}\n\nWrite ${count} questions using only these types: ${useTypes.join(', ')}.
Return {"questions":[{"type": one of the types, "prompt": string, "options": [4 strings, only for mcq], "answer": string (for mcq: the exact text of the correct option; for truefalse: "True" or "False"; otherwise a model answer), "explanation": string, "concept": short concept name}]}`,
    maxTokens: 6000,
  });
  const questions = (data.questions || []).filter((q) => q.prompt && q.answer && useTypes.includes(q.type)).slice(0, count).map((q) => ({
    type: q.type, prompt: String(q.prompt), options: q.type === 'mcq' ? (q.options || []).map(String).slice(0, 4) : q.type === 'truefalse' ? ['True', 'False'] : [],
    answer: String(q.answer), explanation: String(q.explanation || ''), concept: String(q.concept || topic?.name || 'General').slice(0, 80),
  }));
  if (!questions.length) throw Object.assign(new Error('The AI could not produce questions. Please try again.'), { status: 502 });
  return Assessment.create({ user: user._id, goal: goal._id, topic: topic?._id, title, kind, timed: !!timed, timeLimitSec: timed ? num(minutes, 1, 180, 20) * 60 : 0, questions });
}

export const publicAssessment = (a) => {
  const o = a.toObject();
  if (a.status !== 'submitted') o.questions = o.questions.map(({ answer, explanation, ...q }) => q);
  return o;
};

export async function gradeAssessment({ a, user, answers, seconds, confidence }) {
  const open = [];
  const graded = a.questions.map((q, i) => {
    const given = String(answers[i] ?? '').trim();
    if (['mcq', 'truefalse'].includes(q.type)) { const ok = given.toLowerCase() === q.answer.trim().toLowerCase(); return { correct: ok, score: ok ? 1 : 0, feedback: ok ? '' : q.explanation }; }
    open.push(i); return { correct: false, score: 0, feedback: '' };
  });
  if (open.length) {
    const res = await json({
      system: 'You grade student answers strictly but fairly against a model answer. Accept different wording or code if it is correct. Give brief feedback addressed to the student.',
      prompt: JSON.stringify(open.map((i) => ({ i, question: a.questions[i].prompt, modelAnswer: a.questions[i].answer, studentAnswer: String(answers[i] ?? '').slice(0, 3000) }))) + '\nReturn {"results":[{"i":number,"score":0 to 1,"feedback":string}]}',
      maxTokens: 3000,
    });
    for (const r of res.results || []) if (graded[r.i]) { const s = num(r.score, 0, 1, 0); graded[r.i] = { correct: s >= 0.7, score: s, feedback: String(r.feedback || '') }; }
  }
  const total = graded.reduce((s, g) => s + g.score, 0);
  const score = Math.round((total / graded.length) * 100);
  const wrong = graded.map((g, i) => ({ g, q: a.questions[i], i })).filter((x) => !x.g.correct);
  const concepts = {}; wrong.forEach((x) => { concepts[x.q.concept] = (concepts[x.q.concept] || 0) + 1; });
  for (const [concept, n] of Object.entries(concepts)) if (a.topic) {
    await Mistake.findOneAndUpdate({ user: user._id, topic: a.topic, concept }, { $inc: { count: n }, $set: { lastAt: new Date() } }, { upsert: true });
  }
  const byType = {}; a.questions.forEach((q, i) => { const t = (byType[q.type] ||= { right: 0, total: 0 }); t.total++; if (graded[i].correct) t.right++; });
  let feedback = '';
  try {
    const f = await json({ system: 'You are an encouraging tutor writing actionable feedback.', prompt: `Score ${score}%. Weak concepts: ${Object.keys(concepts).join(', ') || 'none'}. Accuracy by type: ${JSON.stringify(byType)}. Return {"feedback": "3 to 5 short sentences with specific next steps"}`, maxTokens: 600 });
    feedback = String(f.feedback || '');
  } catch { feedback = ''; }
  Object.assign(a, { status: 'submitted', answers: answers.map(String), graded, score, accuracy: score, seconds: num(seconds, 0, 36000, 0), confidence: num(confidence, 1, 5, undefined), submittedAt: new Date(),
    analysis: { weakConcepts: Object.keys(concepts), byType, feedback, mistakeCount: wrong.length } });
  await a.save();
  if (a.topic) await updateMastery(a.topic, score, a._id);
  await Activity.create({ user: user._id, date: day(), type: 'test', minutes: Math.max(1, Math.round((a.seconds || 0) / 60)), topic: a.topic, topicName: a.title.replace(/^[^:]+:\s*/, '') });
  return a;
}

async function updateMastery(topicId, score, assessmentId) {
  const t = await Topic.findById(topicId); if (!t) return;
  t.mastery = t.results.length ? Math.round(t.mastery * 0.4 + score * 0.6) : score;
  t.results.push({ assessment: assessmentId, score, at: new Date() });
  t.status = t.mastery >= 80 ? 'mastered' : t.mastery >= 50 ? 'practicing' : 'learning';
  const gap = t.mastery < 50 ? 1 : t.mastery < 70 ? 3 : t.mastery < 85 ? 7 : 14;
  t.nextRevision = new Date(Date.now() + gap * 864e5); t.revisionCount += 1; t.lastStudied = new Date();
  await t.save();
}
