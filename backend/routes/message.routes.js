import express from 'express';
import Message from '../models/Message.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { validateMessage, antiSpam } from '../middleware/validate.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { logActivity } from '../utils/activity.js';
import {alertTeamLead} from '../utils/whatsappAlerts.js';

const router = express.Router();

// ── POST /api/messages — Public form submission ──
router.post('/', antiSpam, verifyTurnstile, validateMessage, async (req, res) => {
  try {
    const message = await Message.create(req.body); alertTeamLead('lead',message).catch(()=>{});
    res.status(201).json({ message: 'Message sent successfully!' });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── GET /api/messages — Admin list ──
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [messages, total, unreadCount] = await Promise.all([
      Message.find().sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      Message.countDocuments(),
      Message.countDocuments({ isRead: false }),
    ]);

    res.json({ messages, total, unreadCount, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── PUT /api/messages/:id/read — Toggle read ──
router.put('/:id/read', protect, adminOnly, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    message.isRead = !message.isRead;
    await message.save();
    res.json(message);
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

router.put('/:id/lead', protect, adminOnly, async (req,res)=>{
 try{const {leadStatus,followUpDate,lostReason}=req.body; if(leadStatus&&!['New','Called','Visit Fixed','Test Drive','Booked','Visited','Sold','Lost'].includes(leadStatus))return res.status(400).json({error:'Invalid status'});
 const m=await Message.findByIdAndUpdate(req.params.id,{...(leadStatus?{leadStatus,isRead:true,firstResponseAt:new Date()}:{}),...(lostReason!==undefined?{lostReason}:{}),followUpDate:followUpDate||null},{new:true});
 if(!m)return res.status(404).json({error:'Message not found'}); await logActivity(req,'lead_updated','Message',m._id,{leadStatus:m.leadStatus,followUpDate:m.followUpDate,name:m.name}); res.json(m);}catch{res.status(500).json({error:'Something went wrong'});}
});
// ── DELETE /api/messages/:id ──
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Message.findByIdAndDelete(req.params.id);
    if (deleted) await logActivity(req,'message_deleted','Message',deleted._id,{name:deleted.name});
    res.json({ message: 'Message deleted' });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

export default router;
