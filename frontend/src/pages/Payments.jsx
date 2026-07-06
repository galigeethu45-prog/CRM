import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  DollarSign, Search, Plus, Loader2, Edit, Trash2,
  CheckCircle2, Clock, AlertCircle, Download
} from 'lucide-react';
import axiosInstance from '../api/axios';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';

const STATUS_STYLES = {
  COMPLETED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
  FAILED: 'bg-rose-100 text-rose-700 border-rose-200',
  REFUNDED: 'bg-slate-100 text-slate-700 border-slate-200'
};

export default function Payments() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      const response = await axiosInstance.get('payments/');
      setPayments(response.data);
    } catch (error) {
      console.error("Error fetching payments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ title: 'Delete Payment', message: 'Are you sure you want to delete this payment record?', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`payments/${id}/`);
        addToast('Payment deleted', 'success');
        fetchPayments();
      } catch (error) {
        addToast('Error: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredPayments = payments.filter(p => {
    const matchesSearch = (p.company_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.order_number || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || p.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  // Real stats from actual data
  const totalReceived = payments.filter(p => p.status === 'COMPLETED').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
  const pendingPayments = payments.filter(p => p.status === 'PENDING');
  const pendingAmount = pendingPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
  const totalPayments = payments.length;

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
            <div className="p-2 bg-emerald-100 rounded-xl text-emerald-600">
              <DollarSign size={24} />
            </div>
            Payments
          </h1>
          <p className="text-slate-500 mt-1">Track payments received against orders.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              const headers = ["Order #", "Company", "Amount", "Method", "Date", "Status"];
              const rows = payments.map(p => [
                p.order_number || '', p.company_name || '', p.amount || 0, 
                p.payment_method || '', p.payment_date || '', p.status || ''
              ]);
              const csvContent = "data:text/csv;charset=utf-8," 
                + headers.join(",") + "\n" 
                + rows.map(e => e.join(",")).join("\n");
              const link = document.createElement("a");
              link.setAttribute("href", encodeURI(csvContent));
              link.setAttribute("download", "payments_export.csv");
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
            onClick={() => { setEditingPayment(null); setIsModalOpen(true); }}
            className="glass-button-primary flex items-center gap-2"
          >
            <Plus size={18} />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Stats - Real data */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={20} className="text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Total Received</p>
              <p className="text-2xl font-bold text-slate-800">${totalReceived.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <Clock size={20} className="text-amber-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Pending ({pendingPayments.length})</p>
              <p className="text-2xl font-bold text-slate-800">${pendingAmount.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <DollarSign size={20} className="text-blue-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Total Records</p>
              <p className="text-2xl font-bold text-slate-800">{totalPayments}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by company or order #..." 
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
          <option value="COMPLETED">Completed</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      {/* Payments List */}
      <div className="glass-panel p-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <DollarSign size={48} className="mx-auto mb-4 text-slate-300" />
            <h3 className="text-xl font-bold text-slate-700">No Payments Recorded</h3>
            <p className="text-slate-500 mt-2">Payments will appear here when recorded against orders.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPayments.map((payment) => (
              <div key={payment.id} className="p-4 bg-white rounded-lg border border-slate-200 list-item-hover">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-mono text-sm font-bold text-primary-600">{payment.order_number || 'N/A'}</span>
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS_STYLES[payment.status] || STATUS_STYLES.PENDING}`}>
                        {payment.status}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800">{payment.company_name || 'N/A'}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                      <span className="font-bold text-emerald-600 text-sm">${parseFloat(payment.amount || 0).toLocaleString()}</span>
                      <span>Method: {(payment.payment_method || 'N/A').replace('_', ' ')}</span>
                      <span>Date: {payment.payment_date || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => { setEditingPayment(payment); setIsModalOpen(true); }}
                      className="p-2 text-blue-500 hover:text-blue-700 rounded-lg hover:bg-blue-50"
                    >
                      <Edit size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(payment.id)}
                      className="p-2 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {isModalOpen && (
        <PaymentModal 
          isOpen={isModalOpen}
          onClose={() => { setIsModalOpen(false); setEditingPayment(null); }}
          onSuccess={fetchPayments}
          payment={editingPayment}
        />
      )}
    </motion.div>
  );
}

// Inline Payment Modal
function PaymentModal({ isOpen, onClose, onSuccess, payment }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [formData, setFormData] = useState({
    order: '',
    company: '',
    amount: '',
    payment_method: 'BANK_TRANSFER',
    payment_date: new Date().toISOString().split('T')[0],
    status: 'PENDING',
    transaction_id: '',
  });

  useEffect(() => {
    if (isOpen) fetchData();
    if (payment) {
      setFormData({
        order: payment.order || '',
        company: payment.company || '',
        amount: payment.amount || '',
        payment_method: payment.payment_method || 'BANK_TRANSFER',
        payment_date: payment.payment_date || '',
        status: payment.status || 'PENDING',
        transaction_id: payment.transaction_id || '',
      });
    } else {
      setFormData({
        order: '', company: '', amount: '', payment_method: 'BANK_TRANSFER',
        payment_date: new Date().toISOString().split('T')[0], status: 'PENDING', transaction_id: ''
      });
    }
  }, [payment, isOpen]);

  const fetchData = async () => {
    try {
      const [ordRes, compRes] = await Promise.all([
        axiosInstance.get('orders/'),
        axiosInstance.get('companies/')
      ]);
      setOrders(ordRes.data);
      setCompanies(compRes.data);
    } catch (err) { console.error(err); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const submitData = { ...formData };
      if (!submitData.order) delete submitData.order;
      if (!submitData.transaction_id) delete submitData.transaction_id;

      if (payment) {
        await axiosInstance.put(`payments/${payment.id}/`, submitData);
        addToast('Payment updated', 'success');
      } else {
        await axiosInstance.post('payments/', submitData);
        addToast('Payment recorded successfully', 'success');
      }
      onSuccess();
      onClose();
    } catch (error) {
      addToast('Error: ' + (error.response?.data?.detail || JSON.stringify(error.response?.data) || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h2 className="text-2xl font-bold text-slate-800">
            {payment ? 'Edit Payment' : 'Record Payment'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Order <span className="text-red-500">*</span></label>
            <select
              value={formData.order}
              onChange={(e) => {
                const selectedOrder = orders.find(o => o.id === parseInt(e.target.value));
                if (selectedOrder) {
                  setFormData({
                    ...formData, 
                    order: e.target.value,
                    company: selectedOrder.company || '',
                    amount: selectedOrder.total_amount || ''
                  });
                } else {
                  setFormData({...formData, order: e.target.value});
                }
              }}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg"
            >
              <option value="">Select Order</option>
              {orders.map(o => <option key={o.id} value={o.id}>{o.order_number} - {o.company_name} (${parseFloat(o.total_amount || 0).toLocaleString()})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Company (Auto-filled from Order)</label>
            <select
              value={formData.company}
              onChange={(e) => setFormData({...formData, company: e.target.value})}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
            >
              <option value="">Select Company</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Amount <span className="text-red-500">*</span></label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
                required
                className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Payment Date <span className="text-red-500">*</span></label>
              <input
                type="date"
                value={formData.payment_date}
                onChange={(e) => setFormData({...formData, payment_date: e.target.value})}
                required
                className="w-full px-4 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Payment Method</label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({...formData, payment_method: e.target.value})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg"
              >
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CREDIT_CARD">Credit Card</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CASH">Cash</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg"
              >
                <option value="PENDING">Pending</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
                <option value="REFUNDED">Refunded</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Transaction ID (Optional)</label>
            <input
              type="text"
              value={formData.transaction_id}
              onChange={(e) => setFormData({...formData, transaction_id: e.target.value})}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg"
              placeholder="e.g., TXN123456"
            />
          </div>
        </form>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-200">
          <button onClick={onClose} className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-100">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : payment ? 'Update' : 'Record Payment'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
