import type {
  ExpenseCategory,
  IncomeCategory,
  MonthlyBudgets,
  PaymentMethod,
  Transaction,
  UserAdvisorContext,
} from '../types/finance';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Logement',
  'Alimentation',
  'Transport',
  'Abonnements & Tech',
  'Loisirs & Sorties',
  'Santé & Formation',
  'Divers',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salaire',
  'Freelance',
  'Aides & Remboursements',
  'Revenus annexes',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Espèces',
  'Mobile Money',
  'Carte bancaire',
  'Virement',
  'Prélèvement',
];

export const DEFAULT_BUDGETS: MonthlyBudgets = {
  Logement: 0,
  Alimentation: 0,
  Transport: 0,
  'Abonnements & Tech': 0,
  'Loisirs & Sorties': 0,
  'Santé & Formation': 0,
  Divers: 0,
};

export const DEFAULT_SAVINGS_TARGET = 0;

export const DEFAULT_ADVISOR_CONTEXT: UserAdvisorContext = {
  profile: 'Salarié',
  weeklyHours: '5h / sem',
  interests: '',
};

export const INITIAL_TRANSACTIONS: Transaction[] = [];

export function formatCurrency(amount: number, showSign = false): string {
  const rounded = Math.round(Math.abs(amount));
  const formattedNumber = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(rounded);
  const label = `${formattedNumber} FCFA`;
  if (showSign && amount > 0) return `+${label}`;
  if (amount < 0) return `-${label}`;
  return label;
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  const label = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}
