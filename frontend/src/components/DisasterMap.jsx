import { useState, useEffect, useRef, useMemo } from 'react';
import Map, { Popup, Layer, Source } from 'react-map-gl';
import { Flame, Waves, Wind, Mountain, AlertTriangle } from 'lucide-react';

const MAPBOX_TOKEN ="pk.eyJ1Ijoicml6d2FuNzAiLCJhIjoiY21tcDM0bjBsMGttMzJvb200bXVtNjFsNiJ9.Qqtit07MciBxNi1sMO7ULw"; // Replace with your token

const DisasterMap = ({ events, selectedEvent, onSelectEvent }) => {
  const [viewState, setViewState] = useState({
    longitude: 0,
    latitude: 20,
    zoom: 2
  });
  const mapRef = useRef(null);
  const [popupInfo, setPopupInfo] = useState(null);
  const [showImpactZones, setShowImpactZones] = useState(true);
  const [activeTypes, setActiveTypes] = useState({
    earthquake: true,
    wildfire: true,
    flood: true,
    cyclone: true
  });
  const [pulse, setPulse] = useState(0);

  const getDisasterIcon = (type) => {
    const iconProps = { size: 20, className: 'text-white' };
    switch (type) {
      case 'earthquake':
        return <AlertTriangle {...iconProps} />;
      case 'wildfire':
        return <Flame {...iconProps} />;
      case 'flood':
        return <Waves {...iconProps} />;
      case 'cyclone':
      case 'storm':
        return <Wind {...iconProps} />;
      case 'volcano':
        return <Mountain {...iconProps} />;
      default:
        return <AlertTriangle {...iconProps} />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical':
        return '#dc2626';
      case 'High':
        return '#ea580c';
      case 'Medium':
        return '#f59e0b';
      case 'Low':
        return '#10b981';
      default:
        return '#6b7280';
    }
  };

  const handleMarkerClick = (event) => {
    setPopupInfo(event);
    onSelectEvent(event);
  };

  // Create GeoJSON for impact zones
  const impactZonesGeoJSON = {
    type: 'FeatureCollection',
    features: events
      .filter(e => e.location && e.impact_radius_km)
      .map(event => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [event.location.lon, event.location.lat]
        },
        properties: {
          radius: event.impact_radius_km * 1000, // Convert to meters
          severity: event.severity_label,
          color: getSeverityColor(event.severity_label)
        }
      }))
  };

  // GeoJSON for heatmap (all events)
  const disastersGeoJSON = useMemo(() => ({
    type: 'FeatureCollection',
    features: events
      .filter(e => e.location && activeTypes[e.disaster_type || e.disasterType || ''])
      .map(e => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [e.location.lon, e.location.lat]
        },
        properties: {
          severity: (typeof e.severity_score === 'number' ? e.severity_score : (e.severity || 0)),
          disaster_type: e.disaster_type,
          event_id: e.event_id
        }
      }))
  }), [events, activeTypes]);

  // GeoJSON for earthquake waves
  const quakesGeoJSON = useMemo(() => ({
    type: 'FeatureCollection',
    features: events
      .filter(e => (e.disaster_type === 'earthquake' || e.disasterType === 'earthquake') && e.location)
      .map(e => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [e.location.lon, e.location.lat] },
        properties: { severity: e.severity_score || 0, event_id: e.event_id }
      }))
  }), [events]);

  // Simple pulse animation: update `pulse` and set paint property if map is ready
  useEffect(() => {
    const id = setInterval(() => setPulse(p => (p + 1) % 8), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      const map = mapRef.current?.getMap && mapRef.current.getMap();
      if (!map) return;
      // update circle radius base on pulse to create a subtle pulsing effect
      const extra = pulse * 1.5;
      const radiusExpression = [
        'interpolate',
        ['linear'],
        ['get', 'severity'],
        0, 5 + extra,
        100, 30 + extra
      ];
      map.setPaintProperty('quake-waves', 'circle-radius', radiusExpression);
    } catch (e) {
      // ignore if map not ready yet
    }
  }, [pulse]);

  // Cluster click and unclustered click handlers
  useEffect(() => {
    const map = mapRef.current?.getMap && mapRef.current.getMap();
    if (!map) return;

    const onClusterClick = (e) => {
      const features = map.queryRenderedFeatures(e.point, { layers: ['clusters-layer'] });
      if (!features.length) return;
      const clusterId = features[0].properties.cluster_id;
      // get zoom for expansion
      map.getSource('clusters').getClusterExpansionZoom(clusterId, (err, zoom) => {
        if (err) return;
        map.easeTo({ center: features[0].geometry.coordinates, zoom });
      });
    };

    const onUnclusteredClick = (e) => {
      const features = map.queryRenderedFeatures(e.point, { layers: ['unclustered-point'] });
      if (!features.length) return;
      const props = features[0].properties || {};
      const eventId = props.event_id;
      if (!eventId) return;
      const ev = events.find(x => x.event_id === eventId);
      if (ev) {
        setPopupInfo(ev);
        onSelectEvent(ev);
      }
    };

    map.on('click', 'clusters-layer', onClusterClick);
    map.on('click', 'unclustered-point', onUnclusteredClick);

    // change cursor on hover
    map.on('mouseenter', 'clusters-layer', () => map.getCanvas().style.cursor = 'pointer');
    map.on('mouseleave', 'clusters-layer', () => map.getCanvas().style.cursor = '');

    map.on('mouseenter', 'unclustered-point', () => map.getCanvas().style.cursor = 'pointer');
    map.on('mouseleave', 'unclustered-point', () => map.getCanvas().style.cursor = '');

    return () => {
      try {
        map.off('click', 'clusters-layer', onClusterClick);
        map.off('click', 'unclustered-point', onUnclusteredClick);
        map.off('mouseenter', 'clusters-layer');
        map.off('mouseleave', 'clusters-layer');
        map.off('mouseenter', 'unclustered-point');
        map.off('mouseleave', 'unclustered-point');
      } catch (e) {}
    };
  }, [events, onSelectEvent]);

  return (
    <div className="relative w-full h-full">
      {/* Map Controls */}
      <div className="absolute top-4 left-4 z-10 bg-gray-800 rounded-lg p-4 shadow-lg">
        <label className="flex items-center gap-3 cursor-pointer mb-3">
          <input
            type="checkbox"
            checked={showImpactZones}
            onChange={(e) => setShowImpactZones(e.target.checked)}
            className="w-5 h-5"
          />
          <span className="text-base text-white font-medium">Show Impact Zones</span>
        </label>

        <div className="flex flex-col gap-3">
          {/* Type toggles */}
          {['earthquake','wildfire','flood','cyclone'].map(type => (
            <button
              key={type}
              onClick={() => setActiveTypes(prev => ({ ...prev, [type]: !prev[type] }))}
              className={`px-3 py-2 text-sm rounded ${activeTypes[type] ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300'}`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <Map
        ref={mapRef}
        {...viewState}
        onMove={evt => setViewState(evt.viewState)}
        /* flat projection (mercator) for tactical monitoring */
        mapStyle="mapbox://styles/mapbox/dark-v11"
        mapboxAccessToken={MAPBOX_TOKEN}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Heatmap Source / Layer */}
          <Source id="disasters" type="geojson" data={disastersGeoJSON}>
          <Layer
            id="heatmap"
            type="heatmap"
            paint={{
              'heatmap-weight': ['interpolate', ['linear'], ['get', 'severity'], 0, 0, 100, 1],
              'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 0.5, 9, 2],
              'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 10, 9, 50],
              'heatmap-color': [
                'interpolate',
                ['linear'],
                ['heatmap-density'],
                0, 'rgba(33,150,243,0)',
                0.2, 'royalblue',
                0.4, 'cyan',
                0.6, 'yellow',
                0.8, 'orange',
                1, 'red'
              ]
            }}
          />
        </Source>

        {/* Clustering source & layers */}
        <Source
          id="clusters"
          type="geojson"
          data={disastersGeoJSON}
          cluster={true}
          clusterRadius={50}
          clusterMaxZoom={14}
          clusterProperties={{
            // sumSeverity will accumulate the severity score for features in the cluster
            sumSeverity: ['+', ['get', 'severity']]
          }}
        >
          <Layer
            id="clusters-layer"
            type="circle"
            filter={["has", "point_count"]}
            paint={{
              // color and radius by average severity inside the cluster
              'circle-color': [
                'interpolate',
                ['linear'],
                ['/', ['get', 'sumSeverity'], ['get', 'point_count']],
                0, '#10b981',
                2, '#f59e0b',
                4, '#ea580c',
                6, '#dc2626'
              ],
              'circle-radius': [
                'interpolate',
                ['linear'],
                ['/', ['get', 'sumSeverity'], ['get', 'point_count']],
                0, 15,
                2, 24,
                5, 36,
                8, 50
              ],
              'circle-opacity': 0.75,
              'circle-stroke-width': 1,
              'circle-stroke-color': 'rgba(255,255,255,0.06)'
            }}
          />

          <Layer
            id="cluster-count"
            type="symbol"
            filter={["has", "point_count"]}
            layout={{
              'text-field': '{point_count_abbreviated}',
              'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
              'text-size': 14
            }}
            paint={{ 'text-color': '#001114' }}
          />

          <Layer
            id="unclustered-point"
            type="circle"
            filter={["!has", "point_count"]}
            paint={{
              'circle-radius': [
                'interpolate', ['linear'], ['get', 'severity'], 0, 6, 100, 28
              ],
              'circle-color': [
                'interpolate', ['linear'], ['get', 'severity'],
                0, '#10b981',
                30, '#f59e0b',
                60, '#ea580c',
                80, '#dc2626'
              ],
              'circle-opacity': 0.9,
              'circle-stroke-color': 'rgba(255,255,255,0.06)',
              'circle-stroke-width': 1
            }}
          />
        </Source>

        {/* Earthquake wave circles */}
        <Source id="quakes" type="geojson" data={quakesGeoJSON}>
          <Layer
            id="quake-waves"
            type="circle"
            paint={{
              'circle-radius': [
                'interpolate',
                ['linear'],
                ['get', 'severity'],
                0, 5,
                100, 30
              ],
              'circle-color': '#ff4d4d',
              'circle-opacity': 0.35,
              'circle-blur': 0.8,
              'circle-stroke-color': '#ff4d4d',
              'circle-stroke-width': 1
            }}
          />
        </Source>
        {/* Impact Zones */}
        {showImpactZones && (
          <Source type="geojson" data={impactZonesGeoJSON}>
            <Layer
              id="impact-zones"
              type="circle"
              paint={{
                'circle-radius': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  0, ['/', ['get', 'radius'], 100000],
                  10, ['/', ['get', 'radius'], 1000]
                ],
                'circle-color': ['get', 'color'],
                'circle-opacity': 0.2,
                'circle-stroke-width': 2,
                'circle-stroke-color': ['get', 'color'],
                'circle-stroke-opacity': 0.6
              }}
            />
          </Source>
        )}

        {/* Note: markers rendered via cluster/unclustered layers above. */}

        {/* Popup */}
        {popupInfo && (
          <Popup
            longitude={popupInfo.location.lon}
            latitude={popupInfo.location.lat}
            anchor="bottom"
            onClose={() => setPopupInfo(null)}
            closeOnClick={false}
          >
            <div className="p-2 min-w-[250px]">
              <h3 className="font-bold text-lg mb-2">{popupInfo.title}</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Type:</span>
                  <span className="capitalize">{popupInfo.disaster_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Severity:</span>
                  <span
                    className="font-semibold"
                    style={{ color: getSeverityColor(popupInfo.severity_label) }}
                  >
                    {popupInfo.severity_label}
                  </span>
                </div>
                {popupInfo.magnitude && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Magnitude:</span>
                    <span>{popupInfo.magnitude.toFixed(1)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-400">Location:</span>
                  <span className="text-right">{popupInfo.region || popupInfo.country}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Time:</span>
                  <span>{new Date(popupInfo.timestamp).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </Popup>
        )}
      </Map>

      {/* Legend */}
      <div className="absolute bottom-4 right-4 bg-gray-800 rounded-lg p-4 shadow-lg">
        <h4 className="font-semibold mb-2 text-base">Severity</h4>
        <div className="space-y-2">
          {['Critical', 'High', 'Medium', 'Low'].map(severity => (
            <div key={severity} className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: getSeverityColor(severity) }}
              />
              <span className="text-sm">{severity}</span>
            </div>
          ))}
        </div>
      </div>
      {/* Timeline (last 24h) */}
      <div className="absolute bottom-4 left-4 bg-gray-900/90 text-white rounded-lg p-4 shadow-lg w-72">
        <div className="text-base text-gray-300 mb-2">Events (last 24h)</div>
        {(() => {
          // build hourly buckets for last 24 hours
          const now = Date.now();
          const hours = Array.from({ length: 24 }, (_, i) => ({
            hour: i,
            ts: now - (23 - i) * 3600 * 1000,
            count: 0
          }));
          events.forEach(e => {
            const t = new Date(e.timestamp).getTime();
            const diffH = Math.floor((t - (now - 24 * 3600 * 1000)) / (3600 * 1000));
            if (diffH >= 0 && diffH < 24) {
              hours[diffH].count += 1;
            }
          });
          const max = Math.max(...hours.map(h => h.count), 1);
          // simple sparkline using SVG
          const points = hours.map((h, idx) => `${(idx / 23) * 100},${100 - (h.count / max) * 100}`).join(' ');
          return (
            <svg viewBox="0 0 100 100" className="w-full h-20">
              <polyline fill="none" stroke="#ff4d4d" strokeWidth="2" points={points} />
            </svg>
          );
        })()}
      </div>
    </div>
  );
};

export default DisasterMap;
