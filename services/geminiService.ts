import { GoogleGenAI, Type } from "@google/genai";
import { SessionReport } from '../types';

const apiKey = process.env.API_KEY;
// Using Gemini 3 Flash Preview for text tasks.
const ai = new GoogleGenAI({ apiKey: apiKey });

/**
 * Generates a proactive greeting based on the previous session's context.
 */
export const generateProactiveGreeting = async (lastReport: SessionReport | null, userName: string): Promise<string> => {
  // Updated model to a valid one from instructions
  const model = "gemini-3-flash-preview";
  
  let prompt = `You are a best friend AI named Aura. The user's name is ${userName}. Initiate a conversation.
  Be casual, warm, and human-like. Do not be robotic. Short and sweet.`;

  if (lastReport) {
    prompt += `
    Context from last conversation (${new Date(lastReport.date).toLocaleDateString()}):
    - Summary: ${lastReport.summary}
    - Their mood was: Happiness ${lastReport.metrics.happiness}/100, Stress ${lastReport.metrics.stress}/100.
    - Your note to self: ${lastReport.suggestionForNextTime}.
    
    Use this context to start the conversation naturally. If they were stressed, check in. If they were happy, celebrate it.`;
  } else {
    prompt += ` This is your first time meeting. Introduce yourself warmly as their new AI bestie.`;
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "Hey! How's it going today?";
  } catch (error) {
    console.error("Error generating greeting:", error);
    return "Hey! Good to see you. How are things?";
  }
};

/**
 * Analyzes a full conversation transcript to generate the dashboard report.
 */
export const generateSessionReport = async (transcript: string): Promise<SessionReport> => {
  // Updated model to a valid one from instructions
  const model = "gemini-3-flash-preview";
  
  const prompt = `Analyze the following conversation transcript between an AI and a User. 
  Generate a JSON report about the user's well-being.
  
  Transcript:
  ${transcript}
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A 2-sentence summary of what the user talked about." },
            keyTopics: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of 3-5 main topics discussed." },
            metrics: {
              type: Type.OBJECT,
              properties: {
                happiness: { type: Type.INTEGER, description: "0-100 score based on sentiment." },
                stress: { type: Type.INTEGER, description: "0-100 score based on tension/anxiety expressed." },
                energy: { type: Type.INTEGER, description: "0-100 score based on engagement and tone." },
              },
            },
            suggestionForNextTime: { type: Type.STRING, description: "A hidden note for the AI on how to approach the user next time (e.g., 'Ask about the exam result')." },
            aiObservation: { type: Type.STRING, description: "A friendly observation about their vibe today." },
          },
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    
    return {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      transcript: transcript, // Persist the transcript
      ...data
    };
  } catch (error) {
    console.error("Error generating report:", error);
    // Fallback report
    return {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      summary: "Could not analyze session.",
      keyTopics: [],
      metrics: { happiness: 50, stress: 50, energy: 50 },
      suggestionForNextTime: "Just check in.",
      aiObservation: "Analysis failed.",
      transcript: transcript
    };
  }
};

// --- Live API Helpers ---

// Helper for audio data processing
export const convertFloat32ToInt16 = (float32Array: Float32Array): Int16Array => {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    let s = Math.max(-1, Math.min(1, float32Array[i]));
    int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return int16Array;
};

// Decode raw PCM to AudioBuffer
export const decodeAudioData = (
    base64String: string, 
    audioContext: AudioContext
): AudioBuffer => {
    const binaryString = atob(base64String);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    
    const int16Array = new Int16Array(bytes.buffer);
    const float32Array = new Float32Array(int16Array.length);
    
    for(let i=0; i<int16Array.length; i++) {
        float32Array[i] = int16Array[i] / 32768.0;
    }

    const buffer = audioContext.createBuffer(1, float32Array.length, 24000); // 24kHz is standard for Gemini Live output
    buffer.getChannelData(0).set(float32Array);
    return buffer;
}