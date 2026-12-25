import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
    },
    email: { type: String, trim: true },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
    },
    isRead: { type: Boolean, default: false },
    leadStatus: { type: String, enum: ['New','Called','Visit Fixed','Test Drive','Booked','Visited','Sold','Lost'], default: 'New' },
    followUpDate: { type: Date }, lostReason:{type:String,trim:true}, firstResponseAt:{type:Date}, alertStatus:{type:String,default:'pending'}, alertedAt:{type:Date},
    leadType: { type: String, trim: true },
    carSlug: { type: String, trim: true },
  },
  { timestamps: true }
);

messageSchema.index({ isRead: 1 });
messageSchema.index({ createdAt: -1 });

const Message = mongoose.model('Message', messageSchema);
export default Message;
