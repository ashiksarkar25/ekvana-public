
const User = require("../models/user");
const Listing = require("../models/listing");
const { getSortedWishlist } = require("../utils/wishlistHelpers");




// Show wishlist (always sorted)
module.exports.showWishlist = async (req, res) => {
  const wishlist = await getSortedWishlist(req.user._id);
  res.render("listings/wishlist", { wishlist });
};



// Add to wishlist (button click)
module.exports.addWishlist = async (req, res) => {
  const { hotelId } = req.body;
  const hotel = await Listing.findById(hotelId);

  if (!hotel) {
    req.flash("error", "Hotel not found.");
    return res.redirect("/listings");
  }

  const user = await User.findById(req.user._id);
  const alreadyInWishlist = user.wishlist.some(id => id.toString() === hotelId);

  if (alreadyInWishlist) {
    req.flash("info", "Hotel already in your Wishlist.");
    return res.redirect("/wishlist");
  }

  user.wishlist.unshift(hotelId);
  await user.save();

  req.flash("success", "Hotel added to Wishlist.");
  res.redirect("/wishlist");
};



// Toggle wishlist (AJAX heart button)
module.exports.toggleWishlist = async (req, res) => {
  const { hotelId } = req.body;
  const user = await User.findById(req.user._id);
  let added = false;

  const index = user.wishlist.findIndex(id => id.toString() === hotelId);
  if (index > -1) {
    user.wishlist.splice(index, 1); // remove
  } else {
    user.wishlist.unshift(hotelId); // add to top
    added = true;
  }

  await user.save();
  const wishlist = await getSortedWishlist(req.user._id);

  return res.json({ success: true, added, wishlist });
};



// Remove from wishlist
module.exports.removeWishlist = async (req, res) => {
  const { hotelId } = req.params;
  await User.findByIdAndUpdate(req.user._id, { $pull: { wishlist: hotelId } });
  req.flash("success", "Item removed from Wishlist.");
  res.redirect("/wishlist");
};
