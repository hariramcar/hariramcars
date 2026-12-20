'use client';
import {useEffect,useState} from 'react';import api from '@/lib/api';
export default function Page(){const[title,setTitle]=useState('Hariram Motors 🚗');const[body,setBody]=useState('');const[count,setCount]=useState(null);const[msg,setMsg]=useState('');
useEffect(()=>{api.get('/notifications/count').then(r=>setCount(r.data.count)).catch(()=>{});},[]);
async function send(){try{const r=await api.post('/notifications/send',{title,body,url:'/catalog'});setMsg('Sent to '+r.data.sent+' customers ✅');}catch{setMsg('Failed');}}
return <div style={{padding:24,maxWidth:560}}><h1>Push Notifications</h1><p>Subscribed customers: {count??'...'}</p>
<input value={title} onChange={e=>setTitle(e.target.value)} style={{width:'100%',padding:12,margin:'8px 0'}} placeholder="Title"/>
<textarea value={body} onChange={e=>setBody(e.target.value)} style={{width:'100%',padding:12,margin:'8px 0'}} placeholder="Message"/>
<button onClick={send} style={{background:'#7c3aed',color:'#fff',padding:'12px 20px',border:0,borderRadius:10,fontWeight:700}}>Send to All</button><p>{msg}</p>
<p>Daily 1 random fun message auto-sends after 11 AM.</p></div>;}
