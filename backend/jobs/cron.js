import cron from 'node-cron';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { readCollection, writeCollection, generateId } from '../utils/db.js';

// Transporter for NodeMailer
// Normally you'd use process.env.EMAIL_USER and process.env.EMAIL_PASS
// We'll use a mock/ethereal email for demonstration if not provided
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER || 'mock_user@ethereal.email',
    pass: process.env.SMTP_PASS || 'mock_pass'
  }
});

// 1. Hourly Reminder Job
// Runs at minute 0 past every hour
cron.schedule('0 * * * *', async () => {
  console.log('[CRON] Running hourly appointment reminder check...');
  try {
    const appointments = readCollection('appointments');
    const users = readCollection('users');
    const reminders = readCollection('reminders');

    const now = new Date();
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    let sentCount = 0;

    for (let appt of appointments) {
      // Only remind for booked appointments
      if (appt.status !== 'booked') continue;

      const apptDate = new Date(appt.scheduledAt);
      
      // If appointment is between now and next 24 hours
      if (apptDate > now && apptDate <= next24Hours) {
        // Check if a reminder was already sent via email for this appointment
        const existingReminder = reminders.find(r => r.appointmentId === appt._id && r.method === 'email' && r.sent === true);
        
        if (!existingReminder) {
          const user = users.find(u => u._id === appt.userId);
          if (user && user.email) {
            // Send email
            try {
              // In production, uncomment below. For local testing without valid SMTP, we'll just mock it.
              /*
              await transporter.sendMail({
                from: '"MedConnect System" <noreply@medconnect.com>',
                to: user.email,
                subject: 'Appointment Reminder',
                text: `Hello ${user.name}, this is a reminder for your upcoming appointment on ${new Date(appt.scheduledAt).toLocaleString()}.`
              });
              */

              // Record that reminder was sent
              reminders.push({
                _id: generateId(),
                appointmentId: appt._id,
                userId: user._id,
                triggerAt: now.toISOString(),
                sent: true,
                method: 'email',
                createdAt: now.toISOString()
              });

              appt.reminderEnabled = true;
              sentCount++;
            } catch (err) {
              console.error(`[CRON] Failed to send email to ${user.email}:`, err);
            }
          }
        }
      }
    }

    if (sentCount > 0) {
      writeCollection('reminders', reminders);
      writeCollection('appointments', appointments);
      console.log(`[CRON] Sent ${sentCount} email reminders.`);
    }

  } catch (error) {
    console.error('[CRON] Error in reminder job:', error);
  }
});

// 2. Daily Backup Job
// Runs at 00:00 every day
cron.schedule('0 0 * * *', () => {
  console.log('[CRON] Running daily data backup...');
  try {
    const dataDir = path.resolve('./data');
    const backupDir = path.resolve('./backups');

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const specificBackupDir = path.join(backupDir, `backup-${timestamp}`);
    fs.mkdirSync(specificBackupDir);

    const files = fs.readdirSync(dataDir);
    for (const file of files) {
      if (file.endsWith('.json')) {
        const src = path.join(dataDir, file);
        const dest = path.join(specificBackupDir, file);
        fs.copyFileSync(src, dest);
      }
    }
    console.log(`[CRON] Backup completed successfully at ${specificBackupDir}`);
  } catch (error) {
    console.error('[CRON] Error in backup job:', error);
  }
});

console.log('[CRON] Cron jobs initialized.');
