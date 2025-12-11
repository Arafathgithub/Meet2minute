import { GoogleGenAI, Type } from "@google/genai";
import { TranscriptSegment, SummaryResult, SafetyEvaluationResult } from '../types';

// Helper to convert Blob to Base64
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const transcribeVideo = async (videoBlob: Blob): Promise<TranscriptSegment[]> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key not found");

    const ai = new GoogleGenAI({ apiKey });
    const base64Data = await blobToBase64(videoBlob);
    
    // Use the blob's MIME type if available, otherwise default to mp4.
    // Gemini supports: FLV, MOV, MPEG, MPG, MP4, WEBM, WMV, 3GPP
    const mimeType = videoBlob.type || 'video/mp4';

    // We use the Flash model for fast audio processing
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: `
              You are a professional video transcription assistant. 
              Listen to the audio in the video and provide a verbatim transcript.
              Split the transcript into natural segments (sentences or logical phrases).
              
              Crucial: Identify different speakers in the audio. Label them as 'Speaker 1', 'Speaker 2', etc. consistently throughout the transcript.
              
              Return the result strictly as a JSON array of objects.
              Each object must have:
              - "start": number (start time in seconds)
              - "end": number (end time in seconds)
              - "text": string (the spoken text)
              - "speaker": string (the identified speaker label)

              Example:
              [
                { "start": 0.0, "end": 2.5, "text": "Welcome to the meeting.", "speaker": "Speaker 1" },
                { "start": 2.5, "end": 5.1, "text": "Thanks, glad to be here.", "speaker": "Speaker 2" }
              ]
            `
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        // Using a schema ensures strict adherence to the requested format
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              start: { type: Type.NUMBER },
              end: { type: Type.NUMBER },
              text: { type: Type.STRING },
              speaker: { type: Type.STRING }
            },
            required: ["start", "end", "text", "speaker"]
          }
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from Gemini");

    const rawSegments = JSON.parse(jsonText) as { start: number; end: number; text: string; speaker: string }[];
    
    // Add IDs and isDeleted status
    return rawSegments.map((seg, index) => ({
      ...seg,
      id: `seg-${index}-${Date.now()}`,
      speaker: seg.speaker || "Speaker 1",
      isDeleted: false
    }));

  } catch (error) {
    console.error("Transcription error:", error);
    throw error;
  }
};

export const generateMeetingSummary = async (segments: TranscriptSegment[]): Promise<SummaryResult> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key not found");

    const ai = new GoogleGenAI({ apiKey });

    // Filter out deleted segments
    const activeText = segments
      .filter(s => !s.isDeleted)
      .map(s => `[${s.speaker}]: ${s.text}`)
      .join(" ");

    if (!activeText.trim()) {
      return { summary: "No content to summarize.", actionItems: [] };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `
        Analyze the following meeting transcript and provide a structured summary.
        
        Transcript:
        "${activeText}"
        
        Output format: JSON object with "summary" (string, a concise paragraph) and "actionItems" (array of strings).
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            actionItems: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["summary", "actionItems"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty summary response");
    
    return JSON.parse(text) as SummaryResult;

  } catch (error) {
    console.error("Summary generation error:", error);
    throw error;
  }
};

export const evaluateTranscriptSafety = async (segments: TranscriptSegment[]): Promise<SafetyEvaluationResult> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key not found");

    const ai = new GoogleGenAI({ apiKey });

    // Prepare segments for analysis, including IDs to map back
    const segmentsData = segments
      .filter(s => !s.isDeleted)
      .map(s => ({ id: s.id, text: s.text }));

    if (segmentsData.length === 0) {
      return { issues: [] };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `
        Analyze the following transcript segments for Personally Identifiable Information (PII) and safety concerns.
        
        Transcript Data:
        ${JSON.stringify(segmentsData)}

        Tasks:
        1. Identify PII such as names, phone numbers, email addresses, physical addresses, social security numbers, or financial information.
        2. Identify any content that falls under safety categories: Hate Speech, Harassment, or Dangerous Content.
        
        Return a JSON object containing an array of 'issues'.
        Each issue object must reference the 'segmentId' where it was found.
        
        Safety Categories: 'PII', 'HATE_SPEECH', 'HARASSMENT', 'DANGEROUS_CONTENT', 'OTHER'.
        Severity Levels: 'LOW', 'MEDIUM', 'HIGH'.
        
        Only include segments that actually contain issues. If no issues are found, return an empty array for 'issues'.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  segmentId: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['PII', 'HATE_SPEECH', 'HARASSMENT', 'DANGEROUS_CONTENT', 'OTHER'] },
                  description: { type: Type.STRING },
                  severity: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH'] }
                },
                required: ["segmentId", "type", "description", "severity"]
              }
            }
          },
          required: ["issues"]
        }
      }
    });

    const text = response.text;
    if (!text) return { issues: [] };
    
    return JSON.parse(text) as SafetyEvaluationResult;

  } catch (error) {
    console.error("Safety evaluation error:", error);
    throw error;
  }
};
