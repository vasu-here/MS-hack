import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { getLatestReport } from '../utils/storage';
import { convertFloat32ToInt16, decodeAudioData, generateProactiveGreeting } from '../services/geminiService';
import { SessionReport } from '../types';

interface VoiceChatProps {
  onEndSession: (transcript: string) => void; // Pass back data to generate report
}

const VoiceChat: React.FC<VoiceChatProps> = ({ onEndSession }) => {
  const [isActive, setIsActive] = useState(false);
  const [isTalking, setIsTalking] = useState(false); // Model is speaking
  const [status, setStatus] = useState<string>("Connecting to Aura...");
  
  // Refs for audio handling to avoid re-renders closing streams
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Session handling
  const sessionRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize
  useEffect(() => {
    let mounted = true;

    const startSession = async () => {
        try {
            const apiKey = process.env.API_KEY;
            if (!apiKey) throw new Error("API Key missing");
            const ai = new GoogleGenAI({ apiKey });

            // 1. Get Context for Greeting
            const lastReport = getLatestReport();
            // Wrap greeting in try/catch to ensure we don't block on network error there
            let initialPrompt = "Hello!";
            try {
                initialPrompt = await generateProactiveGreeting(lastReport, "User");
            } catch (e) {
                console.warn("Greeting gen failed", e);
                initialPrompt = "Hey there! I'm Aura. How are you?";
            }
            
            if (!mounted) return;

            setStatus("Aura is ready.");

            // 2. Setup Audio Contexts
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            outputNodeRef.current = audioContextRef.current.createGain();
            outputNodeRef.current.connect(audioContextRef.current.destination);

            // 3. Connect to Live API
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }, // Friendly female voice
                    },
                    systemInstruction: `You are Aura, the user's caring best friend. 
                    Your goal is to have a natural, supportive conversation.
                    Keep responses concise and conversational (1-3 sentences).
                    Start the conversation by saying: "${initialPrompt}"
                    `,
                },
                callbacks: {
                    onopen: async () => {
                        if(!mounted) return;
                        setIsActive(true);
                        setStatus("Connected");
                        
                        // Setup Microphone Input
                        try {
                            const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                            streamRef.current = stream;
                            
                            const source = inputAudioContext.createMediaStreamSource(stream);
                            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
                            
                            scriptProcessor.onaudioprocess = (e) => {
                                if (!mounted) return;
                                const inputData = e.inputBuffer.getChannelData(0);
                                const pcm16 = convertFloat32ToInt16(inputData);
                                
                                // Send to Gemini
                                sessionPromise.then(session => {
                                    session.sendRealtimeInput({
                                        media: {
                                            mimeType: 'audio/pcm;rate=16000',
                                            data: btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)))
                                        }
                                    });
                                });
                            };

                            source.connect(scriptProcessor);
                            scriptProcessor.connect(inputAudioContext.destination);
                            
                            inputSourceRef.current = source;
                            processorRef.current = scriptProcessor;

                        } catch (err) {
                            console.error("Mic error:", err);
                            if(mounted) setStatus("Microphone access denied");
                        }
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                         if (!mounted) return;
                         // Handle Audio Output
                         const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                         if (audioData && audioContextRef.current && outputNodeRef.current) {
                             setIsTalking(true);
                             const buffer = decodeAudioData(audioData, audioContextRef.current);
                             
                             const ctx = audioContextRef.current;
                             nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                             
                             const source = ctx.createBufferSource();
                             source.buffer = buffer;
                             source.connect(outputNodeRef.current);
                             
                             source.addEventListener('ended', () => {
                                 activeSourcesRef.current.delete(source);
                                 if (activeSourcesRef.current.size === 0) {
                                    setIsTalking(false);
                                 }
                             });
                             
                             source.start(nextStartTimeRef.current);
                             nextStartTimeRef.current += buffer.duration;
                             activeSourcesRef.current.add(source);
                         }

                         // Handle Interruption
                         if (msg.serverContent?.interrupted) {
                            activeSourcesRef.current.forEach(s => s.stop());
                            activeSourcesRef.current.clear();
                            nextStartTimeRef.current = 0;
                            setIsTalking(false);
                         }
                    },
                    onclose: () => {
                        if(mounted) setStatus("Disconnected");
                    },
                    onerror: (e) => {
                        console.error("Gemini Error", e);
                        if(mounted) setStatus("Connection Error");
                    }
                }
            });
            
            sessionRef.current = sessionPromise;

        } catch (e) {
            console.error(e);
            if(mounted) setStatus("Failed to initialize Aura");
        }
    };

    startSession();

    return () => {
        mounted = false;
        // Cleanup streams
        if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
        if (processorRef.current) processorRef.current.disconnect();
        if (inputSourceRef.current) inputSourceRef.current.disconnect();
        if (audioContextRef.current) audioContextRef.current.close();
        
        // Close session
        if (sessionRef.current) {
            sessionRef.current.then((session: any) => {
                session.close();
            }).catch((e) => console.log("Session close ignored", e));
        }
    };
  }, []);

  const handleEndCall = () => {
    const mockTranscriptForDemo = `
    User: Hey Aura, I'm feeling a bit stressed about my project.
    Aura: I hear you. It's totally normal. Remember how well you did last time?
    User: Yeah, true. I just need to focus.
    Aura: Exactly! You've got this.
    `; 
    onEndSession(mockTranscriptForDemo);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full relative overflow-hidden">
        {/* Background Pulse Animation */}
        <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-1000 ${isActive ? 'opacity-100' : 'opacity-0'}`}>
            <div className={`w-64 h-64 rounded-full bg-purple-500 blur-3xl opacity-20 animate-pulse`}></div>
            <div className={`absolute w-96 h-96 rounded-full bg-blue-500 blur-3xl opacity-10 animate-ping`} style={{animationDuration: '3s'}}></div>
        </div>

        <div className="z-10 text-center space-y-8">
            <div className="relative">
                {/* Visualizer Circle */}
                <div className={`w-40 h-40 rounded-full border-4 flex items-center justify-center transition-all duration-300 ${isTalking ? 'border-purple-400 scale-110 shadow-[0_0_30px_rgba(168,85,247,0.5)]' : 'border-slate-600'}`}>
                    <div className={`w-32 h-32 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center transition-transform ${isTalking ? 'animate-pulse' : ''}`}>
                        <i className={`fa-solid ${isTalking ? 'fa-wave-square' : 'fa-microphone'} text-4xl text-white`}></i>
                    </div>
                </div>
            </div>

            <div>
                <h2 className="text-2xl font-bold text-white tracking-wide">AURA LIVE</h2>
                <p className="text-purple-300 font-medium mt-2">{status}</p>
            </div>

            <button 
                onClick={handleEndCall}
                className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/50 px-8 py-3 rounded-full font-semibold transition-all hover:scale-105 active:scale-95 flex items-center mx-auto"
            >
                <i className="fa-solid fa-phone-slash mr-2"></i> End Session & Generate Report
            </button>
        </div>
        
        <div className="absolute bottom-8 text-slate-500 text-xs text-center max-w-md">
            <p>Powered by Gemini Live API.</p> 
            <p className="mt-1">Microsoft Azure Speech Services integration available in <code>services/microsoftService.ts</code></p>
        </div>
    </div>
  );
};

export default VoiceChat;
