import express from 'express';
import mongoose from 'mongoose';
import Analytics from '../models/Analytics.js';
import Event from '../models/Event.js';
import Car from '../models/Car.js';
import Message from '../models/Message.js';
import SellRequest from '../models/SellRequest.js';
import ServiceHistoryOrder from '../models/ServiceHistoryOrder.js';
import { ListObjectsV2Command } from '@aws-sdk/client-s3';
import { r2Client } from '../config/r2.js';
import crypto from 'crypto';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|facebookexternalhit|whatsapp|telegram|preview/i;
function istDay(offset=0){ const d=new Date(Date.now()+offset*864e5); const ist=new Date(d.toLocaleString('en-US',{timeZone:'Asia/Kolkata'})); return new Date(Date.UTC(ist.getFullYear(),ist.getMonth(),ist.getDate())); }

const router = express.Router();

function deviceOf(ua){ return /ipad|tablet/i.test(ua)?'tablet':/mobile|android|iphone/i.test(ua)?'mobile':'desktop'; }
function cleanSource(v){ return typeof v==='string' && /^[a-z0-9_-]{1,60}$/i.test(v) ? v.toLowerCase() : 'direct'; }
const EVENT_TYPES=['whatsapp_click','call_click','test_drive_click','lead','search_filter'];
router.post('/event', async (req,res)=>{
  try{
    const ua=req.headers['user-agent']||'';
    const {type,path='',carSlug,source,meta}=req.body||{};
    if(!EVENT_TYPES.includes(type)||BOT_RE.test(ua)||String(path).startsWith('/admin')||req.headers.authorization) return res.json({success:true,counted:false});
    const vid=/^[a-zA-Z0-9-]{8,64}$/.test(req.body?.visitorId||'')?req.body.visitorId:`${req.ip}|${ua}`;
    const safeMeta={};
    if(meta&&typeof meta==='object') for(const k of ['leadType','makes','fuels','transmissions','bodyTypes','minPrice','maxPrice','search']) if(meta[k]!==undefined) safeMeta[k]=Array.isArray(meta[k])?meta[k].slice(0,10).map(x=>String(x).slice(0,40)):String(meta[k]).slice(0,80);
    await Event.create({type,path:String(path).slice(0,300),carSlug:typeof carSlug==='string'?carSlug.slice(0,200):undefined,source:cleanSource(source),device:deviceOf(ua),visitorHash:crypto.createHash('sha256').update(vid).digest('hex'),meta:safeMeta});
    res.json({success:true,counted:true});
  }catch(e){ console.error('event',e); res.status(500).json({error:'Tracking failed'}); }
});

