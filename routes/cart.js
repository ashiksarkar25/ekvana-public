const express = require("express");
const router = express.Router();
const Listing = require("../models/listing");
const User = require("../models/user");
const wrapAsync= require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const razorpay = require("../utils/razorpay");
const cartController = require("../controllers/cart_ctrl");
require("dotenv").config();




// Show the cart page
router.get("/cart", cartController.showCart);


// Add a hotel to the cart
router.post("/cart/add/:id", isLoggedIn,  wrapAsync(cartController.addToCart));


// Remove cart by index
router.post("/cart/remove/:index", isLoggedIn,  wrapAsync(cartController.removeFromCart));


// Update cart item by index
router.post("/cart/update/:index", isLoggedIn,  wrapAsync(cartController.updateCartItem));


module.exports = router;