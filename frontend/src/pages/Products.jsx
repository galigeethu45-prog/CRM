import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, CreditCard, Search, Plus, Filter, 
  Tag, Download, DollarSign, AlertCircle, CheckCircle2, Clock, Loader2
} from 'lucide-react';
import axiosInstance from '../api/axios';

const INVOICE_STATUS_STYLES = {
  PAID: { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200', icon: CheckCircle2 },
  PENDING: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200', icon: Clock },
  OVERDUE: { bg: 'bg-rose-100', text: 'text-rose-700', border: 'border-rose-200', icon: AlertCircle }
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axiosInstance.get('products/');
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(p => 
    (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.sku || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 h-full flex flex-col"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600 shadow-sm border border-primary-100">
              <Package size={24} />
            </div>
            Hardware & Service Catalog
          </h1>
          <p className="text-slate-500 mt-1">Manage UPS units, spare parts, and maintenance service packages.</p>
        </div>
        
        <div className="flex items-center gap-2">
            <button 
              onClick={() => {
                const headers = ["ID", "SKU", "Name", "Category", "Price", "Stock", "Active"];
                const rows = products.map(p => [
                  p.id, p.sku, p.name, p.category, p.price, p.stock, p.is_active
                ]);
                const csvContent = "data:text/csv;charset=utf-8," 
                  + headers.join(",") + "\n" 
                  + rows.map(e => e.join(",")).join("\n");
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", "product_catalog.csv");
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="glass-button text-slate-600 flex items-center gap-2 hover:text-primary-600"
            >
              <Download size={18} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
           <button className="glass-button-primary shadow-lg shadow-primary-500/20">
             <Plus size={18} />
             New Item
           </button>
        </div>
      </div>

      <div className="flex-1 glass-panel rounded-2xl flex flex-col border border-glass-border overflow-hidden shadow-glass relative">
         <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

         <div className="p-4 border-b border-glass-border flex items-center justify-between bg-white/40 backdrop-blur-md relative z-10 shrink-0">
             <div className="relative w-full sm:w-80">
               <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
               <input 
                 type="text" 
                 placeholder="Search SKU or name..."
                 className="w-full glass-input pl-10 h-10 text-sm shadow-sm"
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
               />
             </div>
             <button className="p-2 glass-button text-slate-600 rounded-lg shrink-0">
               <Filter size={18} />
             </button>
         </div>

         <div className="flex-1 overflow-x-auto w-full custom-scrollbar relative z-10">
           {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 h-64">
                <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
                <p className="text-slate-500 font-medium">Loading inventory...</p>
              </div>
           ) : filteredProducts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 h-64 text-center">
                <Package className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-lg font-bold text-slate-700">No Products Found</p>
                <p className="text-slate-500 text-sm mt-1">Add items to the internal service/hardware catalog.</p>
              </div>
           ) : (
              <table className="w-full text-left border-collapse whitespace-nowrap min-w-[700px]">
                <thead className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-md border-b border-glass-border text-xs uppercase tracking-wider font-bold text-slate-500">
                  <tr>
                    <th className="p-4 pl-6 w-16">Image</th>
                    <th className="p-4">SKU / Item Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4 text-right">Unit Price</th>
                    <th className="p-4 text-right">Stock</th>
                    <th className="p-4 pr-6 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <AnimatePresence>
                    {filteredProducts.map((product, idx) => (
                       <motion.tr
                         initial={{ opacity: 0, y: 10 }}
                         animate={{ opacity: 1, y: 0 }}
                         transition={{ delay: Math.min(idx * 0.05, 0.4) }}
                         key={product.id}
                         className="group hover:bg-white/60 transition-colors"
                       >
                         <td className="p-4 pl-6">
                           <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 border border-white shadow-sm flex items-center justify-center text-slate-500 font-bold">
                             {product.name.charAt(0)}
                           </div>
                         </td>
                         <td className="p-4">
                           <p className="font-bold text-slate-800 text-sm">{product.name}</p>
                           <p className="text-xs text-slate-500 mt-0.5 font-mono">{product.sku}</p>
                         </td>
                         <td className="p-4">
                           <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                             {product.category}
                           </span>
                         </td>
                         <td className="p-4 text-right font-bold text-slate-800">
                           ${parseFloat(product.price).toLocaleString()}
                         </td>
                         <td className="p-4 text-right font-medium text-slate-600">
                           {product.stock}
                         </td>
                         <td className="p-4 pr-6 text-center">
                           <span className={`inline-flex w-3 h-3 rounded-full ${product.is_active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`}></span>
                         </td>
                       </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
           )}
         </div>
      </div>
    </motion.div>
  );
}
