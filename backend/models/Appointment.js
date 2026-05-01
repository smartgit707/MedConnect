import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  scheduledAt: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['booked', 'completed', 'cancelled', 'missed'], 
    default: 'booked' 
  },
  noShowRiskScore: { 
    type: String, 
    enum: ['low', 'medium', 'high']
  },
  reminderEnabled: { type: Boolean, default: false },
  notes: { type: String }
}, {
  timestamps: true
});

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
