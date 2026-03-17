import { useState, useEffect } from 'react';
import { supabase, Settings } from '../lib/supabase';
import { X, Save } from 'lucide-react';

interface SettingsPanelProps {
  settings: Settings | null;
  onClose: () => void;
  onUpdate: () => void;
}

export default function SettingsPanel({ settings, onClose, onUpdate }: SettingsPanelProps) {
  const [formData, setFormData] = useState({
    measurement_unit: 'liters',
    yellow_threshold: 2.0,
    red_threshold: 1.0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (settings) {
      setFormData({
        measurement_unit: settings.measurement_unit,
        yellow_threshold: settings.yellow_threshold,
        red_threshold: settings.red_threshold,
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.red_threshold >= formData.yellow_threshold) {
      setError('Critical threshold must be lower than warning threshold');
      return;
    }

    setLoading(true);
    setError('');

    if (settings) {
      const { error: updateError } = await supabase
        .from('settings')
        .update({
          measurement_unit: formData.measurement_unit,
          yellow_threshold: formData.yellow_threshold,
          red_threshold: formData.red_threshold,
          updated_at: new Date().toISOString(),
        })
        .eq('id', settings.id);

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }
    } else {
      const { error: insertError } = await supabase.from('settings').insert({
        measurement_unit: formData.measurement_unit,
        yellow_threshold: formData.yellow_threshold,
        red_threshold: formData.red_threshold,
      });

      if (insertError) {
        setError(insertError.message);
        setLoading(false);
        return;
      }
    }

    setLoading(false);
    onUpdate();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="bg-blue-500 text-white px-6 py-4 flex justify-between items-center rounded-t-lg shadow-lg shadow-blue-500/50">
          <h2 className="text-xl font-bold">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-blue-600 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Measurement Unit
            </label>
            <select
              value={formData.measurement_unit}
              onChange={(e) =>
                setFormData({ ...formData, measurement_unit: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
            >
              <option value="liters">Liters</option>
              <option value="gallons">Gallons</option>
              <option value="bottles">Bottles</option>
              <option value="ml">Milliliters</option>
              <option value="oz">Ounces</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Warning Threshold (Yellow)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={formData.yellow_threshold}
              onChange={(e) =>
                setFormData({ ...formData, yellow_threshold: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
            />
            <p className="text-xs text-gray-400 mt-1">
              Show yellow warning when level drops below this value
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Critical Threshold (Red)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={formData.red_threshold}
              onChange={(e) =>
                setFormData({ ...formData, red_threshold: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
            />
            <p className="text-xs text-gray-400 mt-1">
              Show red alert when level drops below this value
            </p>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-zinc-600 rounded-lg text-gray-300 hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/50 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