router.get('/business', protect, adminOnly, async (req,res)=>{
  try{
    const now=new Date(), d30=new Date(now-30*864e5), d7=new Date(now-7*864e5);
    const [traffic,events,cars,messages,sell,orders]=await Promise.all([
      Analytics.find({date:{$gte:istDay(-29)}}).lean(),
      Event.find({createdAt:{$gte:d30}}).lean(),
      Car.find({status:{$in:['available','Available']}}).select('title make model variant year registerYear price slug createdAt fuelType transmission').lean(),
      Message.find({createdAt:{$gte:d30}}).select('message isRead createdAt').lean(),
      SellRequest.find({}).select('status createdAt').lean(),
      ServiceHistoryOrder.find({}).select('amount paymentStatus fulfilmentStatus createdAt').lean(),
    ]);
    const sum=(arr,k)=>arr.reduce((a,x)=>a+(x[k]||0),0);
    const tToday=traffic.filter(t=>t.date.getTime()===istDay().getTime());
    const t7=traffic.filter(t=>t.date>=istDay(-6));
    const byType={},byCar={},pages={},devices={},sources={},demand={brand:{},fuel:{},transmission:{},budget:{}};
    const bump=(o,k)=>{if(k)o[k]=(o[k]||0)+1};
    for(const e of events){
      bump(byType,e.type); bump(devices,e.device); bump(sources,e.source);
      if(e.type==='page_view') bump(pages,e.path||'/');
      if(e.carSlug){ byCar[e.carSlug]=byCar[e.carSlug]||{slug:e.carSlug,views:0,whatsapp:0,calls:0,testDrive:0};
        if(e.type==='car_view')byCar[e.carSlug].views++;
        if(e.type==='whatsapp_click')byCar[e.carSlug].whatsapp++;
        if(e.type==='call_click')byCar[e.carSlug].calls++;
        if(e.type==='test_drive_click')byCar[e.carSlug].testDrive++; }
      if(e.type==='search_filter'&&e.meta){
        (Array.isArray(e.meta.makes)?e.meta.makes:[]).forEach(x=>bump(demand.brand,x));
        (Array.isArray(e.meta.fuels)?e.meta.fuels:[]).forEach(x=>bump(demand.fuel,x));
        (Array.isArray(e.meta.transmissions)?e.meta.transmissions:[]).forEach(x=>bump(demand.transmission,x));
        const mx=Number(e.meta.maxPrice); if(mx) bump(demand.budget, mx<=500000?'Under ₹5L':mx<=800000?'₹5–8L':mx<=1200000?'₹8–12L':'Above ₹12L');
      }
    }
    const carMap=Object.fromEntries(cars.map(c=>[c.slug,c]));
    const daysInStock=c=>Math.max(0,Math.floor((now-new Date(c.createdAt))/864e5));
    const carRows=Object.values(byCar).map(r=>({...r,enquiries:r.whatsapp+r.calls+r.testDrive,title:carMap[r.slug]?`${carMap[r.slug].make} ${carMap[r.slug].model} (${carMap[r.slug].registerYear||carMap[r.slug].year||''})`.trim():r.slug,price:carMap[r.slug]?.price||null,daysInStock:carMap[r.slug]?daysInStock(carMap[r.slug]):null})).sort((a,b)=>b.views-a.views);
    const leadType=m=>{const t=(m.message||'').toLowerCase();return t.includes('[finance]')||t.includes('finance')?'Finance':t.includes('[insurance]')||t.includes('insurance')?'Insurance':t.includes('test drive')?'Test Drive':t.includes('sell')?'Sell':'Buy / Contact';};
    const leadsByType={}; messages.forEach(m=>bump(leadsByType,leadType(m)));
    leadsByType['Sell (form)']=sell.filter(x=>x.createdAt>=d30).length;
    const ageing={'0-29':0,'30-59':0,'60-89':0,'90+':0};
    const bucketDefs=[['fresh',0,29],['watch',30,59],['slow',60,89],['urgent',90,Infinity]];
    const buckets=bucketDefs.map(([key,min,max])=>{const list=cars.filter(c=>{const d=daysInStock(c);return d>=min&&d<=max;})
      .map(c=>({title:`${c.make} ${c.model} (${c.registerYear||c.year||''})`.trim(),slug:c.slug,price:c.price,daysInStock:daysInStock(c)}))
      .sort((a,b)=>b.daysInStock-a.daysInStock);
      return {key,count:list.length,value:list.reduce((sum,c)=>sum+(c.price||0),0),cars:list};});
    ageing['0-29']=buckets[0].count; ageing['30-59']=buckets[1].count; ageing['60-89']=buckets[2].count; ageing['90+']=buckets[3].count;
    const paid=orders.filter(o=>o.paymentStatus==='paid');
    const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,count])=>({name,count}));
    res.json({
      collectingSince:'2026-12-21',
      traffic:{today:{visitors:sum(tToday,'visitors'),pageViews:sum(tToday,'pageViews')},week:{visitors:sum(t7,'visitors'),pageViews:sum(t7,'pageViews')},month:{visitors:sum(traffic,'visitors'),pageViews:sum(traffic,'pageViews')}},
      eventsByType:byType, mostViewed:carRows.slice(0,10),
      highViewsNoEnquiry:carRows.filter(r=>r.views>=3&&r.enquiries===0).slice(0,10),
      topPages:top(pages), devices:top(devices), sources:top(sources),
      demand:{brand:top(demand.brand),fuel:top(demand.fuel),transmission:top(demand.transmission),budget:top(demand.budget)},
      leads:{byType:leadsByType,total30d:messages.length,read:messages.filter(m=>m.isRead).length,unread:messages.filter(m=>!m.isRead).length,
        sellByStatus:Object.fromEntries(['pending','reviewed','contacted','closed'].map(s=>[s,sell.filter(x=>x.status===s).length]))},
      stock:{count:cars.length,value:sum(cars,'price'),avgPrice:cars.length?Math.round(sum(cars,'price')/cars.length):0,ageing,buckets,
        oldest:cars.map(c=>({title:`${c.make} ${c.model} (${c.registerYear||c.year||''})`.trim(),slug:c.slug,price:c.price,daysInStock:daysInStock(c)})).sort((a,b)=>b.daysInStock-a.daysInStock).slice(0,10)},
      serviceHistory:{orders:orders.length,paid:paid.length,revenue:sum(paid,'amount'),pending:orders.filter(o=>o.paymentStatus==='pending').length,delivered:orders.filter(o=>o.fulfilmentStatus==='delivered').length},
    });
  }catch(e){ console.error('business',e); res.status(500).json({error:'Failed'}); }
});



