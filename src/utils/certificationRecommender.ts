import type { UserAdvisorContext } from '../types/finance';

export type SkillDomain =
  | 'Tech & Data'
  | 'Marketing & Acquisition'
  | 'Cybersécurité & Cloud'
  | 'Productivité & IA'
  | 'Gestion & Finance';

export interface CuratedCertification {
  id: string;
  title: string;
  provider: string;
  domain: SkillDomain;
  duration: string;
  skillValue: 'Très élevée' | 'Élevée';
  freeAccessNote: string;
  longTermIncomeImpact: string;
  keywords: string[];
  recommendedProfiles: Array<UserAdvisorContext['profile']>;
  officialUrl: string;
}

export const CURATED_FREE_CERTIFICATIONS: CuratedCertification[] = [
  {
    id: 'google-digital-garage',
    title: 'Principes fondamentaux du marketing numérique',
    provider: 'Google Digital Garage (Ateliers Numériques)',
    domain: 'Marketing & Acquisition',
    duration: '40h · Rythme libre',
    skillValue: 'Très élevée',
    freeAccessNote: '100 % gratuit avec certificat reconnu',
    longTermIncomeImpact:
      'Permet de facturer des prestations SEO, gestion de campagnes ou audit visibilité TPE/PME (+150 000 à 450 000 FCFA / mois en freelance).',
    keywords: ['marketing', 'seo', 'digital', 'commerce', 'vente', 'communication', 'freelance', 'rédaction'],
    recommendedProfiles: ['Étudiant', 'Salarié', 'Freelance', 'En reconversion'],
    officialUrl: 'https://skillshop.exceedlms.com/student/catalog',
  },
  {
    id: 'coursera-google-data-analytics',
    title: 'Google Data Analytics Professional Certificate',
    provider: 'Coursera (Google)',
    domain: 'Tech & Data',
    duration: '~6 mois à 5h/sem',
    skillValue: 'Très élevée',
    freeAccessNote: 'Gratuit en mode Audit ou via demande d’aide financière Coursera',
    longTermIncomeImpact:
      'Compétence très demandée (SQL, tableurs avancés, visualisation) ouvrant l’accès à des postes Data Analyst ou missions d’automatisation.',
    keywords: ['data', 'analyse', 'excel', 'sql', 'statistique', 'chiffres', 'finance', 'tech'],
    recommendedProfiles: ['Salarié', 'Étudiant', 'En reconversion'],
    officialUrl: 'https://www.coursera.org/professional-certificates/google-data-analytics',
  },
  {
    id: 'coursera-ai-for-everyone',
    title: 'Generative AI for Everyone & Prompt Engineering',
    provider: 'Coursera (DeepLearning.AI)',
    domain: 'Productivité & IA',
    duration: '6h à 12h',
    skillValue: 'Très élevée',
    freeAccessNote: 'Accès gratuit aux cours en mode Auditeur libre sur Coursera',
    longTermIncomeImpact:
      'Valorise immédiatement votre profil en entreprise et permet de vendre des workflows d’automatisation no-code/IA aux indépendants.',
    keywords: ['ia', 'automatisation', 'productivité', 'outil', 'prompt', 'rédaction', 'tech', 'nocode'],
    recommendedProfiles: ['Salarié', 'Freelance', 'En reconversion'],
    officialUrl: 'https://www.coursera.org/learn/generative-ai-for-everyone',
  },
  {
    id: 'freecodecamp-responsive-js',
    title: 'Responsive Web Design & JavaScript Algorithms',
    provider: 'freeCodeCamp',
    domain: 'Tech & Data',
    duration: 'Autonome · Projets pratiques',
    skillValue: 'Très élevée',
    freeAccessNote: '100 % gratuit, sans frais cachés, certificat vérifiable',
    longTermIncomeImpact:
      'Socle technique complet pour créer des sites vitrines, landing pages ou micro-applications facturables à moyen terme.',
    keywords: ['code', 'dev', 'développement', 'web', 'javascript', 'html', 'design', 'tech'],
    recommendedProfiles: ['Étudiant', 'En reconversion', 'Freelance'],
    officialUrl: 'https://www.freecodecamp.org/learn',
  },
  {
    id: 'anssi-secnumacademie',
    title: 'SecNumAcadémie — Initiation à la cybersécurité',
    provider: 'ANSSI (État français)',
    domain: 'Cybersécurité & Cloud',
    duration: '15h à 20h',
    skillValue: 'Très élevée',
    freeAccessNote: '100 % gratuit avec attestation officielle de l’ANSSI',
    longTermIncomeImpact:
      'Attestation très appréciée des recruteurs en France pour évoluer vers l’IT, la conformité ou la gestion de systèmes sécurisés.',
    keywords: ['cybersécurité', 'sécurité', 'it', 'réseau', 'cloud', 'tech', 'informatique'],
    recommendedProfiles: ['Salarié', 'Étudiant', 'En reconversion'],
    officialUrl: 'https://secnumacademie.gouv.fr/',
  },
  {
    id: 'hubspot-inbound-sales',
    title: 'Inbound Marketing & HubSpot CRM Certification',
    provider: 'HubSpot Academy',
    domain: 'Marketing & Acquisition',
    duration: '5h à 8h',
    skillValue: 'Élevée',
    freeAccessNote: '100 % gratuit avec badge certifié intégrable sur LinkedIn',
    longTermIncomeImpact:
      'Idéal pour proposer du conseil CRM, création de tunnels d’acquisition ou prospection B2B en mission complémentaire.',
    keywords: ['marketing', 'vente', 'crm', 'commerce', 'rédaction', 'business', 'client'],
    recommendedProfiles: ['Freelance', 'Salarié', 'Étudiant'],
    officialUrl: 'https://academy.hubspot.com/',
  },
  {
    id: 'microsoft-learn-powerbi',
    title: 'Microsoft Power BI Data Analyst & Excel avancé',
    provider: 'Microsoft Learn',
    domain: 'Tech & Data',
    duration: '12h à 25h',
    skillValue: 'Très élevée',
    freeAccessNote: 'Parcours officiels 100 % gratuits',
    longTermIncomeImpact:
      'Forte prime salariale en contrôle de gestion, finance et opérations grâce à la création de tableaux de bord décisionnels.',
    keywords: ['data', 'finance', 'excel', 'gestion', 'tableau', 'bi', 'comptabilité', 'salarié'],
    recommendedProfiles: ['Salarié', 'En reconversion', 'Freelance'],
    officialUrl: 'https://learn.microsoft.com/fr-fr/training/',
  },
  {
    id: 'coursera-gestion-projet',
    title: 'Google Project Management Certificate',
    provider: 'Coursera (Google)',
    domain: 'Gestion & Finance',
    duration: '3 à 6 mois (mode libre)',
    skillValue: 'Très élevée',
    freeAccessNote: 'Gratuit en mode Audit / Aide financière Coursera',
    longTermIncomeImpact:
      'Ouvre l’accès aux responsabilités de coordination, chef de projet agile ou consultant organisation (+15 à 25 % de potentiel salarial).',
    keywords: ['gestion', 'projet', 'management', 'organisation', 'agile', 'finance', 'services'],
    recommendedProfiles: ['Salarié', 'En reconversion', 'Freelance'],
    officialUrl: 'https://www.coursera.org/professional-certificates/google-project-management',
  },
  {
    id: 'kaggle-python-ml',
    title: 'Python, Pandas & Intro to Machine Learning',
    provider: 'Kaggle Learn',
    domain: 'Productivité & IA',
    duration: '8h à 15h',
    skillValue: 'Très élevée',
    freeAccessNote: '100 % gratuit avec certificat de complétion immédiat',
    longTermIncomeImpact:
      'Accélère la transition vers l’automatisation Python et les métiers de la donnée à forte rémunération.',
    keywords: ['python', 'data', 'ia', 'machine learning', 'code', 'automatisation'],
    recommendedProfiles: ['Étudiant', 'Salarié', 'En reconversion'],
    officialUrl: 'https://www.kaggle.com/learn',
  },
];

