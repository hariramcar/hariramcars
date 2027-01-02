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
// Instagram caption sync 2026-12-26: guarded by exact old field values, so later admin edits win.
const FIELD_FIXES=[
 // Creta GJ-01 caption (19)2020: manufactured 2019, registered 2020.
 ['2020-hyundai-creta-b8b887',{manufacturingYear:2020,year:2020},{manufacturingYear:2019,year:2019}],
 // Octavia GJ-01-KY-6261 caption (19)2020, insurance FULL(12-02-27).
 ['2020-skoda-octavia-ad62db',{manufacturingYear:2020,year:2020,insurance:'Tp(12-02-27)'},{manufacturingYear:2019,year:2019,insurance:'Full(12-02-27)'}],
 // Swift GJ-05-JA-1918 caption owner 2.
 ['2012-maruti-suzuki-swift-18a278',{owners:1},{owners:2,ownership:'2nd Owner'}],
 // Elantra GJ-27-CF-2613 caption insurance EXPIRED (website typo 'Expiy').
 ['2018-hyundai-elantra-7968b3',{insurance:'Expiy'},{insurance:'Expired'}],
 // Compass GJ-16-CB-7857 caption colour SILVER (website typo 'Sliver').
 ['2017-jeep-compass-e9a23e',{color:'Sliver'},{color:'Silver'}],
 // Bhaudip confirmations 2026-12-26.
 ['2017-mahindra-scorpio-e46666',{registration:'GJ-01-HV-0440',price:1075000},{price:975000}],
 ['2020-tata-altroz-b55349',{registration:'GJ-05-RM-2020'},{registration:'GJ-27-DB-9952'}],
 ['2021-kia-seltos-b5400c',{registration:'GJ-05-RT-3007'},{registration:'GJ-12-FA-3617'}],
 ['2018-hyundai-elantra-7968b3',{registration:'GJ-27-CF-2613',kms:66000},{kms:71000}],
 // Bhaudip 2026-12-27: Instagram registrations are correct.
 ['2020-hyundai-aura-b53fc4',{registration:'GJ-05-RS-9992'},{registration:'GJ-01-WA-7079'}],
 ['2021-tata-harrier-b53edc',{registration:'GJ-05-RR-1111'},{registration:'GJ-01-WD-3312'}],
 ['2014-honda-city-b5316f',{registration:'GJ-06-JF-1115'},{registration:'GJ-01-RG-0225'}],
 // Instagram caption sync 2026-12-29: Audi A4 SLINE GJ-12-CP-9000 caption Year 2015(07M), mfg year was blank.
 ['2015-audi-a4-291903',{registration:'GJ-12-CP-9000',registerYear:2015,manufacturingYear:null},{manufacturingYear:2015,year:2015}],
 // Instagram caption sync 2027-01-02: captions edited to SOLD (exact registrations
 // GJ-11-AS-1868 / GJ-06-LK-9315); Instagram is correct, mark sold on website.
 // OLX removal stays pending for the OLX automation; Instagram already shows SOLD.
 ['2014-maruti-suzuki-alto-800-e22792',{registration:'GJ-11-AS-1868',status:'available'},{status:'sold',soldAt:'2027-01-02T12:00:00+05:30',isFeatured:false,removalTasks:{olx:'pending',instagram:'done',note:'Instagram caption marked SOLD 2027-01-02; remove Alto GJ-11-AS-1868 from OLX.'}}],
 ['2018-honda-wr-v-d8ea72',{registration:'GJ-06-LK-9315',status:'available'},{status:'sold',soldAt:'2027-01-02T12:00:00+05:30',isFeatured:false,removalTasks:{olx:'pending',instagram:'done',note:'Instagram caption marked SOLD 2027-01-02; remove WR-V GJ-06-LK-9315 from OLX.'}}],
];
const DESC_FIXES=[
 ["2017-hyundai-creta-1fcab6","Reg.No.*- GJ-27\\n","\ud83d\udd25 *_2017 HYUNDAI CRETA_* \ud83d\udd25\n \n\ud83c\udfb0 *95,000 KM RUNNING* \ud83c\udfb0\n\n\ud83d\udcb3 *Reg.No.* - GJ-27-BL-3209\n\ud83c\udfed *Make         -* HYUNDAI\n\ud83d\ude98 *Model        -* CRETA\n\ud83d\uddd3 *Year            -* 2017(06M)\n\ud83d\ude98 *Version      -* 1.6 E+\n\ud83d\udd79 *Transmission -* MANUAL\n\u26fd *Fuel            -* PETROL\n\ud83c\udfa8 *Colour       -* WHITE\n\ud83d\udc64 *Owner       -* 1\n\ud83d\udcc3 *Insurance -* TP(15-07-27)\n\ud83c\udfb0 *Km             -* 95,000*\n\ud83d\udcb5 *PRICE        -* 5,90,000/-\n\n\ud83d\udede *ALL TYRES GOOD* \ud83d\udede\n\ud83e\udd1d *Call For Your Best Offer* \ud83e\udd1d"],
 ["2018-honda-wr-v-d8ea72","2018 Honda WR-V","2019 Honda WR-V VX (manufactured 2018)\n\n89,000 km running\n\nReg. No. - GJ-06-LK-9315\nMake - Honda\nModel - WR-V\nYear - 2019 (manufactured 2018, 04M)\nVersion - 1.5 VX\nTransmission - Manual\nFuel - Diesel\nColour - White\nOwner - 1\nInsurance - Expired\nKm - 89,000\nPrice - 5,50,000/-\n\nAll tyres good\n\nCall for your best offer"],
 ["2017-mercedes-benz-c250d-d8e943","Avantguard","2018 Mercedes-Benz C250D (manufactured 2017), Avantgarde variant, in Blue.\nRegistration: GJ-18-BJ-4777. Diesel, automatic transmission, 1st owner, 1,39,000 km (genuine). Insurance expired.\nAll tyres in good condition, 2 keys available, service record available.\nPrice: \u20b916,90,000. Call for your best offer."],
 ["2022-mahindra-scorpio-n-d8e2f3","2 keys available, service record","2023 Mahindra Scorpio-N (manufactured 2022), Z8L 7-seater variant, in Green.\nRegistration: GJ-18-BR-7822. Diesel, automatic transmission, 1st owner, 96,000 km (genuine). Insurance expired.\nAll tyres in good condition.\nPrice: \u20b915,90,000. Call for your best offer."],
 ["2020-tata-altroz-b55349","Golden Brown","2020 Tata Altroz XZ(O) (manufactured 2020), in White.\nRegistration: GJ-27-DB-9952. Petrol, manual transmission, 2nd owner, 66,000 km. Full insurance valid until 01/06/2027.\nAll tyres in good condition, service record available.\nPrice: \u20b94,75,000. Call for your best offer."],
 ["2021-kia-seltos-b5400c","GTX Plus","2021 Kia Seltos 1.5 HTK (June 2021), in White.\nRegistration: GJ-12-FA-3617. Diesel, manual transmission, 1st owner, 64,000 km. Zero-depreciation insurance valid until 12/07/2027.\nAll tyres in good condition, 2 keys available.\nPrice: \u20b98,90,000. Call for your best offer."],
 ["2020-hyundai-aura-b53fc4","Aura SX","2021 Hyundai Aura 1.2 S CNG (manufactured 2020), in White.\nRegistration: GJ-05-RS-9992. Petrol + CNG, manual transmission, 1st owner, 97,000 km. Zero-depreciation insurance valid until 22/03/2027.\nAll tyres in good condition, 2 keys available.\nPrice: \u20b95,90,000. Call for your best offer."],
 ["2021-tata-harrier-b53edc","21/05/2027","2021 Tata Harrier XZA Plus (manufactured 2021), in White.\nRegistration: GJ-05-RR-1111. Diesel, automatic transmission, 1st owner, 80,000 km. Zero-depreciation insurance valid until 14/09/2027.\nAll tyres in good condition, 2 keys available, service record available.\nPrice: \u20b911,75,000. Call for your best offer."],
 ["2014-honda-city-b5316f","Urban Titanium","2014 Honda City VX MT (2014), in Brown.\nRegistration: GJ-06-JF-1115. Diesel, manual transmission, 1st owner, 66,000 km. Full insurance valid until 22/06/2027.\nAll tyres in good condition, service record available.\nPrice: \u20b94,75,000. Call for your best offer."],
 ["2018-ford-ecosport-73b33f","1.5 Ambient \\(","2018 Ford EcoSport 1.5 Ambiente (March 2018), in White.\nRegistration: GJ-06-RH-1531. Diesel, manual transmission, 1st owner, 69,000 km. Insurance expired.\nAll tyres in good condition.\nPrice: \u20b94,90,000. Call for your best offer."],
 ["2019-hyundai-verna-372cc2","Verna 1.6 SX","2019 Hyundai Verna 1.4 EX (October 2019), in Black.\nRegistration: GJ-07-DC-3898. Diesel, manual transmission, 1st owner, 71,000 km. Full insurance valid until 29/11/2026.\nAll tyres in good condition.\nPrice: \u20b96,90,000. Call for your best offer."],
 // Registration correction (2026-12-26, Instagram DeE3GVBDbbO): GJ-05-RJ-7777 was wrong.
 ["2019-hyundai-verna-372cc2","GJ-05-RJ-7777","2019 Hyundai Verna 1.4 EX (October 2019), in Black.\nRegistration: GJ-07-DC-3898. Diesel, manual transmission, 1st owner, 71,000 km. Full insurance valid until 29/11/2026.\nAll tyres in good condition.\nPrice: \u20b96,90,000. Call for your best offer."],
 // Instagram caption sync 2026-12-26 (exact registration matches).
 ["2021-kia-sonet-d8e9f5","Year - 2021 \\(07M\\)","2021 Kia Sonet GTX+\n\n98,000 km genuine\n\nReg. No. - GJ-01-WB-5778\nMake - Kia\nModel - Sonet\nYear - 2021 (03M)\nVersion - 1.5 GTX+\nTransmission - Automatic\nFuel - Diesel\nColour - Silver\nOwner - 1st\nInsurance - TP (28-02-27)\nKm - 98,000 genuine\nPrice - 8,50,000/-\n\nAll tyres good\n2 keys available\nTop model, sunroof\n\nCall for your best offer"],
 ["2022-mahindra-scorpio-n-d8e2f3","All tyres in good condition\\.\\nPrice: \u20b915,90,000","2023 Mahindra Scorpio-N (manufactured 2022), Z8L 7-seater variant, in Green.\nRegistration: GJ-18-BR-7822. Diesel, automatic transmission, 1st owner, 96,000 km (genuine). Insurance expired.\nAll tyres new.\nPrice: \u20b915,90,000. Call for your best offer."],
 ["2019-kia-seltos-d8e2a3","All tyres in good condition, 2 keys available, service record","2019 Kia Seltos GTK MT (manufactured 2019), in Silver.\nRegistration: GJ-15-CK-0361. Petrol, manual transmission, 2nd owner, 96,000 km (genuine). Third-party insurance valid until 11/04/2027.\nAll tyres in good condition.\nPrice: \u20b97,25,000. Call for your best offer."],
 ["2012-maruti-suzuki-swift-18a278","1st owner, 71,000 km","2012 Maruti Suzuki Swift VDI (May 2012), in White.\nRegistration: GJ-05-JA-1918. Diesel, manual transmission, 2nd owner, 71,000 km. Third-party insurance valid until 28/02/2027.\nAll tyres in good condition, alloys, spoiler and stereo fitted.\nPrice: \u20b93,50,000. Call for your best offer."],
 ["2016-mercedes-benz-glc-220d-653147","All tyres new\\.\\nPrice: \u20b919,75,000","2017 Mercedes-Benz GLC 220D 4MATIC (manufactured 2016), in Blue.\nRegistration: GJ-12-DA-8008. Diesel, automatic transmission, 1st owner, 1,36,000 km (genuine). Full insurance valid until 13/12/2026.\nAll tyres new, company service record available.\nPrice: \u20b919,75,000. Call for your best offer."],
 ["2020-skoda-octavia-ad62db","Insurance - TP \\(12-02-27\\)","2020 Skoda Octavia L&K\n\n1,32,000 km genuine\n\nReg. No. - GJ-01-KY-6261\nMake - Skoda\nModel - Octavia\nYear - (19)2020\nVersion - 2.0 L&K\nTransmission - Automatic\nFuel - Diesel\nColour - White\nOwner - 1\nInsurance - Full (12-02-27)\nKm - 1,32,000 genuine\nPrice - 14,90,000/-\n\nAll tyres new\n2 keys available\n\nCall for your best offer"],
 // Bhaudip confirmations 2026-12-26: Scorpio price, Altroz/Seltos registrations, Elantra km.
 ["2017-mahindra-scorpio-e46666","Price - 10,75,000","2017 Mahindra Scorpio S10\n\n73,000 km running\n\nReg. No. - GJ-01-HV-0440\nMake - Mahindra\nModel - Scorpio\nYear - 2017 (11M)\nVersion - S10\nTransmission - Manual\nFuel - Diesel\nColour - White\nOwner - 1\nInsurance - Expired\nKm - 73,000 running\nPrice - 9,75,000/-\n\nAll tyres good\n\nCall for your best offer"],
 ["2020-tata-altroz-b55349","GJ-05-RM-2020","2020 Tata Altroz XZ(O) (manufactured 2020), in White.\nRegistration: GJ-27-DB-9952. Petrol, manual transmission, 2nd owner, 66,000 km. Full insurance valid until 01/06/2027.\nAll tyres in good condition, service record available.\nPrice: ₹4,75,000. Call for your best offer."],
 ["2021-kia-seltos-b5400c","GJ-05-RT-3007","2021 Kia Seltos 1.5 HTK (June 2021), in White.\nRegistration: GJ-12-FA-3617. Diesel, manual transmission, 1st owner, 64,000 km. Zero-depreciation insurance valid until 12/07/2027.\nAll tyres in good condition, 2 keys available.\nPrice: ₹8,90,000. Call for your best offer."],
 ["2018-hyundai-elantra-7968b3","66,000 km","2018 Hyundai Elantra 1.6 SX(O) (April 2018), in White.\nRegistration: GJ-27-CF-2613. Diesel, automatic transmission, 1st owner, 71,000 km. Insurance expired.\nAll tyres in good condition.\nPrice: ₹8,50,000. Call for your best offer."],
 // Instagram caption sync 2026-12-27 (exact registration matches GJ-27-DB-9952 / GJ-12-FA-3617):
 // Altroz caption has 2 keys, no service record; Seltos HTK caption is 2021(08M), no keys.
 ["2020-tata-altroz-b55349","service record available","2020 Tata Altroz XZ(O) (manufactured 2020), in White.\nRegistration: GJ-27-DB-9952. Petrol, manual transmission, 2nd owner, 66,000 km. Full insurance valid until 01/06/2027.\nAll tyres in good condition, 2 keys available.\nPrice: ₹4,75,000. Call for your best offer."],
 ["2021-kia-seltos-b5400c","June 2021","2021 Kia Seltos 1.5 HTK (August 2021), in White.\nRegistration: GJ-12-FA-3617. Diesel, manual transmission, 1st owner, 64,000 km. Zero-depreciation insurance valid until 12/07/2027.\nAll tyres in good condition.\nPrice: ₹8,90,000. Call for your best offer."],
 // Bhaudip 2026-12-27: Instagram registrations are correct.
 ["2020-hyundai-aura-b53fc4","GJ-05-RS-9992","2021 Hyundai Aura 1.2 S CNG (manufactured 2020), in White.\nRegistration: GJ-01-WA-7079. Petrol + CNG, manual transmission, 1st owner, 97,000 km. Zero-depreciation insurance valid until 22/03/2027.\nAll tyres in good condition, 2 keys available.\nPrice: ₹5,90,000. Call for your best offer."],
 ["2021-tata-harrier-b53edc","GJ-05-RR-1111","2021 Tata Harrier XZA Plus (manufactured 2021), in White.\nRegistration: GJ-01-WD-3312. Diesel, automatic transmission, 1st owner, 80,000 km. Zero-depreciation insurance valid until 14/09/2027.\nAll tyres in good condition, 2 keys available, service record available.\nPrice: ₹11,75,000. Call for your best offer."],
 ["2014-honda-city-b5316f","GJ-06-JF-1115","2014 Honda City VX MT (2014), in Brown.\nRegistration: GJ-01-RG-0225. Diesel, manual transmission, 1st owner, 66,000 km. Full insurance valid until 22/06/2027.\nAll tyres in good condition, service record available.\nPrice: ₹4,75,000. Call for your best offer."],
 // Instagram caption sync 2026-12-28 (exact registration matches GJ-01-WA-7079 / GJ-01-WD-3312 / GJ-01-RG-0225):
 // Aura caption says 97,000 km genuine; Harrier caption has no keys/service record; City caption has no service record.
 ["2020-hyundai-aura-b53fc4","97,000 km\\. Zero","2021 Hyundai Aura 1.2 S CNG (manufactured 2020), in White.\nRegistration: GJ-01-WA-7079. Petrol + CNG, manual transmission, 1st owner, 97,000 km (genuine). Zero-depreciation insurance valid until 22/03/2027.\nAll tyres in good condition, 2 keys available.\nPrice: ₹5,90,000. Call for your best offer."],
 ["2021-tata-harrier-b53edc","2 keys available, service record","2021 Tata Harrier XZA Plus (manufactured 2021), in White.\nRegistration: GJ-01-WD-3312. Diesel, automatic transmission, 1st owner, 80,000 km. Zero-depreciation insurance valid until 14/09/2027.\nAll tyres in good condition.\nPrice: ₹11,75,000. Call for your best offer."],
 ["2014-honda-city-b5316f","service record available","2014 Honda City VX MT (2014), in Brown.\nRegistration: GJ-01-RG-0225. Diesel, manual transmission, 1st owner, 66,000 km. Full insurance valid until 22/06/2027.\nAll tyres in good condition.\nPrice: ₹4,75,000. Call for your best offer."],
 // Instagram caption sync 2026-12-29: Audi A4 SLINE GJ-12-CP-9000 caption says ALL TYRES GOOD.
 ["2015-audi-a4-291903","Price: ₹8,90,000\\n✅ Non-major","🚗 Audi A4 SLINE\n📅 Year: 2015\n🔢 Registration: GJ-12-CP-9000\n🛣️ KM: 74,000 km\n⛽ Fuel: Diesel\n⚙️ Transmission: Automatic\n🎨 Colour: Blue\n👤 Owner: 1st Owner\n🛡️ Insurance: EXPIRED\n💰 Price: ₹8,90,000\n🛞 All tyres good.\n✅ Non-major accidental guarantee."],
 // Instagram caption sync 2027-01-02: white Fortuner caption (partial reg GJ-8034,
 // website GJ-18-8034 kept) adds Toyota company warranty + non-major guarantee lines.
 ["2024-toyota-fortuner-30c9ca","Tyre: Good\\nKeys: 2 Available$","2024 TOYOTA FORTUNER 4x2 AUTO\nReg.No. GJ-18-8034\nYear :- 2024(05M)\nOwner :- 1st\nInsurance:- TP(07-05-27)\nFuel:- DIESEL\nColour:-WHITE\nKM:- 66,000 GENUINE\nPRICE:- 36,90,000/-\nTyre: Good\nKeys: 2 Available\nToyota company warranty running: 3 years / 1,00,000 km\nNon-major accidental guarantee."]
];
let done=false;
export async function runListingCleanup(){
 if(done) return; done=true;
 try{
  for(const [slug,set] of FIXES) await Car.updateOne({slug},{$set:set});
  for(const [slug,old,set] of FIELD_FIXES) await Car.updateOne({slug,...old},{$set:set});
  await Car.updateOne({slug:'2019-hyundai-verna-372cc2',registration:'GJ-05-RJ-7777'},{$set:{registration:'GJ-07-DC-3898'}});
  for(const [slug,old,description] of DESC_FIXES) await Car.updateOne({slug,description:{$regex:old}},{$set:{description}});
  // White Fortuner features to match its Instagram caption (guarded: only while
  // the original 2 features are present, so later admin edits win).
  await Car.updateOne({slug:'2024-toyota-fortuner-30c9ca',registration:'GJ-18-8034',features:{$size:2}},
   {$set:{features:[{key:'Tyres',value:'Good'},{key:'Keys',value:'2 Available'},
    {key:'Toyota Company Warranty',value:'Running — 3 years / 1,00,000 km'},
    {key:'Accidental Guarantee',value:'Non-major accidental guarantee'}]}});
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
