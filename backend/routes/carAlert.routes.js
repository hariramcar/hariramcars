import express from 'express';
import CarAlert from '../models/CarAlert.js';
import {protect,adminOnly} from '../middleware/authMiddleware.js';
import {antiSpam} from '../middleware/validate.js';
import {sendWhatsAppTemplate} from '../utils/whatsappAlerts.js';
const router=express.Router();
router.post('/',antiSpam,async(req,res)=>{
 try{const phone=String(req.body.phone||'').replace(/\D/g,'').slice(-10);
 if(!/^[6-9]\d{9}$/.test(phone)||req.body.consent!==true)return res.status(400).json({error:'Valid mobile and WhatsApp consent required'});
 const data={name:req.body.name,phone,budgetMax:Number(req.body.budgetMax)||undefined,bodyType:req.body.bodyType||'',fuelType:req.body.fuelType||'',transmission:req.body.transmission||'',keyword:req.body.keyword||'',consent:true,active:true};
 const sub=await CarAlert.findOneAndUpdate({phone},data,{upsert:true,new:true});
 res.status(201).json({message:'Car alerts on. We will WhatsApp matching new arrivals and price drops.',id:sub._id});
 }catch{res.status(500).json({error:'Could not save alert'});}
});
router.post('/unsubscribe',async(req,res)=>{const phone=String(req.body.phone||'').replace(/\D/g,'').slice(-10);await CarAlert.updateOne({phone},{active:false});res.json({message:'Alerts off'});});
router.get('/',protect,adminOnly,async(req,res)=>{res.json(await CarAlert.find().sort({createdAt:-1}).limit(500).lean());});
export async function notifyCarAlerts(car,event){
 if(!car||String(car.status||'').toLowerCase()!=='available')return {matched:0,sent:0};
 const subs=await CarAlert.find({active:true,consent:true}).limit(1000);
 let matched=0,sent=0;
 for(const s of subs){
  if(s.budgetMax&&car.price>s.budgetMax)continue;
  if(s.bodyType&&s.bodyType!==car.bodyType)continue;
  if(s.fuelType&&s.fuelType!==car.fuelType)continue;
  if(s.transmission&&s.transmission!==car.transmission)continue;
  if(s.keyword&&!`${car.make} ${car.model} ${car.variant||''}`.toLowerCase().includes(s.keyword.toLowerCase()))continue;
  const prev=(s.lastNotified||[]).find(x=>x.carId===String(car._id));
  if(event==='new'&&prev)continue;
  if(event==='price_drop'&&prev&&prev.price<=car.price)continue;
  matched++;
  const label=`${car.registerYear||car.year||''} ${car.make} ${car.model}`.trim();
  const r=await sendWhatsAppTemplate('91'+s.phone,process.env.CAR_ALERT_TEMPLATE||'car_arrival_alert',[s.name||'Customer',event==='price_drop'?'Price drop':'New arrival',label,'Rs '+Number(car.price||0).toLocaleString('en-IN'),`https://www.hariramcars.com/catalog/${car.slug||car._id}`]);
  if(r.status==='sent'){sent++;
   s.lastNotified=[...(s.lastNotified||[]).filter(x=>x.carId!==String(car._id)),{carId:String(car._id),price:car.price,at:new Date()}].slice(-50);
   await s.save().catch(()=>{});
  }
 }
 return {matched,sent};
}
export default router;
