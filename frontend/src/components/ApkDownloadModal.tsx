import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  detectMobileEnvironment,
  initiateSafeApkDownload,
  type ApkReleaseInfo,
} from '../lib/apkRelease';

interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  releaseInfo: ApkReleaseInfo;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({
  isOpen,
  onClose,
  releaseInfo,
}) => {
  if (!isOpen) return null;

  const mobileEnv = detectMobileEnvironment();

  const handleRetryDownload = () => {
    initiateSafeApkDownload(releaseInfo.apkUrl);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/40 shadow-deep-purple p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar guia de instalação"
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Cabeçalho de Status do Download */}
        <div className="flex items-start gap-4 pr-8">
          <div className="w-12 h-12 rounded-2xl bg-neon/15 border border-neon/40 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-6 h-6 text-neon" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neon">
              Download Iniciado ({releaseInfo.version} • {releaseInfo.sizeFormatted})
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5 tracking-tight">
              Instalando o SyncPay.apk
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              O navegador já iniciou o download no seu dispositivo. Acompanhe na barra de notificações do Android.
            </p>
          </div>
        </div>

        {/* Alerta especial se aberto em WebView (WhatsApp, Instagram, etc.) */}
        {mobileEnv.isInAppBrowser && (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-100 leading-relaxed">
              <strong className="block text-amber-300 font-bold mb-0.5">
                Navegador interno detectado ({mobileEnv.inAppAppName})
              </strong>
              Apps como Instagram e WhatsApp bloqueiam downloads de <code className="font-mono">.apk</code>.
              Se o arquivo não baixar, toque nos <strong>3 pontinhos (⋮)</strong> no canto superior e selecione{' '}
              <strong>&ldquo;Abrir no Chrome / Samsung Internet&rdquo;</strong>.
            </div>
          </div>
        )}

        {/* Botões de Fallback Direto */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleRetryDownload}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs sm:text-sm transition shadow-neon"
          >
            <Download className="w-4 h-4" />
            <span>Baixar Novamente</span>
          </button>

          <a
            href={releaseInfo.releasePageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#250d30] hover:bg-[#371547] border border-brandPurple/40 text-white font-bold text-xs sm:text-sm transition"
          >
            <ExternalLink className="w-4 h-4 text-brandPurple-light" />
            <span>Abrir Release GitHub</span>
          </a>
        </div>

        {/* Guia Rápido Android & Samsung Galaxy */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <Smartphone className="w-4 h-4 text-brandPurple-light" />
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
              Guia Rápido Android {mobileEnv.isSamsung ? '(Samsung Galaxy / One UI)' : '(Samsung S24 e Android 14+)'}
            </h4>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
              <span className="font-bold text-neon block mb-0.5">
                1. Aviso &ldquo;O arquivo pode ser nocivo&rdquo;
              </span>
              Como o app é distribuído fora da Play Store, o navegador exibe esse aviso padrão. Toque em{' '}
              <strong className="text-white">&ldquo;Fazer o download mesmo assim&rdquo;</strong>.
            </div>

            <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
              <span className="font-bold text-brandPurple-light block mb-0.5">
                2. Samsung Galaxy S24 / One UI 6+ (Bloqueador Automático)
              </span>
              Se aparecer <em>&ldquo;App bloqueado por segurança / Bloqueador Automático&rdquo;</em>, abra{' '}
              <strong className="text-white">
                Configurações &rsaquo; Segurança e privacidade &rsaquo; Bloqueador automático
              </strong>
              , desative-o momentaneamente para instalar e reative em seguida.
            </div>

            <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
              <span className="font-bold text-emerald-400 block mb-0.5">
                3. Permissão &ldquo;Fontes desconhecidas&rdquo; e Play Protect
              </span>
              Ao abrir o <code className="font-mono text-white">SyncPay.apk</code>, permita a instalação pelo navegador/Meus
              Arquivos. Caso o Play Protect pergunte, toque em{' '}
              <strong className="text-white">&ldquo;Mais detalhes &rsaquo; Instalar assim mesmo&rdquo;</strong>.
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 text-[11px] text-slate-400 bg-white/5 px-3 py-2 rounded-xl border border-white/5">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-neon flex-shrink-0" />
              Código-fonte auditável e público no GitHub
            </span>
            <span className="font-mono text-slate-300">ARM64 / Universal</span>
          </div>
        </div>
      </div>
    </div>
  );
};
