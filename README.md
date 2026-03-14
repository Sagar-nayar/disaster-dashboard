# 🌍 Global Disaster Intelligence Dashboard

A real-time disaster monitoring system built for UNIHACK, powered by Elasticsearch. This application visualizes natural disasters from multiple global data sources on an interactive map with AI-powered intelligence analysis.

## 🎯 Features

### Core Features
- **Real-time Disaster Monitoring**: Live data from USGS (earthquakes), NASA FIRMS (wildfires), and GDACS (global disasters)
- **Interactive World Map**: Visualize disasters with severity-coded markers and impact zones
- **AI Disaster Intelligence Agent**: Ask questions about disasters using natural language
- **Signal Chain Timeline**: Chronological intelligence feed of disaster events
- **Advanced Filtering**: Filter by disaster type, severity, and time range
- **News Integration**: Related news articles for major events
- **Elasticsearch-Powered**: Fast geospatial queries and analytics

### Elasticsearch Features Demonstrated
- ✅ Geospatial indexing (`geo_point` and `geo_shape`)
- ✅ Ingest pipelines for data normalization
- ✅ Full-text search across disaster events
- ✅ Aggregations for statistics
- ✅ Real-time indexing and querying
- ✅ Kibana dashboards (optional)

## 🏗️ Architecture

```
disaster-dashboard/
├── backend/                 # Node.js + Express API
│   ├── config/             # Elasticsearch configuration
│   ├── routes/             # API endpoints
│   ├── services/           # Data ingestion services
│   │   ├── ingestion/      # USGS, FIRMS, GDACS fetchers
│   │   └── utils/          # Severity calculator, news enricher
│   └── server.js           # Main server
├── frontend/               # React + Vite
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── api/            # API client
│   │   └── App.jsx         # Main app
│   └── package.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Elasticsearch 8.x running locally or remotely
- (Optional) Mapbox API token for maps
- (Optional) OpenAI API key for AI agent
- (Optional) NewsAPI key for news enrichment
- (Optional) NASA FIRMS API key for wildfire data

### 1. Install Elasticsearch

**Using Docker:**
```bash
docker run -d \
  --name elasticsearch \
  -p 9200:9200 \
  -e "discovery.type=single-node" \
  -e "xpack.security.enabled=false" \
  docker.elastic.co/elasticsearch/elasticsearch:8.11.0
```

**Or download from:** https://www.elastic.co/downloads/elasticsearch

### 2. Clone and Install

```bash
cd disaster-dashboard

# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Configure Environment

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Elasticsearch
ELASTICSEARCH_NODE=http://localhost:9200
ELASTICSEARCH_USERNAME=elastic
ELASTICSEARCH_PASSWORD=changeme

# API Keys (optional but recommended)
NASA_FIRMS_API_KEY=your_key_here
NEWS_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here

# Server
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

**Get API Keys:**
- NASA FIRMS: https://firms.modaps.eosdis.nasa.gov/api/
- NewsAPI: https://newsapi.org/
- OpenAI: https://platform.openai.com/api-keys
- Mapbox: https://www.mapbox.com/ (update in `frontend/src/components/DisasterMap.jsx`)

### 4. Initialize Elasticsearch

The Elasticsearch index will be created automatically when you start the server. To manually initialize:

```bash
node backend/config/elasticsearch.js
```

### 5. Ingest Initial Data

Fetch disaster data from all sources:

```bash
npm run ingest
```

This will:
- Fetch earthquakes from USGS
- Fetch wildfires from NASA FIRMS (if API key provided)
- Fetch disasters from GDACS
- Calculate severity scores
- Enrich with news articles
- Index everything to Elasticsearch

### 6. Start the Application

**Development mode (runs both backend and frontend):**
```bash
npm run dev
```

**Or run separately:**

Terminal 1 - Backend:
```bash
npm run server
```

Terminal 2 - Frontend:
```bash
npm run client
```

### 7. Access the Dashboard

Open your browser to:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001/api
- **Health Check**: http://localhost:3001/api/health

## Demo (no tools required)

If you want others to view the UI without installing or running services, there's a static demo included in the `demo/` folder. The demo intercepts API calls and uses mocked data so no backend or Elasticsearch is needed.

- Open `demo/index.html` directly in a modern browser, or deploy the `demo/` folder to GitHub Pages / Netlify for a public demo.
- See `demo/README.md` for local hosting alternatives and details.

## 📊 API Endpoints

### Events
- `GET /api/events` - Get all events (with filters)
  - Query params: `type`, `severity`, `since`, `limit`
