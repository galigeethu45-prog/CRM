import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';
import axiosInstance from '../../api/axios';

export default function DBRecordModal({ isOpen, onClose, onSuccess, record }) {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState({
    company_name: '',
    website: '',
    industry: '',
    location: '',
    country: '',
    revenue: '',
    employee_count: '',
    erp_system: '',
    contact_numbers_count: 1,
    contact_name: '',
    designation: '',
    email: '',
    mobile_number: '',
    direct_number: '',
    linkedin: '',
    bde: '', // Add BDE field for admin assignment
    db_date: new Date().toISOString().split('T')[0], // Auto-set to today
  });

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen]);

  const fetchUsers = async () => {
    try {
      const response = await axiosInstance.get('users/');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  useEffect(() => {
    if (record) {
      console.log('Editing record:', record);
      console.log('record.bde:', record.bde, 'Type:', typeof record.bde);
      setFormData({
        company_name: record.company_name || '',
        website: record.website || '',
        industry: record.industry || '',
        location: record.location || '',
        country: record.country || '',
        revenue: record.revenue || '',
        employee_count: record.employee_count || '',
        erp_system: record.erp_system || '',
        contact_numbers_count: record.contact_numbers_count || 1,
        contact_name: record.contact_name || '',
        designation: record.designation || '',
        email: record.email || '',
        mobile_number: record.mobile_number || '',
        direct_number: record.direct_number || '',
        linkedin: record.linkedin || '',
        bde: record.bde || '',
        db_date: record.db_date || new Date().toISOString().split('T')[0],
      });
    } else {
      // Reset form for new record with today's date
      setFormData({
        company_name: '',
        website: '',
        industry: '',
        location: '',
        country: '',
        revenue: '',
        employee_count: '',
        erp_system: '',
        contact_numbers_count: 1,
        contact_name: '',
        designation: '',
        email: '',
        mobile_number: '',
        direct_number: '',
        linkedin: '',
        bde: '',
        db_date: new Date().toISOString().split('T')[0], // Always set to today for new records
      });
    }
  }, [record, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Prepare data - ensure URLs have proper format
    const submitData = { ...formData };
    
    console.log('FormData before submit:', formData);
    console.log('db_date value:', formData.db_date, 'Type:', typeof formData.db_date);
    
    // CRITICAL: Ensure db_date is always sent
    if (!submitData.db_date) {
      submitData.db_date = new Date().toISOString().split('T')[0];
      console.log('db_date was empty, setting to today:', submitData.db_date);
    }
    
    // Add http:// to website if not present and field is not empty
    if (submitData.website && !submitData.website.startsWith('http')) {
      submitData.website = 'https://' + submitData.website;
    }
    
    // Add http:// to linkedin if not present and field is not empty
    if (submitData.linkedin && !submitData.linkedin.startsWith('http')) {
      submitData.linkedin = 'https://' + submitData.linkedin;
    }
    
    // Handle BDE field specially
    if (submitData.bde && submitData.bde !== '') {
      // Convert to number if it's a string
      submitData.bde = parseInt(submitData.bde);
      console.log('BDE after conversion:', submitData.bde, 'Type:', typeof submitData.bde);
    } else {
      // Remove bde field entirely if empty (let backend auto-assign)
      console.log('BDE is empty, removing from submitData');
      delete submitData.bde;
    }
    
    // Convert empty strings to null for optional fields (except bde and db_date which we handled above)
    Object.keys(submitData).forEach(key => {
      if (key !== 'bde' && key !== 'db_date' && submitData[key] === '') {
        submitData[key] = null;
      }
    });
    
    // Ensure employee_count is a number or null
    if (submitData.employee_count) {
      submitData.employee_count = parseInt(submitData.employee_count);
    }

    try {
      console.log('Submitting data:', submitData); // Debug log
      if (record) {
        // Update existing record
        await axiosInstance.put(`db-records/${record.serial_number}/`, submitData);
      } else {
        // Create new record
        await axiosInstance.post('db-records/', submitData);
      }
      // Small delay to ensure backend has processed
      await new Promise(resolve => setTimeout(resolve, 300));
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving DB record:', error);
      console.error('Error response:', error.response?.data); // Debug log
      // Show more detailed error message
      const errorMessage = error.response?.data 
        ? JSON.stringify(error.response.data, null, 2)
        : error.message;
      alert('Error saving record:\n' + errorMessage);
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
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-gradient-to-r from-primary-50 to-white">
            <h2 className="text-2xl font-bold text-slate-800">
              {record ? 'Edit DB Record' : 'New DB Record'}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] custom-scrollbar">
            <div className="space-y-6">
              {/* Company Information */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-primary-500 rounded-full"></span>
                  Company Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Company Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="company_name"
                      value={formData.company_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Enter company name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Website</label>
                    <input
                      type="text"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="www.example.com or https://example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Industry</label>
                    <input
                      type="text"
                      name="industry"
                      value={formData.industry}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="e.g., Technology, Manufacturing"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Location</label>
                    <input
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="City, State"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Country</label>
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Country"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Revenue (Optional)</label>
                    <input
                      type="text"
                      name="revenue"
                      value={formData.revenue}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="e.g., $10M - $50M"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Employee Count (Optional)</label>
                    <input
                      type="number"
                      name="employee_count"
                      value={formData.employee_count}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Number of employees"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">ERP System</label>
                    <input
                      type="text"
                      name="erp_system"
                      value={formData.erp_system}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="e.g., SAP, Oracle, Microsoft Dynamics"
                    />
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-primary-500 rounded-full"></span>
                  Contact Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Contact Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="contact_name"
                      value={formData.contact_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Designation</label>
                    <input
                      type="text"
                      name="designation"
                      value={formData.designation}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Job title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="email@company.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Mobile Number</label>
                    <input
                      type="tel"
                      name="mobile_number"
                      value={formData.mobile_number}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Direct Number</label>
                    <input
                      type="tel"
                      name="direct_number"
                      value={formData.direct_number}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="+1 234 567 8901"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">LinkedIn</label>
                    <input
                      type="text"
                      name="linkedin"
                      value={formData.linkedin}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="linkedin.com/in/username or full URL"
                    />
                  </div>
                </div>
              </div>

              {/* Assignment Section - Only for Admins */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-primary-500 rounded-full"></span>
                  Assignment & Date
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Assign to BDE
                    </label>
                    <select
                      name="bde"
                      value={formData.bde}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="">Auto-assign to me (or select BDE)</option>
                      {users.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.first_name} {user.last_name} ({user.username})
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-500 mt-1">
                      Leave empty to auto-assign to yourself. Admins can assign to any BDE.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      DB Date (Creation Date) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="db_date"
                      value={formData.db_date}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Auto-set to today. Change if needed.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  {record ? 'Update' : 'Create'} Record
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
