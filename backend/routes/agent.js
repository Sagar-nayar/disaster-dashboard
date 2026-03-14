const express = require('express');
const router = express.Router();
const { client } = require('../config/elasticsearch');
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// POST /api/agent/query - AI agent query endpoint
router.post('/query', async (req, res) => {
  try {
    const { user_query } = req.body;

    if (!user_query) {
      return res.status(400).json({ error: 'user_query is required' });
    }

    // Extract keywords and build Elasticsearch query
    const keywords = extractKeywords(user_query);
    const esQuery = buildQueryFromKeywords(keywords, user_query);

    // Query Elasticsearch for relevant events
    const result = await client.search({
      index: 'disaster-events',
      body: {
        query: esQuery,
        size: 20,
        sort: [{ timestamp: { order: 'desc' } }]
      }
    });

    const events = result.hits.hits.map(hit => ({
      id: hit._id,
      ...hit._source
    }));

    // Generate AI summary using OpenAI
    const summary = await generateAISummary(user_query, events);

    res.json({
      summary,
      related_events: events.slice(0, 5),
      total_events_found: result.hits.total.value,
      highlighted_locations: extractLocations(events)
    });
  } catch (error) {
    console.error('Error processing agent query:', error);
    res.status(500).json({ error: 'Failed to process query' });
  }
});

// Extract keywords from user query
function extractKeywords(query) {
  const lowerQuery = query.toLowerCase();
  
  const keywords = {
    disaster_types: [],
    locations: [],
    severity: null,
    timeframe: null
  };

  // Disaster types
  const disasterTypes = ['earthquake', 'wildfire', 'flood', 'cyclone', 'storm', 'tsunami', 'volcano'];
  disasterTypes.forEach(type => {
    if (lowerQuery.includes(type)) {
      keywords.disaster_types.push(type);
    }
  });

  // Severity keywords
  if (lowerQuery.includes('severe') || lowerQuery.includes('critical') || lowerQuery.includes('major')) {
    keywords.severity = 'high';
  }

  // Timeframe
  if (lowerQuery.includes('today') || lowerQuery.includes('now') || lowerQuery.includes('current')) {
    keywords.timeframe = 'now-24h';
  } else if (lowerQuery.includes('week') || lowerQuery.includes('recent')) {
    keywords.timeframe = 'now-7d';
  }

  // Common locations (can be expanded)
  const locations = ['japan', 'indonesia', 'australia', 'california', 'india', 'china', 'philippines'];
  locations.forEach(loc => {
    if (lowerQuery.includes(loc)) {
      keywords.locations.push(loc);
    }
  });

  return keywords;
}

// Build Elasticsearch query from keywords
function buildQueryFromKeywords(keywords, originalQuery) {
  const must = [];
  const should = [];

  // Disaster type filter
  if (keywords.disaster_types.length > 0) {
    must.push({
      terms: { disaster_type: keywords.disaster_types }
    });
  }

  // Location filter
  if (keywords.locations.length > 0) {
    should.push({
      terms: { country: keywords.locations }
    });
    should.push({
      multi_match: {
        query: keywords.locations.join(' '),
        fields: ['region', 'description', 'title']
      }
    });
  }

  // Severity filter
  if (keywords.severity) {
    must.push({
      terms: { severity_label: ['High', 'Critical'] }
    });
  }

  // Timeframe filter
  if (keywords.timeframe) {
    must.push({
      range: {
        timestamp: { gte: keywords.timeframe }
      }
    });
  }

  // Full text search as fallback
  should.push({
    multi_match: {
      query: originalQuery,
      fields: ['title^2', 'description', 'region', 'country'],
      fuzziness: 'AUTO'
    }
  });

  return {
    bool: {
      must: must.length > 0 ? must : [{ match_all: {} }],
      should: should,
      minimum_should_match: should.length > 0 && must.length === 0 ? 1 : 0
    }
  };
}

// Generate AI summary using OpenAI
async function generateAISummary(query, events) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return generateFallbackSummary(query, events);
    }

    const eventsContext = events.slice(0, 10).map(e => 
      `- ${e.disaster_type} (${e.severity_label}): ${e.title} in ${e.region || e.country} at ${new Date(e.timestamp).toLocaleString()}`
    ).join('\n');

    const prompt = `You are a disaster intelligence analyst. A user asked: "${query}"

Here are the relevant disaster events found:
${eventsContext}

Provide a concise, professional analysis (2-3 sentences) that:
1. Directly answers the user's question
2. Highlights the most significant events
3. Mentions key locations and severity levels
4. Uses clear, factual language

Analysis:`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 200,
      temperature: 0.7
    });

    return completion.choices[0].message.content.trim();
  } catch (error) {
    console.error('OpenAI API error:', error);
    return generateFallbackSummary(query, events);
  }
}

// Fallback summary without AI
function generateFallbackSummary(query, events) {
  if (events.length === 0) {
    return 'No disaster events found matching your query. Try adjusting your search criteria or timeframe.';
  }

  const criticalEvents = events.filter(e => e.severity_label === 'Critical').length;
  const highEvents = events.filter(e => e.severity_label === 'High').length;
  const types = [...new Set(events.map(e => e.disaster_type))];
  const locations = [...new Set(events.map(e => e.country || e.region))].slice(0, 3);

  let summary = `Found ${events.length} disaster event(s)`;
  
  if (criticalEvents > 0) {
    summary += `, including ${criticalEvents} critical`;
  }
  if (highEvents > 0) {
    summary += ` and ${highEvents} high severity`;
  }
  
  summary += ` event(s). Types: ${types.join(', ')}. `;
  summary += `Primary locations: ${locations.join(', ')}.`;

  return summary;
}

// Extract unique locations from events
function extractLocations(events) {
  const locations = events
    .filter(e => e.location && e.location.lat && e.location.lon)
    .map(e => ({
      country: e.country,
      region: e.region,
      coordinates: e.location
    }));

  // Return unique locations
  const unique = [];
  const seen = new Set();
  
  for (const loc of locations) {
    const key = `${loc.country}-${loc.region}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(loc);
    }
  }

  return unique.slice(0, 5);
}

module.exports = router;
