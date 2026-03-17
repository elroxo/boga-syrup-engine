import { Syrup, Settings } from '../lib/supabase';

interface SyrupBarChartProps {
  syrups: Syrup[];
  settings: Settings | null;
}

export default function SyrupBarChart({ syrups, settings }: SyrupBarChartProps) {
  if (syrups.length === 0) return null;

  const maxLevel = Math.max(...syrups.map(s => s.current_level), 5);

  const getBarColor = (level: number) => {
    if (!settings) return 'bg-green-500';
    if (level <= settings.red_threshold) return 'bg-red-500';
    if (level <= settings.yellow_threshold) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getTextColor = (level: number) => {
    if (!settings) return 'text-green-600';
    if (level <= settings.red_threshold) return 'text-red-600';
    if (level <= settings.yellow_threshold) return 'text-yellow-600';
    return 'text-green-600';
  };

  return (
    <div className="bg-zinc-800 rounded-lg shadow-md p-3 md:p-4">
      <h3 className="text-base md:text-lg font-semibold text-white mb-3">Syrup Levels Overview</h3>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
        {syrups.map((syrup) => (
          <div key={syrup.id} className="bg-gradient-to-b from-zinc-700 to-zinc-800 rounded-lg border border-zinc-600 p-2 hover:shadow-lg hover:shadow-blue-500/20 transition-all">
            <div className="flex flex-col">
              <div className="w-full bg-zinc-900 rounded relative h-16 sm:h-20 flex flex-col justify-end overflow-hidden mb-1.5">
                <div
                  className={`w-full rounded transition-all duration-500 ${getBarColor(
                    syrup.current_level
                  )} relative`}
                  style={{
                    height: `${Math.max((syrup.current_level / maxLevel) * 100, 10)}%`,
                  }}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white drop-shadow">
                      {syrup.current_level.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-center">
                <p className="text-[10px] sm:text-xs font-semibold text-white truncate leading-tight">
                  {syrup.name}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-center items-center flex-wrap gap-3 text-[10px] sm:text-xs">
        <div className="flex items-center space-x-1">
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-green-500 rounded"></div>
          <span className="text-gray-300">Normal</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-yellow-500 rounded"></div>
          <span className="text-gray-300">Low</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-red-500 rounded"></div>
          <span className="text-gray-300">Critical</span>
        </div>
      </div>
    </div>
  );
}
