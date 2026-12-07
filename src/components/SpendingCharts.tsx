import React, { useMemo, useState } from 'react';
import { EXPENSE_CATEGORIES, formatCurrency } from '../data/defaultData';
import type { ExpenseCategory, MonthlyBudgets, Transaction } from '../types/finance';

interface SpendingChartsProps {
  monthKey: string;
  transactions: Transaction[];
  budgets: MonthlyBudgets;
  onSelectCategory?: (category: ExpenseCategory) => void;
}

export const SpendingCharts: React.FC<SpendingChartsProps> = ({
  monthKey,
  transactions,
  budgets,
  onSelectCategory,
}) => {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const [yearNum, monthNum] = monthKey.split('-').map(Number);
  const daysInMonth = useMemo(() => {
    if (!yearNum || !monthNum) return 31;
    return new Date(yearNum, monthNum, 0).getDate();
  }, [yearNum, monthNum]);

  const totalBudget = useMemo(
    () => EXPENSE_CATEGORIES.reduce((acc, cat) => acc + (budgets[cat] || 0), 0),
    [budgets]
  );

  const dailySeries = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const byDay = new Array<number>(daysInMonth).fill(0);
    for (const tx of expenses) {
      const day = Number(tx.date.split('-')[2]);
      if (day >= 1 && day <= daysInMonth) {
        byDay[day - 1] += tx.amount;
      }
    }
    let running = 0;
    return byDay.map((amount, idx) => {
      running += amount;
      const day = idx + 1;
      const paceBudget = totalBudget > 0 ? (totalBudget / daysInMonth) * day : 0;
      return {
        day,
        dailyAmount: amount,
        cumulative: running,
        paceBudget,
      };
    });
  }, [transactions, daysInMonth, totalBudget]);

  const categoryBreakdown = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);

    return EXPENSE_CATEGORIES.map((category) => {
      const spent = expenses
        .filter((t) => t.category === category)
        .reduce((sum, t) => sum + t.amount, 0);
      const budget = budgets[category] || 0;
      const ratio = budget > 0 ? spent / budget : spent > 0 ? 0.5 : 0;
      const sharePct = totalSpent > 0 ? Math.round((spent / totalSpent) * 100) : 0;
      return {
        category,
        spent,
        budget,
        ratio,
        sharePct,
      };
    }).sort((a, b) => b.spent - a.spent);
  }, [transactions, budgets]);

  const maxY = useMemo(() => {
    const maxCum = dailySeries[dailySeries.length - 1]?.cumulative ?? 0;
    return Math.max(maxCum, totalBudget, 10000) * 1.1;
  }, [dailySeries, totalBudget]);

  const chartWidth = 640;
  const chartHeight = 210;
  const padLeft = 56;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const cumulativePath = useMemo(() => {
    if (dailySeries.length === 0) return '';
    return dailySeries
      .map((pt, i) => {
        const x = padLeft + (i / Math.max(1, dailySeries.length - 1)) * plotW;
        const y = padTop + plotH - (pt.cumulative / maxY) * plotH;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [dailySeries, maxY, plotW, plotH]);

  const areaPath = useMemo(() => {
    if (!cumulativePath) return '';
    const lastX = padLeft + plotW;
    const baseY = padTop + plotH;
    return `${cumulativePath} L ${lastX.toFixed(1)} ${baseY.toFixed(1)} L ${padLeft} ${baseY.toFixed(1)} Z`;
  }, [cumulativePath, plotW, plotH]);

  const pacePath = useMemo(() => {
    if (totalBudget <= 0) return '';
    const startY = padTop + plotH;
    const endY = padTop + plotH - (totalBudget / maxY) * plotH;
    return `M ${padLeft} ${startY.toFixed(1)} L ${(padLeft + plotW).toFixed(1)} ${endY.toFixed(1)}`;
  }, [totalBudget, maxY, plotW, plotH]);

  const activePoint = hoveredDay !== null ? dailySeries[hoveredDay - 1] : dailySeries[dailySeries.length - 1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Cumulative Spend vs Budget Pace */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Rythme des dépenses cumulées
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Comparaison entre vos sorties réelles et le plafond budgétaire linéaire
            </p>
          </div>
          {activePoint && (
            <div className="text-right">
              <div className="text-xs text-slate-500">
                Jour {activePoint.day} · Dépense du jour :{' '}
                <span className="font-mono tabular-nums text-slate-700">
                  {formatCurrency(activePoint.dailyAmount)}
                </span>
              </div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                Cumul : {formatCurrency(activePoint.cumulative)}
              </div>
            </div>
          )}
        </div>

        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-52 overflow-visible select-none"
            role="img"
            aria-label="Graphique du rythme des dépenses mensuelles"
          >
            <defs>
              <linearGradient id="spendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f766e" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((step) => {
              const y = padTop + plotH * (1 - step);
              const val = Math.round(maxY * step);
              return (
                <g key={step}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotW}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                  </text>
                </g>
              );
            })}

            {/* Budget pace reference line */}
            {pacePath && (
              <path
                d={pacePath}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            )}

            {/* Area & line */}
            {areaPath && <path d={areaPath} fill="url(#spendAreaGrad)" />}
            {cumulativePath && (
              <path
                d={cumulativePath}
                fill="none"
                stroke="#0f766e"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Daily bars (subtle bottom ticks) & hover columns */}
            {dailySeries.map((pt, idx) => {
              const x = padLeft + (idx / Math.max(1, dailySeries.length - 1)) * plotW;
              const yCum = padTop + plotH - (pt.cumulative / maxY) * plotH;
              const isHovered = hoveredDay === pt.day;
              const colWidth = plotW / dailySeries.length;

              return (
                <g
                  key={pt.day}
                  onMouseEnter={() => setHoveredDay(pt.day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x - colWidth / 2}
                    y={padTop}
                    width={colWidth}
                    height={plotH}
                    fill="transparent"
                  />
                  {isHovered && (
                    <>
                      <line
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={padTop + plotH}
                        stroke="#cbd5e1"
                        strokeWidth="1"
                      />
                      <circle
                        cx={x}
                        cy={yCum}
                        r="4.5"
                        fill="#0f766e"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                    </>
                  )}
                  {(pt.day === 1 || pt.day % 5 === 0 || pt.day === daysInMonth) && (
                    <text
                      x={x}
                      y={padTop + plotH + 18}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      {pt.day}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-0.5 bg-teal-700" aria-hidden="true" />
            <span>Dépenses cumulées</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-4 h-0.5 border-t border-dashed border-slate-400"
              aria-hidden="true"
            />
            <span>Trajectoire budget ({formatCurrency(totalBudget)})</span>
          </div>
        </div>
      </section>

      {/* Category Allocation Breakdown */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Répartition par poste
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Suivi des plafonds mensuels par catégorie
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {categoryBreakdown.map((item) => {
            const pct = item.budget > 0 ? Math.min(100, Math.round(item.ratio * 100)) : item.sharePct;
            const isOver = item.budget > 0 && item.spent > item.budget;
            const isNear = !isOver && item.budget > 0 && item.ratio >= 0.85;

            const barColor = isOver
              ? 'bg-red-600'
              : isNear
              ? 'bg-amber-600'
              : 'bg-teal-700';

            const statusLabel =
              item.budget === 0
                ? `${item.sharePct}%`
                : isOver
                ? 'Dépassé'
                : isNear
                ? 'Seuil proche'
                : 'Maîtrisé';

            const statusTextClass =
              item.budget === 0
                ? 'text-slate-500'
                : isOver
                ? 'text-red-700'
                : isNear
                ? 'text-amber-700'
                : 'text-emerald-700';

            return (
              <div key={item.category} className="group">
                <div className="flex items-baseline justify-between text-sm mb-1.5 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.(item.category)}
                    className="font-medium text-slate-800 hover:text-teal-700 text-left truncate transition-colors focus-visible:outline-none focus-visible:underline"
                    title={`Filtrer les transactions : ${item.category}`}
                  >
                    {item.category}
                  </button>
                  <div className="flex items-baseline gap-2 shrink-0 text-xs">
                    <span className={`font-medium ${statusTextClass}`}>
                      {statusLabel}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 font-medium">
                      {formatCurrency(item.spent)}
                    </span>
                    {item.budget > 0 && (
                      <span className="font-mono tabular-nums text-slate-400">
                        / {formatCurrency(item.budget)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
