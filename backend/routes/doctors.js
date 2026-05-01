import express from 'express';
import { readCollection } from '../utils/db.js';

const router = express.Router();

// @route   GET /api/doctors
router.get('/', (req, res, next) => {
  try {
    const doctors = readCollection('doctors');
    
    // Filter out booked slots
    const filteredDoctors = doctors.map(doc => {
      const docObj = { ...doc };
      docObj.availableSlots = docObj.availableSlots.filter(slot => !slot.isBooked);
      return docObj;
    });

    res.status(200).json(filteredDoctors);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/doctors/:id/slots
router.get('/:id/slots', (req, res, next) => {
  try {
    const doctors = readCollection('doctors');
    const doctor = doctors.find(d => d._id === req.params.id);
    
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const now = new Date();
    const availableSlots = doctor.availableSlots.filter(slot => {
      const slotDate = new Date(slot.date);
      return !slot.isBooked && slotDate > now;
    });

    res.status(200).json(availableSlots);
  } catch (error) {
    next(error);
  }
});

export default router;
