import express from 'express';
import crypto from 'crypto';
import Analytics from '../models/Analytics.js';
import Message from '../models/Message.js';
import SellRequest from '../models/SellRequest.js';
import Car from '../models/Car.js';
import ServiceHistoryOrder from '../models/ServiceHistoryOrder.js';
const router=express.Router();
// Only SHA-256 hex hash stored in env (WIDGET_KEY_HASH); fails closed if unset.
const KEY_HASH = String(process.env.WIDGET_KEY_HASH || '').trim().toLowerCase();
const isValidHashConfig = /^[0-9a-f]{64}$/.test(KEY_HASH);
function istDay(){const ist=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Kolkata'}));return new Date(Date.UTC(ist.getFullYear(),ist.getMonth(),ist.getDate()));}
router.get('/summary',async(req,res)=>{
 if(!isValidHashConfig) return res.status(503).json({error:'Widget endpoint not configured'});
 const given=String(req.get('x-widget-key')||'');
 const givenDigest=crypto.createHash('sha256').update(given).digest();
 const expectedDigest=Buffer.from(KEY_HASH,'hex');
 const ok=given.length>0&&givenDigest.length===expectedDigest.length&&crypto.timingSafeEqual(givenDigest,expectedDigest);
 if(!ok) return res.status(401).json({error:'Unauthorized'});
 try{
  const [traffic,unreadMessages,newSell,cars,orders]=await Promise.all([
   Analytics.findOne({date:istDay()}).lean(),
   Message.countDocuments({isRead:false}),
   SellRequest.countDocuments({status:'pending'}).catch(()=>0),
   Car.find({status:{$in:['available','Available']}}).select('make model year registerYear price createdAt').sort({createdAt:-1}).lean(),
   ServiceHistoryOrder.find({}).select('paymentStatus amount').lean(),
  ]);
  const paid=orders.filter(o=>o.paymentStatus==='paid');
  res.set('Cache-Control','no-store');
  res.json({
   today:{visitors:traffic?.visitors||0,pageViews:traffic?.pageViews||0},
   leads:{unread:unreadMessages,newSellRequests:newSell},
   stock:{count:cars.length,value:cars.reduce((s,c)=>s+(c.price||0),0)},
   serviceHistory:{paid:paid.length,pending:orders.filter(o=>o.paymentStatus==='pending').length,revenue:paid.reduce((s,o)=>s+(o.amount||0),0)},
   latestCar:cars[0]?{title:`${cars[0].registerYear||cars[0].year||''} ${cars[0].make} ${cars[0].model}`.trim(),price:cars[0].price}:null,
   updatedAt:new Date().toISOString(),
  });
 }catch(e){res.status(500).json({error:'Widget summary failed'});}
});
export default router;
