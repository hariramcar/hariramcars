'use client';
import {useEffect,useState} from 'react'; import api from '@/lib/api'; import toast from 'react-hot-toast';
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
export default function AdminTools(){
 const [a,setA]=useState(null),[s,setS]=useState(null),[err,setErr]=useState(false),[loading,setLoading]=useState(true);
 const load=()=>{setLoading(true);setErr(false);Promise.allSettled([api.get('/admin-tools/alerts'),api.get('/admin-tools/daily-summary')]).then(([x,y])=>{if(x.status==='fulfilled')setA(x.value.data);if(y.status==='fulfilled')setS(y.value.data);if(x.status==='rejected'||y.status==='rejected')setErr(true);setLoading(false);});};
 useEffect(load,[]);
 if(loading&&!a&&!s)return <section className="space-y-4"><h2 className="text-xl font-bold text-white">Alerts & Daily Summary</h2><div className="h-28 bg-white/5 rounded-2xl animate-pulse"/></section>;
 if(err&&!a&&!s)return <section className="space-y-4"><h2 className="text-xl font-bold text-white">Alerts & Daily Summary</h2><div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center justify-between gap-3"><span>⚠ Could not load alerts / daily summary.</span><button onClick={load} className="px-3 py-1.5 rounded-lg bg-red-500/20 font-bold shrink-0">Retry</button></div></section>;
 const summaryText=s?`Hariram Motors Daily Summary ${s.date}\nVisitors ${s.visitors} | Views ${s.pageViews} | Car views ${s.carViews}\nWhatsApp clicks ${s.whatsappClicks} | Calls ${s.callClicks}\nNew leads ${s.newLeads} | Overdue ${s.overdueLeads}\nStock ${s.stock} cars | Value ${inr(s.stockValue)} | 90+ days ${s.ageing90}`:'';
 const downloadPdf=async()=>{try{const {PDFDocument,StandardFonts}=await import('pdf-lib');const pdf=await PDFDocument.create();const page=pdf.addPage([595,842]);const font=await pdf.embedFont(StandardFonts.Helvetica);const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  page.drawText('Hariram Motors - Daily Business Summary',{x:40,y:790,size:18,font:bold});
  summaryText.split('\n').slice(1).forEach((line,i)=>page.drawText(line.replace(/₹/g,'Rs. '),{x:40,y:750-i*24,size:12,font}));
  const bytes=await pdf.save();const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const link=document.createElement('a');link.href=url;link.download=`Hariram-Daily-Summary-${s.date}.pdf`;link.click();URL.revokeObjectURL(url);}catch{toast.error('PDF failed');}};
 const List=({title,items,render})=>items?.length?<div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4"><h3 className="font-bold text-white mb-2">{title} ({items.length})</h3><div className="space-y-1 text-sm text-gray-300 max-h-48 overflow-auto">{items.slice(0,20).map((x,i)=><p key={i}>{render(x)}</p>)}</div></div>:null;
 return <section className="space-y-4">
  <h2 className="text-xl font-bold text-white">Alerts & Daily Summary</h2>
  {err&&<p className="text-sm text-amber-300">⚠ Some alert data could not load. <button onClick={load} className="font-bold underline">Retry</button></p>}
  {s&&<div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-sm text-gray-300 whitespace-pre-line">{summaryText}
   <div className="flex flex-wrap gap-2 mt-3">
    <button onClick={downloadPdf} className="px-3 py-2 rounded-lg bg-purple-600 text-white font-bold">Download PDF</button>
    <a target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`} className="px-3 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-bold">Share on WhatsApp</a>
   </div></div>}
  {a&&<div className="grid md:grid-cols-2 gap-4">
   <List title="Overdue follow-ups" items={a.overdueLeads} render={x=>`🔴 ${x.name} ${x.phone} — ${x.leadStatus}, due ${new Date(x.followUpDate).toLocaleDateString('en-IN')}`}/>
   <List title="High views, no enquiry" items={a.highViewsNoEnquiry} render={x=>`${x.label} — ${x.views} views, ${inr(x.price)}`}/>
   <List title="Price drops" items={a.priceDrops} render={x=>`${x.label} — ${inr(x.oldPrice)} → ${inr(x.newPrice)}`}/>
   <List title="Listing warnings" items={a.warnings} render={x=>`⚠ ${x.label} — missing ${x.missing.join(', ')}${x.duplicateOf?` of ${x.duplicateOf}`:''}`}/>
  </div>}
 </section>;
}
