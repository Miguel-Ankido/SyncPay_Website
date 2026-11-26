import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  HelpCircle,
  LayoutDashboard,
  LogIn,
} from 'lucide-react';
import type { ApkReleaseInfo } from '../lib/apkRelease';
import type { AuthUserProfile } from '../types/auth';

interface HeroProps {
  onOpenWaitlist: () => void;
  onOpenAuth: (mode?: 'LOGIN' | 'REGISTER') => void;
  onOpenDashboard: () => void;
  onApkDownloadStarted: () => void;
  onOpenDownloadHelp: () => void;
  releaseInfo: ApkReleaseInfo;
  user: AuthUserProfile | null;
}

export const Hero: React.FC<HeroProps> = ({
  onOpenWaitlist,
  onOpenAuth,
  onOpenDashboard,
  onApkDownloadStarted,
  onOpenDownloadHelp,
  releaseInfo,
  user,
}) => {
  const [downloadStarted, setDownloadStarted] = useState(false);

  const handleDownloadClick = () => {
    setDownloadStarted(true);
    onApkDownloadStarted();
    window.setTimeout(() => setDownloadStarted(false), 6000);
  };

  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
      {/* Background Glow Orbs em Roxo Escuro (#250d30) & Verde Néon (#A3E635) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] bg-[#250d30]/90 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/4 w-[400px] h-[400px] bg-brandPurple/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 w-[320px] h-[320px] bg-neon/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col items-center text-center">
          {/* Badge Topo */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#250d30]/85 border border-brandPurple/40 shadow-inner mb-8">
            <span className="flex h-2 w-2 rounded-full bg-neon animate-ping" />
            <span className="text-xs sm:text-sm font-semibold text-slate-200">
              {releaseInfo.version} Android disponível • Agora também na Web
            </span>
          </div>

          {/* Logotipo Roxa Central em Destaque */}
          <div className="relative mb-8 group">
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#250d30] via-brandPurple to-neon rounded-3xl blur-xl opacity-50 group-hover:opacity-80 transition-all duration-700" />
            <div className="relative p-3 bg-[#1b0924] border-2 border-brandPurple/50 rounded-3xl shadow-purple-glow">
              <img
                src="/logo.png"
                alt="SyncPay Logo Oficial"
                className="w-28 h-28 sm:w-36 sm:h-36 object-contain rounded-2xl drop-shadow-2xl transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          </div>

          {/* Título Principal */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-tight max-w-4xl">
            A sua vida financeira, <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon via-[#bef264] to-brandPurple-light">
              automatizada.
            </span>
          </h1>

          {/* Subtítulo */}
          <p className="mt-6 text-base sm:text-xl text-slate-300 max-w-2xl leading-relaxed">
            Esqueça a tarefa chata de anotar cada gasto. O <strong className="text-white font-semibold">SyncPay</strong> intercepta notificações bancárias no Android e sincroniza tudo com o seu <strong className="text-neon font-semibold">Painel Financeiro Web</strong> em tempo real.
          </p>

          {/* Botões de Ação (CTAs) */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
            {/* CTA Primário: Download direto sem target=_blank para evitar bloqueio de pop-up */}
            <a
              href={releaseInfo.apkUrl}
              download="SyncPay.apk"
              onClick={handleDownloadClick}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl font-black text-slate-950 bg-neon hover:bg-neon-hover hover:shadow-neon hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 text-base"
            >
              {downloadStarted ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-slate-950" />
                  <span>Download iniciado!</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 text-slate-950" />
                  <span>Baixar para Android (.apk)</span>
                  <span className="text-[11px] bg-slate-950/15 px-2 py-0.5 rounded-md font-bold">
                    {releaseInfo.sizeFormatted}
                  </span>
                </>
              )}
            </a>

            {/* CTA Web App / Painel Financeiro */}
            {user ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl font-extrabold text-white bg-[#250d30] hover:bg-[#371547] border border-brandPurple/60 hover:border-neon transition-all duration-300 text-base shadow-purple-glow"
              >
                <LayoutDashboard className="w-5 h-5 text-neon" />
                <span>Acessar Meu Painel</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('LOGIN')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl font-extrabold text-white bg-[#250d30] hover:bg-[#371547] border border-brandPurple/60 hover:border-neon transition-all duration-300 text-base shadow-purple-glow"
              >
                <LogIn className="w-5 h-5 text-neon" />
                <span>Entrar / Painel Web</span>
              </button>
            )}

            {/* CTA Secundário: Lista de Espera iOS */}
            <button
              type="button"
              onClick={onOpenWaitlist}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl font-bold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/15 hover:border-brandPurple transition-all duration-300 text-base"
            >
              <svg className="w-5 h-5 fill-current text-slate-300" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 1.01-2.87-.96.04-2.11.64-2.77 1.41-.57.65-1.07 1.72-1.02 2.76 1.07.08 2.16-.54 2.78-1.3" />
              </svg>
              <span>Lista iOS</span>
            </button>
          </div>

          {/* Link discreto de Ajuda Mobile / Samsung S24 */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400">
            <button
              type="button"
              onClick={onOpenDownloadHelp}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-neon underline underline-offset-4 decoration-slate-600 hover:decoration-neon transition"
            >
              <HelpCircle className="w-3.5 h-3.5 text-brandPurple-light" />
              <span>Como instalar o APK no Samsung Galaxy / Android?</span>
            </button>
          </div>

          {/* Micro Provas Sociais / Indicadores */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm text-slate-400 font-medium">
            <div className="flex items-center gap-2">
              <span className="text-neon">✓</span> Sem anúncios ou assinaturas
            </div>
            <div className="flex items-center gap-2">
              <span className="text-brandPurple-light">🔒</span> Proteção FLAG_SECURE + RLS
            </div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-400">⚡</span> Sincronização App ↔ Web
            </div>
            {releaseInfo.downloadCount > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#250d30]/75 border border-brandPurple/40 text-slate-200">
                <span>📦</span>
                <span className="font-bold text-neon">{releaseInfo.downloadCount}</span> downloads realizados
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
