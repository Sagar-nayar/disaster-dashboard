const axios = require('axios');
const { calculateSeverityScore } = require('../utils/severityCalculator');

// GDACS - Global Disaster Alert and Coordination System
const GDACS_API_URL = 'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH';

async function fetchGDACSDisasters() {
  try {
    console.log('Fetching disaster data from GDACS...');
    const response = await axios.get(GDACS_API_URL, {
      params: {
        eventlist: 'TC,FL,EQ,DR,VO,WF', // Tropical Cyclone, Flood, Earthquake, Drought, Volcano, Wildfire
        fromdate: getDateDaysAgo(7),
        todate: getCurrentDate()
      },
      headers: {
        'Accept': 'application/json'
      }
    });

    const features = response.data?.features || [];
    
    const events = features.map(feature => {
      const props = feature.properties;
      const coords = feature.geometry?.coordinates || [0, 0];
      
      const disasterType = mapGDACSType(props.eventtype);
      const alertLevel = props.alertlevel || 'Green';
      const severityScore = calculateGDACSSeverity(alertLevel, props);
      const impactRadius = estimateGDACSImpactRadius(disasterType, alertLevel);

      return {
        event_id: `gdacs-${props.eventid}`,
        timestamp: new Date(props.fromdate || Date.now()).toISOString(),
        source: 'GDACS',
        disaster_type: disasterType,
        title: props.eventname || `${disasterType} Event`,
        description: props.description || `${alertLevel} alert for ${disasterType}`,
        severity_score: severityScore,
        location: {
          lat: coords[1] || props.latitude || 0,
          lon: coords[0] || props.longitude || 0
        },
        region: props.country || '',
        country: props.country || 'Unknown',
        status: 'active',
        alert_level: alertLevel,
        impact_radius_km: impactRadius,
        impact_confidence: alertLevel === 'Red' || alertLevel === 'Orange' ? 'high' : 'medium',
        geometry_type: feature.geometry?.type || 'point',
        impact_geometry: feature.geometry || {
          type: 'circle',
          coordinates: [coords[0], coords[1]],
          radius: `${impactRadius}km`
        },
        raw_payload: feature
      };
    });

    console.log(`Fetched ${events.length} GDACS disaster events`);
    return events;
  } catch (error) {
    console.error('Error fetching GDACS data:', error.message);
    return [];
  }
}

function mapGDACSType(gdacsType) {
  const typeMap = {
    'TC': 'cyclone',
    'FL': 'flood',
    'EQ': 'earthquake',
    'DR': 'drought',
    'VO': 'volcano',
    'WF': 'wildfire',
    'ST': 'storm'
  };
  return typeMap[gdacsType] || 'other';
}

function calculateGDACSSeverity(alertLevel, props) {
  const baseScores = {
    'Red': 85,
    'Orange': 65,
    'Green': 35
  };
  
  let score = baseScores[alertLevel] || 30;
  
  // Adjust based on population exposure
  if (props.population) {
    const popExposed = parseInt(props.population);
    if (popExposed > 1000000) score += 10;
    else if (popExposed > 100000) score += 5;
  }
  
  return Math.min(score, 100);
}

function estimateGDACSImpactRadius(disasterType, alertLevel) {
  const baseRadius = {
    'cyclone': 300,
    'flood': 150,
    'earthquake': 100,
    'volcano': 80,
    'wildfire': 60,
    'drought': 500,
    'storm': 200
  };
  
  let radius = baseRadius[disasterType] || 50;
  
  // Adjust for alert level
  if (alertLevel === 'Red') radius *= 1.5;
  else if (alertLevel === 'Orange') radius *= 1.2;
  
  return Math.round(radius);
}

function getDateDaysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
}

function getCurrentDate() {
  return new Date().toISOString().split('T')[0];
}

module.exports = {
  fetchGDACSDisasters
};
