import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { connectDb } from './db.js';
import { requireAuth, errorHandler } from './middleware/auth.js';
import auth from './routes/auth.js';
import learning from './routes/learning.js';
import tutor from './routes/tutor.js';
import assess from './routes/assess.js';
import plan from './routes/plan.js';
import records from './routes/records.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: config.clientUrl }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true, ai: !!config.aiKey }));
app.use('/api/auth', auth);
app.use('/api/tutor', requireAuth, tutor);
app.use('/api/assessments', requireAuth, assess);
app.use('/api/records', requireAuth, records);
app.use('/api', requireAuth, learning);
app.use('/api', requireAuth, plan);
app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
app.use(errorHandler);

connectDb().then(() => app.listen(config.port, () => console.log(`[server] http://localhost:${config.port}${config.aiKey ? '' : '  (AI key missing: set AI_API_KEY)'}`)))
  .catch((e) => { console.error('Could not connect to MongoDB:', e.message); process.exit(1); });
