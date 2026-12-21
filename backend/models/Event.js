import mongoose from 'mongoose';
const eventSchema = new mongoose.Schema({
  type: { type: String, required: true, index: true, enum: ['page_view','car_view','whatsapp_click','call_click','test_drive_click','lead','search_filter'] },
  path: { type: String, maxlength: 300 },
  carSlug: { type: String, maxlength: 200, index: true },
  source: { type: String, maxlength: 60 },
  device: { type: String, maxlength: 20 },
  visitorHash: { type: String, maxlength: 64 },
  meta: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });
eventSchema.index({ createdAt: -1, type: 1 });
eventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 400*24*3600 });
export default mongoose.models.Event || mongoose.model('Event', eventSchema);
