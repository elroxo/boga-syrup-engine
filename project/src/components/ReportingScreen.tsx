import { useState, useEffect } from 'react';
import { supabase, Syrup, UsageLog, Settings } from '../lib/supabase';
import UsageTrendsChart from './UsageTrendsChart';
import ForecastPanel from './ForecastPanel';
import { Download, TrendingUp } from 'lucide-react';

interface ReportingScreenProps {
  settings: Settings | null;
}

export default function ReportingScreen({ settings }: ReportingScreenProps) {
  const [syrups, setSyrups] = useState<Syrup[]>([]);
  const [usageLogs, setUsageLogs] = useState<UsageLog[]>([]);
  const [selectedSyrup, setSelectedSyrup] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<'7days' | '30days' | 'all'>('30days');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [timeRange]);

  const loadData = async () => {
    setLoading(true);

    const { data: syrupsData } = await supabase
      .from('syrups')
      .select('*')
      .order('name', { ascending: true });

    if (syrupsData) {
      setSyrups(syrupsData);
    }

    let query = supabase
      .from('usage_logs')
      .select('*')
      .order('logged_at', { ascending: true });

    if (timeRange === '7days') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      query = query.gte('logged_at', sevenDaysAgo.toISOString());
    } else if (timeRange === '30days') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      query = query.gte('logged_at', thirtyDaysAgo.toISOString());
    }

    const { data: logsData } = await query;

    if (logsData) {
      setUsageLogs(logsData);
    }

    setLoading(false);
  };

  const handleDownloadCSV = () => {
    const filteredLogs =
      selectedSyrup === 'all'
        ? usageLogs
        : usageLogs.filter((log) => log.syrup_id === selectedSyrup);

    const syrupMap = new Map(syrups.map((s) => [s.id, s.name]));

    const csvContent = [
      ['Date', 'Syrup', 'Amount Used', 'Level After', 'Notes'].join(','),
      ...filteredLogs.map((log) =>
        [
          new Date(log.logged_at).toLocaleString(),
          syrupMap.get(log.syrup_id) || 'Unknown',
          log.amount_used,
          log.level_after,
          `"${log.notes.replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `syrup-usage-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const filteredLogs =
    selectedSyrup === 'all'
      ? usageLogs
      : usageLogs.filter((log) => log.syrup_id === selectedSyrup);

  const totalUsage = filteredLogs.reduce((sum, log) => sum + log.amount_used, 0);
  const averageUsage = filteredLogs.length > 0 ? totalUsage / filteredLogs.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-white">Usage Reports & Forecasting</h2>
          <p className="text-gray-400 mt-1">Track syrup consumption and predict future needs</p>
        </div>
        <button
          onClick={handleDownloadCSV}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/50"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-800 rounded-lg shadow-md p-6 border border-zinc-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Usage</p>
              <p className="text-2xl font-bold text-white mt-1">
                {totalUsage.toFixed(1)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {settings?.measurement_unit || 'liters'}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-400/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
        </div>

        <div className="bg-zinc-800 rounded-lg shadow-md p-6 border border-zinc-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Average per Log</p>
              <p className="text-2xl font-bold text-white mt-1">
                {averageUsage.toFixed(1)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {settings?.measurement_unit || 'liters'}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-zinc-800 rounded-lg shadow-md p-6 border border-zinc-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Logs</p>
              <p className="text-2xl font-bold text-white mt-1">{filteredLogs.length}</p>
              <p className="text-xs text-gray-400 mt-1">entries recorded</p>
            </div>
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-zinc-800 rounded-lg shadow-md p-6 border border-zinc-700">
        <div className="flex flex-wrap gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Filter by Syrup</label>
            <select
              value={selectedSyrup}
              onChange={(e) => setSelectedSyrup(e.target.value)}
              className="px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
            >
              <option value="all">All Syrups</option>
              {syrups.map((syrup) => (
                <option key={syrup.id} value={syrup.id}>
                  {syrup.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Time Range</label>
            <div className="flex space-x-2">
              <button
                onClick={() => setTimeRange('7days')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  timeRange === '7days'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                    : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => setTimeRange('30days')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  timeRange === '30days'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                    : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
                }`}
              >
                30 Days
              </button>
              <button
                onClick={() => setTimeRange('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  timeRange === 'all'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                    : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
                }`}
              >
                All Time
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400">No usage data available for the selected filters</p>
          </div>
        ) : (
          <UsageTrendsChart
            logs={filteredLogs}
            syrups={syrups}
            settings={settings}
          />
        )}
      </div>

      <ForecastPanel
        syrups={syrups}
        usageLogs={usageLogs}
        settings={settings}
      />
    </div>
  );
}
