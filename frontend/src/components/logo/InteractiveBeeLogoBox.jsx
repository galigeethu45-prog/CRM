import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function InteractiveBeeLogoBox() {
  const logoRef = useRef(null);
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
    if (logoRef.current && leftEyeRef.current && rightEyeRef.current) {
      const logo = logoRef.current.getBoundingClientRect();
      const logoCenterX = logo.left + logo.width / 2;
      const logoCenterY = logo.top + logo.height / 2;

      // Calculate angle for eye movement
      const angle = Math.atan2(mousePos.y - logoCenterY, mousePos.x - logoCenterX);

      // Calculate pupil movement within eye sockets
      const distance = 3; // Pupil movement radius
      const leftPupilX = Math.cos(angle) * distance;
      const leftPupilY = Math.sin(angle) * distance;
      const rightPupilX = Math.cos(angle) * distance;
      const rightPupilY = Math.sin(angle) * distance;

      if (leftEyeRef.current && rightEyeRef.current) {
        leftEyeRef.current.style.transform = `translate(${leftPupilX}px, ${leftPupilY}px)`;
        rightEyeRef.current.style.transform = `translate(${rightPupilX}px, ${rightPupilY}px)`;
      }
    }
  }, [mousePos]);

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
      className="w-20 h-20 bg-gradient-to-br from-primary-500 via-primary-600 to-accent rounded-2xl shadow-glass-lg flex items-center justify-center overflow-hidden relative"
    >
      {/* Modern Professional Logo Face */}
      <svg
        ref={logoRef}
        className="w-14 h-14"
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Face Background Circle */}
        <circle cx="50" cy="50" r="45" fill="white" fillOpacity="0.95" />

        {/* Left Eye Outer */}
        <circle cx="38" cy="40" r="6" fill="white" stroke="white" strokeWidth="0.5" />
        
        {/* Left Eye Inner */}
        <circle cx="38" cy="40" r="4" fill="#e0e7ff" />

        {/* Left Eye Pupil - Interactive */}
        <circle
          ref={leftEyeRef}
          cx="38"
          cy="40"
          r="2.5"
          fill="#1e293b"
          className="transition-transform duration-75"
        />

        {/* Right Eye Outer */}
        <circle cx="62" cy="40" r="6" fill="white" stroke="white" strokeWidth="0.5" />
        
        {/* Right Eye Inner */}
        <circle cx="62" cy="40" r="4" fill="#e0e7ff" />

        {/* Right Eye Pupil - Interactive */}
        <circle
          ref={rightEyeRef}
          cx="62"
          cy="40"
          r="2.5"
          fill="#1e293b"
          className="transition-transform duration-75"
        />

        {/* Nose - Simple Triangle */}
        <path
          d="M 50 45 L 47 50 L 53 50 Z"
          fill="#cbd5e1"
          opacity="0.6"
        />

        {/* Mouth - Friendly Smile */}
        <path
          d="M 40 58 Q 50 65 60 58"
          stroke="#cbd5e1"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />

        {/* Subtle Cheek Blush Left */}
        <ellipse cx="28" cy="50" rx="5" ry="4" fill="#fed7aa" opacity="0.4" />

        {/* Subtle Cheek Blush Right */}
        <ellipse cx="72" cy="50" rx="5" ry="4" fill="#fed7aa" opacity="0.4" />
      </svg>
    </motion.div>
  );
}
