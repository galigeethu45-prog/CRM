import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePreferences } from '../../hooks/usePreferences';
import { usePermissions } from '../../hooks/usePermissions';
import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  CheckSquare, 
  ShoppingCart, 
  Settings,
  Menu,
  X,
  ChevronRight,
  TrendingUp,
  FileText,
  Tag,
  Zap,
  Target,
  Package,
  CreditCard,
  Globe,
  Database,
  Phone,
  RefreshCw,
  Flag,
  Wrench,
  UserCog
} from 'lucide-react';

export default function Sidebar({ isOpen, toggleSidebar }) {
  const { t } = usePreferences();
  const { isAdminOrManager, isAdmin } = usePermissions();
  
  const MENU_ITEMS = [
    { icon: LayoutDashboard, label: t('dashboard'), path: '/app/dashboard' },
    { icon: Database, label: t('dbRecords'), path: '/app/db-records' },
    { icon: Phone, label: t('outreachPipeline'), path: '/app/outreach' },
    { icon: RefreshCw, label: t('followUps'), path: '/app/followups' },
    { icon: Users, label: t('leads'), path: '/app/leads' },
    { icon: Target, label: t('opportunities'), path: '/app/opportunities' },
    { icon: TrendingUp, label: t('pipeline'), path: '/app/pipeline' },
    { icon: Briefcase, label: t('contacts'), path: '/app/contacts' },
    { icon: CheckSquare, label: t('tasks'), path: '/app/tasks' },
    { icon: FileText, label: t('rfqManagement'), path: '/app/rfq' },
    { icon: ShoppingCart, label: t('orders'), path: '/app/orders' },
    { icon: CreditCard, label: t('payments'), path: '/app/payments' },
    { icon: Flag, label: t('finalOutcome'), path: '/app/final-outcome' },
    { icon: Wrench, label: t('solutions'), path: '/app/solutions' },
    // Automations are restricted to Admin/Manager
    { icon: Zap, label: t('automations'), path: '/app/automations', adminOrManagerOnly: true },
    // User Management is for Admin/Manager (Manager shares Admin access)
    { icon: UserCog, label: 'User Management', path: '/app/users', adminOrManagerOnly: true },
  ].filter(item => {
    if (item.adminOnly) return isAdmin;
    if (item.adminOrManagerOnly) return isAdminOrManager;
    return true;
  });
  
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar Container */}
      <motion.aside
        initial={false}
        animate={{ width: isOpen ? 240 : 64 }}
        className={`fixed lg:static top-0 left-0 h-screen z-50 glass-panel border-r border-slate-200 lg:m-4 lg:rounded-xl flex flex-col transition-all duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Header/Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 shrink-0">
          <button 
            onClick={toggleSidebar}
            className="flex items-center gap-2 overflow-hidden hover:opacity-80 transition-opacity cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              <svg
                className="w-5 h-5 text-white"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Pulse icon */}
                <circle cx="12" cy="12" r="1" fill="currentColor" />
                <path d="M12 8v8M8 12h8" />
                <circle cx="12" cy="12" r="8" fill="none" />
                <circle cx="12" cy="12" r="12" fill="none" opacity="0.5" />
              </svg>
            </div>
            {isOpen && (
              <motion.span 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="font-bold text-lg text-slate-800 tracking-tight whitespace-nowrap"
              >
                Sales<span className="text-primary-600">Pulse</span>
              </motion.span>
            )}
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1 custom-scrollbar">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group relative
                  ${isActive 
                    ? 'bg-primary-50 text-primary-600 shadow-sm border border-primary-100' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-primary-500 hover:translate-x-1'
                  }
                `}
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div 
                        layoutId="active-indicator"
                        className="absolute left-0 w-1 h-5 bg-primary-500 rounded-r-full" 
                      />
                    )}
                    <Icon size={18} className={`shrink-0 ${isActive ? 'text-primary-500' : ''}`} />
                    {isOpen && (
                      <span className="font-bold text-[11px] uppercase tracking-wider whitespace-nowrap flex-1">
                        {item.label}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Section (Settings) */}
        <div className="p-4 border-t border-white/10">
          <NavLink
            to="/app/settings"
            className={({ isActive }) => `
              flex items-center gap-4 px-3 py-3 rounded-xl transition-all duration-200
              ${isActive ? 'bg-white/60 text-primary-600 shadow-sm' : 'text-slate-600 hover:bg-white/40'}
            `}
          >
            <Settings size={22} className="shrink-0" />
            {isOpen && <span className="font-medium">Settings</span>}
          </NavLink>
        </div>
      </motion.aside>
    </>
  );
}
