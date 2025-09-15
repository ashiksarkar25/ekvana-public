const { ref } = require("joi");
const mongoose = require("mongoose");
const Schema= mongoose.Schema;
const Review= require("./review.js")

const listingSchema=new Schema({
       Title: {
              type: String,
              required: true
       },
       Description: String,
       Image:{
              url:String,
              filename:String
       } ,
       Images: [
              {
              url: String,
              filename: String
              }
       ],
       Price: Number,
       Location:String,
       Maplocation: {
              type: {
                     type: String,
                     enum: ['Point'],
                     default: 'Point'
              },
              coordinates: {
                     type: [Number], // [longitude, latitude]
                     default: [0, 0]
              }
       },
       Country: String,
       Categories: {
              type: [String],
              enum: ['Trending', 'Villa', 'Mountain', 'Beach', 'Arctic', 'Farm', 'Pool', 'Heritage', 'Resort', 'Club', 'Luxury'],
              required: true
       },
       Reviews:[
              {
                     type: Schema.Types.ObjectId,
                     ref: "Review" //("Review is the model, defined in 'review.js' file")
              }
       ],
       Owner:{
              type:Schema.Types.ObjectId,
              ref: "User"
       },
       Status: {
              type: String,
              enum: ['pending', 'approved', 'rejected'],
              default: 'pending'
       },
},
{
  timestamps: true // ✅ ADD THIS LINE
});

listingSchema.post("findOneAndDelete", async(listing)=>{
       if(listing){
              await Review.deleteMany({_id :{$in:listing.Reviews}});
       }       
});

const listing= mongoose.model("listing", listingSchema);

module.exports=listing;