import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Save, Loader2, Target, Building2, User, 
  DollarSign, Calendar, TrendingUp, Info, 
  Tag, Flag, Users, MessageSquare, Briefcase
} from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function OpportunityModal({ isOpen, onClose, onSuccess, opportunity = null }) {
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    contact: '',
    value: 0,
    currency: 'INR',
    probability: 10,
    stage: 'LEAD',
    status: 'OPEN',
    priority: 'MEDIUM',
    expected_close_date: '',
    team: '',
    source: '',
    tags: '',
    description: '',
    internal_notes: ''
  });

  useEffect(() => {
    if (isOpen) {
      fetchCompanies();
      fetchContacts();
      if (opportunity) {
        setFormData({
          name: opportunity.name,
          company: opportunity.company,
          contact: opportunity.contact || '',
          value: opportunity.value,
          currency: opportunity.currency || 'INR',
          probability: opportunity.probability,
          stage: opportunity.stage,
          status: opportunity.status || 'OPEN',
          priority: opportunity.priority || 'MEDIUM',
          expected_close_date: opportunity.expected_close_date || '',
          team: opportunity.team || '',
          source: opportunity.source || '',
          tags: opportunity.tags || '',
          description: opportunity.description || '',
          internal_notes: opportunity.internal_notes || ''
        });
      } else {
        setFormData({
            name: '',
            company: '',
            contact: '',
            value: 0,
            currency: 'INR',
            probability: 10,
            stage: 'LEAD',
            status: 'OPEN',
            priority: 'MEDIUM',
            expected_close_date: '',
            team: '',
            source: '',
            tags: '',
            description: '',
            internal_notes: ''
          });
      }
    }
  }, [opportunity, isOpen]);

  const fetchCompanies = async () => {
    try {
      const response = await axiosInstance.get('companies/');
      setCompanies(response.data);
    } catch (error) { console.error(error); }
  };

  const fetchContacts = async () => {
    try {
      const response = await axiosInstance.get('contacts/');
      setContacts(response.data);
    } catch (error) { console.error(error); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...formData };
      if (!data.contact) delete data.contact;
      
      if (opportunity) {
        await axiosInstance.put(`opportunities/${opportunity.id}/`, data);
      } else {
        await axiosInstance.post('opportunities/', data);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
      alert("Failed to save opportunity.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: Info },
    { id: 'sales', label: 'Sales & Stage', icon: TrendingUp },
    { id: 'extra', label: 'Additional', icon: Tag },
    { id: 'notes', label: 'Notes', icon: MessageSquare },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white/90 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/50">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
                <Target size={20} />
              </div>
              {opportunity ? 'Edit Deal' : 'New Deal'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-50 px-6 bg-slate-50/30">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 uppercase tracking-wider ${
                  activeTab === tab.id 
                    ? 'border-indigo-500 text-indigo-600' 
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
            {activeTab === 'basic' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Opportunity Name</label>
                  <div className="relative">
                    <Briefcase size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      className="w-full glass-input pl-10 h-10 text-sm"
                      placeholder="e.g. UPS Global Logistics Expansion"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Company / Account</label>
                    <div className="relative">
                      <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <select
                        required
                        className="w-full glass-input pl-10 h-10 text-sm appearance-none"
                        value={formData.company}
                        onChange={e => setFormData({ ...formData, company: e.target.value })}
                      >
                        <option value="">Select Company</option>
                        {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contact Person</label>
                    <div className="relative">
                      <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <select
                        className="w-full glass-input pl-10 h-10 text-sm appearance-none"
                        value={formData.contact}
                        onChange={e => setFormData({ ...formData, contact: e.target.value })}
                      >
                        <option value="">Select Contact</option>
                        {contacts.filter(c => !formData.company || c.company == formData.company).map(c => (
                          <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Team / Dept</label>
                    <div className="relative">
                      <Users size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        className="w-full glass-input pl-10 h-10 text-sm"
                        placeholder="e.g. Enterprise Sales"
                        value={formData.team}
                        onChange={e => setFormData({ ...formData, team: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Lead Source</label>
                    <div className="relative">
                      <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        className="w-full glass-input pl-10 h-10 text-sm"
                        placeholder="e.g. Website, Referral"
                        value={formData.source}
                        onChange={e => setFormData({ ...formData, source: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'sales' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Deal Value</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">₹</div>
                      <input
                        type="number"
                        className="w-full glass-input pl-8 h-10 text-sm font-bold"
                        value={formData.value}
                        onChange={e => setFormData({ ...formData, value: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Win Probability (%)</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-4"
                      value={formData.probability}
                      onChange={e => setFormData({ ...formData, probability: e.target.value })}
                    />
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>0%</span>
                      <span className="text-indigo-600 text-xs">{formData.probability}%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                   <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sales Stage</label>
                    <select 
                      className="w-full glass-input h-10 text-[11px] font-bold appearance-none bg-indigo-50/30 border-indigo-100"
                      value={formData.stage}
                      onChange={e => setFormData({ ...formData, stage: e.target.value })}
                    >
                      <option value="LEAD">Lead</option>
                      <option value="QUALIFIED">Qualified</option>
                      <option value="PROPOSAL">Proposal</option>
                      <option value="NEGOTIATION">Negotiation</option>
                      <option value="CLOSED_WON">Closed Won</option>
                      <option value="CLOSED_LOST">Closed Lost</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Priority</label>
                    <select 
                      className="w-full glass-input h-10 text-[11px] font-bold appearance-none"
                      value={formData.priority}
                      onChange={e => setFormData({ ...formData, priority: e.target.value })}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</label>
                    <select 
                      className="w-full glass-input h-10 text-[11px] font-bold appearance-none"
                      value={formData.status}
                      onChange={e => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="WON">Won</option>
                      <option value="LOST">Lost</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expected Close Date</label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      className="w-full glass-input pl-10 h-10 text-sm"
                      value={formData.expected_close_date}
                      onChange={e => setFormData({ ...formData, expected_close_date: e.target.value })}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'extra' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Custom Labels / Tags</label>
                  <div className="relative">
                    <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      className="w-full glass-input pl-10 h-10 text-sm"
                      placeholder="e.g. Urgent, Enterprise, Q4-Goal"
                      value={formData.tags}
                      onChange={e => setFormData({ ...formData, tags: e.target.value })}
                    />
                  </div>
                  <p className="text-[9px] text-slate-400 italic">Separate tags with commas</p>
                </div>
                
                <div className="space-y-1">
                   <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Deal Currency</label>
                   <select 
                      className="w-full glass-input h-10 text-sm appearance-none"
                      value={formData.currency}
                      onChange={e => setFormData({ ...formData, currency: e.target.value })}
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                </div>
              </motion.div>
            )}

            {activeTab === 'notes' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Description</label>
                  <textarea
                    rows={4}
                    className="w-full glass-input p-3 text-sm resize-none"
                    placeholder="General details about the project or deal..."
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Internal Collaboration Notes</label>
                  <textarea
                    rows={4}
                    className="w-full glass-input p-3 text-sm bg-amber-50/20 border-amber-100/50 resize-none font-medium italic"
                    placeholder="Private notes for the sales team..."
                    value={formData.internal_notes}
                    onChange={e => setFormData({ ...formData, internal_notes: e.target.value })}
                  />
                </div>
              </motion.div>
            )}
          </form>

          {/* Footer */}
          <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center bg-white/50 backdrop-blur-md">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Last Managed: {opportunity ? new Date(opportunity.updated_at).toLocaleDateString() : 'N/A'}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="glass-button-primary bg-indigo-600 shadow-xl shadow-indigo-500/20 px-8 flex items-center gap-2 group"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} className="group-hover:scale-110 transition-transform" />}
                <span className="uppercase tracking-widest text-[11px]">{opportunity ? 'Update Deal' : 'Launch Deal'}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
