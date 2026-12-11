import React from 'react';
import { AlertCircle, ArrowLeft, Home, HelpCircle } from 'lucide-react';
import type { ActiveView } from '../types/finance';

interface NotFoundViewProps {
  onNavigate: (view: ActiveView) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-6">
      <div className="w-20 h-20 bg-teal-50 text-teal-700 rounded-3xl flex items-center justify-center mx-auto shadow-sm border border-teal-100">
        <AlertCircle className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-mono font-bold tracking-widest text-teal-700 uppercase bg-teal-50 px-3 py-1 rounded-full">
          Erreur 404
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Page introuvable sur ClairBudget
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Désolé, la page ou la section que vous essayez d'atteindre n'existe pas ou a été déplacée.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-left space-y-4 max-w-lg mx-auto">
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Raccourcis utiles
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-teal-50/60 border border-slate-200 hover:border-teal-200 rounded-xl text-left transition-colors group"
          >
            <div className="p-2 bg-white rounded-lg text-teal-700 shadow-sm group-hover:bg-teal-700 group-hover:text-white transition-colors">
              <Home className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">Vue mensuelle</div>
              <div className="text-[11px] text-slate-500">Retour au tableau de bord</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-teal-50/60 border border-slate-200 hover:border-teal-200 rounded-xl text-left transition-colors group"
          >
            <div className="p-2 bg-white rounded-lg text-teal-700 shadow-sm group-hover:bg-teal-700 group-hover:text-white transition-colors">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">FAQ & Aide</div>
              <div className="text-[11px] text-slate-500">Questions fréquentes</div>
            </div>
          </button>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retourner à l'accueil</span>
        </button>
      </div>
    </div>
  );
};
