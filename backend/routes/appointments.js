import express from 'express';
import { readCollection, writeCollection, generateId } from '../utils/db.js';
import { verifyToken, requireAdmin } from '../middleware/auth.js';
import { calculateRisk } from '../utils/riskEngine.js';

const router = express.Router();

router.use(verifyToken);

// @route   GET /api/appointments/all
router.get('/all', requireAdmin, (req, res, next) => {
  try {
    const appointments = readCollection('appointments');
    const doctors = readCollection('doctors');
    const users = readCollection('users');
    
    const populatedAppts = appointments.map(appt => {
      const doc = doctors.find(d => d._id === appt.doctorId);
      const student = users.find(u => u._id === appt.userId);
      return {
        id: appt._id,
        student: student ? student.name : 'Unknown User',
        doctor: doc ? doc.name : 'Unknown Doctor',
        date: new Date(appt.scheduledAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        status: appt.status,
        riskScore: appt.noShowRiskScore || 'low',
        createdAt: appt.createdAt
      };
    });

    populatedAppts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.status(200).json(populatedAppts);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/appointments/my
router.get('/my', (req, res, next) => {
  try {
    const appointments = readCollection('appointments').filter(a => a.userId === req.user._id);
    const doctors = readCollection('doctors');
    
    const populatedAppts = appointments.map(appt => {
      const doc = doctors.find(d => d._id === appt.doctorId);
      return {
        ...appt,
        doctorId: doc ? { _id: doc._id, name: doc.name, specialization: doc.specialization } : appt.doctorId
      };
    });

    populatedAppts.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
    
    res.status(200).json(populatedAppts);
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/appointments/book
router.post('/book', (req, res, next) => {
  try {
    const { doctorId, scheduledAt, notes } = req.body;
    const targetTime = new Date(scheduledAt);

    const appointments = readCollection('appointments');

    // Conflict detection: exactly 60 minutes either side
    const windowStart = new Date(targetTime.getTime() - 60 * 60 * 1000);
    const windowEnd = new Date(targetTime.getTime() + 60 * 60 * 1000);

    const conflict = appointments.find(a => 
      a.userId === req.user._id &&
      a.status === 'booked' &&
      new Date(a.scheduledAt) > windowStart &&
      new Date(a.scheduledAt) < windowEnd
    );

    if (conflict) {
      return res.status(400).json({ success: false, message: 'Conflict detected: You already have a booked appointment within 1 hour of this time.' });
    }

    const doctors = readCollection('doctors');
    const doctorIndex = doctors.findIndex(d => d._id === doctorId);
    
    if (doctorIndex === -1) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Atomic slot booking (roughly finding any unbooked slot)
    const availableSlotIndex = doctors[doctorIndex].availableSlots.findIndex(s => !s.isBooked);
    if (availableSlotIndex === -1) {
      return res.status(400).json({ success: false, message: 'Slot is no longer available' });
    }

    doctors[doctorIndex].availableSlots[availableSlotIndex].isBooked = true;
    writeCollection('doctors', doctors);

    // Calculate risk
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentCancelsCount = appointments.filter(a => 
      a.userId === req.user._id && 
      a.status === 'cancelled' && 
      new Date(a.updatedAt || a.createdAt) >= sevenDaysAgo
    ).length;

    const riskResult = calculateRisk(req.user, targetTime, recentCancelsCount);

    const newAppointment = {
      _id: generateId(),
      userId: req.user._id,
      doctorId,
      scheduledAt: targetTime.toISOString(),
      status: 'booked',
      noShowRiskScore: riskResult.score,
      notes,
      createdAt: new Date().toISOString()
    };

    appointments.push(newAppointment);
    writeCollection('appointments', appointments);

    const users = readCollection('users');
    const userIndex = users.findIndex(u => u._id === req.user._id);
    if (userIndex !== -1) {
      users[userIndex].totalBooked = (users[userIndex].totalBooked || 0) + 1;
      writeCollection('users', users);
    }

    const rewardLogs = readCollection('rewardLogs');
    rewardLogs.push({
      _id: generateId(),
      userId: req.user._id,
      action: 'booked',
      pointsChange: 5,
      description: 'Points for booking an appointment',
      createdAt: new Date().toISOString()
    });
    writeCollection('rewardLogs', rewardLogs);

    res.status(201).json(newAppointment);
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/appointments/:id/reschedule
router.put('/:id/reschedule', (req, res, next) => {
  try {
    const { scheduledAt } = req.body;
    const targetTime = new Date(scheduledAt);

    const appointments = readCollection('appointments');
    const apptIndex = appointments.findIndex(a => a._id === req.params.id && a.userId === req.user._id);

    if (apptIndex === -1) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentCancelsCount = appointments.filter(a => 
      a.userId === req.user._id && 
      a.status === 'cancelled' && 
      new Date(a.updatedAt || a.createdAt) >= sevenDaysAgo
    ).length;

    const riskResult = calculateRisk(req.user, targetTime, recentCancelsCount);

    appointments[apptIndex].scheduledAt = targetTime.toISOString();
    appointments[apptIndex].noShowRiskScore = riskResult.score;
    appointments[apptIndex].updatedAt = new Date().toISOString();

    writeCollection('appointments', appointments);

    res.status(200).json(appointments[apptIndex]);
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/appointments/:id/cancel
router.put('/:id/cancel', (req, res, next) => {
  try {
    const appointments = readCollection('appointments');
    const apptIndex = appointments.findIndex(a => a._id === req.params.id && a.userId === req.user._id);
    
    if (apptIndex === -1) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointments[apptIndex].status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Already cancelled' });
    }

    appointments[apptIndex].status = 'cancelled';
    appointments[apptIndex].updatedAt = new Date().toISOString();
    writeCollection('appointments', appointments);

    const doctors = readCollection('doctors');
    const doctorIndex = doctors.findIndex(d => d._id === appointments[apptIndex].doctorId);
    if (doctorIndex !== -1) {
       const slotToFree = doctors[doctorIndex].availableSlots.find(s => s.isBooked === true);
       if (slotToFree) {
          slotToFree.isBooked = false;
          writeCollection('doctors', doctors);
       }
    }

    const users = readCollection('users');
    const userIndex = users.findIndex(u => u._id === req.user._id);
    if (userIndex !== -1) {
      users[userIndex].streak = Math.max(0, (users[userIndex].streak || 0) - 1);
      writeCollection('users', users);
    }

    const rewardLogs = readCollection('rewardLogs');
    rewardLogs.push({
      _id: generateId(),
      userId: req.user._id,
      action: 'cancelled',
      pointsChange: -10,
      description: 'Points deducted for cancelled appointment',
      createdAt: new Date().toISOString()
    });
    writeCollection('rewardLogs', rewardLogs);

    res.status(200).json(appointments[apptIndex]);
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/appointments/:id/complete
router.put('/:id/complete', (req, res, next) => {
  try {
    const appointments = readCollection('appointments');
    const apptIndex = appointments.findIndex(a => a._id === req.params.id && a.userId === req.user._id);

    if (apptIndex === -1) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    appointments[apptIndex].status = 'completed';
    appointments[apptIndex].updatedAt = new Date().toISOString();
    writeCollection('appointments', appointments);

    const users = readCollection('users');
    const userIndex = users.findIndex(u => u._id === req.user._id);
    if (userIndex !== -1) {
      users[userIndex].streak = (users[userIndex].streak || 0) + 1;
      users[userIndex].rewardPoints = (users[userIndex].rewardPoints || 0) + 20;
      writeCollection('users', users);
    }

    const rewardLogs = readCollection('rewardLogs');
    rewardLogs.push({
      _id: generateId(),
      userId: req.user._id,
      action: 'attended',
      pointsChange: 20,
      description: 'Points awarded for attending appointment',
      createdAt: new Date().toISOString()
    });
    writeCollection('rewardLogs', rewardLogs);

    res.status(200).json(appointments[apptIndex]);
  } catch (error) {
    next(error);
  }
});

export default router;
