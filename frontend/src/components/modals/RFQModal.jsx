import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, FileText, Building2, Target, Calendar } from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function RFQModal({ isOpen, onClose, onSuccess, rfq = null }) {
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [formData, setFormData] = useState({
    rfq_number: '',
    company: '',
    opportunity: '',
    status: 'DRAFT',
    valid_until: ''
  });

  useEffect(() => {
    if (isOpen) {
      fetchData();
      if (rfq) {
        setFormData({
          rfq_number: rfq.rfq_number,
          company: rfq.company,
          opportunity: rfq.opportunity || '',
          status: rfq.status,
          valid_until: rfq.valid_until || ''
        });
      } else {
        setFormData({
          rfq_number: `RFQ-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
          company: '',
          opportunity: '',
          status: 'DRAFT',
          valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        });
      }
    }
  }, [rfq, isOpen]);

  const fetchData = async () => {
    try {
      const [compRes, oppRes] = await Promise.all([
        axiosInstance.get('companies/'),
        axiosInstance.get('opportunities/')
      ]);
      setCompanies(compRes.data);
      setOpportunities(oppRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (rfq) {
        await axiosInstance.put(`rfqs/${rfq.id}/`, formData);
      } else {
        await axiosInstance.post('rfqs/', formData);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Error saving RFQ:", error);
      alert("Failed to save RFQ.");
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
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/50">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <div className="p-2 bg-primary-100 rounded-lg text-primary-600">
                <FileText size={20} />
              </div>
              {rfq ? 'Edit RFQ' : 'Create New RFQ'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">RFQ Number</label>
              <input
                required
                className="w-full glass-input bg-slate-50"
                value={formData.rfq_number}
                readOnly
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Company</label>
              <select
                required
                className="w-full glass-input"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
              >
                <option value="">Select Company</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Linked Opportunity (Optional)</label>
              <select
                className="w-full glass-input"
                value={formData.opportunity}
                onChange={e => setFormData({ ...formData, opportunity: e.target.value })}
              >
                <option value="">No Opportunity</option>
                {opportunities.map(o => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status</label>
                <select 
                  className="w-full glass-input"
                  value={formData.status}
                  onChange={e => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="SUBMITTED">Submitted</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Calendar size={12} /> Valid Until
                </label>
                <input
                  type="date"
                  className="w-full glass-input"
                  value={formData.valid_until}
                  onChange={e => setFormData({ ...formData, valid_until: e.target.value })}
                />
              </div>
            </div>
          </form>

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
              {rfq ? 'Update RFQ' : 'Create RFQ'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
