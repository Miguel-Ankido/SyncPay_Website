import React from 'react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Baixe o APK ou Acesse na Web',
      subtitle: 'Instalação direta ou uso imediato no navegador',
      description:
        'Faça o download direto do SyncPay.apk no Android ou entre com sua conta pelo navegador para acompanhar seus gastos de qualquer aparelho.',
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
        'No celular (Onboarding), conceda permissão de leitura de notificações e escolha quais bancos monitorar (Nubank, PicPay, Inter, Itaú, Santander, BB).',
      icon: (
        <svg className="w-8 h-8 text-brandPurple-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      tag: 'Privacidade 100%',
    },
    {
      step: '03',
      title: 'Sincronização em Tempo Real',
      subtitle: 'App Android e Painel Web unidos',
      description:
        'Ao comprar no cartão ou transferir via Pix, o gasto é registrado no app e sincronizado na nuvem com o seu Painel Web: carteiras, limites e gráficos sempre atualizados.',
      icon: (
        <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      tag: 'Zero Trabalho Manual',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 relative bg-[#0c0714] border-y border-deepPurple-border/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-brandPurple-light">
            Passo a Passo Simples
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mt-3">
            Como o SyncPay funciona?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-300">
            Três etapas rápidas para automatizar 100% da sua gestão financeira pessoal no Android e na Web.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, index) => (
            <div
              key={index}
              className="relative p-8 rounded-3xl bg-gradient-to-b from-[#250d30]/75 to-[#12081b] border border-brandPurple/25 hover:border-neon transition-all duration-300 group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-4xl font-black text-purple-300/30 group-hover:text-neon transition-colors duration-300 font-mono">
                    {item.step}
                  </span>
                  <div className="p-3.5 rounded-2xl bg-[#160820] border border-brandPurple/30 group-hover:border-neon/50 transition-colors shadow-inner">
                    {item.icon}
                  </div>
                </div>

                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-[#250d30] text-slate-200 mb-3 border border-brandPurple/40">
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

              <div className="mt-8 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 font-semibold">
                <span>Status</span>
                <span className="flex items-center gap-1.5 text-neon">
                  <span className="w-2 h-2 rounded-full bg-neon animate-pulse" />
                  Pronto para uso
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Simulação Visual de Notificação Interceptada */}
        <div className="mt-16 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#250d30]/90 via-[#150821] to-[#190822] border border-brandPurple/35 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#250d30] border border-brandPurple/50 flex items-center justify-center text-2xl flex-shrink-0">
              🔔
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-brandPurple-light uppercase tracking-wider">Notificação Capturada</span>
                <span className="text-[10px] text-slate-400">• agora mesmo</span>
              </div>
              <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                &ldquo;Compra de R$ 42,90 no Supermercado aprovada no cartão Nubank&rdquo;
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-neon bg-neon/10 border border-neon/35 px-4 py-2 rounded-xl flex-shrink-0">
            <span>⚡ Registrado no SyncPay em Alimentação</span>
          </div>
        </div>
      </div>
    </section>
  );
};
