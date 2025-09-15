const Listing=require("../models/listing.js");
const User = require("../models/user.js");
const Booking = require("../models/booking.js");
const Review = require("../models/review.js");
const geocodeLocation = require('../utils/geoCode');




//for our search route
module.exports.search = async (req, res) => {
  const { query, category } = req.query;

  const searchQuery = [];

  // Check for match in Title, Location, or Country
   if (query) {
    searchQuery.push(
      { Title: { $regex: query, $options: "i" } },
      { Location: { $regex: query, $options: "i" } },
      { Country: { $regex: query, $options: "i" } },
       { Categories: { $regex: query, $options: "i" } } //for case-insensitive search
    );
  }
 const mongoQuery = searchQuery.length > 0 ? { $or: searchQuery } : {};
// Only show approved listings
mongoQuery.Status = 'approved';
       
  // sear for category-based filter
  if (category) {
  mongoQuery.Categories = { $in: [category] };
}

   try {
    // Populate Reviews so we can calculate ratings
    const listings = await Listing.find(mongoQuery).populate("Reviews");

    // Calculate avgRating and totalRatings for each listing
    const listingsWithRatings = listings.map(listing => {
      const totalRatings = listing.Reviews.length;
      let avgRating = 0;

      if (totalRatings > 0) {
        let sum = 0;
        for (const review of listing.Reviews) {
          sum += review.Rating;
        }
        avgRating = sum / totalRatings;
      }

      return {
        ...listing.toObject(),
        totalRatings,
        avgRating
      };
    });

    // Wishlist data
    let wishlist = [];
    if (req.isAuthenticated()) {
      const user = await User.findById(req.user._id);
      wishlist = user.wishlist.map(id => id.toString());
    }

    res.render("listings/index", {
      allListings: listingsWithRatings,
      category: category || null,
      wishlist,
      searchQuery: query || "",
      searchMode: true
    });

  } catch (err) {
    console.error("Search error:", err);
    res.status(500).send("Search failed");
  }
};



//for our search + category filter route
module.exports.searchFilter = async (req, res) => {
  try {
    const { query, category, minPrice, maxPrice, propertyType, sortBy, stars, guests } = req.query;

    // Base query: only approved
    const mongoQuery = { Status: 'approved' };

    // Preserve search term if exists
    if (query) {
      mongoQuery.$or = [
        { Title: { $regex: query, $options: "i" } },
        { Location: { $regex: query, $options: "i" } },
        { Country: { $regex: query, $options: "i" } },
        { Categories: { $regex: query, $options: "i" } }
      ];
    }

    // Category filter (from tabs or query params)
    if (category) {
      mongoQuery.Categories = { $in: [category] };
    }

    // Property Type filter → merge with category if both exist
    if (propertyType) {
      if (mongoQuery.Categories) {
        mongoQuery.Categories.$in.push(propertyType);
      } else {
        mongoQuery.Categories = { $in: [propertyType] };
      }
    }

    // Guests filter
    if (guests) {
      mongoQuery.maxGuests = { $gte: parseInt(guests) };
    }

    // Price filter
    if (minPrice) mongoQuery.Price = { ...mongoQuery.Price, $gte: Number(minPrice) };
    if (maxPrice) mongoQuery.Price = { ...mongoQuery.Price, $lte: Number(maxPrice) };

    // Fetch listings
    let listings = await Listing.find(mongoQuery).populate("Reviews").lean();

    // Ratings calculation
    listings = listings.map(l => {
      const totalRatings = l.Reviews.length;
      const avgRating =
        totalRatings > 0
          ? l.Reviews.reduce((sum, r) => sum + r.Rating, 0) / totalRatings
          : 0;
      return { ...l, avgRating, totalRatings };
    });

    // Stars filter
    if (stars) {
      listings = listings.filter(l => l.avgRating >= Number(stars));
    }

    // Sorting
    if (sortBy === "priceLowHigh") listings.sort((a, b) => a.Price - b.Price);
    else if (sortBy === "priceHighLow") listings.sort((a, b) => b.Price - a.Price);

    // Wishlist
    let wishlist = [];
    if (req.isAuthenticated()) {
      const user = await User.findById(req.user._id);
      wishlist = user.wishlist.map(id => id.toString());
    }

    // AJAX response
    if (req.xhr) {
      return res.render("includes/filterIndex", { listings, wishlist });
    } else {
      res.render("listings/index", {
        allListings: listings,
        wishlist,
        searchQuery: query || "",
        category: category || "",
        searchMode: !!query
      });
    }
  } catch (err) {
    console.error("Filter error:", err);
    res.status(500).send("Server Error");
  }
};


