import mongoose from 'mongoose';
const s=new mongoose.Schema({name:{type:String,trim:true},phone:{type:String,required:true,trim:true,index:true},budgetMax:Number,bodyType:String,fuelType:String,transmission:String,keyword:String,consent:{type:Boolean,required:true},active:{type:Boolean,default:true},lastNotified:[{carId:String,price:Number,at:Date}]},{timestamps:true});
export default mongoose.models.CarAlert||mongoose.model('CarAlert',s);
