const axios = require('axios');
const { calculateSeverityScore } = require('../utils/severityCalculator');

// NASA FIRMS API - Active Fire Data
// Note: Requires API key from https://firms.modaps.eosdis.nasa.gov/api/
const FIRMS_API_URL = 'https://firms.modaps.eosdis.nasa.gov/api/country/csv';

async function fetchWildfires() {
  try {
    const apiKey = process.env.NASA_FIRMS_API_KEY;
    
    if (!apiKey) {
      console.warn('NASA FIRMS API key not configured. Skipping wildfire data.');
      return [];
    }

    console.log('Fetching wildfire data from NASA FIRMS...');
    
    // Fetch data for multiple regions
    const regions = ['USA', 'AUS', 'BRA', 'CAN', 'IDN'];
    const allEvents = [];

    for (const region of regions) {
      try {
        const url = `${FIRMS_API_URL}/${apiKey}/VIIRS_SNPP_NRT/${region}/1`;
        const response = await axios.get(url);
        
        // Parse CSV data
        const events = parseFiresCSV(response.data, region);
        allEvents.push(...events);
      } catch (error) {
        console.error(`Error fetching FIRMS data for ${region}:`, error.message);
      }
    }

    // Group nearby fires into clusters
    const clusteredEvents = clusterWildfires(allEvents);
    
    console.log(`Fetched ${clusteredEvents.length} wildfire clusters`);
    return clusteredEvents;
  } catch (error) {
    console.error('Error fetching FIRMS data:', error.message);
    return [];
  }
}

function parseFiresCSV(csvData, region) {
  const lines = csvData.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',');
  const events = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const fire = {};
    
    headers.forEach((header, index) => {
      fire[header.trim()] = values[index]?.trim();
    });

    if (fire.latitude && fire.longitude) {
      events.push({
        lat: parseFloat(fire.latitude),
        lon: parseFloat(fire.longitude),
        brightness: parseFloat(fire.bright_ti4 || fire.brightness || 300),
        confidence: fire.confidence || 'nominal',
        acq_date: fire.acq_date,
        acq_time: fire.acq_time,
        region: region
      });
    }
  }

  return events;
}

function clusterWildfires(fires) {
  if (fires.length === 0) return [];

  // Simple clustering: group fires within 50km
  const clusters = [];
  const used = new Set();

  fires.forEach((fire, index) => {
    if (used.has(index)) return;

    const cluster = [fire];
    used.add(index);

    fires.forEach((otherFire, otherIndex) => {
      if (used.has(otherIndex)) return;
      
      const distance = calculateDistance(
        fire.lat, fire.lon,
        otherFire.lat, otherFire.lon
      );

      if (distance < 50) {
        cluster.push(otherFire);
        used.add(otherIndex);
      }
    });

    if (cluster.length > 0) {
      clusters.push(createClusterEvent(cluster));
    }
  });

  return clusters;
}

function createClusterEvent(fires) {
  const centerLat = fires.reduce((sum, f) => sum + f.lat, 0) / fires.length;
  const centerLon = fires.reduce((sum, f) => sum + f.lon, 0) / fires.length;
  
  const hotspotCount = fires.length;
  const avgBrightness = fires.reduce((sum, f) => sum + f.brightness, 0) / fires.length;
  const severityScore = calculateSeverityScore('wildfire', { hotspotCount, brightness: avgBrightness });
  
  const impactRadius = Math.min(hotspotCount * 2, 100);
  
  const timestamp = fires[0].acq_date && fires[0].acq_time
    ? new Date(`${fires[0].acq_date}T${fires[0].acq_time.padStart(4, '0').slice(0, 2)}:${fires[0].acq_time.padStart(4, '0').slice(2, 4)}:00Z`)
    : new Date();

  return {
    event_id: `firms-${centerLat.toFixed(3)}-${centerLon.toFixed(3)}-${Date.now()}`,
    timestamp: timestamp.toISOString(),
    source: 'NASA_FIRMS',
    disaster_type: 'wildfire',
    title: `Wildfire Activity - ${hotspotCount} hotspot${hotspotCount > 1 ? 's' : ''}`,
    description: `Active fire detection with ${hotspotCount} hotspot(s). Average brightness: ${avgBrightness.toFixed(0)}K`,
    severity_score: severityScore,
    location: {
      lat: centerLat,
      lon: centerLon
    },
    region: fires[0].region || 'Unknown',
    country: fires[0].region || 'Unknown',
    status: 'active',
    impact_radius_km: impactRadius,
    impact_confidence: hotspotCount > 10 ? 'high' : 'medium',
    geometry_type: 'circle',
    impact_geometry: {
      type: 'circle',
      coordinates: [centerLon, centerLat],
      radius: `${impactRadius}km`
    },
    raw_payload: { hotspots: fires.length, fires: fires.slice(0, 10) }
  };
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

module.exports = {
  fetchWildfires
};
