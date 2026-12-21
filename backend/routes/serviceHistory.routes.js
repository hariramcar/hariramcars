// Vehicle Service History Check — paid report orders.
// Payment: Razorpay Checkout via REST (axios, already a dependency; avoids
// adding the razorpay SDK to the memory-limited Render service).
// Degrades gracefully when Razorpay keys are absent: orders are still
// created as pending and the customer gets a WhatsApp order fallback.
import express from 'express';
import crypto from 'crypto';
import axios from 'axios';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import ServiceHistoryOrder from '../models/ServiceHistoryOrder.js';
import SiteSetting from '../models/SiteSetting.js';
import Message from '../models/Message.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { antiSpam } from '../middleware/validate.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { r2Client } from '../config/r2.js';

const router = express.Router();

const DEFAULT_PRICE = 349; // ₹ incl. GST
const PRICE_KEY = 'serviceHistoryPrice';
const WHATSAPP_NUMBER = '919898558222';

const razorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

async function getPrice() {
  try {
    const s = await SiteSetting.findOne({ key: PRICE_KEY }).lean();
    const p = Number(s?.value);
    if (Number.isFinite(p) && p >= 49 && p <= 4999) return Math.round(p);
  } catch { /* fall through */ }
  return DEFAULT_PRICE;
}

function normaliseReg(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
function validReg(reg) {
  return /^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{4}$/.test(reg) || /^\d{2}BH\d{4}[A-Z]{1,2}$/.test(reg);
}
function normaliseMobile(raw) {
  let m = String(raw || '').replace(/\D/g, '');
  if (m.length === 12 && m.startsWith('91')) m = m.slice(2);
  if (m.length === 11 && m.startsWith('0')) m = m.slice(1);
  return m;
}

async function newOrderId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 10; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) suffix += chars[crypto.randomInt(chars.length)];
    const orderId = `HM-SH-${suffix}`;
    if (!(await ServiceHistoryOrder.exists({ orderId }))) return orderId;
  }
  throw new Error('Could not generate order id');
}

async function createAdminMessage(order, paid) {
  if (order.messageCreated) return;
  try {
    await Message.create({
      name: order.name,
      phone: order.mobile,
      email: order.email || undefined,
      message:
        `[Service History] ${paid ? 'PAID order' : 'Order placed (payment pending — WhatsApp)'} ${order.orderId}\n` +
        `Vehicle: ${order.regNumber}\nAmount: ₹${order.amount}\n` +
        `Fulfil from Admin → Service History. Deliver report on WhatsApp within 24 hours.`,
    });
    order.messageCreated = true;
    await order.save();
  } catch (e) {
    console.error('Service history admin message failed:', e.message);
  }
}

async function markPaid(order, paymentId, signature) {
  if (order.paymentStatus === 'paid') return order; // idempotent
  order.paymentStatus = 'paid';
  order.paymentMethod = 'razorpay';
  if (paymentId) order.razorpayPaymentId = paymentId;
  if (signature) order.razorpaySignature = signature;
  order.paidAt = new Date();
  if (order.fulfilmentStatus === 'unavailable') order.fulfilmentStatus = 'new';
  await order.save();
  await createAdminMessage(order, true);
  return order;
}

// Signed, expiring download token (HMAC over orderId + expiry).
function makeDownloadToken(orderId) {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ o: orderId, e: exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', process.env.JWT_SECRET || 'hm-sh')
    .update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function verifyDownloadToken(token) {
  try {
    const [payload, sig] = String(token || '').split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', process.env.JWT_SECRET || 'hm-sh')
      .update(payload).digest('base64url');
    const a = Buffer.from(sig); const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data.o || Date.now() > data.e) return null;
    return data.o;
  } catch { return null; }
}

const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 15, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later or WhatsApp us.' },
});
const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

// ── GET /config — public price + payment availability ──
router.get('/config', async (_req, res) => {
  const price = await getPrice();
  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    price, currency: 'INR',
    paymentEnabled: razorpayConfigured(),
    razorpayKeyId: razorpayConfigured() ? process.env.RAZORPAY_KEY_ID : '',
  });
});

