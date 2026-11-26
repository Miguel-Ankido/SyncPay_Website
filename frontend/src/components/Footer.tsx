import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#09040e] border-t border-deepPurple-border/40 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="SyncPay" className="w-8 h-8 rounded-lg object-contain bg-[#250d30] p-0.5" />
            <span className="text-lg font-black text-white">
              Sync<span className="text-neon">Pay</span>
            </span>
            <span className="text-xs text-slate-400 font-medium ml-1">
              • Gestão Financeira Inteligente
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-neon transition">
              Funcionalidades
            </a>
            <a href="#how-it-works" className="hover:text-neon transition">
              Como Funciona
            </a>
            <a href="#security" className="hover:text-neon transition">
              Segurança
            </a>
            <a
              href="https://github.com/Miguel-Ankido/SmartFinance"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition flex items-center gap-1.5"
            >
              <span>GitHub</span>
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
            </a>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            © 2026 SyncPay. Todos os direitos reservados.
          </div>
        </div>
      </div>
    </footer>
  );
};
