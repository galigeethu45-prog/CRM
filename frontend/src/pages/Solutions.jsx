import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Wrench, Search, Plus, Loader2, CheckCircle, XCircle, Edit, Trash2, Filter, Calendar, Clock, Lock } from 'lucide-react';
import axiosInstance from '../api/axios';
import SolutionModal from '../components/modals/SolutionModal';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePreferences } from '../hooks/usePreferences';
import { usePermissions } from '../hooks/usePermissions';

export default function Solutions() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { formatDate, formatDateTime } = usePreferences();
  const { canManageSolutions, canEditRecord, canDeleteRecord, isAdminOrManager } = usePermissions();
  const [solutions, setSolutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'inactive'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSolution, setEditingSolution] = useState(null);

  useEffect(() => {
    fetchSolutions();
  }, []);

  const fetchSolutions = async () => {
    try {
      const response = await axiosInstance.get('solutions/');
      setSolutions(response.data);
    } catch (error) {
      console.error("Error fetching solutions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (solution) => {
    if (!canDeleteRecord(solution)) {
      addToast('You can only delete solutions you created.', 'error');
      return;
    }
    const ok = await confirm({ title: 'Delete Solution', message: 'Are you sure you want to delete this solution?', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`solutions/${solution.id}/`);
        fetchSolutions();
      } catch (error) {
        addToast('Error deleting: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredSolutions = solutions.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (s.description && s.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && s.is_active) ||
                         (statusFilter === 'inactive' && !s.is_active);
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: solutions.length,
    active: solutions.filter(s => s.is_active).length,
    inactive: solutions.filter(s => !s.is_active).length,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white shadow-lg">
              <Wrench size={24} />
            </div>
            Solutions
          </h1>
          <p className="text-slate-500 mt-1">Manage your company's service offerings and solutions catalog.</p>
        </div>
        <button 
          onClick={() => {
            setEditingSolution(null);
            setIsModalOpen(true);
          }}
          className={`glass-button-primary flex items-center gap-2 ${!isAdminOrManager ? 'hidden' : ''}`}
        >
          <Plus size={18} />
          <span>Add Solution</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* RBAC Legend for Sales Reps */}
        {!isAdminOrManager && (
          <div className="col-span-full flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700 mb-2">
            <Lock size={12} className="shrink-0" />
            <span>
              <strong>Sales Rep view:</strong> You can edit and delete only the solutions you created.
              Solutions created by others are read-only.
            </span>
          </div>
        )}
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wide">Total Solutions</p>
              <p className="text-3xl font-bold text-blue-900 mt-1">{stats.total}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-xl">
              <Wrench size={24} className="text-blue-600" />
            </div>
          </div>
        </div>

        <div className="glass-card p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wide">Active</p>
              <p className="text-3xl font-bold text-emerald-900 mt-1">{stats.active}</p>
            </div>
            <div className="p-3 bg-emerald-100 rounded-xl">
              <CheckCircle size={24} className="text-emerald-600" />
            </div>
          </div>
        </div>

        <div className="glass-card p-4 bg-gradient-to-br from-slate-50 to-gray-50 border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Inactive</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{stats.inactive}</p>
            </div>
            <div className="p-3 bg-slate-100 rounded-xl">
              <XCircle size={24} className="text-slate-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="glass-panel p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by name or description..." 
              className="w-full glass-input pl-10 h-11"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter size={18} className="text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="glass-input h-11 pr-8"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Active filters display */}
        {(searchTerm || statusFilter !== 'all') && (
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-slate-500">Active filters:</span>
            {searchTerm && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium">
                Search: "{searchTerm}"
                <button onClick={() => setSearchTerm('')} className="hover:bg-primary-100 rounded p-0.5">
                  <XCircle size={12} />
                </button>
              </span>
            )}
            {statusFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium">
                Status: {statusFilter}
                <button onClick={() => setStatusFilter('all')} className="hover:bg-primary-100 rounded p-0.5">
                  <XCircle size={12} />
                </button>
              </span>
            )}
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
              }}
              className="text-xs font-medium text-slate-500 hover:text-primary-600 underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Solutions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex flex-col items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin mb-4" />
            <p className="text-slate-500 text-sm">Loading solutions...</p>
          </div>
        ) : filteredSolutions.length === 0 ? (
          <div className="col-span-full glass-card p-12 text-center">
            <div className="p-4 bg-slate-100 rounded-2xl w-fit mx-auto mb-4">
              <Wrench size={48} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              {searchTerm || statusFilter !== 'all' ? 'No solutions found' : 'No solutions yet'}
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              {searchTerm || statusFilter !== 'all' 
                ? 'Try adjusting your search or filters' 
                : 'Get started by creating your first solution'}
            </p>
            {!searchTerm && statusFilter === 'all' && isAdminOrManager && (
              <button 
                onClick={() => {
                  setEditingSolution(null);
                  setIsModalOpen(true);
                }}
                className="glass-button-primary inline-flex items-center gap-2"
              >
                <Plus size={18} />
                <span>Add Your First Solution</span>
              </button>
            )}
          </div>
        ) : (
          filteredSolutions.map((solution, index) => (
            <motion.div
              key={solution.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-panel p-6 hover-card group relative"
            >
              {/* Status Badge */}
              <div className="absolute top-4 right-4">
                {solution.is_active ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-200">
                    <CheckCircle size={12} /> Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-bold border border-slate-200">
                    <XCircle size={12} /> Inactive
                  </span>
                )}
              </div>

              {/* Icon */}
              <div className="mb-4">
                <div className="p-3 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl w-fit">
                  <Wrench size={28} className="text-indigo-600" />
                </div>
              </div>

              {/* Content */}
              <div className="flex items-center gap-2 mb-2 pr-20">
                <h3 className="text-lg font-bold text-slate-800 line-clamp-2">
                  {solution.name}
                </h3>
                {canEditRecord && !canEditRecord(solution) && (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shrink-0">
                    <Lock size={9} /> Read-only
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mb-4 line-clamp-3 min-h-[3.75rem]">
                {solution.description || 'No description provided'}
              </p>

              {/* Created by */}
              {solution.created_by_name && (
                <p className="text-[10px] text-slate-400 italic mb-2">
                  by {solution.created_by_name}
                </p>
              )}

              {/* Timestamps */}
              <div className="space-y-1 mb-4 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Calendar size={12} />
                  <span>Created: {formatDate(solution.created_at)}</span>
                </div>
                {solution.updated_at && solution.updated_at !== solution.created_at && (
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} />
                    <span>Updated: {formatDate(solution.updated_at)}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-4 border-t border-slate-100">
                <button 
                  onClick={() => {
                    const editable = canEditRecord(solution);
                    if (!editable) {
                      addToast('You can only edit solutions you created.', 'error');
                      return;
                    }
                    setEditingSolution(solution);
                    setIsModalOpen(true);
                  }}
                  disabled={!canEditRecord(solution)}
                  className={`flex-1 text-sm flex items-center justify-center gap-2 py-1.5 rounded-lg transition-all font-medium ${
                    canEditRecord(solution) 
                      ? 'glass-button group-hover:border-primary-300 group-hover:text-primary-600 text-primary-600 hover:bg-primary-50'
                      : 'glass-button text-slate-300 cursor-not-allowed'
                  }`}
                  title={canEditRecord(solution) ? 'Edit Solution' : 'Read-only — not your record'}
                >
                  <Edit size={14} />
                  Edit
                </button>
                <button 
                  onClick={() => handleDelete(solution)}
                  disabled={!canDeleteRecord(solution)}
                  className={`flex-1 text-sm flex items-center justify-center gap-2 py-1.5 rounded-lg transition-all font-medium ${
                    canDeleteRecord(solution)
                      ? 'glass-button text-rose-600 hover:bg-rose-50 hover:border-rose-300'
                      : 'glass-button text-slate-300 cursor-not-allowed'
                  }`}
                  title={canDeleteRecord(solution) ? 'Delete Solution' : 'Read-only — not your record'}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Modal */}
      <SolutionModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSolution(null);
        }}
        onSuccess={fetchSolutions}
        solution={editingSolution}
      />
    </motion.div>
  );
}
