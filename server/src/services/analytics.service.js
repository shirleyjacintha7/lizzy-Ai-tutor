import { Activity, Assessment, Mistake, Topic } from '../models.js';
import { day, addDays, diffDays } from '../utils.js';

export async function studentProfile(user, goal) {
  const today = day();
  const acts = await Activity.find({ user: user._id, date: { $gte: addDays(today, -60) } });
  const byDay = {}; acts.forEach((a) => { byDay[a.date] = (byDay[a.date] || 0) + a.minutes; });
  let streak = 0, cursor = byDay[today] ? today : addDays(today, -1);
  while (byDay[cursor]) { streak++; cursor = addDays(cursor, -1); }
  const weekly = Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6); return { date: d, label: new Date(`${d}T12:00:00`).toLocaleDateString('en', { weekday: 'short' }), minutes: byDay[d] || 0 }; });
  const done = await Assessment.find({ user: user._id, goal: goal?._id, status: 'submitted' }).sort('-submittedAt').limit(30);
  const accuracy = done.length ? Math.round(done.reduce((s, a) => s + a.accuracy, 0) / done.length) : null;
  const rated = done.filter((a) => a.confidence);
  const topics = goal ? await Topic.find({ goal: goal._id }).sort('order') : [];
  const mistakes = await Mistake.find({ user: user._id, count: { $gte: 2 } }).sort('-count').limit(6).populate('topic', 'name');
  const active14 = Array.from({ length: 14 }, (_, i) => byDay[addDays(today, -i)]).filter(Boolean).length;
  const weeks = Math.max(1, Math.ceil(Math.max(1, acts.length ? diffDays(acts.map((a) => a.date).sort()[0], today) : 1) / 7));
  return {
    streak, weekly, accuracy,
    totalMinutes7: weekly.reduce((s, w) => s + w.minutes, 0),
    consistency: Math.round((active14 / 14) * 100),
    learningSpeed: topics.length ? +(topics.filter((t) => t.status === 'mastered').length / weeks).toFixed(1) : 0,
    avgConfidence: rated.length ? +(rated.reduce((s, a) => s + a.confidence, 0) / rated.length).toFixed(1) : null,
    weakTopics: topics.filter((t) => t.results.length && t.mastery < 60).slice(0, 5).map((t) => ({ _id: t._id, name: t.name, mastery: t.mastery })),
    strongTopics: topics.filter((t) => t.mastery >= 80).slice(0, 5).map((t) => ({ _id: t._id, name: t.name, mastery: t.mastery })),
    repeatedMistakes: mistakes.map((m) => ({ concept: m.concept, topic: m.topic?.name, count: m.count })),
    quizHistory: done.slice(0, 8).reverse().map((a) => ({ id: a._id, title: a.title, score: a.score, at: a.submittedAt })),
    revisionPerformance: topics.filter((t) => t.revisionCount > 1).slice(0, 5).map((t) => ({ name: t.name, revisions: t.revisionCount, mastery: t.mastery })),
  };
}
