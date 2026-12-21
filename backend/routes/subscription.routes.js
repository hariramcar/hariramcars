import express from 'express';
import webpush from 'web-push';
import { Subscription } from '../models/subscription.model.js';
import SiteSetting from '../models/SiteSetting.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { logActivity } from '../utils/activity.js';
const router=express.Router();
const MESSAGES=[
'Feeling low to beg a car from others? Own your dream car! 🚗',
'Your dream car is waiting in Surat. Come, take the key! 🔑',
'No more asking friends for lift. Your own car, your own style! 😎',
'Family trip pending? Hariram Motors has your car ready! 👨‍👩‍👧',
'EMI easy, car ready. Drive your own dreams today! ✨',
'Rain or shine, own car means full freedom! 🌧️☀️',
'New cars arrived! First come, first drive. 🏁',
'Price drop alert mood? Check today\'s best deals! 💰',
'Your neighbour bought his car. Your turn now! 😉',
'100-point checked cars, tension-free driving. ✅'];
async function vapid(){let s=await SiteSetting.findOne({key:'vapidKeys'});if(!s){const k=webpush.generateVAPIDKeys();s=await SiteSetting.create({key:'vapidKeys',value:k});}webpush.setVapidDetails('mailto:hariramcar@gmail.com',s.value.publicKey,s.value.privateKey);return s.value;}
export async function sendPush(title,body,url='/catalog'){await vapid();const subs=await Subscription.find();let sent=0;for(const sub of subs){try{await webpush.sendNotification({endpoint:sub.endpoint,keys:sub.keys},JSON.stringify({title,body,url}));sent++;}catch(e){if(e.statusCode===404||e.statusCode===410)await sub.deleteOne();}}return sent;}
export async function dailyPushCheck(){try{const now=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Kolkata'}));if(now.getHours()<11)return;const today=now.toISOString().slice(0,10);const last=await SiteSetting.findOne({key:'lastDailyPush'});if(last?.value===today)return;const msg=MESSAGES[Math.floor(Math.random()*MESSAGES.length)];const sent=await sendPush('Hariram Motors 🚗',msg);await SiteSetting.findOneAndUpdate({key:'lastDailyPush'},{value:today},{upsert:true});console.log('Daily push',sent,msg);}catch(e){console.error('daily push',e.message);}}
router.get('/vapid-public',async(req,res)=>{try{const k=await vapid();res.json({publicKey:k.publicKey});}catch{res.status(500).json({error:'push unavailable'});}});
router.post('/subscribe',async(req,res)=>{try{const s=req.body;if(!s?.endpoint||!s?.keys)return res.status(400).json({error:'invalid'});await Subscription.findOneAndUpdate({endpoint:s.endpoint},s,{upsert:true});res.status(201).json({message:'subscribed'});}catch{res.status(500).json({error:'failed'});}});
router.post('/send',protect,adminOnly,async(req,res)=>{const{title,body,url}=req.body||{};if(!title?.trim()||!body?.trim())return res.status(400).json({error:'title/body required'});const sent=await sendPush(title.trim(),body.trim(),url||'/catalog');await logActivity(req,'push_sent','Notification','',{title:title.trim(),sent});res.json({sent});});
router.get('/count',protect,adminOnly,async(req,res)=>res.json({count:await Subscription.countDocuments()}));
export default router;
