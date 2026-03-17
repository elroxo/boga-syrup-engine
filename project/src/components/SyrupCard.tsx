import { Syrup, Settings } from '../lib/supabase';
import { Droplet, AlertTriangle } from 'lucide-react';

interface SyrupCardProps {
  syrup: Syrup;
  settings: Settings | null;
  onClick: () => void;
}

export default function SyrupCard({ syrup, settings, onClick }: SyrupCardProps) {
  const getLevelStatus = () => {
    if (!settings) return 'normal';
    if (syrup.current_level <= settings.red_threshold) return 'critical';
    if (syrup.current_level <= settings.yellow_threshold) return 'warning';
    return 'normal';
  };

  const status = getLevelStatus();

  const getStatusColors = () => {
    switch (status) {
      case 'critical':
        return {
          border: 'border-red-500',
          bg: 'bg-red-500/10',
          text: 'text-red-400',
          badge: 'bg-red-500/20 text-red-300',
        };
      case 'warning':
        return {
          border: 'border-yellow-400',
          bg: 'bg-yellow-400/10',
          text: 'text-yellow-400',
          badge: 'bg-yellow-400/20 text-yellow-300',
        };
      default:
        return {
          border: 'border-green-500',
          bg: 'bg-green-500/10',
          text: 'text-green-400',
          badge: 'bg-green-500/20 text-green-300',
        };
    }
  };

  const colors = getStatusColors();

  return (
    <button
      onClick={onClick}
      className={`w-full bg-zinc-800 rounded-lg shadow-md hover:shadow-xl hover:shadow-blue-500/20 transition-all duration-200 border-2 ${colors.border} overflow-hidden text-left group`}
    >
      <div className={`${colors.bg} p-4 border-b ${colors.border}`}>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-2 flex-1">
            <Droplet className={`w-5 h-5 ${colors.text}`} />
            <h3 className="font-semibold text-white text-lg truncate">{syrup.name}</h3>
          </div>
          {status !== 'normal' && (
            <AlertTriangle className={`w-5 h-5 ${colors.text} flex-shrink-0 ml-2`} />
          )}
        </div>
      </div>

      <div className="p-4">
        <div className="space-y-3">
          <div>
            <div className="flex justify-between items-baseline mb-2">
              <span className="text-sm text-gray-400">Current Level</span>
              <span className={`text-2xl font-bold ${colors.text}`}>
                {syrup.current_level.toFixed(1)}
              </span>
            </div>
            <div className="w-full bg-zinc-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-500 ${
                  status === 'critical'
                    ? 'bg-red-500'
                    : status === 'warning'
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}
                style={{
                  width: `${Math.min(
                    (syrup.current_level / (settings?.yellow_threshold || 5) / 2) * 100,
                    100
                  )}%`,
                }}
              ></div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{settings?.measurement_unit || 'liters'}</span>
            <span
              className={`px-2 py-1 rounded-full font-medium ${colors.badge}`}
            >
              {status === 'critical' ? 'Critical' : status === 'warning' ? 'Low' : 'Normal'}
            </span>
          </div>

          {syrup.last_update_notes && (
            <div className="pt-2 border-t border-zinc-700">
              <p className="text-xs text-gray-400 line-clamp-2">{syrup.last_update_notes}</p>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="text-sm text-blue-400 font-medium group-hover:text-blue-300">
          Click for details →
        </div>
      </div>
    </button>
  );
}
