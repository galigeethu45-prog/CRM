import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Phone, Search, Plus, Loader2, Edit, Trash2, Lock, Download, Upload } from 'lucide-react';
import axiosInstance from '../api/axios';
import OutreachModal from '../components/modals/OutreachModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';

const STATUS_COLORS = {
  FRESH: 'bg-blue-100 text-blue-700',
  NEW: 'bg-green-100 text-green-700',
  CONNECTED: 'bg-purple-100 text-purple-700',
  FOLLOWED_UP: 'bg-amber-100 text-amber-700',
  QUALIFIED: 'bg-emerald-100 text-emerald-700',
  MEETING_SCHEDULED: 'bg-cyan-100 text-cyan-700',
  UNQUALIFIED: 'bg-red-100 text-red-700',
  PROPOSAL: 'bg-indigo-100 text-indigo-700',
  PRE_SALES: 'bg-pink-100 text-pink-700',
  OPPORTUNITY: 'bg-teal-100 text-teal-700',
};

export default function OutreachPipeline() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { canEditRecord, canDeleteRecord, isAdminOrManager } = usePermissions();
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
      console.error('Error fetching outreach records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (outreach) => {
    if (!canEditRecord(outreach)) {
      addToast('You can only edit outreach records you created.', 'error');
      return;
    }
    setEditingOutreach(outreach);
    setIsModalOpen(true);
  };

  const handleDelete = async (outreach) => {
    if (!canDeleteRecord(outreach)) {
      addToast('You can only delete outreach records you created.', 'error');
      return;
    }
    const ok = await confirm({
      title: 'Delete Outreach',
      message: 'Are you sure you want to delete this outreach record?',
      variant: 'danger',
      confirmText: 'Yes, Delete',
    });
    if (ok) {
      try {
        await axiosInstance.delete(`outreach-pipeline/${outreach.id}/`);
        addToast('Outreach record deleted.', 'success');
        fetchOutreaches();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredOutreaches = outreaches.filter((o) => {
    const matchesSearch = (o.db_record_company || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || o.status === filterStatus;
    const matchesDate =
      (!filterDateFrom || o.first_outreach_date >= filterDateFrom) &&
      (!filterDateTo || o.first_outreach_date <= filterDateTo);
    return matchesSearch && matchesStatus && matchesDate;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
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
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              const link = document.createElement("a");
              link.href = "/outreach_import_template.csv";
              link.download = "outreach_import_template.csv";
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
                  const response = await axiosInstance.post('outreach-pipeline/bulk_upload/', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                  });
                  addToast(response.data.detail || 'Import successful', 'success');
                  fetchOutreaches();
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
              setEditingOutreach(null);
              setIsModalOpen(true);
            }}
            className="glass-button-primary flex items-center gap-2"
          >
            <Plus size={18} />
            <span>New Outreach</span>
          </button>
        </div>
      </div>

      {/* RBAC Legend for Sales Reps */}
      {!isAdminOrManager && (
        <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
          <Lock size={12} className="shrink-0" />
          <span>
            <strong>Sales Rep view:</strong> You can edit and delete only the outreach records you created.
            Records created by others are read-only.
          </span>
        </div>
      )}

      {/* Filters */}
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
          <input
            type="date"
            className="glass-input h-9 text-sm"
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
          />
          <span className="text-slate-400 text-sm">to</span>
          <input
            type="date"
            className="glass-input h-9 text-sm"
            value={filterDateTo}
            onChange={(e) => setFilterDateTo(e.target.value)}
          />
          {(filterDateFrom || filterDateTo || filterStatus !== 'ALL') && (
            <button
              onClick={() => {
                setFilterDateFrom('');
                setFilterDateTo('');
                setFilterStatus('ALL');
              }}
              className="text-xs text-red-500 hover:text-red-700 font-medium"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Cards */}
      <div className="glass-panel p-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOutreaches.map((outreach) => {
              const editable = canEditRecord(outreach);
              const deletable = canDeleteRecord(outreach);
              return (
                <div
                  key={outreach.id}
                  className="p-4 bg-white rounded-lg border border-slate-200 list-item-hover"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      {/* Company + read-only badge */}
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-800">{outreach.db_record_company}</h3>
                        {!editable && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                            <Lock size={9} /> Read-only
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-slate-500">Lead: {outreach.db_record_lead_number}</p>

                      {/* Created by */}
                      {outreach.created_by_name && (
                        <p className="text-[10px] text-slate-400 italic mt-0.5">
                          by {outreach.created_by_name}
                        </p>
                      )}

                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-600">
                        <span>Source: {outreach.source || 'N/A'}</span>
                        <span>Method: {outreach.method_display || 'N/A'}</span>
                        <span>Date: {outreach.first_outreach_date || 'Not set'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[outreach.status] || 'bg-slate-100 text-slate-600'}`}
                      >
                        {outreach.status_display}
                      </span>

                      {/* Edit Button */}
                      <button
                        onClick={() => handleEdit(outreach)}
                        disabled={!editable}
                        className={`p-2 rounded-lg transition-colors ${
                          editable
                            ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer'
                            : 'text-slate-300 cursor-not-allowed'
                        }`}
                        title={editable ? 'Edit Outreach' : 'Read-only — not your record'}
                      >
                        <Edit size={18} />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDelete(outreach)}
                        disabled={!deletable}
                        className={`p-2 rounded-lg transition-colors ${
                          deletable
                            ? 'text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer'
                            : 'text-slate-300 cursor-not-allowed'
                        }`}
                        title={deletable ? 'Delete Outreach' : 'Read-only — not your record'}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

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
