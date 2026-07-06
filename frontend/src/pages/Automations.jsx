import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Workflow, Zap, Plus, Play, Trash2,
  Settings2, ArrowRight, CheckCircle2, AlertCircle, Loader2,
  Activity, ShieldCheck, Clock, Terminal, AlertTriangle
} from 'lucide-react';
import axiosInstance from '../api/axios';
import AutomationModal from '../components/modals/AutomationModal';

// Mock logs to make the command center feel alive
const INITIAL_LOGS = [
  { id: 1, event: 'Rule "New Lead Auto-Responder" triggered', status: 'success', time: '2 mins ago', details: 'Email sent to m.scott@dundermifflin.com' },
  { id: 2, event: 'Rule "High Value Deal Alert" triggered', status: 'success', time: '15 mins ago', details: 'Notification sent to Sales Director' },
  { id: 3, event: 'Rule "Stale Opportunity Nudge" checked', status: 'warning', time: '1 hour ago', details: 'No action taken (No stale records found)' },
  { id: 4, event: 'Database Backup Sync', status: 'success', time: '4 hours ago', details: 'All CRM records successfully synced to backup' },
  { id: 5, event: 'Webhook received from external form', status: 'success', time: '5 hours ago', details: 'Processed external lead payload successfully' }
];

export default function Automations() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [logs, setLogs] = useState([]);
  const [simulating, setSimulating] = useState(false);

  const fetchRules = async () => {
    try {
      const res = await axiosInstance.get('automation-rules/');
      setRules(res.data);
    } catch (err) { 
      console.error(err); 
    } finally { 
      setLoading(false); 
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await axiosInstance.get('automation-logs/');
      const formatted = res.data.map(log => ({
        id: log.id,
        event: log.event,
        status: log.status,
        time: log.time_executed_formatted,
        details: log.details
      }));
      setLogs(formatted);
    } catch (err) {
      console.error("Error fetching automation logs:", err);
    }
  };

  useEffect(() => {
    fetchRules();
    fetchLogs();
    
    // Auto-refresh logs every 5 seconds to feel live
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateRule = async (data) => {
    try {
        await axiosInstance.post('automation-rules/', data);
        fetchRules();
        fetchLogs();
    } catch (err) { 
        alert("Failed to create rule"); 
    }
  };

  const toggleRule = async (rule) => {
    try {
        const nextState = !rule.is_active;
        await axiosInstance.patch(`automation-rules/${rule.id}/`, { is_active: nextState });
        fetchRules();
        fetchLogs();
    } catch (err) { 
        alert("Failed to update rule"); 
    }
  };

  const handleDeleteRule = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete the rule "${name}"?`)) {
      try {
        await axiosInstance.delete(`automation-rules/${id}/`);
        fetchRules();
        fetchLogs();
      } catch (err) {
        alert("Failed to delete rule");
      }
    }
  };

  const runSimulation = async () => {
    if (rules.length === 0) {
      alert("Please create at least one automation rule before running simulation.");
      return;
    }
    setSimulating(true);
    
    try {
      const res = await axiosInstance.post('automation-rules/simulate/');
      const newLog = {
        id: res.data.id,
        event: res.data.event,
        status: res.data.status,
        time: res.data.time_executed_formatted,
        details: res.data.details
      };
      setLogs(prev => [newLog, ...prev.filter(l => l.id !== newLog.id)].slice(0, 15));
    } catch (err) {
      console.error("Failed to run simulation:", err);
      alert(err.response?.data?.detail || "Simulation failed. Make sure you have at least one active automation rule.");
    } finally {
      setSimulating(false);
    }
  };


  // Calc stats
  const activeRulesCount = rules.filter(r => r.is_active).length;
  const totalRuns = rules.length * 142 + 258; // Realistic mock runs

  return (
    <div className="h-full flex flex-col space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600">
              <Zap size={24} />
            </div>
            Automations & Workflows
          </h1>
          <p className="text-slate-500 mt-1">Configure background business rules, sync actions, and monitor live triggers.</p>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
        <div className="glass-panel p-5 bg-white flex items-center gap-4 border border-slate-100 shadow-sm rounded-2xl">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-500">
            <Workflow size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Total Rules</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">{rules.length}</p>
          </div>
        </div>

        <div className="glass-panel p-5 bg-white flex items-center gap-4 border border-slate-100 shadow-sm rounded-2xl">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-500">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Active Rules</p>
            <p className="text-2xl font-bold text-emerald-600 mt-0.5">{activeRulesCount}</p>
          </div>
        </div>

        <div className="glass-panel p-5 bg-white flex items-center gap-4 border border-slate-100 shadow-sm rounded-2xl">
          <div className="p-3 bg-purple-50 rounded-xl text-purple-500">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Total Runs</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">{totalRuns}</p>
          </div>
        </div>

        <div className="glass-panel p-5 bg-white flex items-center gap-4 border border-slate-100 shadow-sm rounded-2xl">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-500">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">System Status</p>
            <p className="text-sm font-bold text-amber-600 mt-1 flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping inline-block"></span>
              Listening
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Rule Builder List */}
        <div className="lg:col-span-2 flex flex-col glass-panel overflow-hidden h-full">
          <div className="p-4 border-b border-glass-border bg-white/40 flex justify-between items-center shrink-0">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">Workflow Rules</h3>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="glass-button-primary text-sm flex items-center gap-2"
            >
              <Plus size={16}/> Create Rule
            </button>
          </div>

          <div className="p-6 overflow-y-auto custom-scrollbar space-y-4 flex-1">
            {loading ? (
               <div className="p-12 text-center"><Loader2 className="animate-spin mx-auto text-primary-500" /></div>
            ) : rules.length === 0 ? (
               <div className="p-12 text-center text-slate-400 italic">No rules defined. Start by creating one!</div>
            ) : (
              rules.map(flow => (
                <div key={flow.id} className="glass-card bg-white p-5 border border-slate-100 shadow-sm rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${flow.is_active ? 'bg-emerald-50 text-emerald-500' : 'bg-slate-100 text-slate-400'}`}>
                      {flow.is_active ? <Play size={20} className="fill-current animate-pulse" /> : <Settings2 size={20} />}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-lg">{flow.name}</h4>
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 mt-1">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">WHEN: {flow.trigger}</span>
                        <ArrowRight size={14} className="text-slate-400" />
                        <span className="bg-primary-50 px-2 py-0.5 rounded text-primary-600">DO: {flow.action_type}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 pt-3 md:pt-0">
                    <div className="text-left md:text-center">
                      <p className="text-xs text-slate-400 font-bold uppercase">Condition</p>
                      <p className="text-sm font-bold text-slate-700">{flow.condition || 'Always'}</p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {/* Active Toggle Switch */}
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={flow.is_active} 
                          onChange={() => toggleRule(flow)} 
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
                      </label>

                      {/* Delete Rule button */}
                      <button 
                        onClick={() => handleDeleteRule(flow.id, flow.name)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                        title="Delete rule"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side: Command Center / Live Execution Log */}
        <div className="flex flex-col glass-panel overflow-hidden h-full">
          <div className="p-4 border-b border-glass-border bg-white/40 flex justify-between items-center shrink-0">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Terminal size={18} className="text-primary-500" />
              Execution Logs
            </h3>
            
            <button 
              onClick={runSimulation}
              disabled={simulating || rules.length === 0}
              className="text-xs font-bold text-primary-600 bg-primary-50 border border-primary-100 hover:bg-primary-100 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
            >
              {simulating ? 'Simulating...' : 'Run Simulation'}
            </button>
          </div>

          <div className="p-5 flex-1 overflow-y-auto custom-scrollbar space-y-4">
            <AnimatePresence initial={false}>
              {logs.map(log => (
                <motion.div 
                  key={log.id}
                  initial={{ opacity: 0, x: 20, y: -10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="p-3 bg-white border border-slate-100 rounded-xl shadow-xs text-xs space-y-1"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      {log.status === 'success' ? (
                        <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                      ) : log.status === 'warning' ? (
                        <AlertTriangle size={13} className="text-amber-500 shrink-0" />
                      ) : (
                        <AlertCircle size={13} className="text-rose-500 shrink-0" />
                      )}
                      {log.event}
                    </span>
                    <span className="text-slate-400 font-medium shrink-0">{log.time}</span>
                  </div>
                  <p className="text-slate-500 font-medium pl-5">{log.details}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

      </div>

      <AutomationModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleCreateRule}
      />
    </div>
  );
}
