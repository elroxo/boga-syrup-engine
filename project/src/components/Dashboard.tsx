import { useState, useEffect } from 'react';
import { supabase, Syrup, Settings } from '../lib/supabase';
import SyrupCard from './SyrupCard';
import SyrupBarChart from './SyrupBarChart';
import AddSyrupModal from './AddSyrupModal';
import SyrupDetailModal from './SyrupDetailModal';
import { Plus, AlertCircle } from 'lucide-react';

interface DashboardProps {
  settings: Settings | null;
  onSettingsChange: () => void;
}

export default function Dashboard({ settings }: DashboardProps) {
  const [syrups, setSyrups] = useState<Syrup[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSyrup, setSelectedSyrup] = useState<Syrup | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSyrups();
  }, []);

  const loadSyrups = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('syrups')
      .select('*')
      .order('name', { ascending: true });

    if (data) {
      setSyrups(data);
    }
    setLoading(false);
  };

  const handleSyrupClick = (syrup: Syrup) => {
    setSelectedSyrup(syrup);
  };

  const handleSyrupUpdate = () => {
    loadSyrups();
    setSelectedSyrup(null);
  };

  const getLevelStatus = (level: number) => {
    if (!settings) return 'normal';
    if (level <= settings.red_threshold) return 'critical';
    if (level <= settings.yellow_threshold) return 'warning';
    return 'normal';
  };

  const criticalCount = syrups.filter(s => getLevelStatus(s.current_level) === 'critical').length;
  const warningCount = syrups.filter(s => getLevelStatus(s.current_level) === 'warning').length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-white">Syrup Inventory</h2>
          <p className="text-gray-400 mt-1">
            Monitoring {syrups.length} syrup{syrups.length !== 1 ? 's' : ''} in{' '}
            {settings?.measurement_unit || 'liters'}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/50 hover:shadow-blue-500/70"
        >
          <Plus className="w-5 h-5" />
          <span className="font-medium">Add Syrup</span>
        </button>
      </div>

      {(criticalCount > 0 || warningCount > 0) && (
        <div className="bg-zinc-800 rounded-lg shadow-md p-4 border-l-4 border-yellow-400">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
            <div>
              <h3 className="font-semibold text-white">Inventory Alerts</h3>
              <p className="text-sm text-gray-300 mt-1">
                {criticalCount > 0 && (
                  <span className="text-red-600 font-medium">
                    {criticalCount} critical level{criticalCount !== 1 ? 's' : ''}
                  </span>
                )}
                {criticalCount > 0 && warningCount > 0 && <span>, </span>}
                {warningCount > 0 && (
                  <span className="text-yellow-600 font-medium">
                    {warningCount} warning level{warningCount !== 1 ? 's' : ''}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      ) : syrups.length === 0 ? (
        <div className="bg-zinc-800 rounded-lg shadow-md p-12 text-center">
          <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus className="w-10 h-10 text-blue-500" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No Syrups Yet</h3>
          <p className="text-gray-400 mb-6">
            Get started by adding your first syrup to the inventory
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/50"
          >
            Add Your First Syrup
          </button>
        </div>
      ) : (
        <>
          <SyrupBarChart syrups={syrups} settings={settings} />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {syrups.map((syrup) => (
              <SyrupCard
                key={syrup.id}
                syrup={syrup}
                settings={settings}
                onClick={() => handleSyrupClick(syrup)}
              />
            ))}
          </div>
        </>
      )}

      {showAddModal && (
        <AddSyrupModal
          settings={settings}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            loadSyrups();
            setShowAddModal(false);
          }}
        />
      )}

      {selectedSyrup && (
        <SyrupDetailModal
          syrup={selectedSyrup}
          settings={settings}
          onClose={() => setSelectedSyrup(null)}
          onUpdate={handleSyrupUpdate}
        />
      )}
    </div>
  );
}
