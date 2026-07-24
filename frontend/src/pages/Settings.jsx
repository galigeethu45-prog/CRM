import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings as SettingsIcon, User, Bell, Shield, 
  Paintbrush, Moon, Sun, Monitor, AlertCircle, Loader2, CheckCircle2,
  Mail, Phone, UserCircle, Save, Lock, Eye, EyeOff, Camera, Upload, X, Clock, History
} from 'lucide-react';
import axiosInstance from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { usePreferencesStore } from '../store/preferencesStore';
import { usePermissions } from '../hooks/usePermissions';

export default function Settings() {
  const { updateUser } = useAuthStore();
  const { isAdminOrManager } = usePermissions();
  const { 
    theme, language, timezone, dateFormat, currency,
    setTheme, updatePreferences
  } = usePreferencesStore();
  
  const [activeTab, setActiveTab] = useState('Profile');
  const [profile, setProfile] = useState({
    first_name: '',
    last_name: '',
    email: '',
    username: '',
    phone_number: '',
    role: '',
    avatar_url: ''
  });
  
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('notification_preferences');
    return saved ? JSON.parse(saved) : {
      email_tasks: true,
      email_leads: true,
      email_opportunities: false,
      email_daily_summary: true,
      push_enabled: false,
      sms_enabled: false,
      digest_frequency: 'daily',
      quiet_start: '22:00',
      quiet_end: '08:00'
    };
  });

  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosInstance.get('profile/');
        setProfile(res.data);
      } catch (err) { 
        console.error(err);
        setMessage({ type: 'error', text: 'Failed to load profile data.' });
      }
      finally { setLoading(false); }
    };
    fetchProfile();
  }, []);

  const handleSaveProfile = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await axiosInstance.patch('profile/', {
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
        phone_number: profile.phone_number,
      });
      
      // Update the global user state in authStore
      updateUser({
        name: `${profile.first_name} ${profile.last_name}`,
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
      });
      
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Please upload a valid image file (JPG, PNG, GIF, or WebP)' });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image size must be less than 5MB' });
      return;
    }

    setUploadingAvatar(true);
    setMessage(null);
    setAvatarError(false);

    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await axiosInstance.post('profile/upload-avatar/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      console.log('Avatar uploaded:', res.data.avatar_url);

      // Update profile with new avatar URL
      setProfile({ ...profile, avatar_url: res.data.avatar_url });
      setAvatarError(false);
      
      // Update the global user state in authStore
      updateUser({ avatar_url: res.data.avatar_url });
      
      setMessage({ type: 'success', text: 'Profile photo updated successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error('Avatar upload error:', err);
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to upload photo.' });
    } finally {
      setUploadingAvatar(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAvatar = async () => {
    if (!profile.avatar_url) return;

    setUploadingAvatar(true);
    setMessage(null);

    try {
      await axiosInstance.delete('profile/remove-avatar/');
      setProfile({ ...profile, avatar_url: '' });
      
      // Update the global user state in authStore
      updateUser({ avatar_url: null });
      
      setMessage({ type: 'success', text: 'Profile photo removed successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to remove photo.' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSaving(true);
    setMessage(null);
    try {
      // Store in localStorage for now (can be backend later)
      localStorage.setItem('notification_preferences', JSON.stringify(notifications));
      setMessage({ type: 'success', text: 'Notification preferences saved!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save notification preferences.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      setMessage({ type: 'error', text: 'Please fill in all password fields.' });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setMessage({ type: 'error', text: 'New passwords do not match!' });
      return;
    }
    if (passwords.new.length < 8) {
      setMessage({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await axiosInstance.post('change-password/', {
        current_password: passwords.current,
        new_password: passwords.new
      });
      setMessage({ type: 'success', text: 'Password changed successfully!' });
      setPasswords({ current: '', new: '', confirm: '' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to change password.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    setMessage(null);
    try {
      // Preferences are already saved automatically in the store (Zustand persist)
      // But we show a success message for user feedback
      setMessage({ type: 'success', text: 'Preferences saved successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save preferences.' });
    } finally {
      setSaving(false);
    }
  };

  const TABS = [
    { id: 'Profile', icon: User },
    { id: 'Preferences', icon: Paintbrush },
    { id: 'Notifications', icon: Bell },
    { id: 'Security', icon: Shield },
    ...(isAdminOrManager ? [{ id: 'Audit Logs', icon: History }] : []),
  ];

  const fetchAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await axiosInstance.get('audit-logs/');
      setAuditLogs(res.data);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'Audit Logs' && isAdminOrManager) {
      fetchAuditLogs();
    }
  }, [activeTab, isAdminOrManager]);

  const roleColors = {
    'ADMIN': 'from-purple-500 to-indigo-600',
    'MANAGER': 'from-blue-500 to-cyan-600',
    'SALES_REP': 'from-emerald-500 to-teal-600'
  };

  const roleLabels = {
    'ADMIN': 'Administrator',
    'MANAGER': 'Manager',
    'SALES_REP': 'Sales Representative'
  };

  const actionColor = (action) => {
    const colors = {
      'CREATE': 'bg-emerald-100 text-emerald-700',
      'UPDATE': 'bg-blue-100 text-blue-700',
      'DELETE': 'bg-rose-100 text-rose-700',
      'CONVERT': 'bg-purple-100 text-purple-700',
      'LOGIN': 'bg-slate-100 text-slate-700',
      'LOGOUT': 'bg-slate-100 text-slate-700',
      'PERMISSION_DENIED': 'bg-amber-100 text-amber-700',
    };
    return colors[action] || 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white shadow-lg">
              <SettingsIcon size={24} />
            </div>
            Settings
          </h1>
          <p className="text-slate-500 mt-1">Manage your account, preferences, and security settings.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 flex-1 min-h-0">
        
        {/* Settings Sidebar */}
        <div className="w-full md:w-64 glass-panel p-2 flex flex-col gap-1 shrink-0 h-fit">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === tab.id 
                  ? 'bg-primary-50 text-primary-600 shadow-sm border border-primary-100' 
                  : 'text-slate-600 hover:bg-white/50 hover:text-primary-500 border border-transparent'
              }`}
            >
              <tab.icon size={18} />
              {tab.id}
            </button>
          ))}
        </div>

        {/* Settings Content Area */}
        <div className="flex-1 glass-panel p-6 overflow-y-auto custom-scrollbar">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6 max-w-3xl"
          >
            
            {/* Message Banner */}
            {message && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} 
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl flex items-center gap-3 border shadow-sm ${
                  message.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {message.type === 'success' ? <CheckCircle2 size={20}/> : <AlertCircle size={20}/>}
                <p className="text-sm font-semibold">{message.text}</p>
              </motion.div>
            )}

            <h2 className="text-2xl font-bold text-slate-800 border-b border-slate-200 pb-3 flex items-center gap-2">
              {TABS.find(t => t.id === activeTab)?.icon && 
                <div className="p-2 bg-gradient-to-br from-primary-100 to-accent-100 rounded-lg">
                  {(() => {
                    const Icon = TABS.find(t => t.id === activeTab)?.icon;
                    return Icon ? <Icon size={20} className="text-primary-600" /> : null;
                  })()}
                </div>
              }
              {activeTab}
            </h2>
            
            {/* ════════════════════════════════════════════════════════════════
                PROFILE SECTION
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'Profile' && (
              <div className="space-y-8 pb-6">
                
                {/* Profile Header with Avatar */}
                <div className="glass-card p-6">
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative group">
                      {/* Hidden file input */}
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleAvatarUpload}
                        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                        className="hidden"
                      />
                      
                      {/* Avatar Display */}
                      {profile.avatar_url && !avatarError ? (
                        <img
                          src={profile.avatar_url}
                          alt="Profile"
                          className="w-28 h-28 rounded-2xl object-cover shadow-xl"
                          onError={() => {
                            console.error('Failed to load avatar:', profile.avatar_url);
                            setAvatarError(true);
                          }}
                        />
                      ) : (
                        <div className={`w-28 h-28 rounded-2xl bg-gradient-to-br ${roleColors[profile.role] || 'from-slate-400 to-slate-600'} text-white flex items-center justify-center text-4xl font-bold shadow-xl`}>
                          {profile.first_name?.charAt(0) || 'U'}{profile.last_name?.charAt(0) || ''}
                        </div>
                      )}
                      
                      {/* Upload overlay */}
                      <button
                        type="button"
                        onClick={() => fileInputRef?.current?.click()}
                        disabled={uploadingAvatar}
                        className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center text-white text-sm font-semibold gap-1 disabled:opacity-50"
                      >
                        {uploadingAvatar ? (
                          <>
                            <Loader2 size={20} className="animate-spin" />
                            <span className="text-xs">Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Camera size={20} />
                            <span>{profile.avatar_url ? 'Change' : 'Upload'}</span>
                          </>
                        )}
                      </button>
                    </div>
                    
                    <div className="flex-1 text-center sm:text-left">
                      <h3 className="text-2xl font-bold text-slate-800">
                        {profile.first_name} {profile.last_name}
                      </h3>
                      <p className="text-slate-500 text-sm mt-1 flex items-center gap-2 justify-center sm:justify-start">
                        <Mail size={14} />
                        {profile.email}
                      </p>
                      <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200">
                        <UserCircle size={14} className="text-indigo-600" />
                        <span className="text-xs font-bold text-indigo-700">
                          {roleLabels[profile.role] || profile.role}
                        </span>
                      </div>
                      
                      {/* Photo Actions */}
                      <div className="mt-4 flex gap-2 justify-center sm:justify-start">
                        <button
                          onClick={() => fileInputRef?.current?.click()}
                          disabled={uploadingAvatar}
                          className="glass-button-primary text-sm flex items-center gap-2 disabled:opacity-50"
                        >
                          <Upload size={14} />
                          {profile.avatar_url ? 'Change Photo' : 'Upload Photo'}
                        </button>
                        {profile.avatar_url && (
                          <button
                            onClick={handleRemoveAvatar}
                            disabled={uploadingAvatar}
                            className="glass-button text-rose-600 text-sm flex items-center gap-2 disabled:opacity-50"
                          >
                            <X size={14} />
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        JPG, PNG, GIF or WebP. Max size 5MB.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Profile Form */}
                <div className="glass-card p-6 space-y-5">
                  <h4 className="font-bold text-slate-800 text-lg">Personal Information</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1">
                        <User size={12} />
                        First Name
                      </label>
                      <input 
                        type="text" 
                        className="w-full glass-input" 
                        value={profile.first_name}
                        onChange={e => setProfile({...profile, first_name: e.target.value})}
                        placeholder="Enter first name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1">
                        <User size={12} />
                        Last Name
                      </label>
                      <input 
                        type="text" 
                        className="w-full glass-input" 
                        value={profile.last_name}
                        onChange={e => setProfile({...profile, last_name: e.target.value})}
                        placeholder="Enter last name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1">
                        <Mail size={12} />
                        Email Address
                      </label>
                      <input 
                        type="email" 
                        className="w-full glass-input" 
                        value={profile.email}
                        onChange={e => setProfile({...profile, email: e.target.value})}
                        placeholder="email@example.com"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1">
                        <Phone size={12} />
                        Phone Number
                      </label>
                      <input 
                        type="tel" 
                        className="w-full glass-input" 
                        value={profile.phone_number || ''}
                        onChange={e => setProfile({...profile, phone_number: e.target.value})}
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1">
                        <UserCircle size={12} />
                        Username
                      </label>
                      <input 
                        type="text" 
                        className="w-full glass-input bg-slate-50 cursor-not-allowed" 
                        value={profile.username}
                        disabled
                        title="Username cannot be changed"
                      />
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <AlertCircle size={10} />
                        Username is permanent and cannot be modified
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                    <button 
                      onClick={() => window.location.reload()}
                      className="glass-button text-slate-600"
                    >
                      Cancel
                    </button>
                    <button 
                      disabled={saving}
                      onClick={handleSaveProfile}
                      className="glass-button-primary flex items-center gap-2"
                    >
                      {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                PREFERENCES SECTION
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'Preferences' && (
              <div className="space-y-6 pb-6">
                
                {/* Theme Preference */}
                <div className="glass-card p-6 space-y-4">
                  <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                    <Paintbrush size={18} className="text-primary-600" />
                    Appearance
                  </h3>
                  <p className="text-sm text-slate-600">Customize how SalesPulse looks and feels</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { id: 'light', icon: Sun, label: 'Light Mode', color: 'amber', available: true },
                      { id: 'dark', icon: Moon, label: 'Dark Mode', color: 'slate', available: true },
                      { id: 'system', icon: Monitor, label: 'System', color: 'blue', available: true }
                    ].map(themeOption => (
                      <button 
                        key={themeOption.id}
                        onClick={() => themeOption.available && setTheme(themeOption.id)}
                        disabled={!themeOption.available}
                        className={`p-5 rounded-xl border-2 transition-all ${
                          theme === themeOption.id
                            ? 'border-primary-500 bg-primary-50 shadow-md'
                            : themeOption.available
                            ? 'border-slate-200 bg-white hover:border-primary-300 hover:shadow-sm'
                            : 'border-slate-100 bg-slate-50 opacity-40 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-3">
                          <themeOption.icon 
                            className={`${
                              theme === themeOption.id 
                                ? 'text-primary-600' 
                                : themeOption.available 
                                ? 'text-slate-400' 
                                : 'text-slate-300'
                            }`} 
                            size={28}
                          />
                          <span className="font-bold text-slate-700">{themeOption.label}</span>
                          {!themeOption.available && (
                            <span className="text-xs text-slate-400 font-medium">Coming Soon</span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Localization */}
                <div className="glass-card p-6 space-y-4">
                  <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                    <Monitor size={18} className="text-primary-600" />
                    Localization
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Language</label>
                      <select 
                        className="w-full glass-input"
                        value={language}
                        onChange={e => updatePreferences({ language: e.target.value })}
                      >
                        <option value="en-US">English (US)</option>
                        <option value="en-GB">English (UK)</option>
                        <option value="es">Spanish</option>
                        <option value="fr">French</option>
                        <option value="de">German</option>
                      </select>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Timezone</label>
                      <select 
                        className="w-full glass-input"
                        value={timezone}
                        onChange={e => updatePreferences({ timezone: e.target.value })}
                      >
                        <option value="America/Los_Angeles">Pacific Time (PT)</option>
                        <option value="America/Denver">Mountain Time (MT)</option>
                        <option value="America/Chicago">Central Time (CT)</option>
                        <option value="America/New_York">Eastern Time (ET)</option>
                        <option value="Europe/London">London (GMT)</option>
                        <option value="Europe/Paris">Central European Time (CET)</option>
                        <option value="Asia/Tokyo">Tokyo (JST)</option>
                      </select>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Date Format</label>
                      <select 
                        className="w-full glass-input"
                        value={dateFormat}
                        onChange={e => updatePreferences({ dateFormat: e.target.value })}
                      >
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Currency</label>
                      <select 
                        className="w-full glass-input"
                        value={currency}
                        onChange={e => updatePreferences({ currency: e.target.value })}
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="JPY">JPY (¥)</option>
                        <option value="INR">INR (₹)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button 
                    disabled={saving}
                    onClick={handleSavePreferences}
                    className="glass-button-primary flex items-center gap-2"
                  >
                    {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    {saving ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </div>
            )}


            {/* ════════════════════════════════════════════════════════════════
                NOTIFICATIONS SECTION
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'Notifications' && (
              <div className="space-y-6 pb-6">
                
                {/* Email Notifications */}
                <div className="glass-card p-6 space-y-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Mail size={18} className="text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">Email Notifications</h3>
                      <p className="text-sm text-slate-500">Manage what emails you receive</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {[
                      { key: 'email_tasks', label: 'Task Assignments & Updates', desc: 'Get notified when tasks are assigned to you or updated' },
                      { key: 'email_leads', label: 'New Leads', desc: 'Receive alerts when new leads are created or assigned' },
                      { key: 'email_opportunities', label: 'Opportunity Updates', desc: 'Updates on opportunities you\'re involved with' },
                      { key: 'email_daily_summary', label: 'Daily Summary', desc: 'Daily digest of your SalesPulse activity and pending items' }
                    ].map(item => (
                      <label key={item.key} className="flex items-start gap-4 p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={notifications[item.key]}
                          onChange={e => setNotifications({...notifications, [item.key]: e.target.checked})}
                          className="mt-1 w-5 h-5 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                        />
                        <div className="flex-1">
                          <div className="font-semibold text-slate-800">{item.label}</div>
                          <div className="text-sm text-slate-500">{item.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Real-time Notifications */}
                <div className="glass-card p-6 space-y-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-emerald-100 rounded-lg">
                      <Bell size={18} className="text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">Real-time Alerts</h3>
                      <p className="text-sm text-slate-500">In-app notification preferences</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {[
                      { key: 'push_enabled', label: 'Browser Push Notifications', desc: 'Real-time desktop notifications for important updates' },
                      { key: 'sms_enabled', label: 'SMS Alerts', desc: 'Text messages for critical updates and urgent tasks' }
                    ].map(item => (
                      <label key={item.key} className="flex items-start gap-4 p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={notifications[item.key]}
                          onChange={e => setNotifications({...notifications, [item.key]: e.target.checked})}
                          className="mt-1 w-5 h-5 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                        />
                        <div className="flex-1">
                          <div className="font-semibold text-slate-800">{item.label}</div>
                          <div className="text-sm text-slate-500">{item.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Notification Frequency */}
                <div className="glass-card p-6 space-y-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Clock size={18} className="text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">Notification Frequency</h3>
                      <p className="text-sm text-slate-500">Control how often you receive notifications</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Email Digest Frequency</label>
                      <select 
                        value={notifications.digest_frequency || 'daily'}
                        onChange={e => setNotifications({...notifications, digest_frequency: e.target.value})}
                        className="w-full glass-input"
                      >
                        <option value="realtime">Real-time (as they happen)</option>
                        <option value="hourly">Hourly digest</option>
                        <option value="daily">Daily digest</option>
                        <option value="weekly">Weekly digest</option>
                      </select>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Quiet Hours</label>
                      <div className="flex gap-3">
                        <select 
                          value={notifications.quiet_start || '22:00'}
                          onChange={e => setNotifications({...notifications, quiet_start: e.target.value})}
                          className="flex-1 glass-input"
                        >
                          <option value="20:00">8:00 PM</option>
                          <option value="21:00">9:00 PM</option>
                          <option value="22:00">10:00 PM</option>
                          <option value="23:00">11:00 PM</option>
                        </select>
                        <span className="self-center text-slate-500 font-medium">to</span>
                        <select 
                          value={notifications.quiet_end || '08:00'}
                          onChange={e => setNotifications({...notifications, quiet_end: e.target.value})}
                          className="flex-1 glass-input"
                        >
                          <option value="06:00">6:00 AM</option>
                          <option value="07:00">7:00 AM</option>
                          <option value="08:00">8:00 AM</option>
                          <option value="09:00">9:00 AM</option>
                        </select>
                      </div>
                      <p className="text-xs text-slate-400">No notifications will be sent during these hours</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button 
                    disabled={saving}
                    onClick={handleSaveNotifications}
                    className="glass-button-primary flex items-center gap-2"
                  >
                    {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    {saving ? 'Saving...' : 'Save Notification Settings'}
                  </button>
                </div>
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════════
                SECURITY SECTION
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'Security' && (
              <div className="space-y-6 pb-6">
                
                {/* Change Password */}
                <div className="glass-card p-6 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-rose-100 rounded-lg">
                      <Lock size={18} className="text-rose-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">Change Password</h3>
                      <p className="text-sm text-slate-500">Update your account password</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Current Password</label>
                      <div className="relative">
                        <input 
                          type={showPasswords.current ? "text" : "password"}
                          className="w-full glass-input pr-10" 
                          value={passwords.current}
                          onChange={e => setPasswords({...passwords, current: e.target.value})}
                          placeholder="Enter current password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({...showPasswords, current: !showPasswords.current})}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">New Password</label>
                      <div className="relative">
                        <input 
                          type={showPasswords.new ? "text" : "password"}
                          className="w-full glass-input pr-10" 
                          value={passwords.new}
                          onChange={e => setPasswords({...passwords, new: e.target.value})}
                          placeholder="Enter new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <AlertCircle size={10} />
                        Password must be at least 8 characters long
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Confirm New Password</label>
                      <div className="relative">
                        <input 
                          type={showPasswords.confirm ? "text" : "password"}
                          className="w-full glass-input pr-10" 
                          value={passwords.confirm}
                          onChange={e => setPasswords({...passwords, confirm: e.target.value})}
                          placeholder="Confirm new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button 
                      disabled={saving || !passwords.current || !passwords.new || !passwords.confirm}
                      onClick={handleChangePassword}
                      className="glass-button-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {saving ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />}
                      {saving ? 'Changing...' : 'Change Password'}
                    </button>
                  </div>
                </div>

                {/* Security Info */}
                <div className="glass-card p-6 space-y-4 bg-gradient-to-br from-slate-50 to-blue-50 border-blue-200">
                  <div className="flex items-start gap-3">
                    <Shield size={20} className="text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-800">Security Tips</h4>
                      <ul className="text-sm text-slate-600 mt-2 space-y-1.5">
                        <li className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                          Use a strong password with mixed characters
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                          Never share your password with anyone
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                          Change your password regularly
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                          Log out when using shared computers
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════════
                AUDIT LOGS SECTION (Admin only)
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'Audit Logs' && isAdminOrManager && (
              <div className="space-y-6 pb-6">
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-100 rounded-lg">
                        <History size={18} className="text-indigo-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-lg">Activity Audit Trail</h3>
                        <p className="text-sm text-slate-500">Track all important actions across SalesPulse</p>
                      </div>
                    </div>
                    <button
                      onClick={fetchAuditLogs}
                      disabled={loadingLogs}
                      className="glass-button text-sm flex items-center gap-2"
                    >
                      {loadingLogs ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
                      Refresh
                    </button>
                  </div>

                  {loadingLogs ? (
                    <div className="py-12 text-center">
                      <Loader2 size={32} className="mx-auto mb-2 text-primary-500 animate-spin" />
                      <p className="text-sm text-slate-500">Loading audit logs...</p>
                    </div>
                  ) : auditLogs.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                      <History size={40} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm font-medium text-slate-600">No activity logged yet</p>
                      <p className="text-xs">Actions will appear here as users interact with SalesPulse</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-left">
                            <th className="py-2 px-3 text-xs font-bold text-slate-500 uppercase tracking-wide">User</th>
                            <th className="py-2 px-3 text-xs font-bold text-slate-500 uppercase tracking-wide">Action</th>
                            <th className="py-2 px-3 text-xs font-bold text-slate-500 uppercase tracking-wide">Entity</th>
                            <th className="py-2 px-3 text-xs font-bold text-slate-500 uppercase tracking-wide">Details</th>
                            <th className="py-2 px-3 text-xs font-bold text-slate-500 uppercase tracking-wide">When</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.map((log) => (
                            <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-medium text-slate-700">{log.user_name || 'System'}</td>
                              <td className="py-2.5 px-3">
                                <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${actionColor(log.action)}`}>
                                  {log.action_display || log.action}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">{log.model_name}</td>
                              <td className="py-2.5 px-3 text-slate-500 max-w-xs truncate" title={log.details}>{log.details || log.object_repr}</td>
                              <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap text-xs">
                                {new Date(log.timestamp).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

          </motion.div>
        </div>
      </div>
    </div>
  );
}
