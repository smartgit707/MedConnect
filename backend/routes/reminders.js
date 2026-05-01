import express from 'express';
import { readCollection, writeCollection, generateId } from '../utils/db.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyToken);

// @route   POST /api/reminders/set
router.post('/set', (req, res, next) => {
  try {
    const { appointmentId } = req.body;

    const appointments = readCollection('appointments');
    const apptIndex = appointments.findIndex(a => a._id === appointmentId && a.userId === req.user._id);

    if (apptIndex === -1) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const triggerTime = new Date(new Date(appointments[apptIndex].scheduledAt).getTime() - 60 * 60 * 1000);

    const reminders = readCollection('reminders');
    const newReminder = {
      _id: generateId(),
      appointmentId,
      userId: req.user._id,
      triggerAt: triggerTime.toISOString(),
      sent: false,
      method: 'ui',
      createdAt: new Date().toISOString()
    };

    reminders.push(newReminder);
    writeCollection('reminders', reminders);

    appointments[apptIndex].reminderEnabled = true;
    writeCollection('appointments', appointments);

    res.status(201).json(newReminder);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/reminders/my
router.get('/my', (req, res, next) => {
  try {
    const reminders = readCollection('reminders').filter(r => r.userId === req.user._id && !r.sent);
    const appointments = readCollection('appointments');
    
    const populatedReminders = reminders.map(reminder => {
      const appt = appointments.find(a => a._id === reminder.appointmentId);
      return {
        ...reminder,
        appointmentId: appt || reminder.appointmentId
      };
    });

    populatedReminders.sort((a, b) => new Date(a.triggerAt) - new Date(b.triggerAt));

    res.status(200).json(populatedReminders);
  } catch (error) {
    next(error);
  }
});

export default router;
