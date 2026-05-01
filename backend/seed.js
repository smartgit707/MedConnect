import bcrypt from 'bcryptjs';
import { writeCollection, generateId } from './utils/db.js';

const seedDatabase = async () => {
  try {
    console.log('Seeding JSON database...');

    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('admin123', salt);
    const studentPassword = await bcrypt.hash('student123', salt);

    const admin = {
      _id: generateId(),
      name: 'System Admin',
      email: 'admin@health.com',
      password: adminPassword,
      role: 'admin',
      createdAt: new Date().toISOString()
    };

    const students = [
      { _id: generateId(), name: 'Alice Student', email: 'student1@hostel.com', password: studentPassword, role: 'student', hostelBlock: 'A', rewardPoints: 50, streak: 2, missedCount: 0, totalBooked: 3, createdAt: new Date().toISOString() },
      { _id: generateId(), name: 'Bob Student', email: 'student2@hostel.com', password: studentPassword, role: 'student', hostelBlock: 'B', rewardPoints: 0, streak: 0, missedCount: 1, totalBooked: 2, createdAt: new Date().toISOString() },
      { _id: generateId(), name: 'Charlie Student', email: 'student3@hostel.com', password: studentPassword, role: 'student', hostelBlock: 'C', rewardPoints: 100, streak: 5, missedCount: 0, totalBooked: 10, createdAt: new Date().toISOString() },
    ];

    const users = [admin, ...students];
    writeCollection('users', users);

    const generateSlots = () => {
      const slots = [];
      const today = new Date();
      for (let i = 1; i <= 7; i++) {
        const nextDate = new Date(today);
        nextDate.setDate(today.getDate() + i);
        slots.push({ date: nextDate.toISOString(), time: '09:00 AM', isBooked: false });
        slots.push({ date: nextDate.toISOString(), time: '02:00 PM', isBooked: false });
      }
      return slots;
    };

    const doctors = [
      { _id: generateId(), name: 'Dr. Sarah Connor', specialization: 'General Physician', availableSlots: generateSlots() },
      { _id: generateId(), name: 'Dr. Gregory House', specialization: 'Diagnostic Medicine', availableSlots: generateSlots() },
      { _id: generateId(), name: 'Dr. Meredith Grey', specialization: 'General Surgery', availableSlots: generateSlots() },
      { _id: generateId(), name: 'Dr. Shaun Murphy', specialization: 'Pediatric Surgery', availableSlots: generateSlots() },
      { _id: generateId(), name: 'Dr. John Watson', specialization: 'Psychiatrist', availableSlots: generateSlots() },
    ];

    const appointments = [];
    const rewardLogs = [];
    const statuses = ['booked', 'completed', 'cancelled', 'missed'];
    const risks = ['low', 'medium', 'high'];

    for (let i = 0; i < 10; i++) {
      const student = students[i % 3];
      const doctor = doctors[i % 5];
      const slot = doctor.availableSlots[i % 14];
      slot.isBooked = true;

      const scheduledAt = new Date(slot.date);
      if (slot.time.includes('PM')) {
        scheduledAt.setHours(14);
      } else {
        scheduledAt.setHours(9);
      }

      const status = statuses[i % 4];
      const apptId = generateId();

      appointments.push({
        _id: apptId,
        userId: student._id,
        doctorId: doctor._id,
        scheduledAt: scheduledAt.toISOString(),
        status: status,
        noShowRiskScore: risks[i % 3],
        reminderEnabled: true,
        notes: `Sample appointment ${i + 1}`,
        createdAt: new Date().toISOString()
      });

      let pointsChange = 0;
      let action = 'booked';
      if (status === 'completed') { pointsChange = 20; action = 'attended'; }
      if (status === 'missed') { pointsChange = -10; action = 'missed'; }
      if (status === 'cancelled') { pointsChange = -10; action = 'cancelled'; }

      rewardLogs.push({
        _id: generateId(),
        userId: student._id,
        action,
        pointsChange,
        description: `Action: ${action}`,
        createdAt: new Date().toISOString()
      });
    }

    writeCollection('doctors', doctors);
    writeCollection('appointments', appointments);
    writeCollection('rewardLogs', rewardLogs);
    writeCollection('reminders', []);

    console.log('Seeding complete');
  } catch (error) {
    console.error('Seeding Failed:', error);
  }
};

seedDatabase();
