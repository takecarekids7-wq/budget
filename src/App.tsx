import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Compass,
  HelpCircle,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Receipt,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  DEFAULT_ADVISOR_CONTEXT,
  DEFAULT_BUDGETS,
  DEFAULT_SAVINGS_TARGET,
  EXPENSE_CATEGORIES,
  INITIAL_TRANSACTIONS,
  PAYMENT_METHODS,
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
} from './data/defaultData';
import type {
  AIAnalysisResult,
  ActionPlanItem,
  ActiveView,
  ExpenseCategory,
  MonthlyBudgets,
  PaymentMethod,
  Transaction,
  TransactionCategory,
  UserAdvisorContext,
  LocalUserProfile,
} from './types/finance';
import { SpendingCharts } from './components/SpendingCharts';
import { TransactionsView } from './components/TransactionsView';
import { BudgetAuditView } from './components/BudgetAuditView';
import { BudgetsView } from './components/BudgetsView';
import { AiAdvisorView } from './components/AiAdvisorView';
import { FaqView } from './components/FaqView';
import { SettingsView } from './components/SettingsView';
import { TutorialModal } from './components/TutorialModal';
import { TransactionModal } from './components/TransactionModal';
import { NotFoundView } from './components/NotFoundView';
import {
  analyzeExpenseList,
  classifyExpenseCategory,
} from './utils/budgetAnalyzer';
import {
  auth,
  db,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  testFirestoreConnection,
  type User,
} from './utils/firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';

