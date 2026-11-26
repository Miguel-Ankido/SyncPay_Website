import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/authContextDef';

interface AuthModalProps {
  initialMode?: 'LOGIN' | 'REGISTER';
  onClose: () => void;
  onAuthenticated?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode = 'LOGIN',
  onClose,
  onAuthenticated,
}) => {
  const { login, register, sendPasswordReset } = useAuth();

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'RESET'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [monthlyIncomeStr, setMonthlyIncomeStr] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const switchMode = (nextMode: 'LOGIN' | 'REGISTER' | 'RESET') => {
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    if (mode === 'RESET') {
      setLoading(true);
      const res = await sendPasswordReset(cleanEmail);
      setLoading(false);
      if (res.success) {
        setSuccessMessage('Enviamos um link de redefinição de senha para o seu e-mail.');
      } else {
        setErrorMessage(res.error || 'Não foi possível enviar o e-mail de recuperação.');
      }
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
            {mode === 'RESET' && 'Recuperar Senha'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {mode === 'LOGIN' && 'Acesse a mesma conta do app Android com sincronização em tempo real.'}
            {mode === 'REGISTER' && 'Gerencie contas, transações e limites na Web e no celular.'}
            {mode === 'RESET' && 'Informe o e-mail cadastrado para receber instruções de acesso.'}
          </p>
        </div>

        {mode !== 'RESET' && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 mb-5">
            <button
              type="button"
              onClick={() => switchMode('LOGIN')}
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
              onClick={() => switchMode('REGISTER')}
              className={`py-2.5 rounded-xl text-xs font-extrabold tracking-wide transition ${
                mode === 'REGISTER'
                  ? 'bg-brandPurple text-white shadow-purple-glow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              CRIAR CONTA
            </button>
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

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              E-mail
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

          {mode !== 'RESET' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Senha
                </label>
                {mode === 'LOGIN' && (
                  <button
                    type="button"
                    onClick={() => switchMode('RESET')}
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
                {mode === 'RESET' && 'ENVIAR LINK DE RECUPERAÇÃO'}
              </span>
            )}
          </button>

          {mode === 'RESET' && (
            <button
              type="button"
              onClick={() => switchMode('LOGIN')}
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
