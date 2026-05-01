import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  specialization: { type: String, required: true },
  bio: { type: String },
  availableSlots: [{
    date: { type: Date, required: true },
    time: { type: String, required: true },
    isBooked: { type: Boolean, default: false }
  }]
});

const Doctor = mongoose.model('Doctor', doctorSchema);
export default Doctor;
