import React from 'react';
import { MapPin, List, Cpu, Bell, Activity, Settings } from 'lucide-react';

const items = [
  { id: 'map', icon: MapPin, label: 'Map' },
  { id: 'feed', icon: List, label: 'Feed' },
  { id: 'agent', icon: Cpu, label: 'Agent' },
  { id: 'alerts', icon: Bell, label: 'Alerts' },
  { id: 'chain', icon: Activity, label: 'Chain' },
  { id: 'settings', icon: Settings, label: 'Settings' }
];

const LeftRail = ({ active, onChange }) => {
  return (
    <div className="w-16 bg-[#06120b]/60 border-r border-green-700/10 flex flex-col items-center py-4 gap-3">
      {items.map(it => {
        const Icon = it.icon;
        const isActive = active === it.id;
        return (
          <button
            key={it.id}
            onClick={() => onChange(it.id)}
            className={`w-11 h-11 rounded-md flex items-center justify-center transition-all ${isActive ? 'bg-green-600/20 ring-1 ring-green-400/30' : 'hover:bg-white/2'}`}
            title={it.label}
          >
            <Icon size={18} className={`text-${isActive ? 'green-300' : 'gray-300'}`} />
          </button>
        );
      })}
    </div>
  );
};

export default LeftRail;
