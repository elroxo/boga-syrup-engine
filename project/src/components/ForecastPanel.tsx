import { Syrup, UsageLog, Settings } from '../lib/supabase';
import { TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

interface ForecastPanelProps {
  syrups: Syrup[];
  usageLogs: UsageLog[];
  settings: Settings | null;
}

export default function ForecastPanel({ syrups, usageLogs, settings }: ForecastPanelProps) {
  const calculateForecast = (syrup: Syrup) => {
    const syrupLogs = usageLogs
      .filter((log) => log.syrup_id === syrup.id && log.amount_used > 0)
      .sort((a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime());

    if (syrupLogs.length < 2) {
      return {
        dailyAverage: 0,
        weeklyProjection: 0,
        daysUntilEmpty: Infinity,
        confidence: 'low',
      };
    }

    const now = new Date();
    const recentLogs = syrupLogs.filter((log) => {
      const logDate = new Date(log.logged_at);
      const daysAgo = (now.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24);
      return daysAgo <= 30;
    });

    if (recentLogs.length === 0) {
      return {
        dailyAverage: 0,
        weeklyProjection: 0,
        daysUntilEmpty: Infinity,
        confidence: 'low',
      };
    }

    const totalUsage = recentLogs.reduce((sum, log) => sum + log.amount_used, 0);

    const firstLog = new Date(recentLogs[0].logged_at);
    const lastLog = new Date(recentLogs[recentLogs.length - 1].logged_at);
    const daysCovered = Math.max(
      (lastLog.getTime() - firstLog.getTime()) / (1000 * 60 * 60 * 24),
      1
    );

    const dailyAverage = totalUsage / daysCovered;
    const weeklyProjection = dailyAverage * 7;
    const daysUntilEmpty = dailyAverage > 0 ? syrup.current_level / dailyAverage : Infinity;

    const confidence =
      recentLogs.length >= 10 ? 'high' : recentLogs.length >= 5 ? 'medium' : 'low';

    return {
      dailyAverage,
      weeklyProjection,
      daysUntilEmpty,
      confidence,
    };
  };

  const forecasts = syrups.map((syrup) => ({
    syrup,
    forecast: calculateForecast(syrup),
  }));

  const getForecastStatus = (daysUntilEmpty: number) => {
    if (daysUntilEmpty <= 7) return 'critical';
    if (daysUntilEmpty <= 14) return 'warning';
    return 'normal';
  };

  const getConfidenceBadge = (confidence: string) => {
    const colors = {
      high: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-gray-100 text-gray-800',
    };
    return colors[confidence as keyof typeof colors] || colors.low;
  };

  return (
    <div className="bg-zinc-800 rounded-lg shadow-md p-6 border border-zinc-700">
      <div className="flex items-center space-x-2 mb-6">
        <TrendingUp className="w-6 h-6 text-yellow-400" />
        <h3 className="text-xl font-bold text-white">Weekly Forecast</h3>
      </div>

      <p className="text-sm text-gray-400 mb-6">
        Projected syrup needs for the next 7 days based on historical usage patterns
      </p>

      {forecasts.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-400">No syrups available for forecasting</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {forecasts.map(({ syrup, forecast }) => {
            const status = getForecastStatus(forecast.daysUntilEmpty);
            const statusColors = {
              critical: 'border-red-500 bg-red-500/10',
              warning: 'border-yellow-400 bg-yellow-400/10',
              normal: 'border-green-500 bg-green-500/10',
            };

            return (
              <div
                key={syrup.id}
                className={`border-2 rounded-lg p-4 ${
                  statusColors[status as keyof typeof statusColors]
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-white text-lg">{syrup.name}</h4>
                  {status === 'critical' ? (
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  ) : status === 'warning' ? (
                    <AlertTriangle className="w-5 h-5 text-yellow-600" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Current Level:</span>
                    <span className="font-medium text-white">
                      {syrup.current_level.toFixed(1)} {settings?.measurement_unit || 'liters'}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Daily Average:</span>
                    <span className="font-medium text-white">
                      {forecast.dailyAverage.toFixed(2)} {settings?.measurement_unit || 'liters'}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Weekly Projection:</span>
                    <span className="font-medium text-yellow-400">
                      {forecast.weeklyProjection.toFixed(1)} {settings?.measurement_unit || 'liters'}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Days Until Empty:</span>
                    <span
                      className={`font-medium ${
                        status === 'critical'
                          ? 'text-red-600'
                          : status === 'warning'
                          ? 'text-yellow-600'
                          : 'text-green-600'
                      }`}
                    >
                      {forecast.daysUntilEmpty === Infinity
                        ? 'N/A'
                        : `~${Math.floor(forecast.daysUntilEmpty)} days`}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-zinc-700">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400">Confidence:</span>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${getConfidenceBadge(
                        forecast.confidence
                      )}`}
                    >
                      {forecast.confidence.toUpperCase()}
                    </span>
                  </div>
                </div>

                {status === 'critical' && (
                  <div className="mt-3 p-2 bg-red-500/20 border border-red-500 rounded text-xs text-red-300">
                    <strong>Action needed:</strong> Restock soon to avoid running out
                  </div>
                )}

                {status === 'warning' && (
                  <div className="mt-3 p-2 bg-yellow-400/20 border border-yellow-400 rounded text-xs text-yellow-300">
                    <strong>Monitor:</strong> Consider restocking within 2 weeks
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <h4 className="font-semibold text-blue-400 mb-2">About Forecasting</h4>
        <ul className="text-sm text-gray-300 space-y-1">
          <li>
            • Forecasts are based on the last 30 days of usage data
          </li>
          <li>
            • Confidence increases with more data points (low: 2-4, medium: 5-9, high: 10+)
          </li>
          <li>
            • Weekly projections help plan inventory restocking schedules
          </li>
          <li>
            • Add usage logs regularly for more accurate predictions
          </li>
        </ul>
      </div>
    </div>
  );
}
