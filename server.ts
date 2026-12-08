import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface CategoryBreakdownItem {
  category: string;
  spent: number;
  budget: number;
  sharePct: number;
  topItems: string[];
}

interface ExpenseSummaryItem {
  label: string;
  amount: number;
  category: string;
  date: string;
  recurring?: boolean;
}

interface AnalyzeRequestBody {
  monthLabel: string;
  totalIncome: number;
  totalExpenses: number;
  savingsTarget: number;
  categoryBreakdown: CategoryBreakdownItem[];
  recentExpenses: ExpenseSummaryItem[];
  superfluousSummary?: {
    superfluousTotal: number;
    superfluousSharePct: number;
    estimatedMonthlySavings: number;
    topDrivers: string[];
  };
  userContext?: {
    profile?: string;
    weeklyHours?: string;
    interests?: string;
  };
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestBody {
  question: string;
  history?: ChatMessage[];
  financialSummary: {
    monthLabel: string;
    totalIncome: number;
    totalExpenses: number;
    balance: number;
    categoryBreakdown: CategoryBreakdownItem[];
  };
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  console.error('Gemini API Error Detail:', raw);
  if (raw === 'MISSING_API_KEY' || raw.includes('API_KEY_NOT_FOUND')) {
    return {
      status: 500,
      message:
        'Clé API Gemini non configurée. Veuillez ajouter votre clé GEMINI_API_KEY dans le panneau Settings > Secrets de l’interface AI Studio.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('400')) {
    return {
      status: 401,
      message:
        'Clé API Gemini invalide ou refusée. Veuillez vérifier ou sélectionner une clé valide dans le panneau Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Quota de requêtes Gemini atteint. Veuillez patienter un instant ou utiliser une clé payante dans Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `Erreur du service IA : ${raw}. Vérifiez vos secrets API dans Settings > Secrets.`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const body = req.body as AnalyzeRequestBody;
      if (!body || !Array.isArray(body.categoryBreakdown)) {
        return res.status(400).json({ error: 'Données budgétaires invalides ou incomplètes.' });
      }

      const ai = getGeminiClient();
      const netBalance = body.totalIncome - body.totalExpenses;
      const savingsRate =
        body.totalIncome > 0
          ? Math.round(((body.totalIncome - body.totalExpenses) / body.totalIncome) * 100)
          : 0;

      const profile = body.userContext?.profile || 'Actif polyvalent';
      const weeklyHours = body.userContext?.weeklyHours || '5h / semaine';
      const interests = body.userContext?.interests?.trim() || 'Non précisé';
      const fmtFcfa = (v: number) => `${Math.round(v).toLocaleString('fr-FR')} FCFA`;
      const superfluousBlock = body.superfluousSummary
        ? `\nAudit des dépenses superflues détectées :
- Total superflu / compressible : ${fmtFcfa(body.superfluousSummary.superfluousTotal)} (${body.superfluousSummary.superfluousSharePct} % des dépenses)
- Potentiel d'épargne mensuel immédiat : ${fmtFcfa(body.superfluousSummary.estimatedMonthlySavings)}
- Principaux postes superflus : ${body.superfluousSummary.topDrivers.join(', ') || 'Aucun'}`
        : '';

      const prompt = `Analyse les habitudes de dépenses mensuelles suivantes (en Francs CFA / FCFA) et propose des recommandations hyper-concrètes en français.

Contexte mensuel (${body.monthLabel}) :
- Revenus du mois : ${fmtFcfa(body.totalIncome)}
- Dépenses totales : ${fmtFcfa(body.totalExpenses)}
- Solde restant : ${fmtFcfa(netBalance)} (taux d'épargne : ${savingsRate} %, objectif d'épargne mensuel : ${fmtFcfa(body.savingsTarget)})
- Profil utilisateur : ${profile}
- Temps disponible pour se former ou générer un revenu complémentaire : ${weeklyHours}
- Centres d'intérêt déclarés : ${interests}${superfluousBlock}

Répartition des dépenses par catégorie :
${body.categoryBreakdown
  .map(
    (c) =>
      `- ${c.category} : ${fmtFcfa(c.spent)} dépensés sur un budget de ${fmtFcfa(c.budget)} (${c.sharePct}% des dépenses). Postes principaux : ${c.topItems.join(', ') || 'Aucun'}`
  )
  .join('\n')}

Exemples d'opérations récentes :
${body.recentExpenses
  .slice(0, 20)
  .map(
    (e) =>
      `- ${e.date} | ${e.category} | ${e.label} : ${fmtFcfa(e.amount)}${e.recurring ? ' (récurrent)' : ''}`
  )
  .join('\n')}

Consignes strictes :
1. "observations" : Donne exactement 3 constats chiffrés et factuels en FCFA tirés des dépenses réelles ci-dessus (ex: poste le plus lourd, part de dépenses superflues, abonnements cumulés).
2. "earningOpportunities" : Propose 4 pistes réalistes pour gagner de l'argent en FCFA en s'appuyant explicitement sur les habitudes détectées. Pour chaque piste, précise le lien direct avec ses dépenses, un gain mensuel réaliste en FCFA (ex: "+40 000 à 120 000 FCFA / mois"), le niveau d'effort, et 3 étapes concrètes démarrables cette semaine.
3. "freeCertifications" : Propose 4 VRAIES certifications ou parcours gratuits à forte valeur ajoutée sur le marché (ex: Coursera en mode audit / aide financière, Google Digital Garage / Ateliers Numériques, Google Skillshop, HubSpot Academy, freeCodeCamp, ANSSI SecNumAcadémie, Microsoft Learn, Kaggle Learn) directement alignés avec les centres d'intérêt déclarés ("${interests}") et les compétences les plus rémunératrices à long terme. Donne des URLs officielles fiables.
4. "monthlyOptimizationTip" : Un conseil immédiat d'arbitrage budgétaire en FCFA reliant la réduction des dépenses superflues à l'épargne ou à la montée en compétences dès ce mois-ci.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            "Tu es un conseiller financier personnel pragmatique et un expert en employabilité francophone. Tu analyses des relevés de dépenses réels pour proposer des stratégies honnêtes, réalisables et chiffrées afin de gagner plus d'argent et d'obtenir des certifications 100% gratuites. Évite le jargon creux, les promesses irréalistes ('devenir riche vite') et les banalités.",
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              observations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    metricHighlight: { type: Type.STRING },
                    detail: { type: Type.STRING },
                  },
                  required: ['title', 'metricHighlight', 'detail'],
                },
              },
              earningOpportunities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    estimatedMonthlyGain: { type: Type.STRING },
                    effortLevel: { type: Type.STRING },
                    spendingConnection: { type: Type.STRING },
                    actionSteps: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'id',
                    'title',
                    'category',
                    'estimatedMonthlyGain',
                    'effortLevel',
                    'spendingConnection',
                    'actionSteps',
                  ],
                },
              },
              freeCertifications: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    provider: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    skillArea: { type: Type.STRING },
                    whyRecommended: { type: Type.STRING },
                    incomeUnlock: { type: Type.STRING },
                    officialUrl: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'title',
                    'provider',
                    'duration',
                    'skillArea',
                    'whyRecommended',
                    'incomeUnlock',
                    'officialUrl',
                  ],
                },
              },
              monthlyOptimizationTip: { type: Type.STRING },
            },
            required: [
              'observations',
              'earningOpportunities',
              'freeCertifications',
              'monthlyOptimizationTip',
            ],
          },
        },
      });

      let rawText = response.text || '';
      rawText = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      console.error('API /api/ai/analyze error:', err);
      const { status, message } = formatErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const body = req.body as ChatRequestBody;
      if (!body || typeof body.question !== 'string' || !body.question.trim()) {
        return res.status(400).json({ error: 'Veuillez saisir une question.' });
      }

      const ai = getGeminiClient();
      const summaryText = `Mois : ${body.financialSummary.monthLabel} | Revenus : ${Math.round(body.financialSummary.totalIncome)} FCFA | Dépenses : ${Math.round(body.financialSummary.totalExpenses)} FCFA | Solde : ${Math.round(body.financialSummary.balance)} FCFA\nCatégories : ${body.financialSummary.categoryBreakdown
        .map((c) => `${c.category}: ${Math.round(c.spent)} FCFA/${Math.round(c.budget)} FCFA`)
        .join(', ')}`;

      const history = (body.history || []).slice(-8).map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history,
        config: {
          systemInstruction: `Tu es ClairBudget IA, un coach budgétaire et carrière francophone. Tu réponds de manière concise, structurée et chiffrée en te basant sur la situation financière réelle de l'utilisateur :\n${summaryText}\nQuand on te demande comment gagner plus ou quelle certification gratuite faire, propose uniquement des actions concrètes et des formations gratuites vérifiées, sans blabla.`,
        },
      });

      const response = await chat.sendMessage({ message: body.question.trim() });
      return res.json({ reply: response.text ?? '' });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClairBudget server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
