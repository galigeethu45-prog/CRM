import { useState, useEffect } from 'react';
import { 
  Database, Search, Plus, Download, Upload, 
  Mail, Edit, Trash2, Lock, Loader2, ChevronRight, ChevronLeft,
  CheckCircle, AlertCircle, Info, Phone
} from 'lucide-react';
import axiosInstance from '../api/axios';
import DBRecordModal from '../components/modals/DBRecordModal';
import BDEAssignmentModal from '../components/modals/BDEAssignmentModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';

const DATA_STATUS_COLORS = {
  'FULL': 'bg-emerald-100 text-emerald-700',
  'LIMITED': 'bg-amber-100 text-amber-700',
  'INCOMPLETE': 'bg-orange-100 text-orange-700',
  'NO_RECORD': 'bg-red-100 text-red-700',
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
  const [currentPage, setCurrentPage] = useState(1);
  const [showStats, setShowStats] = useState(false);
  const recordsPerPage = 15;
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { canEditRecord, canDeleteRecord } = usePermissions();
  
  // For bulk import BDE assignment
  const [showBDEModal, setShowBDEModal] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [availableBDEs, setAvailableBDEs] = useState([]);

  useEffect(() => {
    fetchRecords();
    fetchBDEList();
  }, []);

  const fetchBDEList = async () => {
    try {
      const response = await axiosInstance.get('users/');
      // Filter only Sales Reps and store as {email, displayName}
      const bdes = response.data
        .filter(user => user.role === 'SALES_REP' && user.is_active)
        .map(user => ({
          email: user.email,
          displayName: user.full_name || user.email
        }));
      setAvailableBDEs(bdes);
    } catch (error) {
      console.error("Error fetching BDE list:", error);
    }
  };

  const fetchRecords = async () => {
    try {
      const response = await axiosInstance.get('db-records/');
      setRecords(response.data);
    } catch (error) {
      console.error("Error fetching DB records:", error);
      addToast("Error loading records", 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedRecords(records.map(r => r.serial_number));
    else setSelectedRecords([]);
  };

  const handleSelectOne = (id) => {
    setSelectedRecords(prev => 
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
    );
  };

  const handleEdit = (record) => {
    if (!canEditRecord(record)) {
      addToast("You can only edit records you created or assigned to you.", 'error');
      return;
    }
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (record) => {
    if (!canDeleteRecord(record)) {
      addToast("You can only delete records you created or assigned to you.", 'error');
      return;
    }
    const ok = await confirm({ title: 'Delete Record?', message: 'This action cannot be undone.', variant: 'danger' });
    if (ok) {
      try {
        await axiosInstance.delete(`db-records/${record.serial_number}/`);
        addToast('Record deleted successfully', 'success');
        fetchRecords();
      } catch (error) {
        addToast('Error deleting record', 'error');
      }
    }
  };

  const handleConvertToLead = async (recordId) => {
    const record = records.find(r => r.serial_number === recordId);
    if (record?.data_status !== 'FULL') {
      addToast('Only Full Records can be converted to Leads', 'error');
      return;
    }
    const ok = await confirm({ title: 'Convert to Lead?', message: 'This will create a new Lead from this DB Record.', variant: 'success' });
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

  // Handle bulk import with BDE assignment
  const handleBulkImport = async (assignTo) => {
    if (!pendingFile) return;
    
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('file', pendingFile);
      formData.append('assign_to', assignTo);
      formData.append('use_today_date', 'true');
      
      const response = await axiosInstance.post('db-records/bulk_upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Show success message
      addToast(response.data.detail || 'Import successful', 'success');
      
      // Show errors if any
      if (response.data.errors && response.data.errors.length > 0) {
        console.log('Import errors:', response.data.errors);
        response.data.errors.slice(0, 3).forEach(err => {
          addToast(err, 'warning');
        });
      }
      
      // Refresh records after a short delay to ensure backend commits
      await new Promise(resolve => setTimeout(resolve, 500));
      await fetchRecords();
      
    } catch (err) {
      console.error('Import error:', err);
      const errorMsg = err.response?.data?.error || err.response?.data?.detail || err.message;
      addToast("Import failed: " + errorMsg, 'error');
    } finally {
      setLoading(false);
      setPendingFile(null);
    }
  };

  const filteredRecords = records.filter(r => {
    const matchesSearch = r.company_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         r.contact_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         r.lead_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || r.data_status === filterStatus;
    const matchesBDE = filterBDE === 'ALL' || (r.bde_name || 'Unassigned') === filterBDE;
    return matchesSearch && matchesStatus && matchesBDE;
  });

  const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredRecords.slice(indexOfFirstRecord, indexOfLastRecord);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus, filterBDE]);

  const uniqueBDEs = [...new Set(records.map(r => r.bde_name || 'Unassigned'))];
  
  const stats = [
    { label: 'Full Records', count: records.filter(r => r.data_status === 'FULL').length, color: 'emerald', icon: CheckCircle },
    { label: 'Limited', count: records.filter(r => r.data_status === 'LIMITED').length, color: 'amber', icon: AlertCircle },
    { label: 'Incomplete', count: records.filter(r => r.data_status === 'INCOMPLETE').length, color: 'orange', icon: AlertCircle },
    { label: 'No Record', count: records.filter(r => r.data_status === 'NO_RECORD').length, color: 'red', icon: Info },
  ];

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* HEADER WITH FILTERS */}
      <div className="bg-white border-b border-slate-300 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Title + Stats Toggle */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Database size={22} className="text-primary-600" />
              <div>
                <h1 className="text-lg font-bold text-slate-900">DB Records</h1>
                <p className="text-xs text-slate-500">{filteredRecords.length} total</p>
              </div>
            </div>
            
            {/* Toggle Stats Button */}
            <button
              onClick={() => setShowStats(!showStats)}
              className="ml-4 px-3 py-1.5 text-xs font-semibold border-2 border-primary-500 text-primary-600 rounded-full hover:bg-primary-50 transition-colors"
            >
              {showStats ? '⊖ Hide' : '⊕ Stats'}
            </button>
          </div>

          {/* SEARCH */}
          <div className="flex-1 max-w-xs">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search records..." 
                className="w-full pl-9 pr-3 py-2 text-sm border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* FILTERS */}
          <select 
            className="text-sm px-3 py-2 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="FULL">Full Record</option>
            <option value="LIMITED">Limited</option>
            <option value="INCOMPLETE">Incomplete</option>
            <option value="NO_RECORD">No Record</option>
          </select>

          <select 
            className="text-sm px-3 py-2 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            value={filterBDE}
            onChange={(e) => setFilterBDE(e.target.value)}
          >
            <option value="ALL">All BDEs</option>
            {uniqueBDEs.map(bde => <option key={bde} value={bde}>{bde}</option>)}
          </select>

          {/* BUTTONS - Consistent Style */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {selectedRecords.length > 0 && (
              <button 
                onClick={async () => {
                  const ok = await confirm({ 
                    title: 'Delete Selected Records?', 
                    message: `This will permanently delete ${selectedRecords.length} record(s). This action cannot be undone.`, 
                    variant: 'danger' 
                  });
                  if (ok) {
                    try {
                      setLoading(true);
                      let deletedCount = 0;
                      const deleteErrors = [];
                      
                      for (const recordId of selectedRecords) {
                        try {
                          await axiosInstance.delete(`db-records/${recordId}/`);
                          deletedCount++;
                        } catch (error) {
                          deleteErrors.push(`Failed to delete ${recordId}`);
                        }
                      }
                      
                      if (deletedCount > 0) {
                        addToast(`Successfully deleted ${deletedCount} record(s)`, 'success');
                      }
                      if (deleteErrors.length > 0) {
                        addToast(`${deleteErrors.length} records failed to delete`, 'error');
                      }
                      
                      setSelectedRecords([]);
                      fetchRecords();
                    } catch (error) {
                      console.error('Bulk delete error:', error);
                      addToast('Error deleting records', 'error');
                    } finally {
                      setLoading(false);
                    }
                  }
                }}
                className="text-sm px-4 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 flex items-center gap-2 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading}
              >
                <Trash2 size={16} />
                Delete ({selectedRecords.length})
              </button>
            )}

            <button 
              onClick={() => {
                const link = document.createElement("a");
                link.href = "/db_records_import_template.csv";
                link.download = "db_records_import_template.csv";
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="text-sm px-4 py-2 border-2 border-slate-400 text-slate-700 rounded-full hover:bg-slate-100 flex items-center gap-2 font-medium transition-all"
            >
              <Download size={16} />
              Template
            </button>

            <div className="relative group">
              <input 
                type="file" 
                accept=".csv"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setPendingFile(file);
                    setShowBDEModal(true);
                  }
                  e.target.value = ''; // Reset input
                }}
              />
              <button className="text-sm px-4 py-2 border-2 border-slate-400 text-slate-700 rounded-full hover:bg-slate-100 flex items-center gap-2 pointer-events-none font-medium transition-all">
                <Upload size={16} />
                Import
              </button>
            </div>

            <button 
              onClick={() => {
                const headers = ["Lead Number","Company Name","Contact Name","Email","Data Status","BDE","DB Date"];
                const rows = filteredRecords.map(r => [
                  r.lead_number, r.company_name, r.contact_name, r.email||'', r.data_status_display, r.bde_name||'', r.db_date
                ]);
                const csv = "data:text/csv;charset=utf-8,"+headers.join(",")+"\n"+rows.map(e=>e.map(v=>`"${v}"`).join(",")).join("\n");
                const link = document.createElement("a");
                link.setAttribute("href", encodeURI(csv));
                link.setAttribute("download", "db_records.csv");
                link.click();
              }}
              className="text-sm px-4 py-2 border-2 border-slate-400 text-slate-700 rounded-full hover:bg-slate-100 flex items-center gap-2 font-medium transition-all"
            >
              <Download size={16} />
              Export
            </button>

            <button 
              onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
              className="text-sm px-4 py-2 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-full hover:shadow-lg hover:from-primary-600 hover:to-primary-700 flex items-center gap-2 font-bold transition-all"
            >
              <Plus size={16} />
              New Record
            </button>
          </div>
        </div>
      </div>

      {/* STATS TILES - Toggleable */}
      {showStats && (
        <div className="bg-white border-b border-slate-300 px-4 py-3">
          <div className="grid grid-cols-4 gap-3">
            {stats.map(stat => {
              const Icon = stat.icon;
              const colorMap = {
                'emerald': 'bg-emerald-100 text-emerald-700 border-emerald-300',
                'amber': 'bg-amber-100 text-amber-700 border-amber-300',
                'orange': 'bg-orange-100 text-orange-700 border-orange-300',
                'red': 'bg-red-100 text-red-700 border-red-300',
              };
              return (
                <div key={stat.label} className={`px-4 py-3 rounded-lg border-2 ${colorMap[stat.color]}`}>
                  <div className="flex items-center gap-2">
                    <Icon size={18} />
                    <div>
                      <p className="text-xs font-semibold opacity-75">{stat.label}</p>
                      <p className="text-xl font-bold">{stat.count}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TABLE - Clean, Dynamic */}
      <div className="flex-1 overflow-hidden flex flex-col px-4 pt-2 pb-4">
        <div className="flex-1 overflow-hidden flex flex-col rounded-lg border border-slate-300 bg-white">
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 size={32} className="text-primary-500 animate-spin" />
              </div>
            ) : (
              <>
                {/* TABLE SCROLLABLE */}
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-300">
                      <tr>
                        <th className="px-4 py-3 w-10">
                          <input type="checkbox" className="w-4 h-4 rounded" onChange={handleSelectAll} checked={selectedRecords.length === records.length && records.length > 0} />
                        </th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Lead #</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Company</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Contact</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Mobile</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Email</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Data Status</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Email Val.</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">BDE / By</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700">Date</th>
                        <th className="px-4 py-3 font-bold text-sm text-slate-700 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {currentRecords.map((record) => {
                        const editable = canEditRecord(record);
                        return (
                          <tr key={record.serial_number} className={`${editable ? 'hover:bg-slate-50' : 'hover:bg-slate-100 opacity-75'} h-16`}>
                            <td className="px-4 py-3">
                              <input type="checkbox" checked={selectedRecords.includes(record.serial_number)} onChange={() => handleSelectOne(record.serial_number)} className="w-4 h-4 rounded" />
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-mono text-sm font-bold text-primary-600">{record.lead_number}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">{record.company_name}</p>
                                <p className="text-xs text-slate-500">{record.location || 'N/A'}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-800 font-medium">{record.contact_name}</td>
                            <td className="px-4 py-3">
                              <p className="text-xs text-slate-600 whitespace-nowrap">{record.mobile_number || '—'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-xs text-slate-600 truncate">{record.email || '—'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-3 py-1 text-xs font-bold rounded-full inline-block whitespace-nowrap ${DATA_STATUS_COLORS[record.data_status]}`}>
                                {record.data_status_display}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-3 py-1 text-xs font-bold rounded-full inline-block whitespace-nowrap ${EMAIL_VALIDATION_COLORS[record.email_validation]}`}>
                                {record.email_validation_display}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div>
                                <p className="text-sm text-slate-800">{record.bde_name || 'Unassigned'}</p>
                                {record.created_by_name && <p className="text-xs text-slate-500">by {record.created_by_name}</p>}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">{record.db_date ? new Date(record.db_date).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) : '—'}</td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => handleEdit(record)}
                                  disabled={!editable}
                                  className={`p-2 rounded-lg transition-colors ${editable ? 'text-blue-500 hover:bg-blue-50' : 'text-slate-300 cursor-not-allowed'}`}
                                >
                                  <Edit size={16} />
                                </button>
                                <button 
                                  onClick={() => handleDelete(record)}
                                  disabled={!editable}
                                  className={`p-2 rounded-lg transition-colors ${editable ? 'text-red-500 hover:bg-red-50' : 'text-slate-300 cursor-not-allowed'}`}
                                >
                                  <Trash2 size={16} />
                                </button>
                                {!record.is_converted_to_lead && (
                                  <button 
                                    onClick={() => handleConvertToLead(record.serial_number)}
                                    disabled={record.data_status !== 'FULL'}
                                    className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors ${record.data_status === 'FULL' ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-300 cursor-not-allowed'}`}
                                  >
                                    CONVERT
                                  </button>
                                )}
                                {record.is_converted_to_lead && (
                                  <span className="text-xs text-emerald-600 font-bold">✓</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {currentRecords.length === 0 && (
                    <div className="flex items-center justify-center p-12 text-slate-500">
                      <p className="text-lg font-medium">No records found</p>
                    </div>
                  )}
                </div>

                {/* PAGINATION - Compact footer */}
                {totalPages > 1 && (
                  <div className="border-t border-slate-300 bg-slate-50 px-4 py-3 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">
                      Page {currentPage} of {totalPages} • Showing {indexOfFirstRecord + 1}–{Math.min(indexOfLastRecord, filteredRecords.length)} of {filteredRecords.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="p-1.5 text-primary-600 border-2 border-primary-600 rounded-full hover:bg-primary-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <div className="flex items-center gap-1">
                        {[...Array(totalPages)].map((_, i) => {
                          const page = i + 1;
                          if (totalPages > 5 && (page > currentPage + 2 || page < currentPage - 2) && page !== 1 && page !== totalPages) return null;
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`min-w-[36px] px-2 py-1.5 rounded-full font-bold text-sm transition-all ${
                                currentPage === page 
                                  ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white' 
                                  : 'border-2 border-slate-300 text-slate-700 hover:border-primary-500'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="p-1.5 text-primary-600 border-2 border-primary-600 rounded-full hover:bg-primary-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
      </div>

      <DBRecordModal 
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingRecord(null); }}
        onSuccess={fetchRecords}
        record={editingRecord}
      />
      
      <BDEAssignmentModal 
        isOpen={showBDEModal}
        onClose={() => { setShowBDEModal(false); setPendingFile(null); }}
        onConfirm={handleBulkImport}
        bdeList={availableBDEs}
      />
    </div>
  );
}
