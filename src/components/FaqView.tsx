import React from 'react';
import { HelpCircle, ChevronRight } from 'lucide-react';

interface FaqViewProps {
  onBackToApp?: () => void;
}

export const FaqView: React.FC<FaqViewProps> = ({ onBackToApp }) => {
  const faqList = [
    {
      q: 'Comment gérer efficacement son budget en FCFA au Cameroun et en Afrique francophone ?',
      a: 'Gérer son budget en FCFA repose sur la règle de base : noter régulièrement ses rentrées d’argent (salaire, activités annexes) et catégoriser ses dépenses quotidiennes (loyer, nourriture, transport, loisirs). ClairBudget automatise ce suivi en FCFA et vous aide à identifier vos postes de dépenses superflues.',
    },
    {
      q: 'L’application ClairBudget fonctionne-t-elle sans connexion Internet ?',
      a: 'Oui ! ClairBudget est conçue pour fonctionner à 100% hors ligne. Toutes vos données financières sont stockées en toute sécurité sur votre appareil, ce qui vous permet de noter vos dépenses même en zone de connexion instable ou absente.',
    },
    {
      q: 'Comment épargner plus facilement chaque mois avec un salaire en FCFA ?',
      a: 'Pour épargner efficacement, fixez-vous un objectif d’épargne mensuel dès la réception de vos revenus. Suivez votre solde disponible en temps réel sur ClairBudget et utilisez nos recommandations pour identifier les petites dépenses compressibles.',
    },
    {
      q: 'Quelles sont les certifications gratuites recommandées pour augmenter ses revenus ?',
      a: 'ClairBudget propose un catalogue de certifications 100% gratuites reconnues (Google Digital Garage, Coursera en mode audit, ANSSI, HubSpot, freeCodeCamp) qui permettent d’acquérir des compétences à forte valeur ajoutée en marketing, data analysis ou tech pour booster votre employabilité.',
    },
    {
      q: 'Mes données financières sont-elles sécurisées sur mon appareil ?',
      a: 'Absolument. Aucune donnée financière personnelle n’est partagée. Tout réside localement sur votre navigateur avec des options de sauvegarde et d’export au format JSON pour ne jamais perdre vos informations.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4 px-4 sm:px-6">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-800 rounded-full text-xs font-medium">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Centre d'aide & Questions fréquentes</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
          FAQ — Gestion Budgétaire en FCFA & Épargne
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto">
          Tout ce que vous devez savoir pour maîtriser votre budget, épargner et progresser financièrement en Afrique francophone.
        </p>
      </div>

      <div className="space-y-4">
        {faqList.map((item, idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-2">
            <h3 className="text-base font-semibold text-slate-900 flex items-start gap-2">
              <span className="text-teal-700 font-bold">Q{idx + 1}.</span>
              <span>{item.q}</span>
            </h3>
            <p className="text-sm text-slate-600 pl-6 leading-relaxed">
              {item.a}
            </p>
          </div>
        ))}
      </div>

      {onBackToApp && (
        <div className="text-center pt-4">
          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors shadow-sm"
          >
            <span>Retour à l'application</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
