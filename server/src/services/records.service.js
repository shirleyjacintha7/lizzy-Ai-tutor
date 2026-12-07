import { Activity, Assessment, ChatMessage, Goal, Mistake, Topic } from '../models.js';
import { day, addDays } from '../utils.js';

// The student's permanent record: built from everything they have ever done, across all goals.
export async function buildRecords(user, goal) {
  const today = day();
  const [acts, tests, mistakes, goals, msgCount, topics] = await Promise.all([
    Activity.find({ user: user._id }).sort('date').lean(),
    Assessment.find({ user: user._id, status: 'submitted' }).sort('submittedAt').select('title kind score seconds submittedAt topic confidence analysis.weakConcepts').lean(),
    Mistake.find({ user: user._id }).sort('-count').limit(30).populate('topic', 'name').lean(),
    Goal.find({ user: user._id }).sort('-createdAt').select('title type subject active createdAt targetDate').lean(),
    ChatMessage.countDocuments({ user: user._id, role: 'user' }),
    goal ? Topic.find({ goal: goal._id }).sort('order').lean() : [],
  ]);

  const byDay = {}, byTopic = {};
  for (const a of acts) {
    byDay[a.date] = (byDay[a.date] || 0) + a.minutes;
    if (a.topic) byTopic[a.topic] = (byTopic[a.topic] || 0) + a.minutes;
  }
  const dates = Object.keys(byDay).sort();
  let best = 0, run = 0, prev = null;
  for (const d of dates) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  let current = 0, cur = byDay[today] ? today : addDays(today, -1);
  while (byDay[cur]) { current++; cur = addDays(cur, -1); }

  const scores = tests.map((t) => t.score);
  const nameOf = new Map(topics.map((t) => [String(t._id), t.name]));
  const testsByTopic = {};
  tests.forEach((t) => { if (t.topic) (testsByTopic[t.topic] ||= []).push(t.score); });

  return {
    totals: {
      minutes: Math.round(Object.values(byDay).reduce((s, m) => s + m, 0)),
      activeDays: dates.length, bestStreak: best, currentStreak: current,
      tests: tests.length, avgScore: scores.length ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length) : null,
      bestScore: scores.length ? Math.max(...scores) : null, questionsAsked: msgCount,
      mastered: topics.filter((t) => t.status === 'mastered').length, topics: topics.length,
      since: acts[0]?.date || null,
    },
    heatmap: Array.from({ length: 140 }, (_, i) => { const d = addDays(today, i - 139); return { date: d, minutes: Math.round(byDay[d] || 0) }; }),
    scoreTrend: tests.map((t) => ({ date: day(t.submittedAt), title: t.title, kind: t.kind, score: t.score })),
    topics: topics.map((t) => ({
      id: t._id, name: t.name, chapter: t.chapter, mastery: t.mastery, status: t.status, minutes: Math.round(byTopic[t._id] || 0),
      tests: (testsByTopic[t._id] || []).length, lastScore: (testsByTopic[t._id] || []).slice(-1)[0] ?? null, revisions: t.revisionCount, lastStudied: t.lastStudied, nextRevision: t.nextRevision,
    })),
    mistakes: mistakes.map((m) => ({ concept: m.concept, topic: m.topic?.name || 'Earlier topic', count: m.count, lastAt: m.lastAt })),
    timeline: [
      ...acts.slice(-60).map((a) => ({ date: a.date, kind: a.type, minutes: Math.round(a.minutes), label: a.topicName || nameOf.get(String(a.topic)) || 'Study' })),
      ...tests.slice(-20).map((t) => ({ date: day(t.submittedAt), kind: 'score', score: t.score, label: t.title })),
    ].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 40),
    goals,
  };
}

const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function recordsCsv(r) {
  const rows = [['section', 'date', 'item', 'detail', 'value']];
  r.heatmap.filter((d) => d.minutes).forEach((d) => rows.push(['study', d.date, 'minutes studied', '', d.minutes]));
  r.scoreTrend.forEach((t) => rows.push(['test', t.date, t.title, t.kind, `${t.score}%`]));
  r.topics.forEach((t) => rows.push(['topic', t.lastStudied ? day(t.lastStudied) : '', t.name, t.status, `${t.mastery}%`]));
  r.mistakes.forEach((m) => rows.push(['mistake', m.lastAt ? day(m.lastAt) : '', m.concept, m.topic, m.count]));
  return rows.map((row) => row.map(q).join(',')).join('\n');
}
