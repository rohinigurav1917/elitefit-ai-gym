import express from 'express';
import ProgressLog from '../models/ProgressLog.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/tracker (Get user's progress logs & today's stats)
router.get('/', protect, async (req, res) => {
  try {
    const logs = await ProgressLog.find({ userId: req.user._id }).sort({ date: -1 }).limit(14);
    res.json(logs);
  } catch {
    res.status(500).json({ message: 'Failed to load progress logs' });
  }
});

// POST /api/tracker/log (Upsert today's weight, water, protein, or workout completion)
router.post('/log', protect, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { weightKg, addWaterMl, addProteinGrams, workoutCompleted } = req.body;

    let log = await ProgressLog.findOne({ userId: req.user._id, date: today });
    if (!log) {
      log = new ProgressLog({ userId: req.user._id, date: today });
    }

    if (weightKg !== undefined && weightKg !== '') log.weightKg = Number(weightKg);
    if (addWaterMl) log.waterMl = Math.max(0, (log.waterMl || 0) + Number(addWaterMl));
    if (addProteinGrams) log.proteinGrams = Math.max(0, (log.proteinGrams || 0) + Number(addProteinGrams));
    if (typeof workoutCompleted === 'boolean') log.workoutCompleted = workoutCompleted;

    await log.save();
    const allLogs = await ProgressLog.find({ userId: req.user._id }).sort({ date: -1 }).limit(14);
    res.json({ today: log, logs: allLogs });
  } catch (error) {
    res.status(500).json({ message: 'Failed to save progress', error: error.message });
  }
});

export default router;