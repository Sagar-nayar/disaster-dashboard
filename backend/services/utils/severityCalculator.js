/**
 * Calculate severity score for different disaster types
 * Returns a score between 0-100
 */
function calculateSeverityScore(disasterType, data) {
  switch (disasterType) {
    case 'earthquake':
      return calculateEarthquakeSeverity(data);
    case 'wildfire':
      return calculateWildfireSeverity(data);
    case 'flood':
    case 'cyclone':
    case 'storm':
      return calculateWeatherSeverity(data);
    case 'volcano':
      return calculateVolcanoSeverity(data);
    default:
      return 30; // Default medium-low severity
  }
}

function calculateEarthquakeSeverity(data) {
  const { magnitude = 0 } = data;
  
  // Magnitude-based scoring
  let score = magnitude * 10;
  
  // Cap at 100
  return Math.min(Math.max(score, 0), 100);
}

function calculateWildfireSeverity(data) {
  const { hotspotCount = 1, brightness = 300 } = data;
  
  // Base score from hotspot count
  let score = hotspotCount * 5;
  
  // Adjust for brightness (higher brightness = more intense fire)
  if (brightness > 400) score += 15;
  else if (brightness > 350) score += 10;
  else if (brightness > 320) score += 5;
  
  return Math.min(Math.max(score, 0), 100);
}

function calculateWeatherSeverity(data) {
  const { alertLevel = 'Green', windSpeed = 0, population = 0 } = data;
  
  // Alert level base scores
  const alertScores = {
    'Red': 80,
    'Orange': 60,
    'Green': 30
  };
  
  let score = alertScores[alertLevel] || 30;
  
  // Adjust for wind speed (cyclones/storms)
  if (windSpeed > 150) score += 15;
  else if (windSpeed > 100) score += 10;
  
  // Adjust for population exposure
  if (population > 1000000) score += 10;
  else if (population > 100000) score += 5;
  
  return Math.min(Math.max(score, 0), 100);
}

function calculateVolcanoSeverity(data) {
  const { alertLevel = 'Green', explosivity = 0 } = data;
  
  const alertScores = {
    'Red': 85,
    'Orange': 65,
    'Green': 35
  };
  
  let score = alertScores[alertLevel] || 35;
  
  // Adjust for volcanic explosivity index (VEI)
  if (explosivity > 4) score += 15;
  else if (explosivity > 2) score += 10;
  
  return Math.min(Math.max(score, 0), 100);
}

/**
 * Get severity label from score
 */
function getSeverityLabel(score) {
  if (score >= 80) return 'Critical';
  if (score >= 60) return 'High';
  if (score >= 30) return 'Medium';
  return 'Low';
}

module.exports = {
  calculateSeverityScore,
  getSeverityLabel
};
