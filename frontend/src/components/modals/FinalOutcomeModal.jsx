import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function FinalOutcomeModal({ isOpen, onClose, onSuccess, outcome }) {
  const [loading, setLoading] = useState(false);
  const [dbRecords, setDbRecords] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [orders, setOrders] = useState([]);
  const [formData, setFormData] = useState({
    db_record: '',
    company: '',
    opportunity: '',
    order: '',
    closing_date: new Date().toISOString().split('T')[0],
    final_status: 'OPEN',
    closed_value: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
    if (outcome) {
      setFormData({
        db_record: outcome.db_record || '',
        company: outcome.company || '',
        opportunity: outcome.opportunity || '',
        order: outcome.order || '',
        closing_date: outcome.closing_date || '',
        final_status: outcome.final_status || 'OPEN',
        closed_value: outcome.closed_value || '',
      });
    }
  }, [outcome, isOpen]);

  const fetchData = async () => {
    try {
      const [dbRes, compRes, oppRes, ordRes] = await Promise.all([
        axiosInstance.get('db-records/'),
        axiosInstance.get('companies/'),
        axiosInstance.get('opportunities/'),
        axiosInstance.get('orders/'),
      ]);
      setDbRecords(dbRes.data);
      setCompanies(compRes.data);
      setOpportunities(oppRes.data);
      setOrders(ordRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = { ...formData };
      // If closed_value is empty, set to 0 (backend requires a number)
      if (!submitData.closed_value || submitData.closed_value === '') {
        submitData.closed_value = 0;
      }
      // Remove empty optional fields
      if (!submitData.opportunity) delete submitData.opportunity;
      if (!submitData.order) delete submitData.order;

      if (outcome) {
        await axiosInstance.put(`final-outcomes/${outcome.id}/`, submitData);
      } else {
        await axiosInstance.post('final-outcomes/', submitData);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving final outcome:', error);
      alert('Error: ' + (error.response?.data?.detail || JSON.stringify(error.response?.data) || error.message));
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
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        >
          <div className="flex items-center justify-between p-6 border-b border-slate-200">
            <h2 className="text-2xl font-bold text-slate-800">
              {outcome ? 'Edit Final Outcome' : 'New Final Outcome'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  DB Record <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.db_record}
                  onChange={(e) => setFormData({...formData, db_record: e.target.value})}
                  required
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">Select DB Record</option>
                  {dbRecords.map(record => (
                    <option key={record.serial_number} value={record.serial_number}>
                      {record.lead_number} - {record.company_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Company <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.company}
                  onChange={(e) => setFormData({...formData, company: e.target.value})}
                  required
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">Select Company</option>
                  {companies.map(company => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Opportunity (Optional)</label>
                <select
                  value={formData.opportunity}
                  onChange={(e) => setFormData({...formData, opportunity: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">Select Opportunity</option>
                  {opportunities.map(opp => (
                    <option key={opp.id} value={opp.id}>
                      {opp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Order (Optional)</label>
                <select
                  value={formData.order}
                  onChange={(e) => setFormData({...formData, order: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">Select Order</option>
                  {orders.map(order => (
                    <option key={order.id} value={order.id}>
                      {order.order_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Closing Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.closing_date}
                  onChange={(e) => setFormData({...formData, closing_date: e.target.value})}
                  required
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Final Status <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.final_status}
                  onChange={(e) => setFormData({...formData, final_status: e.target.value})}
                  required
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="CLOSED_WON">Closed-Won</option>
                  <option value="CLOSED_LOST">Closed-Lost</option>
                  <option value="OPEN">Open</option>
                  <option value="ON_HOLD">On Hold</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Closed Value (Leave empty to auto-calculate from payments)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.closed_value}
                  onChange={(e) => setFormData({...formData, closed_value: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  placeholder="Enter amount or leave empty"
                />
                <p className="text-xs text-slate-500 mt-1">
                  If left empty, system will auto-calculate from completed payments
                </p>
              </div>
            </div>
          </form>

          <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {loading ? 'Saving...' : outcome ? 'Update' : 'Create'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
