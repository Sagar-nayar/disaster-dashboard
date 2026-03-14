const { client } = require('../../config/elasticsearch');
const { fetchEarthquakes } = require('./usgsService');
const { fetchWildfires } = require('./firmsService');
const { fetchGDACSDisasters } = require('./gdacsService');
const { enrichWithNews } = require('../utils/newsEnricher');

/**
 * Main ingestion orchestrator
 * Fetches data from all sources and indexes to Elasticsearch
 */
async function runIngestion() {
  console.log('\n=== Starting Disaster Data Ingestion ===\n');
  const startTime = Date.now();

  try {
    // Fetch data from all sources in parallel
    console.log('Fetching data from all sources...');
    const [earthquakes, wildfires, gdacsEvents] = await Promise.all([
      fetchEarthquakes(),
      fetchWildfires(),
      fetchGDACSDisasters()
    ]);

    // Combine all events
    const allEvents = [...earthquakes, ...wildfires, ...gdacsEvents];
    console.log(`\nTotal events fetched: ${allEvents.length}`);

    if (allEvents.length === 0) {
      console.log('No events to index.');
      return;
    }

    // Enrich high-severity events with news (limit to top 10)
    console.log('\nEnriching events with news articles...');
    const highSeverityEvents = allEvents
      .filter(e => e.severity_score >= 60)
      .slice(0, 10);

    for (const event of highSeverityEvents) {
      try {
        const news = await enrichWithNews(event);
        event.news_articles = news;
        console.log(`  ✓ Enriched: ${event.title} (${news.length} articles)`);
      } catch (error) {
        console.error(`  ✗ Failed to enrich: ${event.title}`);
      }
    }

    // Index events to Elasticsearch
    console.log('\nIndexing events to Elasticsearch...');
    const bulkBody = [];

    // Sanitize events to avoid indexing nested objects that conflict with mappings
    // (e.g. raw_payload.properties.url is an object but some mappings expect text)
    for (const ev of allEvents) {
      try {
        if (ev.raw_payload && ev.raw_payload.properties && ev.raw_payload.properties.url) {
          delete ev.raw_payload.properties.url;
        }
      } catch (e) {
        // ignore sanitation errors and proceed
      }
    }

    for (const event of allEvents) {
      bulkBody.push({
        index: {
          _index: 'disaster-events',
          _id: event.event_id
        }
      });
      bulkBody.push(event);
    }

    const bulkResponse = await client.bulk({
      body: bulkBody,
      pipeline: 'disaster-events-pipeline'
    });

    // Check for errors
    if (bulkResponse.errors) {
      const erroredDocuments = [];

      bulkResponse.items.forEach((item, i) => {
        const operation = item.index || item.create || item.update || item.delete;

        if (operation && operation.error) {
          erroredDocuments.push({
            status: operation.status,
            error: operation.error,
            document: allEvents[i]
          });
        }
      });

      console.error(`\n⚠️  ${erroredDocuments.length} documents failed to index`);

      // Write failures to a log file for offline inspection
      try {
        const fs = require('fs');
        const path = require('path');
        const logsDir = path.resolve(__dirname, '..', '..', 'logs');
        if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
        const failurePath = path.join(logsDir, `failed-indexing-${Date.now()}.json`);
        fs.writeFileSync(failurePath, JSON.stringify(erroredDocuments, null, 2));
        console.error(`Detailed failures written to ${failurePath}`);
      } catch (fsErr) {
        console.error('Failed to write failure log:', fsErr);
      }

      // Print detailed reasons for the first few failures
      erroredDocuments.slice(0, 10).forEach((failure, idx) => {
        console.error(`\n--- Failure ${idx + 1} ---`);
        console.error(`Status: ${failure.status}`);
        console.error('Error:', JSON.stringify(failure.error, null, 2));
        console.error('Document:', JSON.stringify(failure.document, null, 2));
      });

      // Attempt to reindex failed documents individually with retries
      for (const failed of erroredDocuments) {
        const doc = failed.document;
        let attempt = 0;
        let success = false;
        while (attempt < 2 && !success) {
          attempt += 1;
          try {
            await client.index({
              index: 'disaster-events',
              id: doc.event_id,
              body: doc,
              pipeline: 'disaster-events-pipeline'
            });
            console.log(`Reindexed document ${doc.event_id} on attempt ${attempt}`);
            success = true;
          } catch (reErr) {
            console.error(`Reindex attempt ${attempt} failed for ${doc.event_id}:`, reErr.message || reErr);
            if (attempt >= 2) {
              console.error(`Giving up reindexing ${doc.event_id}`);
            } else {
              // small backoff
              await new Promise(r => setTimeout(r, 500 * attempt));
            }
          }
        }
      }
    } else {
      console.log(`\n✓ Successfully indexed ${allEvents.length} events`);
    }

    // Print summary
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('\n=== Ingestion Summary ===');
    console.log(`Earthquakes: ${earthquakes.length}`);
    console.log(`Wildfires: ${wildfires.length}`);
    console.log(`GDACS Events: ${gdacsEvents.length}`);
    console.log(`Total: ${allEvents.length}`);
    console.log(`Duration: ${duration}s`);
    console.log('========================\n');

  } catch (error) {
    console.error('\n❌ Ingestion failed:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  runIngestion()
    .then(() => {
      console.log('Ingestion completed successfully');
      process.exit(0);
    })
    .catch(error => {
      console.error('Ingestion failed:', error);
      process.exit(1);
    });
}

module.exports = { runIngestion };
