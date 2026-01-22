import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Upload, Terminal, ShieldCheck, PlayCircle, ExternalLink, Lock } from 'lucide-react';

interface FileUploaderProps {
  onFileLoaded: (content: string) => void;
  onDemoLoad?: () => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileLoaded, onDemoLoad }) => {
  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result;
        if (typeof text === 'string') {
          onFileLoaded(text);
        }
      };
      reader.readAsText(file);
    }
  }, [onFileLoaded]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#030303] relative overflow-y-auto select-none p-4">
        {/* Subtle radial gradient for depth */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/20 via-[#030303] to-[#030303] pointer-events-none"></div>

        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="z-10 w-full max-w-md my-8 md:my-0"
        >
            <div className="text-center mb-10">
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="flex items-center justify-center gap-2 mb-2 text-zinc-400 text-xs tracking-[0.5em]"
                >
                    <Terminal size={12} /> SYSTEM_READY
                </motion.div>
                <h1 className="text-5xl md:text-6xl font-bold tracking-tighter text-white mb-2 font-pixel">CURSTAT</h1>
                <div className="h-px w-16 bg-zinc-800 mx-auto my-4"></div>
                <p className="text-sm text-zinc-400 font-mono tracking-widest uppercase">
                    Stats Visualizer for Cursor IDE
                </p>
            </div>

            <motion.div 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group relative cursor-pointer mb-6"
            >
                <label className="relative flex flex-col items-center justify-center h-40 border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900/50 hover:border-zinc-600 transition-all duration-300 rounded-sm cursor-pointer overflow-hidden shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-br from-transparent to-zinc-900/50 pointer-events-none"></div>
                    
                    <div className="flex flex-col items-center justify-center pt-5 pb-6 z-10">
                        <Upload className="w-8 h-8 mb-4 text-zinc-400 group-hover:text-zinc-200 transition-colors" />
                        <p className="mb-2 text-xs text-zinc-300 font-mono uppercase tracking-wider">
                            <span className="text-white font-bold border-b border-zinc-700 pb-0.5 group-hover:border-zinc-500">Initialize Data Stream</span>
                        </p>
                        <p className="text-[9px] text-zinc-500 font-mono mt-2">SUPPORTED FORMAT: .CSV</p>
                    </div>
                    <input type="file" className="hidden" accept=".csv" onChange={handleFileChange} />
                </label>
            </motion.div>

            <div className="space-y-4">
                <div className="bg-zinc-900/20 border border-zinc-900/50 p-6 rounded-sm text-left">
                    <h3 className="text-zinc-300 text-[10px] font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                        <ShieldCheck size={12} className="text-emerald-500"/> Protocol: Secure Extraction
                    </h3>
                    <ol className="list-decimal list-inside text-[10px] text-zinc-400 font-mono leading-relaxed space-y-1">
                        <li>Navigate to <a href="https://cursor.com/dashboard?tab=usage" target="_blank" rel="noreferrer" className="text-zinc-300 hover:text-white underline">Cursor Dashboard &gt; Usage</a></li>
                        <li>Scroll down to the Usage Log table</li>
                        <li>Click "Export CSV" on the right side</li>
                        <li>Upload the file above</li>
                    </ol>
                    <div className="mt-4 pt-3 border-t border-zinc-800/50 text-[9px] text-zinc-500 flex items-start gap-2">
                         <Lock size={10} className="shrink-0 mt-0.5" />
                         <span>Local Processing Only. Your data never leaves this browser session.</span>
                    </div>
                </div>

                {onDemoLoad && (
                    <button 
                        onClick={onDemoLoad}
                        className="w-full py-3 flex items-center justify-center gap-2 text-[10px] uppercase font-bold tracking-widest text-zinc-500 hover:text-emerald-500 hover:bg-zinc-900/40 border border-transparent hover:border-zinc-800 transition-all rounded-sm"
                    >
                        <PlayCircle size={14} /> Preview with Mock Data
                    </button>
                )}
            </div>
        </motion.div>
    </div>
  );
};