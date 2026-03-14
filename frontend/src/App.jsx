import { useState, useEffect } from 'react';
import DisasterMap from './components/DisasterMap';
import EventFeed from './components/EventFeed';
import Filters from './components/Filters';
import SignalChain from './components/SignalChain';
import Stats from './components/Stats';
import AIOrb from './components/AIOrb';
import { fetchEvents } from './api/events';

function App() {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filters, setFilters] = useState({
    type: '',
    severity: '',
    since: '24h'
  });
  const [activeTab, setActiveTab] = useState('map'); // 'map' or 'timeline'
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const [showStats, setShowStats] = useState(true);

  // Fetch events on mount and when filters change
  useEffect(() => {
    loadEvents();
    // Refresh every 5 minutes
    const interval = setInterval(loadEvents, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [filters]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await fetchEvents(filters);
      setEvents(data.events || []);
      setFilteredEvents(data.events || []);
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex bg-[#030806] text-white dashboard-shell">
      {/* Left Rail removed to create a wider main workspace */}

      {/* Center Map area */}
      <div className="flex-1 relative">
        {/* Top thin HUD */}
        <div className="absolute left-0 right-0 top-0 z-30 px-4 py-2 flex items-center justify-between gap-4 bg-[#05110a]/60 border-b border-green-600/8 backdrop-filter backdrop-blur-lg">
          <div className="flex items-center gap-4">
            <div className="font-mono text-base tracking-widest text-green-200">GMAP</div>
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveTab('map')} className={`px-3 py-1 text-sm rounded ${activeTab==='map' ? 'bg-green-600/20 text-green-100' : 'text-gray-300'}`}>Map</button>
              <button onClick={() => setActiveTab('chain')} className={`px-3 py-1 text-sm rounded ${activeTab==='chain' ? 'bg-green-600/20 text-green-100' : 'text-gray-300'}`}>Chain</button>
            </div>
            <div className="flex gap-3 items-center">
              <div className="hud-chip">ACTIVE <span className="hud-value">{events.length}</span></div>
              <div className="hud-chip">CRITICAL <span className="hud-value">{events.filter(e=>e.severity_label==='Critical').length}</span></div>
              <div className="hud-chip">AVG <span className="hud-value">{(events.reduce((s,e)=>s+(e.severity_score||0),0)/Math.max(1,events.length)).toFixed(1)}</span></div>
              <div className="hud-chip">COUNTRIES <span className="hud-value">{new Set(events.flatMap(e => (e.country||'').split(',').map(c=>c.trim()).filter(Boolean))).size}</span></div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-green-200">
            <div className="opacity-80">Last sync: {new Date().toUTCString().split(' ')[4]}</div>
            <div className="text-gray-400">|</div>
            <div className="px-2 py-1 text-xs uppercase text-green-100 bg-[#062015]/30 rounded">Globe</div>
          </div>
        </div>

        {/* Map or SignalChain */}
        <div className="absolute inset-0">
          {activeTab === 'map' ? (
            <DisasterMap
              events={filteredEvents}
              selectedEvent={selectedEvent}
              onSelectEvent={setSelectedEvent}
            />
          ) : (
            <SignalChain events={filteredEvents} />
          )}
        </div>

        {/* Bottom ticker removed for now (static UI preferred) */}
      </div>

      {/* Right slim rail */}
      <div className="w-72 flex-shrink-0 bg-[#06120b]/50 border-l border-green-700/6 p-3 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-semibold uppercase text-green-200">Crisis Agent</div>
          <div className="flex gap-2">
            <button onClick={() => setShowFilters(s => !s)} className="text-xs px-2 py-1 bg-transparent border border-green-700/20 rounded">Filters</button>
            <button onClick={() => setShowStats(s => !s)} className="text-xs px-2 py-1 bg-transparent border border-green-700/20 rounded">Stats</button>
          </div>
        </div>

        {showFilters && (
          <div className="mb-3">
            <Filters filters={filters} setFilters={setFilters} />
          </div>
        )}

        {showStats && (
          <div className="mb-3">
            <Stats events={events} />
          </div>
        )}

        <div className="mt-auto text-xs text-gray-400">AI orb available at bottom-right</div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 flex items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="text-lg">Loading disaster data...</span>
          </div>
        </div>
      )}
        {/* Bottom ticker removed per request */}
      
  {/* Floating AI Orb */}
  <AIOrb />
    </div>
  );
}

export default App;
