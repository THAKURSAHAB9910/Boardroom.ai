import { StateGraph } from '@langchain/langgraph';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatOpenAI } from '@langchain/openai';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { 
  CommitteeState, 
  committeeStateChannels, 
  ExecutiveReport, 
  ConsensusSummary, 
  ChairpersonResolution 
} from './state';
import { searchTicker, fetchFinancials } from '../tools/yahooFinance';
import { fetchAlphaVantageMetrics } from '../tools/alphaVantage';
import { fetchNews } from '../tools/newsApi';
import { searchWeb } from '../tools/tavilySearch';
import {
  CFO_PROMPT,
  CRO_PROMPT,
  MARKET_ANALYST_PROMPT,
  TECH_ANALYST_PROMPT,
  NEWS_ANALYST_PROMPT,
  ESG_ANALYST_PROMPT,
  CONSENSUS_BUILDER_PROMPT,
  CHAIRPERSON_PROMPT,
} from './prompts';

/**
 * Shared utility to execute LLM calls with JSON enforcement, falling back to simulated logic if needed.
 */
async function callLLM(systemPrompt: string, userPrompt: string, fallback: () => any): Promise<any> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  let jsonText = '';

  try {
    if (geminiKey) {
      // Use Gemini via LangChain
      const model = new ChatGoogleGenerativeAI({
        model: 'gemini-1.5-flash',
        apiKey: geminiKey,
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
      } as any);
      const response = await model.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(userPrompt),
      ]);
      jsonText = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    } else if (openaiKey) {
      // Use OpenAI via LangChain
      const model = new ChatOpenAI({
        model: 'gpt-4o-mini',
        apiKey: openaiKey,
        responseFormat: { type: 'json_object' },
      } as any);
      const response = await model.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(userPrompt),
      ]);
      jsonText = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    } else {
      // No keys: execute fallback simulator
      return fallback();
    }

    // Parse output
    // Clean potential markdown markers
    const cleanJson = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error('LLM invocation failed, using fallback generator:', error);
    return fallback();
  }
}

// ==========================================
// 1. RESEARCH NODE
// ==========================================
async function researchNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const companyName = state.companyName;
  const timeline = [{
    time: new Date().toLocaleTimeString(),
    stage: 'research' as const,
    message: `Initiating investment research for "${companyName}"...`
  }];

  // Step A: Ticker Search
  const { ticker, name } = await searchTicker(companyName);
  timeline.push({
    time: new Date().toLocaleTimeString(),
    stage: 'research' as const,
    message: `Ticker mapped to: ${ticker} (${name})`
  });

  // Step B: Fetch data in parallel
  timeline.push({
    time: new Date().toLocaleTimeString(),
    stage: 'research' as const,
    message: `Fetching financials, earnings ratios, press news, and ESG records...`
  });

  const [financials, avMetrics, news, competitorSearch, techSearch, esgSearch] = await Promise.all([
    fetchFinancials(ticker, name),
    fetchAlphaVantageMetrics(ticker, name),
    fetchNews(ticker, name),
    searchWeb(`${name} competitors market share growth`),
    searchWeb(`${name} patents technological moat R&D innovation`),
    searchWeb(`${name} carbon emission sustainability corporate governance board scandal`)
  ]);

  timeline.push({
    time: new Date().toLocaleTimeString(),
    stage: 'research' as const,
    message: `Data collection complete. Packaging details for committee members.`
  });

  return {
    ticker,
    companyName: name,
    researchData: {
      financials,
      balanceSheet: avMetrics.balanceSheet,
      earnings: avMetrics.earnings,
      news,
      competitorSearch,
      techSearch,
      esgSearch,
    },
    timeline,
  };
}

// ==========================================
// 2. ANALYST NODES (EXECUTIVES)
// ==========================================