export interface RecommendedCertification extends CuratedCertification {
  matchScore: number;
  matchReason: string;
}

export function recommendFreeCertifications(options: {
  interests: string;
  profile: UserAdvisorContext['profile'];
  domainFilter?: SkillDomain | 'all';
  topSpendingCategories?: string[];
  limit?: number;
}): RecommendedCertification[] {
  const {
    interests,
    profile,
    domainFilter = 'all',
    topSpendingCategories = [],
    limit = 6,
  } = options;

  const interestTokens = interests
    .toLowerCase()
    .split(/[\s,;./]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const hasTechSpending = topSpendingCategories.some((c) =>
    c.toLowerCase().includes('abonnement') || c.toLowerCase().includes('tech')
  );

  const scored = CURATED_FREE_CERTIFICATIONS.filter((cert) =>
    domainFilter === 'all' ? true : cert.domain === domainFilter
  ).map((cert) => {
    let score = cert.skillValue === 'Très élevée' ? 20 : 12;
    const matchedInterests: string[] = [];

    for (const token of interestTokens) {
      if (
        cert.keywords.some((kw) => kw.includes(token) || token.includes(kw)) ||
        cert.title.toLowerCase().includes(token) ||
        cert.domain.toLowerCase().includes(token)
      ) {
        score += 18;
        matchedInterests.push(token);
      }
    }

    if (cert.recommendedProfiles.includes(profile)) {
      score += 10;
    }

    if (hasTechSpending && (cert.domain === 'Productivité & IA' || cert.domain === 'Tech & Data')) {
      score += 8;
    }

    let matchReason = '';
    if (matchedInterests.length > 0) {
      matchReason = `Aligné avec vos intérêts (${Array.from(new Set(matchedInterests)).slice(0, 3).join(', ')}) et forte demande marché.`;
    } else if (hasTechSpending && (cert.domain === 'Productivité & IA' || cert.domain === 'Tech & Data')) {
      matchReason = `Valorise vos dépenses numériques actuelles en compétence monétisable pour un profil ${profile.toLowerCase()}.`;
    } else {
      matchReason = `Compétence à forte valeur ajoutée recommandée pour un profil ${profile.toLowerCase()}.`;
    }

    return {
      ...cert,
      matchScore: score,
      matchReason,
    };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
}
