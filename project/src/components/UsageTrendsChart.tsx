import { Syrup, UsageLog, Settings } from '../lib/supabase';

interface UsageTrendsChartProps {
  logs: UsageLog[];
  syrups: Syrup[];
  settings: Settings | null;
}

export default function UsageTrendsChart({ logs, syrups, settings }: UsageTrendsChartProps) {
  const syrupMap = new Map(syrups.map((s) => [s.id, s]));

  const groupedByDate = logs.reduce((acc, log) => {
    const date = new Date(log.logged_at).toLocaleDateString();
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(log);
    return acc;
  }, {} as Record<string, UsageLog[]>);

  const dates = Object.keys(groupedByDate).sort();
  const maxUsage = Math.max(
    ...Object.values(groupedByDate).map((logs) =>
      logs.reduce((sum, log) => sum + log.amount_used, 0)
    ),
    1
  );

  const colorPalette = [
    'bg-amber-500',
    'bg-orange-500',
    'bg-red-500',
    'bg-pink-500',
    'bg-purple-500',
    'bg-blue-500',
    'bg-cyan-500',
    'bg-teal-500',
    'bg-green-500',
    'bg-lime-500',
  ];

  const syrupColors = new Map(
    Array.from(syrupMap.keys()).map((id, index) => [id, colorPalette[index % colorPalette.length]])
  );

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Usage Trends</h3>

      <div className="flex items-end space-x-2 h-64 overflow-x-auto pb-8">
        {dates.map((date) => {
          const dayLogs = groupedByDate[date];
          const totalUsage = dayLogs.reduce((sum, log) => sum + log.amount_used, 0);

          const syrupUsage = dayLogs.reduce((acc, log) => {
            if (!acc[log.syrup_id]) {
              acc[log.syrup_id] = 0;
            }
            acc[log.syrup_id] += log.amount_used;
            return acc;
          }, {} as Record<string, number>);

          return (
            <div key={date} className="flex flex-col items-center min-w-[60px]">
              <div className="w-full bg-zinc-900 rounded-t-lg relative h-full flex flex-col justify-end">
                {Object.entries(syrupUsage).map(([syrupId, usage], index) => {
                  const heightPercent = (usage / maxUsage) * 100;
                  const color = syrupColors.get(syrupId);
                  return (
                    <div
                      key={syrupId}
                      className={`w-full ${color} ${
                        index === Object.keys(syrupUsage).length - 1 ? 'rounded-t-lg' : ''
                      } transition-all duration-300 group relative`}
                      style={{ height: `${heightPercent}%` }}
                      title={`${syrupMap.get(syrupId)?.name}: ${usage.toFixed(1)} ${
                        settings?.measurement_unit || 'liters'
                      }`}
                    >
                      {usage > 0 && Object.keys(syrupUsage).length === 1 && (
                        <div className="text-xs font-semibold text-white text-center py-1">
                          {usage.toFixed(1)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 text-xs text-center text-gray-300 font-medium w-full">
                <div className="truncate">{new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                <div className="text-gray-400 text-[10px]">
                  {totalUsage.toFixed(1)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        {Array.from(syrupMap.entries()).map(([id, syrup]) => (
          <div key={id} className="flex items-center space-x-2">
            <div className={`w-4 h-4 ${syrupColors.get(id)} rounded`}></div>
            <span className="text-sm text-gray-300">{syrup.name}</span>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <h4 className="text-md font-semibold text-white mb-3">Recent Activity Log</h4>
        <div className="max-h-64 overflow-y-auto border border-zinc-700 rounded-lg">
          <table className="w-full">
            <thead className="bg-zinc-700 sticky top-0">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300">Date</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300">Syrup</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300">Used</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300">
                  Level After
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-700">
              {logs
                .slice()
                .reverse()
                .map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-700">
                    <td className="px-4 py-2 text-sm text-gray-300">
                      {new Date(log.logged_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-sm text-white font-medium">
                      {syrupMap.get(log.syrup_id)?.name || 'Unknown'}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-300">
                      {log.amount_used.toFixed(1)} {settings?.measurement_unit || 'liters'}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-300">
                      {log.level_after.toFixed(1)} {settings?.measurement_unit || 'liters'}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-400">{log.notes}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
