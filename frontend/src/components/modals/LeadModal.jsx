import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, User, Building2, Mail, Info } from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function LeadModal({ isOpen, onClose, onSuccess, lead = null }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    company_name: '',
    contact_name: '',
    email: '',
    source: 'Manual',
    status: 'NEW',
    notes: ''
  });

  useEffect(() => {
    if (lead) {
      setFormData({
        company_name: lead.company_name,
        contact_name: lead.contact_name,
        email: lead.email,
        source: lead.source,
        status: lead.status,
        notes: lead.notes || ''
      });
    } else {
      setFormData({
        company_name: '',
        contact_name: '',
        email: '',
        source: 'Manual',
        status: 'NEW',
        notes: ''
      });
    }
  }, [lead, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (lead) {
        await axiosInstance.put(`leads/${lead.id}/`, formData);
      } else {
        await axiosInstance.post('leads/', formData);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Error saving lead:", error);
      alert("Failed to save lead. Please check your input.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white/90 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl w-full max-w-lg overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/50">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <div className="p-2 bg-primary-100 rounded-lg text-primary-600">
                <User size={20} />
              </div>
              {lead ? 'Edit Lead' : 'Create New Lead'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[70vh] custom-scrollbar">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Building2 size={12} /> Company Name
              </label>
              <input
                required
                className="w-full glass-input"
                placeholder="e.g. UPS Solutions Ltd"
                value={formData.company_name}
                onChange={e => setFormData({ ...formData, company_name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <User size={12} /> Contact Name
                </label>
                <input
                  required
                  className="w-full glass-input"
                  placeholder="e.g. John Doe"
                  value={formData.contact_name}
                  onChange={e => setFormData({ ...formData, contact_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Mail size={12} /> Email
                </label>
                <input
                  required
                  type="email"
                  className="w-full glass-input"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Source</label>
                <select 
                  className="w-full glass-input"
                  value={formData.source}
                  onChange={e => setFormData({ ...formData, source: e.target.value })}
                >
                  <option>Manual</option>
                  <option>Website</option>
                  <option>Referral</option>
                  <option>LinkedIn</option>
                  <option>AI Extractor</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Initial Status</label>
                <select 
                  className="w-full glass-input"
                  value={formData.status}
                  onChange={e => setFormData({ ...formData, status: e.target.value })}
                >
                  <option>NEW</option>
                  <option>WORKING</option>
                  <option>WARM</option>
                  <option>HOT</option>
                  <option>COLD</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Info size={12} /> Internal Notes
              </label>
              <textarea
                className="w-full glass-input min-h-[100px] resize-none"
                placeholder="Mention UPS requirements, secondary contacts, etc."
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </form>

          {/* Footer */}
          <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 rounded-b-3xl">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:text-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="glass-button-primary bg-primary-600 shadow-lg shadow-primary-500/20 px-8 flex items-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {lead ? 'Update Lead' : 'Create Lead'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
