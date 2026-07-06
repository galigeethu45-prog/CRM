import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  TrendingUp, Plus, MoreHorizontal, Settings, 
  Calendar, CheckCircle2, Clock, Loader2, Filter, 
  Search, ChevronDown, DollarSign, Target, Activity
} from 'lucide-react';
import axiosInstance from '../api/axios';

const STAGES = [
  { id: 'LEAD', title: 'Lead', color: 'border-slate-400', bg: 'bg-slate-50' },
  { id: 'QUALIFIED', title: 'Qualified', color: 'border-blue-400', bg: 'bg-blue-50' },
  { id: 'PROPOSAL', title: 'Proposal', color: 'border-amber-400', bg: 'bg-amber-50' },
  { id: 'NEGOTIATION', title: 'Negotiation', color: 'border-purple-400', bg: 'bg-purple-50' },
  { id: 'CLOSED_WON', title: 'Closed Won', color: 'border-emerald-400', bg: 'bg-emerald-50' },
  { id: 'CLOSED_LOST', title: 'Closed Lost', color: 'border-rose-400', bg: 'bg-rose-50' }
];

const TEMP_COLORS = {
  'HOT': 'text-rose-600 bg-rose-50 border-rose-100',
  'WARM': 'text-amber-600 bg-amber-50 border-amber-100',
  'COLD': 'text-blue-600 bg-blue-50 border-blue-100',
  'NEW': 'text-primary-600 bg-primary-50 border-primary-100'
};

