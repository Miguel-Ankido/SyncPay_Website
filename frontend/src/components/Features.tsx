import React from 'react';

export const Features: React.FC = () => {
  const features = [
    {
      badge: '01. AUTOMAÇÃO REAL',
      title: 'Captura Automática',
      subtitle: 'Sem digitação de cafezinhos ou almoços.',
      description:
        'O SyncPay roda um serviço nativo no Android que intercepta as notificações de bancos e carteiras digitais (Nubank, Inter, PicPay, Itaú, Santander, BB). Identifica valor, estabelecimento e categoria no instante da compra.',
      tags: ['Nubank', 'PicPay', 'Banco Inter', 'Itaú', 'Santander'],
      icon: (
        <svg className="w-7 h-7 text-neon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      highlightColor: 'from-neon/10 border-neon/30',
    },
    {
      badge: '02. RESILIÊNCIA',
      title: 'Modo Offline-First',
      subtitle: 'Sem conexão? Seus dados continuam seguros.',
      description:
        'Não importa se você está no metrô ou em modo avião: todas as transações, carteiras e edições são salvas no banco de dados local. Assim que você reconectar, nossa engine sincroniza tudo com o Supabase sem conflitos.',
      tags: ['SQLite Local', 'Supabase Cloud', 'Sincronização Realtime', 'Zero Perda'],
      icon: (
        <svg className="w-7 h-7 text-brandPurple-light" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" />
        </svg>
      ),
      highlightColor: 'from-brandPurple/10 border-brandPurple/30',
    },
    {
      badge: '03. CONTROLE VISUAL',
      title: 'Limites Inteligentes',
      subtitle: 'Orçamentos e gráficos em tempo real.',
      description:
        'Defina tetos mensais por categoria (Alimentação, Transporte, Lazer, Contas). Acompanhe barras dinâmicas que alertam quando você atinge 80% ou 100% da meta, além de gráficos de distribuição semanal e mensal.',
      tags: ['Tetos por Categoria', 'Gráficos SVG', 'Fluxo Semanal', 'Alertas Visuais'],
      icon: (
        <svg className="w-7 h-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      highlightColor: 'from-emerald-500/10 border-emerald-500/30',
    },
  ];

  return (
    <section id="features" className="py-20 relative bg-[#0b1120] border-y border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Cabeçalho da Seção */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-neon">
            Arquitetura de Ponta
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mt-3">
            Construído para quem valoriza seu tempo.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-400">
            Conheça os três pilares que tornam o SyncPay a melhor solução de controle financeiro mobile.
          </p>
        </div>

        {/* Grid de 3 Pilares */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feat, index) => (
            <div
              key={index}
              className={`relative rounded-3xl p-8 bg-gradient-to-b ${feat.highlightColor} to-slate-900/90 border backdrop-blur-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-between`}
            >
              <div>
                {/* Top Badge & Icon */}
                <div className="flex items-center justify-between mb-6">
                  <span className="text-[11px] font-black tracking-widest text-slate-400">
                    {feat.badge}
                  </span>
                  <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800">
                    {feat.icon}
                  </div>
                </div>

                {/* Title & Subtitle */}
                <h3 className="text-2xl font-bold text-white tracking-tight">
                  {feat.title}
                </h3>
                <p className="text-sm font-semibold text-neon mt-1">
                  {feat.subtitle}
                </p>

                {/* Description */}
                <p className="mt-4 text-slate-300 text-sm leading-relaxed">
                  {feat.description}
                </p>
              </div>

              {/* Tags / Badges */}
              <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-wrap gap-2">
                {feat.tags.map((tag, tIndex) => (
                  <span
                    key={tIndex}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800/70 text-slate-300 border border-slate-700/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Banner Adicional: Segurança Bancária */}
        <div id="security" className="mt-16 rounded-3xl p-8 sm:p-10 bg-gradient-to-r from-brandPurple/15 via-slate-900 to-neon/10 border border-slate-800 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brandPurple/20 border border-brandPurple/40 text-brandPurple-light text-xs font-bold mb-3">
              <span>🛡️ PRIVACIDADE ABSOLUTA</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Seus dados financeiros não saem do seu controle
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              O SyncPay não pede senhas de banco nem tokens de acesso à conta. O app utiliza apenas a leitura local das notificações de compras e a janela possui proteção <code className="bg-slate-950 px-2 py-0.5 rounded text-neon font-mono text-xs">FLAG_SECURE</code> que impede qualquer print ou gravação de tela indevida.
            </p>
          </div>
          <div className="flex-shrink-0">
            <div className="px-6 py-4 rounded-2xl bg-slate-950/80 border border-slate-700 text-center">
              <span className="block text-2xl font-black text-neon">100%</span>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Isolamento Local</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
