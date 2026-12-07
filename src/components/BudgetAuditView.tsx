import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Plus } from 'lucide-react';
import { formatCurrency } from '../data/defaultData';
import type { MonthlyBudgets, Transaction } from '../types/finance';
import {
  analyzeExpenseList,
  parseRawExpenseText,
} from '../utils/budgetAnalyzer';

interface BudgetAuditViewProps {
  monthKey: string;
  monthLabel: string;
  transactions: Transaction[];
  budgets: MonthlyBudgets;
  onImportExpenses: (
    items: Array<{
      label: string;
      amount: number;
      category: Transaction['category'];
      date: string;
    }>
  ) => void;
  onGoToAdvisor: () => void;
}

const SAMPLE_LIST_TEXT = `Loyer appartement 120000
Courses marché 35000
Livraison repas soir 6500
Abonnements streaming 12000
Restaurant & sortie amis 18000
Transport semaine 7500
Café à emporter 4500`;

export const BudgetAuditView: React.FC<BudgetAuditViewProps> = ({
  monthKey,
  monthLabel,
  transactions,
  budgets,
  onImportExpenses,
  onGoToAdvisor,
}) => {
  const [mode, setMode] = useState<'current' | 'custom'>('current');
  const [rawText, setRawText] = useState('');
  const [importedNotice, setImportedNotice] = useState(false);

  const currentMonthReport = useMemo(
    () => analyzeExpenseList(transactions, budgets),
    [transactions, budgets]
  );

  const customParsedItems = useMemo(
    () => parseRawExpenseText(rawText, `${monthKey}-07`),
    [rawText, monthKey]
  );

  const customReport = useMemo(
    () => analyzeExpenseList(customParsedItems, budgets),
    [customParsedItems, budgets]
  );

  const report = mode === 'current' ? currentMonthReport : customReport;

  const handleImportCustom = () => {
    if (customReport.classifiedExpenses.length === 0) return;
    onImportExpenses(
      customReport.classifiedExpenses.map((item) => ({
        label: item.label,
        amount: item.amount,
        category: item.category,
        date: item.date,
      }))
    );
    setImportedNotice(true);
    window.setTimeout(() => setImportedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Analyse budgétaire & détection des dépenses superflues
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Classement automatique par catégorie (Loyer, Nourriture, Loisirs…) et estimation du potentiel d’épargne.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setMode('current')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'current'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mois en cours ({monthLabel})
          </button>
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'custom'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Analyser une liste libre
          </button>
        </div>
      </section>

      {/* Custom raw expense list input */}
      {mode === 'custom' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Collez ou saisissez une liste de dépenses (une par ligne)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Format libre : intitulé suivi du montant en FCFA (ex : « Loyer 120000 » ou « Transport 1500 FCFA »).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_LIST_TEXT)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Charger un exemple</span>
              </button>
              <button
                type="button"
                onClick={handleImportCustom}
                disabled={customReport.classifiedExpenses.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Importer dans {monthLabel}</span>
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Ex :&#10;Loyer 120000&#10;Nourriture marché 25000&#10;Cinéma & restaurant 15000"
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
          />

          {importedNotice && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {customReport.classifiedExpenses.length} dépenses importées dans {monthLabel}.
              </span>
            </div>
          )}
        </section>
      )}

      {/* 3-column Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Dépenses essentielles</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1.5">
            {formatCurrency(report.essentialTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Loyer, alimentation de base, transport, santé
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Dépenses superflues identifiées</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1.5">
            {formatCurrency(report.superfluousTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Soit <span className="font-mono tabular-nums font-medium">{report.superfluousSharePct} %</span> du total analysé
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Potentiel d’épargne récupérable</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1.5">
            {formatCurrency(report.estimatedMonthlySavings)} / mois
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Équivalent à{' '}
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {formatCurrency(report.estimatedAnnualSavings)}
            </span>{' '}
            épargnés sur 12 mois
          </div>
        </div>
      </section>

      {/* Executive Saving Summary */}
      <section className="bg-slate-900 text-slate-50 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs text-slate-400">Résumé des dépenses superflues</div>
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
            {report.savingSummaryText}
          </p>
          <ul className="space-y-1 pt-1 text-xs sm:text-sm text-slate-300">
            {report.actionableTips.map((tip, i) => (
              <li key={i}>
                0{i + 1}. {tip}
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={onGoToAdvisor}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <span>Investir dans des certifications gratuites</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Breakdown by Bucket + Classified Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Classification Summary */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Classement par catégorie
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Part de chaque poste et montant jugé compressible
          </p>

          {report.categorySummaries.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Aucune dépense à classer pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {report.categorySummaries.map((cat) => (
                <div key={cat.category} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {cat.bucket}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({cat.itemCount} ligne{cat.itemCount > 1 ? 's' : ''})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {cat.superfluousAmount > 0
                        ? `Dont ${formatCurrency(cat.superfluousAmount)} superflu`
                        : '100 % essentiel'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(cat.totalAmount)}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500">
                      {cat.sharePct} %
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Line-by-line Classification Table */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Détail des dépenses classifiées
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chaque dépense est qualifiée comme essentielle ou superflue avec l’économie estimée
            </p>
          </div>

          {report.classifiedExpenses.length === 0 ? (
            <p className="text-sm text-slate-500 p-6">
              Saisissez ou sélectionnez un mois contenant des dépenses pour afficher le classement détaillé.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Dépense</th>
                    <th className="py-2.5 px-4">Catégorie</th>
                    <th className="py-2.5 px-4">Qualification</th>
                    <th className="py-2.5 px-4 text-right">Montant</th>
                    <th className="py-2.5 px-4 text-right">Économie</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {report.classifiedExpenses.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{item.label}</div>
                        {item.superfluousReason && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {item.superfluousReason}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.auditBucket}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            item.classificationType === 'superflu'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }
                        >
                          {item.classificationType === 'superflu' ? 'Superflu' : 'Essentiel'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatCurrency(item.amount)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {item.recoverableAmount > 0 ? (
                          <span className="text-emerald-700 font-medium">
                            +{formatCurrency(item.recoverableAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
