import ActivityLog from '../models/ActivityLog.js';
export async function logActivity(req,action,entity,entityId,details={}){
 try{await ActivityLog.create({adminEmail:req?.user?.email,adminName:req?.user?.name,action,entity,entityId:String(entityId||''),details});}catch(e){console.error('activity log',e.message);}
}
