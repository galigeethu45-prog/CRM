import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Flag, Search, Loader2, TrendingUp, DollarSign, Edit, Trash2, Plus } from 'lucide-react';
import axiosInstance from '../api/axios';
import FinalOutcomeModal from '../components/modals/FinalOutcomeModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';

const STATUS_COLORS = {
  'CLOSED_WON': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'CLOSED_LOST': 'bg-red-100 text-red-700 border-red-200',
  'OPEN': 'bg-blue-100 text-blue-700 border-blue-200',
  'ON_HOLD': 'bg-amber-100 text-amber-700 border-amber-200',
};

export default function FinalOutcome() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const [outcomes, setOutcomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOutcome, setEditingOutcome] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  useEffect(() => {
    fetchOutcomes();
  }, []);

  const fetchOutcomes = async () => {
    try {
      const response = await axiosInstance.get('final-outcomes/');
      setOutcomes(response.data);
    } catch (error) {
      console.error("Error fetching final outcomes:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ title: 'Delete Outcome', message: 'Are you sure you want to delete this final outcome?', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`final-outcomes/${id}/`);
        fetchOutcomes();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredOutcomes = outcomes.filter(o => {
    const matchesSearch = o.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || o.final_status === filterStatus;
    const matchesDate = (!filterDateFrom || o.closing_date >= filterDateFrom) && 
                       (!filterDateTo || o.closing_date <= filterDateTo);
    return matchesSearch && matchesStatus && matchesDate;
  });

  const wonDeals = outcomes.filter(o => o.final_status === 'CLOSED_WON');
  const totalRevenue = wonDeals.reduce((sum, o) => sum + parseFloat(o.closed_value || 0), 0);
  const avgDaysToClose = wonDeals.length > 0 
    ? Math.round(wonDeals.reduce((sum, o) => sum + o.days_taken_to_close, 0) / wonDeals.length)
    : 0;
  const winRate = outcomes.length > 0 
    ? Math.round((wonDeals.length / outcomes.filter(o => ['CLOSED_WON', 'CLOSED_LOST'].includes(o.final_status)).length) * 100)
    : 0;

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
              <Flag size={24} />
            </div>
            Final Outcome
          </h1>
          <p className="text-slate-500 mt-1">Track deal closures and analyze win/loss metrics.</p>
        </div>
        <button 
          onClick={() => {
            setEditingOutcome(null);
            setIsModalOpen(true);
          }}
          className="glass-button-primary flex items-center gap-2"
        >
          <Plus size={18} />
          <span>New Outcome</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <DollarSign size={20} className="text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Total Revenue</p>
              <p className="text-2xl font-bold text-slate-800">${(totalRevenue / 1000).toFixed(1)}k</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <TrendingUp size={20} className="text-blue-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Win Rate</p>
              <p className="text-2xl font-bold text-slate-800">{winRate}%</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <Flag size={20} className="text-purple-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Deals Won</p>
              <p className="text-2xl font-bold text-slate-800">{wonDeals.length}</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <Flag size={20} className="text-amber-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Avg Days to Close</p>
              <p className="text-2xl font-bold text-slate-800">{avgDaysToClose}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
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
            <option value="CLOSED_WON">Closed-Won</option>
            <option value="CLOSED_LOST">Closed-Lost</option>
            <option value="OPEN">Open</option>
            <option value="ON_HOLD">On Hold</option>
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

      {/* Outcomes List */}
      <div className="glass-panel p-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOutcomes.map((outcome) => (
              <div key={outcome.id} className="p-4 bg-white rounded-lg border border-slate-200 list-item-hover">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-slate-800">{outcome.company_name}</h3>
                    <p className="text-sm text-slate-500">Lead: {outcome.lead_id}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-600">
                      <span>BDE: {outcome.bde_name || 'N/A'}</span>
                      <span>Closed: {outcome.closing_date}</span>
                      <span>Value: ${parseFloat(outcome.closed_value || 0).toLocaleString()}</span>
                      <span>Days: {outcome.days_taken_to_close}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS_COLORS[outcome.final_status]}`}>
                      {outcome.status_display}
                    </span>
                    <button 
                      onClick={() => {
                        setEditingOutcome(outcome);
                        setIsModalOpen(true);
                      }}
                      className="p-2 text-blue-500 hover:text-blue-700 transition-colors rounded-lg hover:bg-blue-50"
                      title="Edit Outcome"
                    >
                      <Edit size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(outcome.id)}
                      className="p-2 text-red-500 hover:text-red-700 transition-colors rounded-lg hover:bg-red-50"
                      title="Delete Outcome"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredOutcomes.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <Flag size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No outcomes found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      <FinalOutcomeModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingOutcome(null);
        }}
        onSuccess={fetchOutcomes}
        outcome={editingOutcome}
      />
    </motion.div>
  );
}
