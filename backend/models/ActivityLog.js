import mongoose from 'mongoose';
const s=new mongoose.Schema({adminEmail:String,adminName:String,action:{type:String,required:true,index:true},entity:String,entityId:String,details:{type:mongoose.Schema.Types.Mixed}},{timestamps:true});
s.index({createdAt:-1});
export default mongoose.models.ActivityLog||mongoose.model('ActivityLog',s);
