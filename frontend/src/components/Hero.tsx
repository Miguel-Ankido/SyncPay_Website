import React from 'react';

interface HeroProps {
  onOpenWaitlist: () => void;
  downloadCount?: number;
}

export const Hero: React.FC<HeroProps> = ({ onOpenWaitlist, downloadCount = 0 }) => {
  return (
    <section className="relative overflow-hidden pt-12 pb-24 md:pt-20 md:pb-32">
      {/* Background Glow Orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-brandPurple/20 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute top-1/3 left-1/3 w-[350px] h-[350px] bg-neon/15 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col items-center text-center">
          
          {/* Badge Topo */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-slate-700/80 shadow-inner mb-8">
            <span className="flex h-2 w-2 rounded-full bg-neon animate-ping"></span>
            <span className="text-xs sm:text-sm font-semibold text-slate-300">
              Versão 1.0 Android disponível para download direto
            </span>
          </div>

          {/* Logotipo Roxa Central em Destaque */}
          <div className="relative mb-8 group">
            <div className="absolute -inset-4 bg-gradient-to-tr from-brandPurple via-purple-500 to-neon rounded-3xl blur-xl opacity-40 group-hover:opacity-75 transition-all duration-700"></div>
            <div className="relative p-3 bg-[#0c1222] border-2 border-brandPurple/40 rounded-3xl shadow-purple-glow">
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
            Esqueça a tarefa chata de anotar cada gasto. O <strong className="text-white font-semibold">SyncPay</strong> intercepta as notificações dos seus bancos em tempo real, organiza suas finanças por categorias e avisa você na hora.
          </p>

          {/* Botões de Ação (CTAs) */}
          <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            {/* CTA Primário: Verde Neon com link direto para Release do GitHub */}
            <a
              href="https://github.com/Miguel-Ankido/SmartFinance/releases/latest/download/SyncPay.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black text-slate-950 bg-neon hover:bg-neon-hover hover:shadow-neon hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 text-base group text-decoration-none"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.551 0 .9993.4482.9993.9993s-.4483.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993s-.4482.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5902 8.411 13.8559 8.125 12 8.125s-3.5902.286-5.1368.8247L4.8409 5.4467a.4161.4161 0 00-.5677-.1521.4157.4157 0 00-.152 5676l1.9972 3.4592C2.6889 11.1867.3438 14.6581.3438 18.7083h23.3124c0-4.0502-2.3451-7.5216-5.7744-9.3869" />
              </svg>
              <span>Baixar para Android (.apk)</span>
              <span className="text-xs bg-slate-950/20 px-2 py-0.5 rounded-md font-bold">Grátis</span>
            </a>

            {/* CTA Secundário: Lista de Espera iOS */}
            <button
              onClick={onOpenWaitlist}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-bold text-white bg-slate-800/90 hover:bg-slate-700 border border-slate-700 hover:border-brandPurple transition-all duration-300 text-base"
            >
              <svg className="w-5 h-5 fill-current text-slate-300" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 1.01-2.87-.96.04-2.11.64-2.77 1.41-.57.65-1.07 1.72-1.02 2.76 1.07.08 2.16-.54 2.78-1.3" />
              </svg>
              <span>Lista de Espera iOS</span>
            </button>
          </div>

          {/* Micro Provas Sociais / Indicadores */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm text-slate-400 font-medium">
            <div className="flex items-center gap-2">
              <span className="text-neon">✓</span> Sem anúncios ou assinaturas
            </div>
            <div className="flex items-center gap-2">
              <span className="text-brandPurple-light">🔒</span> Proteção FLAG_SECURE
            </div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-400">⚡</span> Sincronização Supabase
            </div>
            {downloadCount > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300">
                <span>📦</span>
                <span className="font-bold text-white">{downloadCount}</span> downloads realizados
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
};
