import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2, Eye, EyeOff, Check, X as XIcon } from 'lucide-react';
import axiosInstance from '../../api/axios';
import { useToast } from '../Toast';

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number', test: (p) => /[0-9]/.test(p) },
  { id: 'special', label: 'One special character', test: (p) => /[!@#$%^&*(),.?":{}|<>_\-\[\]\\/~`+=;']/.test(p) },
];

export default function UserModal({ isOpen, onClose, onSuccess, user }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    phone_number: '',
    role: 'SALES_REP',
    is_active: true,
    password: '',
  });

  const isEdit = !!user;

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        username: user.username || '',
        email: user.email || '',
        phone_number: user.phone_number || '',
        role: user.role || 'SALES_REP',
        is_active: user.is_active !== undefined ? user.is_active : true,
        password: '',
      });
    } else {
      setForm({
        first_name: '', last_name: '', username: '', email: '',
        phone_number: '', role: 'SALES_REP', is_active: true, password: '',
      });
    }
    setError(null);
    setShowPassword(false);
  }, [user, isOpen]);

  const ruleResults = PASSWORD_RULES.map((r) => ({ ...r, passed: r.test(form.password) }));
  const passwordStrong = ruleResults.every((r) => r.passed);
  // On create, password is required & must be strong. On edit, password optional (blank = unchanged).
  const passwordValid = isEdit ? (form.password === '' || passwordStrong) : passwordStrong;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!passwordValid) {
      setError('Password does not meet the strength requirements.');
      return;
    }

    setLoading(true);
    try {
      const payload = { ...form };
      if (isEdit && !payload.password) {
        delete payload.password; // don't change password if blank
      }

      if (isEdit) {
        await axiosInstance.patch(`users/${user.id}/`, payload);
        addToast('User updated successfully', 'success');
      } else {
        await axiosInstance.post('users/', payload);
        addToast('User created successfully', 'success');
      }
      onSuccess();
      onClose();
    } catch (err) {
      const data = err.response?.data;
      let msg = 'Failed to save user';
      if (data && typeof data === 'object') {
        msg = Object.entries(data)
          .map(([f, m]) => `${f}: ${Array.isArray(m) ? m.join(' ') : m}`)
          .join('\n');
      } else if (typeof data === 'string') {
        msg = data;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between p-6 border-b border-slate-200 shrink-0">
            <h2 className="text-2xl font-bold text-slate-800">
              {isEdit ? 'Edit User' : 'Add New User'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm whitespace-pre-line">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">First Name <span className="text-rose-500">*</span></label>
                <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  required className="w-full glass-input" placeholder="John" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Last Name <span className="text-rose-500">*</span></label>
                <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  required className="w-full glass-input" placeholder="Doe" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Username <span className="text-rose-500">*</span></label>
              <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
                required className="w-full glass-input" placeholder="johndoe" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email <span className="text-rose-500">*</span></label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                required className="w-full glass-input" placeholder="john@company.com" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone</label>
                <input value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  className="w-full glass-input" placeholder="+1 555 123 4567" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Role <span className="text-rose-500">*</span></label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full glass-input">
                  <option value="SALES_REP">Sales Representative</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {isEdit ? 'New Password' : 'Password'}{!isEdit && <span className="text-rose-500"> *</span>}
                {isEdit && <span className="text-xs text-slate-400 font-normal"> (leave blank to keep current)</span>}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full glass-input pr-10"
                  placeholder="••••••••"
                  required={!isEdit}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" tabIndex={-1}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                  {ruleResults.map((rule) => (
                    <li key={rule.id} className="flex items-center gap-1.5 text-xs">
                      {rule.passed
                        ? <Check size={12} className="text-emerald-500 shrink-0" />
                        : <XIcon size={12} className="text-slate-300 shrink-0" />}
                      <span className={rule.passed ? 'text-emerald-600' : 'text-slate-500'}>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {isEdit && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500" />
                <span className="text-sm font-medium text-slate-700">Active account</span>
              </label>
            )}
          </form>

          <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-200 shrink-0">
            <button type="button" onClick={onClose}
              className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={loading || !passwordValid}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {loading ? 'Saving...' : isEdit ? 'Update User' : 'Create User'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
