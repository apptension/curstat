import React from 'react';
import { Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full py-6 text-center text-zinc-500 text-sm font-code mt-auto border-t border-zinc-900/50">
      <p className="flex items-center justify-center gap-2">
        Created with <Heart className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" /> by{' '}
        <a 
          href="https://www.apptension.com" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-zinc-400 hover:text-white transition-colors underline decoration-zinc-800 underline-offset-4 hover:decoration-white"
        >
          Apptension
        </a>
      </p>
    </footer>
  );
};
