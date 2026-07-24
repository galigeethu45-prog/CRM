import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function SalesPulseMascot() {
  const containerRef = useRef(null);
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
    if (containerRef.current && leftEyeRef.current && rightEyeRef.current) {
      const container = containerRef.current.getBoundingClientRect();
      const centerX = container.left + container.width / 2;
      const centerY = container.top + container.height / 2;

      const angle = Math.atan2(mousePos.y - centerY, mousePos.x - centerX);
      const distance = 6;
      
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;

      leftEyeRef.current.style.transform = `translate(${x}px, ${y}px)`;
      rightEyeRef.current.style.transform = `translate(${x}px, ${y}px)`;
    }
  }, [mousePos]);

  return (
    <div className="flex flex-col items-center gap-3 mb-6">
      {/* Speech Bubble */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="relative"
      >
        <div className="bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-full px-5 py-2 shadow-lg">
          <span className="text-sm font-bold">Welcome to SalesPulse! 👋</span>
        </div>
      </motion.div>

      {/* Compact 3D Robot Mascot */}
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 60, damping: 15 }}
        className="relative"
      >
        <svg
          viewBox="0 0 160 180"
          className="w-32 h-36 drop-shadow-2xl"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Body gradient - white to light gray */}
            <linearGradient id="bodyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5f7fa" />
              <stop offset="50%" stopColor="#e8ecf1" />
              <stop offset="100%" stopColor="#dce4ed" />
            </linearGradient>

            {/* Accent gradient - teal/cyan */}
            <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>

            {/* Eye glow filter */}
            <filter id="eyeGlow">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Soft shadow */}
            <filter id="softShadow">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.12" />
            </filter>
          </defs>

          {/* Main Body - Rounded compact shape */}
          <g>
            {/* Body shadow */}
            <ellipse cx="80" cy="110" rx="45" ry="12" fill="#000" opacity="0.08" />
            
            {/* Lower body/torso - rounded */}
            <ellipse cx="80" cy="105" rx="42" ry="55" fill="url(#bodyGradient)" stroke="#c5d3e0" strokeWidth="1.5" filter="url(#softShadow)" />
            
            {/* Upper head section - rounder */}
            <circle cx="80" cy="50" r="38" fill="url(#bodyGradient)" stroke="#c5d3e0" strokeWidth="1.5" filter="url(#softShadow)" />
            
            {/* Head highlight */}
            <ellipse cx="65" cy="35" rx="18" ry="22" fill="white" opacity="0.35" />
          </g>

          {/* Antenna/Horn - Left */}
          <g>
            <rect x="55" y="8" width="6" height="20" rx="3" fill="#b0bfcd" />
            <circle cx="58" cy="6" r="5" fill="url(#accentGradient)" />
          </g>

          {/* Antenna/Horn - Right */}
          <g>
            <rect x="99" y="8" width="6" height="20" rx="3" fill="#b0bfcd" />
            <circle cx="102" cy="6" r="5" fill="url(#accentGradient)" />
          </g>

          {/* Face Screen - Blue gradient background */}
          <g>
            {/* Screen bezel */}
            <ellipse cx="80" cy="50" rx="32" ry="36" fill="#1e40af" stroke="#1e3a8a" strokeWidth="1.5" />
            
            {/* Screen inner glow */}
            <ellipse cx="80" cy="50" rx="30" ry="34" fill="#2563eb" opacity="0.6" />
            
            {/* Screen reflection */}
            <ellipse cx="70" cy="35" rx="15" ry="18" fill="white" opacity="0.12" />
          </g>

          {/* Left Eye - Happy/closed arc */}
          <g filter="url(#eyeGlow)">
            {/* Eye background */}
            <ellipse cx="60" cy="48" rx="14" ry="16" fill="none" stroke="#60a5fa" strokeWidth="1" opacity="0.3" />
            
            {/* Happy eye arc - top part */}
            <path
              d="M 48 45 Q 60 55 72 45"
              fill="white"
              opacity="0.85"
              filter="url(#eyeGlow)"
            />
            
            {/* Eye shine */}
            <circle cx="55" cy="50" r="3" fill="white" opacity="0.7" />
          </g>

          {/* Right Eye - Happy/closed arc */}
          <g filter="url(#eyeGlow)">
            {/* Eye background */}
            <ellipse cx="100" cy="48" rx="14" ry="16" fill="none" stroke="#60a5fa" strokeWidth="1" opacity="0.3" />
            
            {/* Happy eye arc - top part */}
            <path
              d="M 88 45 Q 100 55 112 45"
              fill="white"
              opacity="0.85"
              filter="url(#eyeGlow)"
            />
            
            {/* Eye shine */}
            <circle cx="105" cy="50" r="3" fill="white" opacity="0.7" />
          </g>

          {/* Left Arm - Rounded stub */}
          <g>
            <ellipse cx="35" cy="85" rx="16" ry="26" fill="url(#bodyGradient)" stroke="#c5d3e0" strokeWidth="1.5" />
            {/* Hand */}
            <circle cx="32" cy="115" r="9" fill="url(#bodyGradient)" stroke="#c5d3e0" strokeWidth="1" />
          </g>

          {/* Right Arm - Rounded stub */}
          <g>
            <ellipse cx="125" cy="85" rx="16" ry="26" fill="url(#bodyGradient)" stroke="#c5d3e0" strokeWidth="1.5" />
            {/* Hand */}
            <circle cx="128" cy="115" r="9" fill="url(#bodyGradient)" stroke="#c5d3e0" strokeWidth="1" />
          </g>

          {/* Headphone - Left */}
          <g>
            <path d="M 50 35 Q 35 30 28 50 Q 32 65 50 60" fill="none" stroke="#a8b5c5" strokeWidth="5" strokeLinecap="round" />
            <circle cx="28" cy="50" r="8" fill="url(#accentGradient)" stroke="#0891b2" strokeWidth="1" />
          </g>

          {/* Headphone - Right */}
          <g>
            <path d="M 110 35 Q 125 30 132 50 Q 128 65 110 60" fill="none" stroke="#a8b5c5" strokeWidth="5" strokeLinecap="round" />
            <circle cx="132" cy="50" r="8" fill="url(#accentGradient)" stroke="#0891b2" strokeWidth="1" />
          </g>

          {/* Chest plate - teal accent */}
          <g>
            <ellipse cx="80" cy="95" rx="24" ry="28" fill="url(#accentGradient)" opacity="0.6" stroke="#0891b2" strokeWidth="1.5" />
            {/* Chest center detail */}
            <circle cx="80" cy="92" r="6" fill="#0891b2" opacity="0.5" />
          </g>
        </svg>
      </motion.div>

      {/* Decorative elements - smaller */}
      <div className="flex gap-4 justify-center mt-1">
        <motion.div
          animate={{ rotate: 360, y: [0, -4, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="text-primary-400 text-lg"
        >
          ✨
        </motion.div>
        <motion.div
          animate={{ rotate: -360, y: [0, 4, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="text-cyan-400 text-lg"
        >
          ⭐
        </motion.div>
        <motion.div
          animate={{ rotate: 360, y: [0, -4, 0] }}
          transition={{ duration: 3.5, repeat: Infinity }}
          className="text-primary-300 text-lg"
        >
          ✨
        </motion.div>
      </div>
    </div>
  );
}
