import Link from 'next/link';
import LeadForm from '@/components/LeadForm';
export default function LeadLanding({kicker,h1,intro,bullets,faqs,formType,formTitle,fields,waText,links}){
 const faqLd={"@context":"https://schema.org","@type":"FAQPage",mainEntity:faqs.map(f=>({"@type":"Question",name:f.q,acceptedAnswer:{"@type":"Answer",text:f.a}}))};
 return <div className="bg-[#f4f4f8] dark:bg-[#05050A] min-h-screen pt-24 pb-16"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqLd)}}/>
 <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
 <p className="text-purple-600 text-xs uppercase tracking-widest font-bold mb-3">{kicker}</p>
 <h1 className="font-black text-4xl sm:text-5xl text-black dark:text-white leading-tight mb-4">{h1}</h1>
 <p className="text-gray-600 dark:text-gray-300 max-w-3xl mb-6">{intro}</p>
 <div className="flex flex-wrap gap-3 mb-10">
 <a href={`https://wa.me/919898558222?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className="bg-[#25D366] text-black font-bold px-6 py-3 rounded-full">WhatsApp Now</a>
 <a href="tel:+919898558222" className="bg-purple-600 text-white font-bold px-6 py-3 rounded-full">Call +91 98985 58222</a>
 </div>
 <div className="grid md:grid-cols-2 gap-8 items-start">
 <div className="order-2 md:order-1">
 <div className="grid sm:grid-cols-2 gap-4 mb-8">{bullets.map(b=><div key={b[0]} className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-5"><h2 className="font-bold text-black dark:text-white mb-1">{b[0]}</h2><p className="text-sm text-gray-600 dark:text-gray-400">{b[1]}</p></div>)}</div>
 <h2 className="font-black text-2xl text-black dark:text-white mb-4">Frequently Asked Questions</h2>
 {faqs.map(f=><div key={f.q} className="mb-4"><h3 className="font-bold text-black dark:text-white">{f.q}</h3><p className="text-sm text-gray-600 dark:text-gray-400">{f.a}</p></div>)}
 <div className="flex flex-wrap gap-2 mt-6">{links.map(l=><Link key={l[1]} href={l[1]} className="text-sm font-bold text-purple-600 underline">{l[0]}</Link>)}</div>
 </div>
 <div className="order-1 md:order-2"><LeadForm type={formType} title={formTitle} subtitle="Fill this form — our Surat team will call you back. 9:30 AM–8:00 PM, closed 2nd & 4th Saturday." fields={fields}/></div>
 </div></div></div>;
}
