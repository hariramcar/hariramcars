import express from 'express';
import Car from '../models/Car.js'; import Message from '../models/Message.js'; import SellRequest from '../models/SellRequest.js';
import Event from '../models/Event.js'; import InsuranceCall from '../models/InsuranceCall.js'; import ActivityLog from '../models/ActivityLog.js'; import ServiceHistoryOrder from '../models/ServiceHistoryOrder.js';
import {protect,adminOnly} from '../middleware/authMiddleware.js'; import {logActivity} from '../utils/activity.js'; import {clearCache} from '../middleware/cache.js';
const router=express.Router(); router.use(protect,adminOnly);
const days=d=>Math.floor((Date.now()-new Date(d))/864e5);
const carLabel=c=>`${c.registerYear||c.year||''} ${c.make} ${c.model} ${c.variant||''}`.trim();
async function alertsData(){
 const cars=await Car.find({status:{$ne:'sold'}}).lean();
 const ageing={d30:[],d60:[],d90:[]}; const warnings=[];
 const seen=new Map();
 for(const c of cars){const d=days(c.createdAt); const item={_id:c._id,slug:c.slug,label:carLabel(c),price:c.price,days:d,registration:c.registration};
  if(d>=90)ageing.d90.push(item); else if(d>=60)ageing.d60.push(item); else if(d>=30)ageing.d30.push(item);
  const miss=[]; if(!c.images?.length)miss.push('photo'); if(!c.price)miss.push('price'); if(!c.year)miss.push('year'); if(!c.kms)miss.push('km'); if(!c.fuelType)miss.push('fuel'); if(!c.transmission)miss.push('transmission'); if(!c.bodyType)miss.push('body type'); if(!c.registration)miss.push('registration'); if(!c.description)miss.push('description');
  if(miss.length)warnings.push({...item,missing:miss});
  const key=(c.registration&&c.registration.replace(/[^A-Z0-9]/gi,'').length>=8)?'reg:'+c.registration.replace(/[^A-Z0-9]/gi,'').toUpperCase():`spec:${c.year}|${c.make}|${c.model}|${c.price}|${c.kms}`.toLowerCase();
  if(seen.has(key))warnings.push({...item,duplicateOf:seen.get(key),missing:['possible duplicate']}); else seen.set(key,carLabel(c));
 }
 const since=new Date(Date.now()-30*864e5);
 const ev=await Event.aggregate([{$match:{createdAt:{$gte:since},carSlug:{$nin:[null,'']}}},{$group:{_id:'$carSlug',views:{$sum:{$cond:[{$eq:['$type','car_view']},1,0]}},enquiries:{$sum:{$cond:[{$in:['$type',['whatsapp_click','call_click','test_drive_click','lead']]},1,0]}}}}]);
 const bySlug=Object.fromEntries(cars.map(c=>[c.slug,c]));
 const highViewsNoEnquiry=ev.filter(e=>e.views>=10&&e.enquiries===0&&bySlug[e._id]).map(e=>({_id:bySlug[e._id]._id,slug:e._id,label:carLabel(bySlug[e._id]),price:bySlug[e._id].price,views:e.views,days:days(bySlug[e._id].createdAt)})).sort((a,b)=>b.views-a.views);
 const priceDrops=cars.flatMap(c=>{const h=c.priceHistory||[]; if(h.length<2)return[]; const prev=h[h.length-2],last=h[h.length-1]; return last.price<prev.price?[{_id:c._id,slug:c.slug,label:carLabel(c),oldPrice:prev.price,newPrice:last.price,at:last.at}]:[];});
 const now=new Date();
 const [overdueMessages,overdueSell]=await Promise.all([
  Message.find({followUpDate:{$lt:now},leadStatus:{$nin:['Sold','Lost']}}).sort({followUpDate:1}).limit(50).lean(),
  SellRequest.find({followUpDate:{$lt:now},leadStatus:{$nin:['Sold','Lost']}}).sort({followUpDate:1}).limit(50).lean()]);
 return {ageing,warnings,highViewsNoEnquiry,priceDrops,overdueLeads:[...overdueMessages.map(m=>({kind:'message',_id:m._id,name:m.name,phone:m.phone,leadStatus:m.leadStatus,followUpDate:m.followUpDate})),...overdueSell.map(m=>({kind:'sell',_id:m._id,name:m.ownerName,phone:m.phone,leadStatus:m.leadStatus,followUpDate:m.followUpDate}))]};
}
router.get('/insurance-called',async(_req,res)=>{try{const rows=await InsuranceCall.find({called:true}).select('key calledAt calledBy').lean();res.json({called:Object.fromEntries(rows.map(r=>[r.key,{calledAt:r.calledAt,calledBy:r.calledBy}]))});}catch{res.status(500).json({error:'Something went wrong'});}});
router.put('/insurance-called',async(req,res)=>{try{const {key,called}=req.body;if(!key||typeof key!=='string'||key.length>300)return res.status(400).json({error:'Invalid car key'});
 const row=await InsuranceCall.findOneAndUpdate({key},{called:!!called,calledAt:called?new Date():undefined,calledBy:req.user?.email||''},{upsert:true,new:true});
 await logActivity(req,called?'insurance_marked_called':'insurance_called_undone','Insurance',key,{});res.json({key:row.key,called:row.called,calledAt:row.calledAt});}catch{res.status(500).json({error:'Something went wrong'});}});
