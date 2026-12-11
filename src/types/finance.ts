export type TransactionType = 'expense' | 'income';

export type ExpenseCategory =
  | 'Logement'
  | 'Alimentation'
  | 'Transport'
  | 'Abonnements & Tech'
  | 'Loisirs & Sorties'
  | 'Santé & Formation'
  | 'Divers';

export type IncomeCategory =
  | 'Salaire'
  | 'Freelance'
  | 'Aides & Remboursements'
  | 'Revenus annexes';

export type TransactionCategory = ExpenseCategory | IncomeCategory;

export type PaymentMethod = 'Espèces' | 'Mobile Money' | 'Carte bancaire' | 'Virement' | 'Prélèvement';

export interface Transaction {
  id: string;
  type: TransactionType;
  label: string;
  amount: number;
  category: TransactionCategory;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  recurring: boolean;
  note?: string;
}

export type MonthlyBudgets = Record<ExpenseCategory, number>;

export interface UserAdvisorContext {
  profile: 'Salarié' | 'Étudiant' | 'Freelance' | 'En reconversion';
  weeklyHours: '2–3h / sem' | '5h / sem' | '10h+ / sem';
  interests: string;
}

export interface AIObservation {
  title: string;
  metricHighlight: string;
  detail: string;
}

export interface AIEarningOpportunity {
  id: string;
  title: string;
  category: string;
  estimatedMonthlyGain: string;
  effortLevel: string;
  spendingConnection: string;
  actionSteps: string[];
}

export interface AIFreeCertification {
  id: string;
  title: string;
  provider: string;
  duration: string;
  skillArea: string;
  whyRecommended: string;
  incomeUnlock: string;
  officialUrl: string;
}

export interface AIAnalysisResult {
  observations: AIObservation[];
  earningOpportunities: AIEarningOpportunity[];
  freeCertifications: AIFreeCertification[];
  monthlyOptimizationTip: string;
  generatedAt?: string;
  analyzedMonth?: string;
}

export interface ActionPlanItem {
  id: string;
  kind: 'earning' | 'certification';
  title: string;
  subtitle: string;
  meta: string;
  url?: string;
  completed: boolean;
  addedAt: string;
}

export type ActiveView = 'overview' | 'transactions' | 'audit' | 'budgets' | 'ai-advisor' | 'faq' | 'settings' | '404';

export interface LocalUserProfile {
  email: string;
  firstName: string;
  lastName: string;
  password?: string;
  currency: string;
  initialSavingsTarget: number;
  createdAt: string;
}