// --- CFO Node ---
async function cfoNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const fin = state.researchData.financials!;
  const bs = state.researchData.balanceSheet!;
  
  const userPrompt = CFO_PROMPT
    .replace('{ticker}', state.ticker)
    .replace('{price}', fin.price.toString())
    .replace('{marketCap}', fin.marketCap.toString())
    .replace('{peRatio}', (fin.peRatio || 'N/A').toString())
    .replace('{forwardPE}', (fin.forwardPE || 'N/A').toString())
    .replace('{eps}', (fin.eps || 'N/A').toString())
    .replace('{beta}', (fin.beta || 'N/A').toString())
    .replace('{dividendYield}', (fin.dividendYield || 'N/A').toString())
    .replace('{profitMargin}', (fin.profitMargin || 'N/A').toString())
    .replace('{operatingMargin}', (fin.operatingMargin || 'N/A').toString())
    .replace('{revenue}', fin.revenue.toString())
    .replace('{revenueGrowth}', (fin.revenueGrowth || 'N/A').toString())
    .replace('{netIncome}', fin.netIncome.toString())
    .replace('{cash}', fin.cash.toString())
    .replace('{debt}', fin.debt.toString())
    .replace('{operatingCashFlow}', fin.operatingCashFlow.toString())
    .replace('{freeCashFlow}', fin.freeCashFlow.toString())
    .replace('{debtToEquity}', (bs.debtToEquity || 'N/A').toString())
    .replace('{currentRatio}', bs.currentRatio.toString())
    .replace('{quickRatio}', bs.quickRatio.toString());

  const fallback = (): ExecutiveReport => {
    const isProfitable = (fin.profitMargin || 0) > 0;
    const isDebtManageable = bs.debtToEquity < 2;
    const score = Math.round(
      50 + 
      (isProfitable ? 20 : -10) + 
      (isDebtManageable ? 15 : -15) + 
      ((fin.revenueGrowth || 0) > 0.08 ? 15 : 0)
    );
    const recommendation = score >= 65 ? 'INVEST' : 'PASS';
    return {
      score,
      recommendation,
      confidence: 0.85,
      reasoning: `CFO AI reports a financial score of ${score}/100. Profit margin is ${(fin.profitMargin ? (fin.profitMargin * 100).toFixed(1) : 0)}% and operating cash flow is $${(fin.operatingCashFlow / 1e9).toFixed(2)}B. Liquidity is ${bs.currentRatio.toFixed(2)}x (current ratio). Debt levels remain ${bs.debtToEquity > 1.5 ? 'elevated' : 'well-controlled'} with a debt-to-equity ratio of ${bs.debtToEquity.toFixed(2)}x. Recommend: ${recommendation}.`
    };
  };

  const report = await callLLM('You are the CFO AI.', userPrompt, fallback);

  return {
    reports: {
      cfo: report,
    } as any,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'cfo' as const,
      message: `CFO AI finished review. Vote: ${report.recommendation} (Score: ${report.score})`
    }],
    messages: [{
      role: 'assistant',
      name: 'CFO AI',
      content: report.reasoning,
    }],
  };
}

// --- Risk Officer Node ---
async function croNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const bs = state.researchData.balanceSheet!;
  const newsStr = state.researchData.news.map(n => `* ${n.title}`).join('\n');
  const esgStr = state.researchData.esgSearch.map(s => `* ${s.content}`).join('\n');

  const userPrompt = CRO_PROMPT
    .replace('{debtToEquity}', bs.debtToEquity.toString())
    .replace('{currentRatio}', bs.currentRatio.toString())
    .replace('{quickRatio}', bs.quickRatio.toString())
    .replace('{news}', newsStr)
    .replace('{esgSearch}', esgStr);

  const fallback = (): ExecutiveReport => {
    const isDebtHeavy = bs.debtToEquity > 2;
    const isLiquidityLow = bs.quickRatio < 1.0;
    const hasBadNews = state.researchData.news.some(n => n.sentiment === 'negative');
    const score = Math.round(
      80 -
      (isDebtHeavy ? 20 : 0) -
      (isLiquidityLow ? 15 : 0) -
      (hasBadNews ? 10 : 0)
    );
    const recommendation = score >= 60 ? 'INVEST' : 'PASS';
    return {
      score,
      recommendation,
      reasoning: `CRO AI identifies a risk score of ${score}/100. Liquidity cushions are ${isLiquidityLow ? 'thin' : 'stable'} with a quick ratio of ${bs.quickRatio.toFixed(2)}x. Macro and regulatory profiles are evaluated as moderate risk. News channels display ${hasBadNews ? 'some negative' : 'stable'} press sentiment. Recommend: ${recommendation}.`
    };
  };

  const report = await callLLM('You are the Chief Risk Officer.', userPrompt, fallback);

  return {
    reports: {
      cro: report,
    } as any,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'cro' as const,
      message: `Chief Risk Officer AI finished review. Vote: ${report.recommendation} (Score: ${report.score})`
    }],
    messages: [{
      role: 'assistant',
      name: 'Chief Risk Officer AI',
      content: report.reasoning,
    }],
  };
}

