import type {
  ExpenseCategory,
  MonthlyBudgets,
  Transaction,
} from '../types/finance';

export interface RawExpenseInput {
  label: string;
  amount: number;
  date?: string;
  category?: ExpenseCategory;
  recurring?: boolean;
}

export type AuditBucket = 'Loyer' | 'Nourriture' | 'Loisirs' | 'Abonnements & Tech' | 'Transport' | 'Santé & Formation' | 'Divers';

export interface ClassifiedExpense {
  id: string;
  label: string;
  amount: number;
  date: string;
  category: ExpenseCategory;
  auditBucket: AuditBucket;
  classificationType: 'essentiel' | 'superflu';
  superfluousReason?: string;
  recoverableAmount: number;
}

export interface CategoryAuditSummary {
  bucket: AuditBucket;
  category: ExpenseCategory;
  totalAmount: number;
  superfluousAmount: number;
  sharePct: number;
  itemCount: number;
}

export interface BudgetAnalysisReport {
  totalAnalyzed: number;
  essentialTotal: number;
  superfluousTotal: number;
  superfluousSharePct: number;
  estimatedMonthlySavings: number;
  estimatedAnnualSavings: number;
  classifiedExpenses: ClassifiedExpense[];
  categorySummaries: CategoryAuditSummary[];
  topSuperfluousDrivers: string[];
  savingSummaryText: string;
  actionableTips: string[];
}

const BUCKET_MAP: Record<ExpenseCategory, AuditBucket> = {
  Logement: 'Loyer',
  Alimentation: 'Nourriture',
  'Loisirs & Sorties': 'Loisirs',
  'Abonnements & Tech': 'Abonnements & Tech',
  Transport: 'Transport',
  'Santé & Formation': 'Santé & Formation',
  Divers: 'Divers',
};

const CATEGORY_KEYWORDS: Array<{ category: ExpenseCategory; keywords: string[] }> = [
  {
    category: 'Logement',
    keywords: [
      'loyer',
      'appartement',
      'studio',
      'bail',
      'charge',
      'edf',
      'engie',
      'électricité',
      'electricite',
      'eau',
      'gaz',
      'chauffage',
      'assurance habitation',
      'fibre',
      'box internet',
      'copropriété',
    ],
  },
  {
    category: 'Alimentation',
    keywords: [
      'course',
      'supermarché',
      'supermarche',
      'marché',
      'marche',
      'boulangerie',
      'nourriture',
      'alimentation',
      'repas',
      'déjeuner',
      'dejeuner',
      'dîner',
      'diner',
      'petit déjeuner',
      'maquis',
      'garba',
      'dibiterie',
      'uber eats',
      'glovo',
      'yango food',
      'deliveroo',
      'fast food',
      'burger',
      'sushi',
      'pizza',
      'café',
      'cafe',
      'eau minérale',
    ],
  },
  {
    category: 'Loisirs & Sorties',
    keywords: [
      'loisir',
      'sortie',
      'restaurant',
      'resto',
      'bar',
      'pub',
      'cinéma',
      'cinema',
      'concert',
      'spectacle',
      'jeu',
      'gaming',
      'playstation',
      'vacances',
      'week-end',
      'weekend',
      'shopping',
      'vêtement',
      'vetement',
      'cadeau',
      'loisirs',
    ],
  },
  {
    category: 'Abonnements & Tech',
    keywords: [
      'netflix',
      'spotify',
      'deezer',
      'canal',
      'prime',
      'youtube',
      'icloud',
      'abonnement',
      'forfait',
      'crédit',
      'credit',
      'data',
      'internet',
      'mobile',
      'téléphone',
      'telephone',
      'wave',
      'orange money',
      'mtn',
      'moov',
      'logiciel',
      'ia',
      'chatgpt',
      'canva',
      'streaming',
    ],
  },
  {
    category: 'Transport',
    keywords: [
      'transport',
      'bus',
      'car',
      'train',
      'yango',
      'heetch',
      'uber',
      'bolt',
      'taxi',
      'moto',
      'zémidjan',
      'zemidjan',
      'clando',
      'vtc',
      'essence',
      'carburant',
      'péage',
      'peage',
      'parking',
    ],
  },
  {
    category: 'Santé & Formation',
    keywords: [
      'santé',
      'sante',
      'pharmacie',
      'médecin',
      'medecin',
      'dentiste',
      'mutuelle',
      'optique',
      'sport',
      'salle',
      'fitness',
      'basic-fit',
      'formation',
      'livre',
      'cours',
      'certification',
      'papeterie',
    ],
  },
];

