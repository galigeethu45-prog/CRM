import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function FollowUpModal({ isOpen, onClose, onSuccess, followup, dbRecordId }) {
  const [loading, setLoading] = useState(false);
  const [dbRecords, setDbRecords] = useState([]);
  const [formData, setFormData] = useState({
    db_record: dbRecordId || '',
    date: new Date().toISOString().split('T')[0],
    mode: 'CALL',
    subject: '',
    response: 'NEUTRAL',
    prospect_comments: '',
    correspondence_summary: '',
    next_action: '',
    next_due_date: '',
    bde_remarks: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetchDbRecords();
    }
    if (followup) {
      setFormData({
        db_record: followup.db_record || '',
        date: followup.date || '',
        mode: followup.mode || 'CALL',
        subject: followup.subject || '',
        response: followup.response || 'NEUTRAL',
        prospect_comments: followup.prospect_comments || '',
        correspondence_summary: followup.correspondence_summary || '',
        next_action: followup.next_action || '',
        next_due_date: followup.next_due_date || '',
        bde_remarks: followup.bde_remarks || '',
      });
    }
  }, [followup, isOpen, dbRecordId]);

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
      if (followup) {
        await axiosInstance.put(`followups/${followup.id}/`, formData);
      } else {
        await axiosInstance.post('followups/', formData);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving follow-up:', error);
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
          className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
        >
          <div className="flex items-center justify-between p-6 border-b border-slate-200">
            <h2 className="text-2xl font-bold text-slate-800">
              {followup ? 'Edit Follow-up' : 'New Follow-up'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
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
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Mode <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.mode}
                    onChange={(e) => setFormData({...formData, mode: e.target.value})}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="CALL">Call</option>
                    <option value="EMAIL">Email</option>
                    <option value="LINKEDIN">LinkedIn</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="F2F_MEETING">F2F Meeting</option>
                    <option value="VIRTUAL_MEETING">Virtual Meeting</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                    rows="2"
                    placeholder="What was discussed..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Response <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.response}
                    onChange={(e) => setFormData({...formData, response: e.target.value})}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="INTERESTED">Interested</option>
                    <option value="POSITIVE">Positive</option>
                    <option value="NEUTRAL">Neutral</option>
                    <option value="NEGATIVE">Negative</option>
                    <option value="REQUESTED_DEMO">Requested Demo</option>
                    <option value="REQUESTED_QUOTATION">Requested Quotation</option>
                    <option value="NO_RESPONSE">No Response</option>
                    <option value="BUSY_CALL_LATER">Busy/Call Later</option>
                    <option value="NOT_INTERESTED">Not Interested</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Next Due Date</label>
                  <input
                    type="date"
                    value={formData.next_due_date}
                    onChange={(e) => setFormData({...formData, next_due_date: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Prospect Comments</label>
                  <textarea
                    value={formData.prospect_comments}
                    onChange={(e) => setFormData({...formData, prospect_comments: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                    rows="2"
                    placeholder="What prospect said..."
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Correspondence Summary</label>
                  <textarea
                    value={formData.correspondence_summary}
                    onChange={(e) => setFormData({...formData, correspondence_summary: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                    rows="2"
                    placeholder="Brief summary of the conversation..."
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Next Action</label>
                  <input
                    type="text"
                    value={formData.next_action}
                    onChange={(e) => setFormData({...formData, next_action: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                    placeholder="e.g., Send proposal, Schedule demo..."
                  />
                </div>

                <div className="col-span-2">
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
              {loading ? 'Saving...' : followup ? 'Update' : 'Create'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
