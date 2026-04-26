import React from 'react';
import { Terminal, Shield, Cpu } from 'lucide-react';


export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-white/5 bg-black/60 backdrop-blur-md mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Logo / Brand */}
        <div className="flex items-center gap-2 text-cyan-500">
          <Terminal className="w-5 h-5" />
          <span className="font-black tracking-widest uppercase text-sm">TYTO.club</span>
        </div>
        
        {/* Copyright */}
        <p className="text-slate-500 text-xs text-center md:text-left font-medium">
          &copy; {currentYear} TYTO.club. Forged in Code. All rights reserved.
        </p>

        {/* Links / Navigation */}
        <div className="flex items-center gap-6 text-xs font-bold text-slate-400 uppercase tracking-wider">
          <a href="#" className="flex items-center gap-1.5 hover:text-cyan-400 transition-colors">
            <Cpu className="w-3.5 h-3.5" />
            <span>Systems</span>
          </a>
          <a href="#" className="flex items-center gap-1.5 hover:text-cyan-400 transition-colors">
            <Shield className="w-3.5 h-3.5" />
            <span>Protocol</span>
          </a>
        </div>

      </div>
    </footer>
  );
}
