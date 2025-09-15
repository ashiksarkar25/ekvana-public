
const Review = require("../models/review.js");
const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");




// POST review
module.exports.createReview = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      req.flash("error", "Listing not found");
      return res.redirect("/listings");
    }

    // Check for a past confirmed booking for this user & listing
    const booking = await Booking.findOne({
      hotel: listing._id,
      user: req.user._id,
      checkOut: { $lt: new Date() },
      status: "Confirmed"
    });

    if (!booking) {
      req.flash("error", "You can only review after completing a stay.");
      return res.redirect(`/listings/${listing._id}`);
    }

    // Check if this booking already has a review
    const existingReview = await Review.findOne({ Booking: booking._id });
    if (existingReview) {
      req.flash("error", "You have already reviewed this booking.");
      return res.redirect(`/listings/${listing._id}`);
    }

    // Create review
    const newReview = new Review({
      Comment: req.body.review.Comment,
      Rating: req.body.review.Rating,
      Author: req.user._id,
      Hotel: listing._id,   // link to hotel
      Booking: booking._id  // link to booking
    });

    await newReview.save();

    // Push to listing
    listing.Reviews.push(newReview._id);
    await listing.save();

    req.flash("success", "Review submitted successfully!");
    res.redirect(`/listings/${listing._id}`);

  } catch (err) {
    console.error(err);
    req.flash("error", "Something went wrong while adding review.");
    res.redirect(`/listings/${req.params.id}`);
  }
};




// DELETE review
module.exports.destroyReview = async (req, res) => {
  const { id, reviewId } = req.params;
  await Listing.findByIdAndUpdate(id, { $pull: { Reviews: reviewId } });
  await Review.findByIdAndDelete(reviewId);

  req.flash("success", "Review deleted");
  res.redirect(`/listings/${id}`);
};
