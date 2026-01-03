import React, { useState, useEffect, useRef } from 'react';
import { AppState, LiveConfig, VoiceName } from './types';
import { GeminiLiveService } from './services/geminiLiveService';
import HypnoOrb from './components/HypnoOrb';
import { Play, Mic, MicOff, Square, Headphones, Settings, X, Check, Activity, Radio } from 'lucide-react';

const VOICES: { id: VoiceName; label: string; desc: string }[] = [
  { id: 'Kore', label: 'Kore', desc: 'Balanced, soothing' },
  { id: 'Puck', label: 'Puck', desc: 'Soft, light' },
  { id: 'Charon', label: 'Charon', desc: 'Deep, resonant' },
  { id: 'Fenrir', label: 'Fenrir', desc: 'Intense, steady' },
  { id: 'Zephyr', label: 'Zephyr', desc: 'Clear, energetic' },
];

const SAMPLE_RATES = [
  { value: 24000, label: '24kHz (Native)' },
  { value: 44100, label: '44.1kHz' },
  { value: 48000, label: '48kHz' },
];

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [volume, setVolume] = useState<number>(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  // Configuration State
  const [config, setConfig] = useState<LiveConfig>({
    voiceName: 'Kore',
    sampleRate: 24000
  });
  
  const liveServiceRef = useRef<GeminiLiveService | null>(null);

  useEffect(() => {
    // Initialize service once
    liveServiceRef.current = new GeminiLiveService({
      onStateChange: setAppState,
      onVolumeChange: (vol, speaking) => {
          setVolume(vol);
          setIsAiSpeaking(speaking);
      },
      onError: setErrorMsg,
    });

    return () => {
      // Cleanup on unmount
      if (liveServiceRef.current) {
        liveServiceRef.current.disconnect();
      }
    };
  }, []);

  const handleStart = async () => {
    setErrorMsg(null);
    if (liveServiceRef.current) {
      await liveServiceRef.current.connect(config);
    }
  };

  const handleStop = async () => {
    if (liveServiceRef.current) {
      await liveServiceRef.current.disconnect();
    }
  };

  const toggleMic = () => {
    setIsMicMuted(!isMicMuted);
  };

  return (
    <div className="relative w-full h-screen bg-black text-white overflow-hidden flex flex-col items-center justify-center font-light tracking-wider selection:bg-purple-900">
      
      {/* Background Visualizer */}
      <HypnoOrb volume={volume} isActive={appState === AppState.ACTIVE} isAiSpeaking={isAiSpeaking} />

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in p-4">
          <div className="w-full max-w-sm bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 space-y-6 shadow-2xl relative overflow-hidden">
             {/* Glow effect */}
             <div className="absolute top-0 right-0 w-32 h-32 bg-purple-900/20 blur-3xl rounded-full pointer-events-none" />
             
             <div className="flex justify-between items-center">
               <h2 className="text-xl font-normal text-white/90">Experience Settings</h2>
               <button 
                 onClick={() => setShowSettings(false)}
                 className="p-2 hover:bg-white/10 rounded-full transition-colors"
               >
                 <X className="w-5 h-5 text-white/60" />
               </button>
             </div>

             <div className="space-y-4">
               {/* Voice Selection */}
               <div className="space-y-2">
                 <label className="text-xs uppercase tracking-widest text-white/40">Voice Guide</label>
                 <div className="grid grid-cols-1 gap-2">
                   {VOICES.map((voice) => (
                     <button
                       key={voice.id}
                       onClick={() => setConfig({ ...config, voiceName: voice.id })}
                       className={`flex items-center justify-between px-4 py-3 rounded-lg border transition-all duration-300 text-left ${
                         config.voiceName === voice.id 
                           ? 'bg-purple-900/30 border-purple-500/50 text-white' 
                           : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10'
                       }`}
                     >
                       <div>
                         <div className="text-sm font-medium">{voice.label}</div>
                         <div className="text-xs text-white/40">{voice.desc}</div>
                       </div>
                       {config.voiceName === voice.id && <Check className="w-4 h-4 text-purple-400" />}
                     </button>
                   ))}
                 </div>
               </div>

               {/* Sample Rate Selection */}
               <div className="space-y-2">
                 <label className="text-xs uppercase tracking-widest text-white/40">Output Quality</label>
                 <div className="flex gap-2">
                   {SAMPLE_RATES.map((rate) => (
                     <button
                       key={rate.value}
                       onClick={() => setConfig({ ...config, sampleRate: rate.value })}
                       className={`flex-1 py-2 rounded-lg border text-xs font-medium transition-all duration-300 ${
                         config.sampleRate === rate.value
                           ? 'bg-purple-900/30 border-purple-500/50 text-white' 
                           : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10'
                       }`}
                     >
                       {rate.label}
                     </button>
                   ))}
                 </div>
               </div>
             </div>
             
             <button 
                onClick={() => setShowSettings(false)}
                className="w-full py-3 bg-white text-black font-medium rounded-lg hover:bg-gray-200 transition-colors"
             >
               Apply Changes
             </button>
          </div>
        </div>
      )}

      {/* Foreground UI */}
      <div className="relative z-10 flex flex-col items-center max-w-md w-full p-8 text-center space-y-8 animate-drift">
        
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl md:text-5xl font-thin text-white/90 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
            SOMNIUM
          </h1>
          <p className="text-sm md:text-base text-purple-200/60 uppercase tracking-[0.3em]">
            Hypnagogic Gateway
          </p>
        </div>

        {/* Main Interaction Area */}
        <div className="min-h-[140px] flex items-center justify-center">
          {appState === AppState.IDLE && (
            <div className="text-center space-y-6 flex flex-col items-center">
              <p className="text-lg text-white/70 font-light leading-relaxed">
                Enter the state between wake and sleep. <br/>
                Use headphones for the best experience.
              </p>
              
              <div className="flex items-center gap-4">
                <button
                  onClick={handleStart}
                  className="group relative inline-flex items-center justify-center px-8 py-3 overflow-hidden rounded-full bg-white/5 backdrop-blur-sm border border-white/10 transition-all duration-700 hover:bg-white/10 hover:border-white/30 hover:scale-105"
                >
                  <span className="absolute w-0 h-0 transition-all duration-500 ease-out bg-purple-500 rounded-full group-hover:w-56 group-hover:h-56 opacity-10"></span>
                  <Play className="w-5 h-5 mr-3 text-purple-200" fill="currentColor" />
                  <span className="relative text-purple-100">Begin Journey</span>
                </button>
                
                <button
                  onClick={() => setShowSettings(true)}
                  className="p-3 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 text-white/40 hover:text-white hover:bg-white/10 hover:border-white/30 transition-all duration-300"
                  title="Settings"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {appState === AppState.CONNECTING && (
            <div className="flex flex-col items-center space-y-4 animate-pulse">
              <div className="w-12 h-12 border-t-2 border-l-2 border-purple-400 rounded-full animate-spin"></div>
              <p className="text-sm text-purple-300">Synchronizing...</p>
            </div>
          )}

          {appState === AppState.ACTIVE && (
            <div className="flex flex-col items-center space-y-8">
               
               {/* Status Indicator */}
               <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/5 backdrop-blur-sm transition-all duration-500">
                  {isAiSpeaking ? (
                    <>
                      <Activity className="w-3 h-3 text-purple-400 animate-pulse" />
                      <span className="text-xs uppercase tracking-widest text-purple-200/80">Somnium Speaking</span>
                    </>
                  ) : (
                    <>
                      <Radio className="w-3 h-3 text-blue-400 animate-pulse" />
                      <span className="text-xs uppercase tracking-widest text-blue-200/80">Listening</span>
                    </>
                  )}
               </div>
               
               <div className="flex space-x-6">
                 <button 
                  onClick={toggleMic}
                  className="p-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-300 hover:scale-110"
                  title={isMicMuted ? "Unmute" : "Mute"}
                 >
                   {isMicMuted ? (
                     <MicOff className="w-6 h-6 text-red-300/80" />
                   ) : (
                     <Mic className="w-6 h-6 text-purple-200/80" />
                   )}
                 </button>

                 <button
                  onClick={handleStop}
                  className="p-4 rounded-full bg-red-900/20 hover:bg-red-900/40 border border-red-500/20 transition-all duration-300 hover:scale-110"
                  title="Disconnect"
                 >
                   <Square className="w-6 h-6 text-red-200/80 fill-current" />
                 </button>
               </div>
            </div>
          )}

          {appState === AppState.ERROR && (
             <div className="text-center space-y-4">
               <p className="text-red-300 bg-red-900/20 px-4 py-2 rounded-lg border border-red-500/30">
                 {errorMsg || "An error occurred."}
               </p>
               <button
                 onClick={() => setAppState(AppState.IDLE)}
                 className="text-sm text-white/50 hover:text-white underline decoration-white/30 underline-offset-4"
               >
                 Return to start
               </button>
             </div>
          )}
        </div>

        {/* Footer info */}
        <div className="absolute bottom-8 flex flex-col items-center space-y-2 opacity-40 hover:opacity-80 transition-opacity">
           <div className="flex items-center space-x-2 text-xs text-purple-100/60">
             <Headphones className="w-4 h-4" />
             <span>Audio immersive experience • {config.voiceName} • {config.sampleRate / 1000}kHz</span>
           </div>
           {!process.env.API_KEY && (
             <span className="text-[10px] text-red-400">Warning: No API Key found in environment</span>
           )}
        </div>

      </div>
    </div>
  );
};

export default App;