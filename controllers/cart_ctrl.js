
const Listing = require("../models/listing");
const User = require("../models/user");




// Show the cart route
module.exports.showCart = (req, res) => {
  const cart = req.session.cart || [];

  let totalAmount = 0;

  for (const item of cart) {
    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    const days = Math.max((end - start) / (1000 * 60 * 60 * 24), 1);
    const base = item.price * item.rooms * days;

    const gst = 0.18 * base;
    const serviceCharge = 0.1 * base;
    totalAmount += base + gst + serviceCharge;
  }

  res.render("listings/cart.ejs", {
    cart,
    razorpayKey: process.env.RAZORPAY_API_KEY,
    totalAmount,
  });
};



// cart add route
module.exports.addToCart = async (req, res) => {
  console.log("req.body:", req.body);

  try {
    const listingId = req.params.id;
    const { startDate, endDate, rooms, guests } = req.body;

    if (!startDate || !endDate || !rooms || !guests) {
      return res
        .status(400)
        .json({ success: false, message: "Missing booking details." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res
        .status(404)
        .json({ success: false, message: "Hotel not found." });
    }

    // Prevent duplicates
    const alreadyInCart = req.user.cart.some(
      (item) =>
        item.hotelId.toString() === listingId &&
        item.startDate === startDate &&
        item.endDate === endDate
    );
    if (alreadyInCart) {
      return res
        .status(409)
        .json({ success: false, message: "Already in cart." });
    }

    const cartItem = {
      hotelId: listing._id,
      title: listing.Title || "No Title",
      image:
        listing.Image?.url ||
        listing.Images?.[0]?.url ||
        listing.image ||
        "https://via.placeholder.com/150",
      price: listing.Price || 0,
      startDate,
      endDate,
      rooms: Number(rooms),
      guests: Number(guests),
    };

    req.user.cart.unshift(cartItem);
    await req.user.save();

    req.session.cart = req.user.cart.map((item) => ({
      hotelId: item.hotelId,
      title: item.title,
      image: item.image,
      price: item.price,
      startDate: item.startDate,
      endDate: item.endDate,
      rooms: item.rooms,
      guests: item.guests,
    }));

    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res
          .status(500)
          .json({ success: false, message: "Could not save session." });
      }
      return res.json({ success: true, message: "Added to cart" });
    });
  } catch (err) {
    console.error("Error adding to cart:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};



//cart remove route
module.exports.removeFromCart = async (req, res) => {
  const { index } = req.params;
  try {
    const user = await User.findById(req.user._id);
    if (index < 0 || index >= user.cart.length) {
      req.flash("error", "Invalid item.");
      return res.redirect("/cart");
    }

    user.cart.splice(index, 1);
    await user.save();

    // Sync session cart after removal
    req.session.cart = user.cart.map((item) => ({
      hotelId: item.hotelId,
      title: item.title,
      image: item.image?.url || item.image,
      price: item.price,
      startDate: item.startDate,
      endDate: item.endDate,
      rooms: item.rooms,
      guests: item.guests,
    }));

    req.flash("success", "Item removed from cart.");
    res.redirect("/cart");
  } catch (err) {
    console.error("Error removing item from cart:", err);
    req.flash("error", "Failed to remove item.");
    res.redirect("/cart");
  }
};



//cart update route
module.exports.updateCartItem = async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    const { startDate, endDate, guests, rooms } = req.body;

    if (!req.user.cart || index < 0 || index >= req.user.cart.length) {
      return req.xhr
        ? res
            .status(400)
            .json({ success: false, message: "Invalid cart item index" })
        : res.status(400).send("Invalid cart item index");
    }

    req.user.cart[index].startDate = startDate;
    req.user.cart[index].endDate = endDate;
    req.user.cart[index].guests = parseInt(guests);
    req.user.cart[index].rooms = parseInt(rooms);

    const updatedUser = await req.user.save();

    req.session.cart = updatedUser.cart.map((item) => ({
      hotelId: item.hotelId,
      title: item.title,
      image: item.image?.url || item.image,
      price: item.price,
      startDate: item.startDate,
      endDate: item.endDate,
      rooms: item.rooms,
      guests: item.guests,
    }));

    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        if (req.xhr) {
          return res
            .status(500)
            .json({ success: false, message: "Could not save session" });
        }
        req.flash("error", "Could not update cart.");
        return res.redirect("/cart");
      }

      if (req.xhr) {
        return res.json({ success: true });
      }

      res.redirect("/cart");
    });
  } catch (err) {
    console.error("Error updating cart item:", err);
    if (req.xhr) {
      return res.status(500).json({ success: false, message: "Server error" });
    }
    res.status(500).send("Something went wrong.");
  }
};
