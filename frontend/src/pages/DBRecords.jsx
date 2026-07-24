import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Database, Search, Plus, Filter, Download, Upload, 
  Mail, Calendar, Loader2,
  CheckCircle, AlertCircle, XCircle, Info, Edit, Trash2, Lock
} from 'lucide-react';
import axiosInstance from '../api/axios';
import DBRecordModal from '../components/modals/DBRecordModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';

const DATA_STATUS_COLORS = {
  'FULL': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'LIMITED': 'bg-amber-100 text-amber-700 border-amber-200',
  'INCOMPLETE': 'bg-orange-100 text-orange-700 border-orange-200',
  'NO_RECORD': 'bg-red-100 text-red-700 border-red-200',
};

const EMAIL_VALIDATION_COLORS = {
  'MATCH': 'bg-green-100 text-green-700',
  'MISMATCH': 'bg-red-100 text-red-700',
  'PERSONAL_EMAIL': 'bg-yellow-100 text-yellow-700',
  'MISSING_INFO': 'bg-gray-100 text-gray-700',
};

export default function DBRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecords, setSelectedRecords] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterBDE, setFilterBDE] = useState('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { canEditRecord, canDeleteRecord, isAdminOrManager } = usePermissions();

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    try {
      const response = await axiosInstance.get('db-records/');
      setRecords(response.data);
    } catch (error) {
      console.error("Error fetching DB records:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedRecords(records.map(r => r.serial_number));
    else setSelectedRecords([]);
  };

  const handleSelectOne = (id) => {
    if (selectedRecords.includes(id)) setSelectedRecords(selectedRecords.filter(r => r !== id));
    else setSelectedRecords([...selectedRecords, id]);
  };

  const handleConvertToLead = async (recordId) => {
    const ok = await confirm({ title: 'Convert to Lead?', message: 'This will create a new Lead from this DB Record.', variant: 'success', confirmText: 'Yes, Convert' });
    if (ok) {
      try {
        await axiosInstance.post(`db-records/${recordId}/convert_to_lead/`);
        addToast('Successfully converted to Lead!', 'success');
        fetchRecords();
      } catch (error) {
        addToast('Error converting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const handleDelete = async (record) => {
    if (!canDeleteRecord(record)) {
      addToast("You can only delete records you created.", 'error');
      return;
    }
    const ok = await confirm({ title: 'Delete Record?', message: 'This action cannot be undone.', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`db-records/${record.serial_number}/`);
        addToast('Record deleted successfully', 'success');
        fetchRecords();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const handleEdit = (record) => {
    if (!canEditRecord(record)) {
      addToast("You can only edit records you created.", 'error');
      return;
    }
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const filteredRecords = records.filter(r => {
    const matchesSearch = r.company_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         r.contact_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         r.lead_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'ALL' || r.data_status === filterStatus;
    const matchesBDE = filterBDE === 'ALL' || (r.bde_name || 'Unassigned') === filterBDE;
    const matchesDate = (!filterDateFrom || r.db_date >= filterDateFrom) && 
                       (!filterDateTo || r.db_date <= filterDateTo);
    return matchesSearch && matchesFilter && matchesBDE && matchesDate;
  });

  const uniqueBDEs = [...new Set(records.map(r => r.bde_name || 'Unassigned'))];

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
              <Database size={24} />
            </div>
            DB Records
          </h1>
          <p className="text-slate-500 mt-1">Manage your prospect database and track data quality.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative group">
            <input 
              type="file" 
              accept=".csv"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append('file', file);
                try {
                  setLoading(true);
                  const response = await axiosInstance.post('db-records/bulk_upload/', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                  });
                  addToast(response.data.detail, 'success');
                  fetchRecords();
                } catch (err) {
                  addToast("Import failed: " + (err.response?.data?.error || err.message), 'error');
                } finally {
                  setLoading(false);
                }
              }}
            />
            <button className="glass-button text-slate-600 flex items-center gap-2 hover:text-primary-600 pointer-events-none">
              <Upload size={18} />
              <span className="hidden sm:inline">Import CSV</span>
            </button>
          </div>
          <a href="/db_records_import_template.csv" download className="glass-button text-slate-600 flex items-center gap-2 hover:text-primary-600">
            <Download size={18} />
            <span className="hidden sm:inline">Template</span>
          </a>
          <button 
            onClick={() => {
              const headers = ["Lead Number","Company Name","Website","Industry","Location","Country","Revenue","Employee Count","ERP System","Contact Name","Designation","Email","Mobile Number","Direct Number","LinkedIn","Email Validation","Data Status","BDE","DB Date"];
              const rows = records.map(r => [
                r.lead_number,`"${(r.company_name||'').replace(/"/g,'""')}"`,r.website||'',r.industry||'',r.location||'',r.country||'',r.revenue||'',r.employee_count||'',r.erp_system||'',`"${(r.contact_name||'').replace(/"/g,'""')}"`,r.designation||'',r.email||'',r.mobile_number||'',r.direct_number||'',r.linkedin||'',r.email_validation_display||'',r.data_status_display||'',r.bde_name||'',r.db_date||''
              ]);
              const csv = "data:text/csv;charset=utf-8,"+headers.join(",")+"\n"+rows.map(e=>e.join(",")).join("\n");
              const link = document.createElement("a");
              link.setAttribute("href", encodeURI(csv));
              link.setAttribute("download", "db_records_export.csv");
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="glass-button text-slate-600 flex items-center gap-2 hover:text-primary-600"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button 
            onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
            className="glass-button-primary flex items-center gap-2 relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            <Plus size={18} className="relative z-10" />
            <span className="relative z-10">New Record</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 flex flex-col gap-4 border-t-4 border-t-primary-500 rounded-xl">
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by company, contact, or lead number..." 
              className="w-full glass-input pl-10 h-11"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            <select className="glass-input h-11 min-w-[130px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="ALL">All Status</option>
              <option value="FULL">Full Record</option>
              <option value="LIMITED">Limited</option>
              <option value="INCOMPLETE">Incomplete</option>
              <option value="NO_RECORD">No Record</option>
            </select>
            <select className="glass-input h-11 min-w-[130px]" value={filterBDE} onChange={(e) => setFilterBDE(e.target.value)}>
              <option value="ALL">All BDEs</option>
              {uniqueBDEs.map(bde => <option key={bde} value={bde}>{bde}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-xs font-medium text-slate-500">Date Range:</label>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          <span className="text-slate-400 text-sm">to</span>
          <input type="date" className="glass-input h-9 text-sm" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          {(filterDateFrom || filterDateTo || filterBDE !== 'ALL' || filterStatus !== 'ALL') && (
            <button onClick={() => { setFilterDateFrom(''); setFilterDateTo(''); setFilterBDE('ALL'); setFilterStatus('ALL'); }} className="text-xs text-red-500 hover:text-red-700 font-medium">
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Full Records', count: records.filter(r => r.data_status === 'FULL').length, icon: CheckCircle, color: 'emerald' },
          { label: 'Limited', count: records.filter(r => r.data_status === 'LIMITED').length, icon: AlertCircle, color: 'amber' },
          { label: 'Incomplete', count: records.filter(r => r.data_status === 'INCOMPLETE').length, icon: Info, color: 'orange' },
          { label: 'Total Records', count: records.length, icon: Database, color: 'primary' },
        ].map(({ label, count, icon: Icon, color }) => (
          <div key={label} className="glass-panel p-4 stats-card">
            <div className="flex items-center gap-3">
              <div className={`p-2 bg-${color}-100 rounded-lg`}>
                <Icon size={20} className={`text-${color}-600`} />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">{label}</p>
                <p className="text-2xl font-bold text-slate-800">{count}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* RBAC Legend */}
      {!isAdminOrManager && (
        <div className="flex items-center gap-4 text-xs text-slate-500 px-1 flex-wrap">
          <span className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-600 px-3 py-1.5 rounded-full font-medium">
            <Edit size={12} /> Your records — editable
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-500 px-3 py-1.5 rounded-full font-medium">
            <Lock size={12} /> Others' records — read-only
          </span>
        </div>
      )}

      {/* Records Table */}
      <div className="glass-panel relative overflow-hidden flex-1 shrink-0 rounded-2xl shadow-glass border border-glass-border flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 md:w-12 md:h-12 text-primary-500 animate-spin" />
            <span className="ml-3 text-slate-500 font-medium md:text-lg">Loading records...</span>
          </div>
        ) : (
          <div className="overflow-x-auto w-full h-full custom-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap compact-table">
              <thead className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-glass-border text-sm font-semibold text-slate-600 shadow-sm">
                <tr>
                  <th className="p-4 pl-6 w-12">
                    <input type="checkbox" className="rounded text-primary-500 focus:ring-primary-500 h-4 w-4" onChange={handleSelectAll} />
                  </th>
                  <th className="p-4 font-semibold text-slate-700">Lead #</th>
                  <th className="p-4 font-semibold text-slate-700">Company Info</th>
                  <th className="p-4 font-semibold text-slate-700">Contact Details</th>
                  <th className="p-4 font-semibold text-slate-700">Data Status</th>
                  <th className="p-4 font-semibold text-slate-700">Email Validation</th>
                  <th className="p-4 font-semibold text-slate-700">BDE / Created By</th>
                  <th className="p-4 font-semibold text-slate-700">DB Date</th>
                  <th className="p-4 font-semibold text-slate-700 text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border">
                <AnimatePresence>
                  {filteredRecords.map((record, idx) => {
                    const editable = canEditRecord(record);
                    const deletable = canDeleteRecord(record);
                    return (
                      <motion.tr 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.03, 0.4) }}
                        key={record.serial_number} 
                        className={`group transition-colors ${
                          selectedRecords.includes(record.serial_number) ? 'bg-primary-50/50' : 
                          editable ? 'hover:bg-white/40' : 'hover:bg-slate-50/60 opacity-90'
                        }`}
                      >
                        <td className="p-4 pl-6">
                          <input type="checkbox" checked={selectedRecords.includes(record.serial_number)} onChange={() => handleSelectOne(record.serial_number)} className="rounded text-primary-500 focus:ring-primary-500 h-4 w-4" />
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold text-primary-600">{record.lead_number}</span>
                            {!editable && (
                              <span title="Read-only — created by another user" className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 text-slate-400 text-[10px] font-semibold rounded border border-slate-200">
                                <Lock size={9} /> Read-only
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-slate-800">{record.company_name}</p>
                          <p className="text-xs text-slate-500">{record.industry || 'N/A'} • {record.location || 'N/A'}</p>
                        </td>
                        <td className="p-4">
                          <p className="font-medium text-slate-800">{record.contact_name}</p>
                          <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                            {record.email && <span className="flex items-center gap-1"><Mail size={10} /> {record.email}</span>}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${DATA_STATUS_COLORS[record.data_status]}`}>
                            {record.data_status_display}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 text-xs font-semibold rounded ${EMAIL_VALIDATION_COLORS[record.email_validation]}`}>
                            {record.email_validation_display}
                          </span>
                        </td>
                        <td className="p-4">
                          <p className="text-sm font-medium text-slate-700">{record.bde_name || 'Unassigned'}</p>
                          {record.created_by_name && record.created_by_name !== record.bde_name && (
                            <p className="text-xs text-slate-400 mt-0.5">by {record.created_by_name}</p>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-sm text-slate-600">{record.db_date ? new Date(record.db_date).toLocaleDateString() : '—'}</span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Edit button — disabled for others' records */}
                            <button 
                              onClick={() => handleEdit(record)}
                              disabled={!editable}
                              className={`p-2 rounded-lg transition-colors ${editable ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
                              title={editable ? 'Edit Record' : 'Read-only — not your record'}
                            >
                              <Edit size={18} />
                            </button>
                            {/* Delete button — disabled for others' records */}
                            <button 
                              onClick={() => handleDelete(record)}
                              disabled={!deletable}
                              className={`p-2 rounded-lg transition-colors ${deletable ? 'text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer' : 'text-slate-300 cursor-not-allowed'}`}
                              title={deletable ? 'Delete Record' : 'Read-only — not your record'}
                            >
                              <Trash2 size={18} />
                            </button>
                            {/* Convert button — available for all */}
                            {!record.is_converted_to_lead && (
                              <button 
                                onClick={() => handleConvertToLead(record.serial_number)}
                                className="p-2 text-emerald-500 hover:text-emerald-700 transition-colors rounded-lg hover:bg-emerald-50 text-xs font-bold"
                                title="Convert to Lead"
                              >
                                CONVERT
                              </button>
                            )}
                            {record.is_converted_to_lead && (
                              <span className="text-xs text-emerald-600 font-bold">✓ CONVERTED</span>
                            )}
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

        {!loading && filteredRecords.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 bg-white/50 backdrop-blur-sm z-10">
            <Database size={48} className="text-slate-400 mb-4" />
            <h3 className="text-xl font-bold text-slate-800">No records found</h3>
            <p className="text-slate-500 max-w-sm mt-2">{searchTerm ? "Try adjusting your search criteria." : "Start by adding your first DB record."}</p>
          </motion.div>
        )}
      </div>

      {/* Pagination Footer */}
      {!loading && (
        <div className="flex items-center justify-between text-sm text-slate-500 mt-2 px-2">
          <span className="font-medium bg-white/50 px-3 py-1 rounded-lg border border-glass-border shadow-sm">
            Showing {filteredRecords.length} of {records.length} records
          </span>
        </div>
      )}

      <DBRecordModal 
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingRecord(null); }}
        onSuccess={fetchRecords}
        record={editingRecord}
      />
    </motion.div>
  );
}
