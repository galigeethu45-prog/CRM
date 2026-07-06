import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingCart, Search, Plus, Loader2, Edit, Trash2,
  CheckCircle2, Clock, AlertTriangle, DollarSign, FileText
} from 'lucide-react';
import axiosInstance from '../api/axios';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../components/Toast';

const STATUS_STYLES = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  CONFIRMED: 'bg-blue-100 text-blue-700 border-blue-200',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 border-amber-200',
  DELIVERED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-rose-100 text-rose-700 border-rose-200'
};

export default function Orders() {
  const { confirm } = useConfirm();
  const { addToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await axiosInstance.get('orders/');
      setOrders(response.data);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ title: 'Delete Order', message: 'Are you sure you want to delete this order?', variant: 'danger', confirmText: 'Yes, Delete' });
    if (ok) {
      try {
        await axiosInstance.delete(`orders/${id}/`);
        fetchOrders();
      } catch (error) {
        addToast('Error: ' + (error.response?.data?.detail || error.message), 'error');
      }
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = (o.order_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.company_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || o.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalValue = orders.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);
  const activeOrders = orders.filter(o => !['DELIVERED', 'CANCELLED'].includes(o.status)).length;
  const deliveredOrders = orders.filter(o => o.status === 'DELIVERED').length;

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
              <ShoppingCart size={24} />
            </div>
            Orders
          </h1>
          <p className="text-slate-500 mt-1">Track service orders and deliverables.</p>
        </div>
        <button 
          onClick={() => { setEditingOrder(null); setIsModalOpen(true); }}
          className="glass-button-primary flex items-center gap-2"
        >
          <Plus size={18} />
          <span>New Order</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <DollarSign size={20} className="text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Total Order Value</p>
              <p className="text-2xl font-bold text-slate-800">${totalValue.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <Clock size={20} className="text-blue-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Active Orders</p>
              <p className="text-2xl font-bold text-slate-800">{activeOrders}</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4 stats-card">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={20} className="text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500 font-bold uppercase">Delivered</p>
              <p className="text-2xl font-bold text-slate-800">{deliveredOrders}</p>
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
            placeholder="Search by order number or company..." 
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
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Orders List */}
      <div className="glass-panel p-6">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <ShoppingCart size={48} className="mx-auto mb-4 text-slate-300" />
            <h3 className="text-xl font-bold text-slate-700">No Orders</h3>
            <p className="text-slate-500 mt-2">No orders found. Create one from an RFQ or manually.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div key={order.id} className="p-4 bg-white rounded-lg border border-slate-200 list-item-hover">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-mono text-sm font-bold text-primary-600">{order.order_number}</span>
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS_STYLES[order.status] || STATUS_STYLES.DRAFT}`}>
                        {order.status}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800">{order.company_name || 'N/A'}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                      <span>Amount: ${parseFloat(order.total_amount || 0).toLocaleString()}</span>
                      <span>Created: {new Date(order.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => { setEditingOrder(order); setIsModalOpen(true); }}
                      className="p-2 text-blue-500 hover:text-blue-700 rounded-lg hover:bg-blue-50"
                      title="Edit"
                    >
                      <Edit size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(order.id)}
                      className="p-2 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50"
                      title="Delete"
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

      {/* Order Modal */}
      {isModalOpen && (
        <OrderModal 
          isOpen={isModalOpen}
          onClose={() => { setIsModalOpen(false); setEditingOrder(null); }}
          onSuccess={fetchOrders}
          order={editingOrder}
        />
      )}
    </motion.div>
  );
}

// Inline Order Modal
function OrderModal({ isOpen, onClose, onSuccess, order }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [formData, setFormData] = useState({
    company: '',
    opportunity: '',
    status: 'DRAFT',
    total_amount: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
    if (order) {
      setFormData({
        company: order.company || '',
        opportunity: order.opportunity || '',
        status: order.status || 'DRAFT',
        total_amount: order.total_amount || '',
      });
    } else {
      setFormData({ company: '', opportunity: '', status: 'DRAFT', total_amount: '' });
    }
  }, [order, isOpen]);

  const fetchData = async () => {
    try {
      const [compRes, oppRes] = await Promise.all([
        axiosInstance.get('companies/'),
        axiosInstance.get('opportunities/')
      ]);
      setCompanies(compRes.data);
      setOpportunities(oppRes.data);
    } catch (err) { console.error(err); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const submitData = { ...formData };
      if (!submitData.company) delete submitData.company;
      if (!submitData.opportunity) delete submitData.opportunity;
      
      if (order) {
        await axiosInstance.put(`orders/${order.id}/`, submitData);
      } else {
        await axiosInstance.post('orders/', submitData);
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
            {order ? 'Edit Order' : 'New Order'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Company <span className="text-red-500">*</span></label>
            <select
              value={formData.company}
              onChange={(e) => setFormData({...formData, company: e.target.value})}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg"
            >
              <option value="">Select Company</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Opportunity (Optional)</label>
            <select
              value={formData.opportunity}
              onChange={(e) => setFormData({...formData, opportunity: e.target.value})}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg"
            >
              <option value="">None</option>
              {opportunities.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg"
              >
                <option value="DRAFT">Draft</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Total Amount <span className="text-red-500">*</span></label>
              <input
                type="number"
                step="0.01"
                value={formData.total_amount}
                onChange={(e) => setFormData({...formData, total_amount: e.target.value})}
                required
                className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                placeholder="0.00"
              />
            </div>
          </div>
        </form>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-200">
          <button onClick={onClose} className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-100">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : order ? 'Update' : 'Create'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
