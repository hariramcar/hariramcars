import crypto from 'crypto';
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buf){let bits=0,val=0,out='';for(const b of buf){val=(val<<8)|b;bits+=8;while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5;}}if(bits>0)out+=B32[(val<<(5-bits))&31];return out;}
function base32Decode(s){let bits=0,val=0;const out=[];for(const c of s.toUpperCase().replace(/[^A-Z2-7]/g,'')){val=(val<<5)|B32.indexOf(c);bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8;}}return Buffer.from(out);}
export function generateTotpSecret(){return base32Encode(crypto.randomBytes(20));}
function codeAt(secret,counter){const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(counter));const h=crypto.createHmac('sha1',base32Decode(secret)).update(msg).digest();const o=h[h.length-1]&15;const n=((h[o]&127)<<24)|((h[o+1]&255)<<16)|((h[o+2]&255)<<8)|(h[o+3]&255);return String(n%1000000).padStart(6,'0');}
export function verifyTotp(secret,code){if(!secret||!/^\d{6}$/.test(String(code||'')))return false;const c=Math.floor(Date.now()/30000);return [-1,0,1].some(d=>crypto.timingSafeEqual(Buffer.from(codeAt(secret,c+d)),Buffer.from(String(code))));}
export function generateRecoveryCodes(n=8){return Array.from({length:n},()=>crypto.randomBytes(5).toString('hex').toUpperCase().replace(/(.{5})/,'$1-'));}
export const hashRecovery=(c)=>crypto.createHash('sha256').update(String(c).toUpperCase().replace(/[^A-Z0-9]/g,'')).digest('hex');
