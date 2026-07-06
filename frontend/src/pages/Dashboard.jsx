import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, DollarSign, Target, TrendingUp, 
  ArrowUpRight, ArrowDownRight, Activity, 
  CheckCircle2, Loader2, Download, Settings2, Plus, X, BarChart3, PieChart as LucidePieChart,
  Calendar, Briefcase, FileText, ShoppingCart, RefreshCw, Zap, Award, BarChart2
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, Cell, PieChart as RePieChart, Pie, Funnel, FunnelChart, LabelList
} from 'recharts';
import axiosInstance from '../api/axios';

// Color palettes for specific charts to ensure high visual contrast and semantic relevance
const DB_QUALITY_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#94a3b8']; // Full (green), Limited (amber), Incomplete (red), No Record (gray)
const EMAIL_VALIDATION_COLORS = ['#22c55e', '#ef4444', '#f97316', '#64748b']; // Match (green), Mismatch (red), Personal (orange), Missing (gray)
const OUTREACH_STATUS_COLORS = ['#3b82f6', '#8b5cf6', '#0ea5e9', '#10b981', '#ef4444']; // Fresh (blue), Connected (purple), Followed Up (sky), Qualified (green), Unqualified (red)
const FOLLOWUP_AGING_COLORS = ['#22c55e', '#eab308', '#3b82f6', '#ef4444']; // Fresh (green), Warm (yellow), Cold (blue), Dead (red)
const FOLLOWUP_PRIORITY_COLORS = ['#ef4444', '#f59e0b', '#22c55e']; // High (red), Medium (amber), Low (green)
const DEAL_STAGE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#10b981', '#f59e0b', '#06b6d4']; // cycle of distinct colors
const OUTREACH_METHOD_COLORS = ['#3b82f6', '#ec4899', '#22c55e', '#0ea5e9', '#8b5cf6'];


