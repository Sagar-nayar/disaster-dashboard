import axios from 'axios';

const API_BASE = '/api';

export async function fetchEvents(filters = {}) {
  try {
    const params = {};
    if (filters.type) params.type = filters.type;
    if (filters.severity) params.severity = filters.severity;
    if (filters.since) params.since = filters.since;

    const response = await axios.get(`${API_BASE}/events`, { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching events:', error);
    return { events: [], total: 0 };
  }
}

export async function fetchEventById(id) {
  try {
    const response = await axios.get(`${API_BASE}/events/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching event:', error);
    return null;
  }
}

export async function fetchStats() {
  try {
    const response = await axios.get(`${API_BASE}/events/stats/summary`);
    return response.data;
  } catch (error) {
    console.error('Error fetching stats:', error);
    return null;
  }
}

export async function queryAIAgent(query) {
  try {
    const response = await axios.post(`${API_BASE}/agent/query`, {
      user_query: query
    });
    return response.data;
  } catch (error) {
    console.error('Error querying AI agent:', error);
    throw error;
  }
}
