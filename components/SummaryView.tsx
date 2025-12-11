import React from 'react';
import { SummaryResult } from '../types';
import { CheckCircle2, Copy, X, Mail } from 'lucide-react';

interface SummaryViewProps {
  data: SummaryResult;
  onClose: () => void;
}

const SummaryView: React.FC<SummaryViewProps> = ({ data, onClose }) => {
  
  const generateTextContent = () => {
     const actionItemsText = data.actionItems.length > 0 
      ? data.actionItems.map(i => `- ${i}`).join('\n')
      : 'No specific action items detected.';

     return `MEETING SUMMARY\n\n${data.summary}\n\nKEY ACTION ITEMS\n${actionItemsText}`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateTextContent());
    alert("Copied to clipboard!");
  };

  const handleEmail = () => {
    const subject = encodeURIComponent("Meeting Summary & Action Items");
    const body = encodeURIComponent(generateTextContent());
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <span className="text-indigo-400">✨</span> Meeting Intelligence
          </h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-8">
          
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Executive Summary</h3>
            <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
              <p className="text-slate-200 leading-relaxed text-sm md:text-base">
                {data.summary}
              </p>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Key Action Items</h3>
            <div className="space-y-3">
              {data.actionItems.length > 0 ? (
                data.actionItems.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 group">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <p className="text-slate-300 text-sm md:text-base group-hover:text-slate-100 transition-colors">
                      {item}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 italic">No specific action items detected.</p>
              )}
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-800/30 flex justify-end gap-3">
           <button 
             onClick={handleEmail}
             className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-colors border border-slate-600 hover:border-slate-500"
          >
            <Mail className="w-4 h-4" /> Share via Email
          </button>
          <button 
             onClick={handleCopy}
             className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-colors border border-slate-600 hover:border-slate-500"
          >
            <Copy className="w-4 h-4" /> Copy Text
          </button>
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default SummaryView;