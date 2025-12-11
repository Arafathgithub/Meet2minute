import React, { useRef, useState, useEffect } from 'react';

interface RecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  onCancel: () => void;
}

const Recorder: React.FC<RecorderProps> = ({ onRecordingComplete, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    // Start camera on mount
    const startCamera = async () => {
      try {
        const userStream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: true 
        });
        setStream(userStream);
        if (videoRef.current) {
          videoRef.current.srcObject = userStream;
        }
      } catch (err) {
        console.error("Error accessing media devices:", err);
        alert("Could not access camera/microphone. Please check permissions.");
        onCancel();
      }
    };

    startCamera();

    return () => {
      // Cleanup stream
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []); // Empty dependency array -> run once on mount

  const startRecording = () => {
    if (!stream) return;

    const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
    mediaRecorderRef.current = mediaRecorder;
    chunksRef.current = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      onRecordingComplete(blob);
    };

    mediaRecorder.start();
    setIsRecording(true);
    
    // Timer
    setRecordingTime(0);
    timerRef.current = window.setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-slate-900 p-4">
      <div className="relative w-full max-w-4xl aspect-video bg-black rounded-lg overflow-hidden shadow-2xl border border-slate-700">
        <video 
          ref={videoRef} 
          autoPlay 
          muted 
          className="w-full h-full object-cover transform scale-x-[-1]" // Mirror effect
        />
        
        {/* Overlay UI */}
        <div className="absolute top-4 right-4 bg-black/60 px-3 py-1 rounded-full text-white font-mono text-sm">
          {isRecording ? (
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
              REC {formatTime(recordingTime)}
            </span>
          ) : (
            <span className="text-slate-300">Ready</span>
          )}
        </div>
      </div>

      <div className="mt-8 flex gap-4">
        {!isRecording ? (
          <>
             <button 
              onClick={onCancel}
              className="px-6 py-3 rounded-full bg-slate-700 hover:bg-slate-600 text-white font-medium transition-colors"
            >
              Back
            </button>
            <button 
              onClick={startRecording}
              className="px-8 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg shadow-red-900/20 transition-all transform hover:scale-105"
            >
              Start Recording
            </button>
          </>
        ) : (
          <button 
            onClick={stopRecording}
            className="px-8 py-3 rounded-full bg-slate-100 hover:bg-white text-slate-900 font-bold shadow-lg transition-all transform hover:scale-105 flex items-center gap-2"
          >
            <div className="w-4 h-4 bg-slate-900 rounded-sm"></div>
            Stop Recording
          </button>
        )}
      </div>
      
      <p className="mt-6 text-slate-500 text-sm max-w-md text-center">
        Ensure you are in a well-lit environment and your microphone is clear. 
        Gemini will transcribe your speech after recording.
      </p>
    </div>
  );
};

export default Recorder;
