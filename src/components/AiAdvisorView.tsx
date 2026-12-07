import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckSquare,
  RefreshCw,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, formatCurrency } from '../data/defaultData';
import type {
  AIAnalysisResult,
  ActionPlanItem,
  MonthlyBudgets,
  Transaction,
  UserAdvisorContext,
} from '../types/finance';
import { analyzeExpenseList } from '../utils/budgetAnalyzer';
import {
  recommendFreeCertifications,
  type SkillDomain,
} from '../utils/certificationRecommender';

interface AiAdvisorViewProps {
  monthLabel: string;
  transactions: Transaction[];
  budgets: MonthlyBudgets;
  savingsTarget: number;
  userContext: UserAdvisorContext;
  analysis: AIAnalysisResult | null;
  actionPlan: ActionPlanItem[];
  onUpdateContext: (next: UserAdvisorContext) => void;
  onAnalysisComplete: (result: AIAnalysisResult) => void;
  onTogglePlanItem: (item: Omit<ActionPlanItem, 'completed' | 'addedAt'>) => void;
  onTogglePlanComplete: (id: string) => void;
  onRemovePlanItem: (id: string) => void;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export const AiAdvisorView: React.FC<AiAdvisorViewProps> = ({
  monthLabel,
  transactions,
  budgets,
  savingsTarget,
  userContext,
  analysis,
  actionPlan,
  onUpdateContext,
  onAnalysisComplete,
  onTogglePlanItem,
  onTogglePlanComplete,
  onRemovePlanItem,
}) => {
  const [activeTab, setActiveTab] = useState<'earnings' | 'certs' | 'plan' | 'chat'>('earnings');
  const [domainFilter, setDomainFilter] = useState<SkillDomain | 'all'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Chat state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  const budgetAudit = useMemo(
    () => analyzeExpenseList(transactions, budgets),
    [transactions, budgets]
  );

  const financialSnapshot = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const incomes = transactions.filter((t) => t.type === 'income');
    const totalIncome = incomes.reduce((s, t) => s + t.amount, 0);
    const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);

