import React, { useEffect, useRef } from 'react';

interface HypnoOrbProps {
  volume: number; // 0 to 1
  isActive: boolean;
  isAiSpeaking: boolean;
}

const HypnoOrb: React.FC<HypnoOrbProps> = ({ volume, isActive, isAiSpeaking }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef<number>(0);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let currentRadius = 100;
    
    // Smooth volume transition
    let smoothedVolume = 0;

    const render = () => {
      timeRef.current += 0.01;
      
      // Resize handling
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      // Clear background
      ctx.fillStyle = '#050505'; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (!isActive) {
        // Idle state: small pulsing star
        const idlePulse = Math.sin(timeRef.current * 2) * 5 + 20;
        ctx.beginPath();
        ctx.arc(centerX, centerY, idlePulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(100, 100, 255, 0.2)';
        ctx.fill();
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#4a4aff';
      } else {
        // Active state: Hypnagogic Orb
        
        // Smooth out volume changes
        smoothedVolume += (volume - smoothedVolume) * 0.1;
        
        // Base breathing rhythm regardless of audio
        // Breathing is slower and deeper when listening
        const breatheSpeed = isAiSpeaking ? 0.5 : 0.3;
        const breatheDepth = isAiSpeaking ? 20 : 30;
        const breathe = Math.sin(timeRef.current * breatheSpeed) * breatheDepth; 
        
        // React to voice only if speaking
        const voiceReaction = isAiSpeaking ? smoothedVolume * 150 : 0; 
        
        const baseRadius = Math.min(canvas.width, canvas.height) * 0.25;
        currentRadius = baseRadius + breathe + voiceReaction;

        // Draw multiple layers for glow effect
        
        // Outer Halo - Change color slightly based on state
        const haloR = isAiSpeaking ? 200 : 180;
        const haloG = isAiSpeaking ? 200 : 180;
        const haloB = 255;

        const gradient = ctx.createRadialGradient(centerX, centerY, currentRadius * 0.5, centerX, centerY, currentRadius * 2);
        
        if (isAiSpeaking) {
             gradient.addColorStop(0, `rgba(${haloR}, ${haloG}, ${haloB}, 0.1)`);
             gradient.addColorStop(0.5, 'rgba(80, 50, 160, 0.2)');
        } else {
             // Listening mode: calmer, bluer
             gradient.addColorStop(0, 'rgba(100, 150, 255, 0.05)'); 
             gradient.addColorStop(0.5, 'rgba(50, 80, 160, 0.15)'); 
        }
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Core Orb (Wobbling)
        ctx.beginPath();
        // Create a distorted circle
        // Less distortion when listening
        const distortionFactor = isAiSpeaking ? 10 : 5;
        
        for (let i = 0; i <= 360; i += 5) {
            const rad = (i * Math.PI) / 180;
            // Perlin-noise-like distortion using sine waves
            const distortion = 
                Math.sin(rad * 5 + timeRef.current) * distortionFactor + 
                Math.cos(rad * 3 - timeRef.current * 1.5) * distortionFactor;
            
            const r = currentRadius + distortion;
            const x = centerX + Math.cos(rad) * r;
            const y = centerY + Math.sin(rad) * r;
            
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        
        // Fill color logic
        if (isAiSpeaking) {
             ctx.fillStyle = `rgba(120, 100, 255, ${0.3 + smoothedVolume * 0.5})`;
             ctx.shadowBlur = 50 + smoothedVolume * 50;
             ctx.shadowColor = '#8888ff';
        } else {
             // Listening: subtle pulse
             const listenPulse = (Math.sin(timeRef.current) + 1) * 0.5; // 0 to 1
             ctx.fillStyle = `rgba(100, 120, 255, ${0.2 + listenPulse * 0.1})`;
             ctx.shadowBlur = 30 + listenPulse * 10;
             ctx.shadowColor = '#6666ff';
        }
        
        ctx.fill();
        
        // Inner Core
        ctx.beginPath();
        ctx.arc(centerX, centerY, currentRadius * 0.3, 0, Math.PI * 2);
        
        if (isAiSpeaking) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.shadowBlur = 30;
            ctx.shadowColor = '#ffffff';
        } else {
             // Listening: darker core
            ctx.fillStyle = 'rgba(200, 200, 255, 0.6)';
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#aaaaff';
        }
        
        ctx.fill();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, [volume, isActive, isAiSpeaking]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0" />;
};

export default HypnoOrb;