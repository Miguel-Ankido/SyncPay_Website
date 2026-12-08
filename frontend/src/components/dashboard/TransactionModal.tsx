import React, { useState } from 'react';
import { AlertCircle, Crown, Loader2, Trash2, X } from 'lucide-react';
import {
  ACCOUNT_TYPES,
  BANK_CONFIGS,
  CATEGORIES_META,
  PAYMENT_METHODS,
  formatBRL,
} from '../../lib/financeUtils';
import { useFinance } from '../../context/financeContextDef';
import { useSubscription } from '../../context/subscriptionContextDef';
import {
  addMonthsClamped,
  splitInstallmentAmounts,
  stripInstallmentSuffix,
} from '../../lib/installmentUtils';
import type { PlanTier } from '../../lib/plans';
import type { CategoryId, PaymentMethod, Transaction, TransactionType } from '../../types/finance';
import type { UpgradeReason } from './UpgradePlanModal';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  onRequestUpgrade?: (reason: UpgradeReason, highlightedPlan?: PlanTier) => void;
  onClose: () => void;
}

function toLocalDateTimeInput(timestamp: number): string {
  const d = new Date(timestamp);
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

const INSTALLMENT_PRESETS = [2, 3, 4, 5, 6, 10, 12];

const TransactionModalContent: React.FC<{
  editingTransaction: Transaction | null;
  onRequestUpgrade?: (reason: UpgradeReason, highlightedPlan?: PlanTier) => void;
  onClose: () => void;
}> = ({ editingTransaction, onRequestUpgrade, onClose }) => {
  const {
    accounts,
    addTransaction,
    updateTransaction,
    convertTransactionToInstallments,
    deleteTransaction,
    deleteInstallmentGroup,
  } = useFinance();
  const { canUse } = useSubscription();
  const canUseBusinessMode = canUse('business_mode');

  const isExistingInstallment = Boolean(
    editingTransaction?.installmentGroupId &&
      editingTransaction?.installmentTotal &&
      editingTransaction.installmentTotal > 1,
  );

  const [type, setType] = useState<TransactionType>(editingTransaction?.type ?? 'EXPENSE');
  const [amountStr, setAmountStr] = useState(
    editingTransaction ? editingTransaction.amount.toFixed(2).replace('.', ',') : '',
  );
  const [title, setTitle] = useState(editingTransaction?.title ?? '');
  const [category, setCategory] = useState<CategoryId>(editingTransaction?.category ?? 'food');
  const [bankName, setBankName] = useState(
    editingTransaction?.bankName || accounts[0]?.bank || 'Nubank',
  );
  const [accountId, setAccountId] = useState<string>(editingTransaction?.accountId ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    editingTransaction?.paymentMethod ?? 'PIX',
  );
  const [dateTimeLocal, setDateTimeLocal] = useState(() =>
    toLocalDateTimeInput(editingTransaction?.timestamp ?? Date.now()),
  );
  const [note, setNote] = useState(editingTransaction?.note ?? '');
  const [isBusiness, setIsBusiness] = useState(editingTransaction?.isBusiness ?? false);
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentCountStr, setInstallmentCountStr] = useState('5');

  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const parsedAmountPreview = (() => {
    const norm = amountStr.includes(',')
      ? amountStr.replace(/\./g, '').replace(',', '.')
      : amountStr;
    const val = parseFloat(norm.replace(/[^0-9.]/g, ''));
    return Number.isFinite(val) && val > 0 ? val : 0;
  })();
  const parsedInstCount = Math.min(48, Math.max(2, parseInt(installmentCountStr, 10) || 2));
  const previewAmounts = splitInstallmentAmounts(parsedAmountPreview, parsedInstCount);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (!editingTransaction) {
      setCategory(nextType === 'INCOME' ? 'salary' : 'food');
    }
  };

  const handleQuickDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setDateTimeLocal(toLocalDateTimeInput(d.getTime()));
  };

  const handleNextMonthDate = () => {
    const next = addMonthsClamped(new Date(), 1);
    setDateTimeLocal(toLocalDateTimeInput(next.getTime()));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const normalized = amountStr.includes(',')
      ? amountStr.replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, '')
      : amountStr.replace(/[^0-9.]/g, '');
    const parsedAmount = parseFloat(normalized);

    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Informe um valor válido maior que zero.');
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Informe a descrição ou estabelecimento.');
      return;
    }

    const parsedDate = new Date(dateTimeLocal);
    const dateIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    setSaving(true);

    if (editingTransaction && !isExistingInstallment && isInstallment) {
      const updatedBase: Transaction = {
        ...editingTransaction,
        title: stripInstallmentSuffix(title.trim()) || title.trim(),
        amount: parsedAmount,
        type,
        category,
        bankName,
        accountId: accountId || undefined,
        paymentMethod: paymentMethod || 'CREDIT',
        dateIso,
        timestamp: new Date(dateIso).getTime(),
        note: note.trim() || undefined,
        isBusiness,
      };
      const convRes = await convertTransactionToInstallments(
        updatedBase,
        parsedInstCount,
        dateIso,
      );
      setSaving(false);
      if (!convRes.success) {
        setErrorMsg(convRes.error || 'Erro ao parcelar transação.');
        return;
      }
      onClose();
      return;
    }

    const payload = {
      title: title.trim(),
      amount: parsedAmount,
      type,
      category,
      bankName,
      accountId: accountId || undefined,
      paymentMethod: !editingTransaction && isInstallment ? 'CREDIT' : paymentMethod,
      dateIso,
      note: note.trim() || undefined,
      isBusiness,
      installmentCount: !editingTransaction && isInstallment ? parsedInstCount : 1,
      firstInstallmentDateIso: !editingTransaction && isInstallment ? dateIso : undefined,
    };

    const res = editingTransaction
      ? await updateTransaction(editingTransaction.id, payload)
      : await addTransaction(payload);

    setSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Erro ao salvar transação.');
      return;
    }

    onClose();
  };

  const handleDelete = async (deleteAllGroup = false) => {
    if (!editingTransaction) return;
    setSaving(true);
    const res =
      deleteAllGroup && editingTransaction.installmentGroupId
        ? await deleteInstallmentGroup(editingTransaction.installmentGroupId)
        : await deleteTransaction(editingTransaction.id);
    setSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Erro ao excluir transação.');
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
        className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
              {editingTransaction ? 'Editar Lançamento' : 'Novo Lançamento'}
            </span>
            <h3 className="text-2xl font-black text-white mt-0.5">
              {editingTransaction ? 'Gerenciar Transação' : 'Registrar Movimentação'}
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

        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/40 border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => handleTypeChange('EXPENSE')}
            className={`py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
              type === 'EXPENSE'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ↓ DESPESA
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('INCOME')}
            className={`py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
              type === 'INCOME'
                ? 'bg-neon/20 text-neon border border-neon/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ↑ RECEITA
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Valor (R$)
              </label>
              <div className="relative">
                <span
                  className={`absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-sm ${
                    type === 'INCOME' ? 'text-neon' : 'text-rose-400'
                  }`}
                >
                  R$
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="0,00"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-lg font-black placeholder-slate-500 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Descrição / Estabelecimento
              </label>
              <input
                type="text"
                required
                placeholder={type === 'EXPENSE' ? 'Ex: Mercado, Uber...' : 'Ex: Salário, Freela...'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-black/40 border border-white/15 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  {isInstallment ? 'Data da 1ª Parcela' : 'Data e Hora'}
                </label>
                <div className="flex gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleQuickDate(0)}
                    className="text-neon hover:underline font-semibold"
                  >
                    Hoje
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDate(1)}
                    className="text-brandPurple-light hover:underline font-semibold"
                  >
                    Ontem
                  </button>
                  {isInstallment && (
                    <button
                      type="button"
                      onClick={handleNextMonthDate}
                      className="text-brandPurple-light hover:underline font-semibold"
                    >
                      Próx. mês
                    </button>
                  )}
                </div>
              </div>
              <input
                type="datetime-local"
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Método de Pagamento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-3 rounded-xl bg-[#15081f] border border-white/15 text-white text-sm focus:outline-none focus:border-neon transition"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Carteira / Conta Vinculada
            </label>
            <select
              value={accountId}
              onChange={(e) => {
                const selectedId = e.target.value;
                setAccountId(selectedId);
                const acc = accounts.find((a) => a.id === selectedId);
                if (acc?.bank) {
                  setBankName(acc.bank);
                }
              }}
              className="w-full px-3.5 py-3 rounded-xl bg-[#15081f] border border-white/15 text-white text-sm focus:outline-none focus:border-neon transition"
            >
              <option value="">Sem conta específica (Geral)</option>
              {accounts.map((acc) => {
                const labelType = ACCOUNT_TYPES.find((t) => t.type === acc.type)?.label || acc.type;
                return (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({labelType})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
              Banco / Instituição
            </label>
            <div className="flex flex-wrap gap-2">
              {BANK_CONFIGS.map((bank) => {
                const active = bankName === bank.name;
                return (
                  <button
                    key={bank.name}
                    type="button"
                    onClick={() => setBankName(bank.name)}
                    style={
                      active
                        ? { backgroundColor: bank.color, color: bank.textColor, borderColor: bank.color }
                        : undefined
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      active
                        ? 'shadow-md'
                        : 'bg-black/35 border-white/10 text-slate-300 hover:border-white/30'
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

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
              Categoria
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES_META.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    style={active ? { borderColor: cat.color } : undefined}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition text-left ${
                      active
                        ? 'bg-[#250d30] text-white'
                        : 'bg-black/35 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Observação (opcional)
              </label>
              <input
                type="text"
                placeholder="Detalhes adicionais..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-neon transition"
              />
            </div>

            <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-black/35 border border-white/10 cursor-pointer select-none">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isBusiness}
                  onChange={(e) => {
                    const nextChecked = e.target.checked;
                    if (nextChecked && !canUseBusinessMode) {
                      onRequestUpgrade?.('business_mode', 'ultra');
                      return;
                    }
                    setIsBusiness(nextChecked);
                  }}
                  className="w-4 h-4 accent-[#A3E635]"
                />
                <span className="text-xs font-bold text-slate-200">Lançamento PJ</span>
              </span>
              {!canUseBusinessMode && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-neon/15 border border-neon/40 text-neon text-[9px] font-black uppercase">
                  <Crown className="w-2.5 h-2.5" />
                  ULTRA
                </span>
              )}
            </label>
          </div>

          {/* Parcelamento */}
          {isExistingInstallment && editingTransaction ? (
            <div className="p-3.5 rounded-2xl bg-[#250d30]/75 border border-brandPurple/45 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-neon block">
                  Compra Parcelada ({editingTransaction.installmentNumber}/{editingTransaction.installmentTotal})
                </span>
                <p className="text-xs text-slate-300 mt-0.5">
                  {editingTransaction.installmentTotalAmount
                    ? `Total original da compra: ${formatBRL(editingTransaction.installmentTotalAmount)}`
                    : 'Parcela vinculada ao plano mensal'}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-black/35 border border-white/10 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    {editingTransaction ? 'Converter em Compra Parcelada?' : 'Compra Parcelada?'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Divide o valor total em parcelas mensais a partir da data escolhida
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isInstallment}
                  onChange={(e) => setIsInstallment(e.target.checked)}
                  className="w-4 h-4 accent-[#A3E635]"
                />
              </label>

              {isInstallment && (
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {INSTALLMENT_PRESETS.map((qty) => {
                      const active = parsedInstCount === qty && installmentCountStr === String(qty);
                      return (
                        <button
                          key={qty}
                          type="button"
                          onClick={() => setInstallmentCountStr(String(qty))}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                            active
                              ? 'bg-[#250d30] border-neon text-neon'
                              : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {qty}x
                        </button>
                      );
                    })}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <span className="text-[11px] text-slate-400">Qtd:</span>
                      <input
                        type="number"
                        min={2}
                        max={48}
                        value={installmentCountStr}
                        onChange={(e) => setInstallmentCountStr(e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-white text-xs font-bold text-center focus:outline-none focus:border-neon"
                      />
                    </div>
                  </div>

                  {parsedAmountPreview > 0 && (
                    <div className="px-3 py-2 rounded-xl bg-emerald-950/40 border border-neon/35 text-xs font-bold text-neon text-center">
                      {formatBRL(parsedAmountPreview)} em {parsedInstCount}x de{' '}
                      {formatBRL(previewAmounts[0])}/mês
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-white/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {editingTransaction ? (
              confirmingDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete(false)}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black transition"
                  >
                    {isExistingInstallment
                      ? `Só esta (${editingTransaction.installmentNumber}/${editingTransaction.installmentTotal})`
                      : `Confirmar Exclusão (${formatBRL(editingTransaction.amount)})`}
                  </button>
                  {isExistingInstallment && editingTransaction.installmentGroupId && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDelete(true)}
                      className="px-3.5 py-2.5 rounded-xl bg-rose-900/80 hover:bg-rose-800 border border-rose-500/50 text-rose-100 text-xs font-black transition"
                    >
                      Todas ({editingTransaction.installmentTotal}x)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3 py-2.5 rounded-xl bg-white/10 text-slate-300 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Excluir</span>
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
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
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-neon hover:bg-neon-hover disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm shadow-neon transition"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingTransaction ? 'Salvar Alterações' : 'Confirmar Lançamento'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  onRequestUpgrade,
  onClose,
}) => {
  if (!isOpen) return null;
  return (
    <TransactionModalContent
      key={editingTransaction?.id ?? 'new-transaction'}
      editingTransaction={editingTransaction}
      onRequestUpgrade={onRequestUpgrade}
      onClose={onClose}
    />
  );
};
