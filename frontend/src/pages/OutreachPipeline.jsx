import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Phone, Search, Plus, Loader2, Edit, Trash2 } from 'lucide-react';
import axiosInstance from '../api/axios';
import OutreachModal from '../components/modals/OutreachModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';

const STATUS_COLORS = {
  'FRESH': 'bg-blue-100 text-blue-700',
  'NEW': 'bg-green-100 text-green-700',
  'CONNECTED': 'bg-purple-100 text-purple-700',
  'FOLLOWED_UP': 'bg-amber-100 text-amber-700',
  'QUALIFIED': 'bg-emerald-100 text-emerald-700',
  'MEETING_SCHEDULED': 'bg-cyan-100 text-cyan-700',
  'UNQUALIFIED': 'bg-red-100 text-red-700',
  'PROPOSAL': 'bg-indigo-100 text-indigo-700',
  'PRE_SALES': 'bg-pink-100 text-pink-700',
  'OPPORTUNITY': 'bg-teal-100 text-teal-700',
};

export default function OutreachPipeline() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const [outreaches, setOutreaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOutreach, setEditingOutreach] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  useEffect(() => {
    fetchOutreaches();
  }, []);

  const fetchOutreaches = async () => {
    try {
      const response = await axiosInstance.get('outreach-pipeline/');
      setOutreaches(response.data);
    } catch (error) {
      console.error("Error fetching outreach records:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ title: 'Delete Outreach', message: 'Are you sure you want to delete this outreach record?', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`outreach-pipeline/${id}/`);
        fetchOutreaches();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredOutreaches = outreaches.filter(o => {
    const matchesSearch = o.db_record_company?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || o.status === filterStatus;
    const matchesDate = (!filterDateFrom || o.first_outreach_date >= filterDateFrom) && 
                       (!filterDateTo || o.first_outreach_date <= filterDateTo);
    return matchesSearch && matchesStatus && matchesDate;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600">
              <Phone size={24} />
            </div>
            Outreach Pipeline
          </h1>
          <p className="text-slate-500 mt-1">Track first contact attempts and outreach status.</p>
        </div>
        <button 
          onClick={() => {
            setEditingOutreach(null);
            setIsModalOpen(true);
          }}
          className="glass-button-primary flex items-center gap-2"
        >
          <Plus size={18} />
          <span>New Outreach</span>
        </button>
      </div>

      <div className="glass-panel p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by company..." 
              className="w-full glass-input pl-10 h-11"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select 
            className="glass-input h-11 min-w-[140px]"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="FRESH">Fresh</option>
            <option value="NEW">New</option>
            <option value="CONNECTED">Connected</option>
            <option value="FOLLOWED_UP">Followed Up</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="MEETING_SCHEDULED">Meeting Scheduled</option>
            <option value="UNQUALIFIED">Unqualified</option>
            <option value="PROPOSAL">Proposal</option>
            <option value="PRE_SALES">Pre-sales</option>
            <option value="OPPORTUNITY">Opportunity</option>
          </select>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-xs font-medium text-slate-500">Date Range:</label>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          <span className="text-slate-400 text-sm">to</span>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          {(filterDateFrom || filterDateTo || filterStatus !== 'ALL') && (
            <button onClick={() => { setFilterDateFrom(''); setFilterDateTo(''); setFilterStatus('ALL'); }} className="text-xs text-red-500 hover:text-red-700 font-medium">Clear Filters</button>
          )}
        </div>
      </div>

      <div className="glass-panel p-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOutreaches.map((outreach) => (
              <div key={outreach.id} className="p-4 bg-white rounded-lg border border-slate-200 list-item-hover">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-slate-800">{outreach.db_record_company}</h3>
                    <p className="text-sm text-slate-500">Lead: {outreach.db_record_lead_number}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-600">
                      <span>Source: {outreach.source || 'N/A'}</span>
                      <span>Method: {outreach.method_display || 'N/A'}</span>
                      <span>Date: {outreach.first_outreach_date || 'Not set'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[outreach.status]}`}>
                      {outreach.status_display}
                    </span>
                    <button 
                      onClick={() => {
                        setEditingOutreach(outreach);
                        setIsModalOpen(true);
                      }}
                      className="p-2 text-blue-500 hover:text-blue-700 transition-colors rounded-lg hover:bg-blue-50"
                      title="Edit Outreach"
                    >
                      <Edit size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(outreach.id)}
                      className="p-2 text-red-500 hover:text-red-700 transition-colors rounded-lg hover:bg-red-50"
                      title="Delete Outreach"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredOutreaches.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <Phone size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No outreach records found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      <OutreachModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingOutreach(null);
        }}
        onSuccess={fetchOutreaches}
        outreach={editingOutreach}
      />
    </motion.div>
  );
}
