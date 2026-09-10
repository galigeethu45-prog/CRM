import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Search, Plus, Loader2, Clock, AlertCircle, Edit, Trash2, Lock, Download, Upload } from 'lucide-react';
import axiosInstance from '../api/axios';
import FollowUpModal from '../components/modals/FollowUpModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';

const PRIORITY_COLORS = {
  'HIGH': 'bg-red-100 text-red-700 border-red-200',
  'MEDIUM': 'bg-amber-100 text-amber-700 border-amber-200',
  'LOW': 'bg-green-100 text-green-700 border-green-200',
};

const STATUS_COLORS = {
  'COMPLETED': 'bg-slate-100 text-slate-700',
  'UPCOMING': 'bg-blue-100 text-blue-700',
  'DUE_TODAY': 'bg-orange-100 text-orange-700',
  'OVERDUE': 'bg-red-100 text-red-700',
};

export default function FollowUps() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { canEditRecord, canDeleteRecord, isAdminOrManager } = usePermissions();
  const [followups, setFollowups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterBDE, setFilterBDE] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFollowup, setEditingFollowup] = useState(null);

  useEffect(() => {
    fetchFollowups();
  }, []);

  const fetchFollowups = async () => {
    try {
      const response = await axiosInstance.get('followups/');
      setFollowups(response.data);
    } catch (error) {
      console.error("Error fetching follow-ups:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (followup) => {
    if (!canDeleteRecord(followup)) {
      addToast('You can only delete follow-ups you created.', 'error');
      return;
    }
    const ok = await confirm({ title: 'Delete Follow-up', message: 'Are you sure you want to delete this follow-up?', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`followups/${followup.id}/`);
        fetchFollowups();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredFollowups = followups.filter(f => {
    const matchesSearch = f.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPriority = filterPriority === 'ALL' || f.followup_priority === filterPriority;
    const matchesBDE = filterBDE === 'ALL' || (f.bde_name || 'Unassigned') === filterBDE;
    const matchesDate = (!filterDateFrom || f.date >= filterDateFrom) && 
                       (!filterDateTo || f.date <= filterDateTo);
    return matchesSearch && matchesPriority && matchesBDE && matchesDate;
  });

  const uniqueBDEs = [...new Set(followups.map(f => f.bde_name || 'Unassigned'))];

  const dueTodayCount = followups.filter(f => f.followup_status === 'DUE_TODAY').length;
  const overdueCount = followups.filter(f => f.followup_status === 'OVERDUE').length;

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
              <RefreshCw size={24} />
            </div>
            Follow-ups
          </h1>
          <p className="text-slate-500 mt-1">Track multiple contact attempts and follow-up activities.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              const link = document.createElement("a");
              link.href = "/followup_import_template.csv";
              link.download = "followup_import_template.csv";
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="glass-button flex items-center gap-2"
          >
            <Download size={18} />
            <span>Template</span>
          </button>
          
          <div className="relative">
            <input 
              type="file" 
              accept=".csv"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  setLoading(true);
                  const formData = new FormData();
                  formData.append('file', file);
                  const response = await axiosInstance.post('followups/bulk_upload/', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                  });
                  addToast(response.data.detail || 'Import successful', 'success');
                  fetchFollowups();
                } catch (err) {
                  addToast("Import failed: " + (err.response?.data?.error || err.message), 'error');
                } finally {
                  setLoading(false);
                  e.target.value = '';
                }
              }}
            />
            <button className="glass-button flex items-center gap-2 pointer-events-none">
              <Upload size={18} />
              <span>Import</span>
            </button>
          </div>

          <button 
            onClick={() => {
              setEditingFollowup(null);
              setIsModalOpen(true);
            }}
            className="glass-button-primary flex items-center gap-2"
          >
            <Plus size={18} />
            <span>New Follow-up</span>
          </button>
        </div>
      </div>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-panel p-4 border-l-4 border-orange-500 stats-card">
          <div className="flex items-center gap-3">
            <Clock size={24} className="text-orange-600" />
            <div>
              <p className="text-sm text-slate-600">Due Today</p>
              <p className="text-2xl font-bold text-slate-800">{dueTodayCount}</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 border-l-4 border-red-500 stats-card">
          <div className="flex items-center gap-3">
            <AlertCircle size={24} className="text-red-600" />
            <div>
              <p className="text-sm text-slate-600">Overdue</p>
              <p className="text-2xl font-bold text-slate-800">{overdueCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* RBAC Legend for Sales Reps */}
      {!isAdminOrManager && (
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700">
          <Lock size={12} className="shrink-0" />
          <span>
            <strong>Sales Rep view:</strong> You can edit and delete only the follow-ups you created.
            Follow-ups created by others are read-only.
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="glass-panel p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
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
            className="glass-input h-11 min-w-[130px]"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select 
            className="glass-input h-11 min-w-[130px]"
            value={filterBDE}
            onChange={(e) => setFilterBDE(e.target.value)}
          >
            <option value="ALL">All BDEs</option>
            {uniqueBDEs.map(bde => (
              <option key={bde} value={bde}>{bde}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-xs font-medium text-slate-500">Date Range:</label>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          <span className="text-slate-400 text-sm">to</span>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          {(filterDateFrom || filterDateTo || filterBDE !== 'ALL' || filterPriority !== 'ALL') && (
            <button onClick={() => { setFilterDateFrom(''); setFilterDateTo(''); setFilterBDE('ALL'); setFilterPriority('ALL'); }} className="text-xs text-red-500 hover:text-red-700 font-medium">Clear Filters</button>
          )}
        </div>
      </div>

      {/* Follow-ups List */}
      <div className="glass-panel p-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFollowups.map((followup) => {
              const editable = canEditRecord(followup);
              const deletable = canDeleteRecord(followup);
              return (
                <div key={followup.id} className={`p-4 bg-white rounded-lg border border-slate-200 list-item-hover transition-opacity ${!editable ? 'opacity-80' : ''}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-800">{followup.company_name}</h3>
                          {!editable && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                              <Lock size={9} /> Read-only
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500">Follow-up #{followup.followup_number}</span>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${PRIORITY_COLORS[followup.followup_priority]}`}>
                          {followup.priority_display}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{followup.subject}</p>
                      
                      {/* Created by */}
                      {followup.created_by_name && (
                        <p className="text-[10px] text-slate-400 italic mb-2">
                          by {followup.created_by_name}
                        </p>
                      )}

                      <div className="flex items-center gap-4 text-xs text-slate-500 mb-2">
                        <span>Date: {followup.date}</span>
                        <span>Mode: {followup.mode_display}</span>
                        <span>Response: {followup.response_display}</span>
                        <span>Aging: {followup.aging_display}</span>
                      </div>
                      {followup.next_due_date && (
                        <p className="text-xs text-slate-600 mt-2">
                          Next Due: {followup.next_due_date} 
                          {followup.overdue_days > 0 && <span className="text-red-600 font-bold ml-2">({followup.overdue_days} days overdue)</span>}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[followup.followup_status]}`}>
                        {followup.status_display}
                      </span>
                      {/* Edit Button */}
                      <button 
                        onClick={() => {
                          if (!editable) {
                            addToast('You can only edit follow-ups you created.', 'error');
                            return;
                          }
                          setEditingFollowup(followup);
                          setIsModalOpen(true);
                        }}
                        disabled={!editable}
                        className={`p-2 rounded-lg transition-colors ${
                          editable
                            ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer'
                            : 'text-slate-300 cursor-not-allowed'
                        }`}
                        title={editable ? 'Edit Follow-up' : 'Read-only — not your record'}
                      >
                        <Edit size={18} />
                      </button>
                      {/* Delete Button */}
                      <button 
                        onClick={() => handleDelete(followup)}
                        disabled={!deletable}
                        className={`p-2 rounded-lg transition-colors ${
                          deletable
                            ? 'text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer'
                            : 'text-slate-300 cursor-not-allowed'
                        }`}
                        title={deletable ? 'Delete Follow-up' : 'Read-only — not your record'}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredFollowups.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <RefreshCw size={48} className="mx-auto mb-4 text-slate-300" />
                <p>No follow-ups found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      <FollowUpModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingFollowup(null);
        }}
        onSuccess={fetchFollowups}
        followup={editingFollowup}
      />
    </motion.div>
  );
}
