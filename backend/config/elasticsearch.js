const { Client } = require('@elastic/elasticsearch');
require('dotenv').config();

const client = new Client({
  node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200',
  auth: {
    username: process.env.ELASTICSEARCH_USERNAME || 'elastic',
    password: process.env.ELASTICSEARCH_PASSWORD || 'changeme'
  }
});

// Index mapping for disaster events
const disasterIndexMapping = {
  mappings: {
    properties: {
      event_id: { type: 'keyword' },
      timestamp: { type: 'date' },
      source: { type: 'keyword' },
      disaster_type: { type: 'keyword' },
      title: { type: 'text' },
      severity_score: { type: 'float' },
      severity_label: { type: 'keyword' },
      location: { type: 'geo_point' },
      country: { type: 'keyword' },
      region: { type: 'text' },
      description: { type: 'text' },
      status: { type: 'keyword' },
      impact_radius_km: { type: 'float' },
      impact_confidence: { type: 'keyword' },
      geometry_type: { type: 'keyword' },
      impact_geometry: { type: 'geo_shape' },
      magnitude: { type: 'float' },
      depth_km: { type: 'float' },
      alert_level: { type: 'keyword' },
      news_articles: {
        type: 'nested',
        properties: {
          title: { type: 'text' },
          source: { type: 'keyword' },
          published_at: { type: 'date' },
          url: { type: 'keyword' },
          summary: { type: 'text' }
        }
      },
      raw_payload: { type: 'object', enabled: false }
    }
  }
};

// Initialize Elasticsearch index
async function initializeIndex() {
  try {
    const indexName = 'disaster-events';
    
    // Check if index exists
    const indexExists = await client.indices.exists({ index: indexName });
    
    if (!indexExists) {
      console.log(`Creating index: ${indexName}`);
      await client.indices.create({
        index: indexName,
        body: disasterIndexMapping
      });
      console.log(`Index ${indexName} created successfully`);
    } else {
      console.log(`Index ${indexName} already exists`);
    }

    // Create ingest pipeline for data normalization
    await createIngestPipeline();
    
  } catch (error) {
    console.error('Error initializing Elasticsearch:', error);
    throw error;
  }
}

// Create ingest pipeline for data processing
async function createIngestPipeline() {
  try {
    await client.ingest.putPipeline({
      id: 'disaster-events-pipeline',
      body: {
        description: 'Pipeline for normalizing disaster event data',
        processors: [
          {
            set: {
              field: 'ingested_at',
              value: '{{_ingest.timestamp}}'
            }
          },
          // Remove potentially problematic nested objects that conflict with mappings
          {
            remove: {
              field: 'raw_payload.properties.url',
              ignore_missing: true
            }
          },
          {
            script: {
              lang: 'painless',
              source: `
                if (ctx.severity_score == null) {
                  ctx.severity_score = 0;
                }
                if (ctx.severity_score >= 80) {
                  ctx.severity_label = 'Critical';
                } else if (ctx.severity_score >= 60) {
                  ctx.severity_label = 'High';
                } else if (ctx.severity_score >= 30) {
                  ctx.severity_label = 'Medium';
                } else {
                  ctx.severity_label = 'Low';
                }
              `
            }
          }
        ]
      }
    });
    console.log('Ingest pipeline created successfully');
  } catch (error) {
    console.error('Error creating ingest pipeline:', error);
  }
}

// Test Elasticsearch connection
async function testConnection() {
  try {
    const health = await client.cluster.health();
    console.log('Elasticsearch connection successful:', health.status);
    return true;
  } catch (error) {
    console.error('Elasticsearch connection failed:', error.message);
    return false;
  }
}

module.exports = {
  client,
  initializeIndex,
  testConnection
};