const SUPERFLUOUS_RULES: Array<{
  pattern: RegExp;
  reason: string;
  recoverableRatio: number;
}> = [
  {
    pattern: /(uber\s?eats|deliveroo|just\s?eat|livraison\s+repas|fast\s?food|mcdo|burger|pizza|sushi)/i,
    reason: 'Livraison ou restauration rapide à coût majoré (+40 à 60 % vs cuisine maison)',
    recoverableRatio: 0.75,
  },
  {
    pattern: /(netflix|disney|prime|canal|streaming|spotify|deezer|youtube\s+premium|twitch)/i,
    reason: 'Abonnement média / streaming cumulé facilement optimisable ou partageable',
    recoverableRatio: 0.6,
  },
  {
    pattern: /(bar|pub|boîte|club|cocktail|apéritif|apero)/i,
    reason: 'Sortie non contrainte à forte marge de réduction',
    recoverableRatio: 0.65,
  },
  {
    pattern: /(uber|bolt|vtc|taxi|lime|trottinette)/i,
    reason: 'Déplacement individuel substituable par transports en commun ou marche',
    recoverableRatio: 0.7,
  },
  {
    pattern: /(starbucks|café\s+à\s+emporter|bubble\s+tea|viennoiserie|snack)/i,
    reason: 'Petite dépense impulsive quotidienne à fort impact cumulé sur le mois',
    recoverableRatio: 0.75,
  },
  {
    pattern: /(shopping|vêtement|vetement|zara|shein|h&m|nike|sephora|gadget|déco|deco|gaming|steam|playstation)/i,
    reason: 'Achat plaisir discrétionnaire non urgent',
    recoverableRatio: 0.7,
  },
  {
    pattern: /(restaurant|resto|cinéma|cinema|concert|week-end|weekend)/i,
    reason: 'Dépense de loisir compressible sans affecter les besoins vitaux',
    recoverableRatio: 0.45,
  },
];

export function classifyExpenseCategory(label: string, fallback?: ExpenseCategory): ExpenseCategory {
  const normalized = label.toLowerCase();
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return rule.category;
    }
  }
  return fallback ?? 'Divers';
}