export default function Pipeline() {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedDeal, setDraggedDeal] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    bde: 'All BDEs',
    status: 'All Status',
    temperature: 'All Temps',
    time: 'All Time'
  });

  useEffect(() => {
    fetchDeals();
  }, []);

  const fetchDeals = async () => {
    try {
      const response = await axiosInstance.get('opportunities/');
      setDeals(response.data);
    } catch (error) {
      console.error("Error fetching deals:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (e, deal) => {
    setDraggedDeal(deal);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetStage) => {
    e.preventDefault();
    if (!draggedDeal) return;

    if (draggedDeal.stage !== targetStage) {
      setDeals(deals.map(d => 
        d.id === draggedDeal.id ? { ...d, stage: targetStage } : d
      ));

      try {
        await axiosInstance.patch(`opportunities/${draggedDeal.id}/`, {
          stage: targetStage
        });
      } catch (error) {
        console.error("Failed to update deal stage:", error);
        fetchDeals(); // Refresh on error
      }
    }
    setDraggedDeal(null);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const filteredDeals = deals.filter(deal => {
    const bdeMatch = filters.bde === 'All BDEs' || deal.assigned_to_name === filters.bde;
    const statusMatch = filters.status === 'All Status' || deal.status === filters.status;
    const tempMatch = filters.temperature === 'All Temps' || deal.lead_status === filters.temperature;
    const searchMatch = !searchTerm || 
      deal.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      deal.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
    return bdeMatch && statusMatch && tempMatch && searchMatch;
  });

  const stats = {
    totalValue: filteredDeals.reduce((sum, d) => sum + parseFloat(d.value || 0), 0),
    activeDeals: filteredDeals.filter(d => !['CLOSED_WON', 'CLOSED_LOST'].includes(d.stage)).length,
    winRate: (filteredDeals.filter(d => d.stage === 'CLOSED_WON').length / (filteredDeals.filter(d => ['CLOSED_WON', 'CLOSED_LOST'].includes(d.stage)).length || 1) * 100).toFixed(0)
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 h-screen">
        <Loader2 className="w-10 h-10 text-slate-800 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Pipeline Value', value: formatCurrency(stats.totalValue), icon: DollarSign, color: 'text-primary-600', bg: 'bg-primary-50' },
          { label: 'Active Deals', value: stats.activeDeals, icon: Target, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Win Rate', value: `${stats.winRate}%`, icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50' }
        ].map((kpi, idx) => (
          <div key={idx} className="glass-panel p-4 flex items-center gap-4">
            <div className={`p-3 rounded-xl ${kpi.bg} ${kpi.color}`}>
              <kpi.icon size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{kpi.label}</p>
              <p className="text-xl font-bold text-slate-800 leading-none">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="glass-panel p-3 flex flex-wrap items-center gap-4 border-slate-200">
        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-2">
          <Filter size={14} /> Filters:
        </div>
        
        {['bde', 'status', 'temperature', 'time'].map((f) => (
          <div key={f} className="relative group min-w-[120px]">
            <select 
              value={filters[f]}
              onChange={(e) => setFilters({...filters, [f]: e.target.value})}
              className="w-full bg-white/50 border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-bold text-slate-600 outline-none appearance-none hover:border-primary-400 transition-colors"
            >
              {f === 'bde' && (
                <>
                  <option value="All BDEs">All BDEs</option>
                  {[...new Set(deals.map(d => d.assigned_to_name).filter(Boolean))].map(name => <option key={name} value={name}>{name}</option>)}
                </>
              )}
              {f === 'status' && (
                <>
                  <option value="All Status">All Status</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WON">Won</option>
                  <option value="LOST">Lost</option>
                </>
              )}
              {f === 'temperature' && (
                <>
                  <option value="All Temps">All Temps</option>
                  <option value="HOT">Hot</option>
                  <option value="WARM">Warm</option>
                  <option value="COLD">Cold</option>
                  <option value="NEW">New</option>
                </>
              )}
              {f === 'time' && (
                <>
                  <option value="All Time">All Time</option>
                  <option value="This Week">This Week</option>
                  <option value="This Month">This Month</option>
                  <option value="This Quarter">This Quarter</option>
                </>
              )}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        ))}
        
        <div className="ml-auto relative min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search deals..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-[11px] font-bold text-slate-600 outline-none focus:border-primary-400 transition-colors"
          />
        </div>
      </div>

      {/* Vertical Kanban Grid (2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {STAGES.map((stage) => {
          const stageDeals = filteredDeals.filter(d => d.stage === stage.id);
          const stageTotal = stageDeals.reduce((sum, d) => sum + parseFloat(d.value || 0), 0);

          return (
            <div 
              key={stage.id} 
              className={`flex flex-col rounded-2xl border-l-[6px] ${stage.color} ${stage.bg} p-6 h-full transition-all duration-300 hover:shadow-xl hover:shadow-slate-200/50`}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage.id)}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">{stage.title}</h3>
                  <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest">{formatCurrency(stageTotal)} Pipeline</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-white text-[10px] font-bold text-slate-600 shadow-sm border border-slate-100">
                    {stageDeals.length}
                  </span>
                  <button className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors bg-white rounded-lg shadow-sm border border-slate-100">
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Deals Container - 2 Cards per line */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 auto-rows-max">
                <AnimatePresence>
                  {stageDeals.map((deal) => (
                    <motion.div
                      layoutId={deal.id.toString()}
                      draggable
                      onDragStart={(e) => handleDragStart(e, deal)}
                      key={deal.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="glass-card bg-white p-3 cursor-grab active:cursor-grabbing border border-slate-100 shadow-sm hover:shadow-md transition-shadow group relative"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-bold text-[11px] text-slate-800 leading-tight group-hover:text-primary-600 transition-colors uppercase tracking-tight line-clamp-1">{deal.name}</p>
                        <MoreHorizontal size={14} className="text-slate-300 group-hover:text-slate-500 cursor-pointer" />
                      </div>
                      
                      <p className="text-[10px] font-bold text-slate-400 mb-3 truncate italic">{deal.company_name}</p>
                      
                      <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                        <span className="text-xs font-bold text-primary-600">{formatCurrency(deal.value)}</span>
                        <div className={`px-2 py-0.5 rounded text-[9px] font-bold border ${TEMP_COLORS[deal.lead_status] || TEMP_COLORS['NEW']}`}>
                          {deal.lead_status || 'NEW'}
                        </div>
                      </div>

                      {/* Hover stats */}
                      <div className="flex items-center gap-3 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                           <Clock size={10} /> 8d
                         </div>
                         <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                           <Target size={10} /> {deal.probability}%
                         </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                {stageDeals.length === 0 && (
                  <div className="col-span-2 h-20 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-400 text-[10px] font-bold uppercase tracking-widest bg-white/30 italic">
                    Drag deals here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
