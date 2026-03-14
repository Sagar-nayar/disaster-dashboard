const axios = require('axios');
const { calculateSeverityScore } = require('../utils/severityCalculator');

// USGS Earthquake API
const USGS_API_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson';

async function fetchEarthquakes() {
  try {
    console.log('Fetching earthquake data from USGS...');
    const response = await axios.get(USGS_API_URL);
    const features = response.data.features;

    const events = features.map(feature => {
      const props = feature.properties;
      const coords = feature.geometry.coordinates;
      
      const magnitude = props.mag || 0;
      const severityScore = calculateSeverityScore('earthquake', { magnitude });
      const impactRadius = calculateEarthquakeImpactRadius(magnitude);

      return {
  event_id: `usgs-${feature.id}`,
  timestamp: new Date(props.time).toISOString(),
  source: 'USGS',
  disaster_type: 'earthquake',
  title: props.title || `Magnitude ${magnitude} Earthquake`,
  description: props.place || 'No description available',
  severity_score: Number(severityScore),
  location: {
    lat: Number(coords[1]),
    lon: Number(coords[0])
  },
  magnitude: Number(magnitude),
  depth_km: Number(coords[2] || 0),
  region: props.place || '',
  country: extractCountry(props.place),
  status: props.status || 'automatic',
  alert_level: props.alert || 'none',
  impact_radius_km: Number(impactRadius),
  impact_confidence: magnitude > 5.0 ? 'high' : 'medium',
  geometry_type: 'circle'
};
    });

    console.log(`Fetched ${events.length} earthquake events`);
    return events;
  } catch (error) {
    console.error('Error fetching USGS data:', error.message);
    return [];
  }
}

function calculateEarthquakeImpactRadius(magnitude) {
  if (magnitude >= 7.0) return 200;
  if (magnitude >= 6.0) return 100;
  if (magnitude >= 4.5) return 50;
  return 20;
}

function extractCountry(place) {
  if (!place) return 'Unknown';
  
  // Simple country extraction from place string
  const parts = place.split(',');
  if (parts.length > 1) {
    return parts[parts.length - 1].trim();
  }
  return place;
}

module.exports = {
  fetchEarthquakes
};