export function parseRawExpenseText(rawText: string, defaultDate = '2026-12-07'): RawExpenseInput[] {
  const lines = rawText
    .split(/\r?\n|;/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: RawExpenseInput[] = [];

  for (const line of lines) {
    // Match amount like 15000, 15 000, 15000 FCFA, 15000F
    const amountMatch = line.match(/(-?\d[\d\s]*(?:[.,]\d{1,2})?)\s*(?:FCFA|XOF|CFA|F|€)?\s*$/i);
    if (amountMatch) {
      const numeric = Math.abs(Number(amountMatch[1].replace(/\s+/g, '').replace(',', '.')));
      const label = line.slice(0, amountMatch.index).replace(/[:\-–|]+$/, '').trim();
      if (label && Number.isFinite(numeric) && numeric > 0) {
        parsed.push({
          label,
          amount: Math.round(numeric),
          date: defaultDate,
        });
        continue;
      }
    }

    // Fallback: match any number inside the line
    const anyNumber = line.match(/(\d[\d\s]*(?:[.,]\d{1,2})?)/);
    if (anyNumber) {
      const numeric = Math.abs(Number(anyNumber[1].replace(/\s+/g, '').replace(',', '.')));
      const label = line
        .replace(anyNumber[0], '')
        .replace(/FCFA|XOF|CFA|EUR|€/gi, '')
        .replace(/[:\-–|]+/g, ' ')
        .trim();
      if (label && Number.isFinite(numeric) && numeric > 0) {
        parsed.push({
          label,
          amount: Math.round(numeric),
          date: defaultDate,
        });
      }
    }
  }

  return parsed;
}

export function analyzeExpenseList(
  expenses: Array<RawExpenseInput | Transaction>,
  budgets?: Partial<MonthlyBudgets>
): BudgetAnalysisReport {
  const onlyExpenses = expenses.filter((item) => {
    if ('type' in item) return item.type === 'expense';
    return true;
  });

  const classifiedExpenses: ClassifiedExpense[] = onlyExpenses.map((item, index) => {
    const fallbackCategory =
      item.category && item.category in BUCKET_MAP
        ? (item.category as ExpenseCategory)
        : undefined;
    const category = classifyExpenseCategory(item.label, fallbackCategory);
    const auditBucket = BUCKET_MAP[category];
    const matchedRule = SUPERFLUOUS_RULES.find((r) => r.pattern.test(item.label));

    let isSuperfluous = Boolean(matchedRule);
    let reason = matchedRule?.reason;
    let recoverableRatio = matchedRule?.recoverableRatio ?? 0;

    if (!isSuperfluous && category === 'Loisirs & Sorties') {
      isSuperfluous = true;
      reason = 'Poste loisirs discrétionnaire ajustable pour accélérer l’épargne';
      recoverableRatio = 0.4;
    } else if (!isSuperfluous && category === 'Abonnements & Tech' && /ia|cloud|suite|streaming/i.test(item.label)) {
      isSuperfluous = true;
      reason = 'Abonnement numérique récurrent : vérifier l’usage réel ou basculer vers une offre gratuite';
      recoverableRatio = 0.5;
    } else if (!isSuperfluous && category === 'Divers' && item.amount >= 5000) {
      isSuperfluous = true;
      reason = 'Dépense diverse non catégorisée comme vitale';
      recoverableRatio = 0.5;
    }

    const recoverableAmount = isSuperfluous
      ? Math.round(item.amount * recoverableRatio)
      : 0;

    return {
      id: 'id' in item ? item.id : `raw-${index}-${item.label.slice(0, 8)}`,
      label: item.label,
      amount: item.amount,
      date: item.date || new Date().toISOString().slice(0, 10),
      category,
      auditBucket,
      classificationType: isSuperfluous ? 'superflu' : 'essentiel',
      superfluousReason: reason,
      recoverableAmount,
    };
  });

  const totalAnalyzed = classifiedExpenses.reduce((s, i) => s + i.amount, 0);
  const superfluousTotal = classifiedExpenses
    .filter((i) => i.classificationType === 'superflu')
    .reduce((s, i) => s + i.amount, 0);
  const essentialTotal = Math.max(0, totalAnalyzed - superfluousTotal);
  const estimatedMonthlySavings = classifiedExpenses.reduce((s, i) => s + i.recoverableAmount, 0);
  const estimatedAnnualSavings = estimatedMonthlySavings * 12;
  const superfluousSharePct =
    totalAnalyzed > 0 ? Math.round((superfluousTotal / totalAnalyzed) * 100) : 0;

  // Group by category
  const groupMap = new Map<ExpenseCategory, CategoryAuditSummary>();
  for (const item of classifiedExpenses) {
    const existing = groupMap.get(item.category) ?? {
      bucket: item.auditBucket,
      category: item.category,
      totalAmount: 0,
      superfluousAmount: 0,
      sharePct: 0,
      itemCount: 0,
    };
    existing.totalAmount += item.amount;
    if (item.classificationType === 'superflu') {
      existing.superfluousAmount += item.amount;
    }
    existing.itemCount += 1;
    groupMap.set(item.category, existing);
  }

  const categorySummaries = Array.from(groupMap.values())
    .map((g) => ({
      ...g,
      sharePct: totalAnalyzed > 0 ? Math.round((g.totalAmount / totalAnalyzed) * 100) : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  const topSuperfluousItems = classifiedExpenses
    .filter((i) => i.classificationType === 'superflu')
    .sort((a, b) => b.recoverableAmount - a.recoverableAmount);

  const fmtFcfa = (n: number) =>
    `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n))} FCFA`;

  const topSuperfluousDrivers = topSuperfluousItems
    .slice(0, 3)
    .map((i) => `${i.label} (${fmtFcfa(i.amount)})`);

  const actionableTips: string[] = [];

  if (superfluousTotal === 0 && totalAnalyzed > 0) {
    actionableTips.push(
      'Aucune dépense superflue majeure détectée sur cette liste : vos sorties sont concentrées sur l’essentiel (loyer, nourriture de base, transport).'
    );
  } else if (totalAnalyzed > 0) {
    const streamingOrTech = classifiedExpenses
      .filter((i) => i.category === 'Abonnements & Tech' && i.classificationType === 'superflu')
      .reduce((s, i) => s + i.amount, 0);
    if (streamingOrTech > 5000) {
      actionableTips.push(
        `Regroupez ou mettez en pause 1 abonnement sur 2 dans « Abonnements & Tech » (${fmtFcfa(streamingOrTech)} détectés) pour récupérer immédiatement ~${fmtFcfa(streamingOrTech * 0.5)} / mois.`
      );
    }

    const foodDelivery = classifiedExpenses
      .filter((i) => i.category === 'Alimentation' && i.classificationType === 'superflu')
      .reduce((s, i) => s + i.amount, 0);
    if (foodDelivery > 0) {
      actionableTips.push(
        `Limitez les livraisons et repas rapides (${fmtFcfa(foodDelivery)}) en préparant vos repas à l'avance pour économiser environ ${fmtFcfa(foodDelivery * 0.7)} / mois.`
      );
    }

    const leisure = classifiedExpenses
      .filter((i) => i.category === 'Loisirs & Sorties')
      .reduce((s, i) => s + i.amount, 0);
    if (leisure > 20000) {
      actionableTips.push(
        `Fixez une enveloppe hebdomadaire dédiée aux loisirs (${fmtFcfa(leisure)} ce mois) en mettant votre épargne de côté dès réception du revenu.`
      );
    }

    if (budgets) {
      for (const summary of categorySummaries) {
        const cap = budgets[summary.category];
        if (cap && cap > 0 && summary.totalAmount > cap) {
          actionableTips.push(
            `Le poste ${summary.bucket} dépasse le plafond fixé de ${fmtFcfa(summary.totalAmount - cap)} : ajustez les dépenses variables restantes d'ici la fin du mois.`
          );
        }
      }
    }
  }

  const savingSummaryText =
    totalAnalyzed === 0
      ? 'Aucune dépense enregistrée pour le moment. Commencez par noter votre revenu du mois puis vos dépenses quotidiennes.'
      : superfluousTotal === 0
      ? `Sur ${fmtFcfa(totalAnalyzed)} analysés, 100 % des dépenses relèvent de postes essentiels.`
      : `Sur ${fmtFcfa(totalAnalyzed)} analysés, ${fmtFcfa(superfluousTotal)} (${superfluousSharePct} %) sont des dépenses superflues ou compressibles. En optimisant ces postes, vous pouvez épargner environ ${fmtFcfa(estimatedMonthlySavings)} / mois (soit ${fmtFcfa(estimatedAnnualSavings)} / an).`;

  return {
    totalAnalyzed,
    essentialTotal,
    superfluousTotal,
    superfluousSharePct,
    estimatedMonthlySavings,
    estimatedAnnualSavings,
    classifiedExpenses,
    categorySummaries,
    topSuperfluousDrivers,
    savingSummaryText,
    actionableTips:
      actionableTips.length > 0
        ? actionableTips
        : ['Transférez automatiquement votre marge disponible vers un livret d’épargne en début de mois.'],
  };
}
