'use client';import {useState,useRef,useEffect} from 'react';import api from '@/lib/api';import toast from 'react-hot-toast';
export default function Page(){const [f,setF]=useState({name:'',phone:'',budgetMax:'',bodyType:'',fuelType:'',transmission:'',keyword:'',consent:false});const [done,setDone]=useState(false);const [hp,setHp]=useState('');const started=useRef(0);useEffect(()=>{started.current=Date.now()},[]);
const ch=e=>setF({...f,[e.target.name]:e.target.type==='checkbox'?e.target.checked:e.target.value});
const submit=async e=>{e.preventDefault();try{await api.post('/car-alerts',{...f,budgetMax:f.budgetMax?Number(f.budgetMax):undefined,website:hp,formStartedAt:started.current});setDone(true);}catch(err){toast.error(err.response?.data?.error||'Failed. Try again.');}};
const cls='w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-purple-500';
return <main className='min-h-screen bg-[#0a0a12] text-white pt-32 pb-20 px-5'><div className='max-w-xl mx-auto'><p className='text-purple-400 font-bold tracking-widest text-xs'>HARIRAM MOTORS SURAT</p><h1 className='text-4xl font-bold mt-3'>WhatsApp Car Alerts</h1><p className='text-gray-300 mt-3'>New arrival and price-drop alerts for your budget. Only matching cars. Stop anytime.</p>
{done?<div className='mt-8 p-6 rounded-3xl bg-green-500/10 border border-green-500/30'><h2 className='text-2xl font-bold'>Alerts On ✅</h2><p className='mt-2 text-gray-300'>We will WhatsApp matching cars to {f.phone}.</p><a className='inline-block mt-5 bg-purple-600 px-5 py-3 rounded-xl font-bold' href='/catalog'>View Cars</a></div>:
<form onSubmit={submit} className='mt-8 space-y-4 bg-white/[0.03] border border-white/10 rounded-3xl p-6'>
<input className='hidden' value={hp} onChange={e=>setHp(e.target.value)} tabIndex='-1' autoComplete='off'/>
<input name='name' value={f.name} onChange={ch} className={cls} placeholder='Your name'/>
<input name='phone' value={f.phone} onChange={ch} className={cls} placeholder='WhatsApp mobile *' required inputMode='numeric'/>
<input name='keyword' value={f.keyword} onChange={ch} className={cls} placeholder='Car wanted e.g. Creta, Seltos'/>
<select name='budgetMax' value={f.budgetMax} onChange={ch} className={cls}><option value=''>Any budget</option><option value='500000'>Under ₹5 lakh</option><option value='800000'>Under ₹8 lakh</option><option value='1000000'>Under ₹10 lakh</option><option value='1500000'>Under ₹15 lakh</option></select>
<div className='grid grid-cols-2 gap-3'><select name='bodyType' value={f.bodyType} onChange={ch} className={cls}><option value=''>Any type</option><option>SUV</option><option>Hatchback</option><option>Sedan</option><option>MUV</option></select>
<select name='fuelType' value={f.fuelType} onChange={ch} className={cls}><option value=''>Any fuel</option><option>Petrol</option><option>Diesel</option><option>CNG</option><option>Electric</option></select></div>
<select name='transmission' value={f.transmission} onChange={ch} className={cls}><option value=''>Manual / Automatic</option><option>Manual</option><option>Automatic</option></select>
<label className='flex gap-3 text-sm text-gray-300'><input type='checkbox' name='consent' checked={f.consent} onChange={ch} required/> I agree to receive WhatsApp car alerts from Hariram Motors. I can stop anytime.</label>
<button className='w-full bg-purple-600 hover:bg-purple-500 py-4 rounded-xl font-bold'>Start Free Alerts</button></form>}</div></main>;}
