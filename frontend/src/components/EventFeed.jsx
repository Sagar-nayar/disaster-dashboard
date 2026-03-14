import { formatDistanceToNow } from 'date-fns';
import { Flame, Waves, Wind, Mountain, AlertTriangle } from 'lucide-react';

const EventFeed = ({ events, selectedEvent, onSelectEvent }) => {
  const getIcon = (type) => {
    const props = { size: 16 };
    switch (type) {
      case 'earthquake': return <AlertTriangle {...props} />;
      case 'wildfire': return <Flame {...props} />;
      case 'flood': return <Waves {...props} />;
      case 'cyclone':
      case 'storm': return <Wind {...props} />;
      case 'volcano': return <Mountain {...props} />;
      default: return <AlertTriangle {...props} />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical': return 'bg-red-600';
      case 'High': return 'bg-orange-600';
      case 'Medium': return 'bg-yellow-600';
      case 'Low': return 'bg-green-600';
      default: return 'bg-gray-600';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <h3 className="font-semibold mb-3 text-sm text-gray-300">
        Live Event Feed ({events.length})
      </h3>
      <div className="space-y-2">
        {events.map((event) => (
          <div
            key={event.event_id}
            onClick={() => onSelectEvent(event)}
            className={`p-3 rounded-lg cursor-pointer transition-colors ${
              selectedEvent?.event_id === event.event_id
                ? 'bg-blue-900 border border-blue-500'
                : 'bg-gray-700 hover:bg-gray-600'
            }`}
          >
            <div className="flex items-start gap-2">
              <div className={`p-1.5 rounded ${getSeverityColor(event.severity_label)}`}>
                {getIcon(event.disaster_type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold uppercase text-gray-300">
                    {event.disaster_type}
                  </span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${getSeverityColor(event.severity_label)}`}>
                    {event.severity_label}
                  </span>
                </div>
                <p className="text-sm font-medium text-white truncate">
                  {event.title}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {event.region || event.country} • {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventFeed;
