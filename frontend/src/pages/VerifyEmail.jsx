import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2, ArrowRight } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1/';

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await axios.post(`${API_BASE_URL}verify-email/`, { token });
        setStatus('success');
        setMessage(res.data.message || 'Email verified successfully.');
      } catch (error) {
        setStatus('error');
        setMessage(error.response?.data?.error || 'Verification failed. The link may be invalid or expired.');
      }
    };
    if (token) {
      verify();
    } else {
      setStatus('error');
      setMessage('No verification token provided.');
    }
  }, [token]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-8 glass-panel text-center"
      >
        {status === 'verifying' && (
          <>
            <div className="w-16 h-16 bg-primary-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <Loader2 className="text-primary-600 animate-spin" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Verifying your email...</h2>
            <p className="text-slate-500 mt-2">Please wait a moment.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-emerald-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <CheckCircle2 className="text-emerald-600" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Email Verified!</h2>
            <p className="text-slate-500 mt-2">{message}</p>
            <button
              onClick={() => navigate('/login')}
              className="mt-6 w-full glass-button-primary flex items-center justify-center gap-2"
            >
              Continue to Login
              <ArrowRight size={18} />
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-rose-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <XCircle className="text-rose-600" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Verification Failed</h2>
            <p className="text-slate-500 mt-2">{message}</p>
            <button
              onClick={() => navigate('/login')}
              className="mt-6 w-full glass-button-primary flex items-center justify-center gap-2"
            >
              Back to Login
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
