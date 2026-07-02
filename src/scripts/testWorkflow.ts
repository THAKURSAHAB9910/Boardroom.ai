import { boardroomWorkflow } from '../lib/agents/workflow';
import { CommitteeState } from '../lib/agents/state';
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local or .env
dotenv.config({ path: path.join(process.cwd(), '.env.local') });
dotenv.config({ path: path.join(process.cwd(), '.env') });

async function runTest() {
  const companyName = process.argv[2] || 'Tesla';
  console.log(`================================================================`);
  console.log(`Starting Local Boardroom AI Committee Run for: ${companyName}`);
  console.log(`================================================================\n`);

  const initialState: CommitteeState = {
    companyName,
    ticker: '',
    researchData: {
      financials: null,
      balanceSheet: null,
      earnings: null,
      news: [],
      competitorSearch: [],
      techSearch: [],
      esgSearch: [],
    },
    reports: {
      cfo: null,
      cro: null,
      market: null,
      tech: null,
      news: null,
      esg: null,
    },
    consensusSummary: null,
    finalResolution: null,
    timeline: [],
    messages: [],
  };

  try {
    const stream = await boardroomWorkflow.stream(initialState as any);
    let currentState = { ...initialState };

    for await (const chunk of stream) {
      const nodeName = Object.keys(chunk)[0];
      const nodeOutput = (chunk as any)[nodeName];

      console.log(`>>> Node finished execution: [${nodeName.toUpperCase()}]`);

      if (nodeName === 'research') {
        currentState = {
          ...currentState,
          ticker: nodeOutput.ticker || currentState.ticker,
          companyName: nodeOutput.companyName || currentState.companyName,
          researchData: {
            ...currentState.researchData,
            ...nodeOutput.researchData,
          },
        };
        console.log(`    Mapped Ticker: ${currentState.ticker}`);
        console.log(`    Sector: ${currentState.researchData.financials?.sector}`);
        console.log(`    Industry: ${currentState.researchData.financials?.industry}`);
      } else if (['cfo', 'cro', 'market', 'tech', 'news', 'esg'].includes(nodeName)) {
        currentState.reports = {
          ...currentState.reports,
          ...nodeOutput.reports,
        };
        const report = nodeOutput.reports[nodeName];
        console.log(`    Vote: ${report.recommendation} | Score: ${report.score}`);
        console.log(`    Reasoning: ${report.reasoning.substring(0, 100)}...`);
      } else if (nodeName === 'consensus') {
        currentState.consensusSummary = nodeOutput.consensusSummary;
        console.log(`    Summary: ${currentState.consensusSummary?.summary}`);
        console.log(`    Disagreements: ${currentState.consensusSummary?.disagreements.join(', ')}`);
      } else if (nodeName === 'chairperson') {
        currentState.finalResolution = nodeOutput.finalResolution;
        console.log(`\n================================================================`);
        console.log(`BOARDROOM OUTCOME: ${currentState.finalResolution?.decision}`);
        console.log(`Confidence: ${currentState.finalResolution?.confidence}%`);
        console.log(`Resolution: "${currentState.finalResolution?.resolutionText}"`);
        console.log(`Top Opportunities: ${currentState.finalResolution?.opportunities.join('; ')}`);
        console.log(`Top Risks: ${currentState.finalResolution?.risks.join('; ')}`);
        console.log(`Action Items: ${currentState.finalResolution?.actionItems.join('; ')}`);
        console.log(`================================================================\n`);
      }
    }
  } catch (error) {
    console.error('Test execution failed:', error);
  }
}

runTest();