// ── POST /orders — public create order ──
router.post('/orders', orderLimiter, antiSpam, verifyTurnstile, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const mobile = normaliseMobile(req.body?.mobile);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const regNumber = normaliseReg(req.body?.regNumber);
    if (name.length < 2 || name.length > 100) return res.status(400).json({ error: 'Please enter your name.' });
    if (!/^[6-9]\d{9}$/.test(mobile)) return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email or leave it blank.' });
    if (!validReg(regNumber)) return res.status(400).json({ error: 'Please enter a valid vehicle registration number, e.g. GJ05AB1234.' });
    if (req.body?.consent !== true) return res.status(400).json({ error: 'Please accept the terms to continue.' });

    const amount = await getPrice(); // always server-side
    const order = await ServiceHistoryOrder.create({
      orderId: await newOrderId(), name, mobile, email, regNumber, amount,
    });

    if (razorpayConfigured()) {
      try {
        const { data } = await axios.post(
          'https://api.razorpay.com/v1/orders',
          { amount: amount * 100, currency: 'INR', receipt: order.orderId,
            notes: { orderId: order.orderId, regNumber } },
          { auth: { username: process.env.RAZORPAY_KEY_ID, password: process.env.RAZORPAY_KEY_SECRET },
            timeout: 15000 }
        );
        order.razorpayOrderId = data.id;
        order.paymentMethod = 'razorpay';
        await order.save();
        return res.status(201).json({
          orderId: order.orderId, amount, currency: 'INR', paymentEnabled: true,
          razorpay: { keyId: process.env.RAZORPAY_KEY_ID, orderId: data.id, amount: amount * 100, currency: 'INR' },
        });
      } catch (e) {
        console.error('Razorpay order create failed:', e.response?.data?.error?.description || e.message);
        // fall through to WhatsApp fallback so the lead is never lost
      }
    }

    order.paymentMethod = 'whatsapp';
    await order.save();
    await createAdminMessage(order, false);
    const waText = `Hi Hariram Motors, I want a Vehicle Service History Report for ${regNumber}. My order ID is ${order.orderId} (₹${amount}). Please share payment details.`;
    return res.status(201).json({
      orderId: order.orderId, amount, currency: 'INR', paymentEnabled: false,
      whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`,
    });
  } catch (error) {
    console.error('Service history order error:', error.message);
    res.status(500).json({ error: 'Something went wrong. Please WhatsApp us on +91 98985 58222.' });
  }
});

// ── POST /verify-payment — Razorpay checkout signature check ──
router.post('/verify-payment', trackLimiter, async (req, res) => {
  try {
    if (!razorpayConfigured()) return res.status(503).json({ error: 'Online payment is not active yet.' });
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const order = await ServiceHistoryOrder.findOne({ orderId: String(orderId || '') });
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.paymentStatus === 'paid') return res.json({ ok: true, orderId: order.orderId, alreadyPaid: true });
    if (!razorpay_order_id || razorpay_order_id !== order.razorpayOrderId) {
      return res.status(400).json({ error: 'Payment verification failed.' });
    }
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    const a = Buffer.from(String(razorpay_signature || ''));
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(400).json({ error: 'Payment verification failed. If money was deducted, WhatsApp us with your order ID.' });
    }
    await markPaid(order, razorpay_payment_id, razorpay_signature);
    res.json({ ok: true, orderId: order.orderId });
  } catch (error) {
    console.error('Verify payment error:', error.message);
    res.status(500).json({ error: 'Payment verification failed. Please WhatsApp us with your order ID.' });
  }
});

// ── POST /webhook — Razorpay webhook (raw body, signature verified) ──
router.post('/webhook', async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return res.status(503).json({ error: 'Webhook not configured' });
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
    const given = String(req.headers['x-razorpay-signature'] || '');
    const a = Buffer.from(given); const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ error: 'Invalid signature' });
    }
    const event = JSON.parse(raw.toString());
    const entity = event?.payload?.payment?.entity || event?.payload?.order?.entity || {};
    const razorpayOrderId = entity.order_id || entity.id;
    const order = razorpayOrderId
      ? await ServiceHistoryOrder.findOne({ razorpayOrderId }) : null;
    if (order) {
      if (event.event === 'payment.captured' || event.event === 'order.paid') {
        await markPaid(order, entity.id?.startsWith('pay_') ? entity.id : order.razorpayPaymentId, '');
      } else if (event.event === 'payment.failed' && order.paymentStatus !== 'paid') {
        order.paymentStatus = 'failed';
        await order.save();
      } else if (event.event === 'refund.processed' || event.event === 'refund.created') {
        order.paymentStatus = 'refunded';
        await order.save();
      }
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Razorpay webhook error:', error.message);
    res.status(500).json({ error: 'Webhook error' });
  }
});

// ── POST /track — public status (orderId + mobile must match) ──
router.post('/track', trackLimiter, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId || '').trim().toUpperCase();
    const mobile = normaliseMobile(req.body?.mobile);
    const order = await ServiceHistoryOrder.findOne({ orderId }).lean();
    if (!order || order.mobile !== mobile) {
      return res.status(404).json({ error: 'Order not found. Please check the order ID and mobile number.' });
    }
    const ready = ['ready', 'delivered'].includes(order.fulfilmentStatus) && order.reportKey;
    res.json({
      orderId: order.orderId, regNumber: order.regNumber, amount: order.amount,
      paymentStatus: order.paymentStatus, fulfilmentStatus: order.fulfilmentStatus,
      createdAt: order.createdAt, paidAt: order.paidAt,
      downloadPath: ready ? `/service-history/download?token=${makeDownloadToken(order.orderId)}` : '',
    });
  } catch (error) {
    console.error('Track error:', error.message);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// ── GET /download?token= — signed report download ──
router.get('/download', async (req, res) => {
  try {
    const orderId = verifyDownloadToken(req.query.token);
    if (!orderId) return res.status(403).json({ error: 'This download link has expired. Track your order to get a fresh link.' });
    const order = await ServiceHistoryOrder.findOne({ orderId }).lean();
    if (!order || !order.reportKey || !['ready', 'delivered'].includes(order.fulfilmentStatus)) {
      return res.status(404).json({ error: 'Report not available yet.' });
    }
    const obj = await r2Client.send(new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME, Key: order.reportKey,
    }));
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', `attachment; filename="Hariram-Service-History-${order.regNumber}.pdf"`);
    res.set('Cache-Control', 'private, no-store');
    obj.Body.pipe(res);
  } catch (error) {
    console.error('Report download error:', error.message);
    res.status(500).json({ error: 'Could not download the report. Please WhatsApp us.' });
  }
});

// ══════════════ ADMIN ══════════════
const admin = [protect, adminOnly];

router.get('/admin/stats', ...admin, async (_req, res) => {
  try {
    const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const startToday = new Date(Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) - 5.5 * 60 * 60 * 1000);
    const [todayOrders, revenueAgg, pendingFulfilment, delivered, totalOrders, price] = await Promise.all([
      ServiceHistoryOrder.countDocuments({ createdAt: { $gte: startToday } }),
      ServiceHistoryOrder.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      ServiceHistoryOrder.countDocuments({ paymentStatus: 'paid', fulfilmentStatus: { $in: ['new', 'processing'] } }),
      ServiceHistoryOrder.countDocuments({ fulfilmentStatus: 'delivered' }),
      ServiceHistoryOrder.countDocuments(),
      getPrice(),
    ]);
    res.json({
      todayOrders, totalOrders, pendingFulfilment, delivered, price,
      revenue: revenueAgg[0]?.total || 0, paidOrders: revenueAgg[0]?.count || 0,
      razorpayConfigured: razorpayConfigured(),
      webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong.' });
  }
});

router.get('/admin/orders', ...admin, async (req, res) => {
  try {
    const { search = '', paymentStatus = '', fulfilmentStatus = '', page = 1, limit = 50 } = req.query;
    const filter = {};
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (fulfilmentStatus) filter.fulfilmentStatus = fulfilmentStatus;
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ orderId: rx }, { regNumber: rx }, { mobile: rx }, { name: rx }];
    }
    const lim = Math.min(Number(limit) || 50, 200);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * lim;
    const [orders, total] = await Promise.all([
      ServiceHistoryOrder.find(filter).sort({ createdAt: -1 }).skip(skip).limit(lim).lean(),
      ServiceHistoryOrder.countDocuments(filter),
    ]);
    res.json({ orders, total, page: Number(page), totalPages: Math.ceil(total / lim) });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong.' });
  }
});

router.put('/admin/orders/:id', ...admin, async (req, res) => {
  try {
    const order = await ServiceHistoryOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const { fulfilmentStatus, paymentStatus, adminNotes } = req.body || {};
    if (fulfilmentStatus !== undefined) {
      if (!['new', 'processing', 'ready', 'delivered', 'unavailable'].includes(fulfilmentStatus)) {
        return res.status(400).json({ error: 'Invalid fulfilment status' });
      }
      order.fulfilmentStatus = fulfilmentStatus;
      if (fulfilmentStatus === 'delivered' && !order.deliveredAt) order.deliveredAt = new Date();
    }
    if (paymentStatus !== undefined) {
      if (!['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)) {
        return res.status(400).json({ error: 'Invalid payment status' });
      }
      order.paymentStatus = paymentStatus;
      if (paymentStatus === 'paid' && !order.paidAt) order.paidAt = new Date();
    }
    if (adminNotes !== undefined) order.adminNotes = String(adminNotes).slice(0, 2000);
    await order.save();
    if (order.paymentStatus === 'paid') await createAdminMessage(order, true);
    res.json(order);
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong.' });
  }
});

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new Error('Only PDF files allowed'), false);
    cb(null, true);
  },
});

router.post('/admin/orders/:id/report', ...admin, (req, res) => {
  pdfUpload.single('report')(req, res, async (err) => {
    try {
      if (err) return res.status(400).json({ error: err.message });
      if (!req.file) return res.status(400).json({ error: 'No PDF uploaded' });
      if (req.file.buffer.subarray(0, 4).toString() !== '%PDF') {
        return res.status(400).json({ error: 'File is not a valid PDF' });
      }
      const order = await ServiceHistoryOrder.findById(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      const key = `service-history-reports/${order.orderId}-${crypto.randomBytes(12).toString('hex')}.pdf`;
      await r2Client.send(new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME, Key: key, Body: req.file.buffer,
        ContentType: 'application/pdf', CacheControl: 'private, no-store',
      }));
      order.reportKey = key;
      order.reportUrl = process.env.R2_PUBLIC_URL ? `${process.env.R2_PUBLIC_URL.replace(/\/$/, '')}/${key}` : '';
      order.reportFileName = req.file.originalname || 'report.pdf';
      order.reportUploadedAt = new Date();
      if (order.fulfilmentStatus !== 'delivered') order.fulfilmentStatus = 'ready';
      await order.save();
      res.json({ ok: true, order });
    } catch (error) {
      console.error('Report upload error:', error.message);
      res.status(500).json({ error: 'Report upload failed. Please try again.' });
    }
  });
});

router.get('/admin/orders/:id/download-link', ...admin, async (req, res) => {
  try {
    const order = await ServiceHistoryOrder.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (!order.reportKey) return res.status(400).json({ error: 'No report uploaded yet' });
    res.json({ downloadPath: `/service-history/download?token=${makeDownloadToken(order.orderId)}` });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong.' });
  }
});

router.delete('/admin/orders/:id', ...admin, async (req, res) => {
  try {
    await ServiceHistoryOrder.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong.' });
  }
});

router.get('/admin/price', ...admin, async (_req, res) => {
  res.json({ price: await getPrice(), razorpayConfigured: razorpayConfigured() });
});

router.put('/admin/price', ...admin, async (req, res) => {
  try {
    const price = Math.round(Number(req.body?.price));
    if (!Number.isFinite(price) || price < 49 || price > 4999) {
      return res.status(400).json({ error: 'Price must be between ₹49 and ₹4,999.' });
    }
    await SiteSetting.findOneAndUpdate(
      { key: PRICE_KEY }, { key: PRICE_KEY, value: price }, { upsert: true, new: true }
    );
    res.json({ ok: true, price });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong.' });
  }
});

export default router;
