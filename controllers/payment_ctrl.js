
const Booking = require("../models/booking");
const Listing = require("../models/listing");
const User = require("../models/user");
const crypto = require("crypto");
const razorpay = require("../utils/razorpay");





// Create Order for single or multiple cart items
module.exports.createOrder = async (req, res) => {
  try {
    let { cart } = req.body;

    if (!Array.isArray(cart)) {
      cart = [cart];
    }

    if (!cart || cart.length === 0) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    let baseAmount = 0;

    // Calculate base amount
    for (const item of cart) {
      const startDate = new Date(item.startDate);
      const endDate = new Date(item.endDate);
      const nights =
        Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) || 1;

      const itemTotal = (item.price || 0) * (item.rooms || 1) * nights;
      baseAmount += itemTotal;
    }

    const gst = baseAmount * 0.18;
    const serviceCharge = baseAmount * 0.01;
    const totalAmount = Math.round(baseAmount + gst + serviceCharge);

    if (!totalAmount || totalAmount <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid booking amount" });
    }

    const options = {
      amount: totalAmount * 100, // paise
      currency: "INR",
      receipt: `receipt_order_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    req.session.bookingDetails = { cart, amount: totalAmount };

    res.json({ success: true, order });
  } catch (err) {
    console.error("Error creating order:", err);
    res.status(500).json({ success: false, message: "Order creation failed" });
  }
};



// Verify Payment
module.exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_API_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      console.error("Signature mismatch! Payment verification failed.");
      return res.render("paymentFailed");
    }

    const bookingDetails = req.session.bookingDetails;
    if (
      !bookingDetails ||
      !Array.isArray(bookingDetails.cart) ||
      bookingDetails.cart.length === 0
    ) {
      console.error("No booking details found in session.");
      throw new Error("No booking details found.");
    }

    const cart = bookingDetails.cart;

    // Recompute base totals
    let baseTotal = 0;
    const computed = cart.map((item) => {
      const startDate = new Date(item.startDate);
      const endDate = new Date(item.endDate);
      const nights = Math.max(
        1,
        Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))
      );

      const price = Number(item.price) || 0;
      const rooms = Number(item.rooms) || 1;

      const base = price * rooms * nights;
      baseTotal += base;

      return { item, base, nights };
    });

    // Stored total from session (includes GST + service charge)
    const storedTotal = Math.round(Number(bookingDetails.amount) || 0);

    // Tax portion
    const taxTotal = Math.max(0, storedTotal - baseTotal);

    // Distribute tax proportionally
    let sumFinals = 0;
    computed.forEach((row) => {
      const proportion = baseTotal > 0 ? row.base / baseTotal : 0;
      const taxShare = Math.round(taxTotal * proportion);
      row.finalAmount = row.base + taxShare;
      sumFinals += row.finalAmount;
    });

    // Fix rounding drift
    const drift = storedTotal - sumFinals;
    if (computed.length > 0 && drift !== 0) {
      computed[computed.length - 1].finalAmount += drift;
    }

    // Save bookings
    const user = await User.findById(req.user._id);

    for (const row of computed) {
      const { item, finalAmount } = row;

      const newBooking = new Booking({
        user: req.user._id,
        hotel: item.hotelId,
        title: item.title,
        image: item.image,
        price: item.price,
        location: item.location,
        checkIn: item.startDate,
        checkOut: item.endDate,
        rooms: item.rooms,
        guests: item.guests,
        amountPaid: finalAmount,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
      });

      await newBooking.save();
    }

    // Clear booked items from user cart
    if (user) {
      const bookedIds = new Set(computed.map((r) => String(r.item.hotelId)));
      user.cart = (user.cart || []).filter(
        (c) => !bookedIds.has(String(c.hotelId))
      );
      await user.save();
    } else {
      console.warn("User not found in DB");
    }

    // Clear session
    req.session.cart = [];
    req.session.bookingDetails = null;

    req.session.save((err) => {
      if (err) {
        console.error("Error saving session:", err);
        return res.render("paymentFailed");
      }
      return res.json({ success: true, redirectTo: "/my-bookings" });
    });
  } catch (err) {
    console.error("Error inside /verify:", err);
    return res.render("paymentFailed");
  }
};



// Payment success page
module.exports.successPage = (req, res) => {
  res.render("listings/successPayment");
};
