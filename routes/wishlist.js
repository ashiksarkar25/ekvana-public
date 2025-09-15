const express = require("express");
const router = express.Router();
const User = require("../models/user");
const Listing = require("../models/listing");
const { isLoggedIn } = require("../middleware.js");
const { getSortedWishlist } = require("../utils/wishlistHelpers");
const wrapAsync= require("../utils/wrapAsync.js");
const wishlistController = require("../controllers/wishlist_ctrl");



// Show wishlist (always sorted)
router.get("/wishlist", isLoggedIn, wrapAsync(wishlistController.showWishlist));


// Add to wishlist (button click)
router.post("/wishlist/add", isLoggedIn, wrapAsync(wishlistController.addWishlist));


// Toggle wishlist (AJAX heart button)
router.post("/wishlist/toggle", isLoggedIn, wrapAsync(wishlistController.toggleWishlist));


// Remove from wishlist
router.post("/wishlist/remove/:hotelId", isLoggedIn, wrapAsync(wishlistController.removeWishlist));


module.exports = router;
