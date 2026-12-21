import Car from '../models/Car.js';
// One-time, evidence-based listing clean (2026-12-21). Idempotent: exact old values only.
const FIXES=[
 ['2017-hyundai-creta-1fcab6',{bodyType:'SUV',variant:'1.6 E+'}],
 ['2017-mercedes-benz-c250d-d8e943',{variant:'Avantgarde'}],
 ['2022-mahindra-scorpio-n-d8e2f3',{variant:'Z8L 7STR'}],
 ['2023-kia-seltos-e9a2b1',{variant:'1.5 HTX'}],
 ['2021-kia-seltos-b5400c',{variant:'1.5 HTK'}],
 ['2023-tata-altroz-b53f51',{variant:'XZ(O) S'}],
 ['2021-tata-harrier-b53edc',{variant:'2.0 XZA+'}],
];
let done=false;
export async function runListingCleanup(){
 if(done) return; done=true;
 try{
  for(const [slug,set] of FIXES) await Car.updateOne({slug},{$set:set});
  const cars=await Car.find({}).select('slug registration description').lean();
  for(const c of cars){
   const m=(c.description||'').match(/GJ[- ]?\d{2}[- ]?[A-Z]{1,3}[- ]?\d{4}/i);
   if(!m) continue;
   const full=m[0].toUpperCase().replace(/ /g,'-').replace(/^(GJ)-?(\d{2})-?([A-Z]{1,3})-?(\d{4})$/,'$1-$2-$3-$4');
   if(c.registration!==full) await Car.updateOne({slug:c.slug},{$set:{registration:full}});
  }
  console.log('Listing cleanup applied');
 }catch(e){console.error('Listing cleanup failed',e.message);}
}
