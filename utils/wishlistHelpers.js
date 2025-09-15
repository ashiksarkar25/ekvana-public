
const User = require("../models/user");
const Listing = require("../models/listing");


// ✅ Helper: fetch wishlist in correct order

async function getSortedWishlist(userId) {
  const user = await User.findById(userId);
  const hotels = await Listing.find({ _id: { $in: user.wishlist } });

  // Maintain the order stored in user.wishlist
  const order = user.wishlist.map(id => id.toString());
  return hotels
    .sort((a, b) => order.indexOf(a._id.toString()) - order.indexOf(b._id.toString()))
    .map(h => ({
      listingId: h._id,
      title: h.Title || "No Title",
      image: h.Image?.url || "https://via.placeholder.com/150",
      price: h.Price || 0,
      location: h.Location || "Unknown"
    }));
}


module.exports =  {getSortedWishlist} ;