export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [showWidgetSettings, setShowWidgetSettings] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState([
    'revenue', 'funnel', 'dbrecords_quality', 'outreach_mix', 'followups_aging', 'rfq_orders', 'bde_perf', 'stages_sources'
  ]);
  
  // Global Filters
  const [bdes, setBdes] = useState([]);
  const [selectedBde, setSelectedBde] = useState('');
  const [datePreset, setDatePreset] = useState('all'); // all | today | 7days | 30days | month | custom
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  const [data, setData] = useState({
    total_dbrecords: 0,
    total_outreach: 0,
    total_followups: 0,
    total_leads: 0,
    active_deals: 0,
    total_revenue: 0,
    pending_tasks: 0,
    closed_won: 0,
    closed_lost: 0,
    total_contacts: 0,
    active_orders: 0,
    total_rfqs: 0,
    total_solutions: 0,
    win_rate: 0.0,
    avg_close_days: 0.0,
    charts: {
      revenue_by_month: [],
      bde_performance: [],
      funnel: {},
      opportunity_stages: [],
      lead_sources: [],
      task_priority: [],
      dbrecords_status_mix: [],
      dbrecords_email_validation: [],
      outreach_methods: [],
      outreach_status: [],
      followups_aging: [],
      followups_priority: [],
      rfq_status_mix: [],
      order_status_mix: [],
      solutions_status: []
    }
  });

  // Customizable Report Builder State
  const [reportModule, setReportModule] = useState('dbrecords');
  const [reportGroupBy, setReportGroupBy] = useState('status');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportResult, setReportResult] = useState(null);

  // Fetch BDE users list
  useEffect(() => {
    const fetchBdes = async () => {
      try {
        const res = await axiosInstance.get('users/');
        setBdes(res.data);
      } catch (err) {
        console.error("Error fetching BDEs:", err);
      }
    };
    fetchBdes();
  }, []);

  // Fetch Dashboard Data on Filter changes
  useEffect(() => {
    fetchDashboardData();
  }, [selectedBde, datePreset, customStart, customEnd]);

  const getFilterParams = () => {
    const params = {};
    if (selectedBde) params.bde_id = selectedBde;
    
    // Parse Date range
    const today = new Date();
    let start = new Date();
    let applyDates = true;

    if (datePreset === 'today') {
      start = today;
    } else if (datePreset === '7days') {
      start.setDate(today.getDate() - 7);
    } else if (datePreset === '30days') {
      start.setDate(today.getDate() - 30);
    } else if (datePreset === 'month') {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (datePreset === 'custom') {
      if (customStart) params.start_date = customStart;
      if (customEnd) params.end_date = customEnd;
      applyDates = false;
    } else {
      applyDates = false; // All time
    }

    if (applyDates) {
      const format = (d) => d.toISOString().split('T')[0];
      params.start_date = format(start);
      params.end_date = format(today);
    }

    return params;
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const params = getFilterParams();
      const response = await axiosInstance.get('dashboard/', { params });
      setData(response.data);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async () => {
    setReportLoading(true);
    try {
      const filters = getFilterParams();
      const payload = {
        model_type: reportModule,
        group_by: reportGroupBy,
        bde_id: filters.bde_id || null,
        start_date: filters.start_date || null,
        end_date: filters.end_date || null
      };
      const response = await axiosInstance.post('dashboard/custom-report/', payload);
      setReportResult(response.data);
    } catch (err) {
      console.error("Failed to generate report:", err);
      alert("Failed to generate report.");
    } finally {
      setReportLoading(false);
    }
  };

  const exportReportToCSV = () => {
    if (!reportResult || reportResult.rows.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += reportResult.columns.join(",") + "\n";
    
    reportResult.rows.forEach(row => {
      csvContent += `"${row.group}",${row.count},"${row.value}"\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `custom_report_${reportModule}_by_${reportGroupBy}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleWidget = (id) => {
    setVisibleWidgets(prev => 
      prev.includes(id) ? prev.filter(w => w !== id) : [...prev, id]
    );
  };

  // Funnel chart mapping
  const funnelData = [
    { value: data.charts.funnel.dbrecords, name: 'DB Records', fill: '#6366f1' },
    { value: data.charts.funnel.outreach, name: 'Outreaches', fill: '#4f46e5' },
    { value: data.charts.funnel.followups, name: 'Followups', fill: '#8b5cf6' },
    { value: data.charts.funnel.leads, name: 'Leads', fill: '#a855f7' },
    { value: data.charts.funnel.opportunities, name: 'Deals', fill: '#ec4899' },
    { value: data.charts.funnel.rfqs, name: 'Quotes (RFQs)', fill: '#f43f5e' },
    { value: data.charts.funnel.orders, name: 'Orders', fill: '#14b8a6' },
    { value: data.charts.funnel.won_deals, name: 'Wins', fill: '#10b981' },
  ];

  const STATS = [
    { title: 'Closed Sales', value: `₹${(data.total_revenue / 1000).toFixed(1)}k`, icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { title: 'DB Records', value: data.total_dbrecords, icon: Briefcase, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Follow-ups', value: data.total_followups, icon: RefreshCw, color: 'text-purple-600', bg: 'bg-purple-50' },
    { title: 'Leads', value: data.total_leads, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { title: 'Active Deals', value: data.active_deals, icon: Target, color: 'text-amber-600', bg: 'bg-amber-50' },
    { title: 'Win Rate', value: `${data.win_rate}%`, icon: Award, color: 'text-rose-600', bg: 'bg-rose-50' },
    { title: 'Avg Close Days', value: `${data.avg_close_days}d`, icon: Calendar, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { title: 'Solutions Catalog', value: data.total_solutions, icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-100' }
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Filter & Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/40 backdrop-blur-md p-4 rounded-2xl border border-white/40 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">Executive Dashboard</h1>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">Cross-Pipeline Business Intelligence</p>
        </div>
        
        {/* Dynamic Global Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* BDE selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">BDE:</span>
            <select
              value={selectedBde}
              onChange={(e) => setSelectedBde(e.target.value)}
              className="glass-input h-9 text-xs py-1 px-3 bg-white"
            >
              <option value="">All BDEs</option>
              {bdes.map(bde => (
                <option key={bde.id} value={bde.id}>
                  {`${bde.first_name} ${bde.last_name}`.trim() || bde.username}
                </option>
              ))}
            </select>
          </div>

          {/* Date range picker */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date:</span>
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
              className="glass-input h-9 text-xs py-1 px-3 bg-white"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {/* Custom Date Pickers */}
          {datePreset === 'custom' && (
            <div className="flex items-center gap-1.5 animate-fadeIn">
              <input 
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="glass-input h-9 text-xs py-1 px-2"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input 
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="glass-input h-9 text-xs py-1 px-2"
              />
            </div>
          )}

          {/* Customize & export buttons */}
          <button 
            onClick={() => setShowWidgetSettings(!showWidgetSettings)}
            className="glass-button h-9 flex items-center gap-2 border-slate-200"
          >
            <Settings2 size={13} /> Customize
          </button>
        </div>
      </div>

      {/* Widget Settings dropdown */}
      <AnimatePresence>
        {showWidgetSettings && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-slate-900 text-white rounded-xl mb-4 flex flex-wrap gap-4 items-center shadow-inner">
               <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mr-2">Toggle Widgets</span>
               {[
                 { id: 'revenue', label: 'Revenue Trend' },
                 { id: 'funnel', label: 'Funnel' },
                 { id: 'dbrecords_quality', label: 'DB Quality & Validation' },
                 { id: 'outreach_mix', label: 'Outreach mix' },
                 { id: 'followups_aging', label: 'Followups aging' },
                 { id: 'rfq_orders', label: 'RFQ & Orders' },
                 { id: 'bde_perf', label: 'BDE Leaderboard' },
                 { id: 'stages_sources', label: 'Deals & Sources' }
               ].map(w => (
                 <button 
                   key={w.id}
                   onClick={() => toggleWidget(w.id)}
                   className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                     visibleWidgets.includes(w.id) ? 'bg-primary-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                   }`}
                 >
                   {w.label}
                 </button>
               ))}
               <button onClick={() => setShowWidgetSettings(false)} className="ml-auto text-slate-400 hover:text-white"><X size={16}/></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary KPI Grid */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center p-20 glass-panel">
          <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {STATS.map((stat) => (
              <div key={stat.title} className="glass-panel p-3 flex flex-col items-center text-center gap-2 stats-card">
                <div className={`p-2 rounded-lg ${stat.bg} ${stat.color}`}>
                  <stat.icon size={16} />
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none mb-1">{stat.title}</p>
                  <p className="text-lg font-bold text-slate-800 leading-none">{stat.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Charts & Analytics Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Revenue Trend Area Chart */}
            {visibleWidgets.includes('revenue') && (
              <div className="lg:col-span-2 glass-panel p-5 stats-card">
                <div className="flex items-center justify-between mb-4">
                   <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                     <TrendingUp size={16} className="text-emerald-500" /> Revenue & Conversions
                   </h3>
                </div>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.charts.revenue_by_month}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={v => `₹${v/1000}k`} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '11px' }} />
                      <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Sales Funnel conversion */}
            {visibleWidgets.includes('funnel') && (
              <div className="glass-panel p-5 stats-card">
                <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                  <Activity size={16} className="text-indigo-500" /> Sales Funnel Conversion
                </h3>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnelData} layout="vertical" margin={{ left: -10 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b', fontWeight: 'bold' }} />
                      <Tooltip contentStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={10}>
                        {funnelData.map((entry, index) => (
                          <Cell key={index} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* DB Records Quality Mix & validation */}
            {visibleWidgets.includes('dbrecords_quality') && (
              <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* DB Record Quality */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                    <LucidePieChart size={16} className="text-blue-500" /> DB Record Quality status
                  </h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={data.charts.dbrecords_status_mix}
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {data.charts.dbrecords_status_mix.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={DB_QUALITY_COLORS[index % DB_QUALITY_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Email validation quality */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                    <LucidePieChart size={16} className="text-teal-500" /> Email Validation distribution
                  </h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={data.charts.dbrecords_email_validation}
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {data.charts.dbrecords_email_validation.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={EMAIL_VALIDATION_COLORS[index % EMAIL_VALIDATION_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            )}

            {/* Outreach mix details */}
            {visibleWidgets.includes('outreach_mix') && (
              <div className="lg:col-span-2 glass-panel p-5 stats-card">
                <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                  <BarChart2 size={16} className="text-indigo-500" /> First Outreach methods & results
                </h3>
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.charts.outreach_methods}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={25}>
                        {data.charts.outreach_methods.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={OUTREACH_METHOD_COLORS[index % OUTREACH_METHOD_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Outreach status mix */}
            {visibleWidgets.includes('outreach_mix') && (
              <div className="glass-panel p-5 stats-card">
                <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                  <LucidePieChart size={16} className="text-indigo-400" /> Outreach Pipelines
                </h3>
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={data.charts.outreach_status}
                        innerRadius={50}
                        outerRadius={70}
                        dataKey="value"
                      >
                        {data.charts.outreach_status.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={OUTREACH_STATUS_COLORS[index % OUTREACH_STATUS_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                    </RePieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Follow-ups mix */}
            {visibleWidgets.includes('followups_aging') && (
              <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Followup aging bucket */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                    <LucidePieChart size={16} className="text-purple-500" /> Follow-up Aging mix
                  </h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={data.charts.followups_aging}
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {data.charts.followups_aging.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={FOLLOWUP_AGING_COLORS[index % FOLLOWUP_AGING_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Priority mix */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                    <LucidePieChart size={16} className="text-rose-500" /> Follow-up Priority Mix
                  </h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={data.charts.followups_priority}
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {data.charts.followups_priority.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={FOLLOWUP_PRIORITY_COLORS[index % FOLLOWUP_PRIORITY_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            )}

            {/* RFQ and Order Status Bar Charts */}
            {visibleWidgets.includes('rfq_orders') && (
              <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* RFQ statuses */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide">RFQ Status Mix</h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.rfq_status_mix}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={25}>
                          {data.charts.rfq_status_mix.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#94a3b8', '#3b82f6', '#10b981', '#8b5cf6'][index % 4]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Order statuses */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide">Order status Mix</h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.order_status_mix}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={25}>
                          {data.charts.order_status_mix.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#94a3b8', '#f59e0b', '#3b82f6', '#10b981', '#ef4444'][index % 5]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            )}

            {/* BDE performance leaderboard */}
            {visibleWidgets.includes('bde_perf') && (
              <div className="glass-panel p-5 stats-card">
                <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide flex items-center gap-2">
                  <Award size={16} className="text-amber-500" /> BDE Performance Leaderboard
                </h3>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.charts.bde_performance} layout="vertical" margin={{ left: -10, right: 10 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }} />
                      <Tooltip />
                      <Bar dataKey="sales" name="Sales Closed (INR)" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={8} />
                      <Bar dataKey="dbs_created" name="DB Records Created" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={8} />
                      <Legend wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Stages & Sources mixes */}
            {visibleWidgets.includes('stages_sources') && (
              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Opportunity Stages */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide">Deal Stage Velocity</h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={data.charts.opportunity_stages}
                          outerRadius={65}
                          dataKey="value"
                          label={({ name, percent }) => `${name.split(' ')[0]}: ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                          style={{ fontSize: '8px', fontWeight: 'bold' }}
                        >
                          {data.charts.opportunity_stages.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={DEAL_STAGE_COLORS[index % DEAL_STAGE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Lead Sources */}
                <div className="glass-panel p-5 stats-card">
                  <h3 className="text-xs font-bold text-slate-800 mb-4 uppercase tracking-wide">Acquisition Channels</h3>
                  <div className="h-[200px]">
                     <div className="space-y-3.5">
                       {data.charts.lead_sources.slice(0, 4).map((source, idx) => {
                         const SOURCE_BG_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500'];
                         return (
                           <div key={idx}>
                             <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase mb-1">
                               <span>{source.name}</span>
                               <span>{source.value}</span>
                             </div>
                             <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                               <div 
                                 className={`h-full ${SOURCE_BG_COLORS[idx % SOURCE_BG_COLORS.length]} rounded-full`} 
                                 style={{ width: `${(source.value / (data.total_leads || 60) * 100) || 0}%` }}
                               ></div>
                             </div>
                           </div>
                         );
                       })}
                     </div>
                  </div>
                </div>

              </div>
            )}

          </div>

          {/* Customizable Sales Report Builder Widget */}
          <div className="glass-panel p-6 border border-slate-100 shadow-sm rounded-2xl mt-6">
            <div className="border-b border-slate-100 pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <FileText size={20} className="text-primary-500" />
                  Customizable Sales Report Builder
                </h3>
                <p className="text-xs text-slate-400 mt-1">Select parameters, group entries, preview aggregated metrics, and export reports.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Report Target Module</label>
                <select
                  value={reportModule}
                  onChange={(e) => {
                    setReportModule(e.target.value);
                    // Set sensible default grouping
                    if (e.target.value === 'dbrecords') setReportGroupBy('status');
                    if (e.target.value === 'outreach') setReportGroupBy('method');
                    if (e.target.value === 'followups') setReportGroupBy('priority');
                    if (e.target.value === 'outcomes') setReportGroupBy('status');
                  }}
                  className="w-full glass-input h-11"
                >
                  <option value="dbrecords">DB Records Analysis</option>
                  <option value="outreach">Outreach pipeline Attempts</option>
                  <option value="followups">Follow-ups Activity</option>
                  <option value="outcomes">Final Sales Outcomes</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Group Data By</label>
                <select
                  value={reportGroupBy}
                  onChange={(e) => setReportGroupBy(e.target.value)}
                  className="w-full glass-input h-11"
                >
                  <option value="bde">Business Development Executive (BDE)</option>
                  <option value="status">Pipeline Status</option>
                  {reportModule === 'dbrecords' && <option value="validation">Email Validation Status</option>}
                  {reportModule === 'outreach' && <option value="method">Outreach Contact Method</option>}
                  {reportModule === 'followups' && <option value="priority">Followup Priority</option>}
                </select>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={generateReport}
                  disabled={reportLoading}
                  className="flex-1 glass-button-primary h-11 flex items-center justify-center gap-2"
                >
                  {reportLoading ? <Loader2 size={16} className="animate-spin"/> : 'Generate Report'}
                </button>
                {reportResult && reportResult.rows.length > 0 && (
                  <button
                    onClick={exportReportToCSV}
                    className="glass-button h-11 flex items-center justify-center gap-2"
                  >
                    <Download size={16} /> Export CSV
                  </button>
                )}
              </div>
            </div>

            {/* Tabular Report Results Display */}
            {reportResult && (
              <div className="mt-6 border border-slate-100 rounded-xl overflow-hidden animate-fadeIn">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {reportResult.columns.map((col, idx) => (
                        <th key={idx} className="p-4">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                    {reportResult.rows.length === 0 ? (
                      <tr>
                        <td colSpan={reportResult.columns.length} className="p-8 text-center text-slate-400 italic">No records match the active filters.</td>
                      </tr>
                    ) : (
                      reportResult.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-4">{row.group}</td>
                          <td className="p-4 text-slate-800">{row.count}</td>
                          <td className="p-4 text-primary-600">{row.value}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
