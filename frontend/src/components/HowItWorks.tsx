import React from 'react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Baixe e Instale o APK',
      subtitle: 'Instalação direta e sem burocracia',
      description:
        'Faça o download do ficheiro de instalação (.apk) diretamente desta página. O SyncPay é leve, rápido e não requer que você vincule credenciais ou senhas de banco.',
      icon: (
        <svg className="w-8 h-8 text-neon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
      ),
      tag: 'Download Seguro',
    },
    {
      step: '02',
      title: 'Selecione os seus Bancos',
      subtitle: 'Permissão nativa em 2º plano',
      description:
        'No primeiro acesso (Onboarding), conceda permissão de leitura de notificações e escolha quais instituições monitorar (Nubank, PicPay, Banco Inter, Itaú, etc.).',
      icon: (
        <svg className="w-8 h-8 text-brandPurple-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      tag: 'Privacidade 100%',
    },
    {
      step: '03',
      title: 'Mágica Automática & Controle',
      subtitle: 'Cada gasto registrado em milissegundos',
      description:
        'Ao passar o cartão ou transferir via Pix, a notificação é lida, a despesa é categorizada e seus limites mensais são atualizados. O SyncPay te avisa com uma notificação própria.',
      icon: (
        <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      tag: 'Zero Trabalho Manual',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 relative bg-[#0F172A] border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Cabeçalho */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-brandPurple-light">
            Passo a Passo Simples
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mt-3">
            Como o SyncPay funciona?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-300">
            Três etapas rápidas para automatizar 100% da sua gestão financeira pessoal.
          </p>
        </div>

        {/* Linha dos Passos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, index) => (
            <div
              key={index}
              className="relative p-8 rounded-3xl bg-[#141E33] border border-slate-700/70 hover:border-neon transition-all duration-300 group flex flex-col justify-between"
            >
              <div>
                {/* Cabeçalho do Card com Número e Ícone */}
                <div className="flex items-center justify-between mb-6">
                  <span className="text-4xl font-black text-slate-700 group-hover:text-neon transition-colors duration-300 font-mono">
                    {item.step}
                  </span>
                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-700/80 group-hover:border-slate-500 transition-colors shadow-inner">
                    {item.icon}
                  </div>
                </div>

                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-slate-800 text-slate-300 mb-3 border border-slate-700">
                  {item.tag}
                </span>

                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-400 mt-1">
                  {item.subtitle}
                </p>

                <p className="mt-4 text-slate-300 text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Detalhe no Rodapé do Card */}
              <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-semibold">
                <span>Status</span>
                <span className="flex items-center gap-1.5 text-neon">
                  <span className="w-2 h-2 rounded-full bg-neon animate-pulse"></span>
                  Pronto para uso
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Simulação Visual de Notificação Interceptada */}
        <div className="mt-16 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-[#131c31] to-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-900/40 border border-purple-500/30 flex items-center justify-center text-2xl flex-shrink-0">
              🔔
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Notificação Capturada</span>
                <span className="text-[10px] text-slate-500">• agora mesmo</span>
              </div>
              <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                "Compra de R$ 42,90 no Supermercado aprovada no cartão Nubank"
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-neon bg-neon/10 border border-neon/30 px-4 py-2 rounded-xl flex-shrink-0">
            <span>⚡ Registrado no SyncPay em Alimentação</span>
          </div>
        </div>

      </div>
    </section>
  );
};
