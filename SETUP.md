# Quick Setup Guide

## 🚀 5-Minute Setup

### Step 1: Start Elasticsearch (Docker)
```bash
docker run -d \
  --name elasticsearch \
  -p 9200:9200 \
  -e "discovery.type=single-node" \
  -e "xpack.security.enabled=false" \
  docker.elastic.co/elasticsearch/elasticsearch:8.11.0
```

Wait 30 seconds for Elasticsearch to start, then verify:
```bash
curl http://localhost:9200
```

### Step 2: Install Dependencies
```bash
cd disaster-dashboard
npm install
cd frontend && npm install && cd ..
```

### Step 3: Configure Environment
```bash
cp .env.example .env
```

**Minimum configuration** (edit `.env`):
```env
ELASTICSEARCH_NODE=http://localhost:9200
ELASTICSEARCH_USERNAME=elastic
ELASTICSEARCH_PASSWORD=changeme
PORT=3001
```

### Step 4: Load Initial Data
```bash
npm run ingest
```

This fetches real disaster data from USGS and GDACS (no API keys needed for basic functionality).

### Step 5: Start the Application
```bash
npm run dev
```

### Step 6: Open Dashboard
Open http://localhost:5173 in your browser

## ✅ You're Done!

The dashboard should now show:
- Real earthquake data from USGS
- Interactive world map
- Event feed
- Filters
- AI agent (with fallback if no OpenAI key)
- Signal chain timeline

## 🔑 Optional: Add API Keys for Full Features

Edit `.env` and add:

```env
# For wildfire data
NASA_FIRMS_API_KEY=your_key

# For news articles
NEWS_API_KEY=your_key

# For AI agent (otherwise uses fallback)
OPENAI_API_KEY=your_key
```

Get keys from:
- NASA FIRMS: https://firms.modaps.eosdis.nasa.gov/api/
- NewsAPI: https://newsapi.org/
- OpenAI: https://platform.openai.com/

Then re-run ingestion:
```bash
npm run ingest
```

## 🗺️ Mapbox Token (Optional)

For better maps, get a free token from https://www.mapbox.com/

Edit `frontend/src/components/DisasterMap.jsx`:
```javascript
const MAPBOX_TOKEN = 'your_token_here';
```

## 🐛 Troubleshooting

**Elasticsearch not starting?**
```bash
docker logs elasticsearch
```

**No data showing?**
```bash
# Check if data was ingested
curl http://localhost:9200/disaster-events/_count

# Re-run ingestion
npm run ingest
```

**Port already in use?**
```bash
# Change PORT in .env
PORT=3002
```

## 📊 Demo Mode

For demo/presentation without Elasticsearch:

1. The app will show a warning but still load
2. Use mock data by uncommenting the mock data section in `frontend/src/App.jsx`
3. All UI features will work except live data

## 🎯 Next Steps

1. Set up automated ingestion (cron job)
2. Add Kibana for advanced analytics
3. Customize severity scoring
4. Add more data sources
5. Deploy to production

See full README.md for details!
