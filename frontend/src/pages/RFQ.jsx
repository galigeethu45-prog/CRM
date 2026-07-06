import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Plus, Search, Filter, ArrowRight, 
  CheckCircle2, FileEdit, Truck, XCircle, ArrowUpRight,
  Loader2, Calculator
} from 'lucide-react';
import axiosInstance from '../api/axios';
import RFQModal from '../components/modals/RFQModal';
import ConfirmModal from '../components/modals/ConfirmModal';
import { useToast } from '../components/Toast';

const STATUS_ICONS = {
  DRAFT: FileEdit,
  SUBMITTED: ArrowUpRight,
  APPROVED: CheckCircle2,
  ORDERED: Truck,
  REJECTED: XCircle
};

const STATUS_COLORS = {
  DRAFT: 'text-slate-500 bg-slate-100 border-slate-200',
  SUBMITTED: 'text-blue-600 bg-blue-50 border-blue-200',
  APPROVED: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  ORDERED: 'text-purple-600 bg-purple-50 border-purple-200',
  REJECTED: 'text-rose-600 bg-rose-50 border-rose-200'
};

export default function RFQ() {
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRFQ, setEditingRFQ] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null, variant: 'info', confirmText: 'Confirm' });
  const { addToast } = useToast();

  useEffect(() => {
    fetchRFQs();
  }, []);

  const fetchRFQs = async () => {
    try {
      const response = await axiosInstance.get('rfqs/');
      setRfqs(response.data);
    } catch (error) {
      console.error("Error fetching RFQs:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRFQs = rfqs.filter(r => {
    const matchesSearch = 
      (r.rfq_number || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
      (r.company_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 flex flex-col h-full"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600">
              <FileText size={24} />
            </div>
            Request for Quotation
          </h1>
          <p className="text-slate-500 mt-1">Manage quote lifecycles from drafting to automated order generation.</p>
        </div>
        
        <button 
          onClick={() => {
            setEditingRFQ(null);
            setIsModalOpen(true);
          }}
          className="glass-button-primary flex items-center justify-center gap-2"
        >
          <Plus size={18} />
          Generate New RFQ
        </button>
      </div>

      <div className="glass-panel p-2 flex flex-col sm:flex-row items-center gap-2 border-t border-glass-border shrink-0">
         <div className="relative flex-1 w-full flex items-center">
            <Search size={18} className="absolute left-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by ID or Company..." 
              className="w-full bg-transparent border-none focus:ring-0 pl-12 h-10 text-sm font-medium text-slate-700 placeholder:text-slate-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
         </div>
         
         <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 px-2 sm:px-0">
           {['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED'].map(status => (
             <button
               key={status}
               onClick={() => setStatusFilter(status)}
               className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wider transition-all 
                 ${statusFilter === status 
                   ? 'bg-slate-800 text-white shadow-md' 
                   : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
             >
               {status}
             </button>
           ))}
         </div>
      </div>

      <div className="flex-1 overflow-hidden glass-panel rounded-2xl shadow-glass border border-glass-border flex flex-col">
        {loading ? (
           <div className="flex-1 flex flex-col items-center justify-center p-12">
             <Loader2 className="w-12 h-12 text-primary-500 animate-spin mb-4" />
             <p className="font-semibold text-slate-500 tracking-wide">Fetching Quotations...</p>
           </div>
        ) : filteredRFQs.length === 0 ? (
           <div className="flex-1 flex flex-col items-center justify-center p-12 text-center opacity-70">
             <FileText className="w-16 h-16 text-slate-300 mb-4" />
             <h3 className="text-xl font-bold text-slate-700">No Quotes Found</h3>
             <p className="text-slate-500 mt-2">Create a new RFQ or adjust filter parameters.</p>
           </div>
        ) : (
          <div className="flex-1 overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
              <thead className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-md border-b border-glass-border text-xs uppercase tracking-wider font-bold text-slate-500">
                <tr>
                  <th className="p-4 pl-6">ID & Subject</th>
                  <th className="p-4">Client Info</th>
                  <th className="p-4">Stage</th>
                  <th className="p-4">Valid Until</th>
                  <th className="p-4">Est. Value</th>
                  <th className="p-4 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence>
                  {filteredRFQs.map((rfq, idx) => {
                    const StatusIcon = STATUS_ICONS[rfq.status] || FileText;
                    
                    return (
                      <motion.tr
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.05, 0.4) }}
                        key={rfq.id}
                        className="group hover:bg-white/60 transition-colors"
                      >
                        <td className="p-4 pl-6">
                           <div className="flex items-center gap-4">
                              <div className={`p-2.5 rounded-xl border ${STATUS_COLORS[rfq.status] || STATUS_COLORS['DRAFT']}`}>
                                <StatusIcon size={20} />
                              </div>
                              <div>
                                <p className="font-bold text-slate-800 text-sm">
                                  {rfq.rfq_number || `RFQ-AUTO-${rfq.id}`}
                                </p>
                                <p className="text-xs text-slate-500 mt-0.5 font-medium truncate max-w-[200px]">
                                  {rfq.opportunity_name || "General Inquiry"}
                                </p>
                              </div>
                           </div>
                        </td>
                        <td className="p-4">
                           <p className="font-bold text-slate-700 text-sm">{rfq.company_name}</p>
                           <p className="text-xs text-slate-400 mt-0.5">DB ID: {rfq.company}</p>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold tracking-wider rounded border uppercase ${STATUS_COLORS[rfq.status] || STATUS_COLORS['DRAFT']}`}>
                            {rfq.status}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-semibold text-slate-600">
                          {rfq.valid_until ? new Date(rfq.valid_until).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="p-4 font-bold text-slate-800">
                           <span className="flex items-center gap-1.5">
                             <Calculator size={14} className="text-slate-400" />
                             TBD
                           </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {rfq.status === 'SUBMITTED' && (
                              <button 
                                onClick={async () => {
                                  try {
                                    await axiosInstance.patch(`rfqs/${rfq.id}/`, { status: 'APPROVED' });
                                    fetchRFQs();
                                  } catch (err) { alert("Error approving RFQ"); }
                                }}
                                className="p-1.5 hover:bg-emerald-50 rounded-lg text-emerald-500 font-bold text-[10px] flex items-center gap-1"
                              >
                                APPROVE
                              </button>
                            )}
                            {rfq.status === 'APPROVED' && (
                              <button 
                                onClick={() => {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: 'Convert to Sales Order?',
                                    message: `This will create a new order from RFQ ${rfq.rfq_number}. The RFQ status will change to "Ordered".`,
                                    variant: 'success',
                                    confirmText: 'Yes, Create Order',
                                    onConfirm: async () => {
                                      try {
                                        await axiosInstance.post(`rfqs/${rfq.id}/convert_to_order/`);
                                        addToast('Order created successfully! Check the Orders page.', 'success');
                                        fetchRFQs();
                                      } catch (err) { 
                                        addToast('Error creating order: ' + (err.response?.data?.detail || err.message), 'error');
                                      }
                                    }
                                  });
                                }}
                                className="p-1.5 hover:bg-indigo-50 rounded-lg text-indigo-500 font-bold text-[10px] flex items-center gap-1"
                              >
                                <Truck size={14} /> ORDER
                              </button>
                            )}
                            <button 
                              onClick={() => {
                                setEditingRFQ(rfq);
                                setIsModalOpen(true);
                              }}
                              className="glass-button py-1.5 px-3 hover:text-primary-600 hover:border-primary-200"
                            >
                              Edit/View <ArrowRight size={14} className="inline ml-1" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RFQModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchRFQs}
        rfq={editingRFQ}
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        confirmText={confirmModal.confirmText}
      />
    </motion.div>
  );
}
