import React, { useState, useRef, useEffect } from 'react';
import { TranscriptSegment, SafetyIssue } from '../types';
import { evaluateTranscriptSafety } from '../services/geminiService';
import { Play, Pause, Sparkles, ArrowRight, Trash2, Undo2, Search, Volume2, VolumeX, ZoomIn, ZoomOut, RotateCcw, User, Edit2, X, Check, ShieldAlert, Loader2, AlertTriangle } from 'lucide-react';

interface TranscriptEditorProps {
  videoBlob: Blob;
  initialSegments: TranscriptSegment[];
  onGenerateSummary: (segments: TranscriptSegment[]) => void;
  onBack: () => void;
}

const TranscriptEditor: React.FC<TranscriptEditorProps> = ({ 
  videoBlob, 
  initialSegments, 
  onGenerateSummary,
  onBack
}) => {
  const [segments, setSegments] = useState<TranscriptSegment[]>(initialSegments);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isEvaluatingSafety, setIsEvaluatingSafety] = useState(false);
  const [safetyIssues, setSafetyIssues] = useState<SafetyIssue[]>([]);
  
  // Speaker Renaming State
  const [renamingSpeaker, setRenamingSpeaker] = useState<string | null>(null);
  const [newSpeakerName, setNewSpeakerName] = useState("");
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(videoBlob);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoBlob]);

  // Derived active segment
  const activeSegmentId = segments.find(s => currentTime >= s.start && currentTime < s.end)?.id;

  // Auto-scroll to active segment
  useEffect(() => {
    if (activeSegmentId && isPlaying && scrollContainerRef.current) {
      const element = document.getElementById(`segment-${activeSegmentId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeSegmentId, isPlaying]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    
    const time = videoRef.current.currentTime;
    setCurrentTime(time);

    const currentSegment = segments.find(s => time >= s.start && time < s.end);
    
    if (currentSegment && currentSegment.isDeleted) {
      const nextActiveSegment = segments.find(s => s.start >= currentSegment.end && !s.isDeleted);
      
      if (nextActiveSegment) {
        videoRef.current.currentTime = nextActiveSegment.start;
      } else {
        const lastActive = segments.filter(s => !s.isDeleted).pop();
        if (lastActive && time > lastActive.end) {
             videoRef.current.pause();
             setIsPlaying(false);
        } else {
            videoRef.current.currentTime = videoRef.current.duration;
        }
      }
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (newVol > 0 && isMuted) setIsMuted(false);
    if (newVol === 0) setIsMuted(true);
  };

  const toggleSegmentStatus = (id: string) => {
    setSegments(prev => prev.map(s => 
      s.id === id ? { ...s, isDeleted: !s.isDeleted } : s
    ));
  };

  const seekTo = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      if (!isPlaying) {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || !videoRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newTime = percentage * videoRef.current.duration;
    seekTo(newTime);
  };

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    setZoom(prev => Math.min(prev + 0.5, 3));
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    setZoom(prev => Math.max(prev - 0.5, 1));
  };

  const handleResetZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    setZoom(1);
  };

  const handleSafetyCheck = async () => {
    setIsEvaluatingSafety(true);
    setSafetyIssues([]);
    try {
      const result = await evaluateTranscriptSafety(segments);
      setSafetyIssues(result.issues);
      if (result.issues.length === 0) {
        alert("No safety issues or PII detected.");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to evaluate transcript safety.");
    } finally {
      setIsEvaluatingSafety(false);
    }
  };

  // Speaker Renaming
  const initiateRename = (currentName: string) => {
    setRenamingSpeaker(currentName);
    setNewSpeakerName(currentName);
  };

  const confirmRename = () => {
    if (renamingSpeaker && newSpeakerName.trim()) {
      setSegments(prev => prev.map(s => 
        s.speaker === renamingSpeaker ? { ...s, speaker: newSpeakerName.trim() } : s
      ));
      setRenamingSpeaker(null);
      setNewSpeakerName("");
    }
  };

  const cancelRename = () => {
    setRenamingSpeaker(null);
    setNewSpeakerName("");
  };

  // Helper to generate consistent color for speaker
  const getSpeakerColor = (name: string) => {
    const colors = [
      'text-red-400 bg-red-400/10 border-red-400/20',
      'text-orange-400 bg-orange-400/10 border-orange-400/20',
      'text-amber-400 bg-amber-400/10 border-amber-400/20',
      'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
      'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
      'text-sky-400 bg-sky-400/10 border-sky-400/20',
      'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
      'text-fuchsia-400 bg-fuchsia-400/10 border-fuchsia-400/20',
      'text-pink-400 bg-pink-400/10 border-pink-400/20',
      'text-rose-400 bg-rose-400/10 border-rose-400/20',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const activeDuration = segments.reduce((acc, s) => acc + (s.isDeleted ? 0 : (s.end - s.start)), 0);
  const totalDuration = videoRef.current?.duration || 1;
  const progressPercentage = (currentTime / totalDuration) * 100;

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => 
      regex.test(part) ? (
        <span key={i} className="bg-yellow-500/40 text-yellow-200 rounded px-0.5 font-medium shadow-sm border border-yellow-500/20">
          {part}
        </span>
      ) : part
    );
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-full flex flex-col bg-slate-900 text-slate-100">
      {/* Header with Z-Index and Back Button Styling */}
      <header className="h-16 border-b border-slate-700 flex items-center justify-between px-6 bg-slate-800/80 backdrop-blur-md z-30 relative shrink-0">
        <div className="flex items-center gap-4">
          <button 
            type="button"
            onClick={onBack} 
            className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-full transition-all"
            aria-label="Go Back"
          >
            <ArrowRight className="rotate-180 w-5 h-5" />
          </button>
          <h1 className="font-semibold text-lg">Edit Session</h1>
          <span className="text-xs font-mono bg-slate-700 px-2 py-1 rounded text-slate-300">
            {activeDuration.toFixed(1)}s remaining
          </span>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleSafetyCheck}
            disabled={isEvaluatingSafety}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg ${
              safetyIssues.length > 0 
                ? 'bg-red-900/40 text-red-200 border border-red-500/50 hover:bg-red-900/60' 
                : 'bg-slate-700 hover:bg-slate-600 text-white'
            }`}
          >
            {isEvaluatingSafety ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldAlert className={`w-4 h-4 ${safetyIssues.length > 0 ? 'text-red-400' : 'text-slate-300'}`} />
            )}
            {isEvaluatingSafety ? 'Scanning...' : 'Safety Check'}
            {safetyIssues.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 rounded-full">{safetyIssues.length}</span>}
          </button>
          
          <button 
            onClick={() => onGenerateSummary(segments)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-900/20"
          >
            <Sparkles className="w-4 h-4" />
            AI Summary
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Video Player */}
        <div className="w-1/2 bg-black flex flex-col relative border-r border-slate-800">
          <div className="flex-1 relative flex items-center justify-center bg-black group/video overflow-hidden">
            {videoUrl && (
              <video 
                ref={videoRef}
                src={videoUrl}
                className="max-w-full max-h-full transition-transform duration-200 ease-out"
                style={{ transform: `scale(${zoom})` }}
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => setIsPlaying(false)}
                onClick={togglePlay}
              />
            )}
            
            {!isPlaying && (
              <div 
                className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer hover:bg-black/10 transition-colors z-10"
                onClick={togglePlay}
              >
                <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 shadow-xl scale-95 hover:scale-100 transition-transform">
                   <Play className="w-8 h-8 fill-white text-white ml-1" />
                </div>
              </div>
            )}

            <div className="absolute top-4 right-4 flex flex-col gap-2 z-20 opacity-0 group-hover/video:opacity-100 transition-opacity duration-200">
              <div className="bg-slate-900/80 backdrop-blur border border-slate-700 rounded-lg p-1.5 flex flex-col gap-1 shadow-lg">
                <button onClick={handleZoomIn} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"><ZoomIn className="w-4 h-4" /></button>
                <button onClick={handleZoomOut} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"><ZoomOut className="w-4 h-4" /></button>
                {zoom > 1 && (
                    <button onClick={handleResetZoom} className="p-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/30 rounded transition-colors border-t border-slate-700 mt-1"><RotateCcw className="w-4 h-4" /></button>
                )}
              </div>
            </div>
          </div>

          <div className="h-16 bg-slate-900 border-t border-slate-800 flex items-center px-4 gap-4 z-20 select-none">
            <button onClick={togglePlay} className="text-white hover:text-indigo-400 transition-colors p-2 rounded-full hover:bg-slate-800">
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>

            <div className="flex items-center gap-2 group/volume relative w-8 hover:w-32 transition-all duration-300 mr-2">
               <button onClick={toggleMute} className="text-slate-300 hover:text-white">
                 {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
               </button>
               <input 
                 type="range"
                 min="0"
                 max="1"
                 step="0.05"
                 value={isMuted ? 0 : volume}
                 onChange={handleVolumeChange}
                 className="absolute left-8 w-24 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer opacity-0 group-hover/volume:opacity-100 transition-opacity"
               />
            </div>

            <div className="text-xs font-mono text-slate-400 min-w-[80px]">
              {formatTime(currentTime)} / {formatTime(videoRef.current?.duration || 0)}
            </div>
            
            <div 
              ref={timelineRef}
              className="flex-1 h-8 flex items-center relative cursor-pointer group/timeline"
              onClick={handleTimelineClick}
            >
               <div className="absolute left-0 right-0 h-2 bg-slate-800 rounded-full overflow-hidden flex w-full">
                  {segments.map((seg) => {
                    const width = ((seg.end - seg.start) / Math.max(totalDuration, 1)) * 100;
                    const isActive = activeSegmentId === seg.id;
                    const isMatch = searchQuery && seg.text.toLowerCase().includes(searchQuery.toLowerCase());
                    const isSafetyIssue = safetyIssues.some(issue => issue.segmentId === seg.id);
                    
                    return (
                      <div 
                        key={seg.id}
                        style={{ width: `${width}%` }}
                        className={`h-full border-r border-slate-900/20 ${
                          seg.isDeleted 
                              ? 'bg-red-900/40' 
                              : isSafetyIssue 
                                ? 'bg-red-500 animate-pulse'
                                : isMatch 
                                 ? 'bg-yellow-500/60' 
                                 : 'bg-slate-600'
                        }`}
                        title={`${seg.speaker}: ${seg.text}`}
                      />
                    )
                  })}
               </div>
               <div 
                  className="absolute top-1 bottom-1 w-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)] z-30 pointer-events-none transition-all duration-75"
                  style={{ left: `${progressPercentage}%` }}
               >
                 <div className="w-2.5 h-2.5 bg-white rounded-full absolute -top-1 -left-1 shadow-sm transform scale-0 group-hover/timeline:scale-100 transition-transform duration-100" />
               </div>
            </div>
          </div>
        </div>

        {/* Right: Transcript */}
        <div className="w-1/2 flex flex-col bg-slate-900 relative">
           <div className="p-4 border-b border-slate-800 bg-slate-800/30 space-y-3">
             <div className="relative">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
               <input 
                 type="text"
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 placeholder="Search transcript..."
                 className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-20 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-slate-600"
               />
               {searchQuery && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                      {segments.filter(s => s.text.toLowerCase().includes(searchQuery.toLowerCase())).length} matches
                  </div>
               )}
             </div>
             <p className="text-xs text-slate-500 flex justify-between items-center">
               <span>Click text to jump. <Trash2 className="inline w-3 h-3 text-red-400"/> removes segment.</span>
             </p>
           </div>
           
           <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4 scroll-smooth">
             {segments.map((seg, idx) => {
               const isActive = activeSegmentId === seg.id;
               const isMatch = searchQuery && seg.text.toLowerCase().includes(searchQuery.toLowerCase());
               const showSpeaker = idx === 0 || segments[idx - 1].speaker !== seg.speaker;
               const speakerColorClass = getSpeakerColor(seg.speaker);
               const safetyIssue = safetyIssues.find(issue => issue.segmentId === seg.id);
               
               return (
                 <div key={seg.id} className="flex flex-col gap-1">
                   {showSpeaker && (
                     <div className="flex items-center gap-2 mb-1 group/speaker">
                       <button
                         onClick={() => initiateRename(seg.speaker)}
                         className={`text-xs font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 transition-all ${speakerColorClass} hover:brightness-110 cursor-pointer`}
                       >
                         <User className="w-3 h-3" />
                         {seg.speaker}
                         <Edit2 className="w-3 h-3 opacity-0 group-hover/speaker:opacity-100 transition-opacity ml-1" />
                       </button>
                     </div>
                   )}
                   
                   <div 
                     id={`segment-${seg.id}`}
                     className={`group relative p-4 rounded-xl border transition-all duration-300 ml-2 ${
                       seg.isDeleted 
                         ? 'bg-slate-800/30 border-slate-800 opacity-50 grayscale' 
                         : isActive 
                           ? 'bg-indigo-900/30 border-l-4 border-l-sky-400 border-y-indigo-500/20 border-r-indigo-500/20 shadow-lg shadow-indigo-900/10 scale-[1.02]' 
                           : safetyIssue
                              ? 'bg-red-900/10 border-red-500/30'
                              : isMatch
                                 ? 'bg-slate-800/60 border-yellow-500/30' 
                                 : 'bg-slate-800/20 border-transparent hover:bg-slate-800/60 hover:border-slate-700'
                     }`}
                   >
                      {safetyIssue && !seg.isDeleted && (
                        <div className="absolute -top-3 right-4 z-10">
                          <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {safetyIssue.type}: {safetyIssue.severity}
                          </span>
                        </div>
                      )}

                      <span 
                        onClick={() => seekTo(seg.start)}
                        className={`absolute -left-12 top-5 text-[10px] font-mono cursor-pointer transition-colors w-10 text-right ${
                          isActive ? 'text-sky-400 font-bold' : 'text-slate-600 hover:text-indigo-400'
                        }`}
                      >
                        {seg.start.toFixed(1)}s
                      </span>

                      <div className="flex gap-4">
                         <p 
                           onClick={() => seekTo(seg.start)}
                           className={`flex-1 text-base leading-relaxed cursor-pointer outline-none transition-colors ${
                             seg.isDeleted 
                              ? 'line-through text-slate-500' 
                              : isActive 
                                  ? 'text-white font-medium' 
                                  : 'text-slate-300 group-hover:text-slate-200'
                           } ${safetyIssue && !seg.isDeleted ? 'text-red-100 decoration-red-500/50 underline decoration-wavy underline-offset-4' : ''}`}
                           title={safetyIssue ? `${safetyIssue.type}: ${safetyIssue.description}` : ''}
                         >
                           {highlightText(seg.text, searchQuery)}
                         </p>

                         <button
                           onClick={(e) => {
                             e.stopPropagation();
                             toggleSegmentStatus(seg.id);
                           }}
                           className={`h-8 w-8 flex-shrink-0 flex items-center justify-center rounded-full transition-all duration-200 ${
                             seg.isDeleted 
                               ? 'bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20' 
                               : 'text-slate-600 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-red-500/10'
                           }`}
                           title={seg.isDeleted ? "Restore" : "Remove from video"}
                         >
                           {seg.isDeleted ? <Undo2 className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                         </button>
                      </div>
                   </div>
                 </div>
               );
             })}
             <div className="h-40" />
           </div>
           
           {/* Rename Dialog Overlay */}
           {renamingSpeaker && (
             <div className="absolute top-20 left-1/2 -translate-x-1/2 w-64 bg-slate-800 border border-slate-600 rounded-xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-200">
                <h3 className="text-sm font-semibold text-white mb-2">Rename Speaker</h3>
                <input 
                  type="text" 
                  value={newSpeakerName}
                  onChange={(e) => setNewSpeakerName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white mb-3 focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <button onClick={cancelRename} className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                  <button onClick={confirmRename} className="p-1.5 bg-indigo-600 hover:bg-indigo-500 rounded text-white transition-colors">
                    <Check className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-2">
                  Updates all occurrences of "{renamingSpeaker}".
                </p>
             </div>
           )}

        </div>
      </div>
    </div>
  );
};

export default TranscriptEditor;
