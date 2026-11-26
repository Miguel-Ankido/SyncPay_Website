import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/authContextDef';
import { normalizeOtpCode } from '../lib/financeUtils';

export type ResetStep = 'REQUEST_EMAIL' | 'VERIFY_CODE' | 'NEW_PASSWORD';

interface AuthModalProps {
  initialMode?: 'LOGIN' | 'REGISTER' | 'RESET';
  initialResetStep?: ResetStep;
  onClose: () => void;
  onAuthenticated?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode = 'LOGIN',
  initialResetStep = 'REQUEST_EMAIL',
  onClose,
  onAuthenticated,
}) => {
  const {
    login,
    register,
    sendPasswordReset,
    verifyPasswordResetCode,
    completePasswordReset,
    cancelPasswordRecovery,
    isPasswordRecovery,
  } = useAuth();

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'RESET'>(initialMode);
  const [resetStep, setResetStep] = useState<ResetStep>(initialResetStep);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [monthlyIncomeStr, setMonthlyIncomeStr] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('RESET');
      setResetStep('NEW_PASSWORD');
      setErrorMessage('');
      setSuccessMessage('Sessão de recuperação validada! Defina sua nova senha abaixo.');
    }
  }, [isPasswordRecovery]);

  const switchMode = async (nextMode: 'LOGIN' | 'REGISTER' | 'RESET') => {
    if (nextMode !== 'RESET') {
      await cancelPasswordRecovery();
      setResetStep('REQUEST_EMAIL');
    } else {
      setResetStep('REQUEST_EMAIL');
    }
    setOtpCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleRequestCode = async (isResend = false) => {
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Por favor, informe um e-mail cadastrado válido.');
      return;
    }

    setLoading(true);
    const res = await sendPasswordReset(cleanEmail);
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Não foi possível enviar o código de recuperação.');
      return;
    }

    setResendCooldown(60);
    setResetStep('VERIFY_CODE');
    setSuccessMessage(
      isResend
        ? `Novo código enviado! Caso ${cleanEmail} esteja cadastrado, confira sua caixa de entrada e spam.`
        : `Enviamos um código de verificação para ${cleanEmail} (se cadastrado). Verifique sua caixa de entrada e spam.`,
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (mode === 'RESET') {
      if (resetStep === 'REQUEST_EMAIL') {
        await handleRequestCode(false);
        return;
      }

      if (resetStep === 'VERIFY_CODE') {
        const cleanCode = normalizeOtpCode(otpCode);
        if (cleanCode.length < 6) {
          setErrorMessage('Digite o código completo recebido no e-mail.');
          return;
        }
        setLoading(true);
        const res = await verifyPasswordResetCode(email, cleanCode);
        setLoading(false);
        if (!res.success) {
          setErrorMessage(res.error || 'Código inválido ou expirado.');
          return;
        }
        setResetStep('NEW_PASSWORD');
        setSuccessMessage('Código confirmado! Agora crie sua nova senha de acesso.');
        return;
      }

      if (newPassword.length < 6) {
        setErrorMessage('A nova senha deve ter no mínimo 6 caracteres.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setErrorMessage('As senhas digitadas não coincidem.');
        return;
      }

      setLoading(true);
      const res = await completePasswordReset(newPassword);
      setLoading(false);

      if (!res.success) {
        setErrorMessage(res.error || 'Erro ao salvar a nova senha.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setOtpCode('');
      setMode('LOGIN');
      setResetStep('REQUEST_EMAIL');
      setSuccessMessage('Senha atualizada com sucesso! Entre agora usando sua nova senha.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    if (!password) {
      setErrorMessage('Informe sua senha.');
      return;
    }

    if (mode === 'REGISTER') {
      if (!name.trim()) {
        setErrorMessage('Por favor, informe seu nome completo.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('A senha deve ter no mínimo 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('As senhas digitadas não coincidem.');
        return;
      }

      const cleanIncome = monthlyIncomeStr
        .replace(/\./g, '')
        .replace(',', '.')
        .replace(/[^0-9.]/g, '');
      const parsedIncome = parseFloat(cleanIncome);
      const validIncome = !Number.isNaN(parsedIncome) && parsedIncome > 0 ? parsedIncome : undefined;

      setLoading(true);
      const res = await register(name.trim(), cleanEmail, password, validIncome);
      setLoading(false);

      if (!res.success) {
        setErrorMessage(res.error || 'Não foi possível criar sua conta.');
        return;
      }

      if (res.requiresEmailConfirmation) {
        setSuccessMessage(
          'Conta criada com sucesso! Verifique sua caixa de entrada (e spam) para confirmar o e-mail e depois faça login.',
        );
        setMode('LOGIN');
        setPassword('');
        setConfirmPassword('');
        return;
      }

      onAuthenticated?.();
      onClose();
      return;
    }

    setLoading(true);
    const res = await login(cleanEmail, password);
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Credenciais inválidas.');
      return;
    }

    onAuthenticated?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#160920] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar autenticação"
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#250d30] border border-brandPurple/50 shadow-purple-glow mb-3 p-1.5">
            <img src="/logo.png" alt="SyncPay" className="w-full h-full object-contain rounded-xl" />
          </div>
          <h3 className="text-2xl font-black text-white tracking-tight">
            {mode === 'LOGIN' && 'Entrar no Painel Web'}
            {mode === 'REGISTER' && 'Criar Conta SyncPay'}
            {mode === 'RESET' &&
              (resetStep === 'REQUEST_EMAIL'
                ? 'Recuperar Senha'
                : resetStep === 'VERIFY_CODE'
                  ? 'Validar Código'
                  : 'Definir Nova Senha')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {mode === 'LOGIN' && 'Acesse a mesma conta do app Android com sincronização em tempo real.'}
            {mode === 'REGISTER' && 'Gerencie contas, transações e limites na Web e no celular.'}
            {mode === 'RESET' &&
              (resetStep === 'REQUEST_EMAIL'
                ? 'Enviaremos um código de verificação diretamente para o e-mail cadastrado.'
                : resetStep === 'VERIFY_CODE'
                  ? `Informe o código numérico enviado para ${email.trim().toLowerCase()}`
                  : 'Escolha uma nova senha segura (mínimo 6 caracteres).')}
          </p>
        </div>

        {mode !== 'RESET' ? (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 mb-5">
            <button
              type="button"
              onClick={() => void switchMode('LOGIN')}
              className={`py-2.5 rounded-xl text-xs font-extrabold tracking-wide transition ${
                mode === 'LOGIN'
                  ? 'bg-brandPurple text-white shadow-purple-glow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ENTRAR
            </button>
            <button
              type="button"
              onClick={() => void switchMode('REGISTER')}
              className={`py-2.5 rounded-xl text-xs font-extrabold tracking-wide transition ${
                mode === 'REGISTER'
                  ? 'bg-brandPurple text-white shadow-purple-glow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              CRIAR CONTA
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 mb-5">
            {(
              [
                { id: 'REQUEST_EMAIL', label: '1. E-mail' },
                { id: 'VERIFY_CODE', label: '2. Código' },
                { id: 'NEW_PASSWORD', label: '3. Nova Senha' },
              ] as const
            ).map((step) => (
              <div
                key={step.id}
                className={`py-1.5 px-2 rounded-xl text-center text-[11px] font-extrabold border ${
                  resetStep === step.id
                    ? 'bg-[#250d30] border-neon/60 text-neon'
                    : 'bg-black/35 border-white/10 text-slate-400'
                }`}
              >
                {step.label}
              </div>
            ))}
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs sm:text-sm font-medium flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs sm:text-sm font-medium flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-neon flex-shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'REGISTER' && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Nome completo
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Ex: Miguel Nunes"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                />
              </div>
            </div>
          )}

          {(mode !== 'RESET' || resetStep === 'REQUEST_EMAIL') && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                {mode === 'RESET' ? 'E-mail cadastrado' : 'E-mail'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="seu.email@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                />
              </div>
            </div>
          )}

          {mode === 'RESET' && resetStep === 'VERIFY_CODE' && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Código recebido no e-mail
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={8}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(normalizeOtpCode(e.target.value))}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-center text-lg font-black tracking-[0.4em] placeholder-slate-500 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={() => void handleRequestCode(true)}
                  className="font-bold text-neon disabled:text-slate-500 hover:underline transition"
                >
                  {resendCooldown > 0
                    ? `Reenviar código em ${resendCooldown}s`
                    : 'Reenviar código'}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setErrorMessage('');
                    setSuccessMessage('');
                    setResetStep('REQUEST_EMAIL');
                  }}
                  className="font-semibold text-slate-400 hover:text-white transition"
                >
                  Trocar e-mail
                </button>
              </div>

              <p className="mt-3 text-center text-xs text-slate-400">
                Se recebeu um link no e-mail, basta clicar no botão{' '}
                <strong className="text-slate-200">Reset password</strong> para redefinir direto.
              </p>
            </div>
          )}

          {mode === 'RESET' && resetStep === 'NEW_PASSWORD' && (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Nova senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Repita a nova senha"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                  />
                </div>
              </div>
            </>
          )}

          {mode !== 'RESET' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Senha
                </label>
                {mode === 'LOGIN' && (
                  <button
                    type="button"
                    onClick={() => void switchMode('RESET')}
                    className="text-[11px] font-semibold text-brandPurple-light hover:text-neon transition"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'REGISTER' && (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Confirmar senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Renda mensal estimada <span className="text-slate-500 font-normal">(opcional)</span>
                </label>
                <div className="relative">
                  <Wallet className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex: 4500 ou 4.500,00"
                    value={monthlyIncomeStr}
                    onChange={(e) => setMonthlyIncomeStr(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-neon flex-shrink-0" />
                  Baliza seus limites de gastos para alertar caso ultrapassem sua renda.
                </p>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl font-black text-slate-950 bg-neon hover:bg-neon-hover disabled:opacity-50 transition shadow-neon text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processando...</span>
              </>
            ) : (
              <span>
                {mode === 'LOGIN' && 'ACESSAR MEU PAINEL'}
                {mode === 'REGISTER' && 'CRIAR CONTA SYNCPAY'}
                {mode === 'RESET' &&
                  (resetStep === 'REQUEST_EMAIL'
                    ? 'ENVIAR CÓDIGO POR E-MAIL'
                    : resetStep === 'VERIFY_CODE'
                      ? 'VALIDAR CÓDIGO'
                      : 'SALVAR NOVA SENHA')}
              </span>
            )}
          </button>

          {mode === 'RESET' && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void switchMode('LOGIN')}
              className="w-full py-2.5 text-xs font-bold text-slate-300 hover:text-neon transition"
            >
              ← Voltar para o Login
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
