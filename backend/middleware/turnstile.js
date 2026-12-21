// Cloudflare Turnstile, env-gated: inactive until TURNSTILE_SECRET_KEY is set
// on the backend AND NEXT_PUBLIC_TURNSTILE_SITE_KEY on the frontend.
export async function verifyTurnstile(req,res,next){
  const secret=process.env.TURNSTILE_SECRET_KEY;
  if(!secret) return next();
  const token=req.body?.turnstileToken||req.body?.['cf-turnstile-response'];
  if(req.body) delete req.body.turnstileToken;
  if(!token) return res.status(400).json({error:'Please complete the security check.'});
  try{
    const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,response:token,remoteip:req.ip})});
    const d=await r.json();
    if(!d.success) return res.status(400).json({error:'Security check failed. Please try again.'});
    return next();
  }catch{ return res.status(400).json({error:'Security check failed. Please try again.'}); }
}
