import { useState, useEffect } from 'react';
import { X, Users } from 'lucide-react';

export default function BDEAssignmentModal({ isOpen, onClose, onConfirm, bdeList = [] }) {
  const [selectedBDE, setSelectedBDE] = useState('SELF');

  useEffect(() => {
    if (isOpen) {
      setSelectedBDE('SELF');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    onConfirm(selectedBDE);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600">
              <Users size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Assign Records</h2>
              <p className="text-sm text-slate-500">Choose who to assign imported records to</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Assign To
            </label>
            <select
              value={selectedBDE}
              onChange={(e) => setSelectedBDE(e.target.value)}
              className="w-full glass-input h-12 text-base"
              autoFocus
            >
              <option value="SELF">🙋 Assign to Me</option>
              {bdeList.length > 0 && <option disabled>── Assign to Sales Rep ──</option>}
              {bdeList.map((bde) => (
                <option key={bde.email} value={bde.email}>
                  👤 {bde.displayName}
                </option>
              ))}
              {bdeList.length === 0 && <option disabled>No Sales Reps available</option>}
            </select>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-700">
              <strong>Note:</strong> All imported records will be assigned to the selected user.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl hover:from-primary-600 hover:to-primary-700 transition-all font-medium shadow-lg shadow-primary-500/30"
          >
            Import Records
          </button>
        </div>
      </div>
    </div>
  );
}
