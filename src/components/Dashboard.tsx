'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  Search, 
  Terminal, 
  FileDown, 
  History, 
  Play, 
  Settings, 
  Trash2, 
  Users, 
  CheckCircle, 
  XCircle, 
  Compass, 
  Activity,
  AlertTriangle,
  BookOpen,
  DollarSign,
  Briefcase
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar 
} from 'recharts';
import confetti from 'canvas-confetti';
import { CommitteeState, TimelineEvent, CommitteeMessage } from '@/lib/agents/state';
import { HistoryItem } from '@/lib/utils/history';
import { exportCommitteeReportPDF } from '@/lib/utils/pdf';
import BoardVote from './BoardVote';

export default function Dashboard() {
  const [companyInput, setCompanyInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeItem, setActiveItem] = useState<HistoryItem | null>(null);
  const [mainTab, setMainTab] = useState<'boardroom' | 'declined'>('boardroom');
  
  // Real-time state for active run
  const [streamState, setStreamState] = useState<Partial<CommitteeState> | null>(null);
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Mounted helper for Recharts hydration
  const [isMounted, setIsMounted] = useState(false);
  
  const timelineEndRef = useRef<HTMLDivElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    fetchHistory();
  }, []);

  // Scroll terminal logs to bottom
  useEffect(() => {
    timelineEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [streamState?.timeline]);

  // Scroll transcript to bottom
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [streamState?.messages]);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history');
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (e) {
      console.error('Failed to fetch history:', e);
    }
  };

  const deleteHistory = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch('/api/history', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setHistory(prev => prev.filter(item => item.id !== id));
        if (activeItem?.id === id) {
          setActiveItem(null);
        }
      }
    } catch (e) {
      console.error('Failed to delete history:', e);
    }
  };

  const handleStartAnalysis = async () => {
    if (!companyInput.trim()) return;

    setIsRunning(true);
    setErrorMsg(null);
    setActiveItem(null);
    setActiveNode('research');
    setMainTab('boardroom');
    
    // Reset stream state
    const emptyState: Partial<CommitteeState> = {
      companyName: companyInput,
      ticker: '',
      timeline: [],
      messages: [],
      reports: { cfo: null, cro: null, market: null, tech: null, news: null, esg: null },
      consensusSummary: null,
      finalResolution: null,
      researchData: {
        financials: null,
        balanceSheet: null,
        earnings: null,
        news: [],
        competitorSearch: [],
        techSearch: [],
        esgSearch: [],
      }
    };
    setStreamState(emptyState);

    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: companyInput }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder('utf-8');

      if (!reader) {
        throw new Error('ReadableStream not supported by response');
      }

      let done = false;
      let buffer = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: !done });
          const parts = buffer.split('\n\n');
          // Save last incomplete part back to buffer
          buffer = parts.pop() || '';

          for (const part of parts) {
            if (part.startsWith('data: ')) {
              const jsonStr = part.replace(/^data:\s*/, '').trim();
              if (jsonStr) {
                try {
                  const event = JSON.parse(jsonStr);
                  
                  if (event.type === 'update') {
                    setStreamState(event.state);
                    setActiveNode(event.node);
                  } else if (event.type === 'complete') {
                    const finalState: CommitteeState = event.state;
                    setStreamState(finalState);
                    setIsRunning(false);
                    setActiveNode(null);
                    
                    // Trigger confetti if verdict is INVEST
                    if (finalState.finalResolution?.decision === 'INVEST') {
                      confetti({
                        particleCount: 100,
                        spread: 70,
                        origin: { y: 0.6 }
                      });
                    }

                    // Reload history sidebar
                    fetchHistory();
                  } else if (event.type === 'error') {
                    throw new Error(event.message);
                  }
                } catch (err) {
                  console.error('Error parsing stream event:', err);
                }
              }
            }
          }
        }
      }
    } catch (e: any) {
      console.error('Analysis failed:', e);
      setErrorMsg(e.message || 'Workflow execution failed. Check LLM APIs configuration.');
      setIsRunning(false);
      setActiveNode(null);
    }
  };

  const handleDownloadPDF = () => {
    const stateToPdf = activeItem ? activeItem.state : (streamState as CommitteeState);
    if (!stateToPdf || !stateToPdf.finalResolution) return;
    exportCommitteeReportPDF(stateToPdf);
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    setActiveItem(item);
    setStreamState(null);
    setErrorMsg(null);
    setMainTab('boardroom');
  };

  const getActiveState = (): CommitteeState | null => {
    if (activeItem) return activeItem.state;
    if (streamState) return streamState as CommitteeState;
    return null;
  };

  const activeState = getActiveState();
  const reports = activeState?.reports || { cfo: null, cro: null, market: null, tech: null, news: null, esg: null };
  const hasReports = reports.cfo !== null;

  // Compile radar scores
  const radarData = hasReports ? [
    { subject: 'Financials (CFO)', A: reports.cfo?.score || 0 },
    { subject: 'Risk (CRO)', A: reports.cro?.score || 0 },
    { subject: 'Market CAGR', A: reports.market?.score || 0 },
    { subject: 'Tech Moat', A: reports.tech?.score || 0 },
    { subject: 'News Sentiment', A: reports.news?.score || 0 },
    { subject: 'ESG Rating', A: reports.esg?.score || 0 },
  ] : [];

  return (
    <div className="flex h-screen bg-bg-dark text-gray-100 overflow-hidden">
      
      {/* SIDEBAR: Previous Investigations */}
      <aside className="w-80 border-r border-border-dark bg-panel-dark flex flex-col justify-between shrink-0">
        
        {/* Header */}
        <div className="p-5 border-b border-border-dark flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/10">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">Boardroom AI</h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Consensus Engine</p>
          </div>
        </div>

        {/* Previous Runs List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="flex items-center space-x-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            <History className="w-3.5 h-3.5" />
            <span>Committee History</span>
          </div>

          {history.length === 0 ? (
            <div className="text-center py-8 text-xs text-gray-500 italic border border-dashed border-gray-800 rounded-xl p-3">
              No investigations archived yet.
            </div>
          ) : (
            history.map((item) => {
              const isSel = activeItem?.id === item.id;
              const isInvest = item.decision === 'INVEST';

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectHistoryItem(item)}
                  className={`group p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between ${
                    isSel 
                      ? 'bg-panel-light border-blue-500/40 shadow-md shadow-blue-500/5' 
                      : 'bg-panel-dark/45 border-gray-900/60 hover:bg-panel-light/45 hover:border-gray-800'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0 pr-2">
                    <div className="text-xs font-semibold text-white truncate max-w-[150px]">{item.companyName}</div>
                    <div className="flex items-center space-x-2 text-[10px] text-gray-400">
                      <span className="font-mono bg-bg-dark px-1.5 py-0.5 rounded border border-gray-800/50">{item.ticker}</span>
                      <span className="truncate max-w-[80px]">{item.date.split(',')[0]}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold border ${
                        isInvest 
                          ? 'bg-emerald-950/40 text-accent-emerald border-emerald-500/25' 
                          : 'bg-rose-950/40 text-accent-rose border-rose-500/25'
                      }`}
                    >
                      {item.decision}
                    </span>
                    <button
                      onClick={(e) => deleteHistory(item.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-accent-rose hover:bg-rose-950/20 rounded transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-border-dark bg-bg-dark/40 text-[10px] text-gray-500 flex flex-col space-y-1">
          <div className="flex items-center space-x-1.5">
            <Activity className="w-3 h-3 text-accent-cyan" />
            <span>Altuni AI Labs Assignment</span>
          </div>
          <div>Boardroom AI v1.0.0 (Enterprise)</div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-bg-dark">
        
        {/* TOP BAR */}
        <header className="h-16 border-b border-border-dark px-6 flex items-center justify-between shrink-0 bg-panel-dark/30">
          <div className="flex items-center space-x-4">
            <Building2 className="w-5 h-5 text-gray-400" />
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-500 uppercase tracking-widest font-semibold">Active Board:</span>
              <span className="text-sm font-bold text-white">
                {activeState ? `${activeState.companyName} (${activeState.ticker || 'LOCKED'})` : 'Awaiting Assembly'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {activeState?.finalResolution && (
              <button
                onClick={handleDownloadPDF}
                className="flex items-center space-x-2 text-xs bg-panel-light hover:bg-gray-800 text-white font-semibold py-1.5 px-3 rounded-lg border border-border-dark hover:border-gray-700 transition-all cursor-pointer"
              >
                <FileDown className="w-4 h-4 text-accent-cyan" />
                <span>Export Report PDF</span>
              </button>
            )}
            
            <button
              onClick={() => {
                setStreamState(null);
                setActiveItem(null);
                setCompanyInput('');
                setErrorMsg(null);
              }}
              className="flex items-center space-x-2 text-xs bg-blue-900/20 text-blue-300 font-semibold py-1.5 px-3 rounded-lg border border-blue-500/20 hover:bg-blue-900/40 transition-all cursor-pointer"
            >
              <span>+ New Audit</span>
            </button>
          </div>
        </header>

        {/* CORE WORKSPACE PANEL */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* TAB SELECTOR */}
          <div className="flex border-b border-border-dark space-x-6 pb-0.5 mb-2">
            <button
              onClick={() => setMainTab('boardroom')}
              className={`pb-3 text-xs uppercase font-bold tracking-wider transition-all border-b-2 cursor-pointer ${
                mainTab === 'boardroom'
                  ? 'border-accent-cyan text-white'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Boardroom Deliberations
            </button>
            <button
              onClick={() => setMainTab('declined')}
              className={`pb-3 text-xs uppercase font-bold tracking-wider transition-all border-b-2 cursor-pointer ${
                mainTab === 'declined'
                  ? 'border-accent-cyan text-white'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Declined Audits (PASS) ({history.filter(item => item.decision === 'PASS').length})
            </button>
          </div>

          {/* MAIN TAB SWITCH CONTENT */}
          {mainTab === 'boardroom' ? (
            <>
              {/* A. LANDING VIEW (No Active State) */}
              {!activeState && (
                <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto text-center space-y-8 py-20">
                  <div className="relative">
                    <div className="absolute inset-0 bg-blue-500/10 blur-3xl rounded-full" />
                    <div className="w-20 h-20 rounded-2xl bg-panel-dark border border-border-dark flex items-center justify-center shadow-2xl relative z-10">
                      <Users className="w-10 h-10 text-accent-cyan" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h2 className="text-2xl font-bold tracking-tight text-white">Boardroom AI</h2>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Analyze corporate investments through a virtual board of specialized AI executives. Run quantitative risk scoring, audit financial statements, and compile formal board resolutions in real-time.
                    </p>
                  </div>

                  {/* SEARCH BOX */}
                  <div className="w-full relative">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                      <Search className="w-5 h-5 text-gray-500" />
                    </div>
                    <input
                      type="text"
                      placeholder="Enter target company name (e.g. Tesla, Apple, Nvidia)..."
                      value={companyInput}
                      onChange={(e) => setCompanyInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleStartAnalysis()}
                      disabled={isRunning}
                      className="w-full bg-panel-dark border border-border-dark rounded-2xl py-3.5 pl-12 pr-40 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all"
                    />
                    <button
                      onClick={handleStartAnalysis}
                      disabled={isRunning || !companyInput.trim()}
                      className="absolute right-2 top-2 bottom-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:from-gray-800 disabled:to-gray-900 disabled:text-gray-600 disabled:cursor-not-allowed text-white text-xs font-bold px-6 rounded-xl flex items-center space-x-2 shadow-lg shadow-blue-500/15 transition-all cursor-pointer"
                    >
                      {isRunning ? (
                        <span>Assembling...</span>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Assemble Board</span>
                        </>
                      )}
                    </button>
                  </div>

                  {errorMsg && (
                    <div className="p-3 bg-rose-950/20 border border-rose-500/25 rounded-xl flex items-center space-x-2 text-xs text-accent-rose max-w-lg mx-auto">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                </div>
              )}

              {/* B. ACTIVE WORKSPACE VIEW */}
              {activeState && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* LEFT & CENTER: Voting Visualizer, Resolution, Timeline */}
                  <div className="lg:col-span-2 space-y-6">
                    
                    {/* 1. Boardroom Interactive Voting */}
                    <BoardVote reports={reports} activeNode={activeNode} />

                    {/* 2. Chairperson Resolution Panel */}
                    {activeState.finalResolution && (
                      <div className="glassmorphism rounded-2xl border border-border-dark overflow-hidden shadow-xl">
                        
                        {/* Header */}
                        <div className="bg-panel-dark border-b border-border-dark p-5 flex items-center justify-between">
                          <div className="flex items-center space-x-2.5">
                            <Compass className="w-5 h-5 text-accent-cyan" />
                            <h3 className="text-sm font-bold tracking-wider uppercase text-gray-200">Boardroom Resolution</h3>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <span className="text-[10px] text-gray-500 uppercase font-semibold">Verdict:</span>
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded font-extrabold tracking-wide border ${
                                activeState.finalResolution.decision === 'INVEST'
                                  ? 'bg-emerald-950/40 text-accent-emerald border-emerald-500/25 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                                  : 'bg-rose-950/40 text-accent-rose border-rose-500/25 shadow-[0_0_15px_rgba(244,63,94,0.15)]'
                              }`}
                            >
                              {activeState.finalResolution.decision}
                            </span>
                          </div>
                        </div>

                        {/* Content body */}
                        <div className="p-6 space-y-6">
                          
                          {/* Legal resolution text */}
                          <div className="p-4 bg-bg-dark/65 border border-border-dark/60 rounded-xl">
                            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2 font-mono">Formal Corporate Preamble</h4>
                            <p className="text-xs text-gray-400 font-serif leading-relaxed italic">
                              "{activeState.finalResolution.resolutionText}"
                            </p>
                          </div>

                          {/* Opps and Risks Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            
                            {/* Opportunities */}
                            <div className="space-y-3">
                              <h4 className="text-xs font-bold text-accent-emerald flex items-center space-x-1.5">
                                <CheckCircle className="w-4.5 h-4.5 shrink-0" />
                                <span>Primary Strengths & Catalysts</span>
                              </h4>
                              <ul className="space-y-2">
                                {activeState.finalResolution.opportunities.map((op, i) => (
                                  <li key={i} className="text-xs text-gray-400 leading-relaxed flex items-start space-x-2">
                                    <span className="text-accent-emerald font-bold mt-0.5">•</span>
                                    <span>{op}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Risks */}
                            <div className="space-y-3">
                              <h4 className="text-xs font-bold text-accent-rose flex items-center space-x-1.5">
                                <AlertTriangle className="w-4.5 h-4.5 shrink-0" />
                                <span>Risk Mitigation Warnings</span>
                              </h4>
                              <ul className="space-y-2">
                                {activeState.finalResolution.risks.map((rk, i) => (
                                  <li key={i} className="text-xs text-gray-400 leading-relaxed flex items-start space-x-2">
                                    <span className="text-accent-rose font-bold mt-0.5">•</span>
                                    <span>{rk}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* Action items */}
                          <div className="border-t border-border-dark pt-5 space-y-3">
                            <h4 className="text-xs font-bold text-gray-200 flex items-center space-x-2">
                              <Briefcase className="w-4 h-4 text-accent-cyan" />
                              <span>Required Post-Resolution Action Items</span>
                            </h4>
                            <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {activeState.finalResolution.actionItems.map((ai, i) => (
                                <li key={i} className="bg-bg-dark/40 border border-gray-900 rounded-lg p-2.5 text-xs text-gray-400 flex items-start space-x-2">
                                  <span className="text-accent-cyan font-bold font-mono shrink-0">[{i + 1}]</span>
                                  <span>{ai}</span>
                                </li>
                              ))}
                            </ol>
                          </div>

                        </div>
                      </div>
                    )}

                    {/* 3. Real-Time Transcript Terminal */}
                    <div className="glassmorphism rounded-2xl border border-border-dark p-5 space-y-3 flex flex-col max-h-[400px]">
                      <div className="flex items-center justify-between border-b border-border-dark/65 pb-3">
                        <div className="flex items-center space-x-2">
                          <BookOpen className="w-4.5 h-4.5 text-accent-cyan" />
                          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">Committee Deliberation Transcripts</h3>
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">Live Dialogue</span>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 max-h-[300px]">
                        {activeState.messages.length === 0 ? (
                          <div className="text-center py-6 text-xs text-gray-500 italic">
                            Waiting for research data distribution...
                          </div>
                        ) : (
                          activeState.messages.map((msg, i) => (
                            <div key={i} className="flex flex-col space-y-1 bg-bg-dark/40 border border-gray-900/60 p-3 rounded-xl">
                              <span className="text-[10px] font-bold text-accent-cyan tracking-wide font-mono uppercase">{msg.name}</span>
                              <p className="text-xs text-gray-300 leading-relaxed">
                                {msg.content}
                              </p>
                            </div>
                          ))
                        )}
                        <div ref={transcriptEndRef} />
                      </div>
                    </div>

                  </div>

                  {/* RIGHT SIDE: Radar Chart, Summary, Executive Details, Logs */}
                  <div className="space-y-6">
                    
                    {/* 1. Quantitative Consensus Radar Chart */}
                    {hasReports && isMounted && (
                      <div className="glassmorphism rounded-2xl border border-border-dark p-5 flex flex-col items-center">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-4 flex items-center space-x-1.5 self-start">
                          <Activity className="w-4 h-4 text-accent-cyan" />
                          <span>Quantitative Index Stance</span>
                        </h3>
                        <div className="w-full h-[220px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                              <PolarGrid stroke="#1e2638" />
                              <PolarAngleAxis dataKey="subject" stroke="#64748b" fontSize={9} />
                              <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" fontSize={8} />
                              <Radar 
                                name="Executive Score" 
                                dataKey="A" 
                                stroke="#00f2fe" 
                                fill="#3b82f6" 
                                fillOpacity={0.25} 
                              />
                            </RadarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* 2. Consensus Builder Summary Box */}
                    {activeState.consensusSummary && (
                      <div className="glassmorphism rounded-2xl border border-border-dark p-5 space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 border-b border-border-dark/65 pb-2.5">
                          Consensus Builder Analysis
                        </h3>
                        
                        <div className="space-y-3.5">
                          <div className="text-xs text-gray-400 leading-relaxed">
                            <span className="font-bold text-gray-200">Stance:</span> {activeState.consensusSummary.summary}
                          </div>

                          {activeState.consensusSummary.disagreements.length > 0 && (
                            <div className="space-y-2">
                              <h4 className="text-[10px] font-bold text-accent-rose uppercase tracking-wider">Board Disagreements</h4>
                              <ul className="space-y-1.5">
                                {activeState.consensusSummary.disagreements.map((dis, idx) => (
                                  <li key={idx} className="text-[11px] text-gray-400 flex items-start space-x-1.5 bg-rose-950/10 border border-rose-500/10 p-2 rounded-lg">
                                    <span className="text-accent-rose font-bold">•</span>
                                    <span>{dis}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {activeState.consensusSummary.conflictingEvidence.length > 0 && (
                            <div className="space-y-2">
                              <h4 className="text-[10px] font-bold text-accent-gold uppercase tracking-wider">Conflicting Evidence</h4>
                              <ul className="space-y-1.5">
                                {activeState.consensusSummary.conflictingEvidence.map((confStr, idx) => (
                                  <li key={idx} className="text-[11px] text-gray-400 flex items-start space-x-1.5 bg-amber-950/10 border border-amber-500/10 p-2 rounded-lg">
                                    <span className="text-accent-gold font-bold">•</span>
                                    <span>{confStr}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 3. Research Logs Terminal */}
                    <div className="glassmorphism rounded-2xl border border-border-dark p-5 space-y-3 flex flex-col">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 border-b border-border-dark/65 pb-2.5 flex items-center space-x-2">
                        <Terminal className="w-4 h-4 text-accent-cyan" />
                        <span>Committee Log Stream</span>
                      </h3>
                      
                      <div className="bg-terminal-bg rounded-xl border border-border-dark p-3.5 h-[160px] overflow-y-auto space-y-2.5 terminal-text text-[10px] leading-relaxed">
                        {activeState.timeline.map((event, idx) => (
                          <div key={idx} className="flex items-start space-x-2 text-gray-400">
                            <span className="text-gray-600 shrink-0">[{event.time}]</span>
                            <span className="text-blue-400 font-bold shrink-0">{event.stage.toUpperCase()}:</span>
                            <span>{event.message}</span>
                          </div>
                        ))}
                        <div ref={timelineEndRef} />
                      </div>
                    </div>

                  </div>

                </div>
              )}
            </>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col space-y-1.5 animate-fade-in">
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center space-x-2">
                  <XCircle className="w-5 h-5 text-accent-rose animate-pulse" />
                  <span>Declined Investment Registry</span>
                </h2>
                <p className="text-xs text-gray-400">
                  Comprehensive audit record of target companies that the AI Committee formally resolved to PASS on.
                </p>
              </div>

              {history.filter(item => item.decision === 'PASS').length === 0 ? (
                <div className="glassmorphism rounded-2xl p-10 border border-border-dark text-center space-y-3 max-w-md mx-auto mt-10">
                  <Activity className="w-10 h-10 text-gray-600 mx-auto" />
                  <h4 className="text-sm font-bold text-gray-400">No Declined Deals Registered</h4>
                  <p className="text-xs text-gray-500">
                    Once a company undergoes a multi-agent audit and resolves with a final PASS decision, it will be automatically indexed here with rates and risk indicators.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {history.filter(item => item.decision === 'PASS').map((item) => {
                    const fin = item.state.researchData.financials;
                    const bs = item.state.researchData.balanceSheet;
                    const croScore = item.state.reports.cro?.score || 0;
                    const cfoScore = item.state.reports.cfo?.score || 0;

                    return (
                      <div key={item.id} className="glassmorphism rounded-2xl border border-border-dark p-5 space-y-4 hover:border-gray-800/80 transition-all shadow-md relative overflow-hidden flex flex-col justify-between">
                        
                        <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/5 blur-2xl rounded-full pointer-events-none" />

                        <div className="space-y-3">
                          {/* Header */}
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="text-sm font-bold text-white leading-tight">{item.companyName}</h3>
                              <div className="flex items-center space-x-2 text-[10px] text-gray-500 mt-1">
                                <span className="font-mono bg-bg-dark border border-gray-800 px-1.5 py-0.5 rounded text-gray-400 font-bold">{item.ticker}</span>
                                <span>{item.date.split(',')[0]}</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-accent-rose px-2 py-0.5 bg-rose-950/20 border border-rose-500/20 rounded uppercase tracking-wider">
                              PASS
                            </span>
                          </div>

                          {/* Scores & Percentages */}
                          <div className="grid grid-cols-2 gap-4 border-t border-b border-border-dark/60 py-3 text-xs">
                            <div className="space-y-1.5">
                              <span className="text-[10px] text-gray-500 uppercase font-semibold">CFO Fin Score:</span>
                              <div className="flex items-center space-x-2">
                                <div className="flex-1 h-1.5 bg-gray-900 rounded-full overflow-hidden border border-gray-800/50">
                                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${cfoScore}%` }} />
                                </div>
                                <span className="font-mono font-bold text-gray-300">{cfoScore}%</span>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="text-[10px] text-gray-500 uppercase font-semibold">CRO Safety Rate:</span>
                              <div className="flex items-center space-x-2">
                                <div className="flex-1 h-1.5 bg-gray-900 rounded-full overflow-hidden border border-gray-800/50">
                                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${croScore}%` }} />
                                </div>
                                <span className="font-mono font-bold text-gray-300">{croScore}%</span>
                              </div>
                            </div>
                          </div>

                          {/* Ratios and Margins Percentages */}
                          {fin && (
                            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-[11px] text-gray-400 bg-bg-dark/40 p-2.5 rounded-lg border border-border-dark/30">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Operating Margin:</span>
                                <span className={`font-mono font-semibold ${fin.operatingMargin !== null && fin.operatingMargin < 0 ? 'text-accent-rose' : 'text-gray-300'}`}>
                                  {fin.operatingMargin !== null ? `${(fin.operatingMargin * 100).toFixed(1)}%` : 'N/A'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Revenue Growth:</span>
                                <span className={`font-mono font-semibold ${fin.revenueGrowth !== null && fin.revenueGrowth < 0 ? 'text-accent-rose' : 'text-gray-300'}`}>
                                  {fin.revenueGrowth !== null ? `${(fin.revenueGrowth * 100).toFixed(1)}%` : 'N/A'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Debt-to-Equity Rate:</span>
                                <span className={`font-mono font-semibold ${bs && bs.debtToEquity > 1.5 ? 'text-accent-rose' : 'text-gray-300'}`}>
                                  {bs ? `${(bs.debtToEquity * 100).toFixed(0)}%` : 'N/A'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">P/E Ratio:</span>
                                <span className="font-mono font-semibold text-gray-300">
                                  {fin.peRatio !== null ? fin.peRatio.toFixed(1) : 'N/A'}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Primary Red Flags (Risks) */}
                          {item.state.finalResolution?.risks && (
                            <div className="space-y-1">
                              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold font-mono">Primary Red Flags:</span>
                              <ul className="space-y-1 text-[10px] text-gray-400">
                                {item.state.finalResolution.risks.slice(0, 2).map((rk, idx) => (
                                  <li key={idx} className="flex items-start space-x-1">
                                    <span className="text-accent-rose font-bold shrink-0 mt-0.5">•</span>
                                    <span className="line-clamp-1">{rk}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="pt-3 border-t border-border-dark/60 mt-2 flex justify-between items-center">
                          <span className="text-[10px] text-gray-500">
                            Rejection Conf: <span className="font-bold text-accent-rose">{item.confidence}%</span>
                          </span>
                          <button
                            onClick={() => {
                              handleSelectHistoryItem(item);
                              setMainTab('boardroom');
                            }}
                            className="text-[10px] font-bold text-accent-cyan hover:text-cyan-400 transition-all flex items-center space-x-1 cursor-pointer"
                          >
                            <span>Inspect Resolution & PDF</span>
                            <span>→</span>
                          </button>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </main>

    </div>
  );
}
