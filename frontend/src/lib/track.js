import api from './api';
export function visitorId(){ try{let id=localStorage.getItem('hm_visitor_id'); if(!id){id=crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2)}`; localStorage.setItem('hm_visitor_id',id);} return id;}catch{return null;} }
export function trafficSource(){ try{
  const utm=new URLSearchParams(location.search).get('utm_source'); if(utm){sessionStorage.setItem('hm_source',utm.toLowerCase()); return utm.toLowerCase();}
  const saved=sessionStorage.getItem('hm_source'); if(saved) return saved;
  const r=document.referrer; const s=!r?'direct':/google\./.test(r)?'google':/instagram\./.test(r)?'instagram':/facebook\./.test(r)?'facebook':/olx\./.test(r)?'olx':/carwale|cartrade/.test(r)?'car-portal':'referral';
  sessionStorage.setItem('hm_source',s); return s;}catch{return 'direct';} }
export function trackEvent(type, extra={}){ try{ if(location.pathname.startsWith('/admin'))return;
  api.post('/analytics/event',{type,path:location.pathname,visitorId:visitorId(),source:trafficSource(),...extra}).catch(()=>{}); }catch{} }
