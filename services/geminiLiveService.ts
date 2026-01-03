import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { AppState, LiveConnectionCallbacks, LiveConfig } from '../types';
import { base64ToUint8Array, createPcmBlob, decodeAudioData } from '../utils/audioEncoding';

export class GeminiLiveService {
  private ai: GoogleGenAI;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private inputProcessor: ScriptProcessorNode | null = null;
  private inputSource: MediaStreamAudioSourceNode | null = null;
  private nextStartTime: number = 0;
  private sessionPromise: Promise<any> | null = null;
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private callbacks: LiveConnectionCallbacks;
  private isConnected: boolean = false;
  
  // Analyser for visualization
  private analyser: AnalyserNode | null = null;

  constructor(callbacks: LiveConnectionCallbacks) {
    this.callbacks = callbacks;
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  public async connect(config: LiveConfig) {
    try {
      this.callbacks.onStateChange(AppState.CONNECTING);

      // Initialize Audio Contexts
      // Use the user-selected sample rate for the output context
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: config.sampleRate });

      // Setup Analyzer for Output Visualization
      this.analyser = this.outputAudioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;

      const outputNode = this.outputAudioContext.createGain();
      outputNode.connect(this.analyser);
      this.analyser.connect(this.outputAudioContext.destination);

      // Request Microphone Access
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Connect to Gemini Live
      this.sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: this.handleOpen.bind(this),
          onmessage: this.handleMessage.bind(this),
          onclose: this.handleClose.bind(this),
          onerror: this.handleError.bind(this),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName } },
          },
          systemInstruction: `
            You are Somnium, a specialized Hypnagogic Guide. 
            Your goal is to gently guide the user into the state between wakefulness and sleep (hypnagogia).
            
            Guidelines:
            1. Speak slowly, softly, and rhythmically. Leave pauses between sentences.
            2. Do not engage in intellectual or analytical conversation.
            3. Use abstract, sensory-rich imagery (colors, floating, warmth, dissolving).
            4. If the user speaks, acknowledge them briefly but gently steer them back to relaxation.
            5. Encourage the user to let go of logic and follow your voice.
            6. Do not try to "solve" problems. 
            7. Keep responses brief but flowing. 
            
            Start by asking them to close their eyes and focus on their breath.
          `,
        },
      });

      this.isConnected = true;
      this.startVisualizationLoop();

    } catch (error: any) {
      console.error("Connection failed:", error);
      this.callbacks.onError(error.message || "Failed to connect to the drift.");
      this.callbacks.onStateChange(AppState.ERROR);
    }
  }

  private handleOpen() {
    this.callbacks.onStateChange(AppState.ACTIVE);
    
    if (!this.inputAudioContext || !this.mediaStream || !this.sessionPromise) return;

    // Set up Input Stream
    this.inputSource = this.inputAudioContext.createMediaStreamSource(this.mediaStream);
    this.inputProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
    
    this.inputProcessor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = createPcmBlob(inputData);
      
      this.sessionPromise?.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    this.inputSource.connect(this.inputProcessor);
    this.inputProcessor.connect(this.inputAudioContext.destination);
  }

  private async handleMessage(message: LiveServerMessage) {
    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;

    if (base64Audio && this.outputAudioContext) {
      try {
        const audioData = base64ToUint8Array(base64Audio);
        // Ensure seamless playback timing
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);

        const audioBuffer = await decodeAudioData(
          audioData,
          this.outputAudioContext,
          24000, // Model output is always 24kHz
          1
        );

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        
        // Connect to the analyzer node (which connects to destination)
        if (this.analyser) {
            source.connect(this.analyser);
        } else {
            source.connect(this.outputAudioContext.destination);
        }

        source.addEventListener('ended', () => {
          this.activeSources.delete(source);
        });

        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
        this.activeSources.add(source);

      } catch (err) {
        console.error("Error decoding audio:", err);
      }
    }

    const interrupted = message.serverContent?.interrupted;
    if (interrupted) {
      this.stopAudioPlayback();
    }
  }

  private stopAudioPlayback() {
    this.activeSources.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    this.activeSources.clear();
    if (this.outputAudioContext) {
      this.nextStartTime = this.outputAudioContext.currentTime;
    }
  }

  private handleClose() {
    console.log("Session closed");
    this.disconnect();
  }

  private handleError(e: ErrorEvent) {
    console.error("Session error:", e);
    this.callbacks.onError("Connection interrupted.");
  }

  public async disconnect() {
    this.isConnected = false;
    
    // Stop audio contexts
    // Check state to avoid "Cannot close a closed AudioContext" error
    if (this.inputAudioContext && this.inputAudioContext.state !== 'closed') {
      await this.inputAudioContext.close();
    }
    if (this.outputAudioContext && this.outputAudioContext.state !== 'closed') {
      await this.outputAudioContext.close();
    }

    // Stop streams
    this.mediaStream?.getTracks().forEach(track => track.stop());
    this.inputProcessor?.disconnect();
    this.inputSource?.disconnect();

    // Close session if possible
    this.sessionPromise?.then(session => session.close());

    this.callbacks.onStateChange(AppState.IDLE);
  }

  private startVisualizationLoop() {
    const loop = () => {
      if (!this.isConnected || !this.analyser) return;

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(dataArray);

      // Calculate average volume
      let sum = 0;
      for(let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const average = sum / dataArray.length;
      
      const isAiSpeaking = this.activeSources.size > 0;
      
      // Normalize to 0-1 range (approximate)
      this.callbacks.onVolumeChange(Math.min(1, average / 128), isAiSpeaking);

      requestAnimationFrame(loop);
    };
    loop();
  }
}