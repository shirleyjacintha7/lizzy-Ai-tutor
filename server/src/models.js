import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (n) => ({ type: Schema.Types.ObjectId, ref: n, index: true });

export const User = model('User', new Schema({
  name: String, email: { type: String, unique: true, lowercase: true, trim: true }, password: String,
  verified: { type: Boolean, default: false }, verifyHash: String, resetHash: String, resetExpires: Date,
  onboarded: { type: Boolean, default: false },
  prefs: { voiceURI: String, rate: { type: Number, default: 1 }, lang: { type: String, default: 'en-IN' }, voiceOn: { type: Boolean, default: true }, theme: { type: String, default: 'light' } },
}, { timestamps: true }));

export const Goal = model('Goal', new Schema({
  user: ref('User'), type: String, title: String, subject: String, examName: String,
  currentLevel: String, targetLevel: String, targetDate: Date, dailyMinutes: { type: Number, default: 60 },
  preferences: [String], difficultTopics: String, experience: String, language: { type: String, default: 'English' },
  active: { type: Boolean, default: true },
}, { timestamps: true }));

export const Subject = model('Subject', new Schema({ user: ref('User'), goal: ref('Goal'), name: String }, { timestamps: true }));
export const Material = model('Material', new Schema({ user: ref('User'), goal: ref('Goal'), kind: String, title: String, text: String, source: String }, { timestamps: true }));
export const Roadmap = model('Roadmap', new Schema({ user: ref('User'), goal: ref('Goal'), summary: String, chapters: [String] }, { timestamps: true }));

export const Topic = model('Topic', new Schema({
  user: ref('User'), goal: ref('Goal'), chapter: { type: String, default: 'General' }, name: String, description: String,
  difficulty: { type: Number, default: 3 }, importance: { type: Number, default: 3 }, prerequisites: [String], objectives: [String],
  estMinutes: { type: Number, default: 45 }, order: { type: Number, default: 0 },
  mastery: { type: Number, default: 0 }, status: { type: String, enum: ['not_started', 'learning', 'practicing', 'mastered'], default: 'not_started' },
  nextRevision: Date, revisionCount: { type: Number, default: 0 }, lastStudied: Date,
  results: [{ assessment: Schema.Types.ObjectId, score: Number, at: Date }],
}, { timestamps: true }));

export const Task = model('Task', new Schema({
  user: ref('User'), goal: ref('Goal'), topic: { type: Schema.Types.ObjectId, ref: 'Topic' }, title: String,
  type: { type: String, enum: ['learn', 'practice', 'revise', 'test'] }, date: { type: String, index: true }, minutes: Number,
  done: { type: Boolean, default: false }, doneAt: Date,
}, { timestamps: true }));

export const Assessment = model('Assessment', new Schema({
  user: ref('User'), goal: ref('Goal'), topic: { type: Schema.Types.ObjectId, ref: 'Topic' }, title: String,
  kind: { type: String, enum: ['quiz', 'mastery', 'mock'] }, timed: Boolean, timeLimitSec: Number,
  questions: [{ type: { type: String }, prompt: String, options: [String], answer: String, explanation: String, concept: String }],
  status: { type: String, default: 'created' }, answers: [String], graded: [{ correct: Boolean, score: Number, feedback: String }],
  score: Number, accuracy: Number, seconds: Number, confidence: Number, analysis: Schema.Types.Mixed, submittedAt: Date,
}, { timestamps: true }));

export const Mistake = model('Mistake', new Schema({ user: ref('User'), topic: ref('Topic'), concept: String, count: { type: Number, default: 1 }, lastAt: Date }));
export const ChatMessage = model('ChatMessage', new Schema({ user: ref('User'), topic: ref('Topic'), role: String, content: String, action: String, expression: String }, { timestamps: true }));
export const Flashcard = model('Flashcard', new Schema({ user: ref('User'), topic: ref('Topic'), front: String, back: String, due: { type: Date, default: Date.now }, interval: { type: Number, default: 1 } }, { timestamps: true }));
export const Activity = model('Activity', new Schema({ user: ref('User'), date: { type: String, index: true }, type: String, minutes: { type: Number, default: 0 }, topic: { type: Schema.Types.ObjectId, ref: 'Topic' }, topicName: String }, { timestamps: true }));
export const Session = model('Session', new Schema({ user: ref('User'), topic: ref('Topic'), date: String, seconds: { type: Number, default: 0 } }, { timestamps: true }));
