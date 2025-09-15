
const Booking = require("../models/booking");
const User = require("../models/user");
const moment = require("moment-timezone");
const ejs = require("ejs");
const path = require("path");
const wkhtmltopdf = require("wkhtmltopdf");




// Preview invoice with dummy data
module.exports.testInvoice = async (req, res) => {
  const data = {
    bookingId: "TEST123",
    pnr: "PNR456",
    bookingDate: "17 Apr 2025",
    hotelName: "Hotel Paradise",
    hotelCity: "Digha",
    hotelAddress: "hotel paradise, N2 Sector, Palsandapur, Digha, West Bengal, India, 721463",
    hotelPhone: "9051382333",
    hotelEmail: "pe99900@gmail.com",
    hotelImage: "/images/abudhabi.jpg",
    checkIn: "Thu, 24 Apr 2025",
    checkInTime: "10:30 AM",
    checkOut: "Sun, 27 Apr 2025",
    checkOutTime: "9:30 AM",
    guests: 8,
    guestNames: "Ashik Sarkar +7",
    rooms: [
      "NON AC STANDARD ROOM 1 NOS. KING SIZE BED - Room Only",
      "AC STANDARD ROOM 1 NOS. KING SIZE BED - Room Only",
      "AC STANDARD ROOM 1 NOS. KING SIZE BED - Room Only"
    ],
    paidAmount: 10124,
    savings: 1915,
    notes: [
      "Cancellation policy: Free Cancellation till 22 Apr 2025 10:29 AM.",
      "For early check-in, extra bed and airport pickups contact the hotel directly.",
      "Passport, Aadhar, Driving License and Govt. ID are accepted as ID proof(s). Local IDs are allowed.",
      "Please ask the property for the GST invoice at the time of check-in."
    ]
  };

  res.render("listings/invoiceTemplate(wkhtml)", data);
};




// Get all bookings of current user
module.exports.myBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate("hotel");

  const user = await User.findById(req.user._id);
  const timezone = user.timezone;

  const formattedBookings = bookings.map(b => ({
    ...b.toObject(),
    checkInFormatted: moment(b.checkIn).tz(timezone).format("ddd, DD MMM YYYY"),
    checkOutFormatted: moment(b.checkOut).tz(timezone).format("ddd, DD MMM YYYY"),
    createdAtFormatted: moment(b.createdAt).tz(timezone).format("ddd, DD MMM YYYY, h:mm A")
  }));

  res.render("listings/myBookings", { bookings: formattedBookings, timezone });
};




// Generate and download invoice as PDF(wkhtml)
module.exports.downloadInvoice = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate("hotel");
    if (!booking) {
      return res.status(404).send("Booking not found");
    }

    const user = await User.findById(req.user._id);
    const timezone = user.timezone || "UTC";

    const data = {
      bookingId: booking._id,
      bookingDate: moment(booking.createdAt).tz(timezone).format("ddd, DD MMM YYYY, h:mm A"),
      hotelName: booking.hotel.Title,
      hotelCity: booking.hotel.Location,
      hotelAddress: booking.hotel.Country || "",
      hotelPhone: booking.hotel.Phone || "+91 9000000000",
      hotelEmail: booking.hotel.Email || "support@ekvana.com",
      hotelImage: booking.hotel.Image?.url || null,
      checkIn: moment(booking.checkIn).tz(timezone).format("ddd, DD MMM YYYY"),
      checkInTime: moment(booking.checkIn).tz(timezone).format("h:mm A"),
      checkOut: moment(booking.checkOut).tz(timezone).format("ddd, DD MMM YYYY"),
      checkOutTime: moment(booking.checkOut).tz(timezone).format("h:mm A"),
      guests: booking.guests,
      guestNames: booking.guests > 1 ? `${req.user.name} +${booking.guests - 1}` : req.user.name,
      rooms: booking.rooms,
      paidAmount: booking.amountPaid,
      savings: booking.savings || 0,
      notes: [
        "Free cancellation before 24 hrs of the check In date",
        "For early check-in, extra bed and airport pickups contact the hotel directly",
        "Passport, Aadhar, Driving License and Govt. ID are accepted as ID proof(s). Local IDs are allowed",
        "Please ask the property for the GST invoice at the time of check-in"
      ],
      timezone
    };

    const templatePath = path.join(__dirname, "../views/listings/invoiceTemplate(wkhtml).ejs");
    const html = await ejs.renderFile(templatePath, data);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=ekvana-${booking._id}.pdf`);

    wkhtmltopdf(html, { pageSize: "A4", encoding: "UTF-8" }).pipe(res);
  } catch (err) {
    console.error("Error generating PDF:", err);
    res.status(500).send("Error generating voucher, try again");
  }
};




// Cancel booking
module.exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (booking.status === "Cancelled") {
      return res.json({ success: true, message: "Booking already cancelled" });
    }

    const now = new Date();
    const checkInDate = new Date(booking.checkIn);

    if (checkInDate <= now) {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel bookings that are ongoing or completed",
      });
    }

    booking.status = "Cancelled";
    await booking.save();

    res.json({ success: true, message: "Booking cancelled successfully" });
  } catch (err) {
    console.error("Cancel error:", err);
    res.status(500).json({ success: false, message: "Error cancelling booking" });
  }
};
