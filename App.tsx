import React, { useState, useRef } from 'react';
import Recorder from './components/Recorder';
import TranscriptEditor from './components/TranscriptEditor';
import SummaryView from './components/SummaryView';
import { transcribeVideo, generateMeetingSummary } from './services/geminiService';
import { AppState, TranscriptSegment, SummaryResult } from './types';
import { Video, Mic, FileEdit, Sparkles, Loader2, PlayCircle, Upload, Film } from 'lucide-react';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [summaryData, setSummaryData] = useState<SummaryResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleRecordingComplete = async (blob: Blob) => {
    setVideoBlob(blob);
    setAppState(AppState.PROCESSING);
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const result = await transcribeVideo(blob);
      setSegments(result);
      setAppState(AppState.EDITING);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to transcribe video. Please try again (shorter videos recommended for demo).");
      setAppState(AppState.IDLE);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateSummary = async (currentSegments: TranscriptSegment[]) => {
    setIsProcessing(true);
    try {
      const summary = await generateMeetingSummary(currentSegments);
      setSummaryData(summary);
      // We don't change main appState, we just show the overlay
    } catch (err) {
      alert("Failed to generate summary");
    } finally {
      setIsProcessing(false);
    }
  };

  // Upload Handlers
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Basic check for video type, though transcript service handles logic
      if (!file.type.startsWith('video/')) {
        setErrorMsg("Please upload a valid video file.");
        return;
      }
      handleRecordingComplete(file);
    }
  };

  // Sample Video Handler
  const handleSampleClick = async () => {
    setIsProcessing(true);
    setAppState(AppState.PROCESSING);
    setErrorMsg(null);
    try {
      // Using a reliable sample video from Google Storage
      const sampleUrl = "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
      const response = await fetch(sampleUrl);
      if (!response.ok) throw new Error("Failed to fetch sample video");
      const blob = await response.blob();
      
      // The sample blob might lose its type prop depending on fetch implementation in some browsers, 
      // so we create a new one with correct type to be safe
      const mp4Blob = new Blob([blob], { type: 'video/mp4' });
      handleRecordingComplete(mp4Blob);
    } catch (err) {
      console.error(err);
      setErrorMsg("Could not load sample video. Please check your internet connection.");
      setAppState(AppState.IDLE);
      setIsProcessing(false);
    }
  };

  // Render Logic
  
  if (appState === AppState.IDLE) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="max-w-4xl w-full text-center space-y-12">
          <div className="space-y-4 animate-in slide-in-from-bottom-10 fade-in duration-700">
             <div className="inline-flex items-center justify-center p-3 bg-indigo-500/10 rounded-2xl mb-4 ring-1 ring-indigo-500/30">
               <Video className="w-8 h-8 text-indigo-400" />
               <Sparkles className="w-5 h-5 text-yellow-400 ml-2" />
             </div>
             <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-white to-indigo-200 tracking-tight">
               ScriptSync
             </h1>
             <p className="text-xl text-slate-400 max-w-2xl mx-auto">
               Record your meetings. Edit the video by editing the text. 
               <br/>Instantly summarized by Gemini.
             </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
             {[
               { icon: Mic, title: "Record", desc: "Capture high-quality video & audio directly in browser" },
               { icon: FileEdit, title: "Text-Based Editing", desc: "Remove video segments simply by deleting text" },
               { icon: Sparkles, title: "AI Summary", desc: "Get action items and executive summaries instantly" }
             ].map((feat, i) => (
               <div key={i} className="p-6 rounded-2xl bg-slate-800/40 border border-slate-700 hover:bg-slate-800 transition-colors text-left">
                  <feat.icon className="w-8 h-8 text-indigo-400 mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">{feat.title}</h3>
                  <p className="text-slate-400 text-sm">{feat.desc}</p>
               </div>
             ))}
          </div>

          <div className="pt-8 flex flex-col items-center gap-4">
            <div className="flex flex-col md:flex-row gap-4 w-full justify-center">
              {/* Record Button */}
              <button 
                onClick={() => setAppState(AppState.RECORDING)}
                className="group relative px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full font-bold text-lg shadow-xl shadow-indigo-900/30 transition-all hover:scale-105 min-w-[200px]"
              >
                <span className="flex items-center justify-center gap-2">
                  <PlayCircle className="w-5 h-5" /> Start Recording
                </span>
                <div className="absolute inset-0 rounded-full ring-2 ring-white/20 group-hover:ring-white/40 transition-all" />
              </button>

              {/* Upload Button */}
              <button 
                onClick={handleUploadClick}
                className="group relative px-8 py-4 bg-slate-700 hover:bg-slate-600 text-white rounded-full font-bold text-lg shadow-xl shadow-black/20 transition-all hover:scale-105 min-w-[200px]"
              >
                <span className="flex items-center justify-center gap-2">
                  <Upload className="w-5 h-5" /> Upload Video
                </span>
              </button>

               {/* Sample Button */}
               <button 
                onClick={handleSampleClick}
                className="group relative px-8 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-full font-medium text-lg border border-slate-700 hover:border-slate-600 transition-all hover:scale-105 min-w-[200px]"
              >
                <span className="flex items-center justify-center gap-2">
                  <Film className="w-5 h-5" /> Try Sample
                </span>
              </button>
            </div>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="video/*" 
              onChange={handleFileChange}
            />

            {errorMsg && (
              <p className="mt-4 text-red-400 bg-red-900/20 px-4 py-2 rounded-lg inline-block animate-in fade-in slide-in-from-top-2">
                {errorMsg}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (appState === AppState.RECORDING) {
    return (
      <div className="h-screen w-full bg-slate-900">
        <Recorder 
          onRecordingComplete={handleRecordingComplete} 
          onCancel={() => setAppState(AppState.IDLE)} 
        />
      </div>
    );
  }

  if (appState === AppState.PROCESSING) {
    return (
      <div className="h-screen w-full bg-slate-900 flex flex-col items-center justify-center space-y-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-indigo-400 animate-pulse" />
          </div>
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-white">Transcribing Meeting...</h2>
          <p className="text-slate-400">Gemini is listening and organizing your content.</p>
        </div>
      </div>
    );
  }

  if (appState === AppState.EDITING && videoBlob) {
    return (
      <>
        <div className="h-screen w-full relative">
          <TranscriptEditor 
            videoBlob={videoBlob}
            initialSegments={segments}
            onGenerateSummary={handleGenerateSummary}
            onBack={() => {
              if (window.confirm("Go back to home? You will lose current session.")) {
                setAppState(AppState.IDLE);
                setVideoBlob(null);
                setSegments([]);
              }
            }}
          />
          
          {/* Summary Overlay */}
          {summaryData && (
            <SummaryView 
              data={summaryData} 
              onClose={() => setSummaryData(null)} 
            />
          )}

          {/* Loading Overlay for Summary */}
          {isProcessing && !summaryData && (
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
               <div className="bg-slate-900 p-6 rounded-xl border border-slate-700 flex flex-col items-center gap-4">
                 <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                 <p className="text-white font-medium">Generating Summary...</p>
               </div>
            </div>
          )}
        </div>
      </>
    );
  }

  return <div>Unknown State</div>;
}

export default App;