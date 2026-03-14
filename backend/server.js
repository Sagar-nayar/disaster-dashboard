const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection, initializeIndex } = require('./config/elasticsearch');
const eventsRouter = require('./routes/events');
const agentRouter = require('./routes/agent');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));
app.use(express.json());

// Routes
app.use('/api/events', eventsRouter);
app.use('/api/agent', agentRouter);

// Health check
app.get('/api/health', async (req, res) => {
  const esConnected = await testConnection();
  res.json({
    status: 'ok',
    elasticsearch: esConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Initialize and start server
async function startServer() {
  try {
    console.log('Testing Elasticsearch connection...');
    const connected = await testConnection();
    
    if (!connected) {
      console.warn('Warning: Elasticsearch is not connected. Some features may not work.');
    } else {
      console.log('Initializing Elasticsearch index...');
      await initializeIndex();
    }

    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 API endpoints available at http://localhost:${PORT}/api`);
      console.log(`🏥 Health check: http://localhost:${PORT}/api/health\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