router.get('/alerts',async(_req,res)=>{try{res.json(await alertsData());}catch(e){res.status(500).json({error:'Something went wrong'});}});
router.get('/activity',async(req,res)=>{const logs=await ActivityLog.find().sort({createdAt:-1}).limit(Math.min(200,Number(req.query.limit)||100)).lean();res.json({logs});});
router.get('/daily-summary',async(_req,res)=>{try{
 const ist=new Date(Date.now()+5.5*3600e3); const start=new Date(Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth(),ist.getUTCDate())-5.5*3600e3);
 const [cars,messages,sell,orders,events,alerts]=await Promise.all([
  Car.find({status:{$ne:'sold'}}).lean(),Message.find({createdAt:{$gte:start}}).lean(),SellRequest.find({createdAt:{$gte:start}}).lean(),
  ServiceHistoryOrder.find({createdAt:{$gte:start}}).lean().catch(()=>[]),
  Event.aggregate([{$match:{createdAt:{$gte:start}}},{$group:{_id:'$type',count:{$sum:1},visitors:{$addToSet:'$visitorHash'}}}]),
  alertsData()]);
 const ev=Object.fromEntries(events.map(e=>[e._id,e]));
 res.json({date:ist.toISOString().slice(0,10),visitors:ev.page_view?.visitors?.filter(Boolean).length||0,pageViews:ev.page_view?.count||0,carViews:ev.car_view?.count||0,whatsappClicks:ev.whatsapp_click?.count||0,callClicks:ev.call_click?.count||0,newLeads:messages.length+sell.length,messages:messages.length,sellRequests:sell.length,stock:cars.length,stockValue:cars.reduce((s,c)=>s+(c.price||0),0),ageing90:alerts.ageing.d90.length,overdueLeads:alerts.overdueLeads.length,warnings:alerts.warnings.length,serviceOrders:orders.length,serviceRevenue:orders.filter(o=>o.paymentStatus==='paid'||o.status==='paid'||o.status==='delivered').reduce((s,o)=>s+(o.amount||o.price||0),0)});
}catch(e){res.status(500).json({error:'Something went wrong'});}});
router.post('/cars/:id/mark-sold',async(req,res)=>{const car=await Car.findById(req.params.id); if(!car)return res.status(404).json({error:'Car not found'});
 if(car.status!=='sold'){car.soldPreviousStatus=car.status;car.status='sold';car.soldAt=new Date();car.isFeatured=false;car.removalTasks={olx:'pending',instagram:'pending',note:`Remove ${carLabel(car)} ${car.registration||''} from OLX and Instagram (add sold / delete).`};await car.save();}
 clearCache('/api/cars'); await logActivity(req,'car_marked_sold','Car',car._id,{label:carLabel(car),registration:car.registration}); res.json(car);});
router.post('/cars/:id/undo-sold',async(req,res)=>{const car=await Car.findById(req.params.id); if(!car)return res.status(404).json({error:'Car not found'});
 car.status=car.soldPreviousStatus&&car.soldPreviousStatus!=='sold'?car.soldPreviousStatus:'available';car.soldAt=undefined;car.removalTasks={olx:'not_applicable',instagram:'not_applicable',note:''};await car.save();clearCache('/api/cars');
 await logActivity(req,'car_sold_undone','Car',car._id,{label:carLabel(car)});res.json(car);});
router.patch('/cars/:id/removal-task',async(req,res)=>{const car=await Car.findById(req.params.id); if(!car)return res.status(404).json({error:'Car not found'});
 const {channel,status}=req.body; if(!['olx','instagram'].includes(channel)||!['pending','done','not_applicable'].includes(status))return res.status(400).json({error:'Invalid task'});
 car.removalTasks=car.removalTasks||{};car.removalTasks[channel]=status;await car.save();await logActivity(req,'removal_task_updated','Car',car._id,{channel,status,label:carLabel(car)});res.json(car);});
export default router;
