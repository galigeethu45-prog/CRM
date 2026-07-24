import { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, Mail, User, Phone, Building2, ArrowRight, Loader2, 
  CheckCircle2, AlertCircle, Eye, EyeOff, Check, X as XIcon 
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

// Password rule definitions
const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'One uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number (0-9)', test: (p) => /[0-9]/.test(p) },
  { id: 'special', label: 'One special character (!@#$...)', test: (p) => /[!@#$%^&*(),.?":{}|<>_\-\[\]\\/~`+=;']/.test(p) },
];

export default function Register() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showPassword2, setShowPassword2] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    phone_number: '',
    company_name: '',
    password: '',
    password2: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Evaluate password rules live
  const ruleResults = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(form.password) })),
    [form.password]
  );
  const passwordStrong = ruleResults.every((r) => r.passed);
  const passwordsMatch = form.password.length > 0 && form.password === form.password2;

  // Strength score (0-5) for the meter
  const strengthScore = ruleResults.filter((r) => r.passed).length;
  const strengthMeta = [
    { label: '', color: 'bg-slate-200' },
    { label: 'Very weak', color: 'bg-rose-500' },
    { label: 'Weak', color: 'bg-orange-500' },
    { label: 'Fair', color: 'bg-amber-500' },
    { label: 'Good', color: 'bg-lime-500' },
    { label: 'Strong', color: 'bg-emerald-500' },
  ][strengthScore];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!passwordStrong) {
      setError('Please choose a stronger password that meets all the requirements below.');
      return;
    }
    if (!passwordsMatch) {
      setError("Passwords don't match");
      return;
    }

    const result = await register(form);
    if (result.success) {
      setSuccess(true);
    } else {
      setError(result.error);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md p-8 glass-panel text-center"
        >
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <CheckCircle2 className="text-emerald-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Registration Successful!</h2>
          <p className="text-slate-500 mt-2">
            We've sent a verification link to <span className="font-semibold text-slate-700">{form.email}</span>.
            Please check your inbox to verify your account.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="mt-6 w-full glass-button-primary flex items-center justify-center gap-2"
          >
            Go to Login
            <ArrowRight size={18} />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-4">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute bottom-[-20%] right-[10%] w-96 h-96 bg-cyan-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg p-8 glass-panel z-10 my-8"
      >
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-accent rounded-2xl mx-auto mb-3 shadow-glass-lg flex items-center justify-center overflow-hidden">
            {/* SalesPulse Logo - Pulse Icon */}
            <svg
              className="w-8 h-8 text-white"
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
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Create Your Account</h2>
          <p className="text-slate-500 mt-1 text-sm">Get started with SalesPulse</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2 text-sm">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span className="whitespace-pre-line">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">First Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User size={16} />
                </div>
                <input name="first_name" value={form.first_name} onChange={handleChange}
                  className="glass-input w-full pl-9 text-sm" placeholder="John" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Last Name</label>
              <input name="last_name" value={form.last_name} onChange={handleChange}
                className="glass-input w-full text-sm" placeholder="Doe" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <User size={16} />
              </div>
              <input name="username" value={form.username} onChange={handleChange}
                className="glass-input w-full pl-9 text-sm" placeholder="johndoe" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address 
              <span className="text-rose-500">*</span>
              <span className="text-[10px] font-normal text-slate-500 block mt-0.5">
                Must be @arraafiinfotech.com
              </span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail size={16} />
              </div>
              <input 
                type="email" 
                name="email" 
                value={form.email} 
                onChange={handleChange}
                className="glass-input w-full pl-9 text-sm" 
                placeholder="john@arraafiinfotech.com" 
                required 
              />
              {form.email && !form.email.endsWith('@arraafiinfotech.com') && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-rose-500">
                  <XIcon size={16} />
                </div>
              )}
              {form.email && form.email.endsWith('@arraafiinfotech.com') && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-emerald-500">
                  <Check size={16} />
                </div>
              )}
            </div>
            {form.email && !form.email.endsWith('@arraafiinfotech.com') && (
              <p className="text-xs text-rose-500 mt-1">⚠ Only @arraafiinfotech.com emails are allowed</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone (optional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Phone size={16} />
                </div>
                <input name="phone_number" value={form.phone_number} onChange={handleChange}
                  className="glass-input w-full pl-9 text-sm" placeholder="+1 555 123 4567" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Company (optional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Building2 size={16} />
                </div>
                <input name="company_name" value={form.company_name} onChange={handleChange}
                  className="glass-input w-full pl-9 text-sm" placeholder="Acme Inc" />
              </div>
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock size={16} />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                className="glass-input w-full pl-9 pr-10 text-sm"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* Strength meter */}
            {form.password && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        i <= strengthScore ? strengthMeta.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                {strengthMeta.label && (
                  <p className="text-xs font-medium text-slate-500 mt-1">
                    Strength: <span className="font-semibold">{strengthMeta.label}</span>
                  </p>
                )}
              </div>
            )}

            {/* Requirements checklist */}
            {form.password && (
              <ul className="mt-2 space-y-1">
                {ruleResults.map((rule) => (
                  <li key={rule.id} className="flex items-center gap-2 text-xs">
                    {rule.passed ? (
                      <Check size={14} className="text-emerald-500 shrink-0" />
                    ) : (
                      <XIcon size={14} className="text-slate-300 shrink-0" />
                    )}
                    <span className={rule.passed ? 'text-emerald-600' : 'text-slate-500'}>
                      {rule.label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock size={16} />
              </div>
              <input
                type={showPassword2 ? 'text' : 'password'}
                name="password2"
                value={form.password2}
                onChange={handleChange}
                className="glass-input w-full pl-9 pr-10 text-sm"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword2((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                tabIndex={-1}
              >
                {showPassword2 ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {form.password2 && (
              <p className={`text-xs mt-1 flex items-center gap-1 ${passwordsMatch ? 'text-emerald-600' : 'text-rose-500'}`}>
                {passwordsMatch ? <Check size={12} /> : <XIcon size={12} />}
                {passwordsMatch ? 'Passwords match' : "Passwords don't match"}
              </p>
            )}
          </div>

          <motion.button
            whileHover={{ scale: passwordStrong && passwordsMatch ? 1.02 : 1 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isLoading || !passwordStrong || !passwordsMatch}
            className="w-full glass-button-primary flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : null}
            {isLoading ? 'Creating Account...' : 'Create Account'}
            {!isLoading && <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />}
          </motion.button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-600 hover:text-primary-500 font-semibold">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
