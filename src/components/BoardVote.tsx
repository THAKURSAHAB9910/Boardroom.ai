'use client';

import React from 'react';
import { 
  TrendingUp, 
  ShieldAlert, 
  BarChart3, 
  Cpu, 
  Newspaper, 
  Leaf, 
  UserCheck2,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { ExecutiveReport } from '@/lib/agents/state';

interface BoardVoteProps {
  reports: {
    cfo: ExecutiveReport | null;
    cro: ExecutiveReport | null;
    market: ExecutiveReport | null;
    tech: ExecutiveReport | null;
    news: ExecutiveReport | null;
    esg: ExecutiveReport | null;
  };
  activeNode: string | null;
}

export default function BoardVote({ reports, activeNode }: BoardVoteProps) {
  const executives = [
    {
      id: 'cfo',
      name: 'CFO AI',
      role: 'Financial Analyst',
      icon: TrendingUp,
      report: reports.cfo,
      color: 'from-blue-500/20 to-blue-600/5',
      borderColor: 'border-blue-500/35',
      activeColor: 'shadow-[0_0_20px_rgba(59,130,246,0.35)] border-blue-400 bg-blue-500/10',
    },
    {
      id: 'cro',
      name: 'Risk Officer AI',
      role: 'Chief Risk Officer',
      icon: ShieldAlert,
      report: reports.cro,
      color: 'from-amber-500/20 to-amber-600/5',
      borderColor: 'border-amber-500/35',
      activeColor: 'shadow-[0_0_20px_rgba(245,158,11,0.35)] border-amber-400 bg-amber-500/10',
    },
    {
      id: 'market',
      name: 'Market Analyst AI',
      role: 'Industry & Trends',
      icon: BarChart3,
      report: reports.market,
      color: 'from-cyan-500/20 to-cyan-600/5',
      borderColor: 'border-cyan-500/35',
      activeColor: 'shadow-[0_0_20px_rgba(6,182,212,0.35)] border-cyan-400 bg-cyan-500/10',
    },
    {
      id: 'tech',
      name: 'Tech Analyst AI',
      role: 'Moats & Patents',
      icon: Cpu,
      report: reports.tech,
      color: 'from-violet-500/20 to-violet-600/5',
      borderColor: 'border-violet-500/35',
      activeColor: 'shadow-[0_0_20px_rgba(139,92,246,0.35)] border-violet-400 bg-violet-500/10',
    },
    {
      id: 'news',
      name: 'News Analyst AI',
      role: 'PR & Social Sentiments',
      icon: Newspaper,
      report: reports.news,
      color: 'from-emerald-500/20 to-emerald-600/5',
      borderColor: 'border-emerald-500/35',
      activeColor: 'shadow-[0_0_20px_rgba(16,185,129,0.35)] border-emerald-400 bg-emerald-500/10',
    },
    {
      id: 'esg',
      name: 'ESG Analyst AI',
      role: 'Ethics & Compliance',
      icon: Leaf,
      report: reports.esg,
      color: 'from-teal-500/20 to-teal-600/5',
      borderColor: 'border-teal-500/35',
      activeColor: 'shadow-[0_0_20px_rgba(20,184,166,0.35)] border-teal-400 bg-teal-500/10',
    },
  ];

  return (
    <div className="relative w-full glassmorphism rounded-2xl p-6 border border-border-dark flex flex-col items-center justify-center overflow-hidden">
      <div className="absolute top-4 left-6 flex items-center space-x-2">
        <UserCheck2 className="w-5 h-5 text-accent-cyan" />
        <h3 className="text-sm font-semibold tracking-wider uppercase text-gray-400">Board Vote Visualizer</h3>
      </div>

      {/* Main Committee Layout */}
      <div className="relative w-full max-w-3xl h-[420px] flex items-center justify-center mt-6">
        
        {/* Central Boardroom Table */}
        <div className="absolute w-[240px] h-[130px] rounded-full border border-border-dark bg-panel-dark/85 shadow-2xl flex flex-col items-center justify-center z-10">
          <div className="absolute inset-2 rounded-full border border-gray-800/40 bg-radial from-blue-900/10 via-transparent to-transparent flex flex-col items-center justify-center">
            <span className="text-[10px] uppercase font-bold tracking-widest text-accent-cyan animate-pulse">Boardroom AI</span>
            <span className="text-[9px] text-gray-500 mt-1 uppercase font-semibold">Active Session</span>
          </div>
        </div>

        {/* Executive Seats Positioning around the elliptical table */}
        {executives.map((exec, idx) => {
          // Compute polar coordinates around elliptical table
          const angle = (idx * (2 * Math.PI)) / executives.length - Math.PI / 2;
          const radiusX = 260; // horizontal stretch
          const radiusY = 135; // vertical stretch
          const x = radiusX * Math.cos(angle);
          const y = radiusY * Math.sin(angle);

          const isActive = activeNode === exec.id;
          const hasVoted = exec.report !== null;
          const vote = exec.report?.recommendation;

          return (
            <div
              key={exec.id}
              className="absolute transition-all duration-700 ease-in-out z-20"
              style={{
                transform: `translate(${x}px, ${y}px)`,
              }}
            >
              <div
                className={`w-36 p-3 rounded-xl border flex flex-col items-center text-center transition-all duration-300 ${
                  isActive
                    ? exec.activeColor
                    : hasVoted
                    ? 'border-gray-800 bg-panel-dark/50'
                    : 'border-gray-800/40 bg-panel-dark/20 opacity-55'
                }`}
              >
                {/* Executive Avatar / Icon */}
                <div
                  className={`w-9 h-9 rounded-lg bg-gradient-to-br ${exec.color} border border-border-dark flex items-center justify-center mb-1.5 relative ${
                    isActive ? 'scale-105 animate-pulse border-accent-cyan' : ''
                  }`}
                >
                  <exec.icon className="w-4 h-4 text-gray-300" />
                  
                  {/* Status Indicator Badge on Avatar */}
                  {isActive && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping" />
                  )}
                  {hasVoted && (
                    <div className="absolute -top-1 -right-1">
                      {vote === 'INVEST' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent-emerald fill-bg-dark rounded-full" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-accent-rose fill-bg-dark rounded-full" />
                      )}
                    </div>
                  )}
                </div>

                <div className="text-[11px] font-bold text-gray-200">{exec.name}</div>
                <div className="text-[9px] text-gray-500 truncate max-w-[120px]">{exec.role}</div>

                {/* Score and Recommendation Box */}
                <div className="mt-2 w-full">
                  {isActive ? (
                    <div className="flex items-center justify-center space-x-1.5 text-[9px] text-accent-cyan font-semibold">
                      <Clock className="w-3 h-3 animate-spin" />
                      <span>Reviewing...</span>
                    </div>
                  ) : hasVoted ? (
                    <div className="flex flex-col items-center">
                      <div className="text-[10px] font-mono text-gray-400">Score: <span className="font-bold text-gray-200">{exec.report?.score}</span></div>
                      <span
                        className={`mt-1 text-[9px] px-1.5 py-0.5 rounded font-extrabold tracking-wider border ${
                          vote === 'INVEST'
                            ? 'bg-emerald-950/40 text-accent-emerald border-emerald-500/25'
                            : 'bg-rose-950/40 text-accent-rose border-rose-500/25'
                        }`}
                      >
                        {vote}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-gray-600 font-medium">Waiting...</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
