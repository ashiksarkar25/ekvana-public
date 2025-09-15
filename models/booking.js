const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema({
  hotel: {
    type: Schema.Types.ObjectId,
    ref: "listing",
    required: true
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  checkIn: {
    type: Date,
    required: true
  },
  checkOut: {
    type: Date,
    required: true
  },
  rooms: {
    type: Number,
    default: 1
  },
  guests: {
    type: Number,
    default: 1
  },
  amountPaid: {
    type: Number,
    required: true
  },
  razorpayOrderId: {
    type: String
  },
  razorpayPaymentId: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ["Confirmed", "Cancelled"],
    default: "Confirmed"
  }

});

const Booking = mongoose.model("Booking", bookingSchema);
module.exports = Booking;
