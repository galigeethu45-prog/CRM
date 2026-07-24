import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  // Load remembered email on mount
  useEffect(() => {
    const remembered = localStorage.getItem('rememberedEmail');
    if (remembered) {
      setEmail(remembered);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Handle remember me
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }

      const result = await login(email, password);
      if (result.success) {
        navigate('/app/dashboard');
      } else {
        alert("Login failed: " + result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      
      {/* Decorative background shapes */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-accent-light rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-cyan-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

      {/* Login Form with animations */}
      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, type: 'spring', stiffness: 100 }}
        className="w-full max-w-md p-8 glass-panel z-20 relative overflow-hidden"
      >
        {/* Tech/AI Background Illustration */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-primary-100 to-transparent rounded-t-3xl flex items-center justify-center overflow-hidden"
        >
          {/* Tech/AI themed SVG background */}
          <svg
            viewBox="0 0 400 150"
            className="w-full h-full opacity-60"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="gridGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            {/* Animated data nodes */}
            <circle cx="80" cy="40" r="6" fill="#6366f1" opacity="0.8" />
            <circle cx="320" cy="60" r="5" fill="#06b6d4" opacity="0.7" />
            <circle cx="200" cy="100" r="4" fill="#a855f7" opacity="0.6" />
            <circle cx="150" cy="50" r="5" fill="#ec4899" opacity="0.7" />
            <circle cx="300" cy="110" r="4" fill="#3b82f6" opacity="0.6" />

            {/* Connection lines - CRM data flow */}
            <line x1="80" y1="40" x2="200" y2="100" stroke="#6366f1" strokeWidth="1.5" opacity="0.4" strokeDasharray="5 5" />
            <line x1="320" y1="60" x2="200" y2="100" stroke="#06b6d4" strokeWidth="1.5" opacity="0.4" strokeDasharray="5 5" />
            <line x1="150" y1="50" x2="200" y2="100" stroke="#a855f7" strokeWidth="1.5" opacity="0.4" strokeDasharray="5 5" />
            <line x1="300" y1="110" x2="200" y2="100" stroke="#3b82f6" strokeWidth="1.5" opacity="0.4" strokeDasharray="5 5" />

            {/* Central hub - represents data/CRM center */}
            <circle cx="200" cy="100" r="8" fill="url(#gridGradient)" opacity="0.8" />
            <circle cx="200" cy="100" r="12" fill="none" stroke="#6366f1" strokeWidth="1" opacity="0.3" />

            {/* AI/Tech elements */}
            <path d="M 50 30 L 60 40 L 50 50 L 40 40 Z" fill="#6366f1" opacity="0.5" />
            <path d="M 350 70 L 360 80 L 350 90 L 340 80 Z" fill="#06b6d4" opacity="0.5" />
          </svg>
        </motion.div>

        {/* Form Content - with top padding for illustration */}
        <div className="relative pt-24">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-center mb-8"
          >
            <h2 className="text-3xl font-bold text-slate-800">Welcome Back</h2>
            <p className="text-slate-500 mt-2">Sign in to your SalesPulse workspace</p>
          </motion.div>

          <motion.form onSubmit={handleLogin} className="space-y-6">
            {/* Email Field Animation */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            >
              <label className="block text-sm font-medium text-slate-700 mb-2">Username or Email</label>
              <motion.div className="relative" whileHover={{ scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}>
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail size={18} />
                </div>
                <input 
                  type="text" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="glass-input w-full pl-10 transition-all focus:ring-2 focus:ring-primary-400" 
                  placeholder="admin"
                  required
                  disabled={isLoading}
                />
              </motion.div>
            </motion.div>

            {/* Password Field Animation */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <a href="/forgot-password" className="text-sm text-primary-600 hover:text-primary-500 font-medium">Forgot password?</a>
              </div>
              <motion.div className="relative" whileHover={{ scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}>
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="glass-input w-full pl-10 pr-10 transition-all focus:ring-2 focus:ring-primary-400" 
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                />
                <motion.button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  tabIndex={-1}
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </motion.button>
              </motion.div>
            </motion.div>

            {/* Remember Me Animation */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6, duration: 0.5 }}
              className="flex items-center gap-3"
            >
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isLoading}
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer accent-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <label htmlFor="rememberMe" className="text-sm text-slate-700 font-medium cursor-pointer">
                Remember me for 30 days
              </label>
            </motion.div>

            {/* Sign In Button Animation */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.5 }}
            >
              <motion.button 
                whileHover={{ scale: isLoading ? 1 : 1.05, y: isLoading ? 0 : -2 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isLoading}
                className="w-full glass-button-primary flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-shadow"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <motion.div
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      <ArrowRight size={18} />
                    </motion.div>
                  </>
                )}
              </motion.button>
            </motion.div>
          </motion.form>
          
          {/* Sign Up Link Animation */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.5 }}
            className="mt-8 text-center text-sm text-slate-500 font-medium"
          >
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 hover:text-primary-500 font-semibold transition-colors">
              Create one
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
