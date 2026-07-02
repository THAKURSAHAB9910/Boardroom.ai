
import { FinancialData } from '../tools/yahooFinance';
import { BalanceSheetMetrics, EarningsMetrics } from '../tools/alphaVantage';
import { NewsArticle } from '../tools/newsApi';
import { SearchResult } from '../tools/tavilySearch';

export interface ExecutiveReport {
  score: number;
  recommendation: 'INVEST' | 'PASS';
  confidence?: number;
  reasoning: string;
}

export interface ConsensusSummary {
  summary: string;
  disagreements: string[];
  conflictingEvidence: string[];
}

export interface ChairpersonResolution {
  decision: 'INVEST' | 'PASS';
  confidence: number;
  reasons: string[];
  opportunities: string[];
  risks: string[];
  resolutionText: string;
  actionItems: string[];
}

export interface TimelineEvent {
  time: string;
  stage: 'research' | 'cfo' | 'cro' | 'market' | 'tech' | 'news' | 'esg' | 'consensus' | 'chairperson' | 'complete';
  message: string;
}

export interface CommitteeMessage {
  role: 'assistant' | 'system' | 'user';
  name: string;
  content: string;
}

export interface CommitteeState {
  companyName: string;
  ticker: string;
  researchData: {
    financials: FinancialData | null;
    balanceSheet: BalanceSheetMetrics | null;
    earnings: EarningsMetrics | null;
    news: NewsArticle[];
    competitorSearch: SearchResult[];
    techSearch: SearchResult[];
    esgSearch: SearchResult[];
  };
  reports: {
    cfo: ExecutiveReport | null;
    cro: ExecutiveReport | null;
    market: ExecutiveReport | null;
    tech: ExecutiveReport | null;
    news: ExecutiveReport | null;
    esg: ExecutiveReport | null;
  };
  consensusSummary: ConsensusSummary | null;
  finalResolution: ChairpersonResolution | null;
  timeline: TimelineEvent[];
  messages: CommitteeMessage[];
}

// Reducer functions to accumulate or update state properties
export const committeeStateChannels = {
  companyName: {
    reducer: (a: string, b: string) => b,
    default: () => '',
  },
  ticker: {
    reducer: (a: string, b: string) => b,
    default: () => '',
  },
  researchData: {
    reducer: (a: any, b: any) => ({ ...a, ...b }),
    default: () => ({
      financials: null,
      balanceSheet: null,
      earnings: null,
      news: [],
      competitorSearch: [],
      techSearch: [],
      esgSearch: [],
    }),
  },
  reports: {
    reducer: (a: any, b: any) => ({ ...a, ...b }),
    default: () => ({
      cfo: null,
      cro: null,
      market: null,
      tech: null,
      news: null,
      esg: null,
    }),
  },
  consensusSummary: {
    reducer: (a: any, b: any) => b,
    default: () => null,
  },
  finalResolution: {
    reducer: (a: any, b: any) => b,
    default: () => null,
  },
  timeline: {
    reducer: (a: TimelineEvent[], b: TimelineEvent[]) => [...a, ...b],
    default: () => [],
  },
  messages: {
    reducer: (a: CommitteeMessage[], b: CommitteeMessage[]) => [...a, ...b],
    default: () => [],
  },
};