//for our destination route
module.exports.destination = async (req, res) => {
  const { location } = req.params;

  try {
    const listings = await Listing.find({ 
      Location: { $regex: new RegExp(location, "i") },
      Status: 'approved' 
    }).populate({ path: "Reviews", select: "Rating" }).lean();

    // Add ratings & reviews to each listing
    for (const l of listings) {
      const totalRatings = l.Reviews.length;
      let avgRating = 0;

      if (totalRatings > 0) {
        let sum = 0;
        for (const review of l.Reviews) {
          sum += review.Rating;
        }
        avgRating = sum / totalRatings;
      }

      l.avgRating = avgRating;
      l.totalRatings = totalRatings;
    }

    let wishlist = [];
    if (req.isAuthenticated()) {
      const user = await User.findById(req.user._id);
      wishlist = user.wishlist.map(id => id.toString());
    }

    res.render("listings/destination", {
      listings,
      location,
      wishlist
    });

  } catch (err) {
    console.error("Error fetching destination listings:", err);
    res.status(500).send("Server error");
  }
};


//for our destination filter route
module.exports.destinationFilter = async (req, res) => {
  try {
    const location = req.params.location;
    const { minPrice, maxPrice, propertyType, sortBy, stars } = req.query;

    // Aggregation pipeline so we can calculate avg rating
    const pipeline = [
      {
        $match: {
          Location: { $regex: new RegExp(location, "i") },
          Status: 'approved'
        }
      },
      // Join with reviews
      {
        $lookup: {
          from: 'reviews',          // collection name in MongoDB
          localField: 'Reviews',    // field in Listing schema
          foreignField: '_id',      // _id in Review schema
          as: 'reviewsData'
        }
      },
      // Add avgRating and totalRatings fields
      {
        $addFields: {
          avgRating: { $avg: '$reviewsData.Rating' },
          totalRatings: { $size: '$reviewsData' }
        }
      }
    ];

    // Price filter
    if (minPrice) pipeline.push({ $match: { Price: { $gte: Number(minPrice) } } });
    if (maxPrice) pipeline.push({ $match: { Price: { $lte: Number(maxPrice) } } });

    // Property type filter
    if (propertyType) pipeline.push({ $match: { Categories: { $in: [propertyType] } } });

    // Star rating filter
    if (stars) pipeline.push({ $match: { avgRating: { $gte: Number(stars) } } });

    // Sorting
    if (sortBy === 'priceLowHigh') {
      pipeline.push({ $sort: { Price: 1 } });
    } else if (sortBy === 'priceHighLow') {
      pipeline.push({ $sort: { Price: -1 } });
    }

    const listings = await Listing.aggregate(pipeline);

    // Wishlist logic
    let wishlist = [];
    if (req.isAuthenticated()) {
      const user = await User.findById(req.user._id);
      wishlist = user.wishlist.map(id => id.toString());
    }

    // AJAX response
    if (req.xhr) {
      if (listings.length === 0) {
        return res.send(`
          <div class="alert alert-warning text-center my-4">
            No hotels found matching your filters in ${location}.
          </div>
        `);
      }
      return res.render('includes/filterHotelCard', { listings, wishlist });
    } else {
      res.render('listings/destination', { listings, wishlist, location });
    }

  } catch (err) {
    console.error("Filter error:", err);
    res.status(500).send("Server Error");
  }
};



//for our index route
module.exports.index = async (req, res) => {
  const { category, guests } = req.query;
  let allListings;

  if (category) {
    allListings = await Listing.find({ Categories: category, Status: 'approved' })
      .populate("Reviews");
  } else {
    allListings = await Listing.find({ Status: 'approved' })
      .populate("Reviews");
  }

  // Add avgRating and totalRatings for each listing
  const listingsWithRatings = allListings.map(listing => {
    const totalRatings = listing.Reviews.length;
    let avgRating = 0;

    if (totalRatings > 0) {
      let sum = 0;
      for (const review of listing.Reviews) {
        sum += review.Rating;
      }
      avgRating = sum / totalRatings;
    }

    return {
      ...listing.toObject(),
      totalRatings,
      avgRating
    };
  });

  // Fetch wishlist from database if logged in
  let wishlist = [];
  if (req.isAuthenticated()) {
    const user = await User.findById(req.user._id);
    wishlist = user.wishlist.map(id => id.toString());
  }

  res.render("listings/index.ejs", { 
    allListings: listingsWithRatings,
    category,
    wishlist,
    searchQuery: category || null,
    searchMode: !!category,
    guests: guests || null 
  });
};



