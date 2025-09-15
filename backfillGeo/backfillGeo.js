// backfillGeo.js
require('dotenv').config();
const mongoose = require('mongoose');
const Listing = require('../models/listing'); // adjust path if needed
const geocodeLocation = require('../utils/geoCode'); // your geocoding utility

const dbUrl = process.env.ATLASDB_URL;

async function main() {
  await mongoose.connect(dbUrl);
  console.log("Connected to MongoDB");

  const listings = await Listing.find({ 
    Maplocation: { $exists: false }, 
    Location: { $exists: true, $ne: "" } 
  });

  console.log(`Found ${listings.length} listings to update.`);

  for (let listing of listings) {
    try {
      const geoData = await geocodeLocation(listing.Location);
      if (geoData) {
        listing.Maplocation = geoData;
        await listing.save();
        console.log(`✅ Updated listing: ${listing.Title}`);
      } else {
        console.warn(`⚠️ Could not geocode location: ${listing.Location}`);
      }
    } catch (err) {
      console.error(`❌ Error updating listing "${listing.Title}":`, err.message);
    }
  }

  mongoose.connection.close();
  console.log("✅ All done. Connection closed.");
}

main();
