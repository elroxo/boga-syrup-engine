import { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import ReportingScreen from './components/ReportingScreen';
import SettingsPanel from './components/SettingsPanel';
import { supabase, Settings } from './lib/supabase';
import { BarChart3, Settings as SettingsIcon } from 'lucide-react';

function App() {
  const [view, setView] = useState<'dashboard' | 'reporting'>('dashboard');
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      setSettings(data);
    }
  };

  const handleSettingsUpdate = () => {
    loadSettings();
    setShowSettings(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-900 to-neutral-900">
      <header className="bg-zinc-800 shadow-sm border-b border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/50">
                <span className="text-white font-bold text-lg">B</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">BOGA Coffee Shop</h1>
                <p className="text-sm text-gray-400">Syrup Engine</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setView('dashboard')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === 'dashboard'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                    : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setView('reporting')}
                className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                  view === 'reporting'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                    : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Reports</span>
              </button>
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-lg bg-zinc-700 text-gray-300 hover:bg-zinc-600 transition-colors"
              >
                <SettingsIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'dashboard' ? (
          <Dashboard settings={settings} onSettingsChange={loadSettings} />
        ) : (
          <ReportingScreen settings={settings} />
        )}
      </main>

      {showSettings && (
        <SettingsPanel
          settings={settings}
          onClose={() => setShowSettings(false)}
          onUpdate={handleSettingsUpdate}
        />
      )}
    </div>
  );
}

export default App;
