import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

interface WaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const WaitlistModal: React.FC<WaitlistModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setStatusMessage({ type: 'error', text: 'Por favor, informe um endereço de e-mail válido.' });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      const { error } = await supabase
        .from('waitlist')
        .insert([{ email: cleanEmail }]);

      if (error) {
        if (
          error.code === '23505' ||
          error.message.toLowerCase().includes('duplicate') ||
          error.message.toLowerCase().includes('unique')
        ) {
          setStatusMessage({
            type: 'success',
            text: 'Este e-mail já se encontra registado na lista de espera iOS! Avisaremos no lançamento.',
          });
        } else {
          throw error;
        }
      } else {
        setStatusMessage({
          type: 'success',
          text: '🎉 E-mail registado com sucesso!',
        });
        setEmail('');
        if (onSuccess) onSuccess();
      }
    } catch (err: unknown) {
      console.error('Erro ao registar na waitlist:', err);
      const msg = err instanceof Error ? err.message : undefined;
      setStatusMessage({
        type: 'error',
        text: msg || 'Ocorreu um erro ao registar o seu e-mail. Tente novamente mais tarde.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botão Fechar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Ícone e Cabeçalho */}
        <div className="text-center">
          <div className="inline-flex p-3 rounded-2xl bg-[#250d30] border border-brandPurple/50 text-brandPurple-light mb-4 shadow-purple-glow">
            <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 1.01-2.87-.96.04-2.11.64-2.77 1.41-.57.65-1.07 1.72-1.02 2.76 1.07.08 2.16-.54 2.78-1.3" />
            </svg>
          </div>
          <h3 className="text-2xl font-black text-white tracking-tight">
            SyncPay no iOS (iPhone)
          </h3>
          <p className="mt-2 text-sm text-slate-300">
            A versão para iPhone está em desenvolvimento. Deixe o seu e-mail para receber acesso antecipado ao TestFlight — enquanto isso, use o Painel Web!
          </p>
        </div>

        {/* Feedback visual */}
        {statusMessage && (
          <div
            className={`mt-5 p-3.5 rounded-xl text-xs sm:text-sm font-semibold border ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Seu melhor e-mail
            </label>
            <input
              type="email"
              id="email"
              required
              placeholder="exemplo@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl font-black text-slate-950 bg-neon hover:bg-neon-hover disabled:opacity-50 transition shadow-neon text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4 text-slate-950" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>A registar...</span>
              </>
            ) : (
              <span>Entrar na Lista VIP iOS</span>
            )}
          </button>
        </form>

        <p className="mt-4 text-[11px] text-center text-slate-400">
          Não enviamos spam. Apenas avisos relevantes sobre o lançamento no ecossistema Apple.
        </p>
      </div>
    </div>
  );
};
