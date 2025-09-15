 const express= require("express");
 const router= express.Router({mergeParams:true});

const wrapAsync= require("../utils/wrapAsync.js");

const {reviewSchema}= require("../schema.js");
const Review=require("../models/review.js");
const Listing=require("../models/listing.js");
const {validateReview}=require("../middleware.js");
const {isLoggedIn}= require("../middleware.js");
const {isReviewAuthor}= require("../middleware.js");

const reviewController= require("../controllers/review_ctrl.js");


 //Reviews
//POSt review route
router.post("/",isLoggedIn, validateReview, wrapAsync(reviewController.createReview));

//DElete review route
router.delete("/:reviewId",isLoggedIn, isReviewAuthor, wrapAsync( reviewController.destroyReview));


module.exports=router;