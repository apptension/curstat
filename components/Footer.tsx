import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full py-8 bg-[#050505] border-t border-zinc-900">
      <div className="max-w-7xl mx-auto px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-6">
          <div className="flex flex-col items-center md:items-start">
            <div className="text-white font-pixel text-2xl tracking-[0.2em] mb-1">CURSTAT</div>
            <div className="text-[9px] text-zinc-500 font-code uppercase tracking-[0.3em]">Advanced Neural Analytics // v1.2.0</div>
          </div>
          <div className="flex flex-col items-center md:items-end">
            <span className="text-[9px] text-zinc-500 font-code uppercase tracking-widest mb-1">System Status</span>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#42F272] animate-pulse"></div>
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">All Nodes Operational</span>
            </div>
          </div>
        </div>
        <div className="pt-6 border-t border-zinc-900 flex justify-center">
          <a
            href="https://apptension.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-500 text-sm font-code underline decoration-zinc-600 hover:decoration-[#42F272] underline-offset-2"
          >
            Made with ❤️ by Apptension
          </a>
        </div>
      </div>
    </footer>
  );
};
