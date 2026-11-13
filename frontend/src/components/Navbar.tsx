import React from 'react';

interface NavbarProps {
  onOpenWaitlist: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenWaitlist }) => {
  return (
    <nav className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#0F172A]/85 border-b border-slate-800/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-brandPurple to-neon rounded-2xl blur-sm opacity-50 group-hover:opacity-100 transition duration-300"></div>
            <img 
              src="/logo.png" 
              alt="SyncPay Logo" 
              className="relative w-11 h-11 rounded-xl shadow-lg border border-brandPurple/30 object-contain bg-[#0a0e1a]" 
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-tight text-white">
                Sync<span className="text-neon">Pay</span>
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-brandPurple/20 text-brandPurple-light border border-brandPurple/40">
                v1.0
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400 hidden sm:block tracking-wide">
              SmartFinance Automation
            </span>
          </div>
        </div>

        {/* Links Centrais */}
        <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-300">
          <a href="#features" className="hover:text-neon transition-colors duration-200">
            Recursos
          </a>
          <a href="#how-it-works" className="hover:text-neon transition-colors duration-200">
            Como Funciona
          </a>
          <a href="#security" className="hover:text-neon transition-colors duration-200">
            Segurança
          </a>
          <button 
            onClick={onOpenWaitlist}
            className="hover:text-brandPurple-light transition-colors duration-200 flex items-center gap-1.5"
          >
            <span>Lista iOS</span>
            <span className="w-2 h-2 rounded-full bg-brandPurple animate-pulse"></span>
          </button>
        </div>

        {/* Botão Ação Rápida */}
        <div className="flex items-center gap-3">
          <a
            href="https://github.com/Miguel-Ankido/SmartFinance/releases/latest/download/SyncPay.apk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-neon text-slate-950 hover:bg-neon-hover hover:shadow-neon transition-all duration-300 transform active:scale-95"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.551 0 .9993.4482.9993.9993s-.4483.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993s-.4482.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5902 8.411 13.8559 8.125 12 8.125s-3.5902.286-5.1368.8247L4.8409 5.4467a.4161.4161 0 00-.5677-.1521.4157.4157 0 00-.152 5676l1.9972 3.4592C2.6889 11.1867.3438 14.6581.3438 18.7083h23.3124c0-4.0502-2.3451-7.5216-5.7744-9.3869" />
            </svg>
            <span>Baixar APK</span>
          </a>
        </div>

      </div>
    </nav>
  );
};
