import { TrendingUp, AlertCircle, Activity } from 'lucide-react';

const Stats = ({ events }) => {
  const criticalCount = events.filter(e => e.severity_label === 'Critical').length;
  const highCount = events.filter(e => e.severity_label === 'High').length;
  const avgSeverity = events.length > 0
    ? (events.reduce((sum, e) => sum + (e.severity_score || 0), 0) / events.length).toFixed(1)
    : 0;

  return (
    <div className="p-4 border-b border-gray-700">
      <h3 className="font-semibold mb-3 text-base text-gray-300">Statistics (24h)</h3>
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <Activity size={16} className="text-blue-400" />
            <span className="text-sm text-gray-400">Total</span>
          </div>
          <div className="text-3xl font-bold">{events.length}</div>
        </div>
        <div className="bg-gray-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle size={16} className="text-red-400" />
            <span className="text-sm text-gray-400">Critical</span>
          </div>
          <div className="text-3xl font-bold text-red-400">{criticalCount}</div>
        </div>
        <div className="bg-gray-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp size={16} className="text-yellow-400" />
            <span className="text-sm text-gray-400">Avg</span>
          </div>
          <div className="text-3xl font-bold">{avgSeverity}</div>
        </div>
      </div>
    </div>
  );
};

export default Stats;
