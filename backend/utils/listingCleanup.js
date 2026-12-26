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
const DESC_FIXES=[
 ["2017-hyundai-creta-1fcab6","Reg.No.*- GJ-27\\n","\ud83d\udd25 *_2017 HYUNDAI CRETA_* \ud83d\udd25\n \n\ud83c\udfb0 *95,000 KM RUNNING* \ud83c\udfb0\n\n\ud83d\udcb3 *Reg.No.* - GJ-27-BL-3209\n\ud83c\udfed *Make         -* HYUNDAI\n\ud83d\ude98 *Model        -* CRETA\n\ud83d\uddd3 *Year            -* 2017(06M)\n\ud83d\ude98 *Version      -* 1.6 E+\n\ud83d\udd79 *Transmission -* MANUAL\n\u26fd *Fuel            -* PETROL\n\ud83c\udfa8 *Colour       -* WHITE\n\ud83d\udc64 *Owner       -* 1\n\ud83d\udcc3 *Insurance -* TP(15-07-27)\n\ud83c\udfb0 *Km             -* 95,000*\n\ud83d\udcb5 *PRICE        -* 5,90,000/-\n\n\ud83d\udede *ALL TYRES GOOD* \ud83d\udede\n\ud83e\udd1d *Call For Your Best Offer* \ud83e\udd1d"],
 ["2018-honda-wr-v-d8ea72","2018 Honda WR-V","2019 Honda WR-V VX (manufactured 2018)\n\n89,000 km running\n\nReg. No. - GJ-06-LK-9315\nMake - Honda\nModel - WR-V\nYear - 2019 (manufactured 2018, 04M)\nVersion - 1.5 VX\nTransmission - Manual\nFuel - Diesel\nColour - White\nOwner - 1\nInsurance - Expired\nKm - 89,000\nPrice - 5,50,000/-\n\nAll tyres good\n\nCall for your best offer"],
 ["2017-mercedes-benz-c250d-d8e943","Avantguard","2018 Mercedes-Benz C250D (manufactured 2017), Avantgarde variant, in Blue.\nRegistration: GJ-18-BJ-4777. Diesel, automatic transmission, 1st owner, 1,39,000 km (genuine). Insurance expired.\nAll tyres in good condition, 2 keys available, service record available.\nPrice: \u20b916,90,000. Call for your best offer."],
 ["2022-mahindra-scorpio-n-d8e2f3","2 keys available, service record","2023 Mahindra Scorpio-N (manufactured 2022), Z8L 7-seater variant, in Green.\nRegistration: GJ-18-BR-7822. Diesel, automatic transmission, 1st owner, 96,000 km (genuine). Insurance expired.\nAll tyres in good condition.\nPrice: \u20b915,90,000. Call for your best offer."],
 ["2020-tata-altroz-b55349","Golden Brown","2020 Tata Altroz XZ(O) (manufactured 2020), in White.\nRegistration: GJ-05-RM-2020. Petrol, manual transmission, 2nd owner, 66,000 km. Full insurance valid until 01/06/2027.\nAll tyres in good condition, service record available.\nPrice: \u20b94,75,000. Call for your best offer."],
 ["2021-kia-seltos-b5400c","GTX Plus","2021 Kia Seltos 1.5 HTK (June 2021), in White.\nRegistration: GJ-05-RT-3007. Diesel, manual transmission, 1st owner, 64,000 km. Zero-depreciation insurance valid until 12/07/2027.\nAll tyres in good condition, 2 keys available.\nPrice: \u20b98,90,000. Call for your best offer."],
 ["2020-hyundai-aura-b53fc4","Aura SX","2021 Hyundai Aura 1.2 S CNG (manufactured 2020), in White.\nRegistration: GJ-05-RS-9992. Petrol + CNG, manual transmission, 1st owner, 97,000 km. Zero-depreciation insurance valid until 22/03/2027.\nAll tyres in good condition, 2 keys available.\nPrice: \u20b95,90,000. Call for your best offer."],
 ["2021-tata-harrier-b53edc","21/05/2027","2021 Tata Harrier XZA Plus (manufactured 2021), in White.\nRegistration: GJ-05-RR-1111. Diesel, automatic transmission, 1st owner, 80,000 km. Zero-depreciation insurance valid until 14/09/2027.\nAll tyres in good condition, 2 keys available, service record available.\nPrice: \u20b911,75,000. Call for your best offer."],
 ["2014-honda-city-b5316f","Urban Titanium","2014 Honda City VX MT (2014), in Brown.\nRegistration: GJ-06-JF-1115. Diesel, manual transmission, 1st owner, 66,000 km. Full insurance valid until 22/06/2027.\nAll tyres in good condition, service record available.\nPrice: \u20b94,75,000. Call for your best offer."],
 ["2018-ford-ecosport-73b33f","1.5 Ambient \\(","2018 Ford EcoSport 1.5 Ambiente (March 2018), in White.\nRegistration: GJ-06-RH-1531. Diesel, manual transmission, 1st owner, 69,000 km. Insurance expired.\nAll tyres in good condition.\nPrice: \u20b94,90,000. Call for your best offer."],
 ["2019-hyundai-verna-372cc2","Verna 1.6 SX","2019 Hyundai Verna 1.4 EX (October 2019), in Black.\nRegistration: GJ-07-DC-3898. Diesel, manual transmission, 1st owner, 71,000 km. Full insurance valid until 29/11/2026.\nAll tyres in good condition.\nPrice: \u20b96,90,000. Call for your best offer."],
 // Registration correction (2026-12-26, Instagram DeE3GVBDbbO): GJ-05-RJ-7777 was wrong.
 ["2019-hyundai-verna-372cc2","GJ-05-RJ-7777","2019 Hyundai Verna 1.4 EX (October 2019), in Black.\nRegistration: GJ-07-DC-3898. Diesel, manual transmission, 1st owner, 71,000 km. Full insurance valid until 29/11/2026.\nAll tyres in good condition.\nPrice: \u20b96,90,000. Call for your best offer."]
];
let done=false;
export async function runListingCleanup(){
 if(done) return; done=true;
 try{
  for(const [slug,set] of FIXES) await Car.updateOne({slug},{$set:set});
  await Car.updateOne({slug:'2019-hyundai-verna-372cc2',registration:'GJ-05-RJ-7777'},{$set:{registration:'GJ-07-DC-3898'}});
  for(const [slug,old,description] of DESC_FIXES) await Car.updateOne({slug,description:{$regex:old}},{$set:{description}});
  const cars=await Car.find({}).select('slug registration description isKmGenuine').lean();
  for(const c of cars){
   // Genuine-km rule (2026-12-26): keep 'genuine' only where isKmGenuine is true.
   if(c.isKmGenuine!==true && /genuine/i.test(c.description||'')){
    const cleaned=c.description
     .replace(/\s*\(genuine\)/gi,'')
     .replace(/(\bkm\b[^\n.]*?)\s+genuine\b/gi,'$1')
     .replace(/\bgenuine\s+(km|kilometres?|kilometers?|reading)\b/gi,'$1')
     .replace(/[ \t]{2,}/g,' ');
    if(cleaned!==c.description) await Car.updateOne({slug:c.slug,description:c.description},{$set:{description:cleaned}});
   }
   const m=(c.description||'').match(/GJ[- ]?\d{2}[- ]?[A-Z]{1,3}[- ]?\d{4}/i);
   if(!m) continue;
   const full=m[0].toUpperCase().replace(/ /g,'-').replace(/^(GJ)-?(\d{2})-?([A-Z]{1,3})-?(\d{4})$/,'$1-$2-$3-$4');
   if(c.registration!==full) await Car.updateOne({slug:c.slug},{$set:{registration:full}});
  }
  console.log('Listing cleanup applied');
 }catch(e){console.error('Listing cleanup failed',e.message);}
}
