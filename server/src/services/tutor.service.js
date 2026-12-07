import { chat, json } from './ai.service.js';
import { ChatMessage, Mistake, Flashcard } from '../models.js';

const ACTIONS = {
  simple: 'The student asked: explain this in the simplest possible language.',
  detail: 'The student asked: explain this in more depth, step by step.',
  example: 'The student asked for a concrete worked example.',
  analogy: 'The student asked for a real-world analogy.',
  hint: 'The student is stuck. Give one small hint, not the full answer.',
  practice: 'Give one practice question on this topic and wait for the answer. Do not reveal the answer.',
  ask: 'Ask the student one question to check their understanding, then wait.',
  summarize: 'Summarize what we have covered so far in 4 short points.',
  mistake: 'Look at the last answer the student gave and explain exactly what went wrong and how to fix it, kindly.',
  tamil: 'Explain the current idea in Tamil (Tanglish if the student writes that way), keeping technical terms in English.',
};
const EXPR = ['neutral', 'smile', 'curious', 'encourage'];

export async function tutorReply({ user, goal, topic, action, message }) {
  const history = await ChatMessage.find({ user: user._id, topic: topic._id }).sort('-createdAt').limit(16);
  const messages = history.reverse().map((m) => ({ role: m.role, content: m.content }));
  const weak = await Mistake.find({ user: user._id, topic: topic._id }).sort('-count').limit(5);
  const userText = message || (action === 'start' ? 'Please start this topic.' : `[${action}]`);
  messages.push({ role: 'user', content: userText });
  const lang = user.prefs?.lang?.startsWith('ta') ? 'The student prefers Tamil; use Tamil with English technical terms.' : '';
  const system = `You are Lizzy, a warm, patient, intelligent personal tutor speaking to ${user.name}. Your replies are spoken aloud, so write plain conversational sentences: no markdown, no bullet symbols, no emojis, under 140 words.
Goal: ${goal.title} (${goal.type}), subject ${goal.subject}. Student level: ${goal.currentLevel}, target: ${goal.targetLevel}. Preferences: ${(goal.preferences || []).join(', ') || 'none'}.
Current topic: ${topic.name}. ${topic.description || ''} Objectives: ${(topic.objectives || []).join('; ')}. Current mastery: ${topic.mastery}%.
Repeated mistakes on this topic: ${weak.map((w) => `${w.concept} (x${w.count})`).join(', ') || 'none recorded'}.
Teach with this process, moving one step per turn based on the conversation so far: 1 check what the student already knows with a quick question, 2 explain simply, 3 break hard ideas into small steps, 4 give a real-world analogy, 5 give an example, 6 give a practice question, 7 ask the student to explain it back, 8 detect misconceptions, 9 re-explain differently if needed, 10 suggest a mastery test when they are ready.
Never give a full answer to a practice question before the student tries. Be encouraging and specific about what they did well. Ask at most one question per turn. ${lang}
${ACTIONS[action] || ''}
Begin your reply with exactly one tag from [neutral] [smile] [curious] [encourage] that fits your expression, then the spoken text.`;
  const raw = (await chat({ system, messages, maxTokens: 700 })).trim();
  const m = raw.match(/^\[(\w+)\]\s*/);
  const expression = m && EXPR.includes(m[1]) ? m[1] : 'smile';
  const reply = raw.replace(/^\[\w+\]\s*/, '');
  await ChatMessage.insertMany([
    { user: user._id, topic: topic._id, role: 'user', content: userText, action: action || 'message' },
    { user: user._id, topic: topic._id, role: 'assistant', content: reply, expression },
  ]);
  return { reply, expression };
}

export async function makeFlashcards({ user, topic }) {
  const data = await json({ system: 'You write concise study flashcards.', prompt: `Create 6 flashcards for the topic "${topic.name}" (${topic.description}). Return {"cards":[{"front":string,"back":string}]}` , maxTokens: 1500 });
  const cards = (data.cards || []).slice(0, 10).filter((c) => c.front && c.back).map((c) => ({ user: user._id, topic: topic._id, front: String(c.front).slice(0, 300), back: String(c.back).slice(0, 500) }));
  return Flashcard.insertMany(cards);
}