- `GET /api/events/:id` - Get single event
- `GET /api/events/stats/summary` - Get statistics
- `GET /api/events/geo/bounds` - Get events in geographic bounds

### AI Agent
- `POST /api/agent/query` - Query the AI agent
  - Body: `{ "user_query": "your question" }`

### Health
- `GET /api/health` - Check system health

## 🔄 Data Ingestion

### Manual Ingestion
```bash
npm run ingest
```

### Automated Ingestion
Set up a cron job to run ingestion every 10 minutes:

```bash
# Add to crontab
*/10 * * * * cd /path/to/disaster-dashboard && npm run ingest
```

Or use the built-in scheduler (add to `backend/server.js`):

```javascript
const cron = require('node-cron');
const { runIngestion } = require('./services/ingestion/runIngestion');

// Run every 10 minutes
cron.schedule('*/10 * * * *', () => {
  console.log('Running scheduled ingestion...');
  runIngestion().catch(console.error);
});
```

## 🗺️ Kibana Dashboards (Optional)

### 1. Install Kibana

```bash
docker run -d \
  --name kibana \
  --link elasticsearch:elasticsearch \
  -p 5601:5601 \
  docker.elastic.co/kibana/kibana:8.11.0
```

### 2. Access Kibana

Open http://localhost:5601

### 3. Create Visualizations

1. Go to **Management** → **Index Patterns**
2. Create pattern: `disaster-events`
3. Go to **Visualize** → **Create visualization**

**Suggested visualizations:**
- **Map**: Disaster locations with severity heatmap
- **Pie Chart**: Events by disaster type
- **Bar Chart**: Events by severity level
- **Line Chart**: Events over time
- **Data Table**: Recent high-severity events

### 4. Create Dashboard

Combine visualizations into a dashboard for monitoring.

## 🎨 Customization

### Add New Disaster Sources

1. Create a new service in `backend/services/ingestion/`
2. Implement data fetching and normalization
3. Add to `runIngestion.js`

Example:

```javascript
// backend/services/ingestion/customService.js
async function fetchCustomDisasters() {
  // Fetch from your API
  // Normalize to standard format
  // Return events array
}

module.exports = { fetchCustomDisasters };
```

### Modify Severity Scoring

Edit `backend/services/utils/severityCalculator.js` to adjust scoring logic.

### Customize Map Style

In `frontend/src/components/DisasterMap.jsx`, change:

```javascript
mapStyle="mapbox://styles/mapbox/dark-v11"
```

Options: `dark-v11`, `light-v11`, `streets-v12`, `satellite-v9`

## 🐛 Troubleshooting

### Elasticsearch Connection Failed
- Ensure Elasticsearch is running: `curl http://localhost:9200`
- Check credentials in `.env`
- Disable security if needed: `-e "xpack.security.enabled=false"`

### No Events Showing
- Run ingestion: `npm run ingest`
- Check Elasticsearch has data: `curl http://localhost:9200/disaster-events/_count`
- Check browser console for errors

### Map Not Loading
- Add Mapbox token in `frontend/src/components/DisasterMap.jsx`
- Or use Leaflet as alternative (already in dependencies)

### AI Agent Not Working
- Add OpenAI API key to `.env`
- Agent will work without AI using fallback summaries

## 📝 Development Notes

### Tech Stack
- **Backend**: Node.js, Express, Elasticsearch Client
- **Frontend**: React, Vite, TailwindCSS, Mapbox GL JS
- **Data Sources**: USGS, NASA FIRMS, GDACS
- **AI**: OpenAI GPT-3.5

### Key Files
- `backend/config/elasticsearch.js` - ES configuration and index mapping
- `backend/services/ingestion/runIngestion.js` - Main ingestion orchestrator
- `frontend/src/App.jsx` - Main React component
- `frontend/src/components/DisasterMap.jsx` - Map visualization

## 🏆 Hackathon Highlights

This project demonstrates:
1. **Elasticsearch Integration**: Full use of ES features (geo queries, pipelines, aggregations)
2. **Real-time Data**: Live disaster monitoring from multiple sources
3. **AI/ML**: Intelligent query processing and event analysis
4. **User Experience**: Clean, intuitive dashboard interface
5. **Scalability**: Designed to handle thousands of events
6. **Innovation**: Unique "Signal Chain" timeline view

## 👥 Team

- RizzBizz [MEOW]
- erebus1707 [DUCA]
- Garry [DUCA]

## 🙏 Acknowledgments

- Elastic for sponsoring UNIHACK
- USGS for earthquake data
- NASA FIRMS for wildfire data
- GDACS for global disaster alerts

---

**Built with ❤️ for UNIHACK**
