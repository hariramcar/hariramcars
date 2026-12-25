import express from 'express';
import SellRequest from '../models/SellRequest.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { upload, uploadToImgBB, deleteFromImgBB } from '../config/imgbb.js';
import { validateSellRequest, antiSpam } from '../middleware/validate.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { logActivity } from '../utils/activity.js';
import {alertTeamLead} from '../utils/whatsappAlerts.js';

const router = express.Router();

// ── POST /api/sell-requests — Public form submission ──
router.post('/', upload.array('photos', 10), antiSpam, verifyTurnstile, validateSellRequest, async (req, res) => {
  try {
    const data = { ...req.body };

    // Upload photos to ImgBB
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file =>
        uploadToImgBB(file.buffer)
      );
      const results = await Promise.all(uploadPromises);
      data.photos = results.map(r => ({ url: r.secure_url, publicId: r.public_id }));
    }

    const sellRequest = await SellRequest.create(data); alertTeamLead('sell',sellRequest).catch(()=>{});
    res.status(201).json({ message: 'Your request has been submitted successfully!', sellRequest });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── GET /api/sell-requests — Admin list ──
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [requests, total] = await Promise.all([
      SellRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      SellRequest.countDocuments(filter),
    ]);

    res.json({ requests, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── PUT /api/sell-requests/:id — Update status (admin) ──
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const request = await SellRequest.findByIdAndUpdate(
      req.params.id,
      { ...(req.body.status?{status:req.body.status}:{}), ...(req.body.leadStatus?{leadStatus:req.body.leadStatus,firstResponseAt:new Date()}:{}), ...(req.body.lostReason!==undefined?{lostReason:req.body.lostReason}:{}), ...(req.body.followUpDate!==undefined?{followUpDate:req.body.followUpDate||null}:{}) },
      { new: true }
    );
    if (!request) return res.status(404).json({ error: 'Request not found' });
    await logActivity(req,'sell_lead_updated','SellRequest',request._id,{status:request.status,leadStatus:request.leadStatus,followUpDate:request.followUpDate});
    res.json(request);
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── DELETE /api/sell-requests/:id ──
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const request = await SellRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });

    // Delete associated photos from ImgBB to free up storage
    if (request.photos && request.photos.length > 0) {
      for (const photo of request.photos) {
        if (photo.publicId) {
          await deleteFromImgBB(photo.publicId);
        }
      }
    }

    await SellRequest.findByIdAndDelete(req.params.id);
    await logActivity(req,'sell_request_deleted','SellRequest',req.params.id,{name:request.ownerName});
    res.json({ message: 'Request and associated photos deleted permanently' });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

export default router;
