import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users, UserPlus, Loader2, Shield, Search, Edit, Trash2,
  CheckCircle, XCircle, Mail, Phone, X
} from 'lucide-react';
import axiosInstance from '../api/axios';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';
import { usePermissions } from '../hooks/usePermissions';
import { useAuthStore } from '../store/authStore';
import UserModal from '../components/modals/UserModal';

const ROLE_BADGES = {
  ADMIN: 'bg-purple-100 text-purple-700 border-purple-200',
  MANAGER: 'bg-blue-100 text-blue-700 border-blue-200',
  SALES_REP: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const ROLE_LABELS = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  SALES_REP: 'Sales Rep',
};

export default function UserManagement() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const { isAdminOrManager } = usePermissions();
  const currentUser = useAuthStore((s) => s.user);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('users/');
      setUsers(res.data);
    } catch (err) {
      addToast('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (user, newRole) => {
    if (user.id === currentUser?.id) {
      addToast("You can't change your own role.", 'error');
      return;
    }
    try {
      await axiosInstance.patch(`users/${user.id}/`, { role: newRole });
      addToast(`Role updated to ${ROLE_LABELS[newRole]}`, 'success');
      fetchUsers();
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to update role', 'error');
    }
  };

  const handleToggleActive = async (user) => {
    if (user.id === currentUser?.id) {
      addToast("You can't deactivate your own account.", 'error');
      return;
    }
    try {
      await axiosInstance.patch(`users/${user.id}/`, { is_active: !user.is_active });
      addToast(`User ${user.is_active ? 'deactivated' : 'activated'}`, 'success');
      fetchUsers();
    } catch (err) {
      addToast('Failed to update user status', 'error');
    }
  };

  const handleDelete = async (user) => {
    if (user.id === currentUser?.id) {
      addToast("You can't delete your own account.", 'error');
      return;
    }
    const ok = await confirm({
      title: 'Delete User',
      message: `Are you sure you want to delete "${user.username}"? This cannot be undone.`,
      variant: 'danger',
      confirmText: 'Yes, Delete',
    });
    if (ok) {
      try {
        await axiosInstance.delete(`users/${user.id}/`);
        addToast('User deleted', 'success');
        fetchUsers();
      } catch (err) {
        addToast(err.response?.data?.detail || 'Failed to delete user', 'error');
      }
    }
  };

  const filtered = users.filter((u) => {
    const matchSearch =
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const stats = {
    total: users.length,
    admins: users.filter((u) => u.role === 'ADMIN').length,
    managers: users.filter((u) => u.role === 'MANAGER').length,
    reps: users.filter((u) => u.role === 'SALES_REP').length,
  };

  if (!isAdminOrManager) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-12">
        <Shield size={48} className="text-slate-300 mb-4" />
        <h2 className="text-xl font-bold text-slate-800">Access Restricted</h2>
        <p className="text-slate-500 mt-2">Only administrators and managers can manage users.</p>
      </div>
    );
  }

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
              <Users size={24} />
            </div>
            User Management
          </h1>
          <p className="text-slate-500 mt-1">Add team members and manage their roles and access.</p>
        </div>
        <button
          onClick={() => { setEditingUser(null); setIsModalOpen(true); }}
          className="glass-button-primary flex items-center gap-2"
        >
          <UserPlus size={18} />
          <span>Add User</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Total Users</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.total}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-bold text-purple-600 uppercase tracking-wide">Admins</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.admins}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-bold text-blue-600 uppercase tracking-wide">Managers</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.managers}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-bold text-emerald-600 uppercase tracking-wide">Sales Reps</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.reps}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, username, or email..."
            className="w-full glass-input pl-10 h-11"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="glass-input h-11 pr-8"
        >
          <option value="all">All Roles</option>
          <option value="ADMIN">Administrators</option>
          <option value="MANAGER">Managers</option>
          <option value="SALES_REP">Sales Reps</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="glass-panel p-0 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center">
            <Loader2 size={32} className="mx-auto mb-2 text-primary-500 animate-spin" />
            <p className="text-sm text-slate-500">Loading users...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Users size={40} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium text-slate-600">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-left">
                  <th className="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wide">User</th>
                  <th className="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wide">Contact</th>
                  <th className="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wide">Role</th>
                  <th className="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wide">Status</th>
                  <th className="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wide text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center text-white font-bold text-xs shrink-0">
                          {user.first_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                          {user.last_name?.charAt(0) || ''}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800">
                            {user.first_name} {user.last_name}
                            {user.id === currentUser?.id && (
                              <span className="ml-2 text-[10px] font-bold text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded">YOU</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">@{user.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs text-slate-600 flex items-center gap-1">
                        <Mail size={12} className="text-slate-400" /> {user.email || '—'}
                      </div>
                      {user.phone_number && (
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone size={12} className="text-slate-400" /> {user.phone_number}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user, e.target.value)}
                        disabled={user.id === currentUser?.id}
                        className={`text-xs font-bold px-2 py-1.5 rounded-lg border cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${ROLE_BADGES[user.role]}`}
                      >
                        <option value="ADMIN">Administrator</option>
                        <option value="MANAGER">Manager</option>
                        <option value="SALES_REP">Sales Rep</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleActive(user)}
                        disabled={user.id === currentUser?.id}
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed ${
                          user.is_active ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500 bg-slate-100'
                        }`}
                      >
                        {user.is_active ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {user.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setEditingUser(user); setIsModalOpen(true); }}
                          className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit user"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          disabled={user.id === currentUser?.id}
                          className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Delete user"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UserModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingUser(null); }}
        onSuccess={fetchUsers}
        user={editingUser}
      />
    </motion.div>
  );
}
