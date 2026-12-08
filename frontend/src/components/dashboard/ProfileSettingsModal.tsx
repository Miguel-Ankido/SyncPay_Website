import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Camera,
  CheckCircle2,
  Crown,
  Link2,
  Loader2,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import { useSubscription } from '../../context/subscriptionContextDef';
import { formatBRL, isImageAvatarUri } from '../../lib/financeUtils';
import { formatPlanSourceLabel, getPlanBadgeStyle } from '../../lib/plans';
import type { AuthUserProfile } from '../../types/auth';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNotificationsMenu?: () => void;
  onOpenPlansModal?: () => void;
  onOpenAdminPanel?: () => void;
}

const AVATAR_PRESETS = ['💼', '🚀', '💎', '👑', '⚡', '🛡️', '🎯', '🦁', '🔥', '💰', '🤖', '🌟'];
const MAX_AVATAR_SIDE_PX = 256;

async function resizeImageFileToDataUri(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      el.src = objectUrl;
    });

    const maxSide = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height, 1);
    const scale = maxSide > MAX_AVATAR_SIDE_PX ? MAX_AVATAR_SIDE_PX / maxSide : 1;
    const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Não foi possível processar a imagem no navegador.');
    }

    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.76);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const ProfileSettingsModalContent: React.FC<{
  user: AuthUserProfile;
  onClose: () => void;
  onOpenNotificationsMenu?: () => void;
  onOpenPlansModal?: () => void;
  onOpenAdminPanel?: () => void;
}> = ({ user, onClose, onOpenNotificationsMenu, onOpenPlansModal, onOpenAdminPanel }) => {
  const { updateProfile } = useAuth();
  const { notificationPreferences } = useFinance();
  const { effectivePlan, subscription, isAdmin } = useSubscription();
  const planBadge = getPlanBadgeStyle(effectivePlan);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialAvatar = user.avatarUrl || '';
  const initialIsHttp =
    initialAvatar.startsWith('http://') || initialAvatar.startsWith('https://');

  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar);
  const [customUrlInput, setCustomUrlInput] = useState(initialIsHttp ? initialAvatar : '');
  const [showUrlInput, setShowUrlInput] = useState(initialIsHttp);
  const [monthlyIncomeStr, setMonthlyIncomeStr] = useState(
    user.monthlyIncome && user.monthlyIncome > 0
      ? user.monthlyIncome.toFixed(2).replace('.', ',')
      : '',
  );
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setSuccessMsg('');
    try {
      setProcessingPhoto(true);
      const dataUri = await resizeImageFileToDataUri(file);
      setAvatarUrl(dataUri);
      setCustomUrlInput('');
      setShowUrlInput(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar foto.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleApplyUrl = (val: string) => {
    setCustomUrlInput(val);
    setAvatarUrl(val.trim());
    setErrorMsg('');
  };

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

    setSuccessMsg('Perfil e foto atualizados na Home e no App!');
    window.setTimeout(() => {
      onClose();
    }, 900);
  };

  const hasImageAvatar = isImageAvatarUri(avatarUrl);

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
          <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#250d30] border border-brandPurple/50 flex items-center justify-center text-2xl font-black text-neon overflow-hidden flex-shrink-0">
                {hasImageAvatar ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    onError={() => setErrorMsg('Não foi possível carregar a imagem selecionada.')}
                  />
                ) : avatarUrl ? (
                  <span>{avatarUrl}</span>
                ) : (
                  <span>{name.trim().charAt(0).toUpperCase() || 'U'}</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-black text-white truncate">{name.trim() || user.name}</p>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase flex-shrink-0 ${planBadge.className}`}
                  >
                    {planBadge.label}
                  </span>
                  {isAdmin && (
                    <span className="px-1.5 py-0.5 rounded bg-neon/15 border border-neon/45 text-neon text-[9px] font-black uppercase flex-shrink-0">
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
                {user.monthlyIncome ? (
                  <span className="inline-block mt-1 text-[11px] font-bold text-neon">
                    Renda atual: {formatBRL(user.monthlyIncome)}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={processingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#250d30] hover:bg-[#371547] border border-brandPurple/50 text-xs font-bold text-neon transition"
              >
                {processingPhoto ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>Escolher Foto</span>
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition"
              >
                <Link2 className="w-3.5 h-3.5 text-brandPurple-light" />
                <span>Link HTTPS</span>
              </button>
            </div>

            {showUrlInput && (
              <div>
                <input
                  type="url"
                  placeholder="https://exemplo.com/minha-foto.png"
                  value={customUrlInput}
                  onChange={(e) => handleApplyUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-neon transition"
                />
              </div>
            )}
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
              Alerta quando suas despesas ou metas ultrapassarem seus ganhos.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Avatar Rápido
              </label>
              <button
                type="button"
                onClick={() => {
                  setAvatarUrl('');
                  setCustomUrlInput('');
                  setShowUrlInput(false);
                }}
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
                  onClick={() => {
                    setAvatarUrl(emoji);
                    setCustomUrlInput('');
                    setShowUrlInput(false);
                  }}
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

          {onOpenPlansModal && (
            <button
              type="button"
              onClick={onOpenPlansModal}
              className="w-full p-3.5 rounded-2xl bg-black/40 hover:bg-[#250d30]/75 border border-brandPurple/40 flex items-center justify-between gap-3 text-left transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Crown className="w-4 h-4 text-neon flex-shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-black text-white">
                    Assinatura: SyncPay {planBadge.label}
                  </span>
                  <span className="block text-[11px] text-slate-400 truncate">
                    {subscription
                      ? `${formatPlanSourceLabel(subscription.planSource)}${
                          subscription.planExpiresAt
                            ? ` • até ${new Date(subscription.planExpiresAt).toLocaleDateString('pt-BR')}`
                            : effectivePlan !== 'free'
                              ? ' • Vitalício'
                              : ''
                        }`
                      : 'Plano Gratuito • Veja Pro e Ultra'}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-black text-neon flex-shrink-0">Planos →</span>
            </button>
          )}

          {isAdmin && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="w-full p-3.5 rounded-2xl bg-[#250d30]/90 hover:bg-[#371547] border border-neon/45 flex items-center justify-between gap-3 text-left transition shadow-purple-glow"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-neon flex-shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-black text-white">
                    Painel de Administração (/admin)
                  </span>
                  <span className="block text-[11px] text-slate-300 truncate">
                    Liberar planos por e-mail, cortesias VIP e saúde do sistema
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-black text-neon flex-shrink-0">Abrir →</span>
            </button>
          )}

          {onOpenNotificationsMenu && (
            <button
              type="button"
              onClick={onOpenNotificationsMenu}
              className="w-full p-3.5 rounded-2xl bg-black/40 hover:bg-black/60 border border-brandPurple/40 flex items-center justify-between gap-3 text-left transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-neon flex-shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-white">
                    Controle de Notificações &amp; Alertas
                  </span>
                  <span className="block text-[11px] text-slate-400 truncate">
                    Parcelas ({notificationPreferences.alert_installments_enabled ? 'ON' : 'OFF'}) • Limite{' '}
                    {notificationPreferences.alert_limit_enabled
                      ? `${notificationPreferences.limit_alert_threshold}%`
                      : 'OFF'}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-black text-neon flex-shrink-0">Configurar →</span>
            </button>
          )}

          <button
            type="submit"
            disabled={saving || processingPhoto}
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
  onOpenNotificationsMenu,
  onOpenPlansModal,
  onOpenAdminPanel,
}) => {
  const { user } = useAuth();
  if (!isOpen || !user) return null;
  return (
    <ProfileSettingsModalContent
      key={`${user.id}-${user.avatarUrl || ''}`}
      user={user}
      onClose={onClose}
      onOpenNotificationsMenu={onOpenNotificationsMenu}
      onOpenPlansModal={onOpenPlansModal}
      onOpenAdminPanel={onOpenAdminPanel}
    />
  );
};
