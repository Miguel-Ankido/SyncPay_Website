import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Sparkles, User, Wallet, X } from 'lucide-react';
import { useAuth } from '../../context/authContextDef';
import { formatBRL } from '../../lib/financeUtils';
import type { AuthUserProfile } from '../../types/auth';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AVATAR_PRESETS = ['💼', '🚀', '💎', '👑', '⚡', '🛡️', '🎯', '🦁', '🔥', '💰', '🤖', '🌟'];

const ProfileSettingsModalContent: React.FC<{
  user: AuthUserProfile;
  onClose: () => void;
}> = ({ user, onClose }) => {
  const { updateProfile } = useAuth();

  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [monthlyIncomeStr, setMonthlyIncomeStr] = useState(
    user.monthlyIncome && user.monthlyIncome > 0
      ? user.monthlyIncome.toFixed(2).replace('.', ',')
      : '',
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanIncome = monthlyIncomeStr
      .replace(/\./g, '')
      .replace(',', '.')
      .replace(/[^0-9.]/g, '');
    const parsedIncome = cleanIncome ? parseFloat(cleanIncome) : 0;

    setSaving(true);
    const res = await updateProfile({
      name: name.trim(),
      avatarUrl: avatarUrl.trim(),
      monthlyIncome: !Number.isNaN(parsedIncome) && parsedIncome > 0 ? parsedIncome : null,
    });
    setSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Erro ao salvar perfil.');
      return;
    }

    setSuccessMsg('Perfil atualizado e sincronizado com sucesso!');
    window.setTimeout(() => {
      onClose();
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
              Conta &amp; Preferências
            </span>
            <h3 className="text-2xl font-black text-white mt-0.5">Editar Perfil</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-neon flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-black/40 border border-white/10">
            <div className="w-14 h-14 rounded-2xl bg-[#250d30] border border-brandPurple/50 flex items-center justify-center text-2xl font-black text-neon overflow-hidden flex-shrink-0">
              {avatarUrl.startsWith('http') ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : avatarUrl ? (
                <span>{avatarUrl}</span>
              ) : (
                <span>{name.trim().charAt(0).toUpperCase() || 'U'}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white truncate">{name.trim() || user.name}</p>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
              {user.monthlyIncome ? (
                <span className="inline-block mt-1 text-[11px] font-bold text-neon">
                  Renda atual: {formatBRL(user.monthlyIncome)}
                </span>
              ) : null}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Nome ou Apelido
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm focus:outline-none focus:border-neon transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Renda Mensal Estimada (opcional)
            </label>
            <div className="relative">
              <Wallet className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="decimal"
                placeholder="Ex: 4500,00 (deixe vazio para remover)"
                value={monthlyIncomeStr}
                onChange={(e) => setMonthlyIncomeStr(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm focus:outline-none focus:border-neon transition"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-neon flex-shrink-0" />
              Usado nos alertas de gastos e no teto máximo do orçamento.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Avatar Rápido
              </label>
              <button
                type="button"
                onClick={() => setAvatarUrl('')}
                className="text-[11px] font-semibold text-brandPurple-light hover:text-neon"
              >
                Usar inicial
              </button>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatarUrl(emoji)}
                  className={`py-2 rounded-xl text-lg border transition ${
                    avatarUrl === emoji
                      ? 'bg-[#250d30] border-neon scale-105'
                      : 'bg-black/35 border-white/10 hover:border-white/30'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-neon hover:bg-neon-hover disabled:opacity-50 text-slate-950 font-black text-sm shadow-neon flex items-center justify-center gap-2 transition"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Salvar Alterações</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user } = useAuth();
  if (!isOpen || !user) return null;
  return <ProfileSettingsModalContent key={user.id} user={user} onClose={onClose} />;
};
