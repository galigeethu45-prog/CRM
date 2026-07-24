import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Target, Search, Plus, Filter, 
  TrendingUp, Download, Loader2,
  Calendar, Building2, User, Lock, Edit, Trash2
} from 'lucide-react';
import axiosInstance from '../api/axios';
import OpportunityModal from '../components/modals/OpportunityModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';

const STAGE_COLORS = {
  LEAD: 'bg-slate-100 text-slate-700 border-slate-200',
  QUALIFIED: 'bg-blue-100 text-blue-700 border-blue-200',
  PROPOSAL: 'bg-amber-100 text-amber-700 border-amber-200',
  NEGOTIATION: 'bg-purple-100 text-purple-700 border-purple-200',
  CLOSED_WON: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  CLOSED_LOST: 'bg-rose-100 text-rose-700 border-rose-200',
};

const PRIORITY_COLORS = {
  HIGH: 'text-rose-600 bg-rose-50 border-rose-100',
  MEDIUM: 'text-amber-600 bg-amber-50 border-amber-100',
  LOW: 'text-slate-600 bg-slate-50 border-slate-100',
};

export default function Opportunities() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { canEditRecord, canDeleteRecord, isAdminOrManager } = usePermissions();
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState(null);

  useEffect(() => { fetchOpportunities(); }, []);

  const fetchOpportunities = async () => {
    try {
      const response = await axiosInstance.get('opportunities/');
      setOpportunities(response.data);
    } catch (error) {
      console.error("Error fetching opportunities:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (opp) => {
    if (!canEditRecord(opp)) {
      addToast("You can only edit opportunities you created.", 'error');
      return;
    }
    setEditingOpp(opp);
    setIsModalOpen(true);
  };

  const handleDelete = async (opp) => {
    if (!canDeleteRecord(opp)) {
      addToast("You can only delete opportunities you created.", 'error');
      return;
    }
    const ok = await confirm({ title: 'Delete Opportunity?', message: `Delete "${opp.name}"? This cannot be undone.`, variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`opportunities/${opp.id}/`);
        addToast('Opportunity deleted', 'success');
        fetchOpportunities();
      } catch (error) {
        addToast('Error: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredOpps = opportunities.filter(o => 
    (o.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
    (o.company_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.contact_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 h-full flex flex-col"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-xl text-indigo-600 shadow-sm border border-indigo-100">
              <Target size={24} />
            </div>
            Opportunity Management
          </h1>
          <p className="text-slate-500 mt-1">Manage high-value deals and track sales performance.</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              const headers = ["Name", "Company", "Stage", "Status", "Value", "Probability", "Assigned To", "Created By", "Created At"];
              const rows = opportunities.map(o => [
                `"${(o.name || '').replace(/"/g, '""')}"`,
                `"${(o.company_name || '').replace(/"/g, '""')}"`,
                o.stage || '',
                o.status || '',
                o.value || 0,
                o.probability || 0,
                o.assigned_to_name || '',
                o.created_by_name || '',
                o.created_at ? new Date(o.created_at).toLocaleDateString() : ''
              ]);
              const csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
              const link = document.createElement("a");
              link.setAttribute("href", encodeURI(csvContent));
              link.setAttribute("download", "opportunities_export.csv");
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="glass-button text-slate-600 hover:text-primary-600 flex items-center gap-2"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button 
            onClick={() => { setEditingOpp(null); setIsModalOpen(true); }}
            className="glass-button-primary shadow-lg shadow-primary-500/20 flex items-center gap-2"
          >
            <Plus size={18} />
            <span>New Opportunity</span>
          </button>
        </div>
      </div>

      {!isAdminOrManager && (
        <div className="flex items-center gap-4 text-xs flex-wrap">
          <span className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-600 px-3 py-1.5 rounded-full font-medium">
            <Edit size={12} /> Your opportunities — editable
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-500 px-3 py-1.5 rounded-full font-medium">
            <Lock size={12} /> Others' opportunities — read-only
          </span>
        </div>
      )}

      <div className="flex-1 glass-panel rounded-2xl flex flex-col border border-glass-border overflow-hidden shadow-glass relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

        <div className="p-4 border-b border-glass-border flex items-center justify-between bg-white/40 backdrop-blur-md relative z-10 shrink-0">
          <div className="relative w-full sm:w-80">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search deals, companies, or contacts..."
              className="w-full glass-input pl-10 h-10 text-sm shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="p-2 glass-button text-slate-600 rounded-lg shrink-0">
            <Filter size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-x-auto w-full custom-scrollbar relative z-10">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 h-64">
              <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
              <p className="text-slate-500 font-medium">Loading opportunities...</p>
            </div>
          ) : filteredOpps.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 h-64 text-center">
              <TrendingUp className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-lg font-bold text-slate-700">No Opportunities Found</p>
              <p className="text-slate-500 text-sm mt-1">High-value deals will appear here.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[1000px] compact-table">
              <thead className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-md border-b border-glass-border text-[10px] uppercase tracking-wider font-bold text-slate-500">
                <tr>
                  <th className="p-4 pl-6">Deal Name</th>
                  <th className="p-4">Account / Contact</th>
                  <th className="p-4">Value (₹)</th>
                  <th className="p-4">Prob. / Exp. Rev</th>
                  <th className="p-4">Stage</th>
                  <th className="p-4">Priority</th>
                  <th className="p-4">Close Date</th>
                  <th className="p-4 pr-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence>
                  {filteredOpps.map((opp, idx) => {
                    const editable = canEditRecord(opp);
                    const deletable = canDeleteRecord(opp);
                    return (
                      <motion.tr
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(idx * 0.05, 0.4) }}
                        key={opp.id}
                        className={`group transition-colors ${editable ? 'hover:bg-white/60' : 'hover:bg-slate-50/60 opacity-90'}`}
                      >
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 font-bold text-xs">
                              {opp.name.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-slate-800 text-xs">{opp.name}</p>
                                {!editable && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 text-slate-400 text-[9px] font-semibold rounded border border-slate-200"><Lock size={8} /> Read-only</span>}
                              </div>
                              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tight italic">{opp.status}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Building2 size={12} className="text-slate-400" />
                              <span className="text-[11px] font-bold">{opp.company_name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-500">
                              <User size={12} className="text-slate-300" />
                              <span className="text-[10px] font-medium">{opp.contact_name || 'No Contact'}</span>
                            </div>
                            {opp.created_by_name && (
                              <p className="text-[9px] text-slate-400">by {opp.created_by_name}</p>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-800 text-xs">₹{parseFloat(opp.value).toLocaleString()}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase">{opp.currency}</p>
                        </td>
                        <td className="p-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1 bg-slate-100 rounded-full w-12 overflow-hidden">
                                <div style={{ width: `${opp.probability}%` }} className="h-full bg-indigo-500" />
                              </div>
                              <span className="text-[10px] font-bold text-slate-600">{opp.probability}%</span>
                            </div>
                            <p className="text-[10px] font-bold text-emerald-600 leading-none">₹{parseFloat(opp.expected_revenue || 0).toLocaleString()}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase rounded border ${STAGE_COLORS[opp.stage] || 'bg-slate-100'}`}>
                            {opp.stage.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase rounded border ${PRIORITY_COLORS[opp.priority] || 'bg-slate-100'}`}>
                            {opp.priority}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2 text-slate-500 text-[11px] font-medium">
                            <Calendar size={12} />
                            {opp.expected_close_date || 'N/A'}
                          </div>
                        </td>
                        <td className="p-4 pr-6 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button 
                              onClick={async () => {
                                const ok = await confirm({ title: 'Generate RFQ', message: 'Generate RFQ for this opportunity?', variant: 'success', confirmText: 'Yes, Generate' });
                                if (ok) {
                                  try {
                                    await axiosInstance.post(`opportunities/${opp.id}/convert_to_rfq/`);
                                    addToast("RFQ generated successfully!", 'success');
                                  } catch (err) {
                                    addToast("Error creating RFQ", 'error');
                                  }
                                }
                              }}
                              className="p-1.5 hover:bg-emerald-50 rounded-lg text-emerald-500 hover:text-emerald-700 transition-colors flex items-center gap-1 text-[10px] font-bold"
                              title="Create RFQ"
                            >
                              <Plus size={14} /> RFQ
                            </button>
                            <button 
                              onClick={() => handleEdit(opp)}
                              disabled={!editable}
                              className={`p-1.5 rounded-lg transition-colors ${editable ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
                              title={editable ? 'Edit' : 'Read-only'}
                            >
                              <Edit size={16} />
                            </button>
                            <button 
                              onClick={() => handleDelete(opp)}
                              disabled={!deletable}
                              className={`p-1.5 rounded-lg transition-colors ${deletable ? 'text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
                              title={deletable ? 'Delete' : 'Read-only'}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      </div>

      <OpportunityModal 
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingOpp(null); }}
        onSuccess={fetchOpportunities}
        opportunity={editingOpp}
      />
    </motion.div>
  );
}
