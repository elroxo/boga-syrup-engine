import { useState } from 'react';
import { supabase, Settings } from '../lib/supabase';
import { X, Upload, PlusCircle } from 'lucide-react';

interface AddSyrupModalProps {
  settings: Settings | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddSyrupModal({ settings, onClose, onSuccess }: AddSyrupModalProps) {
  const [mode, setMode] = useState<'manual' | 'csv'>('manual');
  const [formData, setFormData] = useState({
    name: '',
    current_level: '',
    batch_size: '',
    recipe: '',
    instructions: '',
    last_update_notes: '',
  });
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: insertError } = await supabase.from('syrups').insert({
      name: formData.name,
      current_level: parseFloat(formData.current_level) || 0,
      batch_size: parseFloat(formData.batch_size) || 0,
      recipe: formData.recipe,
      instructions: formData.instructions,
      last_update_notes: formData.last_update_notes,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    onSuccess();
  };

  const handleCsvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) {
      setError('Please select a CSV file');
      return;
    }

    setLoading(true);
    setError('');

    const text = await csvFile.text();
    const lines = text.split('\n').filter(line => line.trim());

    if (lines.length < 2) {
      setError('CSV file must contain headers and at least one row');
      setLoading(false);
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const nameIndex = headers.findIndex(h => h === 'name');
    const levelIndex = headers.findIndex(h => h === 'level' || h === 'current_level');
    const batchSizeIndex = headers.findIndex(h => h === 'batch_size' || h === 'batch' || h === 'bottle_size');

    if (nameIndex === -1 || levelIndex === -1) {
      setError('CSV must contain "name" and "level" columns');
      setLoading(false);
      return;
    }

    const recipeIndex = headers.findIndex(h => h === 'recipe');
    const instructionsIndex = headers.findIndex(h => h === 'instructions');
    const notesIndex = headers.findIndex(h => h === 'notes' || h === 'last_update_notes');

    const syrups = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      return {
        name: values[nameIndex] || '',
        current_level: parseFloat(values[levelIndex]) || 0,
        batch_size: batchSizeIndex !== -1 ? parseFloat(values[batchSizeIndex]) || 0 : 0,
        recipe: recipeIndex !== -1 ? values[recipeIndex] || '' : '',
        instructions: instructionsIndex !== -1 ? values[instructionsIndex] || '' : '',
        last_update_notes: notesIndex !== -1 ? values[notesIndex] || '' : '',
      };
    }).filter(s => s.name);

    if (syrups.length === 0) {
      setError('No valid syrup entries found in CSV');
      setLoading(false);
      return;
    }

    const { error: insertError } = await supabase.from('syrups').insert(syrups);

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-zinc-800 border-b border-zinc-700 px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Add New Syrup</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-700 rounded-lg transition-colors text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex space-x-2 mb-6">
            <button
              onClick={() => setMode('manual')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                mode === 'manual'
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                  : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
              }`}
            >
              <PlusCircle className="w-4 h-4 inline mr-2" />
              Manual Entry
            </button>
            <button
              onClick={() => setMode('csv')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                mode === 'csv'
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                  : 'bg-zinc-700 text-gray-300 hover:bg-zinc-600'
              }`}
            >
              <Upload className="w-4 h-4 inline mr-2" />
              CSV Upload
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {mode === 'manual' ? (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Syrup Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  placeholder="e.g., Vanilla"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Current Level ({settings?.measurement_unit || 'liters'}) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={formData.current_level}
                  onChange={(e) => setFormData({ ...formData, current_level: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  placeholder="e.g., 5.0"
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
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  placeholder="e.g., 24 (ounces per bottle)"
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
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  rows={3}
                  placeholder="Add recipe details..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Instructions
                </label>
                <textarea
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  rows={3}
                  placeholder="Add usage instructions..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Notes</label>
                <input
                  type="text"
                  value={formData.last_update_notes}
                  onChange={(e) =>
                    setFormData({ ...formData, last_update_notes: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  placeholder="Add any notes..."
                />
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
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/50 disabled:opacity-50"
                >
                  {loading ? 'Adding...' : 'Add Syrup'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCsvUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Upload CSV File
                </label>
                <div className="border-2 border-dashed border-zinc-600 rounded-lg p-8 text-center bg-zinc-700/30">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="csv-upload"
                  />
                  <label
                    htmlFor="csv-upload"
                    className="cursor-pointer text-blue-400 hover:text-blue-300 font-medium"
                  >
                    Choose a file
                  </label>
                  <p className="text-sm text-gray-400 mt-2">or drag and drop</p>
                  {csvFile && (
                    <p className="text-sm text-yellow-400 mt-3 font-medium">{csvFile.name}</p>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  CSV should have columns: name, level (required), batch_size, recipe, instructions, notes
                  (optional)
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
                  disabled={loading || !csvFile}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/50 disabled:opacity-50"
                >
                  {loading ? 'Uploading...' : 'Upload CSV'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
