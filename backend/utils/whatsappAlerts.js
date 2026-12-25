const TEAM=['919904572208','919099663133'];
// Meta rejects template parameters that are empty or contain newlines/tabs/runs of spaces.
const param=x=>String(x??'').replace(/\s+/g,' ').trim().slice(0,300)||'-';
export async function sendWhatsAppTemplate(to,template,params=[]){
 const token=process.env.WHATSAPP_ACCESS_TOKEN, phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID;
 if(!token||!phoneId||!template) return {status:'pending_config'};
 try{
  const r=await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to,type:'template',template:{name:template,language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||'en'},components:params.length?[{type:'body',parameters:params.map(x=>({type:'text',text:param(x)}))}]:[]}})});
  const d=await r.json().catch(()=>({}));
  return r.ok?{status:'sent',id:d.messages?.[0]?.id}:{status:'failed',error:d.error?.message||r.status};
 }catch(e){return {status:'failed',error:e.message};}
}
export async function alertTeamLead(kind,lead){
 const name=lead.name||lead.ownerName||'Customer';
 const detail=kind==='sell'?`${lead.year||''} ${lead.carBrand||''} ${lead.carModel||''} ${lead.inspectionType==='home'?'Home inspection':''}`.trim():String(lead.message||'').slice(0,180);
 const results=[];
 for(const to of TEAM) results.push(await sendWhatsAppTemplate(to,process.env.LEAD_ALERT_TEMPLATE||'lead_alert_team',[kind,name,lead.phone||'',detail,'https://www.hariramcars.com/admin/messages']));
 const status=results.every(x=>x.status==='sent')?'sent':results.some(x=>x.status==='pending_config')?'pending_config':'failed';
 lead.alertStatus=status; lead.alertedAt=new Date(); await lead.save().catch(()=>{});
 return status;
}
