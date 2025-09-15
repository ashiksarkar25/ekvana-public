const {listingSchema}= require("./schema.js");
const {reviewSchema}= require("./schema.js");
const ExpressError= require("./utils/ExpressError.js");
let Listing= require("./models/listing");
let Review = require("./models/review");
const User = require("./models/user"); 
const passport = require("passport");


module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    if (req.method === "GET") {
      req.session.redirectUrl = req.originalUrl;
    }

    // Detect AJAX request
    const isAjax = req.xhr || (req.headers.accept && req.headers.accept.includes("json"));

    if (isAjax) {
      return res.status(401).json({ loggedIn: false, message: "Please log in first" });
    }

    req.flash("error", "You must log in before starting");
    return res.redirect("/login");
  }
  next();
};



module.exports.saveRedirectUrl=(req,res,next)=>{
       if(req.session.redirectUrl){
              res.locals.redirectUrl=req.session.redirectUrl;
       }
       next();
};

module.exports.isOwner= async(req,res, next)=>{
       let {id}= req.params;
       let listing= await Listing.findById(id);
       if(!listing.Owner.equals(res.locals.currentUser._id)){
              req.flash("error","You don't have the permission");
              return res.redirect(`/listings/${id}`);
       }
       next();
}

module.exports.validateReview= (req,res, next)=>{
       let {error} =reviewSchema.validate(req.body);
       
       if(error){
              throw new ExpressError(404, error);
       }else{
              next();
       }
};

module.exports.isReviewAuthor= async(req,res,next)=>{
       let {id, reviewId}= req.params;
       let review= await Review.findById(reviewId);
       if(!review.Author.equals(res.locals.currentUser._id)){
              req.flash("error", "You are unable to do");
              return res.redirect(`/listings/${id}`);
       }
       next();
};

module.exports.validateListing= (req,res, next)=>{
       let {error} =listingSchema.validate(req.body);
       
       if(error){
              throw new ExpressError(404, error);
       }else{
              next()
       }
};

module.exports.sessionSync = async (req, res, next) => {
  if (req.isAuthenticated()) {
    try {
      const user = await User.findById(req.user._id);
      req.session.cart = [];

      for (let item of user.cart) {
        const hotel = await Listing.findById(item.hotelId);

        if (!hotel) {
       //    console.log("Hotel not found for ID:", item.hotelId);
          continue; // skip this one
        }

        req.session.cart.push({
          hotelId: hotel._id,
          title: hotel.Title || "No Title",
          image: hotel.Image?.url || "https://via.placeholder.com/150",
          price: hotel.Price || 0,
          startDate: item.startDate,
          endDate: item.endDate,
          rooms: item.rooms,
          guests: item.guests
        });
      }

      
       req.session.wishlist = [];                             // reset

       for (let id of user.wishlist) {
       const hotel = await Listing.findById(id);

       if (!hotel) {
       //  console.log("Hotel not found for ID:", id);
       continue;
       }

        req.session.wishlist.push({
       listingId: hotel._id,
       title:     hotel.Title      || "No title",
       image:     hotel.Image?.url || "https://via.placeholder.com/150",
       price:     hotel.Price      || 0,
       location:  hotel.Location   || "Unknown"
       });
       }

       // console.log("Synced wishlist:", req.session.wishlist);


//       console.log("Synced cart:", req.session.cart);
    } catch (err) {
      console.error("Error syncing cart:", err);
      req.session.cart = [];
    }
  }

  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentUser = req.user;
  res.locals.wishlist = req.session.wishlist || [];
  res.locals.cart = req.session.cart || [];
  next();
};


module.exports.handleLogin = (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      // If AJAX login attempt fails
      if (req.headers.accept.includes("application/json")) {
        return res.status(401).json({ success: false, message: info?.message || "Invalid credentials" });
      }
      req.flash("error", info?.message || "Invalid username or password");
      return res.redirect("/login");
    }

    req.logIn(user, err => {
      if (err) return next(err);

      // Save redirect URL automatically using Referer
      if (!req.session.redirectUrl) {
        const referer = req.get("Referer");
        if (referer && !referer.includes("/login") && !referer.includes("/signup")) {
          req.session.redirectUrl = referer;
        }
      }

      // If AJAX login request → return JSON
      if (req.headers.accept.includes("application/json")) {
        return res.status(200).json({ success: true });
      }

      next(); // Continue to userController.login
    });
  })(req, res, next);
};



module.exports.isAdmin = (req, res, next) => {
  if (!req.isAuthenticated() || req.user.role !== 'admin') {
    req.flash("error", "You do not have permission to do that.");
    return res.redirect("/listings");
  }
  next();
};
