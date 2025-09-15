const mongoose = require("mongoose");
const Schema= mongoose.Schema;
const passportLocalMongoose= require("passport-local-mongoose");


const userSchema=new Schema({
       email:{
              type: String,
              required: true
       },
       name: {
              type: String,
              required: true
       },
       wishlist: [
              { type: Schema.Types.ObjectId, ref: 'listing' }
       ],
       cart: [{
              hotelId: { type: Schema.Types.ObjectId, ref: 'listing' },
              title: String,
              image: String,
              price: Number,
              startDate: String,
              endDate: String,
              rooms: Number,
              guests: Number,
       }],
       role: {
              type: String,
              enum: ['user', 'admin'],
              default: 'user'
       },
       notifications: [{
                     message: String,
                     status: {
                            type: String,
                            enum: ['approved', 'rejected']
                     },
                     listingId: {
                            type: Schema.Types.ObjectId,
                            ref: "listing"
                     },
                     createdAt: {
                            type: Date,
                            default: Date.now
                     },
                     read: {
                            type: Boolean,
                            default: false
                     }
       }],
       timezone: {
              type: String,
              default: "Asia/Kolkata" 
       }



});

userSchema.plugin(passportLocalMongoose);

module.exports= mongoose.model("User", userSchema);