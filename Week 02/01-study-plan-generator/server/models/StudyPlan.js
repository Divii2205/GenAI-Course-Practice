import mongoose from "mongoose";
const taskSchema = new mongoose.Schema({
  title:{type:String,required:true,trim:true,maxlength:500},
  completed:{type:Boolean,default:false}
});
const schema = new mongoose.Schema({
  goalId:{type:mongoose.Schema.Types.ObjectId,ref:"StudyGoal",required:true},
  title:{type:String,required:true,trim:true,maxlength:120},
  generatedPlan:{type:String,default:"",maxlength:50000},
  source:{type:String,enum:["manual","ai"],default:"manual"},
  // Bonus: the preview a saved AI plan came from. Unique, so one preview is saved at most once.
  previewId:{type:String,unique:true,sparse:true},
  tasks:[taskSchema]
},{timestamps:true});
export default mongoose.model("StudyPlan",schema);
