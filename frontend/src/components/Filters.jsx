const Filters = ({ filters, setFilters }) => {
  return (
    <div className="p-4 border-t border-b border-gray-700">
  <h3 className="font-semibold mb-3 text-base text-gray-300">Filters</h3>
      
      <div className="space-y-3">
        {/* Disaster Type */}
        <div>
          <label className="block text-sm text-gray-400 mb-1">Disaster Type</label>
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="w-full bg-gray-700 text-white text-base rounded px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="earthquake">Earthquake</option>
            <option value="wildfire">Wildfire</option>
            <option value="flood">Flood</option>
            <option value="cyclone">Cyclone</option>
            <option value="storm">Storm</option>
            <option value="volcano">Volcano</option>
          </select>
        </div>

        {/* Severity */}
        <div>
          <label className="block text-sm text-gray-400 mb-1">Severity</label>
          <select
            value={filters.severity}
            onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
            className="w-full bg-gray-700 text-white text-base rounded px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
          >
            <option value="">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Time Range */}
        <div>
          <label className="block text-sm text-gray-400 mb-1">Time Range</label>
          <select
            value={filters.since}
            onChange={(e) => setFilters({ ...filters, since: e.target.value })}
            className="w-full bg-gray-700 text-white text-base rounded px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
          >
            <option value="1h">Last Hour</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>

        {/* Reset Button */}
        <button
          onClick={() => setFilters({ type: '', severity: '', since: '24h' })}
          className="w-full bg-gray-600 hover:bg-gray-500 text-white text-base font-medium py-3 px-4 rounded transition-colors"
        >
          Reset Filters
        </button>
      </div>
    </div>
  );
};

export default Filters;
