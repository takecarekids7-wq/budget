import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckSquare,
  Compass,
  GraduationCap,
  Square,
  Trash2,
} from 'lucide-react';
import { formatCurrency } from '../data/defaultData';
import type {
  AIAnalysisResult,
  ActionPlanItem,
  MonthlyBudgets,
  Transaction,
  UserAdvisorContext,
} from '../types/finance';
import {
  CURATED_FREE_CERTIFICATIONS,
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

const DOMAIN_OPTIONS: Array<{ id: SkillDomain | 'all'; label: string }> = [
  { id: 'all', label: 'Tous les domaines' },
  { id: 'Tech & Data', label: 'Tech & Data' },
  { id: 'Marketing & Acquisition', label: 'Marketing & Digital' },
  { id: 'Cybersécurité & Cloud', label: 'Cybersécurité & Cloud' },
  { id: 'Productivité & IA', label: 'Productivité & IA' },
  { id: 'Gestion & Finance', label: 'Gestion & Finance' },
];

export const AiAdvisorView: React.FC<AiAdvisorViewProps> = ({
  userContext,
  actionPlan,
  onUpdateContext,
  onTogglePlanItem,
  onTogglePlanComplete,
  onRemovePlanItem,
}) => {
  const [activeTab, setActiveTab] = useState<'certs' | 'plan'>('certs');
  const [domainFilter, setDomainFilter] = useState<SkillDomain | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const recommendations = useMemo(
    () =>
      recommendFreeCertifications({
        interests: userContext.interests,
        profile: userContext.profile,
        domainFilter,
        limit: 12,
      }),
    [userContext.interests, userContext.profile, domainFilter]
  );

  const filteredCatalog = useMemo(() => {
    return CURATED_FREE_CERTIFICATIONS.filter((cert) => {
      const matchDomain = domainFilter === 'all' || cert.domain === domainFilter;
      const matchSearch =
        !searchQuery.trim() ||
        cert.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cert.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cert.keywords.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchDomain && matchSearch;
    });
  }, [domainFilter, searchQuery]);

  const savedIds = useMemo(() => new Set(actionPlan.map((i) => i.id)), [actionPlan]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-800 rounded-full text-xs font-medium mb-3">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Montée en compétences & Opportunités de revenus</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Certifications 100% Gratuites & Carrière
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Découvrez des certifications professionnelles reconnues (Google, Coursera, ANSSI, Microsoft, HubSpot, freeCodeCamp) pour valoriser votre profil, acquérir des compétences à forte valeur ajoutée et augmenter vos revenus à long terme.
          </p>
        </div>

        {/* Profile Selector */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 w-full md:w-80 shrink-0 space-y-3">
          <div className="text-xs font-semibold text-slate-800">Votre profil professionnel :</div>
          <div className="grid grid-cols-2 gap-2">
            {(['Salarié', 'Étudiant', 'Freelance', 'En reconversion'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onUpdateContext({ ...userContext, profile: p })}
                className={`py-1.5 px-2.5 text-xs font-medium rounded-lg transition-colors border ${
                  userContext.profile === p
                    ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="user-interests" className="block text-[11px] font-medium text-slate-500 mb-1">
              Centres d'intérêt & compétences cibles
            </label>
            <input
              id="user-interests"
              type="text"
              value={userContext.interests}
              onChange={(e) => onUpdateContext({ ...userContext, interests: e.target.value })}
              placeholder="Ex : Data, marketing, python, gestion..."
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('certs')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'certs'
              ? 'border-teal-700 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Catalogue & Recommandations ({filteredCatalog.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('plan')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'plan'
              ? 'border-teal-700 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>Mon plan d'apprentissage ({actionPlan.length})</span>
        </button>
      </div>

      {activeTab === 'certs' && (
        <div className="space-y-6">
          {/* Domain & Search filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {DOMAIN_OPTIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDomainFilter(d.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    domainFilter === d.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une certification..."
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>

          {/* Certifications Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCatalog.map((cert) => {
              const isSaved = savedIds.has(cert.id);
              return (
                <div
                  key={cert.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-mono font-medium bg-teal-50 text-teal-800 px-2 py-0.5 rounded">
                        {cert.domain}
                      </span>
                      <span className="text-xs font-mono text-slate-500">{cert.duration}</span>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {cert.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-600 mt-0.5">{cert.provider}</p>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs text-slate-700 space-y-1">
                      <div className="font-semibold text-emerald-800">Impact revenus :</div>
                      <p className="text-slate-600">{cert.longTermIncomeImpact}</p>
                    </div>

                    <div className="text-[11px] font-mono text-teal-800 bg-teal-50/60 px-2 py-1 rounded">
                      ✓ {cert.freeAccessNote}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onTogglePlanItem({
                          id: cert.id,
                          kind: 'certification',
                          title: cert.title,
                          subtitle: cert.provider,
                          meta: `${cert.duration} · ${cert.freeAccessNote}`,
                          url: cert.officialUrl,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                        isSaved
                          ? 'bg-teal-50 text-teal-800 border border-teal-200'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      <span>{isSaved ? 'Dans mon plan' : 'Ajouter au plan'}</span>
                    </button>

                    <a
                      href={cert.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                    >
                      <span>Accéder au cours</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'plan' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Mon Plan de Certifications & Objectifs
          </h3>
          <p className="text-xs text-slate-500 mb-6">
            Suivez votre progression dans l'apprentissage de vos nouvelles compétences professionnelles.
          </p>

          {actionPlan.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-slate-500">
                Vous n'avez pas encore ajouté de certification à votre plan d'apprentissage.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('certs')}
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                Explorer le catalogue
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {actionPlan.map((item) => (
                <div
                  key={item.id}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onTogglePlanComplete(item.id)}
                      className="text-teal-700 hover:text-teal-900 shrink-0"
                      aria-label="Marquer comme complété"
                    >
                      {item.completed ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <h4
                        className={`text-sm font-semibold truncate ${
                          item.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.subtitle} · {item.meta}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors inline-flex items-center gap-1"
                      >
                        <span>Cours</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemovePlanItem(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      title="Retirer"
                      aria-label="Retirer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
