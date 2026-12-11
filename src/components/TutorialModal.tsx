import React, { useState } from 'react';
import { Compass, ArrowRight, ArrowLeft, CheckCircle2, PiggyBank, Receipt, SlidersHorizontal } from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const steps = [
    {
      title: 'Bienvenue sur ClairBudget !',
      subtitle: 'Votre assistant de gestion financière en FCFA',
      description: 'Découvrez comment maîtriser votre budget mensuel, suivre vos dépenses quotidiennes et planifier votre épargne en toute simplicité.',
      icon: PiggyBank,
      badge: 'Étape 1 sur 4',
    },
    {
      title: '1. Saisissez votre revenu',
      subtitle: 'Démarrez chaque mois sur de bonnes bases',
      description: 'Dès l’ouverture d’un mois, indiquez votre revenu global (salaire, freelance). Vous pouvez ensuite noter vos dépenses chaque jour en un clin d’œil.',
      icon: Receipt,
      badge: 'Étape 2 sur 4',
    },
    {
      title: '2. Suivez vos budgets & catégories',
      subtitle: 'Gardez le contrôle de vos sorties',
      description: 'Visualisez la répartition de vos dépenses (loyer, nourriture, loisirs, transport) par rapport à vos plafonds budgétaires en FCFA.',
      icon: SlidersHorizontal,
      badge: 'Étape 3 sur 4',
    },
    {
      title: '3. Certifications gratuites & Mode hors ligne',
      subtitle: 'Augmentez vos revenus à long terme',
      description: 'Accédez à notre catalogue de certifications 100% gratuites (Google, Coursera, ANSSI) et profitez d’un fonctionnement 100% hors ligne sécurisé.',
      icon: Compass,
      badge: 'Étape 4 sur 4',
    },
  ];

  const current = steps[step];
  const IconComponent = current.icon;

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 text-slate-100 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono bg-teal-500/10 text-teal-400 px-2.5 py-1 rounded-full">
            {current.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Passer le tutoriel
          </button>
        </div>

        <div className="text-center space-y-3 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center mx-auto">
            <IconComponent className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-xl font-bold tracking-tight text-white">{current.title}</h3>
            <p className="text-xs font-medium text-teal-400 mt-1">{current.subtitle}</p>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md mx-auto pt-1">
            {current.description}
          </p>
        </div>

        {/* Progress Dots */}
        <div className="flex justify-center gap-1.5 py-2">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === step ? 'w-8 bg-teal-500' : 'w-2 bg-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handlePrev}
            disabled={step === 0}
            className={`px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5 ${
              step === 0 ? 'opacity-40 cursor-not-allowed text-slate-500' : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Précédent</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="flex-1 px-4 py-2.5 text-xs font-medium text-white bg-teal-600 hover:bg-teal-500 rounded-xl transition-colors shadow-lg shadow-teal-900/30 flex items-center justify-center gap-2"
          >
            <span>{step === steps.length - 1 ? 'Commencer à utiliser l’application' : 'Suivant'}</span>
            {step === steps.length - 1 ? <CheckCircle2 className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
