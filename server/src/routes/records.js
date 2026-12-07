import { Router } from 'express';
import { buildRecords, recordsCsv } from '../services/records.service.js';
import { activeGoal } from './learning.js';
import { wrap } from '../utils.js';

const r = Router();
r.get('/', wrap(async (req, res) => res.json({ records: await buildRecords(req.user, await activeGoal(req.user._id)) })));
r.get('/export.csv', wrap(async (req, res) => {
  const rec = await buildRecords(req.user, await activeGoal(req.user._id));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="lizzy-student-record.csv"');
  res.send(recordsCsv(rec));
}));
export default r;
