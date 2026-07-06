import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, Search, Plus, Filter, Download, 
  MapPin, Phone, Mail, Globe, Briefcase, 
  UserSquare2, ArrowRight, Loader2, FileText
} from 'lucide-react';
import axiosInstance from '../api/axios';
import AccountModal from '../components/modals/AccountModal';
import ContactModal from '../components/modals/ContactModal';

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [activeTab, setActiveTab] = useState('personnel');
  const [companies, setCompanies] = useState([]);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const response = await axiosInstance.get('contacts/');
      setContacts(response.data);
      if (response.data.length > 0) {
        // Group by company for the left sidebar selection
        setSelectedCompanyId(response.data[0].company);
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
    } finally {
      setLoading(false);
    }
  };

  // Group contacts by company
  const groupedByCompany = contacts.reduce((acc, contact) => {
    if (!acc[contact.company]) {
      acc[contact.company] = {
        id: contact.company,
        name: contact.company_name,
        industry: 'Technology',
        location: 'Global',
        contacts: []
      };
    }
    acc[contact.company].contacts.push(contact);
    return acc;
  }, {});

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await axiosInstance.get('companies/');
        setCompanies(res.data);
      } catch (err) { console.error(err); }
    };
    fetchCompanies();
  }, [contacts]);

  const companiesList = companies.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const activeCompany = companies.find(c => c.id === selectedCompanyId) || companiesList[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 h-full flex flex-col"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-xl text-primary-600">
              <Building2 size={24} />
            </div>
            Accounts & Contacts
          </h1>
          <p className="text-slate-500 mt-1">360-degree view of your client accounts and key personnel.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button 
            onClick={() => {
              const headers = ["Company", "First Name", "Last Name", "Email", "Phone", "Title", "Decision Maker"];
              const rows = contacts.map(c => [
                `"${(c.company_name || '').replace(/"/g, '""')}"`,
                c.first_name || '',
                c.last_name || '',
                c.email || '',
                c.phone || '',
                c.title || '',
                c.is_decision_maker ? 'Yes' : 'No'
              ]);
              const csvContent = "data:text/csv;charset=utf-8," 
                + headers.join(",") + "\n" 
                + rows.map(e => e.join(",")).join("\n");
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement("a");
              link.setAttribute("href", encodedUri);
              link.setAttribute("download", "contacts_export.csv");
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="glass-button text-slate-600 flex items-center gap-2 hover:text-primary-600"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button 
            onClick={() => setIsAccountModalOpen(true)}
            className="glass-button-primary flex items-center gap-2"
          >
            <Plus size={18} />
            New Account
          </button>
        </div>
      </div>

      <div className="glass-panel p-4 flex flex-col md:flex-row items-center gap-4 border-t-4 border-t-primary-500 rounded-xl">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search accounts or contacts..." 
            className="w-full glass-input pl-10 h-11"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="p-2.5 glass-button text-slate-600 rounded-xl">
          <Filter size={20} />
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center p-12 h-full glass-panel rounded-2xl">
          <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
        </div>
      ) : companiesList.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-12 h-full glass-panel rounded-2xl">
          <div className="text-center">
            <Building2 className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-xl font-semibold text-slate-700">No accounts found</p>
            <p className="text-slate-500 mt-2">Try adjusting your search or add a new account.</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-[500px]">
          {/* Accounts List (Sidebar) */}
          <div className="w-full lg:w-1/3 glass-panel rounded-2xl flex flex-col border border-glass-border overflow-hidden shrink-0">
            <div className="p-4 border-b border-glass-border bg-slate-50/50 backdrop-blur-sm">
              <h3 className="font-bold text-slate-800">Directory ({companiesList.length})</h3>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
              {companiesList.map((company) => (
                <button
                  key={company.id}
                  onClick={() => setSelectedCompanyId(company.id)}
                  className={`w-full text-left p-4 rounded-xl transition-all ${
                    selectedCompanyId === company.id 
                      ? 'bg-primary-50 border-primary-200 border ring-1 ring-primary-500/50 shadow-sm' 
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-slate-800">{company.name}</h4>
                    <span className="text-xs font-semibold bg-white px-2 py-0.5 rounded-full border border-slate-200 text-slate-500">
                      {company.contacts.length} Contacts
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Briefcase size={12} /> {company.industry}</span>
                    <span className="flex items-center gap-1"><MapPin size={12} /> {company.location}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 360 Degree View (Main Content) */}
          <div className="flex-1 glass-panel rounded-2xl border border-glass-border flex flex-col overflow-hidden relative">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full mix-blend-multiply filter blur-3xl opacity-40 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
            
            {activeCompany && (
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                {/* Account Header */}
                <div className="p-8 border-b border-glass-border relative z-10 bg-white/40">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 border border-white flex items-center justify-center font-bold text-2xl text-slate-600 shadow-sm mb-4">
                    {activeCompany.name.charAt(0)}
                  </div>
                  <h2 className="text-3xl font-bold text-slate-800">{activeCompany.name}</h2>
                  <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/60 rounded-lg border border-slate-100"><Briefcase size={16} className="text-slate-400" /> {activeCompany.industry} Industry</span>
                    <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/60 rounded-lg border border-slate-100"><MapPin size={16} className="text-slate-400" /> {activeCompany.location}</span>
                    <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/60 rounded-lg border border-slate-100 hover:text-primary-600 cursor-pointer transition-colors"><Globe size={16} className="text-slate-400" /> Visit Website</span>
                  </div>

                  <div className="flex items-center gap-6 mt-8 overflow-hidden">
                    {['personnel', 'deals', 'history'].map(tab => (
                      <button 
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`pb-3 px-1 text-sm font-bold uppercase tracking-widest transition-all relative ${
                          activeTab === tab ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {tab}
                        {activeTab === tab && (
                          <motion.div 
                            layoutId="activeTabUnderline" 
                            className="absolute bottom-0 left-0 right-0 h-1 bg-primary-600 rounded-full"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Contacts Grid */}
                <div className="p-8 relative z-10">
                  {activeTab === 'personnel' && (
                    <>
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                          <UserSquare2 className="text-primary-500" />
                          Key Personnel
                        </h3>
                        <button 
                          onClick={() => setIsContactModalOpen(true)}
                          className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1"
                        >
                          <Plus size={16} /> Add Contact
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        <AnimatePresence mode="popLayout">
                          {activeCompany.contacts.map((contact, idx) => (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: idx * 0.1 }}
                              key={contact.id}
                              className="glass-card p-5 border-l-4 border-l-primary-500 hover:border-l-primary-600 transition-colors"
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                   <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-lg font-bold text-slate-600 pb-0.5">
                                     {contact.first_name.charAt(0)}{contact.last_name.charAt(0)}
                                   </div>
                                  <div>
                                    <h4 className="font-bold text-slate-800">{contact.first_name} {contact.last_name}</h4>
                                    <p className="text-sm text-slate-500 font-medium">{contact.title || 'Team Member'}</p>
                                  </div>
                                </div>
                                {contact.is_decision_maker && (
                                  <span className="px-2 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold uppercase tracking-wider rounded border border-amber-200">
                                    Decision Maker
                                  </span>
                                )}
                              </div>
                              
                              <div className="mt-5 space-y-2">
                                <div className="flex items-center gap-3 text-sm text-slate-600 group">
                                  <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center group-hover:bg-primary-50 transition-colors">
                                    <Mail size={14} className="text-slate-400 group-hover:text-primary-500" />
                                  </div>
                                  {contact.email}
                                </div>
                                {contact.phone && (
                                  <div className="flex items-center gap-3 text-sm text-slate-600 group">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center group-hover:bg-primary-50 transition-colors">
                                      <Phone size={14} className="text-slate-400 group-hover:text-primary-500" />
                                    </div>
                                    {contact.phone}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    </>
                  )}

                  {activeTab === 'deals' && (
                    <div className="space-y-4">
                       <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                          <Briefcase className="text-primary-500" />
                          Open Opportunities
                       </h3>
                       {activeCompany.opportunities?.map(o => (
                         <div key={o.id} className="p-4 rounded-xl bg-white border border-slate-100 flex items-center justify-between hover:shadow-md transition-shadow">
                            <div>
                               <p className="font-bold text-slate-800">{o.name}</p>
                               <p className="text-xs text-slate-500 mt-1">Stage: {o.stage} • Value: ${parseFloat(o.value).toLocaleString()}</p>
                            </div>
                            <div className="text-right">
                               <p className="text-xs font-bold text-primary-600">{o.probability}% Won</p>
                               <p className="text-[10px] text-slate-400 mt-1">CLose: {o.expected_close_date}</p>
                            </div>
                         </div>
                       ))}
                       {(!activeCompany.opportunities || activeCompany.opportunities.length === 0) && (
                         <div className="p-12 text-center text-slate-400 italic">No deals recorded for this account.</div>
                       )}
                    </div>
                  )}

                  {activeTab === 'history' && (
                    <div className="space-y-4">
                       <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                          <FileText className="text-primary-500" />
                          Order History
                       </h3>
                       {activeCompany.orders?.map(o => (
                         <div key={o.id} className="p-4 rounded-xl bg-white border border-slate-100 flex items-center justify-between hover:shadow-md transition-shadow">
                            <div className="flex items-center gap-4">
                               <div className="px-3 py-1 bg-slate-100 rounded text-xs font-bold text-slate-600">
                                 {o.order_number}
                               </div>
                               <div>
                                  <p className="font-bold text-slate-800 text-sm whitespace-nowrap">Amount Paid: ${parseFloat(o.total_amount).toLocaleString()}</p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">{new Date(o.created_at).toLocaleDateString()}</p>
                               </div>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200">
                              {o.status}
                            </span>
                         </div>
                       ))}
                       {(!activeCompany.orders || activeCompany.orders.length === 0) && (
                         <div className="p-12 text-center text-slate-400 italic">No order history available.</div>
                       )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <AccountModal 
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSuccess={async () => {
          const res = await axiosInstance.get('companies/');
          setCompanies(res.data);
        }}
      />
      <ContactModal 
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSuccess={async () => {
          fetchContacts();
          const res = await axiosInstance.get('companies/');
          setCompanies(res.data);
        }}
        companyId={selectedCompanyId}
        companies={companies}
      />
    </motion.div>
  );
}
