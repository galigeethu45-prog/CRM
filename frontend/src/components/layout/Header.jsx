import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Bell, ChevronDown, User, LogOut, CheckCircle2, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import axiosInstance from '../../api/axios';
import GlobalSearch from '../GlobalSearch';

export default function Header({ toggleSidebar }) {
  const navigate = useNavigate();
  const { user, logout, fetchUser } = useAuthStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    // Fetch user profile data
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    const fetchTodayTasks = async () => {
      try {
        const res = await axiosInstance.get('tasks/');
        // Filter tasks for today or overdue
        setTasks(res.data.slice(0, 4));
      } catch (err) { console.error(err); }
    };
    fetchTodayTasks();
  }, []);

  return (
    <header className="h-16 glass-panel rounded-none border-b lg:border lg:rounded-xl lg:m-4 flex items-center justify-between px-6 z-30 relative shrink-0">
      
      <div className="flex items-center gap-4 flex-1 max-w-md">
        <button 
          onClick={toggleSidebar}
          title="Toggle Sidebar"
          className="p-2 -ml-2 rounded-xl hover:bg-slate-100/50 text-slate-600 transition-colors group"
        >
          <Menu size={20} className="group-hover:scale-110 transition-transform" />
        </button>

        {/* Global Search */}
        <div className="hidden md:block flex-1">
          <GlobalSearch />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <div className="relative">
          <button 
            onClick={() => { setShowNotifications(!showNotifications); setShowProfile(false); }}
            className={`relative p-2 rounded-lg transition-all ${showNotifications ? 'bg-primary-50 text-primary-600' : 'hover:bg-slate-100 text-slate-500'}`}
          >
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-3 w-80 glass-panel shadow-2xl p-4 overflow-hidden"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Daily Agenda</h3>
                  <span className="text-[10px] font-bold text-primary-600 uppercase tracking-widest bg-primary-50 px-2 py-0.5 rounded">Today</span>
                </div>
                
                <div className="space-y-3">
                  {tasks.length > 0 ? tasks.map(task => (
                    <div key={task.id} className="flex gap-3 items-start p-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
                      <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${task.priority === 'HIGH' ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
                      <div>
                        <p className="text-xs font-bold text-slate-700 leading-none mb-1 group-hover:text-primary-600 transition-colors">{task.title}</p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1"><Clock size={10}/> Due: {new Date(task.due_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                      </div>
                    </div>
                  )) : (
                    <div className="py-8 text-center text-slate-400">
                      <CheckCircle2 size={32} className="mx-auto mb-2 opacity-20" />
                      <p className="text-xs italic">All caught up for today!</p>
                    </div>
                  )}
                </div>
                
                <button className="w-full mt-4 pt-3 border-t border-slate-100 text-[10px] font-bold text-slate-400 hover:text-primary-600 uppercase tracking-widest transition-colors">
                  View All Notifications
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>

        {/* User Profile */}
        <div className="relative">
          <button 
            onClick={() => { setShowProfile(!showProfile); setShowNotifications(false); }}
            className={`flex items-center gap-2 p-1 rounded-lg transition-all ${showProfile ? 'bg-slate-100 shadow-inner' : 'hover:bg-slate-50'}`}
          >
            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center overflow-hidden shadow-sm">
              {user?.avatar_url ? (
                <img 
                  src={user.avatar_url} 
                  alt={user?.name || 'User'} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <span className={`text-white font-bold text-xs ${user?.avatar_url ? 'hidden' : ''}`}>
                {user?.first_name?.charAt(0) || user?.name?.charAt(0) || 'U'}
              </span>
            </div>
            <div className="hidden sm:block text-left mr-1">
              <p className="text-xs font-bold text-slate-800 leading-tight">{user?.name || 'Admin'}</p>
              <p className="text-[10px] text-slate-500 font-medium">Standard License</p>
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${showProfile ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-3 w-56 glass-panel shadow-2xl p-1 overflow-hidden"
              >
                <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-2 mb-1">
                   <div className="w-4 h-4 rounded-full bg-emerald-500 border border-white shadow-sm"></div>
                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Now</span>
                </div>
                <button 
                  onClick={() => { 
                    navigate('/app/settings'); 
                    setShowProfile(false); 
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-primary-50 hover:text-primary-600 transition-all"
                >
                  <User size={16} /> My Profile
                </button>
                <button 
                  onClick={() => { logout(); setShowProfile(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 transition-all border-t border-slate-50 mt-1"
                >
                  <LogOut size={16} /> Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
