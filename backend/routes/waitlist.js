import express from 'express';
import { readCollection } from '../utils/db.js';
import { verifyToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyToken);

// @route   GET /api/waitlist/my
router.get('/my', (req, res, next) => {
  try {
    const waitlists = readCollection('waitlists').filter(w => w.userId === req.user._id);
    const doctors = readCollection('doctors');
    
    const populated = waitlists.map(w => {
      const doc = doctors.find(d => d._id === w.doctorId);
      return {
        ...w,
        doctorId: doc ? { _id: doc._id, name: doc.name, specialization: doc.specialization } : w.doctorId
      };
    });

    res.status(200).json(populated);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/waitlist/all
router.get('/all', requireAdmin, (req, res, next) => {
  try {
    const waitlists = readCollection('waitlists');
    const doctors = readCollection('doctors');
    const users = readCollection('users');
    
    const populated = waitlists.map(w => {
      const doc = doctors.find(d => d._id === w.doctorId);
      const student = users.find(u => u._id === w.userId);
      return {
        id: w._id,
        student: student ? student.name : 'Unknown User',
        doctor: doc ? doc.name : 'Unknown Doctor',
        scheduledAt: w.scheduledAt,
        notes: w.notes,
        createdAt: w.createdAt
      };
    });

    res.status(200).json(populated);
  } catch (error) {
    next(error);
  }
});

export default router;
