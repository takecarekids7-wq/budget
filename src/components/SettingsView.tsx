import React, { useState } from 'react';
import { User, Shield, Download, Upload, Save, Check } from 'lucide-react';
import type { LocalUserProfile } from '../types/finance';

interface SettingsViewProps {
  profile: LocalUserProfile | null;
  onUpdateProfile: (updated: LocalUserProfile) => void;
  savingsTarget: number;
  onUpdateSavingsTarget: (target: number) => void;
  onExportData: () => void;
  onImportData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onNavigateTo404: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  savingsTarget,
  onUpdateSavingsTarget,
  onExportData,
  onImportData,
  onNavigateTo404,
}) => {
  const [firstName, setFirstName] = useState(profile?.firstName || '');
  const [lastName, setLastName] = useState(profile?.lastName || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [targetInput, setTargetInput] = useState(String(savingsTarget));
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const updated: LocalUserProfile = {
      ...profile,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
    };
    onUpdateProfile(updated);
    const numTarget = Number(targetInput) || savingsTarget;
    onUpdateSavingsTarget(numTarget);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-4 px-4 sm:px-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
          Paramètres du Compte
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Gérez vos informations personnelles, votre devise et vos options de sauvegarde locale.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm flex items-center gap-2">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Paramètres enregistrés avec succès !</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">Informations du Profil</h3>
            <p className="text-xs text-slate-500">Modifiez votre nom, prénom et adresse email.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Prénom</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nom</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Adresse email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Devise principale</label>
            <input
              type="text"
              value="FCFA"
              disabled
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Objectif d'épargne mensuel (FCFA)</label>
            <input
              type="number"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              step="5000"
              min="0"
              required
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer les modifications</span>
          </button>
        </div>
      </form>

      {/* Backup & Security Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">Sécurité & Sauvegarde Hors Ligne</h3>
            <p className="text-xs text-slate-500">Exportez ou restaurez vos données financières en format JSON.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={onExportData}
            className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-200"
          >
            <Download className="w-4 h-4 text-teal-700" />
            <span>Télécharger une sauvegarde (JSON)</span>
          </button>

          <label className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-200 cursor-pointer">
            <Upload className="w-4 h-4 text-teal-700" />
            <span>Restaurer une sauvegarde</span>
            <input type="file" accept=".json" onChange={onImportData} className="hidden" />
          </label>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onNavigateTo404}
            className="text-xs text-slate-500 hover:text-teal-700 underline"
          >
            Tester la page d'erreur 404
          </button>
        </div>
      </div>
    </div>
  );
};
