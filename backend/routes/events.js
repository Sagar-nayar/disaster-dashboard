const express = require('express');
const router = express.Router();
const { client } = require('../config/elasticsearch');

// GET /api/events - Fetch disaster events with filters
router.get('/', async (req, res) => {
  try {
    const { type, severity, since, limit = 100 } = req.query;
    
    // Build Elasticsearch query
    const must = [];
    
    if (type) {
      must.push({ term: { disaster_type: type } });
    }
    
    if (severity) {
      must.push({ term: { severity_label: severity } });
    }
    
    if (since) {
      const timeMap = {
        '1h': 'now-1h',
        '24h': 'now-24h',
        '7d': 'now-7d',
        '30d': 'now-30d'
      };
      must.push({
        range: {
          timestamp: {
            gte: timeMap[since] || 'now-24h'
          }
        }
      });
    }

    const query = {
      bool: {
        must: must.length > 0 ? must : [{ match_all: {} }]
      }
    };

    const result = await client.search({
      index: 'disaster-events',
      body: {
        query,
        sort: [{ timestamp: { order: 'desc' } }],
        size: parseInt(limit)
      }
    });

    const events = result.hits.hits.map(hit => ({
      id: hit._id,
      ...hit._source
    }));

    res.json({
      total: result.hits.total.value,
      events
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// GET /api/events/:id - Get single event details
router.get('/:id', async (req, res) => {
  try {
    const result = await client.get({
      index: 'disaster-events',
      id: req.params.id
    });

    res.json({
      id: result._id,
      ...result._source
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(404).json({ error: 'Event not found' });
  }
});

// GET /api/events/stats/summary - Get statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const result = await client.search({
      index: 'disaster-events',
      body: {
        size: 0,
        query: {
          range: {
            timestamp: { gte: 'now-24h' }
          }
        },
        aggs: {
          by_type: {
            terms: { field: 'disaster_type' }
          },
          by_severity: {
            terms: { field: 'severity_label' }
          },
          avg_severity: {
            avg: { field: 'severity_score' }
          }
        }
      }
    });

    res.json({
      total_events: result.hits.total.value,
      by_type: result.aggregations.by_type.buckets,
      by_severity: result.aggregations.by_severity.buckets,
      avg_severity: result.aggregations.avg_severity.value
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// GET /api/events/geo/bounds - Get events within geographic bounds
router.get('/geo/bounds', async (req, res) => {
  try {
    const { north, south, east, west } = req.query;
    
    const result = await client.search({
      index: 'disaster-events',
      body: {
        query: {
          bool: {
            filter: {
              geo_bounding_box: {
                location: {
                  top_left: { lat: parseFloat(north), lon: parseFloat(west) },
                  bottom_right: { lat: parseFloat(south), lon: parseFloat(east) }
                }
              }
            }
          }
        },
        size: 500
      }
    });

    const events = result.hits.hits.map(hit => ({
      id: hit._id,
      ...hit._source
    }));

    res.json({ events });
  } catch (error) {
    console.error('Error fetching geo events:', error);
    res.status(500).json({ error: 'Failed to fetch events by location' });
  }
});

module.exports = router;