//for our new route
module.exports.renderNewForm= (req,res)=>{
        res.render("listings/new.ejs");
};



//for our show route
module.exports.showListing = async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id)
    .populate({ path: "Reviews", populate: { path: "Author" } })
    .populate("Owner"); // "Reviews" defined in schema--> listing.js file

  if (!listing) {
    req.flash("error", "could not find");
    return res.redirect("/listings");
  }

  // Review stats calculation
  const totalRatings = listing.Reviews.length;
  let avgRating = 0;
  const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (totalRatings > 0) {
    let sum = 0;
    for (const review of listing.Reviews) {
      sum += review.Rating;
      if (review.Rating >= 1 && review.Rating <= 5) {
        starCounts[review.Rating] =
          (starCounts[review.Rating] || 0) + 1;
      }
    }
    avgRating = sum / totalRatings;
  }

 // Check if current user is eligible to review
  let eligibleToReview = false;
  if (req.user) {
    const booking = await Booking.findOne({
      hotel: listing._id,
      user: req.user._id,
      checkOut: { $lt: new Date() }, // only after checkout
      status: "Confirmed"
    });

    if (booking) {
      const existingReview = await Review.findOne({ Booking: booking._id });
      if (!existingReview) {
        eligibleToReview = true;
      }
    }
  }

  // Fetch wishlist from database if logged in
  let wishlist = [];
  if (req.isAuthenticated()) {
    const user = await User.findById(req.user._id);
    wishlist = user.wishlist.map(id => id.toString());
  }

  res.render("listings/show.ejs", {
    listing,
    wishlist,
    avgRating,
    totalRatings,
    totalReviews: totalRatings,
    starCounts,
    eligibleToReview   // available in EJS
  });
};



//for our create route
module.exports.createListing = async (req, res, next) => {
  const listingData = req.body.listing;

  // Normalize categories
  if (listingData.Categories && !Array.isArray(listingData.Categories)) {
    listingData.Categories = [listingData.Categories];
  }

  const newListing = new Listing(listingData);
  newListing.Owner = req.user._id;
  newListing.Status = 'pending';

  const images = req.files.map(file => ({ url: file.path, filename: file.filename }));
  newListing.Images = images;
  newListing.Image = images[0]; // First image as preview

  // Add geocoding here before saving
  const geoData = await geocodeLocation(newListing.Location);
  if (geoData) {
    newListing.Maplocation = geoData;
  }

  await newListing.save();
  req.flash("success",  "Your property has been submitted for admin approval.");
  res.redirect("/listings");
};



//for our edit route
module.exports.renderEditForm=async (req,res)=>{
        let {id}= req.params;
       const listing=await Listing.findById(id);
       res.render("listings/edit.ejs", {listing});
};



//for our update route
module.exports.updateListing = async (req, res) => {
  const { id } = req.params;
  const updatedData = req.body.listing;

  // Normalize categories in case only one is selected
  if (updatedData.Categories && !Array.isArray(updatedData.Categories)) {
    updatedData.Categories = [updatedData.Categories];
  }

  let listing = await Listing.findByIdAndUpdate(id, updatedData, { new: true });

  // Update geolocation if Location is provided
  if (updatedData.Location) {
    const geoData = await geocodeLocation(updatedData.Location);
    if (geoData) {
      listing.Maplocation = geoData;
    }
  }

  // Handle new image uploads
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map(file => ({
      url: file.path,
      filename: file.filename
    }));
    listing.Images.push(...newImages);

    // Set preview image if not set
    if (!listing.Image && newImages.length > 0) {
      listing.Image = newImages[0];
    }
  }

   listing.Status = 'pending';

  await listing.save();

  req.flash("success", "Your changes have been submitted for admin approval.");
  res.redirect(`/listings/${id}`);
};



//for our delete route
module.exports.destroyListing=async(req, res)=>{
     let {id}= req.params;
     let deletedListing= await Listing.findByIdAndDelete(id) ;
     console.log(deletedListing);
     req.flash("success", " Your property is removed");
     res.redirect("/listings");
};