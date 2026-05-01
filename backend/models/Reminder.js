import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema({
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  triggerAt: { type: Date, required: true },
  sent: { type: Boolean, default: false },
  method: { type: String, enum: ['ui', 'simulated'], default: 'ui' }
});

const Reminder = mongoose.model('Reminder', reminderSchema);
export default Reminder;
