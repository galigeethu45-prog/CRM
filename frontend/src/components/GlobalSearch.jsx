import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, Users, Target, Phone, CheckSquare, X, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axios';
import { usePreferences } from '../hooks/usePreferences';

export default function GlobalSearch() {
  const navigate = useNavigate();
  const { t } = usePreferences();
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({
    leads: [],
    contacts: [],
    opportunities: [],
    tasks: [],
  });
  const searchRef = useRef(null);
  const inputRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.trim().length >= 2) {
        performSearch(searchTerm);
      } else {
        setResults({ leads: [], contacts: [], opportunities: [], tasks: [] });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const performSearch = async (query) => {
    setLoading(true);
    try {
      const [leadsRes, contactsRes, oppsRes, tasksRes] = await Promise.all([
        axiosInstance.get(`leads/?search=${query}`).catch(() => ({ data: [] })),
        axiosInstance.get(`contacts/?search=${query}`).catch(() => ({ data: [] })),
        axiosInstance.get(`opportunities/?search=${query}`).catch(() => ({ data: [] })),
        axiosInstance.get(`tasks/?search=${query}`).catch(() => ({ data: [] })),
      ]);

      setResults({
        leads: leadsRes.data.slice(0, 5),
        contacts: contactsRes.data.slice(0, 5),
        opportunities: oppsRes.data.slice(0, 5),
        tasks: tasksRes.data.slice(0, 5),
      });
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResultClick = (type, id) => {
    setIsOpen(false);
    setSearchTerm('');
    
    const routes = {
      leads: '/leads',
      contacts: '/contacts',
      opportunities: '/opportunities',
      tasks: '/tasks',
    };
    
    navigate(routes[type]);
  };

  const totalResults = results.leads.length + results.contacts.length + 
                       results.opportunities.length + results.tasks.length;

  const resultCategories = [
    {
      key: 'leads',
      label: 'Leads',
      icon: Users,
      color: 'blue',
      items: results.leads,
      renderItem: (item) => (
        <>
          <div className="font-semibold text-slate-800">{item.company || 'No Company'}</div>
          <div className="text-xs text-slate-500">{item.contact_name}</div>
        </>
      )
    },
    {
      key: 'contacts',
      label: 'Contacts',
      icon: Phone,
      color: 'emerald',
      items: results.contacts,
      renderItem: (item) => (
        <>
          <div className="font-semibold text-slate-800">{item.name}</div>
          <div className="text-xs text-slate-500">{item.email || item.phone}</div>
        </>
      )
    },
    {
      key: 'opportunities',
      label: 'Opportunities',
      icon: Target,
      color: 'purple',
      items: results.opportunities,
      renderItem: (item) => (
        <>
          <div className="font-semibold text-slate-800">{item.title}</div>
          <div className="text-xs text-slate-500">
            ${item.value?.toLocaleString()} • {item.stage}
          </div>
        </>
      )
    },
    {
      key: 'tasks',
      label: 'Tasks',
      icon: CheckSquare,
      color: 'amber',
      items: results.tasks,
      renderItem: (item) => (
        <>
          <div className="font-semibold text-slate-800">{item.title}</div>
          <div className="text-xs text-slate-500">
            {item.priority} • Due: {new Date(item.due_date).toLocaleDateString()}
          </div>
        </>
      )
    },
  ];

  return (
    <div ref={searchRef} className="relative group w-full md:w-64">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary-500 transition-colors">
          <Search size={16} />
        </div>
        <input 
          ref={inputRef}
          type="text" 
          placeholder={t('search')}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => searchTerm.length >= 2 && setIsOpen(true)}
          className="w-full glass-input pl-10 pr-8 h-9 text-sm font-medium"
        />
        {searchTerm && (
          <button
            onClick={() => {
              setSearchTerm('');
              setResults({ leads: [], contacts: [], opportunities: [], tasks: [] });
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Search Results Dropdown */}
      <AnimatePresence>
        {isOpen && searchTerm.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 glass-panel shadow-2xl max-h-[500px] overflow-y-auto custom-scrollbar z-50"
          >
            {/* Search Header */}
            <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                  Search Results
                </span>
                {loading ? (
                  <Loader2 size={14} className="text-primary-500 animate-spin" />
                ) : totalResults > 0 ? (
                  <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded">
                    {totalResults} {totalResults === 1 ? 'result' : 'results'}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Results by Category */}
            <div className="p-2">
              {loading && totalResults === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <Loader2 size={32} className="mx-auto mb-2 animate-spin" />
                  <p className="text-xs">Searching...</p>
                </div>
              ) : totalResults === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <Search size={32} className="mx-auto mb-2 opacity-20" />
                  <p className="text-sm font-medium text-slate-600 mb-1">No results found</p>
                  <p className="text-xs">Try different keywords</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {resultCategories.map(category => 
                    category.items.length > 0 && (
                      <div key={category.key}>
                        {/* Category Header */}
                        <div className="flex items-center gap-2 px-2 py-1.5 mb-1">
                          <div className={`p-1 bg-${category.color}-100 rounded`}>
                            <category.icon size={12} className={`text-${category.color}-600`} />
                          </div>
                          <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                            {category.label}
                          </span>
                          <span className="text-xs text-slate-400">({category.items.length})</span>
                        </div>

                        {/* Category Items */}
                        <div className="space-y-1">
                          {category.items.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => handleResultClick(category.key, item.id)}
                              className="w-full text-left p-2 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200"
                            >
                              <div className="flex items-center gap-2">
                                <div className={`p-1.5 bg-${category.color}-50 rounded`}>
                                  <category.icon size={14} className={`text-${category.color}-600`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  {category.renderItem(item)}
                                </div>
                                <TrendingUp size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Footer tip */}
            {totalResults > 0 && (
              <div className="border-t border-slate-100 p-2 bg-slate-50">
                <p className="text-[10px] text-slate-500 text-center">
                  Press <kbd className="px-1 py-0.5 bg-white border border-slate-200 rounded text-slate-600 font-mono">Enter</kbd> to view all results
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
