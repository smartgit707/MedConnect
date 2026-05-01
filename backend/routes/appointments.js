import express from 'express';
import { readCollection, writeCollection, generateId } from '../utils/db.js';
import { verifyToken, requireAdmin } from '../middleware/auth.js';
import { calculateRisk } from '../utils/riskEngine.js';
import PDFDocument from 'pdfkit';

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
      // Slot not available, add to waitlist
      const waitlists = readCollection('waitlists');
      const newWaitlist = {
        _id: generateId(),
        userId: req.user._id,
        doctorId,
        scheduledAt: targetTime.toISOString(),
        notes,
        createdAt: new Date().toISOString()
      };
      waitlists.push(newWaitlist);
      writeCollection('waitlists', waitlists);
      
      const io = req.app.get('io');
      if (io) io.emit('waitlist_joined', { message: 'A user joined the waitlist', data: newWaitlist });

      return res.status(200).json({ success: true, message: 'Doctor is fully booked. You have been added to the waitlist.', waitlist: true });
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

    const io = req.app.get('io');
    if (io) io.emit('appointment_booked', { message: 'New appointment booked', data: newAppointment });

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

    const io = req.app.get('io');
    if (io) io.emit('appointment_cancelled', { message: 'Appointment cancelled', data: appointments[apptIndex] });

    const doctors = readCollection('doctors');
    const doctorIndex = doctors.findIndex(d => d._id === appointments[apptIndex].doctorId);
    if (doctorIndex !== -1) {
       const slotToFree = doctors[doctorIndex].availableSlots.find(s => s.isBooked === true);
       if (slotToFree) {
          slotToFree.isBooked = false;

          // Check waitlist for this doctor
          const waitlists = readCollection('waitlists');
          const waitingUserIndex = waitlists.findIndex(w => w.doctorId === appointments[apptIndex].doctorId);
          if (waitingUserIndex !== -1) {
            const waitingUser = waitlists[waitingUserIndex];
            waitlists.splice(waitingUserIndex, 1);
            writeCollection('waitlists', waitlists);

            // Auto book them
            slotToFree.isBooked = true;
            
            const newAppointment = {
              _id: generateId(),
              userId: waitingUser.userId,
              doctorId: waitingUser.doctorId,
              scheduledAt: slotToFree.time || waitingUser.scheduledAt,
              status: 'booked',
              notes: waitingUser.notes,
              createdAt: new Date().toISOString(),
              isAutoBooked: true
            };
            appointments.push(newAppointment);
            writeCollection('appointments', appointments);

            if (io) io.emit('appointment_auto_booked', { message: 'Waitlist user auto-booked', data: newAppointment });
          }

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

// @route   GET /api/appointments/:id/pdf
// Generate PDF for prescription/invoice
router.get('/:id/pdf', (req, res, next) => {
  try {
    const appointments = readCollection('appointments');
    const appt = appointments.find(a => a._id === req.params.id && (a.userId === req.user._id || req.user.role === 'admin'));
    
    if (!appt) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const doctors = readCollection('doctors');
    const doc = doctors.find(d => d._id === appt.doctorId);

    const users = readCollection('users');
    const patient = users.find(u => u._id === appt.userId);

    const pdfDoc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=prescription-${appt._id}.pdf`);
    
    pdfDoc.pipe(res);
    
    // Header
    pdfDoc.fontSize(25).fillColor('#0ea5e9').text('MedConnect', { align: 'center' });
    pdfDoc.fontSize(12).fillColor('#64748b').text('Official Prescription / Visit Summary', { align: 'center' });
    pdfDoc.moveDown(2);
    
    // Patient & Doctor Info
    pdfDoc.fontSize(14).fillColor('#0f172a').text(`Patient Name: ${patient ? patient.name : 'Unknown'}`);
    pdfDoc.text(`Doctor Name: Dr. ${doc ? doc.name : 'Unknown'} (${doc ? doc.specialization : ''})`);
    pdfDoc.text(`Date of Visit: ${new Date(appt.scheduledAt).toLocaleString()}`);
    pdfDoc.text(`Status: ${appt.status.toUpperCase()}`);
    pdfDoc.moveDown();
    
    // Line separator
    pdfDoc.moveTo(50, pdfDoc.y).lineTo(550, pdfDoc.y).strokeColor('#cbd5e1').stroke();
    pdfDoc.moveDown();

    // Notes
    pdfDoc.fontSize(14).fillColor('#0f172a').text('Consultation Notes:');
    pdfDoc.moveDown(0.5);
    pdfDoc.fontSize(12).fillColor('#334155').text(appt.notes || 'No specific notes recorded for this visit.');
    pdfDoc.moveDown(2);

    // Footer
    pdfDoc.moveTo(50, pdfDoc.y).lineTo(550, pdfDoc.y).strokeColor('#cbd5e1').stroke();
    pdfDoc.moveDown();
    pdfDoc.fontSize(10).fillColor('#94a3b8').text('This is an electronically generated document.', { align: 'center' });
    
    pdfDoc.end();
  } catch (error) {
    next(error);
  }
});

export default router;
