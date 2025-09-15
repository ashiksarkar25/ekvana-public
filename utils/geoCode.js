// utils/geocode.js
const axios = require('axios');
const OPEN_CAGE_API_KEY = process.env.OPENCAGE_MAP_API_KEY; // <- using your env variable name

async function geocodeLocation(locationString) {
  try {
    const response = await axios.get('https://api.opencagedata.com/geocode/v1/json', {
      params: {
        q: locationString,
        key: OPEN_CAGE_API_KEY,
        limit: 1
      }
    });

    const result = response.data.results[0];
    if (!result) return null;

    const { lat, lng } = result.geometry;
    return {
      type: 'Point',
      coordinates: [lng, lat]
    };
  } catch (err) {
    console.error("Geocoding failed:", err.message);
    return null;
  }
}

module.exports = geocodeLocation;
