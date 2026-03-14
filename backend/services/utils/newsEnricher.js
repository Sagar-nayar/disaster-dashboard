const axios = require('axios');

/**
 * Fetch related news articles for a disaster event
 * Uses NewsAPI.org (requires API key)
 */
async function enrichWithNews(event) {
  try {
    const apiKey = process.env.NEWS_API_KEY;
    
    if (!apiKey) {
      console.warn('NEWS_API_KEY not configured. Skipping news enrichment.');
      return [];
    }

    // Build search query
    const query = buildNewsQuery(event);
    
    const response = await axios.get('https://newsapi.org/v2/everything', {
      params: {
        q: query,
        language: 'en',
        sortBy: 'publishedAt',
        pageSize: 5,
        apiKey: apiKey
      }
    });

    const articles = response.data.articles || [];
    
    return articles.map(article => ({
      title: article.title,
      source: article.source?.name || 'Unknown',
      published_at: article.publishedAt,
      url: article.url,
      summary: article.description || article.content?.substring(0, 200) || ''
    }));
  } catch (error) {
    console.error('Error fetching news:', error.message);
    return [];
  }
}

function buildNewsQuery(event) {
  const parts = [];
  
  // Add disaster type
  parts.push(event.disaster_type);
  
  // Add location
  if (event.country && event.country !== 'Unknown') {
    parts.push(event.country);
  }
  if (event.region) {
    const regionPart = event.region.split(',')[0]; // Take first part
    if (regionPart.length > 3) {
      parts.push(regionPart);
    }
  }
  
  // Add magnitude for earthquakes
  if (event.disaster_type === 'earthquake' && event.magnitude) {
    parts.push(`magnitude ${event.magnitude.toFixed(1)}`);
  }
  
  return parts.join(' ');
}

/**
 * Batch enrich multiple events with news
 */
async function batchEnrichWithNews(events, maxConcurrent = 3) {
  const results = [];
  
  for (let i = 0; i < events.length; i += maxConcurrent) {
    const batch = events.slice(i, i + maxConcurrent);
    const promises = batch.map(event => enrichWithNews(event));
    const batchResults = await Promise.all(promises);
    results.push(...batchResults);
    
    // Rate limiting: wait 1 second between batches
    if (i + maxConcurrent < events.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
}

module.exports = {
  enrichWithNews,
  batchEnrichWithNews
};
