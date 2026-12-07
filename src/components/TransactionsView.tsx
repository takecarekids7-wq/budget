import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatCurrency,
  formatShortDate,
} from '../data/defaultData';
import type { Transaction, TransactionCategory } from '../types/finance';

interface TransactionsViewProps {
  monthLabel: string;
  transactions: Transaction[];
  initialCategoryFilter?: TransactionCategory | 'all';
  onAddClick: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  monthLabel,
  transactions,
  initialCategoryFilter = 'all',
  onAddClick,
  onEdit,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter);
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const allCategories = useMemo(
    () => [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES],
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (
          q &&
          !tx.label.toLowerCase().includes(q) &&
          !tx.category.toLowerCase().includes(q) &&
          !(tx.note && tx.note.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const factor = sortDir === 'desc' ? -1 : 1;
        if (sortBy === 'amount') {
          return (a.amount - b.amount) * factor;
        }
        return a.date.localeCompare(b.date) * factor;
      });
  }, [transactions, search, typeFilter, categoryFilter, sortBy, sortDir]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense };
  }, [filtered]);

  const toggleSort = (field: 'date' | 'amount') => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Date', 'Type', 'Libellé', 'Catégorie', 'Moyen de paiement', 'Récurrent', 'Montant FCFA'];
    const rows = filtered.map((tx) => [
      tx.date,
      tx.type === 'income' ? 'Revenu' : 'Dépense',
      `"${tx.label.replace(/"/g, '""')}"`,
      `"${tx.category}"`,
      `"${tx.paymentMethod}"`,
      tx.recurring ? 'Oui' : 'Non',
      String(Math.round(tx.type === 'expense' ? -tx.amount : tx.amount)),
    ]);
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clairbudget-${monthLabel.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Filter toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un libellé ou une note..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            {(
              [
                { id: 'all', label: 'Tout' },
                { id: 'expense', label: 'Dépenses' },
                { id: 'income', label: 'Revenus' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrer par catégorie"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
          >
            <option value="all">Toutes catégories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* Summary line above table */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-slate-600">
        <div>
          <span className="font-medium text-slate-900 tabular-nums">{filtered.length}</span>{' '}
          opération{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''}
        </div>
        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <span>
            Revenus :{' '}
            <strong className="font-mono tabular-nums text-emerald-700">
              {formatCurrency(filteredTotals.income, true)}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Dépenses :{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {formatCurrency(-filteredTotals.expense)}
            </strong>
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-base font-medium text-slate-900">
              Aucune opération ne correspond à votre sélection
            </p>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Ajoutez une dépense ou un revenu pour {monthLabel}, ou réinitialisez vos filtres pour consulter l’ensemble du mois.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {(search || typeFilter !== 'all' || categoryFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Réinitialiser les filtres
                </button>
              )}
              <button
                type="button"
                onClick={onAddClick}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter une opération</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 w-28">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 transition-colors"
                    >
                      <span>Date</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Libellé & détails</th>
                  <th className="py-3 px-4 hidden md:table-cell">Catégorie</th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 transition-colors ml-auto"
                    >
                      <span>Montant</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{tx.label}</div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="md:hidden">{tx.category}</span>
                        <span className="md:hidden" aria-hidden="true">
                          ·
                        </span>
                        <span>{tx.paymentMethod}</span>
                        {tx.recurring && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Mensuel</span>
                          </>
                        )}
                        {tx.note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-xs">{tx.note}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 hidden md:table-cell whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income'
                        ? formatCurrency(tx.amount, true)
                        : formatCurrency(-tx.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="p-1.5 text-slate-400 hover:text-slate-800 rounded-md hover:bg-slate-100 transition-colors"
                          aria-label={`Modifier ${tx.label}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(tx.id)}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded-md hover:bg-red-50 transition-colors"
                          aria-label={`Supprimer ${tx.label}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
