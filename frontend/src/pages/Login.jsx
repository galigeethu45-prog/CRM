import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

// Cursor-tracking robot component
function CursorTrackingRobot() {
  const robotRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    if (robotRef.current && leftEyeRef.current && rightEyeRef.current) {
      const robot = robotRef.current.getBoundingClientRect();
      const robotCenterX = robot.left + robot.width / 2;
      const robotCenterY = robot.top + robot.height / 2;

      const angle = Math.atan2(mousePos.y - robotCenterY, mousePos.x - robotCenterX);
      const distance = 8; // Pupil movement radius

      // Left eye pupil
      const leftPupilX = Math.cos(angle) * distance;
      const leftPupilY = Math.sin(angle) * distance;
      leftEyeRef.current.style.transform = `translate(${leftPupilX}px, ${leftPupilY}px)`;

      // Right eye pupil
      const rightPupilX = Math.cos(angle) * distance;
      const rightPupilY = Math.sin(angle) * distance;
      rightEyeRef.current.style.transform = `translate(${rightPupilX}px, ${rightPupilY}px)`;
    }
  }, [mousePos]);

  return (
    <motion.div
      ref={robotRef}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.3, type: 'spring', stiffness: 150 }}
      className="flex flex-col items-center gap-3"
    >
      {/* Robot body */}
      <div className="relative w-24 h-32 bg-gradient-to-b from-slate-300 to-slate-400 rounded-2xl shadow-lg border-4 border-slate-400">
        {/* Head */}
        <div className="absolute top-1 left-1/2 -translate-x-1/2 w-20 h-12 bg-gradient-to-b from-slate-200 to-slate-300 rounded-xl border-2 border-slate-400 shadow-md">
          {/* Eyes container */}
          <div className="flex items-center justify-center gap-4 h-full px-2">
            {/* Left eye */}
            <div className="w-4 h-4 bg-white rounded-full border-2 border-slate-400 relative flex items-center justify-center overflow-hidden">
              <div
                ref={leftEyeRef}
                className="w-2 h-2 bg-slate-900 rounded-full transition-transform duration-75"
              />
            </div>
            {/* Right eye */}
            <div className="w-4 h-4 bg-white rounded-full border-2 border-slate-400 relative flex items-center justify-center overflow-hidden">
              <div
                ref={rightEyeRef}
                className="w-2 h-2 bg-slate-900 rounded-full transition-transform duration-75"
              />
            </div>
          </div>
        </div>

        {/* Mouth */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-8 h-1 bg-slate-400 rounded-full"></div>

        {/* Arms */}
        <div className="absolute top-8 left-0 w-1 h-6 bg-slate-400 rounded-full -translate-x-2"></div>
        <div className="absolute top-8 right-0 w-1 h-6 bg-slate-400 rounded-full translate-x-2"></div>
      </div>

      <p className="text-xs text-slate-500 font-medium text-center">👋 I'm watching your cursor!</p>
    </motion.div>
  );
}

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

      {/* Cursor-tracking robot - top left */}
      <div className="absolute top-8 left-8 z-10">
        <CursorTrackingRobot />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md p-8 glass-panel z-20"
      >
        <div className="text-center mb-8">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-16 h-16 bg-gradient-to-br from-primary-500 to-accent rounded-2xl mx-auto mb-4 shadow-glass-lg flex items-center justify-center overflow-hidden"
          >
            {/* SalesPulse Logo - Pulse Icon */}
            <svg
              className="w-10 h-10 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Pulse waves */}
              <circle cx="12" cy="12" r="1" fill="currentColor" />
              <path d="M12 8v8M8 12h8" />
              <circle cx="12" cy="12" r="8" fill="none" />
              <circle cx="12" cy="12" r="12" fill="none" opacity="0.5" />
            </svg>
          </motion.div>
          <h2 className="text-3xl font-bold text-slate-800">Welcome Back</h2>
          <p className="text-slate-500 mt-2">Sign in to your SalesPulse workspace</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Username or Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail size={18} />
              </div>
              <input 
                type="text" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input w-full pl-10" 
                placeholder="admin"
                required
                disabled={isLoading}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <a href="/forgot-password" className="text-sm text-primary-600 hover:text-primary-500 font-medium">Forgot password?</a>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock size={18} />
              </div>
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input w-full pl-10 pr-10" 
                placeholder="••••••••"
                required
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                tabIndex={-1}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center gap-3">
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
          </div>

          <motion.button 
            whileHover={{ scale: isLoading ? 1 : 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isLoading}
            className="w-full glass-button-primary flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </motion.button>
        </form>
        
        <div className="mt-8 text-center text-sm text-slate-500 font-medium">
          Don't have an account?{' '}
          <Link to="/register" className="text-primary-600 hover:text-primary-500 font-semibold">
            Create one
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
