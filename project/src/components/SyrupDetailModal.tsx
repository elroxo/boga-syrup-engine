import { useState } from 'react';
import { supabase, Syrup, Settings } from '../lib/supabase';
import { X, Edit2, Save, Trash2, Upload, Plus, Minus } from 'lucide-react';

interface SyrupDetailModalProps {
  syrup: Syrup;
  settings: Settings | null;
  onClose: () => void;
  onUpdate: () => void;
}

export default function SyrupDetailModal({
  syrup,
  settings,
  onClose,
  onUpdate,
}: SyrupDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: syrup.name,
    current_level: syrup.current_level.toString(),
    batch_size: syrup.batch_size.toString(),
    recipe: syrup.recipe,
    instructions: syrup.instructions,
    last_update_notes: syrup.last_update_notes,
  });
  const [adjustAmount, setAdjustAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: updateError } = await supabase
      .from('syrups')
      .update({
        name: formData.name,
        current_level: parseFloat(formData.current_level),
        batch_size: parseFloat(formData.batch_size),
        recipe: formData.recipe,
        instructions: formData.instructions,
        last_update_notes: formData.last_update_notes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', syrup.id);

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    await logUsage(parseFloat(formData.current_level));
    setLoading(false);
    setIsEditing(false);
    onUpdate();
  };

  const handleAdjustLevel = async (isIncrease: boolean) => {
    const amount = parseFloat(adjustAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');

    const newLevel = isIncrease
      ? syrup.current_level + amount
      : Math.max(0, syrup.current_level - amount);

    const { error: updateError } = await supabase
      .from('syrups')
      .update({
        current_level: newLevel,
        last_update_notes: `${isIncrease ? 'Added' : 'Used'} ${amount} ${
          settings?.measurement_unit || 'liters'
        }`,
        updated_at: new Date().toISOString(),
      })
      .eq('id', syrup.id);

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    await logUsage(newLevel, isIncrease ? 0 : amount);
    setLoading(false);
    setAdjustAmount('');
    onUpdate();
  };

  const handleUseBottle = async () => {
    const amount = syrup.batch_size;
    if (amount <= 0) {
      setError('Bottle size not set');
      return;
    }

    setLoading(true);
    setError('');

    const newLevel = Math.max(0, syrup.current_level - amount);

    const { error: updateError } = await supabase
      .from('syrups')
      .update({
        current_level: newLevel,
        last_update_notes: `Used ${amount} ${
          settings?.measurement_unit || 'liters'
        } (1 bottle)`,
        updated_at: new Date().toISOString(),
      })
      .eq('id', syrup.id);

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    await logUsage(newLevel, amount);
    setLoading(false);
    onUpdate();
  };

  const logUsage = async (newLevel: number, amountUsed: number = 0) => {
    await supabase.from('usage_logs').insert({
      syrup_id: syrup.id,
      amount_used: amountUsed,
      level_after: newLevel,
      notes: formData.last_update_notes,
    });
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${syrup.name}?`)) {
      return;
    }

    setLoading(true);
    const { error: deleteError } = await supabase.from('syrups').delete().eq('id', syrup.id);

    if (deleteError) {
      setError(deleteError.message);
      setLoading(false);
      return;
    }

    onUpdate();
  };

  const handleCsvUpdate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const lines = text.split('\n').filter(line => line.trim());

    if (lines.length < 2) {
      setError('CSV file must contain headers and at least one row');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const values = lines[1].split(',').map(v => v.trim());

    const levelIndex = headers.findIndex(h => h === 'level' || h === 'current_level');
    const batchSizeIndex = headers.findIndex(h => h === 'batch_size' || h === 'batch' || h === 'bottle_size');
    const recipeIndex = headers.findIndex(h => h === 'recipe');
    const instructionsIndex = headers.findIndex(h => h === 'instructions');
    const notesIndex = headers.findIndex(h => h === 'notes' || h === 'last_update_notes');

    setFormData({
      ...formData,
      current_level: levelIndex !== -1 ? values[levelIndex] : formData.current_level,
      batch_size: batchSizeIndex !== -1 ? values[batchSizeIndex] : formData.batch_size,
      recipe: recipeIndex !== -1 ? values[recipeIndex] : formData.recipe,
      instructions: instructionsIndex !== -1 ? values[instructionsIndex] : formData.instructions,
      last_update_notes: notesIndex !== -1 ? values[notesIndex] : formData.last_update_notes,
    });

    setIsEditing(true);
  };

  const getLevelStatus = () => {
    if (!settings) return 'normal';
    if (syrup.current_level <= settings.red_threshold) return 'critical';
    if (syrup.current_level <= settings.yellow_threshold) return 'warning';
    return 'normal';
  };

  const status = getLevelStatus();
  const statusColor =
    status === 'critical' ? 'text-red-600' : status === 'warning' ? 'text-yellow-600' : 'text-green-600';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-800 rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-500 text-white px-6 py-4 flex justify-between items-center rounded-t-lg shadow-lg shadow-blue-500/50">
          <h2 className="text-2xl font-bold">{syrup.name}</h2>
          <div className="flex items-center space-x-2">
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
              >
                <Edit2 className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={handleDelete}
              className="p-2 hover:bg-red-600 rounded-lg transition-colors"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Syrup Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Current Level ({settings?.measurement_unit || 'liters'})
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formData.current_level}
                  onChange={(e) => setFormData({ ...formData, current_level: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Bottle/Batch Size ({settings?.measurement_unit || 'liters'})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.batch_size}
                  onChange={(e) => setFormData({ ...formData, batch_size: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Set bottle size for quick usage tracking
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Recipe</label>
                <textarea
                  value={formData.recipe}
                  onChange={(e) => setFormData({ ...formData, recipe: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Instructions
                </label>
                <textarea
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Update Notes
                </label>
                <input
                  type="text"
                  value={formData.last_update_notes}
                  onChange={(e) =>
                    setFormData({ ...formData, last_update_notes: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Or Upload CSV to Update
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpdate}
                  className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-500 file:text-white hover:file:bg-blue-600"
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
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
                  <span>{loading ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="bg-gradient-to-r from-zinc-700 to-zinc-800 rounded-lg p-6 border border-zinc-600">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm text-gray-300">Current Level</span>
                  <span className={`text-4xl font-bold ${statusColor}`}>
                    {syrup.current_level.toFixed(1)}
                  </span>
                </div>
                <div className="text-right text-sm text-gray-300">
                  {settings?.measurement_unit || 'liters'}
                </div>
                <div className="mt-4 w-full bg-zinc-900 rounded-full h-4">
                  <div
                    className={`h-4 rounded-full transition-all ${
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

              {syrup.batch_size > 0 && (
                <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-400 mb-2">Quick Use Bottle</h3>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">
                      Use one bottle ({syrup.batch_size.toFixed(1)} {settings?.measurement_unit || 'liters'})
                    </span>
                    <button
                      onClick={handleUseBottle}
                      disabled={loading}
                      className="px-4 py-2 bg-yellow-400 text-zinc-900 rounded-lg hover:bg-yellow-300 transition-all font-semibold disabled:opacity-50 shadow-lg shadow-yellow-400/50"
                    >
                      Use Bottle
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-zinc-700 border border-zinc-600 rounded-lg p-4">
                <h3 className="font-semibold text-white mb-2">Quick Adjust</h3>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    step="0.1"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="flex-1 px-3 py-2 bg-zinc-800 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  />
                  <button
                    onClick={() => handleAdjustLevel(false)}
                    disabled={loading || !adjustAmount}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                  >
                    <Minus className="w-4 h-4" />
                    <span>Use</span>
                  </button>
                  <button
                    onClick={() => handleAdjustLevel(true)}
                    disabled={loading || !adjustAmount}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {syrup.last_update_notes && (
                <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-400 mb-2">Last Update Notes</h3>
                  <p className="text-gray-300">{syrup.last_update_notes}</p>
                </div>
              )}

              {syrup.recipe && (
                <div className="bg-zinc-700 rounded-lg border border-zinc-600 p-4">
                  <h3 className="font-semibold text-white mb-2">Recipe</h3>
                  <p className="text-gray-300 whitespace-pre-wrap">{syrup.recipe}</p>
                </div>
              )}

              {syrup.instructions && (
                <div className="bg-zinc-700 rounded-lg border border-zinc-600 p-4">
                  <h3 className="font-semibold text-white mb-2">Instructions</h3>
                  <p className="text-gray-300 whitespace-pre-wrap">{syrup.instructions}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
