import React, { useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { ACCOUNT_COLORS, ACCOUNT_TYPES, BANK_CONFIGS } from '../../lib/financeUtils';
import { useFinance } from '../../context/financeContextDef';
import type { Account, AccountType } from '../../types/finance';

interface AccountModalProps {
  isOpen: boolean;
  editingAccount: Account | null;
  onClose: () => void;
}

const AccountModalContent: React.FC<{
  editingAccount: Account | null;
  onClose: () => void;
}> = ({ editingAccount, onClose }) => {
  const { addAccount, updateAccount } = useFinance();

  const [name, setName] = useState(editingAccount?.name ?? '');
  const [selectedBank, setSelectedBank] = useState<string>(editingAccount?.bank ?? '');
  const [type, setType] = useState<AccountType>(editingAccount?.type ?? 'CHECKING');
  const [color, setColor] = useState(editingAccount?.color ?? '#A855F7');
  const [balanceStr, setBalanceStr] = useState(
    editingAccount && editingAccount.initialBalance !== 0
      ? editingAccount.initialBalance.toFixed(2).replace('.', ',')
      : '',
  );
  const [isActive, setIsActive] = useState(editingAccount?.isActive ?? true);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSelectBank = (bankName: string, bankColor?: string) => {
    setSelectedBank(bankName);
    if (bankColor) {
      setColor(bankColor);
    }
    if (!name.trim() || BANK_CONFIGS.some((b) => b.name === name.trim())) {
      setName(bankName);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Informe o nome da conta ou carteira.');
      return;
    }

    const cleanBal = balanceStr.replace(/\./g, '').replace(',', '.').replace(/[^0-9.-]/g, '');
    const initialBalance = cleanBal ? parseFloat(cleanBal) || 0 : 0;

    setSaving(true);
    const payload = {
      name: trimmedName,
      type,
      color,
      bank: selectedBank || undefined,
      initialBalance,
      isActive,
    };

    const res = editingAccount
      ? await updateAccount(editingAccount.id, payload)
      : await addAccount(payload);

    setSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Erro ao salvar carteira.');
      return;
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
              Carteiras &amp; Contas
            </span>
            <h3 className="text-2xl font-black text-white mt-0.5">
              {editingAccount ? 'Editar Conta' : 'Nova Conta ou Carteira'}
            </h3>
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
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Nome da Conta / Carteira
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Nubank Principal, Carteira Física..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
              Vincular Instituição (opcional)
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedBank('')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  !selectedBank
                    ? 'bg-[#250d30] border-neon text-neon'
                    : 'bg-black/35 border-white/10 text-slate-300'
                }`}
              >
                Outro / Genérica
              </button>
              {BANK_CONFIGS.map((bank) => {
                const active = selectedBank === bank.name;
                return (
                  <button
                    key={bank.name}
                    type="button"
                    onClick={() => handleSelectBank(bank.name, bank.color)}
                    style={
                      active
                        ? { backgroundColor: bank.color, color: bank.textColor, borderColor: bank.color }
                        : undefined
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      active ? 'shadow-md' : 'bg-black/35 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: active ? bank.textColor : bank.color }}
                    />
                    {bank.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Tipo de Conta
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="w-full px-3.5 py-3 rounded-xl bg-[#15081f] border border-white/15 text-white text-sm focus:outline-none focus:border-neon transition"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Saldo Inicial (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={balanceStr}
                onChange={(e) => setBalanceStr(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm font-bold placeholder-slate-500 focus:outline-none focus:border-neon transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
              Cor de Identificação
            </label>
            <div className="flex flex-wrap gap-2.5">
              {ACCOUNT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  style={{ backgroundColor: hex }}
                  aria-label={`Selecionar cor ${hex}`}
                  className={`w-8 h-8 rounded-full border-2 transition ${
                    color === hex ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <label className="flex items-center gap-3 p-3 rounded-xl bg-black/35 border border-white/10 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#A3E635]"
            />
            <div>
              <span className="text-xs font-bold text-white block">Conta ativa no saldo consolidado</span>
              <span className="text-[11px] text-slate-400">
                Desmarque para pausar a soma no saldo total sem perder histórico.
              </span>
            </div>
          </label>

          <div className="pt-3 border-t border-white/10 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs sm:text-sm font-bold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-neon hover:bg-neon-hover disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm shadow-neon transition"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingAccount ? 'Salvar Conta' : 'Criar Carteira'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  editingAccount,
  onClose,
}) => {
  if (!isOpen) return null;
  return (
    <AccountModalContent
      key={editingAccount?.id ?? 'new-account'}
      editingAccount={editingAccount}
      onClose={onClose}
    />
  );
};
