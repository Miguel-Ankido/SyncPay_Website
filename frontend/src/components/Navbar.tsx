import React, { useState } from 'react';
import {
  Check,
  LayoutDashboard,
  LogIn,
  Menu,
  Smartphone,
  X,
} from 'lucide-react';
import type { ApkReleaseInfo } from '../lib/apkRelease';
import type { AuthUserProfile } from '../types/auth';

interface NavbarProps {
  onOpenWaitlist: () => void;
  onOpenAuth: (mode?: 'LOGIN' | 'REGISTER') => void;
  onOpenDashboard: () => void;
  onApkDownloadStarted: () => void;
  releaseInfo: ApkReleaseInfo;
  user: AuthUserProfile | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenWaitlist,
  onOpenAuth,
  onOpenDashboard,
  onApkDownloadStarted,
  releaseInfo,
  user,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [downloadTriggered, setDownloadTriggered] = useState(false);

  const handleDownloadClick = () => {
    setDownloadTriggered(true);
    onApkDownloadStarted();
    window.setTimeout(() => setDownloadTriggered(false), 4500);
  };

  return (
    <nav className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#110619]/85 border-b border-deepPurple-border/50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <a href="#" className="flex items-center gap-3 group">
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-[#250d30] via-brandPurple to-neon rounded-2xl blur-sm opacity-60 group-hover:opacity-100 transition duration-300" />
            <img
              src="/logo.png"
              alt="SyncPay Logo"
              className="relative w-11 h-11 rounded-xl shadow-lg border border-brandPurple/40 object-contain bg-[#160820]"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Sync<span className="text-neon">Pay</span>
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#250d30] text-brandPurple-light border border-brandPurple/40">
                {releaseInfo.version}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400 hidden sm:block tracking-wide">
              SmartFinance Web &amp; Mobile
            </span>
          </div>
        </a>

        {/* Links Centrais (Desktop) */}
        <div className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-300">
          <a href="#features" className="hover:text-neon transition-colors duration-200">
            Recursos
          </a>
          <a href="#how-it-works" className="hover:text-neon transition-colors duration-200">
            Como Funciona
          </a>
          <a href="#pricing" className="hover:text-neon transition-colors duration-200">
            Planos
          </a>
          <a href="#security" className="hover:text-neon transition-colors duration-200">
            Segurança
          </a>
          <button
            type="button"
            onClick={onOpenWaitlist}
            className="hover:text-brandPurple-light transition-colors duration-200 flex items-center gap-1.5"
          >
            <span>Lista iOS</span>
            <span className="w-2 h-2 rounded-full bg-brandPurple animate-pulse" />
          </button>
        </div>

        {/* Botões Ação Rápida */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#250d30] hover:bg-[#371547] text-white border border-brandPurple/50 hover:border-neon/60 transition"
            >
              <LayoutDashboard className="w-4 h-4 text-neon" />
              <span>Acessar Painel</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('LOGIN')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#250d30] hover:bg-[#371547] text-slate-100 border border-brandPurple/50 hover:border-neon/60 transition"
            >
              <LogIn className="w-4 h-4 text-neon" />
              <span>Entrar / Web App</span>
            </button>
          )}

          {/* Download direto sem target=_blank para evitar pop-up blocker no mobile */}
          <a
            href={releaseInfo.apkUrl}
            download="SyncPay.apk"
            onClick={handleDownloadClick}
            className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-neon text-slate-950 hover:bg-neon-hover hover:shadow-neon transition-all duration-300 active:scale-95"
          >
            {downloadTriggered ? (
              <>
                <Check className="w-4 h-4" />
                <span>Iniciado...</span>
              </>
            ) : (
              <>
                <Smartphone className="w-4 h-4" />
                <span>Baixar APK</span>
              </>
            )}
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Abrir menu"
            className="lg:hidden p-2.5 rounded-xl bg-[#250d30]/80 border border-brandPurple/30 text-slate-200 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-deepPurple-border/50 bg-[#14081d] px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2 text-sm font-semibold text-slate-200">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-white/5"
            >
              Como Funciona
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-white/5"
            >
              Recursos
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-white/5"
            >
              Planos &amp; Preços
            </a>
            <a
              href="#security"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-white/5"
            >
              Segurança
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWaitlist();
              }}
              className="px-3 py-2 rounded-xl hover:bg-white/5 text-left flex items-center justify-between text-brandPurple-light"
            >
              <span>Lista de Espera iOS</span>
              <span className="w-2 h-2 rounded-full bg-brandPurple animate-pulse" />
            </button>
          </div>

          <div className="pt-2 border-t border-white/10">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDashboard();
                }}
                className="w-full py-3 rounded-xl font-bold bg-[#250d30] border border-brandPurple/50 text-white flex items-center justify-center gap-2 text-sm"
              >
                <LayoutDashboard className="w-4 h-4 text-neon" />
                <span>Acessar Meu Painel ({user.name.split(' ')[0]})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('LOGIN');
                }}
                className="w-full py-3 rounded-xl font-bold bg-[#250d30] border border-brandPurple/50 text-white flex items-center justify-center gap-2 text-sm"
              >
                <LogIn className="w-4 h-4 text-neon" />
                <span>Entrar / Acessar Painel Web</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
