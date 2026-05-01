import mongoose from 'mongoose';

const rewardLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { 
    type: String, 
    enum: ['attended', 'missed', 'booked', 'cancelled'],
    required: true
  },
  pointsChange: { type: Number, required: true },
  description: { type: String }
}, {
  timestamps: true
});

const RewardLog = mongoose.model('RewardLog', rewardLogSchema);
export default RewardLog;
