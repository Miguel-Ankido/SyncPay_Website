import React, { useState } from 'react';
import { CreditCard, Crown, Edit3, Lock, Plus, Trash2, Wallet } from 'lucide-react';
import { ACCOUNT_TYPES, formatBRL } from '../../lib/financeUtils';
import { useFinance } from '../../context/financeContextDef';
import { useSubscription } from '../../context/subscriptionContextDef';
import type { Account } from '../../types/finance';

interface AccountsTabProps {
  onNewAccount: () => void;
  onEditAccount: (account: Account) => void;
  onOpenUpgrade?: () => void;
}

export const AccountsTab: React.FC<AccountsTabProps> = ({
  onNewAccount,
  onEditAccount,
  onOpenUpgrade,
}) => {
  const { accounts, accountBalances, accountsInitialTotal, deleteAccount } = useFinance();
  const { effectivePlan, walletLimit } = useSubscription();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isAtWalletLimit = walletLimit !== null && accounts.length >= walletLimit;

  const totalAcrossAccounts = accounts
    .filter((a) => a.isActive)
    .reduce((sum, a) => sum + (accountBalances[a.id]?.current ?? a.initialBalance), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
            Gestão Patrimonial
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Carteiras &amp; Contas</h2>
        </div>

        <button
          type="button"
          onClick={onNewAccount}
          className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-black text-xs sm:text-sm transition ${
            isAtWalletLimit
              ? 'bg-[#250d30] hover:bg-[#371547] border border-neon/50 text-neon shadow-purple-glow'
              : 'bg-neon hover:bg-neon-hover text-slate-950 shadow-neon'
          }`}
        >
          {isAtWalletLimit ? <Lock className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{isAtWalletLimit ? 'Desbloquear + Carteiras (Pro)' : 'Nova Conta / Carteira'}</span>
        </button>
      </div>

      {/* Aviso amigável quando atingiu o limite de 2 carteiras no Free */}
      {isAtWalletLimit && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#250d30]/90 to-[#140a1d] border border-brandPurple/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-slate-200">
            <Crown className="w-4 h-4 text-neon flex-shrink-0 mt-0.5" />
            <span>
              Você atingiu o limite de <strong>{walletLimit} carteiras</strong> do plano{' '}
              <strong>FREE</strong>. Faça upgrade para o <strong>SyncPay Pro</strong> ou{' '}
              <strong>Ultra</strong> para criar carteiras e bancos ilimitados.
            </span>
          </div>
          {onOpenUpgrade && (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="px-4 py-2 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition self-start sm:self-center flex-shrink-0"
            >
              Ver Planos
            </button>
          )}
        </div>
      )}

      {/* Resumo das contas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#250d30] to-[#13071c] border border-brandPurple/45">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
            Saldo Atual nas Contas Ativas
          </span>
          <p className="text-2xl font-black text-white mt-1">{formatBRL(totalAcrossAccounts)}</p>
        </div>

        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Soma de Saldos Iniciais
          </span>
          <p className="text-2xl font-black text-neon mt-1">{formatBRL(accountsInitialTotal)}</p>
        </div>

        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Carteiras Cadastradas
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-black text-white">
              {accounts.length}
              {walletLimit !== null ? ` / ${walletLimit}` : ''}
            </p>
            <span className="text-[10px] font-bold uppercase text-brandPurple-light">
              {walletLimit !== null ? 'Plano Free' : `Ilimitadas (${effectivePlan.toUpperCase()})`}
            </span>
          </div>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#140a1d]/75 border border-dashed border-white/15 text-center">
          <Wallet className="w-10 h-10 text-brandPurple-light mx-auto mb-3" />
          <h3 className="text-lg font-extrabold text-white">Nenhuma carteira cadastrada</h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 mb-5 max-w-md mx-auto">
            Cadastre suas contas bancárias, cartões de crédito e carteiras para acompanhar seus saldos atualizados automaticamente.
          </p>
          <button
            type="button"
            onClick={onNewAccount}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-neon text-slate-950 font-black text-xs shadow-neon"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Primeira Conta</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {accounts.map((acc) => {
            const calc = accountBalances[acc.id] || {
              initial: acc.initialBalance,
              income: 0,
              expense: 0,
              current: acc.initialBalance,
              txCount: 0,
            };
            const typeLabel = ACCOUNT_TYPES.find((t) => t.type === acc.type)?.label || acc.type;

            return (
              <div
                key={acc.id}
                className="rounded-3xl bg-[#140a1d]/90 border border-white/10 hover:border-brandPurple/50 transition overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-2 w-full" style={{ backgroundColor: acc.color || '#A855F7' }} />
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center border border-white/10 flex-shrink-0"
                          style={{ backgroundColor: `${acc.color || '#A855F7'}25` }}
                        >
                          <CreditCard className="w-5 h-5" style={{ color: acc.color || '#A855F7' }} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg font-extrabold text-white truncate">{acc.name}</h3>
                          <p className="text-xs text-slate-400">
                            {typeLabel} {acc.bank ? `• ${acc.bank}` : ''}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                          acc.isActive
                            ? 'bg-neon/10 text-neon border-neon/35'
                            : 'bg-white/5 text-slate-400 border-white/10'
                        }`}
                      >
                        {acc.isActive ? 'ATIVA' : 'PAUSADA'}
                      </span>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Saldo Atual Estimado
                      </span>
                      <p
                        className={`text-2xl font-black mt-0.5 ${
                          calc.current >= 0 ? 'text-white' : 'text-rose-400'
                        }`}
                      >
                        {formatBRL(calc.current)}
                      </p>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                        <div className="p-2 rounded-xl bg-black/30">
                          <span className="block text-slate-500">Inicial</span>
                          <span className="font-bold text-slate-200">{formatBRL(calc.initial)}</span>
                        </div>
                        <div className="p-2 rounded-xl bg-black/30">
                          <span className="block text-slate-500">Entradas</span>
                          <span className="font-bold text-neon">+{formatBRL(calc.income)}</span>
                        </div>
                        <div className="p-2 rounded-xl bg-black/30">
                          <span className="block text-slate-500">Saídas</span>
                          <span className="font-bold text-rose-400">-{formatBRL(calc.expense)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-3.5 bg-black/30 border-t border-white/5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 font-semibold">
                    {calc.txCount} lançamento(s) vinculado(s)
                  </span>

                  {confirmDeleteId === acc.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAccount(acc.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                      >
                        Remover
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px]"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditAccount(acc)}
                        aria-label="Editar conta"
                        className="p-2 rounded-xl text-slate-400 hover:text-neon hover:bg-white/10 transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        aria-label="Excluir conta"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
