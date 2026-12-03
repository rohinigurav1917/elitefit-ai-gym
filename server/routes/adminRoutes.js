import express from 'express';
import GymAnnouncement from '../models/GymAnnouncement.js';
import WorkoutTemplate from '../models/WorkoutTemplate.js';
import User from '../models/User.js';
import FitnessPlan from '../models/FitnessPlan.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public announcements & curated templates
router.get('/announcements', async (req, res) => {
  try {
    const list = await GymAnnouncement.find().sort({ createdAt: -1 }).limit(5);
    res.json(list);
  } catch {
    res.status(500).json({ message: 'Failed to fetch announcements' });
  }
});

router.get('/templates', async (req, res) => {
  try {
    const templates = await WorkoutTemplate.find().sort({ createdAt: -1 });
    res.json(templates);
  } catch {
    res.status(500).json({ message: 'Failed to fetch templates' });
  }
});

// Admin stats
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPlans = await FitnessPlan.countDocuments();
    const announcements = await GymAnnouncement.find().sort({ createdAt: -1 });
    const templates = await WorkoutTemplate.find().sort({ createdAt: -1 });
    res.json({ totalUsers, totalPlans, announcements, templates });
  } catch {
    res.status(500).json({ message: 'Failed to load admin stats' });
  }
});

// Announcements CRUD
router.post('/announcements', protect, adminOnly, async (req, res) => {
  try {
    const { title, message, badge } = req.body;
    const item = await GymAnnouncement.create({
      title,
      message,
      badge: badge || 'Gym Update',
      createdBy: req.user.name,
    });
    res.status(201).json(item);
  } catch {
    res.status(500).json({ message: 'Failed to post announcement' });
  }
});

router.delete('/announcements/:id', protect, adminOnly, async (req, res) => {
  try {
    await GymAnnouncement.findByIdAndDelete(req.params.id);
    res.json({ message: 'Announcement removed' });
  } catch {
    res.status(500).json({ message: 'Failed to delete announcement' });
  }
});

// Curated Workout Templates CRUD
router.post('/templates', protect, adminOnly, async (req, res) => {
  try {
    const { title, goal, level, daysPerWeek, dietPreference, equipment, planData } = req.body;
    const tpl = await WorkoutTemplate.create({
      title,
      goal,
      level,
      daysPerWeek: Number(daysPerWeek),
      dietPreference,
      equipment,
      planData,
      createdBy: req.user.name,
    });
    res.status(201).json(tpl);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create template', error: error.message });
  }
});

router.delete('/templates/:id', protect, adminOnly, async (req, res) => {
  try {
    await WorkoutTemplate.findByIdAndDelete(req.params.id);
    res.json({ message: 'Template deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete template' });
  }
});

export default router;