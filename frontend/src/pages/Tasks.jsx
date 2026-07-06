import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckSquare, Calendar as CalendarIcon, Clock, 
  MoreVertical, Search, Plus, Filter, User,
  PhoneCall, Mail, Users, ArrowRight, Loader2
} from 'lucide-react';
import axiosInstance from '../api/axios';
import TaskModal from '../components/modals/TaskModal';

const TYPE_ICONS = {
  CALL: PhoneCall,
  EMAIL: Mail,
  MEETING: Users,
  OTHER: CheckSquare
};

const PRIORITY_STYLES = {
  HIGH: 'text-rose-700 bg-rose-100 border-rose-200',
  MEDIUM: 'text-amber-700 bg-amber-100 border-amber-200',
  LOW: 'text-blue-700 bg-blue-100 border-blue-200'
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [viewFilter, setViewFilter] = useState('active'); // 'active', 'completed', 'overdue', 'due_today'
  const [confirmTask, setConfirmTask] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // 'complete', 'incomplete', 'delete'

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await axiosInstance.get('tasks/');
      setTasks(response.data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      const updatedTask = { ...task, is_completed: !task.is_completed };
      setTasks(tasks.map(t => t.id === task.id ? updatedTask : t));
      
      await axiosInstance.patch(`tasks/${task.id}/`, {
        is_completed: updatedTask.is_completed
      });
    } catch (error) {
      console.error("Failed to update task status:", error);
      setTasks(tasks);
      fetchTasks();
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axiosInstance.delete(`tasks/${taskId}/`);
      setTasks(tasks.filter(t => t.id !== taskId));
    } catch (error) {
      alert('Error deleting task: ' + (error.response?.data?.detail || error.message));
    }
    setOpenMenuId(null);
  };

  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || t.task_type === filterType;
    
    let matchesView = true;
    const now = new Date();
    const taskDate = new Date(t.due_date);
    const isToday = taskDate.toDateString() === now.toDateString();
    const isOverdue = taskDate < now && !t.is_completed;
    
    if (viewFilter === 'active') matchesView = !t.is_completed;
    else if (viewFilter === 'completed') matchesView = t.is_completed;
    else if (viewFilter === 'overdue') matchesView = isOverdue;
    else if (viewFilter === 'due_today') matchesView = isToday && !t.is_completed;
    
    return matchesSearch && matchesType && matchesView;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 h-full flex flex-col"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600 shadow-sm border border-primary-100">
              <CheckSquare size={24} />
            </div>
            Task Management
          </h1>
          <p className="text-slate-500 mt-1">Organize your day and track client interactions.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button 
            onClick={() => {
              setEditingTask(null);
              setIsModalOpen(true);
            }}
            className="glass-button-primary flex items-center gap-2 shadow-lg shadow-primary-500/20"
          >
            <Plus size={18} />
            New Task
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-full min-h-0">
        
        {/* Main Task List */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="glass-panel p-4 flex flex-col md:flex-row items-center gap-4 rounded-xl border-t-2 border-t-primary-400">
            <div className="relative w-full md:w-96">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search tasks..." 
                className="w-full glass-input pl-10 h-10 text-sm shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 custom-scrollbar">
              {['ALL', 'CALL', 'EMAIL', 'MEETING'].map(type => (
                <button 
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg shrink-0 transition-all shadow-sm ${
                    filterType === type 
                      ? 'bg-slate-800 text-white border border-slate-700' 
                      : 'bg-white/60 text-slate-600 hover:bg-white border border-slate-200'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-panel flex-1 rounded-2xl border border-glass-border overflow-y-auto custom-scrollbar p-1 shadow-glass">
            {loading ? (
               <div className="flex-1 flex items-center justify-center p-12 h-full">
                 <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
               </div>
            ) : filteredTasks.length === 0 ? (
               <div className="flex flex-col items-center justify-center p-12 h-full text-center">
                 <CheckSquare className="w-16 h-16 text-slate-300 mb-4" />
                 <h3 className="text-xl font-bold text-slate-700">All caught up!</h3>
                 <p className="text-slate-500 mt-2">No tasks available matching your filters.</p>
               </div>
            ) : (
                <div className="space-y-2 p-3">
                  <AnimatePresence>
                    {filteredTasks.map((task, idx) => {
                      const Icon = TYPE_ICONS[task.task_type] || TYPE_ICONS.OTHER;
                      const dateObj = new Date(task.due_date);
                      const isPastDue = dateObj < new Date() && !task.is_completed;
                      
                      return (
                        <motion.div
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          key={task.id}
                          className={`group glass-card p-4 rounded-xl flex items-start gap-4 transition-all hover:scale-[1.01] shadow-sm border-l-4 ${
                            task.is_completed ? 'border-l-emerald-400 opacity-60' : 
                            (isPastDue ? 'border-l-rose-500 shadow-rose-100' : 'border-l-primary-400 hover:shadow-md')
                          }`}
                        >
                          <input 
                            type="checkbox" 
                            className="mt-1 h-5 w-5 rounded border-slate-300 text-emerald-500 focus:ring-emerald-500 bg-white shadow-sm cursor-pointer transition-colors hover:ring-2 hover:ring-emerald-200"
                            checked={task.is_completed}
                            onChange={() => {
                              setConfirmTask(task);
                              setConfirmAction(task.is_completed ? 'incomplete' : 'complete');
                            }}
                          />
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h3 className={`font-bold text-base truncate ${task.is_completed ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                                {task.title}
                              </h3>
                              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider rounded border bg-slate-100 text-slate-600 uppercase">
                                {task.task_type}
                              </span>
                              {!task.is_completed && task.priority === 'HIGH' && (
                                <span className={`px-2 py-0.5 text-[10px] font-bold tracking-wider rounded border uppercase ${PRIORITY_STYLES[task.priority]}`}>
                                  High Priority
                                </span>
                              )}
                            </div>
                            
                            <p className="text-sm text-slate-500 mb-3 font-medium flex items-center gap-2">
                              <User size={14} /> Assigned to {task.assigned_to_name}
                            </p>
                            
                            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                              <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
                                isPastDue ? 'bg-rose-50 border-rose-200 text-rose-700 tracking-wide bg-stripes bg-stripes-rose-100' : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}>
                                <Clock size={14} className={isPastDue ? 'text-rose-500' : 'text-slate-400'} />
                                {dateObj.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at {dateObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex flex-col items-end gap-2 shrink-0">
                             <div className={`p-2 rounded-xl transition-colors ${
                               task.is_completed ? 'bg-emerald-50 text-emerald-600' : 
                               (task.task_type === 'MEETING' ? 'bg-indigo-50 text-indigo-600' : 'bg-primary-50 text-primary-600')
                             }`}>
                               <Icon size={18} />
                             </div>
                             <div className="relative">
                               <button 
                                 onClick={() => setOpenMenuId(openMenuId === task.id ? null : task.id)}
                                 className="p-1.5 text-slate-300 hover:text-slate-600 transition-colors opacity-0 group-hover:opacity-100"
                               >
                                 <MoreVertical size={18} />
                               </button>
                               {openMenuId === task.id && (
                                 <div className="absolute right-0 top-8 z-30 bg-white rounded-lg shadow-lg border border-slate-200 py-1 w-44">
                                   <button 
                                     onClick={() => { setConfirmTask(task); setConfirmAction('complete'); setOpenMenuId(null); }}
                                     className="w-full text-left px-4 py-2 text-sm hover:bg-emerald-50 flex items-center gap-2 text-emerald-600 font-medium"
                                   >
                                     <CheckSquare size={14} />
                                     Mark Completed
                                   </button>
                                   <button 
                                     onClick={() => { setConfirmTask(task); setConfirmAction('delete'); setOpenMenuId(null); }}
                                     className="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 flex items-center gap-2 font-medium"
                                   >
                                     <Clock size={14} />
                                     Delete
                                   </button>
                                 </div>
                               )}
                             </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
            )}
          </div>
        </div>

        {/* Mini Calendar / Overview Sidebar */}
        <div className="w-full lg:w-80 flex flex-col gap-6 shrink-0 h-full">
           <div className="glass-panel p-6 rounded-2xl shadow-glass border border-glass-border">
             <div className="flex items-center justify-between mb-6">
               <h3 className="font-bold text-slate-800 flex items-center gap-2">
                 <CalendarIcon size={18} className="text-primary-500" />
                 Overview
               </h3>
             </div>
             
             <div className="space-y-4">
               <button 
                 onClick={() => setViewFilter(viewFilter === 'due_today' ? 'active' : 'due_today')}
                 className={`w-full p-4 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border text-white relative overflow-hidden shadow-lg shadow-slate-900/20 text-left transition-all ${viewFilter === 'due_today' ? 'border-primary-400 ring-2 ring-primary-400' : 'border-slate-700 hover:border-slate-500'}`}
               >
                 <div className="absolute right-0 top-0 w-32 h-32 bg-primary-500 opacity-20 filter blur-2xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                 <p className="text-slate-300 text-sm font-medium mb-1 relative z-10">Tasks Due Today</p>
                 <p className="text-3xl font-bold relative z-10">
                   {loading ? '-' : tasks.filter(t => new Date(t.due_date).toDateString() === new Date().toDateString() && !t.is_completed).length}
                 </p>
               </button>
               
               <div className="grid grid-cols-2 gap-3">
                 <button 
                   onClick={() => setViewFilter(viewFilter === 'completed' ? 'active' : 'completed')}
                   className={`p-4 rounded-xl text-center border transition-all ${viewFilter === 'completed' ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 bg-white/50 hover:border-emerald-300'}`}
                 >
                   <p className="text-3xl font-bold text-slate-800">{loading ? '-' : tasks.filter(t => t.is_completed).length}</p>
                   <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">Completed</p>
                 </button>
                 <button 
                   onClick={() => setViewFilter(viewFilter === 'overdue' ? 'active' : 'overdue')}
                   className={`p-4 rounded-xl text-center border transition-all ${viewFilter === 'overdue' ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-200' : 'border-rose-200 bg-rose-50/50 hover:border-rose-300'}`}
                 >
                   <p className="text-3xl font-bold text-rose-600">{loading ? '-' : tasks.filter(t => new Date(t.due_date) < new Date() && !t.is_completed).length}</p>
                   <p className="text-xs font-semibold text-rose-500 mt-1 uppercase tracking-wider">Overdue</p>
                 </button>
               </div>
             </div>
           </div>

           <div className="glass-panel p-6 flex-1 rounded-2xl shadow-glass border border-glass-border overflow-hidden flex flex-col">
              <h3 className="font-bold text-slate-800 mb-4 pb-4 border-b border-glass-border">Upcoming Deadlines</h3>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
                {loading ? (
                   <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 text-primary-500 animate-spin" /></div>
                ) : tasks.filter(t => !t.is_completed).slice(0, 5).map(task => (
                  <div key={task.id} className="flex gap-3 relative border-l-2 border-slate-200 pl-3 group hover:border-primary-400 transition-colors">
                    <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-slate-200 group-hover:bg-primary-500 transition-colors"></div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 mb-0.5 uppercase tracking-wider">
                        {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-sm font-semibold text-slate-800 leading-tight">{task.title}</p>
                    </div>
                  </div>
                ))}
              </div>
           </div>
        </div>

      </div>

      {/* Task Modal */}
      <TaskModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        onSuccess={fetchTasks}
        task={editingTask}
      />

      {/* Confirmation Popup */}
      {confirmTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6"
          >
            <div className="text-center">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${
                confirmAction === 'delete' ? 'bg-red-100' : confirmAction === 'incomplete' ? 'bg-amber-100' : 'bg-emerald-100'
              }`}>
                <CheckSquare size={28} className={
                  confirmAction === 'delete' ? 'text-red-600' : confirmAction === 'incomplete' ? 'text-amber-600' : 'text-emerald-600'
                } />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">
                {confirmAction === 'delete' ? 'Delete Task?' : 
                 confirmAction === 'incomplete' ? 'Mark as Incomplete?' : 'Mark as Completed?'}
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                {confirmAction === 'delete' 
                  ? <>Are you sure you want to delete "<span className="font-semibold">{confirmTask.title}</span>"? This cannot be undone.</>
                  : confirmAction === 'incomplete'
                  ? <>Are you sure you want to mark "<span className="font-semibold">{confirmTask.title}</span>" as incomplete?</>
                  : <>Are you sure you want to mark "<span className="font-semibold">{confirmTask.title}</span>" as completed?</>
                }
              </p>
              <div className="flex items-center gap-3 justify-center">
                <button 
                  onClick={() => { setConfirmTask(null); setConfirmAction(null); }}
                  className="px-5 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 font-medium text-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    if (confirmAction === 'delete') {
                      handleDeleteTask(confirmTask.id);
                    } else {
                      handleToggleComplete(confirmTask);
                    }
                    setConfirmTask(null);
                    setConfirmAction(null);
                  }}
                  className={`px-5 py-2 text-white rounded-lg font-medium text-sm ${
                    confirmAction === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {confirmAction === 'delete' ? 'Yes, Delete' : 
                   confirmAction === 'incomplete' ? 'Yes, Mark Incomplete' : 'Yes, Complete'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