// @route   POST /api/analytics/track
// @desc    Track page view and unique visitor
// @access  Public
router.post('/track', async (req, res) => {
  try {
    const ua = req.headers['user-agent'] || '';
    const path = typeof req.body?.path === 'string' ? req.body.path : '';
    // Exclude bots, admin pages and logged-in admin traffic.
    if (BOT_RE.test(ua) || path.startsWith('/admin') || req.headers.authorization) {
      return res.status(200).json({ success: true, counted: false });
    }
    const today = istDay();
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ip = forwarded || req.socket.remoteAddress || req.ip || '';
    const vid = /^[a-zA-Z0-9-]{8,64}$/.test(req.body?.visitorId || '') ? req.body.visitorId : `${ip}|${ua}`;
    const hash = crypto.createHash('sha256').update(vid).digest('hex');
    // Atomic: every page view counts; visitor counted once per IST day per browser id.
    await Analytics.findOneAndUpdate(
      { date: today },
      { $inc: { pageViews: 1 }, $addToSet: { ips: hash } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await Analytics.updateOne({ date: today }, [{ $set: { visitors: { $size: '$ips' } } }]);
    const slugMatch = path.match(/^\/catalog\/([a-z0-9-]+)/i);
    Event.create({ type: slugMatch ? 'car_view' : 'page_view', path: path.slice(0,300), carSlug: slugMatch?.[1], source: cleanSource(req.body?.source), device: deviceOf(ua), visitorHash: hash }).catch(()=>{});
    res.status(200).json({ success: true, counted: true });
  } catch (err) {
    console.error('Analytics tracking error:', err);
    res.status(500).json({ error: 'Tracking failed' });
  }
});

// @route   POST /api/analytics/app-install
// @desc    Track app installation
// @access  Public
router.post('/app-install', async (req, res) => {
  try {
    const today = istDay();
    await Analytics.findOneAndUpdate(
      { date: today },
      { $inc: { appInstalls: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(200).json({ success: true });
  } catch (err) {
    console.error('App install tracking error:', err);
    res.status(500).json({ error: err.message });
  }
});

// @route   GET /api/analytics/summary
// @desc    Get traffic summary for the last 30 days
// @access  Public
router.get('/summary', protect, adminOnly, async (req, res) => {
  try {
    const limitDays = Math.min(parseInt(req.query.days) || 30, 365);
    const startDate = istDay(-(limitDays - 1));

    const data = await Analytics.find({ date: { $gte: startDate } }).sort({ date: 1 });
    
    // Fill missing days with 0s to ensure a continuous chart
    const result = [];
    
    for (let i = limitDays - 1; i >= 0; i--) {
      const d = istDay(-i);
      
      const record = data.find(r => r.date.getTime() === d.getTime());
      
      // Format as "12 Aug" for better readability on 30-day graphs
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const formattedDate = `${d.getUTCDate()} ${monthNames[d.getUTCMonth()]}`;

      result.push({
        name: formattedDate,
        pageViews: record ? record.pageViews : 0,
        visitors: record ? record.visitors : 0,
        fullDate: d
      });
    }

    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @route   GET /api/analytics/app-installs/total
// @desc    Get total app installs across all time
// @access  Public
router.get('/app-installs/total', protect, adminOnly, async (req, res) => {
  try {
    const result = await Analytics.aggregate([
      { $group: { _id: null, totalInstalls: { $sum: "$appInstalls" } } }
    ]);
    const total = result.length > 0 ? result[0].totalInstalls : 0;
    res.status(200).json({ total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// In-memory cache for R2 bucket stats to prevent excessive API calls
let cachedR2Stats = null;
let lastR2FetchTime = 0;
const R2_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes cache

async function getR2BucketStats() {
  const now = Date.now();
  if (cachedR2Stats && (now - lastR2FetchTime < R2_CACHE_TTL_MS)) {
    return cachedR2Stats;
  }

  try {
    const bucket = process.env.R2_BUCKET_NAME || 'hariramcars-media';
    let isTruncated = true;
    let continuationToken;
    let totalCount = 0;
    let totalBytes = 0;

    while (isTruncated) {
      const res = await r2Client.send(new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
        MaxKeys: 1000
      }));

      if (res.Contents) {
        for (const obj of res.Contents) {
          totalCount++;
          totalBytes += (obj.Size || 0);
        }
      }
      isTruncated = res.IsTruncated;
      continuationToken = res.NextContinuationToken;
    }

    const usedMB = parseFloat((totalBytes / (1024 * 1024)).toFixed(2));
    const usedGB = parseFloat((totalBytes / (1024 * 1024 * 1024)).toFixed(4));
    const totalGB = 10;
    const percentage = parseFloat(((usedGB / totalGB) * 100).toFixed(2));

    cachedR2Stats = {
      usedMB,
      usedGB,
      totalGB,
      percentage,
      fileCount: totalCount,
      bucket,
      status: 'Optimal',
      bandwidth: 'Unlimited ($0 Egress)',
      cdnStatus: 'Active'
    };
    lastR2FetchTime = now;
    return cachedR2Stats;
  } catch (err) {
    console.error('Error fetching R2 stats:', err.message);
    return cachedR2Stats || {
      usedMB: 0,
      usedGB: 0,
      totalGB: 10,
      percentage: 0,
      fileCount: 0,
      bucket: process.env.R2_BUCKET_NAME || 'hariramcars-media',
      status: 'Healthy',
      bandwidth: 'Unlimited ($0 Egress)',
      cdnStatus: 'Active'
    };
  }
}

// @route   GET /api/analytics/storage
// @desc    Get MongoDB and Cloudflare R2 storage health stats
// @access  Public
router.get('/storage', protect, adminOnly, async (req, res) => {
  try {
    // 1. MongoDB Stats
    const db = mongoose.connection.db;
    const dbStats = await db.stats();
    const mongoUsedMB = dbStats.storageSize / (1024 * 1024);
    const mongoTotalMB = 512;
    const mongoPercentage = (mongoUsedMB / mongoTotalMB) * 100;

    // 2. Cloudflare R2 Live Stats
    const r2 = await getR2BucketStats();

    res.status(200).json({
      mongodb: {
        usedMB: parseFloat(mongoUsedMB.toFixed(2)),
        totalMB: mongoTotalMB,
        percentage: parseFloat(mongoPercentage.toFixed(2))
      },
      r2: {
        usedMB: r2.usedMB,
        usedGB: r2.usedGB,
        totalGB: r2.totalGB,
        percentage: r2.percentage,
        fileCount: r2.fileCount,
        bandwidth: r2.bandwidth,
        status: r2.status,
        bucket: r2.bucket,
        cdnStatus: r2.cdnStatus
      },
      // Backward compatibility for existing frontends
      cloudinary: {
        usedGB: r2.usedGB,
        bandwidthGB: 0,
        totalGB: 10,
        bandwidthTotalGB: 999999
      }
    });
  } catch (err) {
    console.error('Storage stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
