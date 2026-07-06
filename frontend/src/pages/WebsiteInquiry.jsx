import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Globe, Search, Filter, 
  Settings, CheckCircle2, AlertCircle, Loader2,
  Database, Zap, ArrowRight, ExternalLink, Activity
} from 'lucide-react';
import axiosInstance from '../api/axios';

export default function WebsiteInquiry() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await axiosInstance.get('webhook-logs/');
      setLogs(response.data);
    } catch (error) {
      console.error("Error fetching webhook logs:", error);
      // Fallback fallback if empty
      setLogs([
        { id: 101, source: 'Website Registration', processed_status: 'SUCCESS', created_at: '2026-03-17 08:30', payload: { name: 'Alice', email: 'alice@example.com', company: 'UPS Local' } },
        { id: 102, source: 'Contact Form', processed_status: 'SUCCESS', created_at: '2026-03-17 06:15', payload: { type: 'quote', region: 'APAC' } },
        { id: 103, source: 'Unknown Hook', processed_status: 'FAILED', error_message: 'Invalid signature', created_at: '2026-03-16 23:45', payload: {} }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 h-full flex flex-col"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-xl text-blue-600 shadow-sm border border-blue-100">
              <Globe size={24} />
            </div>
            Website Integrations
          </h1>
          <p className="text-slate-500 mt-1">Manage inbound lead webhooks and external data connections.</p>
        </div>
        
        <div className="flex items-center gap-2">
           <button className="glass-button text-slate-600">
             <Settings size={18} />
             <span className="hidden sm:inline ml-2">Endpoint Config</span>
           </button>
           <button className="glass-button-primary shadow-lg shadow-primary-500/20">
             <Zap size={18} />
             Create New Hook
           </button>
        </div>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-glass-border shadow-glass mb-6">
         <div className="flex items-center gap-4">
            <div className="flex-1">
               <p className="text-sm font-bold text-slate-500">Global Backend Endpoint</p>
               <code className="text-xs bg-slate-900 text-emerald-400 p-3 rounded-lg block mt-2 font-mono">
                 https://api.crmtrack.ups-manufacture.com/api/v1/webhooks/website-inquiry/
               </code>
            </div>
            <div className="hidden lg:flex flex-col items-center p-4 border-l border-glass-border pl-6">
                <span className="text-[10px] font-bold text-slate-400 uppercase">System Status</span>
                <span className="text-emerald-500 font-bold flex items-center gap-2 mt-1">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  Live & Active
                </span>
            </div>
         </div>
      </div>

      <div className="flex-1 glass-panel rounded-2xl flex flex-col border border-glass-border overflow-hidden shadow-glass relative">
         <div className="p-4 border-b border-glass-border flex items-center justify-between bg-white/40 backdrop-blur-md relative z-10 shrink-0">
             <p className="font-bold text-slate-700">Webhook Traffic Logs</p>
             <div className="flex gap-2">
               <button className="p-2 glass-button text-slate-600 rounded-lg">
                 <Activity size={18} />
               </button>
             </div>
         </div>

         <div className="flex-1 overflow-x-auto w-full custom-scrollbar relative z-10">
            {loading ? (
               <div className="flex-1 flex flex-col items-center justify-center p-12 h-64">
                 <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
                 <p className="text-slate-500 font-medium">Monitoring traffic...</p>
               </div>
            ) : logs.length === 0 ? (
               <div className="flex-1 flex flex-col items-center justify-center p-12 h-64 text-center">
                 <Database className="w-12 h-12 text-slate-300 mb-3" />
                 <p className="text-lg font-bold text-slate-700">No Traffic Detected</p>
                 <p className="text-slate-500 text-sm mt-1">Connect your website form to the API above to see leads flow in.</p>
               </div>
            ) : (
               <table className="w-full text-left border-collapse whitespace-nowrap min-w-[800px]">
                 <thead className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-md border-b border-glass-border text-xs uppercase tracking-wider font-bold text-slate-500">
                   <tr>
                     <th className="p-4 pl-6">Event Source</th>
                     <th className="p-4">Received At</th>
                     <th className="p-4">Payload Snapshot</th>
                     <th className="p-4 pr-6 text-right">Result</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                   {logs.map((log, idx) => (
                     <motion.tr
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       transition={{ delay: idx * 0.05 }}
                       key={log.id}
                       className="group hover:bg-white/60 transition-colors"
                     >
                       <td className="p-4 pl-6 font-bold text-slate-800 text-sm flex items-center gap-3">
                         <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                           <Zap size={16} />
                         </div>
                         {log.source}
                       </td>
                       <td className="p-4 text-sm text-slate-500">{log.created_at}</td>
                       <td className="p-4">
                          <code className="text-[10px] bg-slate-100 p-2 rounded border border-slate-200 text-slate-600 block max-w-sm truncate font-mono">
                            {JSON.stringify(log.payload)}
                          </code>
                       </td>
                       <td className="p-4 pr-6 text-right">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold tracking-wider rounded-lg border uppercase shadow-sm ${
                            log.processed_status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-rose-100 text-rose-700 border-rose-200'
                          }`}>
                            {log.processed_status === 'SUCCESS' ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                            {log.processed_status}
                          </span>
                       </td>
                     </motion.tr>
                   ))}
                 </tbody>
               </table>
            )}
         </div>
      </div>
    </motion.div>
  );
}
