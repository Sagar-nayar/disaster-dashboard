import { formatDistanceToNow } from 'date-fns';
import { Flame, Waves, Wind, Mountain, AlertTriangle } from 'lucide-react';

const SignalChain = ({ events }) => {
  const sortedEvents = [...events].sort((a, b) => 
    new Date(b.timestamp) - new Date(a.timestamp)
  );

  const getIcon = (type) => {
    const props = { size: 20, className: 'text-white' };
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
      case 'Critical': return 'bg-red-600 border-red-500';
      case 'High': return 'bg-orange-600 border-orange-500';
      case 'Medium': return 'bg-yellow-600 border-yellow-500';
      case 'Low': return 'bg-green-600 border-green-500';
      default: return 'bg-gray-600 border-gray-500';
    }
  };

  return (
    <div className="h-full bg-gray-900 overflow-y-auto p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">
            Global Disaster Signal Chain
          </h2>
          <p className="text-gray-400">
            Chronological timeline of disaster events • {events.length} signals detected
          </p>
        </div>

        {/* Timeline */}
        <div className="relative">
          {/* Vertical Line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-700"></div>

          {/* Events */}
          <div className="space-y-6">
            {sortedEvents.map((event, index) => (
              <div key={event.event_id} className="relative pl-20">
                {/* Node */}
                <div
                  className={`absolute left-0 w-16 h-16 rounded-full border-4 flex items-center justify-center ${getSeverityColor(event.severity_label)}`}
                >
                  {getIcon(event.disaster_type)}
                </div>

                {/* Content Card */}
                <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          {event.disaster_type}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded font-semibold ${getSeverityColor(event.severity_label)}`}>
                          {event.severity_label}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-white mb-1">
                        {event.title}
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-400">
                        {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(event.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="text-xs text-gray-400 mb-1">Location</div>
                      <div className="text-sm text-white">
                        {event.region || event.country}
                      </div>
                    </div>
                    {event.magnitude && (
                      <div>
                        <div className="text-xs text-gray-400 mb-1">Magnitude</div>
                        <div className="text-sm text-white font-semibold">
                          {event.magnitude.toFixed(1)}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs text-gray-400 mb-1">Impact Radius</div>
                      <div className="text-sm text-white">
                        {event.impact_radius_km} km
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400 mb-1">Source</div>
                      <div className="text-sm text-white">
                        {event.source}
                      </div>
                    </div>
                  </div>

                  {event.description && (
                    <p className="text-sm text-gray-300 mb-4">
                      {event.description}
                    </p>
                  )}

                  {event.news_articles && event.news_articles.length > 0 && (
                    <div className="border-t border-gray-700 pt-4">
                      <div className="text-xs text-gray-400 mb-2">Related News</div>
                      <div className="space-y-2">
                        {event.news_articles.slice(0, 2).map((article, i) => (
                          <a
                            key={i}
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block bg-gray-700 hover:bg-gray-600 rounded p-3 transition-colors"
                          >
                            <div className="text-sm font-medium text-white mb-1">
                              {article.title}
                            </div>
                            <div className="text-xs text-gray-400">
                              {article.source} • {new Date(article.published_at).toLocaleDateString()}
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {events.length === 0 && (
          <div className="text-center py-12">
            <AlertTriangle size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400">No disaster events found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SignalChain;
