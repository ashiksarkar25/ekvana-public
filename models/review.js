const { ref } = require("joi");
const mongoose = require("mongoose");
const Schema= mongoose.Schema;

const reviewSchema=new Schema({
       Comment:{
              type: String
       },
       Rating: {
              type:Number,
              min:1,
              max:5
       },
       Created_at:{
              type: Date,
              default: Date.now()
       },
       Author:{
              type: Schema.Types.ObjectId,
              ref: "User"
       },
       Hotel: { 
              type: Schema.Types.ObjectId, 
              ref: "listing" 
       },   // NEW
       Booking: { 
              type: Schema.Types.ObjectId, 
              ref: "Booking" 
       }
});

module.exports= mongoose.model("Review", reviewSchema );