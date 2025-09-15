const express = require("express");
const router = express.Router();
const Booking = require("../models/booking");
const Listing = require("../models/listing");
const { isLoggedIn } = require("../middleware");
const wkhtmltopdf = require("wkhtmltopdf");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const ejs = require("ejs");
const moment = require("moment-timezone");
const User = require("../models/user");
const wrapAsync= require("../utils/wrapAsync.js");
const bookingController = require("../controllers/booking_ctrl");

// const puppeteer = require("puppeteer-core");
// const chromium = require("chromium");
// const PDFDocument = require("pdfkit");



//only for testing the template
router.get("/test-invoice", wrapAsync(bookingController.testInvoice));


// GET route to show all bookings of the current user
router.get("/my-bookings", isLoggedIn, wrapAsync(bookingController.myBookings));


// pdf download route with wkhtmltopdf
router.get("/my-bookings/:id/invoice", isLoggedIn, wrapAsync(bookingController.downloadInvoice));



//pdf download route by puppeteer
// router.get("/my-bookings/:id/invoice", isLoggedIn, async (req, res) => {
//   try {
//     const booking = await Booking.findById(req.params.id).populate("hotel");
//     if (!booking) {
//       return res.status(404).send("Booking not found");
//     }

//     const user = await User.findById(req.user._id);
//     const timezone = user.timezone || "UTC";

//     const data = {
//       bookingId: booking._id,
//       bookingDate: moment(booking.createdAt).tz(timezone).format("ddd, DD MMM YYYY, h:mm A"),
//       hotelName: booking.hotel.Title,
//       hotelCity: booking.hotel.Location,
//       hotelAddress: booking.hotel.Country || "",
//       hotelPhone: booking.hotel.Phone || "+91 9000000000",
//       hotelEmail: booking.hotel.Email || "support@ekvana.com",
//       hotelImage: booking.hotel.Image?.url || null,
//       checkIn: moment(booking.checkIn).tz(timezone).format("ddd, DD MMM YYYY"),
//       checkInTime: moment(booking.checkIn).tz(timezone).format("h:mm A"),
//       checkOut: moment(booking.checkOut).tz(timezone).format("ddd, DD MMM YYYY"),
//       checkOutTime: moment(booking.checkOut).tz(timezone).format("h:mm A"),
//       guests: booking.guests,
//       guestNames: booking.guests > 1 ? `${req.user.name} +${booking.guests - 1}` : req.user.name,
//       rooms: booking.rooms,
//       paidAmount: booking.amountPaid,
//       savings: booking.savings || 0,
//       notes: [
//         "Free cancellation before 24 hrs of the check In date",
//         "For early check-in, extra bed and airport pickups contact the hotel directly",
//         "Passport, Aadhar, Driving License and Govt. ID are accepted as ID proof(s). Local IDs are allowed",
//         "Please ask the property for the GST invoice at the time of check-in"
//       ],
//       timezone
//     };

//     // Render invoice as before...
//     const templatePath = path.join(__dirname, "../views/listings/invoiceTemplate.ejs");
//     const html = await ejs.renderFile(templatePath, data);

//     const browser = await puppeteer.launch({
//       headless: true,
//       executablePath: chromium.path,
//       args: ["--no-sandbox", "--disable-setuid-sandbox"]
//     });
//     const page = await browser.newPage();
//     await page.setContent(html, { waitUntil: "networkidle0" });

//     const pdfBuffer = await page.pdf({
//       format: "A4",
//       printBackground: true,
//       margin: { top: "20px", right: "20px", bottom: "20px", left: "20px" }
//     });

//     await browser.close();

//     res.setHeader("Content-Type", "application/pdf");
//     res.setHeader(
//       "Content-Disposition",
//       `attachment; filename=ekvana-${booking._id}.pdf`
//     );
//     res.send(pdfBuffer);
//   } catch (err) {
//     console.error("Error generating PDF:", err);
//     res.status(500).send("Error generating voucher, try again");
//   }
// });



//cancel route
router.post("/my-bookings/:id/cancel", isLoggedIn, wrapAsync(bookingController.cancelBooking));

module.exports = router;
