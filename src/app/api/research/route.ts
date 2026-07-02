import { NextRequest } from 'next/server';
import { boardroomWorkflow } from '@/lib/agents/workflow';
import { saveToHistory } from '@/lib/utils/history';
import { CommitteeState } from '@/lib/agents/state';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { companyName } = await req.json();

    if (!companyName || typeof companyName !== 'string') {
      return new Response(JSON.stringify({ error: 'Company name is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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

    const encoder = new TextEncoder();
    const customStream = new ReadableStream({
      async start(controller) {
        const send = (data: any) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };

        try {
          send({ type: 'start', message: 'Committee assembled. Starting initial company research...' });

          const stream = await boardroomWorkflow.stream(initialState as any);
          let currentState = { ...initialState };

          for await (const chunk of stream) {
            const nodeName = Object.keys(chunk)[0];
            const nodeOutput = (chunk as any)[nodeName];

            if (nodeName === 'research') {
              currentState = {
                ...currentState,
                ticker: nodeOutput.ticker || currentState.ticker,
                companyName: nodeOutput.companyName || currentState.companyName,
                researchData: {
                  ...currentState.researchData,
                  ...nodeOutput.researchData,
                },
                timeline: [...currentState.timeline, ...nodeOutput.timeline],
              };
            } else if (['cfo', 'cro', 'market', 'tech', 'news', 'esg'].includes(nodeName)) {
              currentState.reports = {
                ...currentState.reports,
                ...nodeOutput.reports,
              };
              if (nodeOutput.timeline) {
                currentState.timeline = [...currentState.timeline, ...nodeOutput.timeline];
              }
              if (nodeOutput.messages) {
                currentState.messages = [...currentState.messages, ...nodeOutput.messages];
              }
            } else if (nodeName === 'consensus') {
              currentState.consensusSummary = nodeOutput.consensusSummary;
              if (nodeOutput.timeline) {
                currentState.timeline = [...currentState.timeline, ...nodeOutput.timeline];
              }
            } else if (nodeName === 'chairperson') {
              currentState.finalResolution = nodeOutput.finalResolution;
              if (nodeOutput.timeline) {
                currentState.timeline = [...currentState.timeline, ...nodeOutput.timeline];
              }
            }

            // Stream current progress state back to client
            send({
              type: 'update',
              node: nodeName,
              state: {
                ticker: currentState.ticker,
                companyName: currentState.companyName,
                reports: currentState.reports,
                consensusSummary: currentState.consensusSummary,
                finalResolution: currentState.finalResolution,
                timeline: currentState.timeline,
                messages: currentState.messages,
                researchData: currentState.researchData,
              },
            });
          }

          // Save final session to history list
          try {
            await saveToHistory(currentState);
            send({ type: 'saved', message: 'Committee files archived successfully.' });
          } catch (historyErr) {
            console.error('Failed to save to history:', historyErr);
          }

          send({ type: 'complete', state: currentState });
          controller.close();
        } catch (error: any) {
          console.error('Error during committee run:', error);
          send({ type: 'error', message: error.message || 'Workflow execution error' });
          controller.close();
        }
      },
    });

    return new Response(customStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (err: any) {
    console.error('API Route Error:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
