import mongoose from 'mongoose';

const serviceHistoryOrderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    mobile: { type: String, required: true, trim: true, index: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    regNumber: { type: String, required: true, trim: true, uppercase: true, index: true },
    amount: { type: Number, required: true }, // rupees, incl. GST, set server-side
    currency: { type: String, default: 'INR' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    paymentMethod: { type: String, default: '' }, // razorpay | whatsapp
    razorpayOrderId: { type: String, default: '', index: true },
    razorpayPaymentId: { type: String, default: '' },
    razorpaySignature: { type: String, default: '' },
    paidAt: { type: Date, default: null },
    fulfilmentStatus: {
      type: String,
      enum: ['new', 'processing', 'ready', 'delivered', 'unavailable'],
      default: 'new',
      index: true,
    },
    reportKey: { type: String, default: '' }, // private R2 key, never sent to customer
    reportUrl: { type: String, default: '' }, // admin-only reference
    reportFileName: { type: String, default: '' },
    reportUploadedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    adminNotes: { type: String, default: '', maxlength: 2000 },
    messageCreated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

serviceHistoryOrderSchema.index({ createdAt: -1 });
serviceHistoryOrderSchema.index({ paymentStatus: 1, fulfilmentStatus: 1 });

const ServiceHistoryOrder = mongoose.model('ServiceHistoryOrder', serviceHistoryOrderSchema);
export default ServiceHistoryOrder;