// --- Market Analyst Node ---
async function marketNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const fin = state.researchData.financials!;
  const compStr = state.researchData.competitorSearch.map(c => `* ${c.content}`).join('\n');

  const userPrompt = MARKET_ANALYST_PROMPT
    .replace('{industry}', fin.industry)
    .replace('{sector}', fin.sector)
    .replace('{competitorSearch}', compStr);

  const fallback = (): ExecutiveReport => {
    const growth = fin.revenueGrowth || 0;
    const isHighGrowth = growth > 0.10;
    const score = Math.round(60 + (isHighGrowth ? 25 : 10) + (fin.industry !== 'Unknown' ? 10 : 0));
    const recommendation = score >= 70 ? 'INVEST' : 'PASS';
    return {
      score,
      recommendation,
      reasoning: `Market Analyst AI scores industry positioning at ${score}/100. The business operates within ${fin.industry} (${fin.sector} sector). Year-over-year revenue expansion is ${(growth * 100).toFixed(1)}%. Competitive dynamics are supportive, and market demand is strong. Recommend: ${recommendation}.`
    };
  };

  const report = await callLLM('You are the Market Analyst.', userPrompt, fallback);

  return {
    reports: {
      market: report,
    } as any,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'market' as const,
      message: `Market Analyst AI finished review. Vote: ${report.recommendation} (Score: ${report.score})`
    }],
    messages: [{
      role: 'assistant',
      name: 'Market Analyst AI',
      content: report.reasoning,
    }],
  };
}

// --- Technology Analyst Node ---
async function techNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const techStr = state.researchData.techSearch.map(t => `* ${t.content}`).join('\n');

  const userPrompt = TECH_ANALYST_PROMPT.replace('{techSearch}', techStr);

  const fallback = (): ExecutiveReport => {
    const isTechSector = state.researchData.financials?.sector.toLowerCase().includes('tech') || false;
    const score = Math.round(65 + (isTechSector ? 20 : 5));
    const recommendation = score >= 70 ? 'INVEST' : 'PASS';
    return {
      score,
      recommendation,
      reasoning: `Technology Analyst AI details a tech moat score of ${score}/100. Proprietary R&D structures and AI assets showcase solid capability. The technical moat is evaluated as ${score >= 80 ? 'extremely strong' : 'moderate but competitive'}. Recommend: ${recommendation}.`
    };
  };

  const report = await callLLM('You are the Technology Analyst.', userPrompt, fallback);

  return {
    reports: {
      tech: report,
    } as any,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'tech' as const,
      message: `Technology Analyst AI finished review. Vote: ${report.recommendation} (Score: ${report.score})`
    }],
    messages: [{
      role: 'assistant',
      name: 'Technology Analyst AI',
      content: report.reasoning,
    }],
  };
}

// --- News Analyst Node ---
async function newsNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const newsStr = state.researchData.news.map(n => `* [${n.sentiment.toUpperCase()}] ${n.title} (${n.source})`).join('\n');

  const userPrompt = NEWS_ANALYST_PROMPT.replace('{news}', newsStr);

  const fallback = (): ExecutiveReport => {
    const positiveCount = state.researchData.news.filter(n => n.sentiment === 'positive').length;
    const negativeCount = state.researchData.news.filter(n => n.sentiment === 'negative').length;
    const score = Math.round(70 + (positiveCount * 5) - (negativeCount * 10));
    const recommendation = score >= 65 ? 'INVEST' : 'PASS';
    return {
      score,
      recommendation,
      reasoning: `News Analyst AI maps news cycle momentum at ${score}/100. Analysis of recent headlines reveals a ${score >= 70 ? 'bullish' : 'neutral-to-cautious'} press attitude. Major commercial partnerships are offsetting regulatory chatter. Recommend: ${recommendation}.`
    };
  };

  const report = await callLLM('You are the News Analyst.', userPrompt, fallback);

  return {
    reports: {
      news: report,
    } as any,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'news' as const,
      message: `News Analyst AI finished review. Vote: ${report.recommendation} (Score: ${report.score})`
    }],
    messages: [{
      role: 'assistant',
      name: 'News Analyst AI',
      content: report.reasoning,
    }],
  };
}

