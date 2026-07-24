import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Search, Plus, Download, Upload, 
  Mail, Calendar, Loader2, Target, Edit, Trash2, Lock
} from 'lucide-react';
import axiosInstance from '../api/axios';
import LeadModal from '../components/modals/LeadModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';

const STATUS_COLORS = {
  'NEW': 'bg-blue-100 text-blue-700 border-blue-200',
  'FIRST_OUTREACH': 'bg-purple-100 text-purple-700 border-purple-200',
  'FOLLOW_UP': 'bg-amber-100 text-amber-700 border-amber-200',
  'QUALIFIED': 'bg-green-100 text-green-700 border-green-200',
  'CONVERTED': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'LOST': 'bg-red-100 text-red-700 border-red-200',
};

export default function Leads() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { canEditRecord, canDeleteRecord, isAdminOrManager } = usePermissions();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterBDE, setFilterBDE] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  useEffect(() => { fetchLeads(); }, []);

  const fetchLeads = async () => {
    try {
      const response = await axiosInstance.get('leads/');
      setLeads(response.data);
    } catch (error) {
      console.error("Error fetching leads:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedLeads(leads.map(l => l.id));
    else setSelectedLeads([]);
  };

  const handleSelectOne = (id) => {
    if (selectedLeads.includes(id)) setSelectedLeads(selectedLeads.filter(l => l !== id));
    else setSelectedLeads([...selectedLeads, id]);
  };

  const handleEdit = (lead) => {
    if (!canEditRecord(lead)) {
      addToast("You can only edit leads you created.", 'error');
      return;
    }
    setEditingLead(lead);
    setIsModalOpen(true);
  };

  const handleDelete = async (lead) => {
    if (!canDeleteRecord(lead)) {
      addToast("You can only delete leads you created.", 'error');
      return;
    }
    const ok = await confirm({ title: 'Delete Lead?', message: `Delete lead for "${lead.company_name}"? This cannot be undone.`, variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`leads/${lead.id}/`);
        addToast('Lead deleted successfully', 'success');
        fetchLeads();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredLeads = leads.filter(l => {
    const matchesSearch = l.company_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      l.contact_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || l.status === filterStatus;
    const matchesBDE = filterBDE === 'ALL' || (l.assigned_to_name || 'Unassigned') === filterBDE;
    const matchesDate = (!filterDateFrom || l.created_at?.split('T')[0] >= filterDateFrom) && 
                       (!filterDateTo || l.created_at?.split('T')[0] <= filterDateTo);
    return matchesSearch && matchesStatus && matchesBDE && matchesDate;
  });

  const uniqueBDEs = [...new Set(leads.map(l => l.assigned_to_name || 'Unassigned'))];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 h-full flex flex-col"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600">
              <Users size={24} />
            </div>
            Lead Management
          </h1>
          <p className="text-slate-500 mt-1">Manage, filter, and track prospective clients.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button 
            onClick={() => {
              const headers = ["ID","Company","Contact","Email","Status","Source","Assigned To","Created By","Created At"];
              const rows = leads.map(l => [l.id,`"${(l.company_name||'').replace(/"/g,'""')}"`,`"${(l.contact_name||'').replace(/"/g,'""')}"`,l.email||'',l.status||'',l.source||'',l.assigned_to_name||'',l.created_by_name||'',new Date(l.created_at).toLocaleDateString()]);
              const csv = "data:text/csv;charset=utf-8,"+headers.join(",")+"\n"+rows.map(e=>e.join(",")).join("\n");
              const link = document.createElement("a"); link.setAttribute("href",encodeURI(csv)); link.setAttribute("download","salespulse_leads_export.csv"); document.body.appendChild(link); link.click(); document.body.removeChild(link);
            }}
            className="glass-button text-slate-600 flex items-center gap-2 hover:text-primary-600"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button 
            onClick={() => { setEditingLead(null); setIsModalOpen(true); }}
            className="glass-button-primary flex items-center gap-2 relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            <Plus size={18} className="relative z-10" />
            <span className="relative z-10">New Lead</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 space-y-3 border-t-4 border-t-primary-500 rounded-xl">
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search leads by name or company..." className="w-full glass-input pl-10 h-11" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <select className="glass-input h-11 min-w-[130px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="FIRST_OUTREACH">First Outreach</option>
            <option value="FOLLOW_UP">Follow Up</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="CONVERTED">Converted</option>
            <option value="LOST">Lost</option>
          </select>
          <select className="glass-input h-11 min-w-[130px]" value={filterBDE} onChange={(e) => setFilterBDE(e.target.value)}>
            <option value="ALL">All BDEs</option>
            {uniqueBDEs.map(bde => <option key={bde} value={bde}>{bde}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-xs font-medium text-slate-500">Date Range:</label>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          <span className="text-slate-400 text-sm">to</span>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          {(filterDateFrom || filterDateTo || filterBDE !== 'ALL' || filterStatus !== 'ALL') && (
            <button onClick={() => { setFilterDateFrom(''); setFilterDateTo(''); setFilterBDE('ALL'); setFilterStatus('ALL'); }} className="text-xs text-red-500 hover:text-red-700 font-medium">Clear Filters</button>
          )}
        </div>
      </div>

      {/* RBAC Legend */}
      {!isAdminOrManager && (
        <div className="flex items-center gap-4 text-xs flex-wrap">
          <span className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-600 px-3 py-1.5 rounded-full font-medium">
            <Edit size={12} /> Your leads — editable
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-500 px-3 py-1.5 rounded-full font-medium">
            <Lock size={12} /> Others' leads — read-only
          </span>
        </div>
      )}

      {/* Table */}
      <div className="glass-panel relative overflow-hidden flex-1 shrink-0 rounded-2xl shadow-glass border border-glass-border flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
            <span className="ml-3 text-slate-500 font-medium">Fetching leads...</span>
          </div>
        ) : (
          <div className="overflow-x-auto w-full h-full custom-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap compact-table">
              <thead className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-glass-border text-sm font-semibold text-slate-600 shadow-sm">
                <tr>
                  <th className="p-4 pl-6 w-12"><input type="checkbox" className="rounded text-primary-500 h-4 w-4" onChange={handleSelectAll} checked={selectedLeads.length > 0 && selectedLeads.length === filteredLeads.length} /></th>
                  <th className="p-4 font-semibold text-slate-700">Lead Info</th>
                  <th className="p-4 font-semibold text-slate-700">Contact Details</th>
                  <th className="p-4 font-semibold text-slate-700">Status</th>
                  <th className="p-4 font-semibold text-slate-700">Assignee / Created By</th>
                  <th className="p-4 font-semibold text-slate-700">Created At</th>
                  <th className="p-4 font-semibold text-slate-700 text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border">
                <AnimatePresence>
                  {filteredLeads.map((lead, idx) => {
                    const editable = canEditRecord(lead);
                    const deletable = canDeleteRecord(lead);
                    return (
                      <motion.tr 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.03, 0.4) }}
                        key={lead.id} 
                        className={`group transition-colors ${
                          selectedLeads.includes(lead.id) ? 'bg-primary-50/50' :
                          editable ? 'hover:bg-white/40' : 'hover:bg-slate-50/60 opacity-90'
                        }`}
                      >
                        <td className="p-4 pl-6"><input type="checkbox" checked={selectedLeads.includes(lead.id)} onChange={() => handleSelectOne(lead.id)} className="rounded text-primary-500 h-4 w-4 cursor-pointer" /></td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 border border-white flex items-center justify-center font-bold text-slate-600 shadow-sm">
                              {(lead.company_name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-slate-800">{lead.company_name}</p>
                                {!editable && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 text-slate-400 text-[10px] font-semibold rounded border border-slate-200">
                                    <Lock size={9} /> Read-only
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500">{lead.lead_id} • Src: {lead.source}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-medium text-slate-800">{lead.contact_name}</p>
                          <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                            <Mail size={10} /> {lead.email}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS_COLORS[lead.status] || STATUS_COLORS['NEW']}`}>
                            {lead.status?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold border border-primary-200">
                              {(lead.assigned_to_name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-700">{lead.assigned_to_name || 'Unassigned'}</p>
                              {lead.created_by_name && lead.created_by_name !== lead.assigned_to_name && (
                                <p className="text-xs text-slate-400">by {lead.created_by_name}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-slate-600">
                          <span className="flex items-center gap-1.5">
                            <Calendar size={14} className="text-slate-400" />
                            {new Date(lead.created_at).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {lead.status !== 'CONVERTED' && (
                              <button 
                                onClick={async () => {
                                  const ok = await confirm({ title: 'Convert to Opportunity', message: `Convert ${lead.company_name} to an Opportunity?`, variant: 'success', confirmText: 'Yes, Convert' });
                                  if (ok) {
                                    try {
                                      await axiosInstance.post(`leads/${lead.id}/convert/`);
                                      addToast('Lead converted successfully!', 'success');
                                      fetchLeads();
                                    } catch (error) {
                                      addToast("Error: " + (error.response?.data?.detail || error.message), 'error');
                                    }
                                  }
                                }}
                                className="p-2 text-emerald-500 hover:text-emerald-700 transition-colors rounded-lg hover:bg-emerald-50 flex items-center gap-1 text-xs font-bold"
                                title="Convert to Opportunity"
                              >
                                <Target size={18} />
                                <span className="hidden lg:inline">CONVERT</span>
                              </button>
                            )}
                            {/* Edit */}
                            <button 
                              onClick={() => handleEdit(lead)}
                              disabled={!editable}
                              className={`p-2 rounded-lg transition-colors ${editable ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
                              title={editable ? 'Edit Lead' : 'Read-only — not your lead'}
                            >
                              <Edit size={18} />
                            </button>
                            {/* Delete */}
                            <button 
                              onClick={() => handleDelete(lead)}
                              disabled={!deletable}
                              className={`p-2 rounded-lg transition-colors ${deletable ? 'text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
                              title={deletable ? 'Delete Lead' : 'Read-only — not your lead'}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredLeads.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 bg-white/50 backdrop-blur-sm z-10">
            <Users size={48} className="text-slate-400 mb-4" />
            <h3 className="text-xl font-bold text-slate-800">No leads found</h3>
            <p className="text-slate-500 max-w-sm mt-2">{searchTerm ? "Try adjusting your search." : "Add a new lead to get started."}</p>
            {!searchTerm && (
              <button onClick={() => { setEditingLead(null); setIsModalOpen(true); }} className="mt-6 px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-xl shadow-lg shadow-primary-500/30 transition-all flex items-center gap-2">
                <Plus size={18} /> Add First Lead
              </button>
            )}
          </motion.div>
        )}
      </div>

      {/* Footer */}
      {!loading && (
        <div className="flex items-center justify-between text-sm text-slate-500 mt-2 px-2">
          <span className="font-medium bg-white/50 px-3 py-1 rounded-lg border border-glass-border shadow-sm">
            Showing {filteredLeads.length} of {leads.length} leads
          </span>
        </div>
      )}

      <LeadModal 
        isOpen={isModalOpen} 
        onClose={() => { setIsModalOpen(false); setEditingLead(null); }} 
        onSuccess={fetchLeads}
        lead={editingLead}
      />
    </motion.div>
  );
}
