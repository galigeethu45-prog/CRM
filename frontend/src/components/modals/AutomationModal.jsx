import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, ArrowRight, Save } from 'lucide-react';

const TRIGGERS = ['NEW_LEAD', 'ORDER_DELIVERED', 'PAYMENT_RECEIVED', 'STALE_OPPORTUNITY', 'NEW_DB_RECORD', 'RFQ_SUBMITTED', 'HIGH_VALUE_DEAL'];
const ACTIONS = ['SEND_EMAIL', 'CREATE_TASK', 'UPDATE_SCORE', 'NOTIFY_TEAM', 'AUTO_ASSIGN_REPS'];


export default function AutomationModal({ isOpen, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: '',
    trigger: 'NEW_LEAD',
    action_type: 'SEND_EMAIL',
    condition: '',
    is_active: true
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white border border-white/50 shadow-2xl rounded-3xl w-full max-w-lg overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-primary-50/30">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <div className="p-2 bg-primary-100 rounded-lg text-primary-600">
                <Zap size={20} />
              </div>
              Create Automation Rule
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rule Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Welcome Email for New Leads"
                  className="w-full glass-input mt-1.5 h-11"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Trigger (WHEN)</label>
                  <select 
                    className="w-full glass-input mt-1.5 h-11"
                    value={formData.trigger}
                    onChange={e => setFormData({...formData, trigger: e.target.value})}
                  >
                    {TRIGGERS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Action (DO)</label>
                  <select 
                    className="w-full glass-input mt-1.5 h-11"
                    value={formData.action_type}
                    onChange={e => setFormData({...formData, action_type: e.target.value})}
                  >
                    {ACTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Condition (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. lead_value > 5000"
                  className="w-full glass-input mt-1.5 h-11"
                  value={formData.condition}
                  onChange={e => setFormData({...formData, condition: e.target.value})}
                />
              </div>

              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                 <input 
                   type="checkbox" 
                   id="is_active"
                   className="w-5 h-5 accent-primary-600 rounded"
                   checked={formData.is_active}
                   onChange={e => setFormData({...formData, is_active: e.target.checked})}
                 />
                 <label htmlFor="is_active" className="text-sm font-bold text-slate-700">Activate this rule immediately</label>
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="flex-1 px-6 py-3 bg-slate-800 text-white font-bold rounded-xl shadow-lg hover:bg-slate-700 transition-all flex items-center justify-center gap-2"
              >
                <Save size={18} /> Save Rule
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
