import mongoose from 'mongoose';
const s = new mongoose.Schema({
  key: { type: String, required: true, unique: true, index: true },
  called: { type: Boolean, default: false },
  calledAt: Date,
  calledBy: String,
}, { timestamps: true });
export default mongoose.models.InsuranceCall || mongoose.model('InsuranceCall', s);
