const Booking = require('../models/booking');
const Listing = require('../models/listing');
const User = require("../models/user.js");

const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const razorpay = require('../utils/razorpay');
const wrapAsync= require("../utils/wrapAsync.js"); 
const paymentController = require("../controllers/payment_ctrl");



// Create Order for single or multiple cart items
router.post("/create-order", wrapAsync(paymentController.createOrder));


// Verify Payment
router.post("/verify", wrapAsync(paymentController.verifyPayment));


// Success page
router.get("/success", paymentController.successPage);


module.exports = router;
