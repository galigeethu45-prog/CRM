import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Package, ShoppingCart, User, Building2, Calendar, FileText, CreditCard } from 'lucide-react';

export default function OrderDetailsModal({ isOpen, onClose, order }) {
  if (!isOpen || !order) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <motion.div
           initial={{ opacity: 0, scale: 0.95, y: 20 }}
           animate={{ opacity: 1, scale: 1, y: 0 }}
           exit={{ opacity: 0, scale: 0.95, y: 20 }}
           className="bg-white/95 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <div className="p-2 bg-primary-100 rounded-lg text-primary-600">
                <FileText size={20} />
              </div>
              Order Summary: {order.order_number || `ORD-${order.id}`}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
              <X size={20} />
            </button>
          </div>

          <div className="p-6 overflow-y-auto custom-scrollbar space-y-8">
            {/* Meta Info */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Customer</p>
                  <p className="font-bold text-slate-700 mt-1">{order.company_name}</p>
               </div>
               <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Date</p>
                  <p className="font-bold text-slate-700 mt-1">{new Date(order.created_at).toLocaleDateString()}</p>
               </div>
               <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Status</p>
                  <p className="font-bold text-slate-700 mt-1">{order.status}</p>
               </div>
               <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Total Amount</p>
                  <p className="font-bold text-slate-700 mt-1 text-primary-600">${parseFloat(order.total_amount).toLocaleString()}</p>
               </div>
            </div>

            {/* Line Items */}
            <div className="space-y-3">
               <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                 <ShoppingCart size={16} className="text-primary-500" />
                 Line Items
               </h3>
               <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                  <table className="w-full text-left bg-white/50">
                     <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-400">
                        <tr>
                           <th className="p-3 pl-4">Product SKU & Name</th>
                           <th className="p-3 text-center">Qty</th>
                           <th className="p-3 text-right">Unit Price</th>
                           <th className="p-3 text-right pr-4">Subtotal</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-50 text-sm">
                        {order.items?.map((item) => (
                          <tr key={item.id}>
                             <td className="p-3 pl-4">
                               <p className="font-bold text-slate-700">{item.product_name}</p>
                               <p className="text-xs text-slate-400">#PROD-{item.product}</p>
                             </td>
                             <td className="p-3 text-center font-medium text-slate-600">{item.quantity}</td>
                             <td className="p-3 text-right text-slate-600">${parseFloat(item.unit_price).toLocaleString()}</td>
                             <td className="p-3 text-right pr-4 font-bold text-slate-800">
                               ${(item.quantity * item.unit_price).toLocaleString()}
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                  {(!order.items || order.items.length === 0) && (
                     <div className="p-8 text-center bg-slate-50/50">
                        <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs text-slate-400 italic">No line items attached to this order.</p>
                     </div>
                  )}
               </div>
            </div>

            {/* Sync Status Info */}
            <div className="p-4 rounded-2xl bg-slate-800 text-white flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${order.erp_sync_status === 'SYNCED' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                     <CheckCircle2 size={16} />
                  </div>
                  <div>
                     <p className="text-[10px] font-bold text-slate-400 uppercase mb-0.5">ERP Linkage</p>
                     <p className="text-sm font-bold">{order.erp_sync_status === 'SYNCED' ? 'FULLY SYNCHRONIZED' : 'PENDING SYNC'}</p>
                  </div>
               </div>
               {order.erp_sale_order_id && (
                  <p className="text-xs font-mono bg-white/10 px-2 py-1 rounded">
                    REF: {order.erp_sale_order_id}
                  </p>
               )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end rounded-b-3xl">
            <button 
              onClick={onClose}
              className="px-8 py-2.5 bg-slate-800 text-white font-bold text-sm rounded-xl shadow-lg hover:bg-slate-700 transition-all"
            >
              Close Summary
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

// Inline helper for CheckCircle2 to avoid import issues in this snippet context
function CheckCircle2(props) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={props.size} height={props.size} 
      viewBox="0 0 24 24" fill="none" 
      stroke="currentColor" strokeWidth="2" 
      strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
