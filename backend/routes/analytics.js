import express from 'express';
import { readCollection } from '../utils/db.js';
import { verifyToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/analytics/noshow
router.get('/noshow', verifyToken, (req, res, next) => {
  try {
    const user = req.user;
    
    // noShowRate
    const noShowRate = user.totalBooked > 0 ? (user.missedCount || 0) / user.totalBooked : 0;

    // Last 8 weeks trend
    const eightWeeksAgo = new Date(Date.now() - 8 * 7 * 24 * 60 * 60 * 1000);
    const appointments = readCollection('appointments');
    const recentAppointments = appointments.filter(a => 
      a.userId === user._id && 
      new Date(a.scheduledAt) >= eightWeeksAgo
    );

    const weeklyTrend = {};
    const statusBreakdown = { booked: 0, completed: 0, cancelled: 0, missed: 0 };
    const peakHours = {};

    recentAppointments.forEach(appt => {
      const diffTime = Math.abs(new Date(appt.scheduledAt) - eightWeeksAgo);
      const weekIndex = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));
      const weekLabel = `Week ${weekIndex + 1}`;
      
      if (!weeklyTrend[weekLabel]) {
        weeklyTrend[weekLabel] = { booked: 0, completed: 0, cancelled: 0, missed: 0 };
      }
      if (weeklyTrend[weekLabel][appt.status] !== undefined) {
        weeklyTrend[weekLabel][appt.status]++;
      }

      if (statusBreakdown[appt.status] !== undefined) {
        statusBreakdown[appt.status]++;
      }

      const hour = new Date(appt.scheduledAt).getHours();
      const hourLabel = `${hour}:00`;
      peakHours[hourLabel] = (peakHours[hourLabel] || 0) + 1;
    });

    res.status(200).json({
      noShowRate,
      weeklyTrend,
      peakHours,
      statusBreakdown
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/admin
router.get('/admin', verifyToken, requireAdmin, (req, res, next) => {
  try {
    const users = readCollection('users');
    const appointments = readCollection('appointments');

    const totalUsers = users.length;
    const totalAppointments = appointments.length;

    const missedAppointments = appointments.filter(a => a.status === 'missed').length;
    const overallNoShowRate = totalAppointments > 0 ? (missedAppointments / totalAppointments) * 100 : 0;

    const appointmentsByDayOfWeek = { 0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0 };
    const peakHourMatrix = {}; // key: "hour-day", val: missedCount
    const appointmentVolumeByDay = {}; // last 30 days

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    appointments.forEach(appt => {
      const date = new Date(appt.scheduledAt);
      const day = date.getDay();
      appointmentsByDayOfWeek[day]++;

      if (appt.status === 'missed') {
        const hour = date.getHours();
        const key = `${hour}-${day}`;
        peakHourMatrix[key] = (peakHourMatrix[key] || 0) + 1;
      }

      if (date >= thirtyDaysAgo) {
        const dateStr = date.toISOString().split('T')[0];
        appointmentVolumeByDay[dateStr] = (appointmentVolumeByDay[dateStr] || 0) + 1;
      }
    });

    res.status(200).json({
      totalUsers,
      totalAppointments,
      overallNoShowRate: overallNoShowRate.toFixed(2) + '%',
      appointmentsByDayOfWeek,
      appointmentVolumeByDay,
      peakHourMatrix
    });
  } catch (error) {
    next(error);
  }
});

import fs from 'fs';
import path from 'path';

// @route   GET /api/analytics/admin/backups
router.get('/admin/backups', verifyToken, requireAdmin, (req, res, next) => {
  try {
    const backupDir = path.resolve('./backups');
    if (!fs.existsSync(backupDir)) {
      return res.status(200).json([]);
    }
    const backups = fs.readdirSync(backupDir).filter(f => f.startsWith('backup-'));
    res.status(200).json(backups);
  } catch (error) {
    next(error);
  }
});

export default router;
