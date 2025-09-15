const express = require("express");
const router = express.Router();
const passport = require("passport");
const Listing=require("../models/listing.js");
const User = require("../models/user");
const {isLoggedIn, isOwner, validateListing, isAdmin}= require("../middleware.js");
const adminController = require("../controllers/admin_ctrl");
const wrapAsync= require("../utils/wrapAsync.js");




// Show admin login page
router.get("/login", adminController.showLogin);


// Admin login POST logic
router.post(
  "/login",
  passport.authenticate("local", {
    failureRedirect: "/admin/login",
    failureFlash: true,
    keepSessionInfo: true
  }),
  adminController.login
);


// Admin route to view all pending listings
router.get("/listings/pending", isLoggedIn, isAdmin, wrapAsync(adminController.pendingListings));


// Approve a listing (admin only)
router.post("/listings/:id/approve", isLoggedIn, isAdmin, wrapAsync(adminController.approveListing));


// Reject a listing (admin only - deletes for now)
router.post("/listings/:id/reject", isLoggedIn, isAdmin, wrapAsync(adminController.rejectListing));



module.exports = router;