import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function OutreachModal({ isOpen, onClose, onSuccess, outreach, dbRecordId }) {
  const [loading, setLoading] = useState(false);
  const [dbRecords, setDbRecords] = useState([]);
  const [formData, setFormData] = useState({
    db_record: dbRecordId || '',
    source: '',
    status: 'FRESH',
    first_outreach_method: '',
    first_outreach_date: '',
    first_outreach_subject: '',
    prospect_comment: '',
    bde_remarks: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetchDbRecords();
    }
    if (outreach) {
      setFormData({
        db_record: outreach.db_record || '',
        source: outreach.source || '',
        status: outreach.status || 'FRESH',
        first_outreach_method: outreach.first_outreach_method || '',
        first_outreach_date: outreach.first_outreach_date || '',
        first_outreach_subject: outreach.first_outreach_subject || '',
        prospect_comment: outreach.prospect_comment || '',
        bde_remarks: outreach.bde_remarks || '',
      });
    }
  }, [outreach, isOpen, dbRecordId]);

  const fetchDbRecords = async () => {
    try {
      const response = await axiosInstance.get('db-records/');
      setDbRecords(response.data);
    } catch (error) {
      console.error('Error fetching DB records:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (outreach) {
        await axiosInstance.put(`outreach-pipeline/${outreach.id}/`, formData);
      } else {
        await axiosInstance.post('outreach-pipeline/', formData);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving outreach:', error);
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
              {outreach ? 'Edit Outreach' : 'New Outreach'}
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
                <label className="block text-sm font-medium text-slate-700 mb-2">Source</label>
                <input
                  type="text"
                  value={formData.source}
                  onChange={(e) => setFormData({...formData, source: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  placeholder="e.g., LinkedIn, Referral, Cold Call"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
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

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">First Outreach Method</label>
                <select
                  value={formData.first_outreach_method}
                  onChange={(e) => setFormData({...formData, first_outreach_method: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">Select Method</option>
                  <option value="CALL">Call</option>
                  <option value="EMAIL">Email</option>
                  <option value="EVENT">Event</option>
                  <option value="LINKEDIN">LinkedIn</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="F2F_MEETING">F2F Meeting</option>
                  <option value="VIRTUAL_MEETING">Virtual Meeting</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">First Outreach Date</label>
                <input
                  type="date"
                  value={formData.first_outreach_date}
                  onChange={(e) => setFormData({...formData, first_outreach_date: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">First Outreach Subject</label>
                <textarea
                  value={formData.first_outreach_subject}
                  onChange={(e) => setFormData({...formData, first_outreach_subject: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  rows="3"
                  placeholder="What was discussed..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Prospect Comment</label>
                <textarea
                  value={formData.prospect_comment}
                  onChange={(e) => setFormData({...formData, prospect_comment: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  rows="2"
                  placeholder="What prospect said..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">BDE Remarks</label>
                <textarea
                  value={formData.bde_remarks}
                  onChange={(e) => setFormData({...formData, bde_remarks: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  rows="2"
                  placeholder="Internal notes..."
                />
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
              {loading ? 'Saving...' : outreach ? 'Update' : 'Create'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
