import { Task, Topic } from '../models.js';
import { day, addDays, diffDays } from '../utils.js';

export async function buildPlan(user, goal) {
  const today = day();
  const target = goal.targetDate ? day(goal.targetDate) : addDays(today, 60);
  await Task.deleteMany({ user: user._id, goal: goal._id, done: false });
  const topics = await Topic.find({ goal: goal._id }).sort('order');
  const daysLeft = Math.max(1, diffDays(today, target) + 1);
  const daily = goal.dailyMinutes || 60;
  const todo = topics.filter((t) => t.mastery < 80);
  const need = todo.reduce((s, t) => s + t.estMinutes * (1 - t.mastery / 100), 0);
  const capacity = daysLeft * daily * 0.8;
  const overloaded = need > capacity;
  const scale = overloaded ? Math.max(0.5, capacity / need) : 1;
  const units = [];
  for (const t of todo) {
    const m = Math.max(15, Math.round(t.estMinutes * (1 - t.mastery / 100) * scale));
    if (t.mastery < 50) units.push({ type: 'learn', topic: t, minutes: Math.max(10, Math.round(m * 0.6)) });
    units.push({ type: 'practice', topic: t, minutes: Math.max(10, t.mastery < 50 ? Math.round(m * 0.4) : m) });
  }
  const rows = []; let lastLearned = null;
  const horizon = Math.min(daysLeft, 14);
  for (let i = 0; i < horizon; i++) {
    const date = addDays(today, i); let budget = daily;
    const due = topics.filter((t) => t.mastery > 0 && t.nextRevision && day(t.nextRevision) <= date && !units.some((u) => u.topic._id.equals(t._id)));
    let revBudget = Math.floor(daily * 0.25);
    for (const t of due) { if (revBudget < 10) break; const m = Math.min(15, revBudget); rows.push({ topic: t._id, type: 'revise', title: `Revise: ${t.name}`, date, minutes: m }); revBudget -= m; budget -= m; }
    while (units.length && budget >= 10) {
      const u = units[0];
      if (u.minutes > budget && budget < daily * 0.5) break;
      const m = Math.min(u.minutes, budget);
      rows.push({ topic: u.topic._id, type: u.type, title: `${u.type === 'learn' ? 'Learn' : 'Practice'}: ${u.topic.name}`, date, minutes: m });
      if (u.type === 'learn') lastLearned = u.topic;
      budget -= m; units.shift();
    }
    if (i % 7 === 6 && lastLearned && budget >= 15) rows.push({ topic: lastLearned._id, type: 'test', title: `Weekly check: ${lastLearned.name}`, date, minutes: 20 });
  }
  await Task.insertMany(rows.map((r) => ({ ...r, user: user._id, goal: goal._id })));
  return { created: rows.length, overloaded, neededMinutes: Math.round(need), capacityMinutes: Math.round(capacity), daysLeft };
}

export async function rescheduleIfMissed(user, goal) {
  const missed = await Task.countDocuments({ user: user._id, goal: goal._id, done: false, date: { $lt: day() } });
  if (!missed) return null;
  const plan = await buildPlan(user, goal);
  return { missed, ...plan };
}
