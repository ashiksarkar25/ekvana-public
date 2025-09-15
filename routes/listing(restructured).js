const express= require("express");
const router= express.Router();

const wrapAsync= require("../utils/wrapAsync.js");

const Listing=require("../models/listing.js");
const User = require("../models/user.js");

const {isLoggedIn, isOwner, validateListing, isAdmin}= require("../middleware.js");

const listingController= require("../controllers/listing_ctrl.js");

const multer  = require('multer');
const {storage}= require("../cloudConfig.js");
const upload = multer({storage}); // the upload will be stored in storage(cloud storage)


//-----("/listings" is common in every route)-------



//SEARCH ROUTE
router.get("/search", wrapAsync(listingController.search));


//FILTER SEARCH INDEX + CATEGORY (AJAX) 
router.get("/filter", wrapAsync(listingController.searchFilter));


//DESTINATION ROUTE
router.get("/destinations/:location", wrapAsync(listingController.destination));


//DESTINATION FILTER ROUTE
router.get("/destinations/:location/filter", wrapAsync(listingController.destinationFilter));


//INDEX ROUTE
router.get("/", wrapAsync(listingController.index));  //index is defined in "controllers/listing_ctrl.js"

// //NEW ROUTE
router.get("/new", isLoggedIn, listingController.renderNewForm);


//CREATE ROUTE
router.post("/", isLoggedIn, upload.array('listing[Images]'),validateListing, wrapAsync(listingController.createListing));


//EDIT ROUTE
router.get("/:id/edit",isLoggedIn,isOwner, wrapAsync(listingController.renderEditForm));

//UPDATE ROUTE
router.put("/:id",isLoggedIn,isOwner,upload.array('listing[Images]'), validateListing, wrapAsync(listingController.updateListing));

//DELETE ROUTE
router.delete("/:id",isLoggedIn,isOwner, wrapAsync(listingController.destroyListing));

//SHOW ROUTE
router.get("/:id",wrapAsync( listingController.showListing));


module.exports=router;