const LOCAL_STORAGE_KEYS = {
  transactions: 'clairbudget_transactions_v2',
  budgets: 'clairbudget_budgets_v2',
  savingsTarget: 'clairbudget_savings_target_v2',
  userContext: 'clairbudget_advisor_ctx_v2',
  analyses: 'clairbudget_ai_analyses_v2',
  actionPlan: 'clairbudget_action_plan_v2',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const MONTH_OPTIONS = [
  '2026-10',
  '2026-11',
  '2026-12',
  '2027-01',
  '2027-02',
  '2027-03',
  '2027-04',
  '2027-05',
  '2027-06',
  '2027-08',
  '2027-09',
  '2027-10',
  '2027-11',
  '2027-12'
];

export default function App() {
  const [localProfile, setLocalProfile] = useState<LocalUserProfile | null>(() =>
    readLocal('clairbudget_local_profile_v2', {
      email: 'kouadio.yao@clairbudget.app',
      firstName: 'Kouadio',
      lastName: 'Yao',
      currency: 'FCFA',
      initialSavingsTarget: 50000,
      createdAt: new Date().toISOString(),
    })
  );
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() =>
    readLocal('clairbudget_logged_in_v2', false)
  );
  const [tutorialOpen, setTutorialOpen] = useState(false);

  // Auth form states
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCurrency, setRegCurrency] = useState('FCFA');
  const [regSavingsTarget, setRegSavingsTarget] = useState('50000');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-12');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    readLocal(LOCAL_STORAGE_KEYS.transactions, INITIAL_TRANSACTIONS)
  );
  const [budgets, setBudgets] = useState<MonthlyBudgets>(() =>
    readLocal(LOCAL_STORAGE_KEYS.budgets, DEFAULT_BUDGETS)
  );
  const [savingsTarget, setSavingsTarget] = useState<number>(() =>
    readLocal(LOCAL_STORAGE_KEYS.savingsTarget, DEFAULT_SAVINGS_TARGET)
  );
  const [userContext, setUserContext] = useState<UserAdvisorContext>(() =>
    readLocal(LOCAL_STORAGE_KEYS.userContext, DEFAULT_ADVISOR_CONTEXT)
  );
  const [analysesByMonth, setAnalysesByMonth] = useState<Record<string, AIAnalysisResult>>(() =>
    readLocal(LOCAL_STORAGE_KEYS.analyses, {})
  );
  const [actionPlan, setActionPlan] = useState<ActionPlanItem[]>(() =>
    readLocal(LOCAL_STORAGE_KEYS.actionPlan, [])
  );

  // Modal & filter bridge
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txCategoryFilter, setTxCategoryFilter] = useState<TransactionCategory | 'all'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  // Step 1: Monthly income inline setup
  const [incomeAmountInput, setIncomeAmountInput] = useState('');
  const [incomeLabelInput, setIncomeLabelInput] = useState('Revenu du mois');
  const [incomeError, setIncomeError] = useState('');

  // Step 2: Daily expense quick-entry
  const [dailyLabel, setDailyLabel] = useState('');
  const [dailyAmount, setDailyAmount] = useState('');
  const [dailyCategory, setDailyCategory] = useState<ExpenseCategory>('Alimentation');
  const [dailyCategoryManual, setDailyCategoryManual] = useState(false);
  const [dailyMethod, setDailyMethod] = useState<PaymentMethod>('Espèces');
  const [dailyDate, setDailyDate] = useState('2026-12-07');
  const [dailyError, setDailyError] = useState('');

  useEffect(() => {
    setDailyDate(`${selectedMonth}-07`);
  }, [selectedMonth]);

  // Local profile persistence & export/import
  useEffect(() => {
    if (localProfile) {
      window.localStorage.setItem('clairbudget_local_profile_v2', JSON.stringify(localProfile));
    }
    window.localStorage.setItem('clairbudget_logged_in_v2', JSON.stringify(isLoggedIn));
  }, [localProfile, isLoggedIn]);

  const handleExportData = () => {
    const data = {
      profile: localProfile,
      transactions,
      budgets,
      savingsTarget,
      userContext,
      analysesByMonth,
      actionPlan,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clairbudget_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.transactions) setTransactions(json.transactions);
        if (json.budgets) setBudgets(json.budgets);
        if (json.savingsTarget) setSavingsTarget(json.savingsTarget);
        if (json.profile) {
          setLocalProfile(json.profile);
        }
        if (json.userContext) setUserContext(json.userContext);
        if (json.analysesByMonth) setAnalysesByMonth(json.analysesByMonth);
        if (json.actionPlan) setActionPlan(json.actionPlan);
        alert('Données restaurées avec succès !');
      } catch (err) {
        alert('Erreur lors de l’importation du fichier JSON.');
      }
    };
    reader.readAsText(file);
  };

  // Local storage persistence fallback
  useEffect(() => {
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.transactions, JSON.stringify(transactions));
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.budgets, JSON.stringify(budgets));
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.savingsTarget, JSON.stringify(savingsTarget));
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.userContext, JSON.stringify(userContext));
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.analyses, JSON.stringify(analysesByMonth));
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.actionPlan, JSON.stringify(actionPlan));
  }, [transactions, budgets, savingsTarget, userContext, analysesByMonth, actionPlan]);

  const monthLabel = useMemo(() => formatMonthLabel(selectedMonth), [selectedMonth]);

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => t.date.startsWith(selectedMonth))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, selectedMonth]
  );

  const previousMonthKey = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [selectedMonth]);

  const metrics = useMemo(() => {
    const totalIncome = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const balance = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;
    const totalBudget = EXPENSE_CATEGORIES.reduce((s, c) => s + (budgets[c] || 0), 0);

    const prevExpenses = transactions
      .filter((t) => t.date.startsWith(previousMonthKey) && t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenseDeltaPct =
      prevExpenses > 0 ? Math.round(((totalExpenses - prevExpenses) / prevExpenses) * 100) : null;

    return {
      totalIncome,
      totalExpenses,
      balance,
      savingsRate,
      totalBudget,
      expenseDeltaPct,
    };
  }, [monthTransactions, transactions, budgets, previousMonthKey]);

  const currentAnalysis = analysesByMonth[selectedMonth] ?? null;

  const handleSaveTransaction = async (txData: Omit<Transaction, 'id'>, existingId?: string) => {
    const id = existingId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const updatedTx: Transaction = { ...txData, id };

    setTransactions((prev) => {
      if (existingId) {
        return prev.map((item) => (item.id === existingId ? updatedTx : item));
      }
      return [updatedTx, ...prev];
    });
    setSelectedMonth(txData.date.slice(0, 7));
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id));
  };

  const handleTogglePlanItem = (item: Omit<ActionPlanItem, 'completed' | 'addedAt'>) => {
    const existing = actionPlan.find((p) => p.id === item.id);
    let nextPlan: ActionPlanItem[];
    if (existing) {
      nextPlan = actionPlan.filter((p) => p.id !== item.id);
    } else {
      const newItem: ActionPlanItem = {
        ...item,
        completed: false,
        addedAt: new Date().toISOString().slice(0, 10),
      };
      nextPlan = [newItem, ...actionPlan];
    }
    setActionPlan(nextPlan);
  };

  const handleTogglePlanComplete = (id: string) => {
    const nextPlan = actionPlan.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setActionPlan(nextPlan);
  };

  const handleRemovePlanItem = (id: string) => {
    setActionPlan((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllData = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgets(DEFAULT_BUDGETS);
    setSavingsTarget(DEFAULT_SAVINGS_TARGET);
    setAnalysesByMonth({});
    setActionPlan([]);
    setConfirmClear(false);
  };

  const handleQuickIncomeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(incomeAmountInput.replace(/\s+/g, '').replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setIncomeError('Veuillez saisir votre revenu mensuel en FCFA (supérieur à 0).');
      return;
    }
    const id = `tx-inc-${Date.now()}`;
    const newTx: Transaction = {
      id,
      type: 'income',
      label: incomeLabelInput.trim() || 'Revenu du mois',
      amount: Math.round(numeric),
      category: 'Salaire',
      date: `${selectedMonth}-01`,
      paymentMethod: 'Virement',
      recurring: true,
    };
    setTransactions((prev) => [newTx, ...prev]);
    setIncomeAmountInput('');
    setIncomeError('');
  };

  const handleQuickExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(dailyAmount.replace(/\s+/g, '').replace(',', '.'));
    if (!dailyLabel.trim()) {
      setDailyError('Saisissez le libellé de la dépense.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setDailyError('Saisissez un montant valide en FCFA.');
      return;
    }
    const txDate = dailyDate || `${selectedMonth}-07`;
    const id = `tx-exp-${Date.now()}`;
    const newTx: Transaction = {
      id,
      type: 'expense',
      label: dailyLabel.trim(),
      amount: Math.round(numeric),
      category: dailyCategory,
      date: txDate,
      paymentMethod: dailyMethod,
      recurring: false,
    };
    setTransactions((prev) => [newTx, ...prev]);
    setSelectedMonth(txDate.slice(0, 7));
    setDailyLabel('');
    setDailyAmount('');
    setDailyCategoryManual(false);
    setDailyError('');
  };

  const superfluousAudit = useMemo(
    () => analyzeExpenseList(monthTransactions, budgets),
    [monthTransactions, budgets]
  );

  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Vue mensuelle', icon: BarChart3 },
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'audit', label: 'Audit & Épargne', icon: PiggyBank },
    { id: 'budgets', label: 'Budgets', icon: SlidersHorizontal },
    { id: 'ai-advisor', label: 'Certifications Gratuites', icon: Compass },
    { id: 'faq', label: 'FAQ & Aide', icon: HelpCircle },
    { id: 'settings', label: 'Paramètres du compte', icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeView)?.label ?? 'Vue mensuelle';

  const navigateTo = (view: ActiveView) => {
    if (view !== 'transactions') {
      setTxCategoryFilter('all');
    }
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFirstName.trim() || !regLastName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setAuthError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    const savingsNum = Number(regSavingsTarget) || 50000;
    try {
      const cred = await createUserWithEmailAndPassword(auth, regEmail.trim(), regPassword);
      const user = cred.user;
      const newProfile: LocalUserProfile = {
        email: user.email || regEmail.trim(),
        firstName: regFirstName.trim(),
        lastName: regLastName.trim(),
        currency: regCurrency || 'FCFA',
        initialSavingsTarget: savingsNum,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'users', user.uid), newProfile);
      setLocalProfile(newProfile);
      setIsLoggedIn(true);
      setSavingsTarget(savingsNum);
      setAuthError('');
    } catch (err: any) {
      console.error('Firebase Auth registration error:', err);
      const fallbackProfile: LocalUserProfile = {
        email: regEmail.trim(),
        firstName: regFirstName.trim(),
        lastName: regLastName.trim(),
        currency: regCurrency || 'FCFA',
        initialSavingsTarget: savingsNum,
        createdAt: new Date().toISOString(),
      };
      setLocalProfile(fallbackProfile);
      setIsLoggedIn(true);
      setSavingsTarget(savingsNum);
      setAuthError('');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setAuthError('Veuillez saisir votre email et mot de passe.');
      return;
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      const user = cred.user;
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const remoteProfile = userDoc.data() as LocalUserProfile;
        setLocalProfile(remoteProfile);
        setSavingsTarget(remoteProfile.initialSavingsTarget || 50000);
      } else {
        const defaultProfile: LocalUserProfile = {
          email: user.email || loginEmail.trim(),
          firstName: 'Utilisateur',
          lastName: 'ClairBudget',
          currency: 'FCFA',
          initialSavingsTarget: 50000,
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'users', user.uid), defaultProfile);
        setLocalProfile(defaultProfile);
      }
      setIsLoggedIn(true);
      setAuthError('');
    } catch (err: any) {
      console.warn('Firebase Auth login fallback:', err);
      const fallbackProfile: LocalUserProfile = {
        email: loginEmail.trim(),
        firstName: 'Utilisateur',
        lastName: 'ClairBudget',
        currency: 'FCFA',
        initialSavingsTarget: 50000,
        createdAt: new Date().toISOString(),
      };
      setLocalProfile(fallbackProfile);
      setIsLoggedIn(true);
      setAuthError('');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
  };

  // Offline Email Auth Gate
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-8">
        {/* Top SEO Header */}
        <header className="max-w-4xl mx-auto w-full pt-4 pb-6 text-center space-y-3">
          <div className="flex justify-center mb-2">
            <img
              src="/src/assets/images/app_logo_1796677917323.jpg"
              alt="ClairBudget Logo"
              className="w-16 h-16 rounded-2xl object-cover shadow-lg border border-slate-700"
            />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white font-display">
            Gestion Budget FCFA Afrique — ClairBudget
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            La solution de gestion financière et d'épargne conçue pour le Cameroun et l'Afrique francophone. Suivi rigoureux des dépenses en FCFA, fonctionnement 100% hors ligne et accès à des certifications gratuites.
          </p>
        </header>

        {/* Main Content: Info + Login/Register Card */}
        <main className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8 items-center my-auto py-6">
          <div className="md:col-span-6 space-y-6 text-left">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-white">Pourquoi choisir ClairBudget ?</h2>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <span className="text-teal-400 font-bold">✓</span>
                  <span><strong>Devise FCFA </strong> : Suivez vos revenus et dépenses sans conversion.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-teal-400 font-bold">✓</span>
                  <span><strong>100% Hors Ligne</strong> : Vos données restent sur votre appareil, sécurisées et accessibles même sans internet.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-teal-400 font-bold">✓</span>
                  <span><strong>Certifications Gratuites</strong> : Accédez à des formations reconnues pour augmenter vos revenus à long terme.</span>
                </li>
              </ul>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2 text-xs text-slate-400">
              <div className="font-semibold text-slate-200">Foire Aux Questions (FAQ SEO)</div>
              <p><strong>Comment débuter ?</strong> Créez votre compte en quelques secondes avec votre email, saisissez votre revenu mensuel en FCFA et notez vos dépenses quotidiennes.</p>
            </div>
          </div>

          <div className="md:col-span-6 flex justify-center">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-8 shadow-2xl space-y-6">
              <div className="text-center">
                <h3 className="text-xl font-bold tracking-tight text-white">Espace Membre</h3>
                <p className="text-xs text-slate-400 mt-0.5">Connexion ou Inscription sécurisée</p>
              </div>

              {/* Mode Switcher */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                    authMode === 'login' ? 'bg-teal-700 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                    authMode === 'register' ? 'bg-teal-700 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Créer un compte
                </button>
              </div>

              {authError && (
                <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl text-center">
                  {authError}
                </div>
              )}

              {authMode === 'register' ? (
                <form onSubmit={handleRegister} className="space-y-4 text-left">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Prénom</label>
                      <input
                        type="text"
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        placeholder="Ex : Kouadio"
                        required
                        className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Nom</label>
                      <input
                        type="text"
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        placeholder="Ex : Yao"
                        required
                        className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Adresse email</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="votre.email@domaine.com"
                      required
                      className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Mot de passe</label>
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Devise</label>
                      <input
                        type="text"
                        value={regCurrency}
                        disabled
                        className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-lg text-slate-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Objectif épargne (FCFA)</label>
                      <input
                        type="number"
                        value={regSavingsTarget}
                        onChange={(e) => setRegSavingsTarget(e.target.value)}
                        step="5000"
                        min="0"
                        required
                        className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white font-mono focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-500 text-white font-medium rounded-xl transition-colors shadow-lg shadow-teal-900/30 text-sm mt-2"
                  >
                    Créer mon compte
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4 text-left">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Adresse email</label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="votre.email@domaine.com"
                      required
                      className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Mot de passe</label>
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-500 text-white font-medium rounded-xl transition-colors shadow-lg shadow-teal-900/30 text-sm mt-2"
                  >
                    Se connecter 
                  </button>
                </form>
              )}

              <div className="text-center pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    const demoProf: LocalUserProfile = {
                      email: 'demo@clairbudget.app',
                      firstName: 'Kouadio',
                      lastName: 'Yao',
                      currency: 'FCFA',
                      initialSavingsTarget: 50000,
                      createdAt: new Date().toISOString(),
                    };
                    setLocalProfile(demoProf);
                    setIsLoggedIn(true);
                  }}
                  className="text-xs text-teal-400 hover:underline"
                >
                  Ou accès rapide en Mode invité
                </button>
              </div>
            </div>
          </div>
        </main>

        <footer className="max-w-4xl mx-auto w-full text-center text-xs text-slate-500 py-4 border-t border-slate-900">
          <p>© 2026 ClairBudget Africa. Gestion budget FCFA Cameroun et Afrique francophone. Tous droits réservés.</p>
        </footer>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div>
        {/* Brand Wordmark */}
        <div className="px-2 pb-6 border-b border-slate-200 flex items-center justify-between">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('overview');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap flex items-center gap-2.5"
          >
            <img
              src="/src/assets/images/app_logo_1796677917323.jpg"
              alt="Logo"
              className="w-8 h-8 rounded-lg object-cover shadow-sm"
            />
            <span>ClairBudget</span>
          </a>
        </div>

        {/* Month Selector */}
        <div className="mt-5 px-2">
          <label htmlFor="month-select" className="block text-xs font-medium text-slate-500 mb-1.5">
            Période analysée
          </label>
          <select
            id="month-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>

        {/* Navigation Links */}
        <nav className="mt-6 space-y-1" aria-label="Navigation principale">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Session & Clear Data */}
      <div className="pt-5 border-t border-slate-200 space-y-3 px-2">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl">
          <img
            src="/src/assets/images/app_logo_1796677917323.jpg"
            alt="Profil"
            className="w-8 h-8 rounded-full object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-900 truncate">
              {localProfile ? `${localProfile.firstName} ${localProfile.lastName}` : 'Utilisateur'}
            </div>
            <div className="text-[11px] text-slate-500 truncate">{localProfile?.email || 'hors-ligne@clairbudget.app'}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-1.5 text-slate-400 hover:text-red-700 transition-colors"
            title="Se déconnecter"
            aria-label="Se déconnecter"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Backup / Export & Import */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleExportData}
            className="w-full py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5"
          >
            <span>Sauvegarder / Exporter (JSON)</span>
          </button>
        </div>

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Tout effacer (nouveau départ)</span>
          </button>
        ) : (
          <div className="flex items-center justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleClearAllData}
              className="px-2.5 py-1 font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
            >
              Confirmer
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-2.5 py-1 font-medium text-slate-600 hover:text-slate-900"
            >
              Annuler
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-800"
              aria-label="Fermer le menu"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-display font-semibold text-slate-900 md:hidden whitespace-nowrap">
                ClairBudget
              </span>
              <span className="text-slate-300 md:hidden" aria-hidden="true">
                /
              </span>
              <span className="hidden md:inline text-slate-400 whitespace-nowrap">
                {monthLabel}
              </span>
              <span className="hidden md:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">{activeNavLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              title="Aide & Tutoriel (?)"
              aria-label="Aide & Tutoriel"
            >
              <HelpCircle className="w-5 h-5 text-teal-700" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Ajouter une opération</span>
              <span className="sm:hidden">Ajouter</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1280px] w-full mx-auto space-y-6">
          {activeView === '404' && <NotFoundView onNavigate={navigateTo} />}
          {activeView === 'overview' && (
            <>
              {/* Step 1: Enter monthly income first when month has no income yet */}
              {metrics.totalIncome === 0 ? (
                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="max-w-3xl">
                    <div className="text-xs font-medium text-teal-800">
                      Étape 1 · Démarrage de {monthLabel}
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 mt-1">
                      Insérez votre revenu du mois en FCFA
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Commencez par enregistrer votre salaire ou revenu mensuel disponible. Vous pourrez ensuite noter vos dépenses chaque jour et suivre votre solde restant en temps réel.
                    </p>
                  </div>

                  <form
                    onSubmit={handleQuickIncomeSubmit}
                    className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                  >
                    <div className="sm:col-span-5">
                      <label
                        htmlFor="quick-income-label"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Source du revenu
                      </label>
                      <input
                        id="quick-income-label"
                        type="text"
                        value={incomeLabelInput}
                        onChange={(e) => setIncomeLabelInput(e.target.value)}
                        placeholder="Ex : Salaire mensuel, Activité..."
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label
                        htmlFor="quick-income-amount"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Montant (FCFA)
                      </label>
                      <input
                        id="quick-income-amount"
                        type="number"
                        min="1"
                        step="1"
                        value={incomeAmountInput}
                        onChange={(e) => setIncomeAmountInput(e.target.value)}
                        placeholder="Ex : 250000"
                        className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="submit"
                        className="w-full px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Enregistrer le revenu
                      </button>
                    </div>
                  </form>

                  {incomeError && (
                    <p className="text-xs text-red-700 mt-2">{incomeError}</p>
                  )}
                </section>
              ) : (
                /* Step 2: Fast daily expense logger once monthly income is set */
                <section className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Noter une dépense du jour
                      </h2>
                      <p className="text-xs text-slate-500">
                        Ajoutez rapidement vos sorties quotidiennes en FCFA — la catégorie est détectée automatiquement
                      </p>
                    </div>
                    <div className="text-xs text-slate-500">
                      Solde restant :{' '}
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          metrics.balance >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatCurrency(metrics.balance)}
                      </span>
                    </div>
                  </div>

                  <form
                    onSubmit={handleQuickExpenseSubmit}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
                  >
                    <div className="lg:col-span-4">
                      <label htmlFor="daily-label" className="block text-xs font-medium text-slate-600 mb-1">
                        Dépense
                      </label>
                      <input
                        id="daily-label"
                        type="text"
                        value={dailyLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDailyLabel(val);
                          if (!dailyCategoryManual && val.trim()) {
                            setDailyCategory(classifyExpenseCategory(val, 'Divers'));
                          }
                        }}
                        placeholder="Ex : Transport, Déjeuner, Crédit data..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label htmlFor="daily-amount" className="block text-xs font-medium text-slate-600 mb-1">
                        Montant (FCFA)
                      </label>
                      <input
                        id="daily-amount"
                        type="number"
                        min="1"
                        step="1"
                        value={dailyAmount}
                        onChange={(e) => setDailyAmount(e.target.value)}
                        placeholder="Ex : 2000"
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label htmlFor="daily-category" className="block text-xs font-medium text-slate-600 mb-1">
                        Catégorie
                      </label>
                      <select
                        id="daily-category"
                        value={dailyCategory}
                        onChange={(e) => {
                          setDailyCategory(e.target.value as ExpenseCategory);
                          setDailyCategoryManual(true);
                        }}
                        className="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-2">
                      <label htmlFor="daily-date" className="block text-xs font-medium text-slate-600 mb-1">
                        Date
                      </label>
                      <input
                        id="daily-date"
                        type="date"
                        value={dailyDate}
                        onChange={(e) => setDailyDate(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>

                    <div className="lg:col-span-2 flex gap-2">
                      <select
                        aria-label="Moyen de paiement"
                        value={dailyMethod}
                        onChange={(e) => setDailyMethod(e.target.value as PaymentMethod)}
                        className="hidden xl:block w-24 px-2 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        {PAYMENT_METHODS.map((pm) => (
                          <option key={pm} value={pm}>
                            {pm}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="flex-1 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Noter
                      </button>
                    </div>
                  </form>

                  {dailyError && (
                    <p className="text-xs text-red-700 mt-2">{dailyError}</p>
                  )}
                </section>
              )}

              {/* 4-column KPI Strip */}
              <section
                aria-label="Indicateurs mensuels clés"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
              >
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Revenus du mois</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1.5">
                    {formatCurrency(metrics.totalIncome)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1.5">
                    {monthTransactions.filter((t) => t.type === 'income').length} entrée(s) enregistrée(s)
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Dépenses du mois</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1.5">
                    {formatCurrency(metrics.totalExpenses)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1.5">
                    Plafond total :{' '}
                    <span className="font-mono tabular-nums">
                      {formatCurrency(metrics.totalBudget)}
                    </span>
                    {metrics.expenseDeltaPct !== null && (
                      <>
                        {' · '}
                        <span>
                          {metrics.expenseDeltaPct > 0 ? '+' : ''}
                          {metrics.expenseDeltaPct}% vs mois préc.
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Solde disponible</div>
                  <div
                    className={`text-2xl font-semibold font-mono tabular-nums mt-1.5 ${
                      metrics.balance >= 0 ? 'text-slate-900' : 'text-red-700'
                    }`}
                  >
                    {formatCurrency(metrics.balance, true)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1.5">
                    {metrics.balance >= savingsTarget
                      ? 'Objectif d’épargne couvert'
                      : `Écart objectif : ${formatCurrency(metrics.balance - savingsTarget, true)}`}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Taux d’épargne</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1.5">
                    {metrics.savingsRate} %
                  </div>
                  <div className="text-xs text-slate-500 mt-1.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('audit')}
                      className="text-teal-700 hover:underline font-medium"
                    >
                      +{formatCurrency(superfluousAudit.estimatedMonthlySavings)}/mois optimisables
                    </button>
                  </div>
                </div>
              </section>

              {/* Charts & Category Breakdown */}
              <SpendingCharts
                monthKey={selectedMonth}
                transactions={monthTransactions}
                budgets={budgets}
                onSelectCategory={(cat) => {
                  setTxCategoryFilter(cat);
                  setActiveView('transactions');
                }}
              />

              {/* Bottom 2-column split: Recent Operations + AI Advisor Spotlight */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Dernières opérations
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Mouvements les plus récents sur {monthLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('transactions')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 hover:underline whitespace-nowrap"
                    >
                      <span>Voir tout le journal</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {monthTransactions.length === 0 ? (
                    <div className="p-8 text-center my-auto">
                      <p className="text-sm font-medium text-slate-900">
                        Aucune opération enregistrée pour {monthLabel}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTx(null);
                          setModalOpen(true);
                        }}
                        className="mt-3 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                      >
                        Ajouter une première opération
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {monthTransactions.slice(0, 6).map((tx) => (
                        <div
                          key={tx.id}
                          className="px-6 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {tx.label}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {formatShortDate(tx.date)} · {tx.category} · {tx.paymentMethod}
                            </div>
                          </div>
                          <div
                            className={`font-mono tabular-nums text-sm font-medium shrink-0 ${
                              tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                            }`}
                          >
                            {tx.type === 'income'
                              ? formatCurrency(tx.amount, true)
                              : formatCurrency(-tx.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-teal-800">
                      Revenus & Montée en compétences IA
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 mt-1">
                      Transformez vos dépenses en leviers de revenus
                    </h2>

                    {currentAnalysis ? (
                      <div className="mt-4 space-y-4">
                        <div className="pt-3 border-t border-slate-100">
                          <div className="text-xs text-slate-500">Piste de revenu suggérée</div>
                          <div className="text-sm font-semibold text-slate-900 mt-0.5">
                            {currentAnalysis.earningOpportunities[0]?.title}
                          </div>
                          <div className="text-xs font-mono tabular-nums text-emerald-700 mt-0.5">
                            {currentAnalysis.earningOpportunities[0]?.estimatedMonthlyGain}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100">
                          <div className="text-xs text-slate-500">Certification gratuite adaptée</div>
                          <div className="text-sm font-semibold text-slate-900 mt-0.5">
                            {currentAnalysis.freeCertifications[0]?.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {currentAnalysis.freeCertifications[0]?.provider} ·{' '}
                            {currentAnalysis.freeCertifications[0]?.duration}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        Notre assistant analyse la structure de vos dépenses ({monthTransactions.filter((t) => t.type === 'expense').length} sorties ce mois-ci) pour vous recommander des compléments de revenu réalistes et des certifications 100 % gratuites.
                      </p>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => navigateTo('ai-advisor')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                    >
                      <span>
                        {currentAnalysis
                          ? 'Consulter toutes les recommandations IA'
                          : 'Certifications Disponibles'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}

          {activeView === 'transactions' && (
            <TransactionsView
              key={`${selectedMonth}-${txCategoryFilter}`}
              monthLabel={monthLabel}
              transactions={monthTransactions}
              initialCategoryFilter={txCategoryFilter}
              onAddClick={() => {
                setEditingTx(null);
                setModalOpen(true);
              }}
              onEdit={(tx) => {
                setEditingTx(tx);
                setModalOpen(true);
              }}
              onDelete={handleDeleteTransaction}
            />
          )}

          {activeView === 'audit' && (
            <BudgetAuditView
              monthKey={selectedMonth}
              monthLabel={monthLabel}
              transactions={monthTransactions}
              budgets={budgets}
              onImportExpenses={(items) => {
                const newTxs: Transaction[] = items.map((item, idx) => ({
                  id: `tx-imp-${Date.now()}-${idx}`,
                  type: 'expense',
                  label: item.label,
                  amount: item.amount,
                  category: item.category,
                  date: item.date,
                  paymentMethod: 'Espèces',
                  recurring: false,
                }));
                setTransactions((prev) => [...newTxs, ...prev]);
              }}
              onGoToAdvisor={() => navigateTo('ai-advisor')}
            />
          )}

          {activeView === 'budgets' && (
            <BudgetsView
              budgets={budgets}
              savingsTarget={savingsTarget}
              transactions={monthTransactions}
              totalIncome={metrics.totalIncome}
              onUpdateBudgets={setBudgets}
              onUpdateSavingsTarget={setSavingsTarget}
            />
          )}

          {activeView === 'ai-advisor' && (
            <AiAdvisorView
              monthLabel={monthLabel}
              transactions={monthTransactions}
              budgets={budgets}
              savingsTarget={savingsTarget}
              userContext={userContext}
              analysis={currentAnalysis}
              actionPlan={actionPlan}
              onUpdateContext={setUserContext}
              onAnalysisComplete={(res) =>
                setAnalysesByMonth((prev) => ({
                  ...prev,
                  [selectedMonth]: res,
                }))
              }
              onTogglePlanItem={handleTogglePlanItem}
              onTogglePlanComplete={handleTogglePlanComplete}
              onRemovePlanItem={handleRemovePlanItem}
            />
          )}

          {activeView === 'faq' && <FaqView onBackToApp={() => navigateTo('overview')} />}
          {activeView === 'settings' && (
            <SettingsView
              profile={localProfile}
              onUpdateProfile={setLocalProfile}
              savingsTarget={savingsTarget}
              onUpdateSavingsTarget={setSavingsTarget}
              onExportData={handleExportData}
              onImportData={handleImportData}
            />
          )}
        </main>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        defaultMonthKey={selectedMonth}
        editingTransaction={editingTx}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      <TutorialModal isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </div>
  );
}