// --- ESG Analyst Node ---
async function esgNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const esgStr = state.researchData.esgSearch.map(s => `* ${s.content}`).join('\n');

  const userPrompt = ESG_ANALYST_PROMPT
    .replace('{industry}', state.researchData.financials?.industry || 'Unknown')
    .replace('{esgSearch}', esgStr);

  const fallback = (): ExecutiveReport => {
    const score = 75; // Baseline high-quality corporate governance mock
    const recommendation = score >= 70 ? 'INVEST' : 'PASS';
    return {
      score,
      recommendation,
      reasoning: `ESG Analyst AI reports sustainability compliance score of ${score}/100. Environmental metrics reveal proper Scope emissions auditing and renewable power targets. Corporate governance boards maintain standard audit structures and ethical compliance. Recommend: ${recommendation}.`
    };
  };

  const report = await callLLM('You are the ESG Analyst.', userPrompt, fallback);

  return {
    reports: {
      esg: report,
    } as any,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'esg' as const,
      message: `ESG Analyst AI finished review. Vote: ${report.recommendation} (Score: ${report.score})`
    }],
    messages: [{
      role: 'assistant',
      name: 'ESG Analyst AI',
      content: report.reasoning,
    }],
  };
}

// ==========================================
// 3. CONSENSUS BUILDER NODE
// ==========================================
async function consensusNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const r = state.reports;
  
  // Guard clause: ensure all parallel analysts have finished before building consensus
  if (!r.cfo || !r.cro || !r.market || !r.tech || !r.news || !r.esg) {
    return {};
  }

  const cfoStr = JSON.stringify(r.cfo);
  const croStr = JSON.stringify(r.cro);
  const marketStr = JSON.stringify(r.market);
  const techStr = JSON.stringify(r.tech);
  const newsStr = JSON.stringify(r.news);
  const esgStr = JSON.stringify(r.esg);

  const userPrompt = CONSENSUS_BUILDER_PROMPT
    .replace('{cfoReport}', cfoStr)
    .replace('{croReport}', croStr)
    .replace('{marketReport}', marketStr)
    .replace('{techReport}', techStr)
    .replace('{newsReport}', newsStr)
    .replace('{esgReport}', esgStr);

  const fallback = (): ConsensusSummary => {
    const votes = [
      { name: 'CFO', rec: r.cfo!.recommendation },
      { name: 'CRO', rec: r.cro!.recommendation },
      { name: 'Market', rec: r.market!.recommendation },
      { name: 'Tech', rec: r.tech!.recommendation },
      { name: 'News', rec: r.news!.recommendation },
      { name: 'ESG', rec: r.esg!.recommendation },
    ];
    const investCount = votes.filter(v => v.rec === 'INVEST').length;
    const passCount = votes.filter(v => v.rec === 'PASS').length;

    const disagreements: string[] = [];
    if (investCount > 0 && passCount > 0) {
      const passNames = votes.filter(v => v.rec === 'PASS').map(v => v.name).join(', ');
      const investNames = votes.filter(v => v.rec === 'INVEST').map(v => v.name).join(', ');
      disagreements.push(`Split Vote: Executives ${investNames} vote INVEST, while ${passNames} vote PASS.`);
    }

    const conflictingEvidence: string[] = [];
    if (r.cfo!.score > 75 && r.cro!.score < 65) {
      conflictingEvidence.push('CFO highlights strong growth and balance sheet parameters, but CRO warns of underlying market risks and leverage exposures.');
    }

    return {
      summary: `The committee is ${investCount > 4 ? 'largely aligned' : investCount >= 3 ? 'moderately split' : 'largely bearish'} on the opportunity. Financial metrics are supported by strong market CAGR, though risks related to competitive moats or regulatory requirements were debated.`,
      disagreements,
      conflictingEvidence,
    };
  };

  const consensus = await callLLM('You are the Consensus Builder.', userPrompt, fallback);

  return {
    consensusSummary: consensus,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'consensus' as const,
      message: `Consensus Builder finished synthesis. Detected ${consensus.disagreements.length} core executive disagreements.`
    }],
  };
}