    const categoryBreakdown = EXPENSE_CATEGORIES.map((category) => {
      const catTx = expenses.filter((t) => t.category === category);
      const spent = catTx.reduce((s, t) => s + t.amount, 0);
      const sharePct = totalExpenses > 0 ? Math.round((spent / totalExpenses) * 100) : 0;
      const topItems = [...catTx]
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 3)
        .map((t) => `${t.label} (${formatCurrency(t.amount)})`);
      return {
        category,
        spent,
        budget: budgets[category] || 0,
        sharePct,
        topItems,
      };
    }).filter((c) => c.spent > 0 || c.budget > 0);

    const recentExpenses = [...expenses]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 20)
      .map((t) => ({
        label: t.label,
        amount: t.amount,
        category: t.category,
        date: t.date,
        recurring: t.recurring,
      }));

    return {
      totalIncome,
      totalExpenses,
      balance: totalIncome - totalExpenses,
      categoryBreakdown,
      recentExpenses,
    };
  }, [transactions, budgets]);

  const instantRecommendedCerts = useMemo(
    () =>
      recommendFreeCertifications({
        interests: userContext.interests,
        profile: userContext.profile,
        domainFilter,
        topSpendingCategories: financialSnapshot.categoryBreakdown
          .slice(0, 3)
          .map((c) => c.category),
        limit: 6,
      }),
    [userContext.interests, userContext.profile, domainFilter, financialSnapshot.categoryBreakdown]
  );

  const savedIds = useMemo(() => new Set(actionPlan.map((i) => i.id)), [actionPlan]);

  const handleRunAnalysis = async () => {
    if (financialSnapshot.recentExpenses.length === 0) {
      setError('Ajoutez au moins une dépense sur ce mois pour que l’IA puisse analyser vos habitudes.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthLabel,
          totalIncome: financialSnapshot.totalIncome,
          totalExpenses: financialSnapshot.totalExpenses,
          savingsTarget,
          categoryBreakdown: financialSnapshot.categoryBreakdown,
          recentExpenses: financialSnapshot.recentExpenses,
          superfluousSummary: {
            superfluousTotal: budgetAudit.superfluousTotal,
            superfluousSharePct: budgetAudit.superfluousSharePct,
            estimatedMonthlySavings: budgetAudit.estimatedMonthlySavings,
            topDrivers: budgetAudit.topSuperfluousDrivers,
          },
          userContext,
        }),
      });

      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Le serveur a renvoyé une réponse non valide. Veuillez relancer le serveur ou vérifier vos secrets API.');
      }

      if (!res.ok) {
        throw new Error(data?.error || 'Impossible de contacter le service d’analyse.');
      }

      onAnalysisComplete({
        ...data,
        generatedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        analyzedMonth: monthLabel,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue lors de l’analyse.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent, presetQuestion?: string) => {
    e.preventDefault();
    const question = (presetQuestion ?? chatInput).trim();
    if (!question || isChatLoading) return;

    const nextHistory: ChatMessage[] = [...chatHistory, { role: 'user', text: question }];
    setChatHistory(nextHistory);
    if (!presetQuestion) setChatInput('');
    setIsChatLoading(true);
    setChatError('');

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: chatHistory,
          financialSummary: {
            monthLabel,
            totalIncome: financialSnapshot.totalIncome,
            totalExpenses: financialSnapshot.totalExpenses,
            balance: financialSnapshot.balance,
            categoryBreakdown: financialSnapshot.categoryBreakdown,
          },
        }),
      });
      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Le serveur a renvoyé une réponse non valide. Veuillez relancer le serveur ou vérifier vos secrets API.');
      }

      if (!res.ok) {
        throw new Error(data?.error || 'Impossible d’obtenir une réponse.');
      }
      setChatHistory([...nextHistory, { role: 'model', text: data.reply }]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Erreur de communication avec le coach IA.');
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Configuration & Trigger Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Analyse IA des dépenses, revenus complémentaires & certifications gratuites
            </h2>
            <p className="text-sm text-slate-600">
              L’analyse croise vos{' '}
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatCurrency(financialSnapshot.totalExpenses)}
              </span>{' '}
              de dépenses sur {monthLabel} avec votre disponibilité pour identifier des pistes de gains concrètes et des formations 100 % gratuites.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>
              {isLoading
                ? 'Analyse en cours...'
                : analysis
                ? 'Actualiser l’analyse IA'
                : 'Analyser mes dépenses'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100">
          <div>
            <label htmlFor="ai-profile" className="block text-xs font-medium text-slate-600 mb-1">
              Situation actuelle
            </label>
            <select
              id="ai-profile"
              value={userContext.profile}
              onChange={(e) =>
                onUpdateContext({
                  ...userContext,
                  profile: e.target.value as UserAdvisorContext['profile'],
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Salarié">Salarié</option>
              <option value="Étudiant">Étudiant</option>
              <option value="Freelance">Freelance / Indépendant</option>
              <option value="En reconversion">En reconversion</option>
            </select>
          </div>

          <div>
            <label htmlFor="ai-hours" className="block text-xs font-medium text-slate-600 mb-1">
              Temps disponible par semaine
            </label>
            <select
              id="ai-hours"
              value={userContext.weeklyHours}
              onChange={(e) =>
                onUpdateContext({
                  ...userContext,
                  weeklyHours: e.target.value as UserAdvisorContext['weeklyHours'],
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="2–3h / sem">2–3h / semaine</option>
              <option value="5h / sem">5h / semaine</option>
              <option value="10h+ / sem">10h+ / semaine</option>
            </select>
          </div>

          <div>
            <label htmlFor="ai-interests" className="block text-xs font-medium text-slate-600 mb-1">
              Domaines ou compétences visées
            </label>
            <input
              id="ai-interests"
              type="text"
              value={userContext.interests}
              onChange={(e) =>
                onUpdateContext({ ...userContext, interests: e.target.value })
              }
              placeholder="Ex : data, cybersécurité, design, services..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}
      </section>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('earnings')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'earnings'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Gagner de l’argent
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('certs')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'certs'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Certifications gratuites
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'plan'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mon plan d’action ({actionPlan.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'chat'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Poser une question
          </button>
        </div>

        {analysis?.generatedAt && (
          <div className="text-xs text-slate-500">
            Analysé pour {analysis.analyzedMonth} à {analysis.generatedAt}
          </div>
        )}
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse"
            >
              <div className="h-4 bg-slate-200 rounded w-1/3" />
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-full" />
              <div className="h-3 bg-slate-100 rounded w-5/6" />
              <div className="h-3 bg-slate-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state before first analysis (only for earnings tab; certs tab shows instant catalog) */}
      {!isLoading && !analysis && activeTab === 'earnings' && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            Prêt à transformer vos dépenses en opportunités
          </h3>
          <p className="text-sm text-slate-500 mt-1.5 max-w-lg mx-auto">
            Cliquez sur « Analyser mes dépenses » ci-dessus pour obtenir un diagnostic chiffré de vos postes clés, 4 pistes de revenus adaptées et 4 certifications gratuites générées sur mesure.
          </p>
          <button
            type="button"
            onClick={handleRunAnalysis}
            className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            Lancer l’analyse de {monthLabel}
          </button>
        </div>
      )}

      {/* Observations summary when analysis exists */}
      {!isLoading && analysis && (activeTab === 'earnings' || activeTab === 'certs') && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {analysis.observations.map((obs, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    Constat 0{idx + 1} ·{' '}
                    <span className="font-mono tabular-nums font-medium text-slate-800">
                      {obs.metricHighlight}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1.5">
                    {obs.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {obs.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-900 text-slate-50 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">Arbitrage immédiat recommandé</div>
              <p className="text-sm text-slate-100 mt-0.5 leading-relaxed">
                {analysis.monthlyOptimizationTip}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: Earning opportunities */}
      {!isLoading && analysis && activeTab === 'earnings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {analysis.earningOpportunities.map((opp) => {
            const planId = `earn-${opp.id}`;
            const isSaved = savedIds.has(planId);
            return (
              <article
                key={opp.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">
                        {opp.category} · Effort {opp.effortLevel.toLowerCase()}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 mt-1">
                        {opp.title}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs text-slate-500">Potentiel estimé</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                        {opp.estimatedMonthlyGain}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                    <span className="font-medium text-slate-800">Lien avec vos dépenses : </span>
                    {opp.spendingConnection}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="text-xs font-medium text-slate-700 mb-2">
                      Plan de démarrage concret
                    </div>
                    <ol className="space-y-1.5 text-sm text-slate-600">
                      {opp.actionSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-xs text-slate-400 mt-0.5 shrink-0">
                            0{i + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onTogglePlanItem({
                        id: planId,
                        kind: 'earning',
                        title: opp.title,
                        subtitle: opp.spendingConnection,
                        meta: `${opp.estimatedMonthlyGain} · Effort ${opp.effortLevel.toLowerCase()}`,
                      })
                    }
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                      isSaved
                        ? 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5" />
                        <span>Dans mon plan d’action</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Enregistrer dans mon plan</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Tab 2: Free certifications (Curated high-ROI recommender + Gemini AI personalized suggestions) */}
      {!isLoading && activeTab === 'certs' && (
        <div className="space-y-6">
          {/* AI-generated personalized certifications when analysis ran */}
          {analysis && analysis.freeCertifications.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Sélection IA liée à vos dépenses de {monthLabel}
                </h3>
                <span className="text-xs text-slate-500">
                  Généré selon votre profil {userContext.profile.toLowerCase()}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {analysis.freeCertifications.map((cert) => {
                  const planId = `cert-${cert.id}`;
                  const isSaved = savedIds.has(planId);
                  return (
                    <article
                      key={cert.id}
                      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs text-slate-500">
                          {cert.provider} · {cert.duration} · Gratuit
                        </div>
                        <h4 className="text-base font-semibold text-slate-900 mt-1">
                          {cert.title}
                        </h4>
                        <div className="text-xs font-medium text-teal-800 mt-1">
                          Compétence : {cert.skillArea}
                        </div>

                        <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                          <span className="font-medium text-slate-800">Pourquoi pour vous : </span>
                          {cert.whyRecommended}
                        </p>
                        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                          <span className="font-medium text-slate-800">Débouché revenu : </span>
                          {cert.incomeUnlock}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <a
                          href={cert.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-900 hover:underline"
                        >
                          <span>Accéder au parcours gratuit</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            onTogglePlanItem({
                              id: planId,
                              kind: 'certification',
                              title: cert.title,
                              subtitle: cert.incomeUnlock,
                              meta: `${cert.provider} · ${cert.duration} · Gratuit`,
                              url: cert.officialUrl,
                            })
                          }
                          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                            isSaved
                              ? 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5" />
                              <span>Suivi activé</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" />
                              <span>Ajouter au plan</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* Curated high-value certifications matched to user interests */}
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Recommandations ciblées par intérêts & compétences à forte valeur ajoutée
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Classement dynamique (Coursera, Google Digital Garage, freeCodeCamp, ANSSI, Microsoft Learn) selon « {userContext.interests || 'tous domaines'} »
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                {(
                  [
                    'all',
                    'Tech & Data',
                    'Productivité & IA',
                    'Marketing & Acquisition',
                    'Cybersécurité & Cloud',
                    'Gestion & Finance',
                  ] as const
                ).map((domain) => (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => setDomainFilter(domain)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      domainFilter === domain
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {domain === 'all' ? 'Tous domaines' : domain}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {instantRecommendedCerts.map((cert) => {
                const planId = `curated-${cert.id}`;
                const isSaved = savedIds.has(planId);
                return (
                  <article
                    key={cert.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs text-slate-500">
                        {cert.provider} · {cert.duration} · Valeur {cert.skillValue.toLowerCase()}
                      </div>
                      <h4 className="text-base font-semibold text-slate-900 mt-1">
                        {cert.title}
                      </h4>
                      <div className="text-xs font-medium text-teal-800 mt-1">
                        {cert.domain} · {cert.freeAccessNote}
                      </div>

                      <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                        <span className="font-medium text-slate-800">Pertinence : </span>
                        {cert.matchReason}
                      </p>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        <span className="font-medium text-slate-800">Impact revenus long terme : </span>
                        {cert.longTermIncomeImpact}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <a
                        href={cert.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-900 hover:underline"
                      >
                        <span>Voir la certification gratuite</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          onTogglePlanItem({
                            id: planId,
                            kind: 'certification',
                            title: cert.title,
                            subtitle: cert.longTermIncomeImpact,
                            meta: `${cert.provider} · ${cert.duration} · ${cert.freeAccessNote}`,
                            url: cert.officialUrl,
                          })
                        }
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                          isSaved
                            ? 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5" />
                            <span>Suivi activé</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>Ajouter au plan</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Saved Action Plan */}
      {activeTab === 'plan' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Votre feuille de route personnelle
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cochez les pistes de revenus et certifications gratuites au fur et à mesure
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600">
              {actionPlan.filter((i) => i.completed).length} / {actionPlan.length} terminé(s)
            </div>
          </div>

          {actionPlan.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <p className="text-sm font-medium text-slate-900">
                Aucun élément enregistré dans votre plan d’action
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Lancez une analyse IA puis cliquez sur « Enregistrer dans mon plan » sur les conseils ou certifications qui vous intéressent.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {actionPlan.map((item) => (
                <li
                  key={item.id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onTogglePlanComplete(item.id)}
                      className="mt-0.5 text-slate-500 hover:text-teal-700 transition-colors"
                      aria-label={item.completed ? 'Marquer à faire' : 'Marquer terminé'}
                    >
                      {item.completed ? (
                        <CheckSquare className="w-5 h-5 text-teal-700" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                    <div>
                      <div className="text-xs text-slate-500">
                        {item.kind === 'certification' ? 'Certification gratuite' : 'Piste de revenu'} ·{' '}
                        {item.meta}
                      </div>
                      <div
                        className={`text-sm font-semibold mt-0.5 ${
                          item.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </div>
                      <p className="text-sm text-slate-600 mt-1">{item.subtitle}</p>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline mt-1.5"
                        >
                          <span>Ouvrir le site officiel</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePlanItem(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-700 rounded-md hover:bg-red-50 transition-colors shrink-0"
                    aria-label="Retirer du plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Tab 4: Interactive AI Coach Q&A */}
      {activeTab === 'chat' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Coach budgétaire & carrière IA
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Posez une question précise sur vos dépenses de {monthLabel}, une certification gratuite ou un complément de revenu
            </p>
          </div>

          <div className="p-6 space-y-4 min-h-[280px] max-h-[460px] overflow-y-auto bg-slate-50/40">
            {chatHistory.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  Exemples de questions adaptées à votre mois :
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Quels abonnements réduire en priorité ce mois-ci ?',
                    'Quelle certification gratuite choisir pour gagner 150 000 FCFA de plus par mois ?',
                    'Comment monétiser mes compétences avec 5h par semaine ?',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={(e) => handleSendChat(e, preset)}
                      className="text-left px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-teal-700 hover:text-teal-800 rounded-lg transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-teal-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))
            )}
            {isChatLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500">
                  Rédaction de la réponse...
                </div>
              </div>
            )}
          </div>

          {chatError && (
            <div className="px-6 py-2 text-xs text-red-700 bg-red-50 border-t border-red-200">
              {chatError}
            </div>
          )}

          <form
            onSubmit={(e) => handleSendChat(e)}
            className="p-4 border-t border-slate-200 bg-white flex items-center gap-3"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Posez votre question sur votre budget ou les certifications..."
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || isChatLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Envoyer</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
