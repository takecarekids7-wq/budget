import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_BUDGETS,
  DEFAULT_SAVINGS_TARGET,
  EXPENSE_CATEGORIES,
  formatCurrency,
} from '../data/defaultData';
import type { ExpenseCategory, MonthlyBudgets, Transaction } from '../types/finance';

interface BudgetsViewProps {
  budgets: MonthlyBudgets;
  savingsTarget: number;
  transactions: Transaction[];
  totalIncome: number;
  onUpdateBudgets: (next: MonthlyBudgets) => void;
  onUpdateSavingsTarget: (next: number) => void;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  budgets,
  savingsTarget,
  transactions,
  totalIncome,
  onUpdateBudgets,
  onUpdateSavingsTarget,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions]);

  const totalAllocated = useMemo(
    () => EXPENSE_CATEGORIES.reduce((sum, c) => sum + (budgets[c] || 0), 0),
    [budgets]
  );

  const totalSpent = useMemo(
    () => Object.values(spentByCategory).reduce((sum, v) => sum + v, 0),
    [spentByCategory]
  );

  const handleCategoryChange = (cat: ExpenseCategory, rawValue: string) => {
    const parsed = Math.max(0, Number(rawValue) || 0);
    onUpdateBudgets({
      ...budgets,
      [cat]: parsed,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResetDefaults = () => {
    onUpdateBudgets({ ...DEFAULT_BUDGETS });
    onUpdateSavingsTarget(DEFAULT_SAVINGS_TARGET);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Top summary & savings goal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Équilibre budgétaire mensuel
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Ajustez vos plafonds par catégorie selon vos revenus constatés
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Valeurs par défaut</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-6 pt-5 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Revenus du mois</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {formatCurrency(totalIncome)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total plafonds alloués</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {formatCurrency(totalAllocated)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Marge théorique restante</div>
              <div
                className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                  totalIncome - totalAllocated >= savingsTarget
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {formatCurrency(totalIncome - totalAllocated, true)}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <label
              htmlFor="savings-target"
              className="block text-base font-semibold text-slate-900"
            >
              Objectif d’épargne mensuel
            </label>
            <p className="text-sm text-slate-500 mt-0.5">
              Montant cible à mettre de côté chaque mois
            </p>
          </div>
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <input
                id="savings-target"
                type="number"
                min="0"
                step="1000"
                value={savingsTarget}
                onChange={(e) =>
                  onUpdateSavingsTarget(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3.5 py-2 text-lg font-semibold font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              <span className="text-sm font-mono text-slate-500 whitespace-nowrap">FCFA / mois</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Épargne actuelle constatée :{' '}
              <span className="font-mono tabular-nums font-medium text-slate-800">
                {formatCurrency(totalIncome - totalSpent)}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Category budget table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Plafonds par poste de dépense
          </h3>
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-700">
              Modifications enregistrées
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {EXPENSE_CATEGORIES.map((category) => {
            const budget = budgets[category] || 0;
            const spent = spentByCategory[category] || 0;
            const remaining = budget - spent;
            const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
            const isOver = budget > 0 && spent > budget;

            return (
              <div
                key={category}
                className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-4">
                  <div className="font-medium text-slate-900 text-sm">{category}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Dépensé ce mois :{' '}
                    <span className="font-mono tabular-nums text-slate-700">
                      {formatCurrency(spent)}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-4">
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        isOver ? 'bg-red-600' : pct >= 85 ? 'bg-amber-600' : 'bg-teal-700'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs mt-1.5">
                    <span className="font-mono tabular-nums text-slate-500">{pct}% utilisé</span>
                    <span
                      className={`font-mono tabular-nums font-medium ${
                        remaining < 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {remaining < 0
                        ? `Dépassement ${formatCurrency(Math.abs(remaining))}`
                        : `Reste ${formatCurrency(remaining)}`}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-4 flex items-center justify-end gap-2">
                  <label htmlFor={`budget-${category}`} className="text-xs text-slate-500">
                    Plafond :
                  </label>
                  <input
                    id={`budget-${category}`}
                    type="number"
                    min="0"
                    step="1000"
                    value={budget}
                    onChange={(e) => handleCategoryChange(category, e.target.value)}
                    className="w-32 px-3 py-1.5 text-sm text-right font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                  />
                  <span className="text-sm font-mono text-slate-500">FCFA</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
