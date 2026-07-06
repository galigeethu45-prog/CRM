import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, Info, Trash2, X } from 'lucide-react';

const VARIANTS = {
  danger: { icon: Trash2, iconBg: 'bg-red-100', iconColor: 'text-red-600', btnClass: 'bg-red-600 hover:bg-red-700' },
  warning: { icon: AlertTriangle, iconBg: 'bg-amber-100', iconColor: 'text-amber-600', btnClass: 'bg-amber-600 hover:bg-amber-700' },
  success: { icon: CheckCircle, iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', btnClass: 'bg-emerald-600 hover:bg-emerald-700' },
  info: { icon: Info, iconBg: 'bg-blue-100', iconColor: 'text-blue-600', btnClass: 'bg-blue-600 hover:bg-blue-700' },
};

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', variant = 'info' }) {
  if (!isOpen) return null;

  const v = VARIANTS[variant] || VARIANTS.info;
  const Icon = v.icon;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
        >
          <div className="p-6 text-center">
            <div className={`w-14 h-14 ${v.iconBg} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <Icon size={28} className={v.iconColor} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
            <p className="text-sm text-slate-500">{message}</p>
          </div>
          <div className="flex items-center gap-3 justify-center p-4 pt-0 pb-6">
            <button 
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-300 rounded-lg hover:bg-slate-50 font-medium text-sm text-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={() => { onConfirm(); onClose(); }}
              className={`px-5 py-2.5 text-white rounded-lg font-medium text-sm transition-colors ${v.btnClass}`}
            >
              {confirmText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
