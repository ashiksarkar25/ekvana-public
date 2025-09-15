
const Listing = require("../models/listing");
const User = require("../models/user");





// Show admin login page
module.exports.showLogin = (req, res) => {
  res.render("users/adminLogin.ejs");
};



// Handle admin login
module.exports.login = (req, res, next) => {
  try {
       // Check role AFTER successful login
    if (req.user.role !== "admin") {
      req.logout(function (err) {
        if (err) return next(err);
        req.flash("error", "Only admin users can log in here.");
        return res.redirect("/admin/login");
      });
    } else {
      req.flash("success", "Welcome, Admin!");
      res.redirect("/admin/listings/pending");
    }
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).send("Server error");
  }
};




// View pending listings + logs
module.exports.pendingListings = async (req, res) => {
  try {
    // Fetch all listings, sorted by latest created first
    const allListings = await Listing.find().sort({ createdAt: -1 }).populate("Owner");

    // Filter only pending listings for the left side
    const pendingListings = allListings.filter(l => l.Status === 'pending');

    // Create logs from approved/rejected listings
    const logs = allListings
      .filter(l => l.Status === "approved" || l.Status === "rejected")
      .map(l => ({
        title: l.Title,
        address: `${l.Location}, ${l.Country}`,
        action: l.Status,
        time: l.updatedAt
      }))
      .sort((a, b) => b.time - a.time); // Latest logs on top

    // Render the dashboard page
    res.render("listings/adminPending.ejs", {
      listings: pendingListings,
      logs
    });

  } catch (err) {
    console.error("Error fetching listings and logs:", err);
    res.status(500).send("Server error");
  }
};



// Approve a listing
module.exports.approveListing = async (req, res) => {
  try {
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { Status: "approved" },
      { new: true }
    );

    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/admin/listings/pending");
    }

    const user = await User.findById(listing.Owner);
    if (user) {
      user.notifications.unshift({
        message: `Your listing "${listing.Title}" has been approved.`,
        status: "approved",
        listingId: listing._id
      });
      await user.save();
    }

    req.flash("success", "Property approved.");
    res.redirect("/admin/listings/pending");
  } catch (err) {
    console.error("Error approving listing:", err);
    res.status(500).send("Server error");
  }
};



// Reject a listing
module.exports.rejectListing = async (req, res) => {
  try {
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { Status: "rejected" },
      { new: true }
    );

    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/admin/listings/pending");
    }

    const user = await User.findById(listing.Owner);
    if (user) {
      user.notifications.unshift({
        message: `Your listing "${listing.Title}" has been rejected.`,
        status: "rejected",
        listingId: listing._id
      });
      await user.save();
    }

    req.flash("error", "Property rejected.");
    res.redirect("/admin/listings/pending");
  } catch (err) {
    console.error("Error rejecting listing:", err);
    res.status(500).send("Server error");
  }
};
