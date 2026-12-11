# Boardroom AI — Multi-Agent Investment Governance & Consensus System

[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![LangGraph.js](https://img.shields.io/badge/LangGraph.js-Multi--Agent-10b981.svg)](https://langchain-ai.github.io/langgraphjs/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

> **Author:** Vishesh Tomar (`THAKURSAHAB9910`)  
> **Repository:** [THAKURSAHAB9910/Boardroom.ai](https://github.com/THAKURSAHAB9910/Boardroom.ai)  
> **Core Focus:** Parallel LangGraph.js Multi-Agent Orchestration, Synchronous Consensus Barrier Gates, Server-Sent Events (SSE) Streaming, and Structured Executive PDF Reporting.

---

## 1. Overview

**Boardroom AI** is a multi-agent investment governance and strategic committee platform. It models a virtual executive committee of **6 specialized autonomous AI nodes** (**CFO**, **Chief Risk Officer**, **Market Analyst**, **Technology Analyst**, **News Analyst**, and **ESG Analyst**) that execute in parallel, reconcile conflicting evidence through a synchronous **Consensus Builder** gate, and emit a formal **Chairperson AI** resolution (**`INVEST`** or **`PASS`**) streamed live to a high-density Next.js workspace.

---

## 2. Key Engineering Highlights

* **Parallel Multi-Agent Deliberation:** 6 autonomous analyst nodes evaluate financial fundamentals, liquidity/risk cushions, market positioning, technical moats, news momentum, and Scope/ESG compliance in parallel.
* **Barrier-Synchronized Consensus Gate:** Custom key-specific state channel reducers (`(a, b) => ({ ...a, ...b })`) prevent parallel agent writes from overwriting shared graph state, while synchronous validation gates pause downstream synthesis until all 6 executive votes resolve.
* **Server-Sent Events (SSE) Streaming:** Real-time execution stream pushes node completions, structured reasoning logs, and vote tallies directly over standard HTTP without WebSocket overhead.
* **Bloomberg/Linear-Inspired Dashboard:** Features live progress telemetry, boardroom seat visualization, Recharts quantitative radar charts, and meeting transcript panels.
* **Client-Side A4 PDF Export & Historical Memory:** Generates downloadable multi-page investment memorandums via `jsPDF` with local run history persistence and reload support.
* **Deterministic Fallbacks:** Built-in mock/fallback data synthesis ensures deterministic workflow execution even when optional external market data keys are absent.

---

## 3. Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Lucide React |
| **Agent Orchestration** | `@langchain/langgraph`, `@langchain/core`, `@langchain/google-genai`, `@langchain/openai` |
| **Visualization & Export** | Recharts (Radar Stance Charts), jsPDF, html2canvas |
| **External Market Data** | Gemini / OpenAI LLMs, Yahoo Finance, Alpha Vantage, Tavily Search, NewsAPI |

```mermaid
graph TD
    Start[User Inputs Target Company] --> ResearchNode[Research Agent collects ticker & financials]
    ResearchNode --> ParallelBranch{Parallel LangGraph Execution}
    ParallelBranch --> CFO[CFO AI]
    ParallelBranch --> CRO[Chief Risk Officer AI]
    ParallelBranch --> Market[Market Analyst AI]
    ParallelBranch --> Tech[Technology Analyst AI]
    ParallelBranch --> News[News Analyst AI]
    ParallelBranch --> ESG[ESG Analyst AI]
    CFO --> Consensus[Consensus Builder Gate]
    CRO --> Consensus
    Market --> Consensus
    Tech --> Consensus
    News --> Consensus
    ESG --> Consensus
    Consensus --> Chairperson[Chairperson AI]
    Chairperson --> End[Final Board Resolution: INVEST / PASS]
```

---

## 4. Quick Start & Local Execution

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/THAKURSAHAB9910/Boardroom.ai.git
cd Boardroom.ai
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` or `.env` file in the root directory:
```env
# Required for LLM inference (provide at least one)
GEMINI_API_KEY=your_gemini_api_key
# OR
OPENAI_API_KEY=your_openai_api_key

# Optional live market & web enrichment keys (falls back cleanly if omitted)
TAVILY_API_KEY=your_tavily_search_key
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
NEWS_API_KEY=your_news_api_key
```

### 3. Run CLI Graph Verification
```bash
npx tsx src/scripts/testWorkflow.ts Tesla
```

### 4. Launch Web Dashboard
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.