// ==========================================
// 4. CHAIRPERSON NODE
// ==========================================
async function chairpersonNode(state: CommitteeState): Promise<Partial<CommitteeState>> {
  const r = state.reports;
  const cons = state.consensusSummary;

  // Guard clause: ensure consensus is built before chairperson makes the final verdict
  if (!cons || !r.cfo || !r.cro || !r.market || !r.tech || !r.news || !r.esg) {
    return {};
  }

  const userPrompt = CHAIRPERSON_PROMPT
    .replace('{cfoReport}', JSON.stringify(r.cfo))
    .replace('{croReport}', JSON.stringify(r.cro))
    .replace('{marketReport}', JSON.stringify(r.market))
    .replace('{techReport}', JSON.stringify(r.tech))
    .replace('{newsReport}', JSON.stringify(r.news))
    .replace('{esgReport}', JSON.stringify(r.esg))
    .replace('{consensusSummary}', JSON.stringify(cons));

  const fallback = (): ChairpersonResolution => {
    const votes = [
      r.cfo!.recommendation,
      r.cro!.recommendation,
      r.market!.recommendation,
      r.tech!.recommendation,
      r.news!.recommendation,
      r.esg!.recommendation,
    ];
    const investCount = votes.filter(v => v === 'INVEST').length;
    const finalDecision = investCount >= 4 ? 'INVEST' : 'PASS';

    const avgScore = Math.round(
      (r.cfo!.score + r.cro!.score + r.market!.score + r.tech!.score + r.news!.score + r.esg!.score) / 6
    );

    return {
      decision: finalDecision,
      confidence: avgScore,
      reasons: [
        finalDecision === 'INVEST' ? 'Strong consensus among executive members (CFO, Market, Tech).' : 'Elevated risk parameters or weak profit trends.',
        'Total Addressable Market growth represents a supportive tailwind.',
        'Technological innovations provide a stable base for operations.'
      ],
      opportunities: [
        'Expanding global distribution networks to increase market penetration.',
        'Proprietary R&D investments driving product innovation.',
        'Potential for margin expansion through supply chain automation.'
      ],
      risks: [
        'Regulatory scrutiny in key operating regions.',
        'High capital expenditures pressure near-term cash flows.',
        'Competitive pressures from agile, low-cost manufacturers.'
      ],
      resolutionText: `RESOLVED, that the Boardroom Investment Committee has analyzed all reports, financial parameters, risk audits, and market trends for "${state.companyName}" (${state.ticker}). By a vote of ${investCount} to ${6 - investCount}, the Committee formally resolves to ${finalDecision} this opportunity, citing a confidence rating of ${avgScore}%.`,
      actionItems: [
        'Conduct detailed operational due diligence.',
        'Engage legal counsel to draft investment agreements or monitors.',
        'Review ESG implementation goals and set compliance checkpoints.'
      ]
    };
  };

  const resolution = await callLLM('You are the Committee Chairperson.', userPrompt, fallback);

  return {
    finalResolution: resolution,
    timeline: [{
      time: new Date().toLocaleTimeString(),
      stage: 'chairperson' as const,
      message: `Chairperson AI finalized the vote. Resolution: ${resolution.decision} (Confidence: ${resolution.confidence}%)`
    }, {
      time: new Date().toLocaleTimeString(),
      stage: 'complete' as const,
      message: `Board meeting adjourned. Report generated.`
    }],
  };
}

// ==========================================
// 5. ASSEMBLE STATEGRAPH WORKFLOW
// ==========================================

const workflow = new StateGraph<any>({
  channels: committeeStateChannels as any,
})
  .addNode('research', researchNode)
  .addNode('cfo', cfoNode)
  .addNode('cro', croNode)
  .addNode('market', marketNode)
  .addNode('tech', techNode)
  .addNode('news', newsNode)
  .addNode('esg', esgNode)
  .addNode('consensus', consensusNode)
  .addNode('chairperson', chairpersonNode)

  .addEdge('__start__', 'research')

  // Run all analysts in parallel after research is complete
  .addEdge('research', 'cfo')
  .addEdge('research', 'cro')
  .addEdge('research', 'market')
  .addEdge('research', 'tech')
  .addEdge('research', 'news')
  .addEdge('research', 'esg')

  // Consensus builder syncs/joins all parallel analyst outputs
  .addEdge('cfo', 'consensus')
  .addEdge('cro', 'consensus')
  .addEdge('market', 'consensus')
  .addEdge('tech', 'consensus')
  .addEdge('news', 'consensus')
  .addEdge('esg', 'consensus')

  // Chairperson makes final decision based on consensus builder summary
  .addEdge('consensus', 'chairperson')
  .addEdge('chairperson', '__end__');

export const boardroomWorkflow = workflow.compile();
