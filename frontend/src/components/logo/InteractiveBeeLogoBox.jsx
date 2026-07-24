import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function InteractiveBeeLogoBox() {
  const beeRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [beeRotation, setBeeRotation] = useState(0);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    if (beeRef.current && leftEyeRef.current && rightEyeRef.current) {
      const bee = beeRef.current.getBoundingClientRect();
      const beeCenterX = bee.left + bee.width / 2;
      const beeCenterY = bee.top + bee.height / 2;

      // Calculate angle for body rotation
      const angle = Math.atan2(mousePos.y - beeCenterY, mousePos.x - beeCenterX);
      setBeeRotation((angle * 180) / Math.PI);

      // Calculate pupil movement within eye sockets
      const distance = 5; // Pupil movement radius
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
      className="w-20 h-20 bg-gradient-to-br from-primary-500 to-accent rounded-2xl shadow-glass-lg flex items-center justify-center overflow-hidden relative"
    >
      {/* SVG Bee */}
      <svg
        ref={beeRef}
        className="w-14 h-14 text-white transition-transform duration-200"
        style={{ transform: `rotate(${beeRotation}deg)` }}
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Back Legs (left and right) */}
        <line x1="30" y1="65" x2="15" y2="75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="70" y1="65" x2="85" y2="75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Middle Legs (left and right) */}
        <line x1="25" y1="50" x2="5" y2="55" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="75" y1="50" x2="95" y2="55" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Front Legs (left and right) */}
        <line x1="35" y1="35" x2="15" y2="30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="65" y1="35" x2="85" y2="30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Antennae */}
        <line x1="50" y1="20" x2="45" y2="5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="50" y1="20" x2="55" y2="5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="45" cy="5" r="1.5" fill="currentColor" />
        <circle cx="55" cy="5" r="1.5" fill="currentColor" />

        {/* Wings (left and right) */}
        {/* Left Wing */}
        <ellipse cx="35" cy="35" rx="12" ry="20" fill="currentColor" fillOpacity="0.6" />
        {/* Right Wing */}
        <ellipse cx="65" cy="35" rx="12" ry="20" fill="currentColor" fillOpacity="0.6" />

        {/* Body Segments (Yellow and Black Stripes) */}
        {/* Segment 1 - Yellow */}
        <ellipse cx="50" cy="40" rx="16" ry="12" fill="#FCD34D" />

        {/* Segment 2 - Black */}
        <ellipse cx="50" cy="52" rx="14" ry="11" fill="currentColor" fillOpacity="0.9" />

        {/* Segment 3 - Yellow */}
        <ellipse cx="50" cy="63" rx="13" ry="10" fill="#FCD34D" />

        {/* Head */}
        <circle cx="50" cy="25" r="10" fill="#FCD34D" />

        {/* Eyes Container */}
        <g>
          {/* Left Eye White */}
          <circle cx="42" cy="23" r="3.5" fill="white" />
          {/* Left Eye Pupil */}
          <circle
            ref={leftEyeRef}
            cx="42"
            cy="23"
            r="2"
            fill="#1e293b"
            className="transition-transform duration-75"
          />

          {/* Right Eye White */}
          <circle cx="58" cy="23" r="3.5" fill="white" />
          {/* Right Eye Pupil */}
          <circle
            ref={rightEyeRef}
            cx="58"
            cy="23"
            r="2"
            fill="#1e293b"
            className="transition-transform duration-75"
          />
        </g>

        {/* Mouth - Simple Smile */}
        <path d="M 46 28 Q 50 30 54 28" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round" />
      </svg>
    </motion.div>
  );
}
