'use client';
import {useEffect,useState} from 'react';
import {urlBase64ToUint8Array} from '@/lib/utils';
import api from '@/lib/api';
export default function PushNotificationManager(){
 const[show,setShow]=useState(false);
 async function subscribe(){try{const reg=await navigator.serviceWorker.register('/push-sw.js',{scope:'/push/'});await navigator.serviceWorker.ready;const perm=await Notification.requestPermission();if(perm!=='granted')return;const{data}=await api.get('/notifications/vapid-public');const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(data.publicKey)});await api.post('/notifications/subscribe',sub);localStorage.setItem('push-subscribed','1');setShow(false);}catch(e){console.error(e);}}
 useEffect(()=>{if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))return;if(localStorage.getItem('push-subscribed')||localStorage.getItem('push-dismissed'))return;if(Notification.permission==='granted'){subscribe();return;}if(/-surat$/.test(location.pathname))return;let t;api.get('/notifications/vapid-public').then(()=>{t=setTimeout(()=>setShow(true),15000);}).catch(()=>{});return()=>clearTimeout(t);},[]);
 if(!show)return null;
 return <div style={{position:'fixed',bottom:90,left:16,right:16,zIndex:9999,background:'#111',color:'#fff',padding:16,borderRadius:16,boxShadow:'0 10px 30px rgba(0,0,0,.4)',maxWidth:420,margin:'0 auto'}}>
  <b>🚗 Get new car alerts?</b><p style={{fontSize:14,opacity:.85,margin:'6px 0 12px'}}>One fun message daily + new car updates. No spam.</p>
  <button onClick={subscribe} style={{background:'#7c3aed',color:'#fff',border:0,padding:'10px 18px',borderRadius:10,fontWeight:700}}>Allow Notifications</button>
  <button onClick={()=>{localStorage.setItem('push-dismissed','1');setShow(false);}} style={{background:'transparent',color:'#fff',border:0,padding:'10px 14px'}}>Later</button></div>;
}
